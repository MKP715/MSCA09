// /opensearch.xml (English) and /es/opensearch.xml (Spanish): the site search as an OpenSearch description, so a
// browser can offer it among its search engines (Firefox, Edge and Safari; Chrome adds it as an inactive site search
// the visitor can switch on). Searching from there opens the site's search box with the words: /?q=<words> on the
// home page (/es/?q=… in Spanish; src/assets/js/app.js reads it). layouts/base.njk links the file in the page's
// language (<link rel="search">). Search engines do not use it — it is a convenience for people who search the site
// often (and no WebSite SearchAction: Google retired the sitelinks search box in 2024).
// Its words: search.opensearch_name (16 characters at most) and search.opensearch_description in
// data/text/common.csv; the addresses use site.url, like robots.txt. No build date: the file changes only when they do.
import { t } from "../_lib/i18n.js";

export const data = {
  pagination: { data: "langs", size: 1, alias: "osLang", addAllPagesToCollections: false },
  permalink: (d) => (d.osLang.code === "es" ? "/es/opensearch.xml" : "/opensearch.xml"),
  eleventyExcludeFromCollections: true,
  layout: false,
};

const xml = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function render(d) {
  const L = d.osLang.code === "es" ? "es" : "en";
  const base = String(d.site?.url || "https://msca09aa.org").replace(/\/$/, "");
  const home = `${base}${L === "es" ? "/es" : ""}/`;
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<OpenSearchDescription xmlns="http://a9.com/-/spec/opensearch/1.1/" xmlns:moz="http://www.mozilla.org/2006/browser/search/">',
    `  <ShortName>${xml(t("search.opensearch_name", L))}</ShortName>`,
    `  <Description>${xml(t("search.opensearch_description", L))}</Description>`,
    "  <InputEncoding>UTF-8</InputEncoding>",
    `  <Language>${L === "es" ? "es-US" : "en-US"}</Language>`,
    `  <Image width="32" height="32" type="image/png">${xml(base)}/favicon-32.png</Image>`,
    `  <Url type="text/html" method="get" template="${xml(home)}?q={searchTerms}"/>`,
    `  <Url type="application/opensearchdescription+xml" rel="self" template="${xml(home)}opensearch.xml"/>`,
    `  <moz:SearchForm>${xml(home)}</moz:SearchForm>`,
    "</OpenSearchDescription>",
    "",
  ].join("\n");
}
