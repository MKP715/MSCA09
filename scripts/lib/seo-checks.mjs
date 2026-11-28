// What the built pages tell search engines and link previews, checked by scripts/check-site.mjs (it reads only _site):
//
//   pageSeo(html)                 -> the facts of one page's <head> (and its JSON-LD), read once in check-site's page loop
//   checkSeo({ pages, base, sitemap, dataFiles }) -> { errors: [[where, message]], warnings: [[where, message]] }
//   linksToStubs(links, pages)    -> warnings: pages of this site that link a forwarding page
//   checkSecurityTxt(text, now)   -> warnings: /.well-known/security.txt missing, without Contact, or expiring
//
// pages: Map of the page's path in the site ("/districts/d05/", "/404.html") -> pageSeo(html); base: the site's own
// address with a final "/" ("https://msca09aa.org/", from robots.txt); sitemap: the text of /sitemap.xml; dataFiles:
// [[path, bytes]] of /assets/data/*.json.
//
// Errors (they stop the deploy; each is a template or data mistake that would reach search engines or chat apps):
//   link previews   a page without og:title, og:description, og:url, og:image (an https address), og:image:alt,
//                   og:site_name, og:locale or twitter:card; an indexable page whose og:url is not its canonical; a
//                   forwarding page without og:title or og:image
//   indexing        a sitemap address that is not an indexable page naming itself as canonical; an indexable page
//                   missing from the sitemap, or naming another canonical; a language alternate (hreflang) that leads
//                   to a missing, noindex or forwarding page, does not link back, or differs from the sitemap's; a
//                   noindex or forwarding page with language alternates; a forwarding page whose new page is itself
//                   a forwarding page
//   structured data JSON-LD that does not parse; a null or "" value; a url, item, image, logo or sameAs that is not
//                   an absolute address; a BreadcrumbList whose positions are not 1, 2, 3 … or whose links are
//                   not the canonical address of an indexable page in the page's language; an Event without name,
//                   startDate, location, eventStatus or eventAttendanceMode, or ending before it starts; a reference
//                   ({"@id": …}) to a node that no page describes
//   pictures        an image preload (<link rel="preload" as="image" imagesrcset>) that is not exactly the srcset and
//                   sizes of a picture on the page: the browser would download the picture twice
// Warnings (what calendar and CSV edits bring in, which must never stop a deploy): a forwarding page whose new page is
// noindex (an event page becomes noindex two years after the event); a JSON-LD address that is http, not https (a
// website typed in an Organizer: line or in data/districts.csv); a Drive flyer as og:image without og:image:width /
// height (data/flyer-sizes.json has no size for it yet: `npm run fetch` adds it); internal links to forwarding pages;
// a data file the browser loads (/assets/data/*.json) over 1.5 MB.

const decode = (s) =>
  String(s ?? "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCodePoint(parseInt(n, 16)));

/** The attributes of one start tag ("<meta property="og:title" content="…">") as a plain object (values decoded). */
function attrs(tag) {
  const out = {};
  for (const m of tag.matchAll(/\s([\w:-]+)(?:\s*=\s*"([^"]*)")?/g)) out[m[1].toLowerCase()] = decode(m[2] ?? "");
  return out;
}

/** The facts of one built page that checkSeo needs. */
export function pageSeo(html) {
  const end = html.search(/<\/head>/i);
  const head = end < 0 ? html : html.slice(0, end);
  const meta = {}; // property or name -> [content, …]
  let refresh = "";
  let noindex = false;
  for (const [tag] of head.matchAll(/<meta\b[^>]*>/gi)) {
    const a = attrs(tag);
    if ((a["http-equiv"] || "").toLowerCase() === "refresh") refresh = a.content || "";
    const k = a.property || a.name;
    if (!k || a.content === undefined) continue;
    (meta[k] ||= []).push(a.content);
    if (k === "robots" && /noindex/i.test(a.content)) noindex = true;
  }
  const canonical = [];
  const hreflang = []; // [code, href]
  const preloads = []; // { srcset, sizes, media }
  for (const [tag] of head.matchAll(/<link\b[^>]*>/gi)) {
    const a = attrs(tag);
    const rel = (a.rel || "").toLowerCase();
    if (rel === "canonical") canonical.push(a.href || "");
    else if (rel === "alternate" && a.hreflang) hreflang.push([a.hreflang, a.href || ""]);
    else if (rel === "preload" && a.as === "image" && a.imagesrcset) preloads.push({ srcset: a.imagesrcset, sizes: a.imagesizes || "", media: a.media || "" });
  }
  // the srcset + sizes of every picture the page shows (an <img>, or a <source> of a <picture>)
  const pictures = new Set();
  if (preloads.length)
    for (const [tag] of html.matchAll(/<(?:img|source)\b[^>]*\ssrcset="[^"]*"[^>]*>/gi)) {
      const a = attrs(tag);
      pictures.add(`${a.srcset}\u0000${a.sizes || ""}`);
    }
  const ld = [...html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const lang = (/<html\b[^>]*\slang="([^"]*)"/i.exec(html) || [])[1] || "";
  const m = /^\s*0\s*;\s*url\s*=\s*(.+?)\s*$/i.exec(refresh);
  return { meta, stub: !!m, refreshTo: m ? m[1] : "", legacy: !!meta["msca-legacy-redirect"], noindex, canonical, hreflang, preloads, pictures, ld, lang };
}

const HTTPS = /^https:\/\/[^\s/]+\.[^\s/]+(\/\S*)?$/;
const URL_KEYS = new Set(["url", "item", "image", "logo", "sameAs"]);
const LINK_PREVIEW = ["og:title", "og:description", "og:url", "og:image", "og:image:alt", "og:site_name", "og:locale", "twitter:card"];
const DRIVE_PICTURE = /^https:\/\/lh3\.googleusercontent\.com\//;
const DATA_FILE_WARN = 1_500_000;

/** Everything checkSeo finds, as [where, message] pairs. */
export function checkSeo({ pages, base, sitemap = "", dataFiles = [] }) {
  const errors = [];
  const warnings = [];
  const err = (where, msg) => errors.push([where, msg]);
  const warn = (where, msg) => warnings.push([where, msg]);
  const own = String(base || "").replace(/\/?$/, "/");
  const abs = (rel) => own + rel.replace(/^\//, "");
  // an address of this site -> the page built there (by its path in the site), or null
  const relOf = (u) => {
    const s = String(u || "").split("#")[0];
    if (!own || !s.startsWith(own)) return null;
    return "/" + s.slice(own.length);
  };
  const pageAt = (u) => {
    const r = relOf(u);
    return r === null ? null : pages.get(r) || null;
  };
  const kind = (p) => (!p ? "missing" : p.stub ? "a forwarding page" : p.noindex ? "noindex" : "indexable");
  const isEs = (rel) => rel === "/es/" || rel.startsWith("/es/");

  // ---- the sitemap: address -> its language alternates ("en=https://…")
  const inSitemap = new Map();
  for (const [, block] of sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = decode((/<loc>([^<]*)<\/loc>/.exec(block) || [])[1] || "").trim();
    const alts = [...block.matchAll(/<xhtml:link\b[^>]*>/g)].map(([tag]) => attrs(tag)).map((a) => `${a.hreflang}=${a.href}`);
    if (loc) inSitemap.set(loc, alts.sort());
  }
  for (const [loc] of inSitemap) {
    const p = pageAt(loc);
    if (!p || p.stub || p.noindex) err("/sitemap.xml", `${loc} is in the sitemap, but that address is ${kind(p)} — the sitemap lists indexable pages only`);
    else if (p.canonical[0] !== loc) err("/sitemap.xml", `${loc} is in the sitemap, but the page names ${p.canonical[0] || "no"} canonical address`);
  }

  // ---- @id: every node that describes something, and every reference to one ({"@id": …} alone)
  const described = new Set();
  const references = []; // [page, id]
  const unsized = []; // pages whose og:image is a Drive flyer without its size
  const plainHttp = new Map(); // a JSON-LD address that is http or malformed, not https -> the pages that give it

  for (const [rel, p] of pages) {
    const self = abs(rel);
    const where = rel;
    const one = (k) => (p.meta[k] || [])[0];
    // ---- link previews
    if (p.stub) {
      for (const k of ["og:title", "og:image"]) if (!one(k)) err(where, `forwarding page without ${k}: a link to the old address shared in a chat app shows no card (partials/redirect-head.njk)`);
    } else {
      for (const k of LINK_PREVIEW) if (!String(one(k) || "").trim()) err(where, `no <meta ${k.startsWith("twitter:") ? "name" : "property"}="${k}"> — link previews (Facebook, WhatsApp, X …) need it (layouts/base.njk)`);
    }
    const img = one("og:image");
    if (img && !HTTPS.test(img)) err(where, `og:image "${img}" is not an absolute https address`);
    if (img && DRIVE_PICTURE.test(img) && !(one("og:image:width") && one("og:image:height"))) unsized.push(where);

    // ---- indexing
    const indexable = !p.stub && !p.noindex;
    if (indexable) {
      if (p.canonical.length !== 1 || p.canonical[0] !== self) err(where, `an indexable page must name itself as canonical (${self}); it names ${p.canonical.join(", ") || "none"}`);
      if (one("og:url") && one("og:url") !== p.canonical[0]) err(where, `og:url ${one("og:url")} is not the canonical address ${p.canonical[0] || "(none)"}`);
      if (sitemap && !inSitemap.has(self)) err(where, `an indexable page that is not in /sitemap.xml (sitemapEntries in eleventy.config.js leaves it out; mark it noindex, or let the sitemap list it)`);
    }
    if (p.hreflang.length) {
      if (!indexable) err(where, `a ${kind(p)} page names language alternates (hreflang): only indexable pages may`);
      const list = p.hreflang.map(([c, h]) => `${c}=${h}`).sort();
      if (!p.hreflang.some(([c, h]) => c !== "x-default" && h === self)) err(where, `the language alternates (hreflang) do not include the page itself`);
      for (const [c, h] of p.hreflang) {
        if (h === self) continue;
        const t = pageAt(h);
        if (!t || t.stub || t.noindex) err(where, `hreflang="${c}" leads to ${h}, which is ${kind(t)} — an alternate must be an indexable page`);
        else if (c !== "x-default" && !t.hreflang.some(([, b]) => b === self)) err(where, `hreflang="${c}" leads to ${h}, which does not link back to this page`);
      }
      const sm = inSitemap.get(self);
      if (indexable && sm && sm.join(" ") !== list.join(" ")) err(where, `the language alternates differ from the sitemap's: page ${list.join(" ") || "none"}, sitemap ${sm.join(" ") || "none"}`);
    } else if (indexable && (inSitemap.get(self) || []).length) {
      err(where, `the sitemap names language alternates for this page, the page names none`);
    }
    if (p.stub) {
      let to = "";
      try {
        to = new URL(p.refreshTo, self).href;
      } catch {}
      const t = pageAt(to);
      // a chain is a mistake in the rows; a noindex new page comes by itself (an event page two years after the event,
      // a series another one replaced: src/_data/calendar.js), so it only warns
      if (t && t.stub) err(where, `forwards to ${to.split("#")[0]}, which is a forwarding page — forward to the page itself (no chains)`);
      else if (t && t.noindex)
        warn(where, `forwards to ${to.split("#")[0]}, which is noindex (an event that has aged out of search engines, or a series another one replaced): point its row in data/redirects.csv at the calendar or a live page`);
    }

    // ---- structured data
    if (p.ld.length) {
      for (const raw of p.ld) {
        let data;
        try {
          data = JSON.parse(raw);
        } catch (e) {
          err(where, `JSON-LD does not parse (${e.message}): ${raw.trim().slice(0, 120)}`);
          continue;
        }
        const walk = (v, at) => {
          if (v === null) return err(where, `JSON-LD ${at} is null — leave the property out instead`);
          if (v === "") return err(where, `JSON-LD ${at} is "" — leave the property out instead`);
          if (Array.isArray(v)) return v.forEach((x, i) => walk(x, `${at}[${i}]`));
          if (typeof v !== "object") return;
          const keys = Object.keys(v);
          if (typeof v["@id"] === "string") {
            if (keys.length === 1) references.push([where, v["@id"]]);
            else described.add(v["@id"]);
          }
          for (const k of keys) {
            const x = v[k];
            // a relative address is a template mistake; an http one (or a malformed one) can come from the data
            // (an Organizer: line's website, a district's website in data/districts.csv), so it only warns
            if (URL_KEYS.has(k))
              for (const u of [].concat(x))
                if (typeof u !== "string" || HTTPS.test(u)) continue;
                else if (!/^https?:\/\//i.test(u)) err(where, `JSON-LD ${at}.${k} "${u}" is not an absolute address`);
                else (plainHttp.get(u) || plainHttp.set(u, []).get(u)).push(where);
            walk(x, `${at}.${k}`);
          }
          const type = [].concat(v["@type"] || []);
          if (type.includes("BreadcrumbList")) crumbs(v.itemListElement, rel, self, where, indexable);
          if (type.includes("Event")) {
            for (const k of ["name", "startDate", "location", "eventStatus", "eventAttendanceMode"])
              if (v[k] === undefined) err(where, `JSON-LD Event "${v.name || "?"}" has no ${k} (Google's event results need it)`);
            if (v.startDate && v.endDate && Date.parse(v.endDate) < Date.parse(v.startDate)) err(where, `JSON-LD Event "${v.name || "?"}" ends (${v.endDate}) before it starts (${v.startDate})`);
          }
        };
        walk(data, "$");
      }
    }

    // ---- pictures
    for (const pl of p.preloads)
      if (!p.pictures.has(`${pl.srcset}\u0000${pl.sizes}`))
        err(where, `the image preload${pl.media ? ` for ${pl.media}` : ""} (${pl.srcset.split(",")[0]} …) is not the srcset and sizes of a picture on the page: the browser would download the picture twice`);
  }

  // BreadcrumbList: positions 1 … n; every link is the canonical address of an indexable page in the page's language
  function crumbs(items, rel, self, where, indexable) {
    const list = [].concat(items || []);
    list.forEach((it, i) => {
      if (!it || it.position !== i + 1) err(where, `BreadcrumbList item ${i + 1} has position ${it && it.position} (positions run 1, 2, 3 …)`);
      if (!it || !String(it.name || "").trim()) err(where, `BreadcrumbList item ${i + 1} has no name`);
      const u = it && typeof it.item === "string" ? it.item : it && it.item && it.item["@id"];
      if (!u) return;
      if (u === self) {
        if (!indexable) err(where, `BreadcrumbList links this ${kind(pages.get(rel))} page itself`);
        return;
      }
      const t = pageAt(u);
      const r = relOf(u);
      if (!t || t.stub || t.noindex || t.canonical[0] !== u) err(where, `BreadcrumbList item ${i + 1} links ${u}, which is ${t && !t.stub && !t.noindex ? `not its canonical address (${t.canonical[0]})` : kind(t)}`);
      else if (isEs(r) !== isEs(rel)) err(where, `BreadcrumbList item ${i + 1} links ${u}, a page in the other language`);
    });
  }

  for (const [where, id] of references) if (!described.has(id)) err(where, `JSON-LD refers to {"@id": "${id}"}, which no page of the site describes`);

  for (const [u, at] of plainHttp) {
    const on = [...new Set(at)];
    warn(
      "structured data",
      `"${u}" is not an https address, yet ${on.length} page(s) give it in their JSON-LD (e.g. ${on.slice(0, 3).join(", ")}): ` +
        "write the website with https:// (the Organizer: line in Google Calendar, data/organizers.csv, or the website in data/districts.csv)",
    );
  }

  if (unsized.length)
    warn(
      "link previews",
      `${unsized.length} page(s) give a Drive flyer as their picture without og:image:width / og:image:height (e.g. ${unsized.slice(0, 3).join(", ")}): ` +
        "data/flyer-sizes.json has no size for it yet; `npm run fetch` adds it (commit the file)",
    );

  for (const [file, bytes] of dataFiles)
    if (bytes > DATA_FILE_WARN) warn(file, `is ${(bytes / 1_000_000).toFixed(2)} MB: pages load it in the browser, and a file this large is slow on phones — lighten its rows`);

  return { errors, warnings };
}

/** /.well-known/security.txt (src/pages/security-txt.11ty.js): warnings ([where, message]) when it is missing, has no
 *  Contact, or expires within 30 days of now (an expired file is invalid, RFC 9116). text: the file, or null. */
export function checkSecurityTxt(text, now = Date.now()) {
  const where = "/.well-known/security.txt";
  if (text == null) return [[where, "is not built: email_footer in data/settings.csv must be an @msca09aa.org role mailbox, and panel_years must name the panel's years"]];
  const out = [];
  if (!/^Contact:\s*\S+/m.test(text)) out.push([where, "has no Contact line"]);
  const exp = Date.parse((/^Expires:\s*(\S+)/m.exec(text) || [])[1] || "");
  if (!Number.isFinite(exp)) out.push([where, "has no valid Expires line"]);
  else if (exp < now + 30 * 86_400_000)
    out.push([where, `${exp < now ? "expired" : "expires"} on ${new Date(exp).toISOString().slice(0, 10)}: set panel_years in data/settings.csv for the new panel (README "When the panel rotates")`]);
  return out;
}

/** Internal links to forwarding pages, grouped by the forwarding page: warnings ([where, message]). links: Map of
 *  page path -> Set of the site paths it links ("/prf2028/"); pages: as for checkSeo. */
export function linksToStubs(links, pages) {
  const by = new Map();
  for (const [from, set] of links)
    for (const to of set) {
      const p = pages.get(to);
      if (p && p.stub) (by.get(to) || by.set(to, []).get(to)).push(from);
    }
  return [...by].map(([to, from]) => [to, `is a forwarding page, yet ${from.length} page(s) link it (e.g. ${from.slice(0, 3).join(", ")}) — link its new page instead`]);
}
