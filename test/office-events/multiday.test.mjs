// An event of several days stays on the site until its last day. The importer itself (scripts/office-events.mjs) is run
// in a scratch folder on each day of the event, against a stand-in for The Events Calendar's web address that answers
// the way the offices' real ones do (tried on hacoaa.org and oc-aa.org, December 27, 2026):
//   start_date=D     only what STARTS on D or later: an event already going is left out;
//   ends_after=D     only what ends after the END of day D: what ends on D itself is left out;
//   starts_before=D  what starts before the end of day D.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { tribePages, clone, importerSandbox } from "./helpers.mjs";

const IMPORTER = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "scripts", "office-events.mjs");

function standIn(sb, events) {
  const file = sb.file("stand-in-calendar.mjs");
  const log = sb.file("requests.log");
  fs.writeFileSync(log, "");
  fs.writeFileSync(
    file,
    `import fs from "node:fs";\n` +
      `const events = ${JSON.stringify(events)};\n` +
      `globalThis.fetch = async (url) => {\n` +
      `  const u = new URL(String(url && url.url ? url.url : url));\n` +
      `  if (u.pathname === "/robots.txt") return new Response("User-agent: *\\nDisallow: /wp-admin/\\n", { status: 200 });\n` +
      `  if (!u.pathname.endsWith("/tribe/events/v1/events")) return new Response("", { status: 404 });\n` +
      `  fs.appendFileSync(${JSON.stringify(log)}, u.search + "\\n");\n` +
      `  const q = (k) => u.searchParams.get(k) || "";\n` +
      `  const found = events.filter((e) =>\n` +
      `    (!q("start_date") || e.start_date >= q("start_date") + " 00:00:00") &&\n` +
      `    (!q("end_date") || e.start_date <= q("end_date") + " 23:59:59") &&\n` +
      `    (!q("ends_after") || e.end_date > q("ends_after") + " 23:59:59") &&\n` +
      `    (!q("starts_before") || e.start_date < q("starts_before") + " 23:59:59"));\n` +
      `  return new Response(JSON.stringify({ events: found, total: found.length, total_pages: 1 }), { status: 200, headers: { "content-type": "application/json" } });\n` +
      `};\n`,
  );
  const base = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/^(GITHUB_|OFFICE_|CALENDAR_)/.test(k)));
  return {
    requests: () => fs.readFileSync(log, "utf8").trim().split("\n"),
    /** The mirror's events after a run at 8 in the morning of `day`: "id first-day–last-day". */
    on(day) {
      const r = spawnSync(process.execPath, ["--import", pathToFileURL(file).href, IMPORTER, "--now", `${day}T08:00:00-08:00`], {
        cwd: sb.dir, encoding: "utf8", timeout: 60_000, env: { ...base, OFFICE_BUDGET_MIN: "2" },
      });
      assert.equal(r.status, 0, `${r.stdout}${r.stderr}`);
      return JSON.parse(sb.mirror()).events.map((e) => `${e.id} ${e.start.slice(0, 10)}–${e.endDate || e.start.slice(0, 10)}`);
    },
  };
}
/** An entry of the feed: local times in standard time (Pacific = UTC-8). */
function entry(base, id, title, from, to, extra = {}) {
  const utc = (s) => new Date(`${s.replace(" ", "T")}-08:00`).toISOString().slice(0, 19).replace("T", " ");
  return {
    ...clone(base), id, title, url: `${new URL(base.url).origin}/event/test-${id}/`, description: "", image: false, categories: [],
    all_day: false, start_date: from, end_date: to, utc_start_date: utc(from), utc_end_date: utc(to), ...extra,
  };
}

test("an event of several days stays until its last day, then leaves", () => {
  const base = tribePages("asbco")[0].events[0];
  const sb = importerSandbox(["asbco"]);
  try {
    const cal = standIn(sb, [
      entry(base, 90001, "Desert Roundup", "2026-12-04 16:00:00", "2026-12-06 12:00:00"),
      entry(base, 90002, "Mountain Conference", "2026-12-04 00:00:00", "2026-12-06 23:59:59", { all_day: true }),
      entry(base, 90003, "Holiday Dance", "2026-12-05 19:00:00", "2026-12-06 01:00:00"),
      entry(base, 90004, "Winter Picnic", "2026-12-06 11:00:00", "2026-12-06 15:00:00"),
      entry(base, 90005, "Beach Meeting Posted for a Year", "2026-03-01 18:30:00", "2027-03-01 19:30:00"),
    ]);
    const roundup = "co-asbco-90001 2026-12-04–2026-12-06";
    const conference = "co-asbco-90002 2026-12-04–2026-12-06";
    const dance = "co-asbco-90003 2026-12-05–2026-12-05";
    const picnic = "co-asbco-90004 2026-12-06–2026-12-06";
    const sorted = (...x) => x.sort();
    assert.deepEqual(cal.on("2026-12-03").sort(), sorted(roundup, conference, dance, picnic), "the day before");
    assert.deepEqual(cal.on("2026-12-05").sort(), sorted(roundup, conference, dance, picnic), "the second day");
    assert.deepEqual(cal.on("2026-12-06").sort(), sorted(roundup, conference, dance, picnic), "the last day (the dance ended at 1 AM: the page hides it by its end time)");
    assert.deepEqual(cal.on("2026-12-07"), [], "over");
    // one request a day, as before
    assert.equal(cal.requests().length, 4);
    assert.match(cal.requests()[1], /ends_after=2026-12-04&starts_before=\d{4}-\d{2}-\d{2}$/);
  } finally {
    sb.remove();
  }
});

test("a convention posted as one entry per day keeps its first day and its id until it is over", () => {
  const base = tribePages("sur-bahia")[0].events[0];
  const sb = importerSandbox(["sur-bahia"]);
  try {
    const day = (n) => entry(base, 3400 + n, "XXVI Convención Hispana del Condado de Orange", `2026-12-0${n} 08:00:00`, `2026-12-0${n} 20:00:00`);
    const cal = standIn(sb, [day(4), day(5), day(6)]);
    const whole = ["co-sur-bahia-3404 2026-12-04–2026-12-06"];
    for (const d of ["2026-12-03", "2026-12-05", "2026-12-06"]) assert.deepEqual(cal.on(d), whole, d);
    assert.deepEqual(cal.on("2026-12-07"), []);
  } finally {
    sb.remove();
  }
});
