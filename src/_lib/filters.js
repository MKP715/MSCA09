// Template filters shared by every page.
import fs from "node:fs";
import { DateTime } from "luxon";
import markdownIt from "markdown-it";
import { t, loc, lurl, altUrl, code, resetText, missing, dictionary } from "./i18n.js";
import { DRIVE_FMT, ownSitePath } from "./calendar.js";
import { qrSvg } from "./qr.js";

export const TZ = "America/Los_Angeles";

const md = markdownIt({ html: false, linkify: true, typographer: true, breaks: true });
// Open external links in a new tab, safely.
const defaultLinkOpen =
  md.renderer.rules.link_open || ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options));
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  const href = tokens[idx].attrGet("href") || "";
  if (/^https?:\/\//.test(href)) {
    tokens[idx].attrSet("target", "_blank");
    tokens[idx].attrSet("rel", "noopener");
  }
  return defaultLinkOpen(tokens, idx, options, env, self);
};

/** Tailwind colour names a CSV may use in a `color` column. */
export const ACCENTS = [
  "ocean", "iris", "coral", "sun", "sage", "copper", "blush", "lilac", "sea",
  "sky", "blue", "indigo", "violet", "purple", "fuchsia", "pink", "rose", "red", "orange",
  "amber", "yellow", "lime", "green", "emerald", "teal", "cyan", "slate", "stone",
];
const ACCENT_CYCLE = ["ocean", "coral", "sage", "iris", "copper", "sea", "blush", "sun", "lilac", "indigo", "emerald", "fuchsia", "orange", "teal", "rose", "violet"];

export function toDateTime(value, zone = TZ) {
  if (!value) return null;
  if (value instanceof Date) return DateTime.fromJSDate(value, { zone });
  if (typeof value === "number") return DateTime.fromMillis(value, { zone });
  const s = String(value).trim();
  // A plain day, month ("2025-10") or year ("2025") is a Pacific calendar date, not a moment:
  // read it in Pacific time so it never slides back to the previous day/month/year.
  if (/^\d{4}(-\d{2}(-\d{2})?)?$/.test(s)) return DateTime.fromISO(s, { zone });
  const dt = DateTime.fromISO(s, { setZone: true });
  return dt.isValid ? dt.setZone(zone) : null;
}

const NBSP = "\u00a0";
/** Clock times in one style everywhere (matches the calendar's labels):
 *  English "7:30 PM", Spanish "7:30 p. m." — with non-breaking spaces so they never wrap. */
function tidyTime(s, lang) {
  let out = String(s).replace(/[\u202f ](?=[AaPp]\.?\s?[Mm]\.?)/g, NBSP);
  if (code(lang) === "es") out = out.replace(/\s?\b([ap])\.?\s?m\.?(?![a-z])/gi, (m, ap) => `${NBSP}${ap.toLowerCase()}.${NBSP}m.`);
  return out;
}

/** "7:00–8:00 PM", "10:00 AM–2:00 PM" / "7:00–8:00 p. m." — the same shape the calendar uses. */
export function timeRange(start, end, lang = "en") {
  const s = toDateTime(start);
  if (!s || !s.isValid) return "";
  const e = end ? toDateTime(end) : null;
  const one = (d, withMer = true) => {
    const hm = `${d.hour % 12 || 12}:${String(d.minute).padStart(2, "0")}`;
    if (!withMer) return hm;
    const pm = d.hour >= 12;
    return code(lang) === "es" ? `${hm}${NBSP}${pm ? "p" : "a"}.${NBSP}m.` : `${hm}${NBSP}${pm ? "PM" : "AM"}`;
  };
  if (!e || !e.isValid || +e <= +s) return one(s);
  const sameHalf = s.hour < 12 === e.hour < 12 && s.toISODate() === e.toISODate();
  return `${one(s, !sameHalf)}–${one(e)}`;
}

const DATE_PRESETS = {
  iso: (d) => d.toISO(),
  ymd: (d) => d.toISODate(),
  // "Sat, Oct 5, 2026" / "sáb, 5 oct 2026"
  date: (d) => d.toLocaleString({ weekday: "short", month: "short", day: "numeric", year: "numeric" }),
  // "Oct 5, 2026" / "5 oct 2026" (event page titles: short enough for search results)
  medium: (d) => d.toLocaleString({ month: "short", day: "numeric", year: "numeric" }),
  // "Saturday, October 5, 2026"
  long: (d) => d.toLocaleString({ weekday: "long", month: "long", day: "numeric", year: "numeric" }),
  // "October 5, 2026"
  full: (d) => d.toLocaleString(DateTime.DATE_FULL),
  // "Oct 5"
  short: (d) => d.toLocaleString({ month: "short", day: "numeric" }),
  // "7:00 PM" / "19:00"
  time: (d) => d.toLocaleString(DateTime.TIME_SIMPLE),
  month: (d) => d.toLocaleString({ month: "long", year: "numeric" }),
  mon: (d) => d.toLocaleString({ month: "short" }),
  day: (d) => d.toFormat("d"),
  weekday: (d) => d.toLocaleString({ weekday: "long" }),
  wkd: (d) => d.toLocaleString({ weekday: "short" }),
  year: (d) => d.toFormat("yyyy"),
};

export function formatDate(value, preset = "date", lang = "en") {
  const dt = toDateTime(value);
  if (!dt || !dt.isValid) return "";
  // "auto": as precise as the value itself — "2025" → year, "2025-10" → "October 2025", a day → full date.
  if (preset === "auto") {
    const raw = typeof value === "string" ? value.trim() : "";
    preset = /^\d{4}$/.test(raw) ? "year" : /^\d{4}-\d{2}$/.test(raw) ? "month" : "full";
  }
  const d = dt.setLocale(code(lang) === "es" ? "es-US" : "en-US");
  const fn = DATE_PRESETS[preset];
  const out = fn ? fn(d) : d.toFormat(preset);
  return preset === "time" ? tidyTime(out, lang) : out;
}

/** Turn HTML entities back into characters (&amp; → &, &#39; → ', &#x2019; → ’). */
const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00a0" };
export function decodeEntities(s) {
  return String(s ?? "").replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : m;
    }
    const k = e.toLowerCase();
    return k in ENTITIES ? ENTITIES[k] : m;
  });
}

/** Extract a Google Drive file id from any Drive URL (or return the id as given). */
export function driveId(urlOrId) {
  if (!urlOrId) return "";
  const s = String(urlOrId);
  const m =
    s.match(/\/d\/([A-Za-z0-9_-]{20,})/) ||
    s.match(/[?&]id=([A-Za-z0-9_-]{20,})/) ||
    s.match(/^([A-Za-z0-9_-]{20,})$/);
  return m ? m[1] : "";
}

/** An embeddable image URL for a Drive image (flyer): a JPEG at quality 85 (DRIVE_FMT, src/_lib/calendar.js).
 *  fmt "" keeps the file's own format, for a picture that must stay sharp or transparent (the contribute QR code):
 *    {{ qr.url | driveImg(480, "") }} */
export function driveImg(urlOrId, width = 1200, fmt = DRIVE_FMT) {
  const id = driveId(urlOrId);
  if (!id) return urlOrId || "";
  return `https://lh3.googleusercontent.com/d/${id}=w${width}${fmt}`;
}

/** The Drive viewer URL for any Drive file. */
export function driveView(urlOrId) {
  const id = driveId(urlOrId);
  return id ? `https://drive.google.com/file/d/${id}/view` : urlOrId || "";
}

/** A direct download of a public Drive file: the browser saves it instead of opening Drive's viewer. */
export function driveDownload(urlOrId) {
  const id = driveId(urlOrId);
  return id ? `https://drive.google.com/uc?export=download&id=${id}` : urlOrId || "";
}

const SHADES = ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900"];
export function accentVars(color, fallbackIndex = 0) {
  let c = String(color || "").trim().toLowerCase();
  if (!ACCENTS.includes(c)) c = ACCENT_CYCLE[Math.abs(Number(fallbackIndex) || 0) % ACCENT_CYCLE.length];
  return SHADES.map((s) => `--a-${s}:var(--color-${c}-${s})`).join(";");
}

/* An accent in a page (style="{{ color | accent }}", 45,000 times across the site) becomes a class: class="ac-<colour>",
   which src/assets/css/site.css defines once with the same ten variables (the accentClasses transform,
   eleventy.config.js). Nothing else sets --a-*, so the class gives every element the colours the inline style gave it;
   the style's other declarations (--reveal-delay …) stay inline. Only colours site.css defines exactly as accentVars
   writes them become classes; an element written another way (two accents, a class or style not in double quotes)
   keeps its inline style. Scripts and the JSON they read keep accentVars as it is. */
const ACCENT_STYLE = new RegExp(SHADES.map((s, i) => `--a-${s}:var\\(--color-${i ? "\\1" : "([a-z]+)"}-${s}\\)`).join(";"), "g");
const ACCENT_MARK = "--a-50:var(--color-";
const START_TAG = /<[a-zA-Z][\w:-]*(?:\s+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*\s*\/?>/g;
const TAG_ATTR = /(\s+)([^\s"'>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
const RAW_TEXT = /<(script|style|textarea)\b[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi;
const SITE_CSS = new URL("../assets/css/site.css", import.meta.url);
let accentCss = { at: -1, ok: new Set() };
function accentClassColours() {
  let at = 0;
  try {
    at = fs.statSync(SITE_CSS).mtimeMs;
  } catch {}
  if (at !== accentCss.at) {
    const ok = new Set();
    try {
      for (const [, c, body] of fs.readFileSync(SITE_CSS, "utf8").matchAll(/\.ac-([a-z]+)\s*\{([^}]*)\}/g))
        if (ACCENTS.includes(c) && body.replace(/\s+/g, "").replace(/;$/, "") === accentVars(c)) ok.add(c);
    } catch {}
    accentCss = { at, ok };
  }
  return accentCss.ok;
}
function accentTag(tag, ok) {
  const name = /^<[a-zA-Z][\w:-]*/.exec(tag)[0];
  const end = /\s*\/?>$/.exec(tag);
  const body = tag.slice(name.length, end.index);
  const attrs = [...body.matchAll(TAG_ATTR)];
  if (attrs.map((a) => a[0]).join("") !== body) return tag;
  const named = (n) => attrs.filter((a) => a[2].toLowerCase() === n);
  const [style, ...moreStyles] = named("style");
  const [cls, ...moreClasses] = named("class");
  if (!style || style[3] === undefined || moreStyles.length || moreClasses.length || (cls && cls[3] === undefined)) return tag;
  const found = [...style[3].matchAll(ACCENT_STYLE)];
  if (found.length !== 1 || !ok.has(found[0][1])) return tag;
  const v = style[3];
  const before = v.slice(0, found[0].index).replace(/[\s;]+$/, "");
  const after = v.slice(found[0].index + found[0][0].length).replace(/^[\s;]+/, "");
  const rest = before && after ? `${before}; ${after}` : before || after;
  const ac = `ac-${found[0][1]}`;
  const parts = attrs.map((a) => a[0]);
  const si = attrs.indexOf(style);
  if (cls) parts[attrs.indexOf(cls)] = `${cls[1]}class="${cls[3] ? `${cls[3]} ${ac}` : ac}"`;
  parts[si] = (cls ? "" : `${style[1]}class="${ac}"`) + (rest ? `${style[1]}style="${rest}"` : "");
  return name + parts.join("") + end[0];
}
export function accentClasses(html) {
  if (typeof html !== "string" || !html.includes(ACCENT_MARK)) return html;
  const ok = accentClassColours();
  if (!ok.size) return html;
  const fix = (part) => (part.includes(ACCENT_MARK) ? part.replace(START_TAG, (tag) => (tag.includes(ACCENT_MARK) ? accentTag(tag, ok) : tag)) : part);
  let out = "";
  let last = 0;
  for (const m of html.matchAll(RAW_TEXT)) {
    out += fix(html.slice(last, m.index)) + m[0];
    last = m.index + m[0].length;
  }
  return out + fix(html.slice(last));
}

// Every page address of this build (Eleventy's content map, known before the first page renders): ownUrl sends a
// Spanish page to an /es/ address only when that page exists (old WordPress addresses forward in English only).
let builtUrls = null;

/** A link to this site written as a full address (a calendar entry's Web: line, data/prf/areas.csv) → the same page
 *  within the site, in the page's language: "https://msca09aa.org/service/prf-2028/" → "/service/prf-2028/", on
 *  Spanish pages "/es/service/prf-2028/" when it is built. Any other address comes back unchanged, so a template can
 *  tell the two apart by the leading "/" (links within the site open in the same tab, others in a new one).
 *  A page address typed without its closing "/" ("…/service/prf-2028") gets it when that page is built. */
export function ownUrl(url, lang) {
  const own = ownSitePath(url);
  if (!own) return url || "";
  const i = own.search(/[?#]/);
  const page = (u) => (builtUrls && !builtUrls.has(u) && !u.endsWith("/") && builtUrls.has(u + "/") ? u + "/" : u);
  const p = page(i < 0 ? own : own.slice(0, i));
  const es = page(lurl(p, lang));
  return (es !== p && builtUrls && builtUrls.has(es) ? es : p) + (i < 0 ? "" : own.slice(i));
}

/** "tel:+17145564555" from "(714) 556-4555": a US number in international (E.164) form, which every phone dials the same
 *  (also one on a Mexican carrier, where 10 digits are a local number). A number typed with its "+" keeps its country code. */
export function telUs(phone) {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "";
  return "tel:" + (digits.length === 10 ? "+1" + digits : "+" + digits);
}

/** The same for the links in ready-made HTML (an event's text, aboutHtml in src/_lib/calendar.js): a link to this site
 *  loses target="_blank" and points within the site, in the page's language. */
export function ownLinks(html, lang) {
  return String(html || "").replace(/<a href="([^"]*)"( target="_blank" rel="noopener")?>/g, (m, href) => {
    const u = ownUrl(decodeEntities(href), lang);
    return u.startsWith("/") ? `<a href="${u.replace(/&/g, "&amp;").replace(/"/g, "&quot;")}">` : m;
  });
}

/** The day by which every listed office's phone number had been checked: the OLDEST `verified` date
 *  (data/central-offices.csv) of the offices with a number, so "checked on or after …" is true of each of them, even
 *  after only some are checked again. "" while one of those offices has no real YYYY-MM-DD date: then nothing is said.
 *  Used by the home, newcomers and resources pages and /llms.txt. */
export function officesCheckedOn(list) {
  const dates = (list || []).filter((o) => o && (o.phone || o.phone_2)).map((o) => String(o.verified || "").trim());
  return dates.length && dates.every((v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && toDateTime(v)?.isValid) ? [...dates].sort()[0] : "";
}

export function registerFilters(eleventyConfig) {
  eleventyConfig.on("eleventy.before", () => resetText());
  eleventyConfig.on("eleventy.contentMap", ({ urlToInputPath }) => {
    builtUrls = new Set(Object.keys(urlToInputPath || {}));
  });
  eleventyConfig.on("eleventy.after", () => {
    // Remembered for scripts/check-site.mjs (kept out of _site so it is never published).
    try {
      fs.mkdirSync(".cache", { recursive: true });
      fs.writeFileSync(".cache/missing-text.json", JSON.stringify([...missing].sort(), null, 1));
    } catch {}
    if (missing.size) {
      console.warn(`[text] ${missing.size} text key(s) used by a page but missing from data/text/*.csv:`);
      for (const k of [...missing].sort()) console.warn(`   - ${k}`);
    }
  });

  // ---- language ----
  eleventyConfig.addFilter("t", (key, lang, vars) => t(key, lang, vars));
  // Optional wording: the text if data/text/*.csv has the key, otherwise "" (no "missing key" warning).
  eleventyConfig.addFilter("tOpt", (key, lang, vars) => (Object.prototype.hasOwnProperty.call(dictionary(), key) ? t(key, lang, vars) : ""));
  eleventyConfig.addFilter("loc", (obj, field, lang) => loc(obj, field, lang));
  eleventyConfig.addFilter("lurl", (url, lang) => lurl(url, lang));
  eleventyConfig.addFilter("altUrl", (url, lang) => altUrl(url, lang));
  eleventyConfig.addFilter("ownUrl", (url, lang) => ownUrl(url, lang));
  eleventyConfig.addFilter("ownLinks", (html, lang) => ownLinks(html, lang));
  eleventyConfig.addFilter("langCode", (lang) => code(lang));

  // ---- text ----
  eleventyConfig.addFilter("md", (s) => (s ? md.render(String(s)) : ""));
  eleventyConfig.addFilter("mdi", (s) => (s ? md.renderInline(String(s)) : ""));
  eleventyConfig.addFilter("json", (v) => JSON.stringify(v ?? null).replace(/</g, "\\u003c"));
  // Plain text for <title> and meta tags: drops tags and turns entities back into characters,
  // so a title that was already escaped once ("Hospitals &amp; Institutions") is escaped only once on output.
  eleventyConfig.addFilter("strip", (s) => decodeEntities(String(s || "").replace(/<[^>]*>/g, "")).replace(/\s+/g, " ").trim());
  eleventyConfig.addFilter("truncate", (s, n = 160) => {
    s = String(s || "");
    return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s;
  });
  // 'Britton "Britt" H.' → "BH": nicknames in quotes or brackets and stray punctuation are skipped.
  eleventyConfig.addFilter("initials", (s) =>
    String(s || "")
      .replace(/"[^"]*"|“[^”]*”|(^|\s)'[^']*'(?=\s|$)|(^|\s)‘[^’]*’(?=\s|$)|\([^)]*\)|\[[^\]]*\]/g, " ")
      .split(/\s+/)
      .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ""))
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toLocaleUpperCase())
      .join("")
  );
  // district and committee phone numbers: the same tel:+1… form as the office numbers (telUs)
  eleventyConfig.addFilter("telHref", (s) => telUs(s));
  eleventyConfig.addFilter("hostname", (u) => {
    try {
      return new URL(u).hostname.replace(/^www\./, "");
    } catch {
      return u;
    }
  });
  eleventyConfig.addFilter("ensureHttp", (u) => (!u ? "" : /^https?:\/\//.test(u) ? u : "https://" + u));
  // {{ url | qrSvg(label, classes) | safe }}: the QR code of an address, drawn at build time (src/_lib/qr.js)
  eleventyConfig.addFilter("qrSvg", (u, label = "", cls = "") => qrSvg(u, { label, cls }));

  // ---- dates (always Pacific time) ----
  eleventyConfig.addFilter("dt", (value, preset = "date", lang = "en") => formatDate(value, preset, lang));
  eleventyConfig.addFilter("isoDate", (value) => toDateTime(value)?.toISODate() || "");
  // {{ start | timeRange(end, lang) }} → "7:00–8:00 PM" / "7:00–8:00 p. m."
  eleventyConfig.addFilter("timeRange", (start, end, lang = "en") => timeRange(start, end, lang));

  // ---- collections / arrays ----
  eleventyConfig.addFilter("where", (arr, key, val) =>
    (arr || []).filter((x) => (val === undefined ? !!x?.[key] : x?.[key] === val))
  );
  eleventyConfig.addFilter("whereNot", (arr, key, val) => (arr || []).filter((x) => x?.[key] !== val));
  eleventyConfig.addFilter("whereIn", (arr, key, vals) => (arr || []).filter((x) => (vals || []).includes(x?.[key])));
  eleventyConfig.addFilter("sortBy", (arr, key, dir = "asc") => {
    const out = [...(arr || [])].sort((a, b) => {
      const x = a?.[key], y = b?.[key];
      if (typeof x === "number" && typeof y === "number") return x - y;
      return String(x ?? "").localeCompare(String(y ?? ""), undefined, { numeric: true });
    });
    return dir === "desc" ? out.reverse() : out;
  });
  eleventyConfig.addFilter("groupBy", (arr, key) => {
    const map = new Map();
    for (const x of arr || []) {
      const k = typeof key === "function" ? key(x) : x?.[key];
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(x);
    }
    return [...map].map(([k, items]) => ({ key: k, items }));
  });
  eleventyConfig.addFilter("limit", (arr, n) => (arr || []).slice(0, n));
  eleventyConfig.addFilter("offset", (arr, n) => (arr || []).slice(n));
  eleventyConfig.addFilter("pluck", (arr, key) => (arr || []).map((x) => x?.[key]));
  eleventyConfig.addFilter("officesCheckedOn", officesCheckedOn);
  eleventyConfig.addFilter("unique", (arr) => [...new Set(arr || [])]);
  eleventyConfig.addFilter("compact", (arr) => (arr || []).filter(Boolean));
  eleventyConfig.addFilter("flatten", (arr) => (arr || []).flat());
  eleventyConfig.addFilter("includes", (arr, v) => (arr || []).includes(v));
  eleventyConfig.addFilter("keys", (o) => Object.keys(o || {}));
  eleventyConfig.addFilter("values", (o) => Object.values(o || {}));
  eleventyConfig.addFilter("find", (arr, key, val) => (arr || []).find((x) => x?.[key] === val));

  // ---- colour / Drive ----
  eleventyConfig.addFilter("accent", (color, i) => accentVars(color, i));
  eleventyConfig.addFilter("driveId", driveId);
  eleventyConfig.addFilter("driveImg", (u, w, f) => driveImg(u, w, f));
  eleventyConfig.addFilter("driveView", driveView);
  eleventyConfig.addFilter("driveDownload", driveDownload);

  // ---- menu ----
  // Is a nav.csv item (or one of its dropdown entries) the page being viewed? enPath = English path of the page.
  eleventyConfig.addFilter("navActive", (item, enPath = "/") => {
    const hit = (u) => {
      const p = String(u || "").split("#")[0];
      return p && p !== "/" && String(enPath).startsWith(p);
    };
    return !!item && (hit(item.url) || (item.children || []).some((c) => hit(c.url)));
  });

  // ---- urls ----
  // Absolute URL. base may include a path (https://user.github.io/repo), which is kept.
  eleventyConfig.addFilter("absUrl", function (url, base) {
    const u = String(url || "");
    if (/^[a-z]+:\/\//i.test(u)) return u;
    const b = String(base || "").replace(/\/+$/, "");
    if (u.startsWith("/")) return b + u;
    try {
      return new URL(u, b + "/").href;
    } catch {
      return u;
    }
  });
}
