// Values every page gets automatically.
//  - lang: the page's language object. Pages that paginate over `langs`
//    alias it as `lang`; detail pages paginate over `{ lang, item }` entries
//    aliased as `entry`. Everything else is English.
//  - title / description: pages may give a text key (title_key, description_key)
//    from data/text/*.csv instead of a literal title.
//  - metaTitle: the title for search results and link previews when it should say more than the page's
//    heading (front matter `meta_title_key`, or a page computes `metaTitle` itself). base.njk uses it in
//    <title> and og:title; the h1, breadcrumbs, share buttons and site search keep `title`.
//  - ogImageAlt: what the link-preview picture shows; pages may give a text key (og_image_alt_key) instead
//    (event pages compute their own: "Flyer: …").
//  - ogImageWidth / ogImageHeight / ogImageType: the size of the link-preview picture when the page gives none and
//    its ogImage is a Drive flyer (an event page's flyer, the contributions flyer) whose size scripts/fetch-calendar.mjs
//    recorded in data/flyer-sizes.json; without a size, nothing (base.njk then leaves the tags out).
//  - searchSkip: true keeps the page out of the site search (front matter
//    `searchExclude: true`; one-off events that are over are left out automatically).
//  - searchType: what kind of page this is, stored with the search index.
//  - searchAlso: extra words for the site search only, never shown (front matter `searchAlso:`); a district page
//    also gets the short forms of its number (D5, D05, District 05) and the old district numbers it now serves.
//  - altNoindex: true when the same page in the other language is kept out of search engines,
//    so base.njk and the sitemap link no language alternate (front matter `altNoindex: true`;
//    the English Delegate's Corner posts get it automatically, their Spanish copies are noindex).
//  - altIndexable: true when the same page in the other language exists and search engines may index it, by the same
//    test as the sitemap (sitemapEntries in eleventy.config.js), and altNoindex is not set: only then does base.njk
//    link it as a language alternate (hreflang, og:locale:alternate), so the page and the sitemap always agree.
//  - editSource: the file a volunteer edits to change what this page shows (footer link).
//    A page may set `source:` in its front matter ("data/faq.csv", or a folder ending in "/").
import fs from "node:fs";
import path from "node:path";
import { LANGS, t, altUrl } from "../_lib/i18n.js";
import { DATA_DIR } from "../_lib/csv.js";
import { driveImageUrl } from "../_lib/calendar.js";

const pickLang = (data) => data.lang || data.entry?.lang || LANGS[0];

// data/flyer-sizes.json: Drive id -> [width, height, type] of the flyer's link-preview picture, the exact address
// driveImageUrl(id, 1200) (= the driveImg(1200) filter) that event pages and the contributions page give as ogImage.
let flyerSizes = {};
try {
  flyerSizes = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "flyer-sizes.json"), "utf8"));
} catch {}
const flyerSize = (ogImage) => {
  const id = (/^https:\/\/lh3\.googleusercontent\.com\/d\/([A-Za-z0-9_-]{20,})=/.exec(String(ogImage || "")) || [])[1];
  const s = id && ogImage === driveImageUrl(id, 1200) ? flyerSizes[id] : null;
  return Array.isArray(s) && s[0] > 0 && s[1] > 0 ? s : null;
};

// The addresses search engines may index, as the sitemap counts them (sitemapEntries in eleventy.config.js): pages in
// collections (forwarding pages never are) whose address ends in "/", without noindex, and no event page of a series
// marked noindex. Worked out once per build (one collections.all array).
const indexableUrls = new WeakMap();
function indexableSet(all) {
  if (!Array.isArray(all)) return new Set();
  let set = indexableUrls.get(all);
  if (!set) {
    const noindex = (p) => !!p.data?.noindex || !!(/^\/(es\/)?events\//.test(p.url) && p.data?.entry?.item?.noindex);
    set = new Set(all.filter((p) => p.url && p.url.endsWith("/") && !p.data?.eleventyExcludeFromCollections && !noindex(p)).map((p) => p.url));
    if (all.length) indexableUrls.set(all, set);
  }
  return set;
}

// The English path of the page ("/es/districts/d05/" → "/districts/d05/").
const enPath = (data) => String(data.page?.url || "/").replace(/^\/es(\/|$)/, "/");

// A single event that has already ended: still published, but not worth finding in search.
const pastOneOff = (data) => {
  const it = data.entry?.item;
  return !!(it && /^\/events\//.test(String(it.url || "")) && !it.recurring && it.ended);
};

// A district page (/districts/d05/): the ways people write its number that the page itself never shows
// ("D5", "D05", "District 05": the calendar says "D09 GSR School", the e-mails are d05dcmc@…), and the numbers
// of former districts it now serves ("District 11" → District 8, "District 13" → District 2).
const districtForms = (data) => {
  const d = data.entry?.item;
  if (!d || !Array.isArray(d.nums) || !d.nums.length || !/^\/districts\/[^/]+\/$/.test(enPath(data))) return "";
  const word = pickLang(data).code === "es" ? "Distrito" : "District";
  const bySlug = data.districts?.bySlug || {};
  const [n, ...more] = d.nums;
  const old = [...new Set([...more, ...(d.mergedHere || []).flatMap((s) => bySlug[s]?.nums || [])])].filter((x) => x !== n);
  const padded = (x) => (x < 10 ? ` D0${x} ${word} 0${x}` : "");
  return [`D${n}${padded(n)}`, ...old.map((x) => `D${x}${padded(x)} ${word} ${x}`)].join(" ");
};

const TYPES = [
  [/^\/$/, "home"],
  [/^\/(calendar|events)\//, "event"],
  [/^\/districts\//, "district"],
  [/^\/committees\//, "committee"],
  [/^\/documents\//, "document"],
  [/^\/service\/delegate\/posts\//, "post"],
  [/^\/service\//, "service"],
];

// Which file holds the information on a page. "#…" anchors point into README.md.
const SOURCES = [
  [/^\/(calendar|events)\//, "README.md#adding-something-to-the-calendar"],
  [/^\/districts\//, "data/districts.csv"],
  [/^\/committees\//, "data/committees.csv"],
  [/^\/about\/panel\//, "data/trusted-servants.csv"],
  [/^\/contact\//, "data/trusted-servants.csv"],
  [/^\/about\/structure\//, "data/text/service.csv"],
  [/^\/about\//, "data/text/content.csv"],
  [/^\/documents\//, "data/documents/"],
  [/^\/service\/motions\//, "data/motions.csv"],
  [/^\/service\/delegate\/$/, "data/gsc.csv"],
  [/^\/service\//, "data/text/service.csv"],
  [/^\/resources\//, "data/resources.csv"],
  [/^\/newcomers\//, "data/central-offices.csv"],
  [/^\/contribute\//, "data/text/content.csv"],
];

export default {
  lang: (data) => pickLang(data),
  title: (data) => (data.title_key ? t(data.title_key, pickLang(data)) : data.title),
  metaTitle: (data) => (data.meta_title_key ? t(data.meta_title_key, pickLang(data)) : data.metaTitle),
  description: (data) => (data.description_key ? t(data.description_key, pickLang(data)) : data.description),
  ogImageAlt: (data) => (data.og_image_alt_key ? t(data.og_image_alt_key, pickLang(data)) : data.ogImageAlt),
  // (each reads its own value first, then ogImage, so Eleventy works them out after a page's computed ogImage)
  ogImageWidth: (data) => data.ogImageWidth || flyerSize(data.ogImage)?.[0] || "",
  ogImageHeight: (data) => data.ogImageHeight || flyerSize(data.ogImage)?.[1] || "",
  ogImageType: (data) => data.ogImageType || flyerSize(data.ogImage)?.[2] || "",
  searchSkip: (data) => !!data.searchExclude || pastOneOff(data),
  altNoindex: (data) => {
    if (data.altNoindex) return true;
    // src/content/delegate/*.md: the Spanish copy repeats the English text and is noindex (delegate.11tydata.js)
    const input = String(data.page?.inputPath || "").replace(/\\/g, "/");
    return /(^|\/)src\/content\/delegate\/[^/]+\.md$/i.test(input) && pickLang(data).code === "en";
  },
  altIndexable: (data) => {
    // (collections.all is read first, so Eleventy works this out once the collections exist)
    const set = indexableSet(data.collections?.all);
    if (data.altNoindex || !data.page?.url) return false;
    return set.has(altUrl(data.page.url, pickLang(data)));
  },
  searchType: (data) => {
    const p = enPath(data);
    return data.searchType || (TYPES.find(([re]) => re.test(p)) || [])[1] || "page";
  },
  searchAlso: (data) => [data.searchAlso, districtForms(data)].filter(Boolean).join(" "),
  editSource: (data) => {
    if (data.source) return data.source;
    const input = String(data.page?.inputPath || "").replace(/^\.\//, "");
    // Pages written in Markdown (delegate posts) are edited in their own file.
    if (/\.md$/i.test(input)) return input;
    const p = enPath(data);
    return (SOURCES.find(([re]) => re.test(p)) || [])[1] || "data/";
  },
};
