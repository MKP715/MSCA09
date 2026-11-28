// /.well-known/security.txt (RFC 9116), and the same file at /security.txt: where to report a security problem with
// this website (the donation pages, the installable app). Built from data/settings.csv, never typed by hand:
//   Contact    email_footer, the Technology Chair's role mailbox (the Area's contact address in the Organization
//              markup of every page). Only an @msca09aa.org mailbox: with any other address the files are not built.
//   Expires    the last moment of the current panel's second year (the last year in panel_years, "2026–2027" →
//              2027-12-31T23:59:59-08:00), so the date is the same in every build and moves on by itself when the
//              panel rotates (README "When the panel rotates"). A file past its Expires date is invalid:
//              scripts/check-site.mjs warns a month before.
//   Preferred-Languages: English and Spanish. Canonical: both addresses of the file.
// Why two addresses: GitHub's Pages upload leaves out folders that start with a dot unless the deploy workflow
// sets include-hidden-files (actions/upload-pages-artifact), and RFC 9116 allows the top-level /security.txt.
export const PATHS = ["/.well-known/security.txt", "/security.txt"];
const ROLE_MAILBOX = /^[\w.+-]+@msca09aa\.org$/i;

/** The file from the settings (site data: data/settings.csv), or null when it cannot be valid (no role mailbox, no panel year). */
export function securityTxt(settings, siteUrl) {
  const contact = String(settings.email_footer || "").trim();
  const year = (String(settings.panel_years || "").match(/\d{4}/g) || []).pop();
  if (!ROLE_MAILBOX.test(contact) || !year) return null;
  const base = String(siteUrl || "https://msca09aa.org").replace(/\/$/, "");
  return [
    "# Mid-Southern California Area 09 of Alcoholics Anonymous: to report a security problem with this website,",
    "# write to the service mailbox below, in English or Spanish.",
    `Contact: mailto:${contact}`,
    `Expires: ${year}-12-31T23:59:59-08:00`,
    "Preferred-Languages: en, es",
    ...PATHS.map((p) => `Canonical: ${base}${p}`),
    "",
  ].join("\n");
}

export const data = {
  pagination: { data: "securityPaths", size: 1, alias: "securityPath" },
  securityPaths: PATHS,
  permalink: (d) => (securityTxt(d.site || {}, d.site?.url) ? d.securityPath : false),
  eleventyExcludeFromCollections: true,
  layout: false,
};

export function render(d) {
  return securityTxt(d.site || {}, d.site?.url) || "";
}
