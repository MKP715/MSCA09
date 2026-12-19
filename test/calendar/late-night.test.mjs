// A timed entry that runs past midnight (src/_lib/calendar.js lastDayOf): an evening that ends by 6:00 AM is one day's
// event, so its page says "Thu, Dec 31 · 9:00 PM–1:00 AM", not "Dec 31 – Jan 1 · Starts 9:00 PM".
// Run: npm run test:calendar
import { test } from "node:test";
import assert from "node:assert/strict";
import { DateTime } from "luxon";
import { lastDayOf, timeRangeLabel } from "../../src/_lib/calendar.js";

const la = (s) => DateTime.fromISO(s, { zone: "America/Los_Angeles" });
const last = (a, b) => lastDayOf(la(a), la(b));

test("an evening that ends after midnight stays on its own day", () => {
  assert.equal(last("2026-12-31T21:00", "2027-01-01T01:00"), "2026-12-31"); // New Year's Eve party
  assert.equal(last("2027-01-30T21:00", "2027-01-31T01:00"), "2027-01-30");
  assert.equal(last("2027-01-30T21:00", "2027-01-31T00:00"), "2027-01-30"); // ends at midnight
  assert.equal(last("2027-01-30T21:00", "2027-01-31T06:00"), "2027-01-30"); // by 6:00 AM
});

test("an entry within one day, or without an end", () => {
  assert.equal(last("2027-01-16T13:00", "2027-01-16T16:00"), "2027-01-16");
  assert.equal(last("2027-01-16T13:00", "2027-01-16T13:00"), "2027-01-16");
  assert.equal(last("2027-01-16T00:00", "2027-01-16T00:00"), "2027-01-16");
});

test("what really runs over several days still does", () => {
  assert.equal(last("2026-12-24T12:00", "2026-12-25T21:00"), "2026-12-25"); // the Christmas Alkathon, 33 hours
  assert.equal(last("2027-01-30T21:00", "2027-01-31T06:30"), "2027-01-31");
  assert.equal(last("2024-07-04T10:00", "2024-07-07T19:00"), "2024-07-07");
  assert.equal(last("2027-01-29T02:00", "2027-01-30T03:00"), "2027-01-30"); // 25 hours
  assert.equal(last("2027-01-29T10:00", "2027-01-31T00:00"), "2027-01-30"); // midnight at the end of the second day
});

test("the time label gives both ends", () => {
  assert.equal(timeRangeLabel("2026-12-31T21:00:00-08:00", "2027-01-01T01:00:00-08:00", "en").replace(/\s/g, " "), "9:00 PM–1:00 AM");
});
