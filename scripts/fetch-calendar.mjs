// Downloads the Area's Google Calendar (public iCal feed) into data/calendar.ics.
// The build reads that file. If Google can't be reached, or sends something that
// isn't a calendar, the existing file is kept and the build carries on.
//
//   node scripts/fetch-calendar.mjs            download, put in canonical form, save if it changed
//   node scripts/fetch-calendar.mjs --check    also print the calendar check (never fails the run)
//   node scripts/fetch-calendar.mjs --sizes    then also bring data/flyer-sizes.json up to date (`npm run fetch` does)
//   node scripts/fetch-calendar.mjs --sizes-only   only bring data/flyer-sizes.json up to date (no download)
//
// Canonical form: Google lists the entries in a different order on every download and stamps
// each one with the download time (DTSTAMP). Both are removed from the comparison by sorting
// the VEVENT blocks by UID + RECURRENCE-ID and dropping DTSTAMP, so data/calendar.ics only
// changes (and the deploy workflow only commits it) when someone really edited the calendar.
//
// Then, when run by `npm run fetch` (as the deploy workflow does) or with --sizes, the size of each flyer that is a
// page's link-preview picture (og:image) goes into data/flyer-sizes.json (recordFlyerSizes below): link previews show a
// picture at once only when the page says its width and height. Not otherwise (the media check workflow runs this file
// only for the calendar), and never with --no-sizes.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readCsv } from "../src/_lib/csv.js";
import { driveImageUrl, driveId } from "../src/_lib/calendar.js";

const settings = Object.fromEntries(readCsv("settings.csv").map((r) => [r.key, r.value]));
const id = process.env.CALENDAR_ID || settings.calendar_id;
const out = process.env.CALENDAR_OUT || path.join(process.cwd(), "data", "calendar.ics"); // CALENDAR_OUT: for testing
const MIN_EVENTS = 50; // a feed with fewer entries than this is an outage, not the Area's calendar
const MIN_SHARE = 0.6; // refuse a download that lost more than 40 % of the entries we already have

if (!id) {
  console.warn("[calendar] no calendar_id in data/settings.csv — skipping download");
  process.exit(0);
}

const url = `https://calendar.google.com/calendar/ical/${encodeURIComponent(id)}/public/basic.ics`;

// Old msca09aa.org page passwords that editors once typed into calendar entries
// ("… Password Protected: xxx", "Protegido por contraseña: xxx"). The site never shows
// them; they are also removed from the copy kept in the repository, which is public.
// (Zoom passcodes — "Password: 1234" next to a meeting ID — are join details and stay.)
const PAGE_PASSWORD = /\s*(?:\\?[;,.])?\s*(?:Password[\s-]*Protected|Protegid[oa]\s+(?:por|con)\s+contrase[nñ]a)(?:\s|\\n)*:?(?:\s|\\n)*[^\s:)\]\\]+/gi;

/** Fold one unfolded iCalendar content line at 75 octets (RFC 5545 §3.1), never inside a character. */
function fold(line) {
  const out = [];
  let cur = "";
  let bytes = 0;
  let limit = 75;
  for (const ch of line) {
    const b = Buffer.byteLength(ch);
    if (bytes + b > limit) {
      out.push(cur);
      cur = " ";
      bytes = 1;
      limit = 75;
    }
    cur += ch;
    bytes += b;
  }
  out.push(cur);
  return out.join("\r\n");
}

/** Remove old page passwords from one VEVENT block; returns the block unchanged (same bytes) when there are none. */
function scrubBlock(block) {
  const unfolded = block.replace(/\r\n[ \t]/g, "");
  if (!/password[\s-]*protected|contrase[nñ]a/i.test(unfolded)) return block;
  let changed = false;
  const lines = unfolded.split("\r\n").map((l) => {
    if (!/^(DESCRIPTION|SUMMARY|LOCATION)[;:]/.test(l)) return l;
    const s = l.replace(PAGE_PASSWORD, "");
    if (s !== l) changed = true;
    return s;
  });
  if (!changed) return block;
  return lines.map((l) => (l ? fold(l) : l)).join("\r\n");
}

/** Sort VEVENTs by UID + RECURRENCE-ID and drop DTSTAMP; keep everything else byte for byte
 *  (except old page passwords, which are removed — see PAGE_PASSWORD). */
export function canonicalize(text) {
  const src = String(text).replace(/\r?\n/g, "\r\n");
  const first = src.indexOf("BEGIN:VEVENT");
  if (first < 0) return src;
  const endTag = "END:VEVENT\r\n";
  const last = src.lastIndexOf(endTag) + endTag.length;
  const head = src.slice(0, first);
  const tail = src.slice(last);
  const blocks = src.slice(first, last).split(/(?=BEGIN:VEVENT\r\n)/);
  const key = (b) => {
    const un = b.replace(/\r\n[ \t]/g, "");
    const uid = (/^UID:(.*)$/m.exec(un) || [, ""])[1];
    const rid = (/^RECURRENCE-ID[^:]*:(.*)$/m.exec(un) || [, ""])[1];
    return `${uid}\u0000${rid}`;
  };
  const clean = blocks
    .map((b) => b.replace(/^DTSTAMP:[^\r\n]*\r\n/m, ""))
    .map(scrubBlock)
    .map((b) => ({ k: key(b), b }))
    .sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : 0))
    .map((x) => x.b);
  return head + clean.join("") + tail;
}

async function get(tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": "msca09-site-build" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      console.warn(`[calendar] attempt ${i} failed: ${err.message}`);
      if (i < tries) await new Promise((r) => setTimeout(r, 4000 * i));
    }
  }
  return null;
}

/** Download the calendar and save it in canonical form when it changed; keeps the saved copy on any trouble. */
async function refreshCalendar() {
  const text = await get();
  if (!text) {
    console.warn("[calendar] could not download — keeping the existing data/calendar.ics");
    return;
  }
  if (!text.startsWith("BEGIN:VCALENDAR") || !/END:VCALENDAR\s*$/.test(text)) {
    console.warn("[calendar] response is not a complete iCalendar file — keeping the existing copy");
    return;
  }
  const count = (text.match(/^BEGIN:VEVENT/gm) || []).length;
  if (count < MIN_EVENTS) {
    console.warn(`[calendar] only ${count} entries came back — refusing to replace the existing copy`);
    return;
  }
  const prev = fs.existsSync(out) ? fs.readFileSync(out, "utf8") : "";
  const prevCount = (prev.match(/^BEGIN:VEVENT/gm) || []).length;
  if (prevCount && count < prevCount * MIN_SHARE) {
    console.warn(`[calendar] ${count} entries came back but the saved copy has ${prevCount} — refusing to replace it (outage?)`);
    return;
  }

  const next = canonicalize(text);
  if (canonicalize(prev) === next) {
    console.log(`[calendar] ${count} entries — no change`);
  } else {
    fs.writeFileSync(out, next);
    console.log(`[calendar] ${count} entries — updated data/calendar.ics (${count - prevCount >= 0 ? "+" : ""}${count - prevCount})`);
  }

  if (process.argv.includes("--check")) {
    // report problems in the log; never block the build
    spawnSync(process.execPath, [path.join("scripts", "check-calendar.mjs"), out], { stdio: "inherit" });
  }
}

// ------------------------------------------------------------- flyer sizes (data/flyer-sizes.json)
// The pages whose link-preview picture (og:image) is a Drive flyer — every event page with a flyer (the flyer in the
// page's language first, as src/pages/event.njk picks it) and the contributions page (row contribute-flyer-pages of
// data/resources.csv) — say its width and height (og:image:width / og:image:height, src/_data/eleventyComputed.js),
// so Facebook and the chat apps can show the picture the first time a link is shared instead of fetching it first.
// Each size is read from the first bytes of the very address the pages give (driveImageUrl(id, 1200): never wider
// than the original, so sizes differ from flyer to flyer) with a Range request: 16 KB (256 KB when the frame header
// comes later), never the whole picture. The file keeps one row per flyer in use, sorted, and is written only when a
// size is added or a flyer is no longer used, so builds of the same data stay the same. A known size is not asked
// for again (a flyer replaced in Drive under the same file id: delete its row, and the next fetch reads it again).
// Nothing here can stop the build: a flyer that does not answer (offline, Drive slow) is asked once more at the end,
// and if it still does not answer just gets no size this time, and its pages give the picture without one, as before.
export const FLYER_SIZES = path.join(process.cwd(), "data", "flyer-sizes.json");
const SIZE_READS = [16_384, 262_144];
const SIZE_TIMEOUT_MS = 15_000; // one request
const SIZE_BUDGET_MS = 120_000; // all of them
const SIZE_PARALLEL = 4;

/** Width, height and media type of a JPEG, PNG, GIF or WebP picture from its first bytes; null when they do not say. */
export function pictureSize(bytes) {
  const b = Buffer.from(bytes);
  const ok = (w, h, type) => (w > 0 && h > 0 ? { w, h, type } : null);
  if (b.length >= 24 && b.readUInt32BE(0) === 0x89504e47 && b.toString("latin1", 12, 16) === "IHDR") return ok(b.readUInt32BE(16), b.readUInt32BE(20), "image/png");
  if (b.length >= 10 && /^GIF8[79]a$/.test(b.toString("latin1", 0, 6))) return ok(b.readUInt16LE(6), b.readUInt16LE(8), "image/gif");
  if (b.length >= 30 && b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") {
    const chunk = b.toString("latin1", 12, 16);
    if (chunk === "VP8 ") return ok(b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff, "image/webp");
    if (chunk === "VP8L") {
      const bits = b.readUInt32LE(21);
      return ok((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1, "image/webp");
    }
    if (chunk === "VP8X") return ok(1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3), "image/webp");
    return null;
  }
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    // JPEG: the segments up to the first frame header (SOF0–SOF15 but not DHT C4, JPG C8 or DAC CC):
    // FF Cn, length (2 bytes), precision (1), height (2), width (2)
    let i = 2;
    while (i + 8 < b.length) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m === 0xff) {
        i++;
        continue;
      }
      if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) {
        i += 2;
        continue;
      }
      if (m === 0xd9 || m === 0xda) return null;
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return ok(b.readUInt16BE(i + 7), b.readUInt16BE(i + 5), "image/jpeg");
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}

/** The first max bytes of a response (the rest is never downloaded). */
async function firstBytes(res, max) {
  if (!res.body) return Buffer.alloc(0);
  const reader = res.body.getReader();
  const chunks = [];
  let n = 0;
  try {
    while (n < max) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      n += value.length;
    }
  } finally {
    reader.cancel().catch(() => {});
  }
  return Buffer.concat(chunks).subarray(0, max);
}

/** The size of one flyer's link-preview picture, or null (no answer, not a picture). Never throws. */
async function flyerSize(id) {
  for (const max of SIZE_READS) {
    try {
      const res = await fetch(driveImageUrl(id, 1200), {
        headers: { Range: `bytes=0-${max - 1}`, "User-Agent": "msca09-site-build" },
        signal: AbortSignal.timeout(SIZE_TIMEOUT_MS),
      });
      if (!res.ok) {
        res.body?.cancel().catch(() => {});
        return null;
      }
      const buf = await firstBytes(res, max);
      const size = pictureSize(buf);
      if (size || buf.length < max) return size;
    } catch {
      return null;
    }
  }
  return null;
}

/** The Drive ids of every flyer that is a page's link-preview picture, as the build picks them. */
async function previewFlyerIds() {
  const ids = new Set();
  const { default: load } = await import("../src/_data/calendar.js");
  const cal = await load();
  for (const p of cal.pages || []) {
    const s = p.item || {};
    const first = (s[`flyers_${p.lang && p.lang.code}`] || s.flyers || [])[0];
    if (first && first.id) ids.add(first.id);
  }
  const row = readCsv("resources.csv").find((r) => r.key === "contribute-flyer-pages");
  for (const u of [row && row.url, row && row.url_es]) {
    const id = u ? driveId(u) : null;
    if (id) ids.add(id);
  }
  return ids;
}

/** Bring data/flyer-sizes.json up to date: { "<Drive id>": [width, height, "image/jpeg"], … }. Never throws. */
export async function recordFlyerSizes(file = FLYER_SIZES) {
  try {
    let known = {};
    try {
      known = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch {}
    const ids = [...(await previewFlyerIds())].sort();
    const sizes = {};
    for (const id of ids) if (Array.isArray(known[id]) && known[id][0] > 0 && known[id][1] > 0) sizes[id] = known[id];
    const todo = ids.filter((id) => !sizes[id]);
    const until = Date.now() + SIZE_BUDGET_MS;
    // two rounds: a flyer that did not answer is asked once more after the others (Drive is slow for a moment now and
    // then), so a size the last run read is seldom missing from this one
    let queue = todo;
    for (let round = 0; round < 2 && queue.length && Date.now() < until; round++) {
      const missed = [];
      let next = 0;
      const worker = async () => {
        while (next < queue.length && Date.now() < until) {
          const id = queue[next++];
          const size = await flyerSize(id);
          if (size) sizes[id] = [size.w, size.h, size.type];
          else missed.push(id);
        }
      };
      await Promise.all(Array.from({ length: Math.min(SIZE_PARALLEL, queue.length) }, worker));
      queue = [...missed, ...queue.slice(next)];
    }
    const kept = ids.filter((id) => sizes[id]);
    const missing = todo.filter((id) => !sizes[id]).length;
    const text = `{\n${kept.map((id) => `  ${JSON.stringify(id)}: ${JSON.stringify(sizes[id])}`).join(",\n")}\n}\n`;
    const before = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    if (text !== before.replace(/\r\n/g, "\n")) fs.writeFileSync(file, text);
    console.log(
      `[flyer sizes] ${kept.length} of ${ids.length} link-preview flyers have their size (${todo.length - missing} read now` +
        `${missing ? `, ${missing} did not answer in time: asked again at the next fetch` : ""})`,
    );
  } catch (e) {
    console.warn(`[flyer sizes] skipped: ${e.message}`);
  }
}

const isMain = !!process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const arg = (a) => process.argv.includes(a);
  if (!arg("--sizes-only")) await refreshCalendar();
  // the sizes follow the calendar the build will use (the new copy, or the one kept); not for a test copy
  const sizes = arg("--sizes") || arg("--sizes-only") || process.env.npm_lifecycle_event === "fetch";
  if (sizes && !arg("--no-sizes") && !process.env.CALENDAR_OUT) await recordFlyerSizes();
}
