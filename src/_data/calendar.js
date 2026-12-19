// The Area calendar, as every page sees it ({{ calendar.… }}).
//
// Source: data/calendar.ics — the copy of the Area's Google Calendar that the build
// downloads every few hours (scripts/fetch-calendar.mjs). Edit meetings and events in
// Google Calendar, never here.
//
// Tables that steer it (all optional except event-types.csv):
//   data/event-types.csv   one row per calendar Type (label, colour, icon, meeting/event,
//                          newcomers: every entry of the type is also listed on /newcomers/)
//   data/districts.csv     slug + number  → which district an entry belongs to
//   data/committees.csv    slug + calendar_match (";"-separated e-mails / title words,
//                          optionally "type:History" or "topic:Literature")
//
// Shape (BUILD-SPEC §9.1): generated, windowStart, windowEnd, types, typeMap, series, bySlug,
// occurrences, upcoming, upcomingMeetings, upcomingEvents, areaMeetings, nextAreaMeeting,
// byDistrict, byCommittee, pages, stats — plus a few extras documented inline (flyerWall: the cards of
// /calendar/flyers/, see flyerWall() below).
//
// Newcomers: an entry's "Newcomers: yes" / "no" line, or else its type's newcomers column, gives s.newcomers on the
// series and o.newcomers on its dates; types carry .newcomers too. calendar.newcomers = { meetings, events } is what
// /newcomers/ lists: the live repeating series so flagged (by weekday and time) and the flagged one-time dates still to
// come, with until = the end of the last of their dates. Types with newcomers=yes are recovery meetings, not service
// ones: upcomingMeetings (the home page's "This week in service") leaves the series of such a type out.
import fs from "node:fs";
import path from "node:path";
import { DateTime } from "luxon";
// the site's one search matcher (src/assets/js/search.js): the flyer wall's search text is folded like the visitor's query
import "../assets/js/search.js";
import { readCsv, yes, num, DATA_DIR } from "../_lib/csv.js";
import { t, LANGS, dictionary } from "../_lib/i18n.js";
import {
  parseCalendar, expandOccurrences, AREA_TZ, ICS_URL, EMBED_URL, EMBED_URL_ES, SUBSCRIBE_URL, WEBCAL_URL,
  DEFAULT_TOPICS, DEFAULT_DISTRICTS, DEFAULT_COMMITTEES, committeeRulesFromCell, districtSlug, slugify,
  ruleLabel, timeRangeLabel, dateLabel, clockLabel, aboutHtml, tidyLinkLabel, driveImageUrl, driveThumbUrl, driveViewUrl,
  TYPO_FIXES, ownSiteLinks, compileLinkFixes, fixLinks, compileOrganizers, resolveOrganizers,
} from "../_lib/calendar.js";
import { committeeMetaTitle } from "../_lib/page-titles.js";

// Only the default export: Eleventy would otherwise publish the module's named exports as the data.
const ONE_OFF_NOINDEX_DAYS = 730; // events and finished repeating series that ended more than two years ago stay off search engines

const WINDOW_BEFORE_DAYS = 400;
const WINDOW_AFTER_DAYS = 550;
const WALL_DATES = 12; // coming dates a flyer-wall card carries, so the browser can move it on as they pass
// "Foro" is the Area's own yearly Foro only (a district's local forum is an Event with Host:); "Area Event" is any other
// event on the Area's approved calendar (e.g. the yearly Grapevine & La Viña event) — both count as Area events.
const AREA_MEETING_TYPES = ["Area", "Area Committee", "Assembly", "Foro", "Servathon", "Area Event", "Conference"];
const NEXT_AREA_TYPES = ["Area", "Area Committee", "Assembly", "Foro", "Servathon", "Area Event"];
const DEDUPE_AREA_BY = ["Area Committee", "Assembly", "Foro"];

const FALLBACK_COMMITTEE_NAMES = {
  delegate: ["Delegate", "Delegado(a)"], "alternate-delegate": ["Alternate Delegate", "Delegado(a) Alterno(a)"],
  chair: ["Area Chair", "Coordinador(a) del Área"], secretary: ["Secretary", "Secretario(a)"],
  "treasurer-ap": ["Treasurer – Accounts Payable", "Tesorero(a) – Cuentas por Pagar"],
  "treasurer-ar": ["Treasurer – Accounts Receivable", "Tesorero(a) – Cuentas por Cobrar"], registrar: ["Registrar", "Registrador(a)"],
  accessibilities: ["Accessibilities", "Accesibilidades"], archives: ["Archives", "Archivos Históricos"],
  communications: ["Communications", "Comunicaciones"], "convention-liaison": ["Convention Liaison", "Enlace de Convenciones"],
  cec: ["Cooperation with the Elder Community", "Cooperación con la Comunidad de la Tercera Edad"],
  cpc: ["Cooperation with the Professional Community", "Cooperación con la Comunidad Profesional"],
  corrections: ["Corrections", "Instituciones Correccionales"], "dcm-school": ["DCM School", "Escuela de MCD"], finance: ["Finance", "Finanzas"],
  "grapevine-la-vina": ["Grapevine / La Viña", "Grapevine / La Viña"], "gsr-school": ["GSR School", "Escuela de RSG"],
  "guidelines-policies": ["Guidelines & Policies", "Guías y Políticas"], literature: ["Literature", "Literatura"],
  "public-information": ["Public Information", "Información Pública"], registration: ["Registration", "Registro"],
  "remote-communities": ["Remote Communities", "Comunidades Remotas"], technology: ["Technology", "Tecnología"],
  treatment: ["Treatment Facilities", "Centros de Tratamiento"], ypaa: ["Young People in A.A.", "Jóvenes en A.A."],
  "hospitals-institutions": ["Hospitals & Institutions (H&I)", "Hospitales e Instituciones (H&I)"],
  intergroups: ["Intergroups & Central Offices", "Intergrupos y Oficinas Centrales"],
  "hispanic-womens": ["Hispanic Women's Committee", "Comité de Mujeres Hispanas"],
  "inter-district-hispanic": ["Inter-District Hispanic Chair", "Coordinador(a) Interdistrital Hispano(a)"],
};

/* ------------------------------------------------------------------ tables from data/ */

function loadTypes() {
  const rows = readCsv("event-types.csv");
  const types = rows
    .filter((r) => r.key)
    .map((r) => ({
      key: r.key,
      slug: slugify(r.key),
      label_en: r.label_en || r.key,
      label_es: r.label_es || r.label_en || r.key,
      group: r.group || "events",
      group_en: r.group_en || r.group || "",
      group_es: r.group_es || r.group_en || r.group || "",
      color: r.color || "slate",
      icon: r.icon || "calendar",
      is_meeting: yes(r.is_meeting),
      is_event: yes(r.is_event),
      sort: num(r.sort, 999),
      description_en: r.description_en || "",
      description_es: r.description_es || r.description_en || "",
      // "Bilingual" for Area business: used when an entry has no Language: line or says English
      default_language: normLanguage(r.default_language),
      // yes: every entry of this type is also listed on /newcomers/ (a recovery meeting, not a service one);
      // one entry can say otherwise with a "Newcomers:" line
      newcomers: yes(r.newcomers),
    }));
  if (!types.some((x) => x.key === "Other"))
    types.push({ key: "Other", slug: "other", label_en: "Other", label_es: "Otro", group: "events", group_en: "Events", group_es: "Eventos", color: "slate", icon: "calendar", is_meeting: true, is_event: true, sort: 999, description_en: "", description_es: "", default_language: "", newcomers: false });
  types.sort((a, b) => a.sort - b.sort);
  return types;
}
function normLanguage(v) {
  const n = String(v || "").trim().toLowerCase();
  if (/^(bilingual|biling[uü]e)$/.test(n)) return "Bilingual";
  if (/^(spanish|espa[nñ]ol)$/.test(n)) return "Spanish";
  if (/^(english|ingl[eé]s)$/.test(n)) return "English";
  return "";
}
const withDefaultLanguage = (typ, language) => (typ && typ.default_language && (!language || language === "English") ? typ.default_language : language || "");

/** data/flyer-holds.csv: Drive ids of flyers / PDFs that print personal contact details. */
function loadHolds() {
  const ids = new Set();
  for (const r of readCsv("flyer-holds.csv")) {
    const id = String(r.drive_id || "").trim();
    const m = /(?:\/d\/|id=|^)([A-Za-z0-9_-]{20,})/.exec(id);
    if (m) ids.add(m[1]);
    else if (id) console.warn(`[calendar] data/flyer-holds.csv row ${r._row}: "${id}" is not a Google Drive id`);
  }
  return ids;
}

function loadDistricts() {
  const rows = readCsv("districts.csv");
  const out = new Map(); // slug -> { slug, nums, label_en, label_es, active }
  for (const r of rows) {
    const numsRaw = r.nums || r.number || r.district || r.slug || "";
    const nums = [...String(numsRaw).matchAll(/\d+/g)].map((m) => +m[0]).filter((n) => n > 0 && n < 100);
    if (!nums.length) continue;
    const slug = r.slug || districtSlug(nums);
    const inactive = /inactive|merged|retired|closed/i.test(r.status || "");
    out.set(slug, {
      slug, nums, active: !inactive,
      number: r.number || nums.join(" & "),
      name_en: r.name_en || "", name_es: r.name_es || "",
    });
  }
  if (!out.size)
    for (const [slug, nums] of Object.entries(DEFAULT_DISTRICTS)) out.set(slug, { slug, nums, active: true, number: nums.join(" & "), name_en: "", name_es: "" });
  // the parser maps district numbers -> slug; active districts win over merged/inactive ones
  const parserMap = {};
  const ordered = [...out.values()].sort((a, b) => Number(a.active) - Number(b.active));
  const numToSlug = new Map();
  for (const d of ordered) for (const n of d.nums) numToSlug.set(n, d.slug);
  for (const [n, slug] of numToSlug) (parserMap[slug] ||= []).push(n);
  return { list: [...out.values()], parserMap };
}

function loadCommittees() {
  const rows = readCsv("committees.csv").filter((r) => r.slug);
  const hasMatch = rows.some((r) => "calendar_match" in r);
  if (rows.length && hasMatch) {
    const rules = {};
    const names = {};
    for (const r of rows) {
      // only calendar_match counts: the `email` column is a contact address and may be shared (e.g. the Alternate Delegate)
      rules[r.slug] = committeeRulesFromCell(r.calendar_match);
      names[r.slug] = { en: r.name_en || r.name || r.slug, es: r.name_es || r.name_en || r.name || r.slug };
      // the committee page's search-result title ("Archives Committee", "Comité de Archivos Históricos"): src/_lib/page-titles.js
      names[r.slug].meta_en = committeeMetaTitle(r, "en");
      names[r.slug].meta_es = committeeMetaTitle(r, "es");
    }
    return { rules, names, source: "data/committees.csv" };
  }
  const names = Object.fromEntries(Object.keys(DEFAULT_COMMITTEES).map((s) => [s, { en: (FALLBACK_COMMITTEE_NAMES[s] || [s])[0], es: (FALLBACK_COMMITTEE_NAMES[s] || [s, s])[1] }]));
  for (const r of rows) names[r.slug] = { en: r.name_en || names[r.slug]?.en || r.slug, es: r.name_es || names[r.slug]?.es || r.slug };
  return { rules: DEFAULT_COMMITTEES, names, source: "built-in rules" };
}

/* ------------------------------------------------------------------ helpers */

const la = (iso) => DateTime.fromISO(iso, { setZone: true }).setZone(AREA_TZ);
const isoLA = (dt) => dt.setZone(AREA_TZ).toISO({ suppressMilliseconds: true });
const dayStartIso = (ymd) => isoLA(DateTime.fromISO(ymd, { zone: AREA_TZ }).startOf("day"));

function cleanLocation(l) {
  if (!l || l.kind === "none" || l.kind === "online") return null;
  if (l.kind === "tba") return { raw: l.raw, name: null, address: null, mapsUrl: null, city: null, tba: true };
  const parts = [];
  for (const p of l.raw.split(",").map((x) => x.trim()).filter(Boolean))
    if (!parts.some((q) => q.toLowerCase().replace(/\.$/, "") === p.toLowerCase().replace(/\.$/, ""))) parts.push(p);
  const rest = (l.venue ? parts.slice(1) : parts).filter((p) => !/^(usa|united states)$/i.test(p));
  return {
    raw: l.raw, name: l.venue || null, address: rest.join(", ") || null,
    mapsUrl: l.mapUrl, city: l.city || null, street: l.street || null, zip: l.zip || null, tba: false,
    // the parts of the address for search engines (calJsonLd): "CA", and the country when the Location names one
    state: l.state || null, country: l.country || null,
  };
}
function cleanOnline(z) {
  if (!z || !(z.idDigits || z.joinUrl)) return null;
  return { zoomId: z.id || null, passcode: z.passcode || null, joinUrl: z.joinUrl || null };
}
// "Flyer", "Program", "FAQ" … (with the language in brackets): the wording of data/text/calendar.csv in each language
const GENERIC_LINK = /^(click here|here|link|flyer|program|programa|faq|english|spanish|español|espanol|ingles|inglés|document|pdf|en|sp|es)$/i;
function cleanLinks(links) {
  return (links || []).map((k) => {
    let en = k.label, es = k.label;
    // labels that are really file names ("SP_35 Foro", "ASCFlyer_2023-12_English") become readable ones
    const tl = tidyLinkLabel(k.label);
    const lang = tl.lang || k.lang || "";
    const sufEn = lang === "en" ? ` (${t("language.english", "en")})` : lang === "es" ? ` (${t("language.spanish", "en")})` : "";
    const sufEs = lang === "en" ? ` (${t("language.english", "es").toLowerCase()})` : lang === "es" ? ` (${t("language.spanish", "es").toLowerCase()})` : "";
    // "Flyer (English)": a generic word with its language in brackets is translated like a bare "Flyer"
    const bare = (k.label || "").replace(/\s*\((english|spanish|español|espanol|ingles|inglés)\)\s*$/i, "");
    if (GENERIC_LINK.test(bare) || (tl.fileName && !tl.text)) {
      const key = tl.kind === "flyer" || /flyer/i.test(k.label) ? "calendar.link.flyer" : tl.kind === "program" ? "calendar.link.program" : tl.kind === "faq" ? "calendar.link.faq" : "calendar.link.document";
      en = t(key, "en") + sufEn;
      es = t(key, "es") + sufEs;
    } else if (tl.fileName) {
      en = tl.text + sufEn;
      es = tl.text + sufEs;
    }
    return {
      label: en, label_en: en, label_es: es, url: k.url, isPdf: !!k.isPdf, lang: k.lang || "",
      driveId: k.driveId || "", thumb: k.driveId ? driveImageUrl(k.driveId, 480) : "",
    };
  });
}
// One flyer (an IMG: line's Drive picture) as the pages use it: the picture at a few sizes and its Drive page.
const flyerOf = (id, lang) => ({
  id, lang: lang || "", view: driveViewUrl(id), img: driveImageUrl(id, 1200), thumb: driveImageUrl(id, 640), fallback: driveThumbUrl(id, 800),
});
// Flyers in the order a page in `lang` shows them: those whose IMG: line is labelled in that language
// ("IMG: Flyer (Spanish) https://…") first, the rest as listed (the first one is the cover).
function flyersFirst(list, lang) {
  return list.some((f) => f.lang === lang) ? [...list.filter((f) => f.lang === lang), ...list.filter((f) => f.lang !== lang)] : list;
}
// What one date of a repeating entry adds to the entry's own details when it was edited in Google Calendar ("This
// event" only): a place, host districts, flyers (IMG: lines), documents (Link: lines) or Note / Nota lines of its own,
// e.g. the Spanish Interdistrict Meeting, held each month where the district whose turn it is to host chooses.
// `o` is an expanded date (src/_lib/calendar.js expandOccurrences), `s` its entry as the pages use it. Only what
// differs from the entry: the entry's own Note lines and documents, copied into the edited date by Google Calendar, are
// left out. null when the date adds nothing (a date only moved, renamed or cancelled). Shown:
//  - on the entry's page, until that date is over: a section "Details for <date>" (event.njk);
//  - by meetingInfo (event, committee and district pages): the place under Where for an entry without a place of its
//    own, else on its "Next:" line; districtEvents (src/_lib/plugins/districts.js): the date on its host district's page;
//  - in the date's .ics event and add-to-calendar links (placeRaw / dateNotes_*, src/_lib/calendar.js).
function dateOwnDetails(o, s) {
  const ov = o.override;
  if (!ov) return null;
  const f = ov.fields || null;
  const loc = cleanLocation(ov.location);
  const place = loc && !loc.tba && !(s.location && s.location.raw === loc.raw) ? loc : null;
  const sig = (l) => l.map((x) => `${x.id}:${x.lang || ""}`).join("|");
  const own = f ? (f.images || []).filter((i) => i.driveId).map((i) => flyerOf(i.driveId, i.lang)) : [];
  const flyers = own.length && sig(own) !== sig(s.flyers) ? own : [];
  const seriesUrls = new Set((s.links || []).map((k) => k.url));
  const links = f ? cleanLinks(f.links).filter((k) => !seriesUrls.has(k.url)) : [];
  // Note lines: those the entry does not have. Nota lines: those the entry's Spanish notes do not have; but for an
  // entry with no Nota: lines in Google Calendar (its Spanish notes, if any, are a data/text/calendar.csv row, in other
  // words than an editor's translation in the date), when the date has Note lines of its own and as many Nota lines
  // as Note lines, each Nota line goes with the Note line in its place (own or the entry's)
  const noteList = f ? f.notes || [] : [];
  const notaList = f ? f.notesEs || [] : [];
  const ownNote = noteList.map((n) => !(s.notes_en || []).includes(n));
  const notesEn = noteList.filter((n, i) => ownNote[i]);
  const paired = !s.hasNotaLines && ownNote.some(Boolean) && notaList.length === noteList.length;
  const notesEs = notaList.filter((n, i) => (paired ? ownNote[i] : true) && !(s.notes_es || []).includes(n));
  const hosts = f ? [...new Set((f.districts || []).filter((d) => d.role === "host").map((d) => d.district))].filter((d) => !(s.districts || []).includes(d)) : [];
  if (!place && !flyers.length && !links.length && !notesEn.length && !notesEs.length && !hosts.length) return null;
  return {
    place, hosts, links, notes_en: notesEn, notes_es: notesEs,
    flyers, flyers_en: flyersFirst(flyers, "en"), flyers_es: flyersFirst(flyers, "es"),
  };
}
// Title-ES is often typed without accents ("Comite de Servicio de Area"); restore the common ones.
const ES_ACCENTS = { Comite: "Comité", comite: "comité", Area: "Área", area: "área", Reunion: "Reunión", reunion: "reunión",
  Sesion: "Sesión", sesion: "sesión", Informacion: "Información", informacion: "información", Publica: "Pública", publica: "pública",
  Vina: "Viña", Tecnologia: "Tecnología", tecnologia: "tecnología", Mexico: "México" };
const fixAccents = (s) => String(s).replace(/[A-Za-z]+/g, (w) => ES_ACCENTS[w] || w);

// The name the site shows for an entry: the calendar's, or the en column of a row calendar.title_en.<slug> in
// data/text/calendar.csv (a past entry named "Prassa 2025", or with its times and street address in the name). Only
// the name shown changes: the slug, and so the page's address, is still made from the calendar's name.
function englishTitle(e, slug) {
  const row = dictionary()[`calendar.title_en.${slug}`];
  return (row && row.en) || e.summary;
}
function spanishTitle(e, committeeNames, slug) {
  if (e.titleEs) return fixAccents(e.titleEs);
  // editors can give any entry a Spanish title in data/text/calendar.csv: key calendar.title_es.<slug>
  const row = dictionary()[`calendar.title_es.${slug}`];
  if (row && row.es) return row.es;
  // else the es column of its calendar.title_en.<slug> row, if it has one
  const renamed = dictionary()[`calendar.title_en.${slug}`];
  if (renamed && renamed.es) return renamed.es;
  const m = /^\s*District\s+(\d{1,2})(?:\s*&\s*(\d{1,2}))?(\s*\(Spanish\))?\s*$/i.exec(e.summary);
  if (m) return `Distrito ${m[1]}${m[2] ? ` y ${m[2]}` : ""}${m[3] ? " (hispano)" : ""}`;
  if (e.type === "Committee" && e.committeeOwn && committeeNames[e.committeeOwn] && /committee/i.test(e.summary) && e.kind === "series")
    return `Comité de ${committeeNames[e.committeeOwn].es}`;
  return "";
}
// Spanish Note lines: the calendar's own "Nota:" lines, else a translation row calendar.note_es.<slug> in
// data/text/calendar.csv — used only while its English column still matches the calendar's Note lines. Links to this
// site in the row are rewritten like the calendar's own (ownSiteLinks), on both sides of that comparison.
// The links of data/link-fixes.csv are fixed on both sides too, as the parser fixed the calendar's own Note lines.
const normNote = (s) => String(s || "").replace(/\s+/g, " ").trim().toLowerCase();
function spanishNotes(e, slug, stale, linkFixes) {
  if ((e.notesEs || []).length) return e.notesEs;
  const row = dictionary()[`calendar.note_es.${slug}`];
  if (!row || !row.es) return [];
  const own = (s) => ownSiteLinks(fixLinks(s, linkFixes).text);
  if (normNote(own(row.en)) !== normNote((e.notes || []).join(" | "))) { stale.push(slug); return []; }
  return row.es.split(/\s*\|\s*/).map(own).filter(Boolean);
}

// "Registration: 8:00 AM" on a date -> ISO, and "Registration from 8:00 AM" / "Inscripción desde las 8:00 a. m."
const regStart = (ymd, hhmm) => isoLA(DateTime.fromISO(`${ymd}T${hhmm}`, { zone: AREA_TZ }));
const regLabel = (ymd, hhmm, lang) => t("calendar.registration", lang, { time: clockLabel(regStart(ymd, hhmm), lang) });

function timeLabels(start, end, allDay, days) {
  if (allDay) return { en: t("calendar.all_day", "en"), es: t("calendar.all_day", "es") };
  if (days > 1) return { en: t("calendar.starts_at", "en", { time: timeRangeLabel(start, null, "en") }), es: t("calendar.starts_at", "es", { time: timeRangeLabel(start, null, "es") }) };
  return { en: timeRangeLabel(start, end, "en"), es: timeRangeLabel(start, end, "es") };
}
function dateRangeLabel(startDate, endDate, lang) {
  if (!endDate || endDate === startDate) return dateLabel(startDate, lang);
  const a = DateTime.fromISO(startDate, { zone: AREA_TZ }), b = DateTime.fromISO(endDate, { zone: AREA_TZ });
  const short = { weekday: "short", month: "short", day: "numeric" };
  const first = a.year === b.year ? dateLabel(startDate, lang, short) : dateLabel(startDate, lang);
  return `${first} – ${dateLabel(endDate, lang)}`;
}

/* ------------------------------------------------------------------ the flyer wall */

// /calendar/flyers/: every upcoming entry that has a flyer, for the whole build window (550 days ahead: always more than
// the 90 days the page promises), plus the one-time entries with a flyer further ahead (calendar.furtherAhead: the caller
// adds their dates to `upcoming`). One card per entry and cover flyer:
//  - a one-time event, at its date;
//  - a repeating entry whose dates share one flyer, once: at its next date, with its pattern ("Every 1st Wednesday") and
//    its coming dates, so the browser moves it on to the following one as each passes (src/assets/js/flyers.js);
//  - a single date of a repeating entry that has IMG: lines of its own, different from the entry's (an edited date in
//    Google Calendar): its own card at that date, with its own flyers.
// Cancelled dates are not in `upcoming`, and flyers on hold (data/flyer-holds.csv) never reach the parser's images.
// Cards are "event" (one-time entries, repeating events such as the YPAA committees, and a date with its own flyer:
// listed by month on the page) or "meeting" (a regular meeting's shared flyer: the page's second section).
// Returns { events, meetings, months: [{ key: "2026-11", cards }], types, districts, dates }: `months` holds every month
// in which one of the dates an event card carries falls (most hold no card at build time; the browser moves a repeating
// event into the month of the date it shows), `types` and `districts` only those the cards use, with the number of cards.
// A card is an occurrence (its next date: the event macros draw it as they draw any date) plus:
//   key        "<slug>" (a whole entry) or "<slug>@<yyyyMMddHHmm>" (a date with its own flyer); unique on the page
//   kind       "event" | "meeting"          own   true for a date with its own flyer
//   flyers, flyers_en, flyers_es   every flyer of the card, the cover first (in the page's language first: flyersFirst)
//   dates      its first WALL_DATES coming dates (occurrences); lastEnd: the end of its very last one (ISO)
//   months     every "yyyy-mm" in which one of `dates` starts    typeSlug, formatKey, langKey: the filters' values
//   search     its search text (MSearch.index: title in both languages, place, city, type, districts, pattern)
const FORMAT_KEY = { "In person": "in-person", Hybrid: "hybrid", Virtual: "online" };
const LANG_KEY = { English: "en", Spanish: "es", Bilingual: "bi" };
function flyerWall(upcoming, { bySlug, ownFlyers, typeMap, districtList }) {
  const groups = new Map();
  const sig = (l) => l.map((f) => `${f.id}:${f.lang || ""}`).join("|");
  for (const o of upcoming) {
    if (!o.hasFlyer) continue;
    const s = bySlug[o.slug];
    const own = ownFlyers.get(o.key);
    const flyers = own && own.length ? own : s.flyers;
    if (!flyers.length) continue;
    // a date whose own IMG: lines are the entry's (the same flyers, in the same order and languages) is just another
    // date of the entry's card, which shows the entry's flyers
    const dated = !s.recurring || sig(flyers) !== sig(s.flyers);
    const key = dated && s.recurring ? `${o.slug}@${o.key.split("@").pop()}` : o.slug;
    if (!groups.has(key)) groups.set(key, { key, own: dated && s.recurring, s, flyers: dated ? flyers : s.flyers, list: [] });
    groups.get(key).list.push(o);
  }
  const dShort = Object.fromEntries(districtList.map((d) => [d.slug, d]));
  const cards = [...groups.values()].map(({ key, own, s, flyers, list }) => {
    const { _s, _e, ...o } = list[0];
    const repeating = s.recurring && !own;
    const card = {
      ...o,
      // a whole entry keeps its own title (a single date may have been retitled); a date with its own flyer, that date's
      title: own ? o.title : s.title, title_es: own ? o.title_es : s.title_es,
      pattern_en: repeating ? s.rule_en : "", pattern_es: repeating ? s.rule_es : "",
      key, own, kind: repeating && s.isMeeting ? "meeting" : "event",
      flyers, flyers_en: flyersFirst(flyers, "en"), flyers_es: flyersFirst(flyers, "es"),
      dates: list.slice(0, WALL_DATES),
      lastEnd: list.reduce((a, x) => (Date.parse(x.end) > Date.parse(a) ? x.end : a), list[0].end),
      // only the months it can show a date in: those of the dates it carries
      months: [...new Set(list.slice(0, WALL_DATES).map((x) => x.date.slice(0, 7)))],
      typeSlug: slugify(o.type), formatKey: FORMAT_KEY[o.format] || "", langKey: LANG_KEY[o.language] || "",
    };
    const typ = typeMap[o.type] || {};
    card.search = globalThis.MSearch.index([
      card.title, card.title_es, o.venue, o.city, typ.label_en, typ.label_es, card.pattern_en, card.pattern_es,
      ...(o.districts || []).flatMap((d) => (dShort[d] ? [dShort[d].short_en, dShort[d].short_es] : [])),
    ]);
    return card;
  });
  const byStart = (a, b) => Date.parse(a.start) - Date.parse(b.start) || a.title.localeCompare(b.title);
  const events = cards.filter((c) => c.kind === "event").sort(byStart);
  const meetings = cards.filter((c) => c.kind === "meeting").sort(byStart);
  const months = [...new Set(events.flatMap((c) => c.months))].sort().map((m) => ({ key: m, cards: events.filter((c) => c.date.slice(0, 7) === m) }));
  const count = (pick) => cards.reduce((n, c) => (pick(c) ? n + 1 : n), 0);
  const types = Object.values(typeMap)
    .filter((x) => cards.some((c) => c.type === x.key))
    .sort((a, b) => a.sort - b.sort)
    .map((x) => ({ key: x.key, slug: slugify(x.key), label_en: x.label_en, label_es: x.label_es, icon: x.icon, color: x.color, count: count((c) => c.type === x.key) }));
  const districts = districtList
    .filter((d) => cards.some((c) => (c.districts || []).includes(d.slug)))
    .map((d) => ({ ...d, count: count((c) => (c.districts || []).includes(d.slug)) }));
  return { events, meetings, months, types, districts, dates: upcoming.filter((o) => o.hasFlyer).length };
}

/* ------------------------------------------------------------------ main */

let memo = null;

async function loadCalendar() {
  const icsFile = process.env.CALENDAR_ICS ? path.resolve(process.env.CALENDAR_ICS) : path.join(DATA_DIR, "calendar.ics");
  const inputs = ["calendar.ics", "event-types.csv", "districts.csv", "committees.csv", "text/calendar.csv", "link-fixes.csv"].map((f) => {
    try { return fs.statSync(path.join(DATA_DIR, f)).mtimeMs; } catch { return 0; }
  });
  const bucket = Math.floor(Date.now() / (10 * 60 * 1000)); // "now" moves on: rebuild at most every 10 minutes
  const key = inputs.join("|") + "|" + bucket + "|" + (process.env.CALENDAR_NOW || "") + "|" + (process.env.CALENDAR_ICS || "");
  if (memo && memo.key === key) return memo.value;
  const value = build(fs.existsSync(icsFile) ? fs.readFileSync(icsFile, "utf8") : "");
  memo = { key, value };
  return value;
}

// Other data files may `import calendar from "./calendar.js"` and `await calendar()`: the result is
// memoised, so the calendar is parsed once per build.
export default async function () {
  return loadCalendar();
}

function build(icsText) {
  const now = process.env.CALENDAR_NOW ? DateTime.fromISO(process.env.CALENDAR_NOW, { setZone: true }).setZone(AREA_TZ) : DateTime.now().setZone(AREA_TZ);
  const nowIso = isoLA(now);
  const nowMs = now.toMillis();
  const windowStart = now.minus({ days: WINDOW_BEFORE_DAYS }).startOf("day");
  const windowEnd = now.plus({ days: WINDOW_AFTER_DAYS }).startOf("day");

  const types = loadTypes();
  const typeMap = Object.fromEntries(types.map((x) => [x.key, x]));
  const districts = loadDistricts();
  const committees = loadCommittees();
  const holds = loadHolds();
  // links typed into the calendar that the site rewrites or leaves out (a hacked site, an old file that moved)
  const linkFixes = compileLinkFixes(readCsv("link-fixes.csv"));
  for (const x of linkFixes.invalid) console.warn(`[calendar] data/link-fixes.csv row ${x.row}: "${x.match}" is not a web address (or replace_with is not one) — the row is ignored`);
  // the organizations that entries' "Organizer:" lines name: official names and websites (data/organizers.csv)
  const organizerRegistry = compileOrganizers(readCsv("organizers.csv"));
  for (const x of organizerRegistry.invalid) console.warn(`[calendar] data/organizers.csv row ${x.row}: "${x.name}" has no web address in url (https://…) — the row is ignored`);

  const empty = {
    generated: nowIso, windowStart: isoLA(windowStart), windowEnd: isoLA(windowEnd),
    types, typeMap, series: [], bySlug: {}, occurrences: [], upcoming: [], upcomingMeetings: [], upcomingEvents: [],
    areaMeetings: [], nextAreaMeeting: null, byDistrict: {}, byCommittee: {}, pages: [],
    stats: { series: 0, occurrencesNext30Days: 0, meetingsPerMonth: 0, eventsUpcoming: 0 },
    icsUrl: ICS_URL, webcalUrl: WEBCAL_URL, subscribeUrl: SUBSCRIBE_URL, embedUrl: EMBED_URL, embedUrlEs: EMBED_URL_ES,
    mirrorUrl: "/calendar.ics", mirrorUrlEs: "/calendar-es.ics", jsonUrl: "/assets/data/events.json",
    districts: [], committees: [], topics: [], cities: [], archive: [], directory: [], furtherAhead: [], ok: false,
    flyerWall: { events: [], meetings: [], months: [], types: [], districts: [], dates: 0 },
    newcomers: { meetings: [], events: [], until: "" },
  };
  if (!icsText || !icsText.startsWith("BEGIN:VCALENDAR")) {
    console.warn("[calendar] data/calendar.ics is missing or empty — the calendar pages will be empty");
    return empty;
  }

  // the parser's type table: pages = meetings and/or events, straight from event-types.csv
  const parserTypes = Object.fromEntries(types.map((x) => [x.key, { group: x.group, pages: [x.is_meeting && "meetings", x.is_event && "events"].filter(Boolean) }]));
  for (const k of Object.keys(parserTypes)) if (!parserTypes[k].pages.length) parserTypes[k].pages = ["events"];

  // known spelling slips (unfold the long lines first so a word split across two lines is found too)
  let ics = icsText.replace(/\r?\n[ \t]/g, "");
  for (const [re, good] of TYPO_FIXES) ics = ics.replace(re, good);

  let cal;
  try {
    cal = parseCalendar(ics, { now: now.toJSDate(), types: parserTypes, topics: DEFAULT_TOPICS, districts: districts.parserMap, committees: committees.rules, holds, linkFixes });
  } catch (err) {
    console.warn(`[calendar] could not read data/calendar.ics: ${err.message}`);
    return empty;
  }
  const errors = cal.events.flatMap((e) => e.problems.filter((p) => p.severity === "error").map((p) => `${e.summary}: ${p.message}`));
  if (errors.length) console.warn(`[calendar] ${errors.length} problem(s) in calendar entries (run: node scripts/check-calendar.mjs)`);

  /* ---- series (one per master entry) */
  const committeeNames = committees.names;
  const ordered = [...cal.events].sort((a, b) => (a.time.startUtc || "").localeCompare(b.time.startUtc || "") || a.uid.localeCompare(b.uid));
  // page addresses: the title (plus the date for one-time entries). When two repeating entries share a
  // title, the newest gets the plain address and older ones get their start year added.
  const slugByUid = {};
  const usedSlugs = new Set();
  for (const e of [...ordered].reverse()) {
    const base = slugify(e.summary, 60) || "event";
    const plain = e.kind === "series" ? base : `${base}-${e.time.startDate}`;
    let slug = plain;
    if (usedSlugs.has(slug) && e.kind === "series") slug = `${base}-${e.time.startDate.slice(0, 4)}`;
    for (let i = 2; usedSlugs.has(slug); i++) slug = `${plain}-${i}`;
    usedSlugs.add(slug);
    slugByUid[e.uid] = slug;
  }
  const series = [];
  const byUid = {};
  const summaryOf = {}; // uid -> the calendar's own name, for the dates below (s.title may be a calendar.title_en row)
  const staleNoteRows = []; // calendar.note_es.<slug> rows whose English no longer matches the calendar
  for (const e of ordered) {
    const typ = typeMap[e.type] || typeMap.Other;
    const recurring = e.kind === "series";
    const isMeeting = recurring ? typ.is_meeting : typ.is_meeting && !typ.is_event;
    const isEvent = recurring ? typ.is_event && !typ.is_meeting : typ.is_event;
    const slug = slugByUid[e.uid];

    const allDay = !!e.time.allDay;
    const start = allDay ? dayStartIso(e.time.startDate) : e.time.start;
    const end = allDay ? dayStartIso(e.time.endDateExclusive) : e.time.end;
    const days = allDay ? e.time.days : Math.max(1, Math.round(e.time.days || 1));
    const tl = timeLabels(start, end, allDay, recurring ? 1 : days);
    const startLocal = la(start);
    const rule = recurring ? { en: ruleLabel(e.recurrence, "en", startLocal), es: ruleLabel(e.recurrence, "es", startLocal) } : null;
    const when = recurring
      ? { en: allDay ? rule.en : `${rule.en} · ${tl.en}`, es: allDay ? rule.es : `${rule.es} · ${tl.es}` }
      : {
          en: `${dateRangeLabel(e.time.startDate, e.time.endDate, "en")}${allDay && days > 1 ? "" : ` · ${tl.en}`}`,
          es: `${dateRangeLabel(e.time.startDate, e.time.endDate, "es")}${allDay && days > 1 ? "" : ` · ${tl.es}`}`,
        };

    const dref = e.districts || [];
    const own = dref.filter((d) => d.role === "own").map((d) => d.district);
    const hosts = dref.filter((d) => d.role === "host" || d.role === "mention").map((d) => d.district);
    const covers = dref.filter((d) => d.role === "covers").map((d) => d.district);
    const cref = e.committees || [];
    const flyers = (e.images || []).filter((i) => i.driveId).map((i) => flyerOf(i.driveId, i.lang));
    const lastDate = recurring ? e.recurrence.lastDate : e.time.endDate;
    const ended = recurring ? !!(e.recurrence.untilLocal && DateTime.fromISO(e.recurrence.untilLocal) < now) : DateTime.fromISO(e.time.endUtc) < now;
    // "Registration: 8:00 AM" -> "Registration from 8:00 AM" / "Inscripción desde las 8:00 a. m."
    const regIso = e.registration && !allDay ? regStart(e.time.startDate, e.registration) : "";
    const publicText = recurring && isMeeting ? "" : e.body || "";
    // "Zoom" may be printed for its online part only when the entry has Zoom details or names Zoom itself (Location,
    // Note lines, text); a Hybrid / Virtual entry that does not (a conference on its own platform) is just "online"
    const zoomNamed = !!(cleanOnline(e.zoom) || /\bzoom\b/i.test([(e.location && e.location.raw) || "", ...(e.notes || []), e.body || ""].join(" ")));
    // the newest LAST-MODIFIED of the entry and of its edited dates, as a Pacific day: the sitemap's <lastmod>
    // for its pages (read here, before the occurrences drop the calendar's bookkeeping)
    const modified = [e.meta && e.meta.lastModified, ...(e.overrides || []).map((o) => o.meta && o.meta.lastModified)].filter(Boolean).sort().pop();
    // Organizer: lines → the organizations that hold the event (search engines' organizer, and "Hosted by" on the page);
    // their websites go through data/link-fixes.csv like every other link
    const organizers = resolveOrganizers(e.organizers, organizerRegistry)
      .map((o) => ({ ...o, url: o.url ? fixLinks(o.url, linkFixes).text.trim() : "" }));
    for (const o of organizers) if (!o.listed && !o.url) console.warn(`[calendar] ${slug}: "Organizer: ${o.name_en}" is not in data/organizers.csv and gives no website — add a row there, or type the website after the name`);
    // a line with a website only, of no row's site, names nobody: said, not silently dropped
    for (const o of e.organizers || []) if (!o.name && !resolveOrganizers([o], organizerRegistry).length) console.warn(`[calendar] ${slug}: "Organizer: ${o.url}" is not the website of any row in data/organizers.csv — type the organization's name before its website`);

    const s = {
      uid: e.uid, slug, url: `/events/${slug}/`, icsPath: `/events/${slug}.ics`,
      title: englishTitle(e, slug), title_es: spanishTitle(e, committeeNames, slug),
      type: typ.key, typeLabel_en: typ.label_en, typeLabel_es: typ.label_es, color: typ.color, icon: typ.icon, group: typ.group,
      format: e.format || "", language: withDefaultLanguage(typ, e.language), languageAsWritten: e.language || "",
      recurring, isMeeting, isEvent, status: e.status || "confirmed",
      // listed on /newcomers/ too: the entry's "Newcomers: yes / no" line, or else its type's newcomers column
      newcomers: typeof e.newcomers === "boolean" ? e.newcomers : !!typ.newcomers,
      rule_en: rule ? rule.en : "", rule_es: rule ? rule.es : "",
      pattern_en: when.en, pattern_es: when.es,
      dateLabel_en: recurring ? rule.en : dateRangeLabel(e.time.startDate, e.time.endDate, "en"),
      dateLabel_es: recurring ? rule.es : dateRangeLabel(e.time.startDate, e.time.endDate, "es"),
      start, end, allDay, startDate: e.time.startDate, endDate: e.time.endDate, endDateExclusive: e.time.endDateExclusive || null,
      days, multiDay: e.time.startDate !== e.time.endDate,
      durationMin: allDay ? days * 24 * 60 : e.time.durationMinutes || 0,
      timeLabel_en: tl.en, timeLabel_es: tl.es,
      rrule: recurring ? e.recurrence.rrule : "", exdates: recurring ? e.recurrence.exdates : [],
      firstDate: e.time.startDate, lastDate: lastDate || e.time.startDate, ended,
      location: cleanLocation(e.location),
      online: cleanOnline(e.zoom), zoomNamed,
      email: (e.emails[0] || {}).address || "", emails: e.emails.map((x) => x.address),
      web: e.web || "", cost: e.cost || "",
      // Note: lines (English) and Nota: lines (Spanish); pages pick with the calNotes filter
      notes: e.notes || [], note: (e.notes || []).join(" "),
      notes_en: e.notes || [], notes_es: spanishNotes(e, slug, staleNoteRows, linkFixes),
      hasNotaLines: (e.notesEs || []).length > 0, // Nota: lines in Google Calendar itself (dateOwnDetails)
      registration: e.registration || "", registrationStart: regIso,
      registration_en: regIso ? regLabel(e.time.startDate, e.registration, "en") : "",
      registration_es: regIso ? regLabel(e.time.startDate, e.registration, "es") : "",
      topics: e.topics || [],
      covers: e.covers ? { text: e.covers.text, cities: e.covers.cities, districts: covers } : null,
      hosts: [...new Set(hosts)], ownDistricts: own, coversDistricts: covers,
      organizers,
      district: own[0] || hosts[0] || "",
      districts: [...new Set([...own, ...hosts])],
      committee: (cref[0] || {}).committee || "", committeeRole: (cref[0] || {}).role || "",
      committees: cref.map((c) => c.committee), committeeRefs: cref.map((c) => ({ slug: c.committee, role: c.role })),
      // flyers_en / flyers_es: the same flyers, the one labelled in the page's language first (pick with calLoc)
      flyers, flyers_en: flyersFirst(flyers, "en"), flyers_es: flyersFirst(flyers, "es"), hasFlyer: flyers.length > 0, links: cleanLinks(e.links),
      heldFiles: (e.held || []).length,
      about_html: aboutHtml(publicText),
      about_text: publicText,
      // events and finished repeating series long past: kept for the archive, but not offered to search engines
      // (a finished series that a live one with the same title replaces is left out sooner, below)
      noindex: (recurring ? ended : true) && DateTime.fromISO(recurring ? `${lastDate || e.time.startDate}T23:59` : e.time.endUtc, { zone: AREA_TZ }) < now.minus({ days: ONE_OFF_NOINDEX_DAYS }),
      lastModified: modified ? la(modified).toISODate() : "",
      modifiedAt: modified || "", // the same moment in full: the .ics files' DTSTAMP (src/_lib/calendar.js seriesToVevents)
      areaKind: e.areaKind || "",
      next: null, upcomingDates: [], cancelledDates: [], related: [], pastDates: [],
    };
    series.push(s);
    byUid[e.uid] = s;
    summaryOf[e.uid] = e.summary;
  }
  const bySlug = Object.fromEntries(series.map((s) => [s.slug, s]));
  // The page title of a repeating entry gets "– <titleSuffix>" (event.njk; one-time entries carry their date there),
  // so search results and tabs can tell pages apart:
  //  - entries that share a title: a live one gets its pattern ("– Every 3rd Sunday"), a finished one its pattern and
  //    years ("– Every 3rd Sunday · 2023"). The finished one is also kept out of search engines while a live entry
  //    with the same title replaces it;
  //  - an entry named like a district or committee page ("District 5", "GSR School"), or like a committee page's search
  //    title ("Archives Committee", src/_lib/page-titles.js), gets its pattern, a district's meeting "business meeting,
  //    Every 2nd Monday" (calendar.title_suffix.district), so it does not compete with that page.
  // Live entries get no years: the range would end with the build window, look dated and change every year.
  const hubNames = new Set();
  for (const d of districts.list) {
    for (const n of [d.name_en, d.name_es]) if (n) hubNames.add(n.toLowerCase());
    for (const L of ["en", "es"]) hubNames.add(t("calendar.district_n", L, { n: d.nums.join(L === "es" ? " y " : " & ") }).toLowerCase());
  }
  for (const n of Object.values(committees.names)) for (const x of [n.en, n.es, n.meta_en, n.meta_es]) if (x) hubNames.add(x.toLowerCase());
  for (const L of ["en", "es"]) {
    const groups = {};
    for (const s of series) if (s.recurring) (groups[(L === "es" && s.title_es) || s.title] ||= []).push(s);
    for (const [title, g] of Object.entries(groups)) {
      const shared = g.length > 1;
      const hub = hubNames.has(title.toLowerCase());
      if (!shared && !hub) continue;
      const live = g.some((s) => !s.ended);
      for (const s of g) {
        const rule = s[`rule_${L}`];
        if (shared && s.ended) {
          const y1 = s.firstDate.slice(0, 4), y2 = (s.lastDate || s.firstDate).slice(0, 4);
          s[`titleSuffix_${L}`] = `${rule} · ${y1 === y2 ? y1 : `${y1}–${y2}`}`;
          if (live) s.noindex = true;
        } else if (hub && s.type === "District") s[`titleSuffix_${L}`] = t("calendar.title_suffix.district", L, { rule });
        else s[`titleSuffix_${L}`] = rule;
      }
    }
  }

  /* ---- occurrences in the window */
  const raw = expandOccurrences(cal.events, windowStart.toISODate(), windowEnd.toISODate(), { includeCancelled: true });
  // a single date of a repeating entry with IMG: lines of its own: its flyers (occurrence key -> list, shaped like a
  // series' flyers), for the flyer wall
  const ownFlyers = new Map();
  // a single date of a repeating entry with a place, host, flyers, documents or notes of its own (dateOwnDetails):
  // occurrence key -> those details, for the entry's page (s.dateDetails, below)
  const ownDetails = new Map();
  // an expanded date as the pages use it (also for the flyer wall's entries further ahead, below)
  const toOccurrence = (o) => {
    const s = byUid[o.uid];
    const typ = typeMap[o.type] || typeMap[s.type] || typeMap.Other;
    const allDay = !!o.allDay;
    const start = allDay ? dayStartIso(o.startDate) : o.start;
    const end = allDay ? dayStartIso(DateTime.fromISO(o.endDate, { zone: AREA_TZ }).plus({ days: 1 }).toISODate()) : o.end || o.start;
    const days = DateTime.fromISO(o.endDate).diff(DateTime.fromISO(o.startDate), "days").days + 1;
    const tl = timeLabels(start, end, allDay, days);
    const ov = o.override && o.override.fields ? o.override.fields : null;
    const ovImages = ov && ov.images && ov.images.length ? ov.images : null;
    const flyerId = ovImages ? ovImages[0].driveId : s.flyers[0] && s.flyers[0].id;
    // the cover on English / Spanish cards: the flyer labelled in that language first (flyersFirst)
    const coverUrl = (lang) => {
      const l = ovImages ? flyersFirst(ovImages.map((i) => ({ id: i.driveId, lang: i.lang || "" })), lang) : s[`flyers_${lang}`] || s.flyers || [];
      return l[0] && l[0].id ? driveImageUrl(l[0].id, 800) : "";
    };
    const key = `${o.uid}@${la(start).toFormat("yyyyLLddHHmm")}`;
    if (ovImages) ownFlyers.set(key, ovImages.filter((i) => i.driveId).map((i) => flyerOf(i.driveId, i.lang)));
    const own = o.recurring ? dateOwnDetails(o, s) : null;
    if (own) ownDetails.set(key, own);
    // the districts a date edited with a Host: line of its own adds (its host district's page and calendar filter)
    const dateHosts = own ? own.hosts : [];
    return {
      key,
      uid: o.uid, slug: s.slug, url: s.url,
      // a date edited in Google Calendar under a name of its own keeps it; the others show the entry's (englishTitle)
      title: (o.summary && o.summary !== summaryOf[o.uid] && o.summary) || s.title, title_es: (ov && ov.titleEs) || s.title_es,
      type: typ.key, typeLabel_en: typ.label_en, typeLabel_es: typ.label_es, color: typ.color, icon: typ.icon, group: typ.group,
      start, end, allDay, date: o.startDate, endDate: o.endDate, multiDay: o.startDate !== o.endDate,
      timeLabel_en: tl.en, timeLabel_es: tl.es,
      format: o.format || s.format, language: withDefaultLanguage(typ, o.language || s.languageAsWritten),
      recurrenceId: o.recurrenceId || "", isOverride: !!o.isOverride,
      registration_en: s.registration && !allDay ? regLabel(o.startDate, s.registration, "en") : "",
      registration_es: s.registration && !allDay ? regLabel(o.startDate, s.registration, "es") : "",
      city: o.city || (s.location && s.location.city) || "", venue: o.venue || (s.location && s.location.name) || "",
      district: s.district, districts: dateHosts.length ? [...new Set([...s.districts, ...dateHosts])] : s.districts, dateHosts,
      // a date's own place and notes (dateOwnDetails) for its .ics event and add-to-calendar links
      placeRaw: own && own.place ? own.place.raw : "", dateNotes_en: own ? own.notes_en : [], dateNotes_es: own ? own.notes_es : [],
      // and for the /calendar/ page's pop-up (events.json pl)
      ownPlace: own && own.place ? { name: own.place.name, address: own.place.address, mapsUrl: own.place.mapsUrl } : null,
      committee: s.committee, committees: s.committees,
      flyer: flyerId ? driveImageUrl(flyerId, 800) : "", flyer_en: coverUrl("en"), flyer_es: coverUrl("es"),
      hasZoom: !!(o.hasZoom || (s.online && (s.online.zoomId || s.online.joinUrl))),
      zoomNamed: !!(o.hasZoom || s.zoomNamed),
      hasFlyer: !!flyerId,
      recurring: !!o.recurring, status: o.status || "confirmed",
      isMeeting: s.isMeeting, isEvent: s.isEvent, newcomers: s.newcomers,
      pattern_en: s.recurring ? s.rule_en : "", pattern_es: s.recurring ? s.rule_es : "",
    };
  };
  let occurrences = raw.map(toOccurrence);

  // one Sunday, one listing: hide an "Area" series date when a one-off ASC / Assembly / Foro is that day
  const areaOneOffDays = new Set(occurrences.filter((o) => !o.recurring && DEDUPE_AREA_BY.includes(o.type)).map((o) => o.date));
  occurrences = occurrences.filter((o) => !(o.type === "Area" && areaOneOffDays.has(o.date)));
  // compare instants, not strings with different offsets
  for (const o of occurrences) { o._s = Date.parse(o.start); o._e = Date.parse(o.end); }
  occurrences.sort((a, b) => a._s - b._s || a.title.localeCompare(b.title));

  const isUpcoming = (o) => o._e >= nowMs;
  const upcomingAll = occurrences.filter(isUpcoming);
  const upcoming = upcomingAll.filter((o) => o.status !== "cancelled");

  /* ---- per-series dates */
  const occBySlug = {};
  for (const o of occurrences) (occBySlug[o.slug] ||= []).push(o);
  for (const s of series) {
    const list = occBySlug[s.slug] || [];
    const fut = list.filter(isUpcoming);
    s.upcomingDates = fut.slice(0, 8);
    s.next = fut.find((o) => o.status !== "cancelled") || null;
    // its coming dates (of those listed: the next 8) that are on as planned and have details of their own, each with
    // its key, time and those details
    s.dateDetails = s.upcomingDates
      .filter((o) => o.status === "confirmed" && ownDetails.has(o.key))
      .map((o) => ({ key: o.key, date: o.date, start: o.start, end: o.end, timeLabel_en: o.timeLabel_en, timeLabel_es: o.timeLabel_es, ...ownDetails.get(o.key) }));
    s.cancelledDates = list.filter((o) => o.status === "cancelled").map((o) => o.date);
    s.pastDates = list.filter((o) => !isUpcoming(o)).slice(-3).reverse();
    s.occurrenceCount = list.length;
    if (!s.recurring) s.ended = s.ended || (!fut.length && Date.parse(s.end) < nowMs);
  }

  /* ---- related upcoming events (same type first, then same group), one date per series */
  const nextBySeries = new Map();
  for (const o of upcoming) if (!nextBySeries.has(o.slug)) nextBySeries.set(o.slug, o);
  const nexts = [...nextBySeries.values()];
  for (const s of series) {
    const same = nexts.filter((o) => o.slug !== s.slug && o.type === s.type);
    const group = nexts.filter((o) => o.slug !== s.slug && o.type !== s.type && o.group === s.group);
    s.related = [...same, ...group].slice(0, 6);
  }

  /* ---- districts & committees */
  const byDistrict = {};
  const dEntry = (slug) => (byDistrict[slug] ||= { own: null, series: [], hosted: [], coveredBy: [], upcoming: [], events: [], past: [] });
  for (const d of districts.list) dEntry(d.slug);
  for (const s of series) {
    for (const d of s.ownDistricts) { const x = dEntry(d); if (!x.own || (s.recurring && !s.ended && (!x.own.recurring || x.own.ended))) x.own = s; }
  }
  for (const s of series) {
    for (const d of s.ownDistricts) { const x = dEntry(d); if (!x.series.includes(s)) x.series.push(s); }
    for (const d of s.hosts) { const x = dEntry(d); if (!x.series.includes(s)) x.series.push(s); x.hosted.push(s); if (!s.recurring && s.ended) x.past.push(s); }
    for (const d of s.coversDistricts) { const x = dEntry(d); if (s.recurring && !s.ended) x.coveredBy.push(s); }
  }
  for (const [slug, x] of Object.entries(byDistrict)) {
    // own meeting first, then active series, then the rest newest first
    x.series.sort((a, b) => (b === x.own) - (a === x.own) || Number(a.ended) - Number(b.ended) || b.startDate.localeCompare(a.startDate));
    x.past.sort((a, b) => b.startDate.localeCompare(a.startDate));
    const slugs = new Set(x.series.map((s) => s.slug));
    x.upcoming = upcoming.filter((o) => slugs.has(o.slug)).slice(0, 30);
    x.events = upcoming.filter((o) => slugs.has(o.slug) && !o.recurring).slice(0, 12);
  }
  const byCommittee = {};
  const cEntry = (slug) => (byCommittee[slug] ||= { own: [], series: [], upcoming: [], events: [], past: [] });
  for (const slug of Object.keys(committees.rules)) cEntry(slug);
  for (const s of series) {
    for (const ref of s.committeeRefs) {
      // a recovery meeting (a type with newcomers=yes) is a group's, not a committee's: a word in its title ("Young
      // People") or its topic must not list it under the committee's "When we meet" and "Next meeting". Its own page
      // still names the related committee; one that a committee holds (its role e-mail: "own") is on that page
      if (ref.role !== "own" && (typeMap[s.type] || {}).newcomers) continue;
      const x = cEntry(ref.slug);
      x.series.push(s);
      if (ref.role === "own") x.own.push(s);
      if (!s.recurring && s.ended) x.past.push(s);
    }
  }
  for (const x of Object.values(byCommittee)) {
    const rank = (s) => (x.own.includes(s) ? 0 : 1);
    x.series.sort((a, b) => rank(a) - rank(b) || Number(a.ended) - Number(b.ended) || b.startDate.localeCompare(a.startDate));
    x.own.sort((a, b) => Number(a.ended) - Number(b.ended) || b.startDate.localeCompare(a.startDate));
    x.past.sort((a, b) => b.startDate.localeCompare(a.startDate));
    const slugs = new Set(x.series.map((s) => s.slug));
    x.upcoming = upcoming.filter((o) => slugs.has(o.slug)).slice(0, 30);
    x.events = upcoming.filter((o) => slugs.has(o.slug) && !o.recurring).slice(0, 12);
  }

  /* ---- Area meetings */
  const areaMeetings = occurrences.filter((o) => AREA_MEETING_TYPES.includes(o.type));
  const nextAreaMeeting = upcoming.find((o) => NEXT_AREA_TYPES.includes(o.type)) || null;

  /* ---- lists for filters and indexes */
  const typeCounts = {};
  for (const o of upcoming) typeCounts[o.type] = (typeCounts[o.type] || 0) + 1;
  for (const x of types) { x.upcomingCount = typeCounts[x.key] || 0; x.seriesCount = series.filter((s) => s.type === x.key).length; }
  const usedDistricts = new Set(occurrences.flatMap((o) => o.districts));
  const districtList = districts.list
    .filter((d) => usedDistricts.has(d.slug) || d.active)
    .sort((a, b) => a.nums[0] - b.nums[0])
    .map((d) => ({
      slug: d.slug, number: d.number, nums: d.nums,
      label_en: d.name_en || t("calendar.district_n", "en", { n: d.nums.join(" & ") }),
      label_es: d.name_es || t("calendar.district_n", "es", { n: d.nums.join(" y ") }),
      short_en: t("calendar.district_n", "en", { n: d.nums.join(" & ") }),
      short_es: t("calendar.district_n", "es", { n: d.nums.join(" y ") }),
    }));
  const usedCommittees = new Set(occurrences.flatMap((o) => o.committees));
  const committeeList = Object.entries(committees.names)
    .filter(([slug]) => usedCommittees.has(slug))
    .map(([slug, n]) => ({ slug, name_en: n.en, name_es: n.es }))
    .sort((a, b) => a.name_en.localeCompare(b.name_en));
  const topicCounts = {};
  for (const s of series) for (const tp of s.topics) topicCounts[tp] = (topicCounts[tp] || 0) + 1;
  const topics = Object.keys(topicCounts).sort().map((tp) => ({ key: tp, slug: slugify(tp), count: topicCounts[tp] }));
  const cityCounts = {};
  for (const o of upcoming) if (o.city) cityCounts[o.city] = (cityCounts[o.city] || 0) + 1;
  const cities = Object.keys(cityCounts).sort().map((c) => ({ city: c, slug: slugify(c), count: cityCounts[c] }));

  // archive of past entries by year — one-time entries by their date, finished repeating series by their last date (so
  // every finished series' page is linked from somewhere); directory of the regular meetings by type
  const archiveDate = (s) => (s.recurring ? s.lastDate : s.startDate);
  const archiveMap = {};
  for (const s of series) if (s.ended) (archiveMap[archiveDate(s).slice(0, 4)] ||= []).push(s);
  const archive = Object.keys(archiveMap).sort().reverse().map((y) => ({ year: y, items: archiveMap[y].sort((a, b) => archiveDate(b).localeCompare(archiveDate(a))) }));
  const directory = types
    .map((x) => ({ type: x, items: series.filter((s) => s.type === x.key && s.recurring && !s.ended).sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true })) }))
    .filter((g) => g.items.length);

  /* ---- stats */
  const in30 = nowMs + 30 * 864e5, in365 = nowMs + 365 * 864e5;
  const meetingsYear = upcoming.filter((o) => o.isMeeting && o._s <= in365).length;
  const eventsUpcoming = new Set(upcoming.filter((o) => o.isEvent).map((o) => o.slug)).size;
  const stats = {
    series: series.filter((s) => s.recurring && !s.ended).length,
    occurrencesNext30Days: upcoming.filter((o) => o._s <= in30).length,
    meetingsPerMonth: Math.round(meetingsYear / 12),
    eventsUpcoming,
    entries: series.length,
    pastEvents: series.filter((s) => !s.recurring && s.ended).length,
    districtsWithMeetings: Object.values(byDistrict).filter((x) => x.own && !x.own.ended).length,
  };

  // the coming week (for "This week" lists); the browser drops what has passed
  const soon = upcoming.filter((o) => o._s < nowMs + 8 * 864e5).slice(0, 60);
  // upcoming events, one date per entry (for flyer walls)
  const seenEv = new Set();
  const featuredEvents = upcoming.filter((o) => o.isEvent && !seenEv.has(o.slug) && seenEv.add(o.slug));
  // one-time entries that start after the window (a convention years ahead): no dates in any list above, so /events/
  // links their pages from its "Further ahead" list, soonest first (repeating entries are in the directory already;
  // cancelled ones are left out, as in the lists above)
  const furtherAhead = series
    .filter((s) => !s.recurring && !s.ended && !s.occurrenceCount && s.status !== "cancelled" && Date.parse(s.start) >= windowEnd.toMillis())
    .sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.title.localeCompare(b.title));
  // every upcoming entry with a flyer, for /calendar/flyers/: the window's dates, then the entries further ahead that have
  // one, at their own dates (expanded here for the wall only: they stay out of every other list)
  const aheadDates = furtherAhead
    .filter((s) => s.hasFlyer)
    .flatMap((s) => expandOccurrences(cal.events.filter((e) => e.uid === s.uid), s.firstDate, DateTime.fromISO(s.lastDate).plus({ days: 1 }).toISODate()))
    .map(toOccurrence);
  const wall = flyerWall([...upcoming, ...aheadDates], { bySlug, ownFlyers, typeMap, districtList });
  // what /newcomers/ lists (s.newcomers: a "Newcomers:" line, or the type's newcomers column): the live repeating series
  // with a date still to come (s.next: its next date that is not cancelled), and the one-time dates still to come.
  // The series go by weekday (Sunday first, as the calendar's day filter) and time of day, then title: an order that
  // stays put as the weeks pass (by next date it would flip each time one of them met, and the page's sitemap date with
  // it: scripts/sitemap-dates.mjs reads the cards in order). until: the end of the last of all their dates in the
  // calendar's window, when the page's section goes by itself (data-hide-after)
  const weekSlot = (s) => { const d = la(s.start); return (d.weekday % 7) * 1440 + d.hour * 60 + d.minute; };
  const ncMeetings = series
    .filter((s) => s.recurring && !s.ended && s.status !== "cancelled" && s.newcomers && s.next)
    .sort((a, b) => weekSlot(a) - weekSlot(b) || a.title.localeCompare(b.title));
  const ncEvents = upcoming.filter((o) => o.newcomers && !o.recurring && o.status !== "cancelled");
  const ncLast = [...ncMeetings.flatMap((s) => occBySlug[s.slug] || []), ...ncEvents].reduce((a, o) => (!a || o._e > a._e ? o : a), null);
  const newcomers = { meetings: ncMeetings, events: ncEvents, until: ncLast ? ncLast.end : "" };
  for (const o of occurrences) { delete o._s; delete o._e; }
  // single dates of a repeating entry that were moved, retitled or cancelled (for the .ics files)
  const instancesBySlug = {};
  for (const o of occurrences) if (o.recurring && o.isOverride && o.recurrenceId) (instancesBySlug[o.slug] ||= []).push(o);

  return {
    ...empty,
    ok: true,
    calendarName: cal.calendar.name,
    committeeRules: committees.source,
    types, typeMap,
    series, bySlug,
    occurrences,
    upcoming,
    // service meetings (the home page's "This week in service"): a series whose type has newcomers=yes is a recovery
    // meeting (the series' type, as for o.isMeeting and o.newcomers: not that of one date retyped in Google Calendar)
    upcomingMeetings: upcoming.filter((o) => o.isMeeting && !(typeMap[(byUid[o.uid] || o).type] || {}).newcomers),
    upcomingEvents: upcoming.filter((o) => o.isEvent),
    upcomingWithCancelled: upcomingAll,
    areaMeetings,
    nextAreaMeeting,
    nextAreaMeetings: upcoming.filter((o) => NEXT_AREA_TYPES.includes(o.type)).slice(0, 4),
    soon, featuredEvents,
    flyerWall: wall,
    byDistrict, byCommittee,
    pages: LANGS.flatMap((lang) => series.map((item) => ({ lang, item }))),
    stats,
    districts: districtList, committees: committeeList, topics, cities,
    archive, directory, furtherAhead,
    newcomers,
    instancesBySlug,
    heldFiles: holds.size,
    staleNoteRows,
  };
}
