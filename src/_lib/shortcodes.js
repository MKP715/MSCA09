// Shortcodes: {% icon "name", "classes" %} and {% image "path", "alt", "sizes" %}; iconSprite, the transform that gives
// each page the icons it uses (eleventy.config.js).
import fs from "node:fs";
import path from "node:path";
import Image from "@11ty/eleventy-img";

const ICON_DIR = path.join(process.cwd(), "node_modules", "lucide-static", "icons");
const iconCache = new Map();

// Old names used in CSVs → Lucide names (Lucide renames icons now and then).
const ICON_ALIASES = {
  "calendar-days": "calendar-days",
  "map-location-dot": "map",
  "people-group": "users",
  "box-archive": "archive",
  "hand-holding-heart": "hand-heart",
  "tower-broadcast": "radio-tower",
  "universal-access": "accessibility",
  "file-lines": "file-text",
  "circle-question": "circle-help",
  "door-open": "door-open",
  "house": "house",
  home: "house",
  gavel: "gavel",
  landmark: "landmark",
  newspaper: "newspaper",
};

// Site-only names: a Lucide icon drawn turned. "service-triangle" = A.A.'s upside-down service triangle (pointing
// down, as on Home and the Panel logo) — use it in templates and CSVs wherever the icon stands for the triangle.
const ICON_TURNED = {
  "service-triangle": ["triangle", "rotate-180"],
};

// One Lucide file, read once: { id: its file name ("circle" for an unknown name), attrs: the attributes of its <svg>
// without class and size, inner: its drawing }.
function lucide(resolved, key = resolved) {
  let icon = iconCache.get(resolved);
  if (icon === undefined) {
    const file = path.join(ICON_DIR, `${resolved}.svg`);
    const svg = /^[a-z0-9-]+$/.test(resolved) && fs.existsSync(file) ? fs.readFileSync(file, "utf8") : "";
    const m = /<svg\b([^>]*)>([\s\S]*)<\/svg>/.exec(svg.replace(/<!--[\s\S]*?-->/g, ""));
    icon = m
      ? {
          id: resolved,
          // one space between attributes (the line breaks of the file are not enough once removed)
          attrs: m[1].replace(/\s(class|width|height)="[^"]*"/g, "").replace(/\s+/g, " ").trim(),
          inner: m[2].replace(/\s*\n\s*/g, "").trim(),
        }
      : null;
    if (!icon) console.warn(`[icon] unknown Lucide icon "${key}" — see https://lucide.dev/icons`);
    iconCache.set(resolved, icon);
  }
  return icon || lucide("circle");
}

// The icon a template names (an alias, a turned icon) and the classes it gets.
function iconFor(name, cls) {
  const key = String(name || "circle").trim();
  const turned = ICON_TURNED[key];
  if (turned) cls = `${cls || ""} ${turned[1]}`.trim();
  return { icon: lucide(turned ? turned[0] : ICON_ALIASES[key] || key, key), cls };
}

const a11yOf = (label) => (label ? `role="img" aria-label="${label.replace(/"/g, "&quot;")}"` : `aria-hidden="true" focusable="false"`);

/** A Lucide icon as standalone markup, its whole drawing inside: for markup a script inserts (the calendar's and the
 *  document library's settings, printed into the page as JSON) and for files that are not pages. */
export function iconSvg(name, cls = "w-5 h-5", label = "") {
  const { icon, cls: c } = iconFor(name, cls);
  return `<svg class="lucide ${c}" ${a11yOf(label)} ${icon.attrs}>${icon.inner}</svg>`;
}

// Every Lucide file draws with exactly these attributes. A page's icons leave them to the stylesheet instead
// (:where(svg.lucide) in src/assets/css/site.css: like the attributes, it gives way to any other rule, so a class such
// as .tri-flow-head still sets the stroke). An icon whose file says otherwise keeps its own markup.
const LUCIDE_ATTRS =
  'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const SPRITE = "i-"; // <symbol id="i-calendar-days"> in the page's sprite

/** A Lucide icon on a page ({% icon %} and | icon): <svg class="lucide …" …><use href="#i-<name>"/></svg>, a reference
 *  to the page's sprite, which iconSprite (the transform below) writes once per page with the icons it uses. */
export function iconUse(name, cls = "w-5 h-5", label = "") {
  const { icon, cls: c } = iconFor(name, cls);
  if (icon.attrs !== LUCIDE_ATTRS) return iconSvg(name, cls, label);
  return `<svg class="lucide ${c}" ${a11yOf(label)} viewBox="0 0 24 24"><use href="#${SPRITE}${icon.id}"/></svg>`;
}

// a reference as iconUse writes it, also inside JSON (\") or an attribute (&quot;): the icon's id
const USE_REF = new RegExp(`href=(?:"|'|\\\\"|&quot;|&#34;)#${SPRITE}([a-z0-9-]+)`, "g");
// the whole icon, as iconUse writes it, its quotes as they are or escaped as in JSON (\"): [, open tag, quote, id]
const USE_SVG = new RegExp(
  String.raw`(<svg class=(\\?")lucide [^"\\]*\2 (?:role=\2img\2 aria-label=\2(?:[^"\\]|\\[^"])*\2|aria-hidden=\2true\2 focusable=\2false\2)) viewBox=\2(?:0 0 24 24)\2><use href=\2#${SPRITE}([a-z0-9-]+)\2/></svg>`,
  "g",
);

/**
 * The transform behind iconUse. A page (.html) gets one hidden <svg> with a <symbol> for each icon it uses, also
 * those in its <template>s and in the JSON its scripts read, right after <body> (read before the first icon; sorted,
 * so the same page always gives the same bytes). Any other file (.json, .ics, .txt …), and a page without a <body>,
 * gets its icons back as standalone markup, as if iconSvg had written them.
 */
export function iconSprite(content, outputPath) {
  if (typeof content !== "string" || !content.includes(`#${SPRITE}`)) return content;
  const standalone = () => {
    const out = content.replace(USE_SVG, (m, open, q, id) => {
      const icon = iconCache.get(id);
      return icon ? `${open} ${icon.attrs}>${icon.inner}</svg>`.replace(/(?<!\\)"/g, q) : m;
    });
    if (USE_REF.test(out)) console.warn(`[icon] ${outputPath}: an icon refers to a sprite this file does not have`);
    USE_REF.lastIndex = 0;
    return out;
  };
  const body = /<body\b[^>]*>/i.exec(content);
  if (!String(outputPath || "").endsWith(".html") || !body) return standalone();
  const ids = new Set();
  const unknown = new Set(); // only a reference written by hand: iconUse always names a drawing it has read
  for (const m of content.matchAll(USE_REF)) (iconCache.get(m[1]) ? ids : unknown).add(m[1]);
  if (unknown.size) console.warn(`[icon] ${outputPath}: no drawing for ${[...unknown].map((id) => `#${SPRITE}${id}`).join(", ")}`);
  if (!ids.size) return content;
  const symbols = [...ids].sort().map((id) => `<symbol id="${SPRITE}${id}" viewBox="0 0 24 24">${iconCache.get(id).inner}</symbol>`);
  const at = body.index + body[0].length;
  return `${content.slice(0, at)}<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${symbols.join("")}</svg>${content.slice(at)}`;
}

export function registerShortcodes(eleventyConfig) {
  eleventyConfig.addShortcode("icon", (name, cls, label) => iconUse(name, cls, label));
  eleventyConfig.addFilter("icon", (name, cls, label) => iconUse(name, cls, label));

  eleventyConfig.addShortcode("year", () => String(new Date().getFullYear()));

  /**
   * Responsive, optimised image from a file in src/assets/img (or an absolute path).
   * {% image "src/assets/img/hero/coast.jpg", "Alt text", "100vw", "hero-img", "eager" %}
   */
  eleventyConfig.addAsyncShortcode(
    "image",
    async (src, alt = "", sizes = "100vw", cls = "", loading = "lazy", widths = [480, 800, 1200, 1600, 2400, 3200]) => {
      if (!src) return "";
      const metadata = await Image(src, {
        widths: [...new Set(widths)],
        formats: ["avif", "webp", "jpeg"],
        outputDir: path.join(eleventyConfig.directories?.output || "_site", "assets/img/gen/"),
        urlPath: "/assets/img/gen/",
        sharpJpegOptions: { quality: 78, progressive: true },
        sharpWebpOptions: { quality: 76 },
        sharpAvifOptions: { quality: 55 },
      });
      return Image.generateHTML(metadata, {
        alt,
        sizes,
        class: cls,
        loading,
        decoding: loading === "eager" ? "sync" : "async",
        ...(loading === "eager" ? { fetchpriority: "high" } : {}),
      });
    }
  );
}
