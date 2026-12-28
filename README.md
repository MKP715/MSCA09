# MSCA09 — Mid-Southern California Area 09 of Alcoholics Anonymous

The public website of Area 09, in English (`/`) and Spanish (`/es/`).

**You can keep this site up to date without writing code.**

> **Trusted servants:** what the Area still needs to check, confirm, supply or correct is in
> [AREA-ACTION-LIST.md](AREA-ACTION-LIST.md).

- **Meetings and events** come from the Area's **Google Calendar**.
- **Documents** come from the Area's shared **Google Drive** folder.
- **Everything else** (wording, trusted servants, districts, committees, announcements, the menu) lives in
  **CSV spreadsheets** in the [`data/`](data/) folder, which you can edit on github.com.

The site rebuilds itself after every change and every three hours. "Upcoming" lists, countdowns
and announcements also update in visitors' browsers between builds.

---

## Contents

1. [How it works](#how-it-works)
2. [Everyday updates](#everyday-updates) (most volunteers only need this)
3. [Adding something to the calendar](#adding-something-to-the-calendar)
4. [Central-office events](#central-office-events)
5. [Adding a document](#adding-a-document)
6. [Flyers and PDFs on hold](#flyers-and-pdfs-on-hold)
7. [Old msca09aa.org addresses](#old-msca09aaorg-addresses)
8. [When the panel rotates](#when-the-panel-rotates)
9. [Anonymity rules — read before editing](#anonymity-rules--read-before-editing)
10. [When the build turns red](#when-the-build-turns-red)
11. [Staying switched on](#staying-switched-on)
12. [The app](#the-app)
13. [One-time setup (webmaster)](#one-time-setup-webmaster)
14. [For developers](#for-developers)
15. [Credits and licences](#credits-and-licences)

---

## How it works

```
 Google Calendar ──┐
 (every meeting    │
  and event)       │      GitHub Actions (every push + every 3 hours)
                   ├──►   1. download the calendar        ──►  GitHub Pages
 data/*.csv  ──────┤      2. draw the link-preview picture       msca09aa.org
 (words, people,   │      3. build ~1,360 pages (EN + ES)
  districts …)     │      4. check anonymity, links, text
                   │      5. publish
 Google Drive  ────┘
 (minutes, flyers, documents — linked, never copied)

 Every Monday: "Check flyers and PDFs for personal details" reads new flyers and PDFs
 and puts any that show personal details on hold (see "Flyers and PDFs on hold").
```

| What you see on the site | Where it comes from | Who changes it |
|---|---|---|
| Every meeting, event, Area meeting, flyer, agenda, Zoom link | Google Calendar **MSCA09** | whoever keeps the Area calendar |
| Minutes, motions, reports, guidelines, newsletters, the archive | Drive folder `MSCA09AA/docs/` + the CSV files in [`data/documents/`](data/documents/) (new documents go in `current.csv`) | Secretary / webmaster |
| Districts: cities, about, contacts, map pins | `data/districts.csv` | webmaster, at the DCMC's request |
| Trusted servants (officers, chairs, DCMCs, district officers) | `data/trusted-servants.csv` | webmaster |
| Committees: purpose, how to get involved, guidelines, aa.org links | `data/committees.csv`, `data/committee-resources.csv` | committee chairs, via the webmaster |
| Home page banner photos, announcements, quick links | `data/hero.csv`, `data/announcements.csv`, `data/home-links.csv` | webmaster |
| Motions and their status | `data/motions.csv` | Secretary |
| Conference / PRAASA / Forum dates (Delegate's corner) | `data/gsc.csv` | Delegate |
| Central offices & hotlines, A.A. resources, FAQs | `data/central-offices.csv`, `data/resources.csv`, `data/faq.csv` | webmaster |
| Glossary of service words (EN/ES) | `data/glossary.csv` | anyone |
| The menu and the footer links | `data/nav.csv` | webmaster |
| Every heading, sentence and button label, in both languages | `data/text/*.csv` | anyone |
| Panel number, mailing address, Zelle, role e-mails, calendar id … | `data/settings.csv` | webmaster |
| Meeting recordings (audio) on the Technology Committee page | Drive folder `MSCA09AA/Zoom Recordings/` + `data/recordings.csv` and `data/recording-series.csv` | Technology Committee |
| Flyers and PDFs kept off the site | `data/flyer-holds.csv` (filled by the weekly check) | webmaster |
| Old WordPress addresses that forward to the new pages | `data/redirects.csv` | webmaster |

[`data/README.md`](data/README.md) lists every CSV file and its columns. Every page also has an
**Edit this page on GitHub** link at the bottom: it opens the file that holds that page's information.

---

## Everyday updates

### Edit a CSV on github.com (no software needed)

1. Open the file in [`data/`](data/) on github.com (or use the **Edit this page on GitHub** link at the bottom of the page you want to change).
2. Press the **pencil** icon (*Edit this file*).
3. Change the text. Keep the commas: each line is one row, and each comma separates two columns.
   If a value contains a comma, wrap the value in "double quotes"; a `"` inside such a value is written twice (`""`).
4. Press **Commit changes…** and then **Commit changes**.
5. Wait about two minutes. The **Actions** tab shows the build, and the site updates when it turns green.

If the build turns **red**, see [When the build turns red](#when-the-build-turns-red). The live site
stays as it was until the problem is fixed.

> **Prefer a spreadsheet?** Download the CSV, edit it in Excel or Google Sheets, and save it
> as **CSV UTF-8**. Then upload it on github.com with *Add file → Upload files*, using the same
> name and the same folder.

**Rows that start with `#` are notes for editors**, and the site ignores them. Almost every file begins with
a few of these notes explaining its columns (for example `announcements.csv`, `hero.csv` and
`home-links.csv`), so read them before you add a row.

**Words in curly brackets** such as `{panel}`, `{years}`, `{date}` or `{name}` are filled in by the site.
Keep them as they are, in both languages. `{panel}`, `{years}` and `{previous_panel}` work in every text
and CSV file and come from `data/settings.csv`, so nothing needs editing when the panel changes.

### Common jobs

| I want to… | Do this |
|---|---|
| Announce something on the home page | Add a row to `data/announcements.csv` with a `start` and `end` date (YYYY-MM-DD). It appears on `start` and disappears by itself after `end`. Put the event's day (or the deadline) in `event_date`: the home page lists announcements in event order, soonest first. Set `pin` to `yes` to highlight it. |
| Change a sentence or a button | Find the words in `data/text/*.csv` (GitHub's search, or press `t` on github.com and type the file name), then change the `en` and `es` columns. |
| Record a new trusted servant | Edit their row in `data/trusted-servants.csv`: `name` must be first name + last initial (`Maria G.`), and set `status` to `Filled`. Other values of `status`: `Open` (vacant: leave `name` empty; the site shows a "help wanted" badge), `Unknown` (not provided yet — the district has not reported who holds the seat or that it is open: leave `name` and `email` empty; the site shows "Not provided yet"), `Unnamed` (the role mailbox is known but no name is published), `Unconfirmed` (someone serves but the name still has to be confirmed: the site marks it "to be confirmed"), `Completed` (an ad-hoc committee that has finished its work). Districts have exactly six rows each (every active district): DCMC, Alternate DCMC, Secretary, Treasurer, Registrar and GSR School Chair (`position_es` Coordinador(a) de Escuela de RSG), in that order (`position_sort` 1–6); Districts 20–25 label the first two `DCMC (MCD)` and `Alternate DCMC (Alt. MCD)`. |
| Update a district's cities, website or about text | Edit its row in `data/districts.csv`. The meeting time and place come from the calendar, not from this file. Spanish names of sub-districts go in `subdistricts_es`. |
| Add a district's PayPal or Venmo for contributions | Only from the district's treasurer or DCMC. In its row of `data/districts.csv`: `paypal_url` = the PayPal donation link (`https://www.paypal.com/donate/?hosted_button_id=…`); open it and copy into `paypal_name` the name it shows after *Donate to*; set `paypal_venmo` to `yes` if that page has a blue Venmo button; `venmo` = the district's own Venmo username (without `@`) only if it has one apart from PayPal. It must be a district account whose name says so (District, Dist8, D8, MSCA, Area, Treasurer…): a personal Venmo or a PayPal.Me link is refused by `npm run check`, because it would publish a member's name. The district page then gets a *Contribute* section (with QR codes for computer screens and print) and a button in its contact box; a `contribute_url` stays on the page beside them. Write where the link came from, and when, in `notes`. |
| Add a district's Zelle for contributions | Only from the district's treasurer or DCMC. In its row of `data/districts.csv`: `zelle_email` = the e-mail ID of the district's Zelle account (a role mailbox; a free-mail one must be in `data/contact-allowlist.csv`); `zelle_name` = the name Zelle shows for it; `zelle_qr` (optional) = the address inside the district's own Zelle QR code (`https://enroll.zellepay.com/qr-codes?data=…`; read it with any QR reader). The page draws the QR code again from that address, and `npm run check` refuses one that pays a different e-mail ID or shows a person's full name. File the district's QR picture in `docs/contributions/`. The district page then gets a Zelle card in its *Contribute* section. On the site, say *contribute* / *contribution*, never *donate* / *donation*. |
| Fix a district meeting that is wrong in the calendar, for now | Put the right format, place and times in the `meeting_*`, `venue`, `address`, `city` and `zip` columns of `data/districts.csv`, set `meeting_override` to `yes` and say why in `notes`. The district page then shows the CSV. Correct the Google Calendar entry as soon as you can and clear `meeting_override`: the build log says when the calendar and the CSV agree. |
| Change a committee's description | Edit its row in `data/committees.csv`. Markdown works: `**bold**`, `[link](https://…)`, and lines starting with `- ` for lists. |
| Add a guideline or aa.org link to a committee page | Add a row to `data/committee-resources.csv`. |
| Add or change a committee's own website | Put the address in the `website` column of `data/committees.csv`, and add a `website` row to `data/committee-resources.csv` with the site's name (`title_en`, `title_es`) and one line on what is on it (`body_en`, `body_es`). The committee page then gets a button in its header and a card at the top. Leave `url` empty unless every link to the site on the page (the header button, the card, the contact card and Quick links) should open a more specific page of it. |
| Show a flyer at the top of a committee page | Put the pictures of its pages (JPEG or PNG) and the PDF in `docs/flyers/` on Drive and check them like any flyer (see [Flyers and PDFs on hold](#flyers-and-pdfs-on-hold); record them in `data/media-review.csv`). Then add a `flyer` row to `data/committee-resources.csv`: `url` = the page pictures, `;`-separated in page order; `pdf` = the PDF; `language` = `en`, `es` or `en; es` (a Spanish version goes in `url_es` and `pdf_es`). To change a page later, upload it in Drive as a new version of the same file (Manage versions), so the links stay. |
| Link a committee's live working document (minutes, a log of its work) | Add a `log` row to `data/committee-resources.csv`: `url` = the Google Doc's share link (shared as *anyone with the link can view*), `title_en`/`title_es`, one line in `body_en`/`body_es`, and `language` (`en` if it is only in English: the Spanish page says so). The page gets a card near the top, a header button and a Quick links entry. The public reads the document like a page of this site: no full names, phone numbers or personal e-mails in it. To take it off the site for a while, set the row's `status` to `hidden` (any row of that file can be hidden this way). |
| Add new meeting recordings | On a computer with Google Drive for Desktop and FFmpeg: `npm run drive:recordings`. It adds every new `.m4a` in `MSCA09AA/Zoom Recordings/` to `data/recordings.csv` (recordings shorter than 3 minutes are added hidden), never changes what you edited, and lists files that have gone. Then commit the file. A recording can also be added by hand on github.com: its Drive id, `committee`, `series`, `date` and `show` = `yes`. |
| Hide a meeting recording | Set `show` to `no` on its row in `data/recordings.csv` (the row stays, so the script never adds it back). A new meeting gets its name, Spanish name and filter button from `data/recording-series.csv`. |
| Record a motion's result | In `data/motions.csv`, set `status` (`passed`, `failed`, `tabled`…) and `decided_date`. |
| Swap the home page photo | Put the photo in `src/assets/img/hero/` (at least 2560 px wide; 3840 px is ideal) and add a row to `data/hero.csv` with its alt text and photo credit. Phones show a tall crop around `position_mobile`; for a better phone picture, add an upright (portrait) photo and put its file name in `file_mobile`. Check the licence (see [Credits](#credits-and-licences)), and make sure no person in the photo can be identified. |
| Hide a central office or a link | Set `show` to `no` on its row. |
| Show the Zelle QR code on /contribute/ | Only after the Treasurer A/R has test-scanned it: set `show` to `yes` on the `zelle-qr` row of `data/resources.csv` and write who confirmed it, and when, in `notes`. |
| Update the contributions flyer on /contribute/ | The flyer card at the top of *Ways to give* uses two rows of `data/resources.csv`: `contribute-flyer` (the PDF, English and Spanish; `show` = `no` hides the card) and `contribute-flyer-pages` (a picture of its English page in `url` and of its Spanish page in `url_es`, which open full size). In Drive, upload the new PDF and the new page pictures as new versions of the same files in `docs/flyers/` (*Manage versions*), so the links stay, and check them like any flyer (see [Flyers and PDFs on hold](#flyers-and-pdfs-on-hold); record them in `data/media-review.csv`). |
| Help the site search find a page | Add a row `search.kw./page-address/` to `data/text/common.csv` with extra words in `en` and `es` (they are not shown: they go to the site search only, in an attribute of the page), e.g. `search.kw./newcomers/`. |
| Change a page's title in search results | The browser-tab and search-result title is the page's title followed by ` · A.A. Area 09` (`site.title_suffix` in `data/text/common.csv`) while the whole stays within 60 characters (search results cut longer titles off) and the title does not already contain it; a longer title gets the short ` · A.A.` instead (`site.title_suffix_short`), unless it already says A.A. or Alcoholics Anonymous. Some pages have a longer search title of their own in a `….meta_title` row (e.g. `newcomers.meta_title` in `data/text/content.csv`): change it there, and the page's heading stays as it is. The home page's title is `site.home_title`; the Forum pages end with `prf.title_suffix`. Some search titles are built for you, with nothing to fill in: a district page says its counties ("District 5 – Orange County"; `districts.meta_title`), or the place in its optional `title_area_en` / `title_area_es` columns in `data/districts.csv` (e.g. Costa Mesa & Irvine); a committee page adds "Committee" and its short form ("Public Information Committee (PI)"; `committees.meta_title.*`), and a service school can say what its initials stand for in a row of its own (`committees.meta_title.gsr-school`: "GSR School – for new General Service Representatives"); a document shelf adds its years (`documents.cat_title`), and so does the archive (`documents.arch_meta_title`); a Delegate's Corner post adds its date. A district page's search-result description starts with its name and "A.A. Area 09", then its region (`districts.meta_lead`), and a committee page's ends with when it meets (`committees.meta_tail`; its name is already in the title). `site.alt_names` lists other names of the site for search engines (separated by `\|`), and `site.og_image_alt` describes the default link-preview picture. |
| Make a city box find another name for a place | Add a row to `districts.city_alias.*` in `data/text/districts.csv` or `content.city_alias.*` in `data/text/content.csv` (e.g. "29 Palms" → Twentynine Palms). Common misspellings go in the `.misspellings` field of the content rows. |
| Teach every search box another word for the same thing | The page search boxes all match through one file, `src/assets/js/search.js` (accents, plurals, "District 5" = "D5", Tesorera = Tesorero …). Its `GROUPS` list holds names that mean the same thing (minutes = actas, H&I = hospitals and institutions); add a group there and a test case to `scripts/test-search.mjs`, then run `npm run test:search`. |
| Forward an old msca09aa.org address | Add a row to `data/redirects.csv` — see [Old msca09aa.org addresses](#old-msca09aaorg-addresses). |
| Stop the site linking to a site that was hacked, or to an old file that moved | Add a row to `data/link-fixes.csv`: `match` = the site's name (e.g. `aadistrict17.info`) or the start of the address, beginning with the site's name (`msca09aa.org/wp-content/`, no `*`), `replace_with` = the new address (starting with `https://`), or empty for no link at all. A row that is not written this way is ignored, and the build says so. It applies to every link typed into Google Calendar, at once; `npm run check:calendar` then lists the entries to clean in Google Calendar. Remove the link from any `data/*.csv` file yourself: the site check stops while a data file still links to a site whose `replace_with` is empty. |
| Change the Secretary's, webmaster's or contributions e-mail | Edit `email_secretary`, `email_webmaster` or `email_contributions` in `data/settings.csv`. The webmaster's address is also typed out in `data/committees.csv` (technology: email_other), the Technology FAQ in `data/committee-resources.csv` (English and Spanish) and the Web Servant row in `data/trusted-servants.csv`: change those too. |
| Change the e-mail address in the footer | Edit `email_footer` in `data/settings.csv` (it is also the Area's contact address for search engines). |
| Change the footer's "Webmail login" link | Edit `webmail_url` in `data/settings.csv` (leave it empty to hide the link). |
| Change the links to the Area's e-mail list (Mailchimp) | Edit `mailing_list_subscribe_url` (the sign-up form), `mailing_list_archive_url` (the e-mails already sent) or `mailing_list_feed_url` (the same as RSS) in `data/settings.csv`. The page **Area e-mails** (`/service/area-emails/`, in the Service menu) shows the archive in a frame, with a sign-up button; the footer of every page, `/service/`, `/service/area-meetings/` and `/contact/` link the sign-up form. An empty `mailing_list_subscribe_url` hides every sign-up link. The e-mails stay on Mailchimp: never copy their words onto the site. |
| Change the mileage rate or the budget-request year and deadline | Edit `mileage_rate`, `budget_request_year` or `budget_request_deadline` in `data/settings.csv`; the online forms at /service/forms/ follow. When the Finance Committee or Treasurer A/P publishes a new paper form, put its document ids in the `official` rows of `data/finance-forms.csv`. |
| Show or change a district's GSR School | Edit its row in `data/gsr-schools.csv` (the comment rows at the top explain each column). Times come from the Area calendar when the row names a `calendar_uid`, otherwise from the district meeting. The section appears at `/districts/<id>/#gsr` and in the list on the Area GSR School page. |
| Change the service triangle's words, or the trustee count | Edit `data/text/triangle.csv` (one row per band; the same triangle is drawn on Home, About, Districts and How service works). The "22 trustees" note is `triangle.gsb.why`; the rows to change back to 21 in spring 2028 say so in their notes column. |
| Update the Pacific Regional Forum 2028 pages | The pages are at /service/prf-2028/ (overview, about, program, volunteer, travel, save the date, FAQ, contact); the flyer's QR code points to the short address /prf2028/ (`data/redirects.csv`). Dates, hotel, room block, registration link and fee, the address the forms write to, and the host committee's Chair and Co-Chair (first name + last initial): `data/prf/forum.csv`. The ten chair positions (set `status` to `filled` once the Area confirms a chair): `data/prf/positions.csv`. Schedule, weekend shifts, FAQ, areas, travel places, timelines, card lists and links: the other files in `data/prf/` (each explains itself in its comment rows). Wording: `data/text/prf.csv`. When the dates change, change them in both `forum.csv` and the date rows of `prf.csv`. |

### Good to know

- **"Pause animations"**: the button at the bottom of every page stops the moving waves and other
  decorations on that device (it remembers the choice, and then reads "Play animations" to start them again),
  and the home page banner has its own pause button.
  Visitors whose phone or computer asks for less motion get no animation at all.
- **Spanish**: Spanish text follows A.A. usage (RSG, MCD, CMCD, CSA, Asamblea …) and speaks to the
  reader as *tú*. If a Spanish cell is empty, the English text is shown.

---

## Adding something to the calendar

Meetings and events are **only** added in Google Calendar (calendar **MSCA09**). Never edit
`data/calendar.ics`, because the next refresh overwrites it.

**The calendar copy in the repository is checked for anonymity first.** Every three hours the build saves a
copy of the calendar in `data/calendar.ics` (so the site still builds if Google is unreachable), and that copy
becomes permanent public history. It is saved only when `node scripts/check-calendar.mjs --all` finds no
personal e-mail address and no phone number anywhere in any entry, past or upcoming (public office lines listed
in `data/contact-allowlist.csv`, `central-offices.csv` or `resources.csv` are fine). If it finds one, the
build shows a yellow warning naming the entry (never the detail), the repository keeps its last clean copy,
and the site is still built and published from the fresh calendar. Fix the entry in Google Calendar (role
e-mails and office numbers only) and the next run saves the copy again.

> **The Area calendar is public.** People subscribe to it directly (the *Subscribe* buttons on the
> Events page, `/calendar/`), so they see everything typed in an entry, **including the text under the `--` line**.
> Never type a member's last name, personal phone number or personal e-mail anywhere in an entry.

Every entry keeps its details in the **description**, in this shape. You can type it from the Google Calendar
app on a phone:

```
MSCA09|Committee|Virtual
Language: English
Título: Comité de Cooperación con la Comunidad de la Tercera Edad
ZoomID: 851 7562 5116
Passcode: CEC76
Email: cecchair@msca09aa.org
IMG: https://drive.google.com/file/d/<flyer id>/view?usp=sharing
Note: Shown on the website under the meeting details.
Nota: Se muestra en las páginas en español en lugar de la nota en inglés.
--
Anything under the line is free text: shown on the page of a one-time event,
never shown for a repeating meeting.
```

**The entry's name** becomes the event page's heading, its title in search results and its web address, so name
only the event (and its hosts, if that helps): keep the times, the format (*Online only*, *Hybrid*) and the street
address out of it — the page shows them from the rest of the entry. Renaming an entry changes its address; to tidy
the name of an entry that already has its page, add a row `calendar.title_en.<slug>` (English and Spanish name) to
[`data/text/calendar.csv`](data/text/calendar.csv) instead.

**First line:** `MSCA09|<Type>|<Format>`

- **Type** must be one of the `key` values in [`data/event-types.csv`](data/event-types.csv), spelled exactly:
  `Area`, `Area Committee`, `Assembly`, `Conference`, `Foro`, `Servathon`, `Area Event`, `District`, `Committee`,
  `H&I`, `Intergroup`, `Recovery`, `Service School`, `Workshop`, `History`, `Convention`, `Forum`, `YPAA`,
  `Social`, `Event`. To create a new type, add a row to that file.
- **Area events** are the types the site lists as the Area's own ("next Area meeting", Area meetings, the *Area* view
  of the calendar): `Area`, `Area Committee`, `Assembly`, `Foro`, `Servathon` and `Area Event`. Use `Foro` only for the
  Area's yearly Foro (on the Area's approved calendar); a district's or intergroup's local forum is an `Event` with
  `Host:`. Use `Area Event` for any other event on the Area's approved calendar, such as the yearly Grapevine & La Viña
  event — it is shown as "Area event" with its own title.
- **Recovery** is for A.A. recovery meetings where newcomers are welcome, such as a Big Book or Plain Language Big Book
  study — not for service meetings. A `Recovery` entry is also listed on the newcomers page unless it says
  `Newcomers: no`, and it is left out of
  service-only lists such as the home page's *This week in service*, and of a committee's page unless the committee
  itself holds it (its role e-mail in an `Email:` line) — a title word such as *Young People* is not enough (see [Meetings for newcomers](#meetings-for-newcomers)).
- **Format** is `In person`, `Hybrid` or `Virtual`.

**Fields:** one per line, above the `--`. Leave out any field that doesn't apply.

| Field | Meaning |
|---|---|
| `Language:` | `English`, `Spanish` or `Bilingual`. Area meetings, assemblies and the other Area-wide types are interpreted, so the `default_language` column of `data/event-types.csv` shows them as Bilingual even without this line. |
| `Título:` (or `Title-ES:`) | Spanish title, shown on the Spanish site (with accents, e.g. *Comité de Servicio de Área*) |
| `Newcomers:` (or `Recién llegados:`) | `yes` lists the entry on the newcomers page (`/newcomers/`) as well as on the calendar; `no` keeps a `Recovery` entry off it. Any other word is reported by the calendar check and ignored. See [Meetings for newcomers](#meetings-for-newcomers). |
| `Host:` | Host district(s): `D5`, or `D6 & D12`. The event then appears on those district pages. |
| `Organizer:` (or `Organizador:`) | The organization that holds an event or a repeating meeting when it is not one of the Area's own types or one district (`Host:`): a group, an intergroup or central office, a convention or roundup committee, G.S.O.'s General Service Board, a YPAA committee, or `Area 09` for an Area workshop or a meeting the Area holds. **Never a person.** Type the name as listed in [`data/organizers.csv`](data/organizers.csv) (`Organizer: Central Intergroup Office of the Desert`, `Organizer: Area 09`). A host that is not in that file: its name, then its own website (`Organizer: 67th ICYPAA Host Committee https://www.icypaa.org/`), or add a row to the file. One line per host. The page shows it under "Hosts & committees" ("Hosted by"). For a one-time event, search engines also read it as the event's organizer; a repeating meeting gives them no event data. |
| `Email:` | A **role** address (`…@msca09aa.org`), never a personal one |
| `ZoomID:` · `Passcode:` | The Zoom meeting. **Never a Zoom personal meeting ID (PMI)** — that number is often the host's own phone number. Schedule a meeting with its own ID. |
| `ZoomLink:` | The join link. Needed for **hybrid** meetings; for a virtual meeting the link goes in *Location*. |
| `Web:` | A website |
| `IMG:` | A flyer image's Drive share link. Use one line per flyer; the first is the cover. For a flyer in one language, put a label before the link — `IMG: Flyer (English) https://…` / `IMG: Flyer (Spanish) https://…` — and the Spanish pages use the Spanish flyer as their cover. On a district's meeting entry, the first flyer also shows on the district page under the meeting details ("Meeting flyer"), even while `meeting_override` is set. Every upcoming entry with a flyer is also on the **Event flyers** page (`/calendar/flyers/`): events by month, then the regular meetings; a single date edited in Google Calendar with `IMG:` lines of its own (different from the entry's) gets a card of its own there. Save flyers from outside accounts as a copy in the Area Drive (`docs/meetings` for meeting flyers, `docs/events/<year>` for events) and link the copy, so they cannot disappear. |
| `Link:` | A document, written as label then URL: `Link: Agenda (English) https://drive.google.com/…` |
| `Note:` | A short note shown with the meeting details (one line per note) |
| `Nota:` | The same note in Spanish: shown on the Spanish pages instead of the English `Note:` lines |
| `Registration:` (or `Inscripción:`) | When doors or registration open, as a time: `Registration: 8:00 AM`. The site shows "Registration from 8:00 AM" / "Inscripción desde las 8:00 a. m." Keep the entry's start time at the time the meeting itself starts. |
| `Topic:` | What a workshop or school is about, e.g. `Topic: Concepts` or `Topic: Steps, Sponsorship` |
| `Cost:` | e.g. `$25`, `Free`, `$15 suggested contribution`, or `Registration $70; Saturday banquet $65` (the registration first, the extras after a `;`). Search engines get a price only from `Free`, a single `$` amount at the start, or `Registration $NN; …`. A suggested or voluntary contribution gives none. Leave the line out while the host has not published a price. With the price they also get where to register: a `Link:` labelled *Register*, *Registration*, *Inscripción*, *Registro*, *Tickets*, *Boleto* or *Entrada(s)* (in the page's language when there is one of each; never a Drive file or PDF, nor a link whose label says hotel, lodging, room block, hospedaje or alojamiento), else the `Web:` line. |
| `Covers:` | The cities a district meeting serves |

**Location:** for anything people can attend in person, put the **venue name first**, then the street
address with its ZIP code (`Imperial Alano Club, 8021 Rosecrans Ave, Paramount, CA 90723`). Never a
private home. Outside California, end with the city and the state, in two capital letters or in full
(`…, St. Louis, MO 63101`, `…, Toronto, ON, Canada`): search engines list a one-time event only when its Location
gives a street or a city with its state. For an online-only meeting, put the Zoom join link here.

**Flyers** (`IMG:` and `Link:` files) may show only **role e-mail addresses** (`…@msca09aa.org`, a
district's service mailbox) and **public office or hotline numbers** — never a member's own phone number,
personal e-mail or last name. Ask the host for a corrected flyer before you add it. A flyer that shows
personal details is put on hold and disappears from the site (see [Flyers and PDFs on hold](#flyers-and-pdfs-on-hold)).

**An evening that ends after midnight** (a dance from 9 PM to 1 AM): type its real end, on the next day. If it ends by
6:00 AM, the site shows it as one evening ("Thu, Dec 31 · 9:00 PM–1:00 AM"), not as a two-day event.
**A date without a time yet:** make it an all-day entry, say in a `Note:` / `Nota:` that the time is to be announced, and
set the time when the host publishes it.

**Repeating meetings:** use Google Calendar's *Custom* repeat (e.g. "Monthly on the third
Thursday"), and **always set an end date**, normally the end of the panel. To skip a date, delete that one occurrence;
to move one, edit just that occurrence. The site follows both.
A date can also get its **own details**: open that date, edit it, and save with *This event* only. Give it its own
Location, `Host:`, `IMG:` flyers, `Link:` documents, and `Note:` / `Nota:` lines (keep the entry's other lines as
Google copied them). For each of the entry's next 8 dates that has its own details, until that date is over:
- the entry's page shows a section **"Details for (date)"** with what that date adds;
- the event, committee and district pages show the date's place: under **Where**, with its date, for an in-person or
  hybrid entry whose place is to be announced, else on the **"Next:"** line; the /calendar/ page shows it in the
  date's details;
- a `Host:` line puts that date (only) on the host district's page and under that district in the calendar's filter;
- the date's place and notes go into its add-to-calendar links and `.ics` files, and its flyer gets its own card on
  the Event flyers page.

Example: the Spanish Interdistrict Meeting (last Sunday of the month) meets where the host district chooses each month.

**Area meetings:** each Assembly, ASC, Pre-Conference and FORO has its own entry (Type `Assembly`,
`Area Committee` or `Foro`, `Host: D18`, `Título:`, `Registration: 8:00 AM` and the Area Zoom lines), added as soon as
the year's Area calendar is out — the 2027 meetings were added on October 12, 2026. Most are on the 2nd Sunday, but not
all (Feb 7 and May 16, 2027). An event that is planned but has no date yet can be listed under its year on
/service/area-meetings/ with a text row `service.am.planned_<year>` in `data/text/service.csv`; delete the row once the
event has its own entry. Until a year's meetings are known, a stand-in series "MSCA09 Area Meeting" (Type `Area`,
2nd Sunday) may be used; the site hides it on any day that has its own ASC, Assembly or FORO entry.

**District and committee pages** find their meetings by the role e-mail (`d05dcmc@…`,
`archiveschair@…`) or by the `Host:` line. A committee can also be tied to entries with keywords in the
`calendar_match` column of `data/committees.csv` (`;`-separated: role e-mails, title words, `type:History`, `topic:Literature`). A title word makes a `Committee` entry the committee's own meeting; write it as `related:<words>` to link matching entries only as *related* (the Delegate has `related:regional forum`, so the Forum host committee's planning meetings are not shown as the Delegate's own meetings).

**Spanish titles and notes until the calendar has them.** When an entry has no `Título:` or `Nota:` line yet,
a row in [`data/text/calendar.csv`](data/text/calendar.csv) can stand in:

- `calendar.title_es.<slug>` — the Spanish title. The slug is the last part of the event's address,
  e.g. `calendar.title_es.74th-scaa-convention-2026-10-16`.
- `calendar.note_es.<slug>` — the Spanish version of the entry's `Note:` lines (several lines separated by ` | `).
  It is used only while its `en` column still matches the calendar word for word, so an outdated
  translation is never shown; `scripts/check-calendar.mjs` lists the ones that need updating. For an entry with no
  `Note:` lines, a row with an **empty** `en` column gives the Spanish page a short Spanish summary of what the entry's
  English announcement says (only that, no new facts); it stops being used if `Note:` lines are added later.

Once Google Calendar has its own `Título:` / `Nota:` lines, these rows can be deleted.

**Calendar files people download.** `/calendar.ics` (English) and `/calendar-es.ics` (Spanish) are built
from the cleaned entries — what the pages show — not copied from the Google feed: no editor notes,
no "Source:" lines, no flyers on hold. Each event also has its own `.ics` on its page.

**Event pages in search results** are written by the build from the entry itself: the description says what, when,
where, whether it is on Zoom and in which language ("District 5 (A.A. district business meeting): Every 2nd Monday,
7:00–8:30 PM at …, Santa Ana and on Zoom."), with the wording in the `calendar.meta.*` rows of
[`data/text/calendar.csv`](data/text/calendar.csv) (one `calendar.meta.type.<type>` row per calendar type). A repeating
meeting named like a district or committee page gets its pattern in its title ("District 5 – business meeting, Every 2nd
Monday"), so the two pages don't share a title. Search engines are told to skip a finished series two years after its
last meeting, or straight away while a live series has the same title, and a one-time event two years after it took
place; the pages stay on the site. The sitemap dates each event page by the day its entry was last edited in Google Calendar
(the page's footer says "Updated" with that day), or by the day the page itself last changed when that is later (the
event has ended, a title override in `data/text/calendar.csv`, a flyer put on hold).
Links to this site in the calendar text (the old `mkp715.github.io/MSCA09` address, `www.` or `http:`) are changed to
`https://msca09aa.org`. On the site's own pages such a link opens in the same tab, and on a Spanish page it goes to the
Spanish copy of the page (the `ownUrl` filter); the `.ics` files and `events.json` keep the full address.

**Problems are reported, not hidden.** Each build runs `scripts/check-calendar.mjs` and prints
any entry that breaks these rules in the Actions log (for example a Spanish event without a Spanish title,
a location without a venue name, or a flyer on hold). To publish a calendar change straight away
instead of waiting up to three hours, go to **Actions** → *Build and publish the website* → **Run workflow**.

### Meetings for newcomers

The newcomers page (`/newcomers/`, `/es/newcomers/`) lists the calendar's meetings and events that are marked for
newcomers. They are still on the Events page (`/calendar/`) too. A repeating meeting is listed until its last date, a
one-time event until it has taken place, and a cancelled entry is not listed. While nothing is marked, the page has no
such section. To put a meeting there:

- **A recovery meeting** (a Big Book or Plain Language Big Book study, for example): use Type `Recovery` on the first
  line. A `Recovery` entry is listed without a `Newcomers:` line; to keep one off the page, add a line `Newcomers: no`.
- **Any other entry:** add a line `Newcomers: yes` above the `--`.
- **The words people read go in `Note:` and `Nota:` lines.** The text under the `--` is never shown for a repeating
  meeting, so put the public description in those lines (what happens at the meeting, that no passcode is needed).
- **A Zoom meeting with no passcode:** leave out the `Passcode:` line.
- **Who holds it:** add this only if you know. A district: `Host: D5` (the meeting is then also listed on that
  district's page). An Area committee: its role e-mail (`Email: archiveschair@…`; the meeting is then also listed on
  that committee's page). The Area itself or another organization (a group, a central office or intergroup; never a
  person): an `Organizer:` line as in the field table, such as `Organizer: Area 09`. The meeting's page then names the
  host under "Hosts & committees". If you don't know, leave these lines out: the site's general text (the FAQ, the
  newcomers, home and districts pages, and `/llms.txt`) never says who holds a listed meeting, and the FAQ says only
  that *most* meetings are held by groups, so it stays true either way.

For example, the Plain Language Big Book Study (Mondays, 7:00–8:00 PM, on Zoom, January to June 2027, facilitated by
District 8):

```
MSCA09|Recovery|Virtual
Language: English
Título: Estudio del Libro Grande en lenguaje sencillo
Newcomers: yes
Host: D8
Topic: Literature
ZoomID: 863 0672 2639
IMG: https://drive.google.com/file/d/<flyer id>/view?usp=sharing
Note: Reading the Plain Language Big Book, followed by discussion. No passcode needed.
Note: The study runs until about June 28, 2027.
Nota: Lectura del Libro Grande en lenguaje sencillo, seguida de una conversación. No se necesita código de acceso.
Nota: El estudio se reúne hasta alrededor del 28 de junio de 2027.
--
Source: the meeting's flyer.
```

**Location** is the Zoom join link, `https://zoom.us/j/86306722639`. The entry starts on Monday, January 4, 2027,
7:00–8:00 PM, with a *Custom* repeat: weekly on Monday, ending June 28, 2027 (the last meeting, "til approximately June
28th" on its flyer). `Host: D8` also lists it on the District 8 page.
With Type `Recovery` the `Newcomers: yes` line is not needed; on an entry of any other Type, it is the line that puts
the meeting on the page.

---

## Central-office events

The central offices' and intergroups' own events reach the site **by themselves**: nobody types them into Google
Calendar. Once a day (the first build of each Pacific day) `scripts/office-events.mjs` reads the event lists the
offices publish on their own websites and saves them in `data/central-office-events.json`; the build commits that
file ("Refresh central-office events [skip ci]"). On the site they appear:

- in the calendar on the Events page (`/calendar/`), with a dashed edge, the office's short name and a **Where from**
  filter (Area calendar / Central offices) with an **Office** list, and a **Central offices** quick view;
- in a strip **From the central offices** under the calendar;
- on their own page, **Events › Central office events** (`/calendar/central-offices/`), with each office's card. The
  Resources menu (`data/nav.csv`) and the office lists on `/resources/` and `/newcomers/` link to it.

They never appear on the home page, Happenings, district or committee pages, or in the `.ics` files, and they get no
event page of their own: every card links to the office's own page about the event, which is the original.

**Keep using Google Calendar for everything else.** When an event is already in Google Calendar (today's office events,
or one you add later with the Area's own flyer), the Area's entry is the one shown and the office's copy is left out, at
every build (same day plus the office's address in the entry, two shared title words, or one word and the same office /
city / time: `src/_lib/office-match.js`). Words that only name an occasion (New Year's Eve, party, marathon …) never make
two events in different cities one. The build log lists these matches (`[officeEvents] … already on the Area
calendar`).

**How each office is read** is in `data/office-event-sources.csv` (one row per office of `central-offices.csv`):
`adapter` = `tribe` (a WordPress events calendar), `aanoc` (NOCCO's site), `tvco` (Temecula's events page),
`watch` (the office posts its events only as pictures or text: its card links to its events page, and the daily
summary says when that page changed), `shared` (South OC: OC Intergroup's site) or `none`. `import` = `no` stops
reading an office's events (for example if it asks us to); to stop every request to its website, also for a `watch`
row, set `adapter` = `none` (then the flyers of its rows in the hand-added table below are not downloaded or shown
either). Robots rules and crawl delays are honoured, with one read a day. An event of several days stays listed until its
last day (the calendars are asked for what *ends* after yesterday, not for what starts from today).

**Events the import cannot read: add them by hand** — `data/central-office-manual-events.csv`. Some offices post
their events as pictures (Inland Empire, Coachella Hispana, Victor Valley), as a hand-typed list (the Desert), or with
a date the import cannot read. Now and then someone looks through the offices' websites and types those events in,
one row per event (the table's first lines explain every column). They then appear exactly like the imported ones —
on the Central office events page, in the calendar's Central offices filter and strip — and **not** on the Area's
Google Calendar. The flyer is not copied: its column takes the address of the picture on the office's own website,
which the site links once the flyer check has passed for that file. Each row goes through the same anonymity cleaning
and the same "Area calendar wins" rule; past rows disappear by themselves. The import reads the table every day, and
straight away when the table changes (then no office's event listing is read again that day; only flyers not
fingerprinted yet are downloaded, at most 12 a run, and checked). A row never changes an office's own cards: when an
office's own listing (that office's or another's) already carries the row's event, the row is left out and the run's
summary says so (`on the site already from an office's own listing`): delete that row. Two rows for one event (two
offices) make one card with both offices and every flyer. A row with a mistake (an unknown office, a date that is not `yyyy-mm-dd`, a time that cannot be read)
is named in the summary by its line number.

**Anonymity.** Personal phone numbers and e-mail addresses, Zoom details, sobriety dates and full names are taken out
of the offices' text before anything is saved, and the copy is committed only when `node scripts/office-events.mjs
--check` finds none left (the build still uses the day's copy; any event that would trip the site check is dropped).
Flyers stay on the office's website: a flyer is shown only after the same check as the Area's flyers (e-mail addresses
and sobriety dates; not phone numbers), plus one for full names (first name + surname), passed for that very file — `data/office-flyer-review.csv`, written by
`node scripts/check-media.mjs --office-flyers` in the same run. Until then the card shows the type's poster. A checked
flyer is read again every 14 days, so a picture the office replaces at the same address is checked before it is shown
(`error: changed` until then). An event whose title itself carries a personal detail is left out altogether (the daily
summary names its id only).

**What the rules cannot promise.** The cleaning reads the offices' text with rules, not with understanding. It errs
on the safe side: an event whose title carries a code, a meeting number or a sobriety date is cut or left out, and a
summary with any hint of one is left out whole. A detail written in an unusual way (a year in words, a code with a long
sentence between it and its label) can still get through, and an ordinary title can now and then be cut. If you see
either, hide or correct that event with one row below, and tell the webmaster which wording was missed.

**Fixing one event** — `data/central-office-overrides.csv` (`id` = the event's id, `co-<office>-…`, as in its card's
address `/calendar/central-offices/#co-…`):

| action | value | does |
|---|---|---|
| `hide` | – | leaves it off the site |
| `show` | – | shows it although it looks like an Area calendar entry |
| `same-as` | an Area event's page slug | says which Area entry it is (then it is left out) |
| `type` | a key of `event-types.csv` | gives it another type |
| `title` | the corrected title | renames it |

For example, two members' own sobriety birthdays were hidden this way (a group's anniversary is an event and stays).
`until` (YYYY-MM-DD, optional) ends the row after that day. A flyer the check held (`hold: …`) that is really fine:
set its `result` to `cleared` in `data/office-flyer-review.csv`. The other way round, a flyer you find with a full name
or a personal e-mail address on it: set its `result` to `hold: full name` or `hold: e-mail` (the check knows the common
first names only, and can miss small print).

**When something looks wrong.** Each run's summary (Actions → the run → *Summary*) has one line per office: read,
kept, left out (meetings, past, already on the Area calendar), flyers waiting, and a note when an office could not be
read (its last events are kept) or its page changed. To read the offices again at once: **Actions** → *Build and
publish the website* → **Run workflow** → *Central-office events* = `force`. Developers: `npm run offices -- --dry-run`
(a read without saving), `npm run offices -- --manual-only` (only the events added by hand: no office's event
listing is read; flyers not fingerprinted yet are downloaded),
`npm run test:offices` (the readers on saved pages, no network).

---

## Adding a document

The full guide is [`scripts/README-documents.md`](scripts/README-documents.md). In short:

1. **Check the file for anonymity** first: no last names, personal e-mails, phone numbers, home addresses or
   sobriety dates. On a computer with Python, run the scanner on the file **before you upload it**:
   ```
   pip install --user pypdf pymupdf python-docx       (once)
   python scripts/scan-documents.py --file my-minutes.pdf
   ```
   It reports what kind of detail it found and how many (never the details themselves) — open the file and
   look. It is a safety net, not a guarantee, so also go through the checklist in `scripts/README-documents.md`.
   The scanner needs your own copy of the files, so it cannot run on GitHub: it is a check you do yourself.
2. Put the file in the right folder in the Drive folder `MSCA09AA/docs/`, for example `minutes/2026/`.
3. Add one row to [`data/documents/current.csv`](data/documents/current.csv) (older material goes in the
   `archive-….csv` files of the same folder). Set `publish` to `yes`. For Area minutes and agendas, give the
   exact meeting `date` (`2026-10-11`) and `meeting_type` (`ASC` or `ASA`): that is how
   /service/area-meetings/ finds them.
4. Fill the link: paste the Drive link into `url` (in Drive: *Share → Copy link*), or run
   `python scripts/drive_ids.py` on a computer with Google Drive for Desktop.

**Never delete rows in `data/documents/held.csv`, and never empty that file.** Its rows keep unredacted
originals, confidential background and duplicates off the site; deleting one can put a file with members'
full names or phone numbers back on the site. To release a held document, publish a cleaned copy as a new
row (see `scripts/README-documents.md`) and leave the held row where it is.

**Held documents carry no links in the repository.** The repository is public, so a row that is not published
(`publish` = `review` or `no`, including every row of `held.csv`) keeps `url` empty and never names a Drive
link or a copy on the old site: it is recognized by its `drive_path` (and `drive_id`, where the file is known)
alone. Never paste a link into such a row.

The build **stops** if a published row points at an unredacted original or a held file, and it never
publishes General Service Board meeting minutes, whatever the CSV says. A published document that the weekly
flyer and PDF check puts on hold (see [Flyers and PDFs on hold](#flyers-and-pdfs-on-hold)) is simply left out
of the library: the build log names its row, and the build carries on. A shelf marked `expect_yearly` in
`data/document-categories.csv` (the minutes) shows a "not posted yet — write to …" line for a missing year,
using the address in its `gap_email` column.

### Documents appear automatically (optional)

If the repository has `GOOGLE_API_KEY` and `DRIVE_FOLDER_ID` secrets (see
[One-time setup](#one-time-setup-webmaster)), every build lists the Drive folder itself. A file dropped into `docs/` then appears on the site within three hours,
with a title taken from its file name, without any CSV edit. A row in `data/documents/` still wins, for a
better title or to hide a file (`publish` = `no`).

### The Area 09 Archives' collections

The Archives Committee keeps the Area's records since 1958 in its own public Google Drive folders, linked
from [msca09aa-archives.org](https://msca09aa-archives.org/). `data/archives/collections.csv` lists every
one of those folders and files and how the site shows it:

- `mode` = `files` — every file in the folder joins its library shelf (`category`), next to the Area's own
  copies, with an "Area 09 Archives" tag. When the library already has the same meeting's minutes or
  agenda, the Area's copy is shown and the Archives' copy is not repeated.
- `mode` = `link` — one entry in "The Archives' collections" on `/documents/archive/` that opens the folder
  (large working collections: General Service Conference material, Servathons, FORO, Archives Committee
  minutes …).
- `mode` = `off` — not shown.

Once a day the build re-reads those folders (`scripts/archives-index.mjs`, no key needed — it uses Drive's
public folder view) and commits the list to `data/archives/files.json`, so new scans appear by themselves
and the site still builds if Google does not answer. Run `npm run archives -- --force` to re-read everything.
[`ARCHIVES-DRIVE-LINKS.md`](ARCHIVES-DRIVE-LINKS.md) lists every Drive folder and file the Archives site links
to, grouped by its page, with file counts and how many of them the library lists; the same build step regenerates it
(`npm run archives:links`; `npm run archives` runs it after the listing).

Shortcuts to the same folders (never copies) go in the Area's Drive, in `MSCA09AA/MSCA09AA-archives/`,
when the owner runs `scripts/archives-shortcuts.gs` (today 161 shortcuts in 12 section folders).
Collections marked `off` — the 2025 International Convention and PRAASA recordings, a private folder and
two duplicates — get none, because that Drive folder is shared with anyone who has the link. To make
them, paste the script into script.google.com while signed in as the owner of the MSCA09AA folder and
run `syncArchivesShortcuts` (instructions at the top of the file); run it again after adding rows to
`collections.csv`.

---

## Flyers and PDFs on hold

Flyers and PDFs often come from hosts, and some print a member's phone number or personal e-mail.
The site keeps such files off every page, the calendar files, `events.json` and the document library.

**How a file gets held.** Every Monday the workflow **Check flyers and PDFs for personal details**
(Actions tab; you can also start it with *Run workflow*) reads the words printed in every new flyer and PDF:
each Drive file in an `IMG:` or `Link:` line of the calendar, and each published document. Each file is read
once, and the result is written to `data/media-review.csv`. A file that shows a personal phone number,
a personal e-mail address or a sobriety date gets a row in `data/flyer-holds.csv`, and the workflow starts
a new build so the file disappears at once. **Flyers** are not checked for phone numbers: hosts print their
own contact and Zoom numbers on them, and the owner decided on Oct 22, 2026 to show them as uploaded. A flyer
is any picture, and any PDF on a calendar `IMG:` or `Link:` line, except a `Link:` labelled as a document
(agenda, minutes, report, budget, guidelines …). Flyers are still checked for personal e-mails and sobriety
dates; documents (the library, and calendar links labelled as documents) for all three. You can also hold a file by hand: add its row to `flyer-holds.csv`.

| File | Columns |
|---|---|
| `data/flyer-holds.csv` | `drive_id` (the long id in the Drive link), `reason` (what kind of detail — never the detail itself), `held_on` (YYYY-MM-DD), `notes` (where the file is used) |
| `data/media-review.csv` | `drive_id`, `checked_on`, `result` (`clean`, `hold: …`, `cleared` or `error: …`), `notes` — written by the workflow |

**How to release a file.** Ask the host for a version that shows only role e-mails and public office
numbers. In Google Drive, open the old file and choose **Manage versions → Upload new version** with the
corrected file, so the link and the id stay the same. Then:

1. delete the file's row in `data/flyer-holds.csv`, and
2. if `data/media-review.csv` has a row for it whose result starts with `hold`, change that result to
   `cleared` (you looked at the new version) or delete the row (the next Monday check reads it again).

`node scripts/check-calendar.mjs` lists every held file the calendar still uses, upcoming events first.

**False alarms.** The check reads pictures with OCR, so it sometimes mistakes a Zoom ID or a public office
line for a personal number. Open the file; if nothing personal is printed, delete its row in
`data/flyer-holds.csv` and set its result in `data/media-review.csv` to `cleared`. A public office line that
keeps coming back belongs in `data/contact-allowlist.csv` (see [Anonymity rules](#anonymity-rules--read-before-editing)).

**Links on committee, resource, motion and district pages.** The weekly check reads only calendar files and
published documents. When you add a Drive link to `data/committee-resources.csv`, `resources.csv`,
`motions.csv` or `districts.csv`, check it once on a computer with the repository:
`node scripts/check-media.mjs --extra-links`. If it holds the file, either clear it as above (false alarm) or
remove the link from that CSV until a clean version is in Drive — those pages do not hide held files by themselves.

The check never blocks the website: if it fails, the site keeps building and publishing as usual.

---

## Old msca09aa.org addresses

Links to the old WordPress site live on in flyers, QR codes, district websites and aa.org.
[`data/redirects.csv`](data/redirects.csv) sends each old address to its new page: one row per address, with
`old_path` (the old address, e.g. `/msca-officers/`), `new_path` (the page on this site, e.g. `/about/panel/`)
and an optional `note`.

- An `old_path` ending in `*` (e.g. `/event/*`) forwards every old address that starts with it.
- Never use the address of a page that exists on this site (e.g. `/calendar/`): the check stops with an error.
- Old Delegate's Corner posts are forwarded automatically from the `old_url` line in `src/content/delegate/*.md`.
- A Spanish short address (e.g. `/es/prf2028/` → `/es/service/prf-2028/`) gets its own forwarding page, in Spanish.
- When you rename an event or change its date, add the old address in both `/events/…` and `/es/events/…` forms: each
  gets a forwarding page, which says "This event page has a new address." (`legacy.renamed` in `data/text/common.csv`).
  If the entry later gets its old title back, the real page stays and the build warns (delete the row).
- A row that forwards to an event page the calendar no longer has (the entry was renamed, moved or deleted) forwards to the
  Events page (`/calendar/`) instead, and the build warns: point it at the event's new page.
- `/sitemap-old-addresses.xml` lists every old address that has a forwarding page. It is for submitting in Google
  Search Console during the move (not listed in robots.txt) and can be removed about six months after the move. After
  each deploy, the addresses that are new in it (a row just added here) are announced to Bing and the other IndexNow
  engines. Once after the move, announce all of them: *Actions → Build and publish the website → Run workflow*, tick
  **announce_old_addresses**.

---

## When the panel rotates

1. In `data/settings.csv`, set `panel`, `panel_years` and `previous_panel`. The menu, headings, text and the
   link-preview picture follow automatically (`{panel}`, `{years}` and `{previous_panel}` are filled in everywhere).
2. In `data/trusted-servants.csv`, copy the current rows, set `panel` to the new number, and fill in the
   new names (first name + last initial). Keep the old rows: they appear in the "previous panel" fold.
3. Add the new panel's Area meetings to Google Calendar, and give repeating meetings an end date.
4. Replace the logo files `src/assets/img/logo/logo-en*.{png,webp}` and `logo-es*` with the new panel's logo,
   keeping the same names and sizes. The link-preview pictures use `logo-en-512.png` and `logo-es-512.png`, so
   they show the new logo from the next build. The app's icons are drawn from `logo-en.png` and `logo-es.png`
   at every build too; see [The app](#the-app) for what people who installed it see.
5. Update `data/gsc.csv` with the new Conference cycle.
6. `/.well-known/security.txt` (where to report a security problem with the site; also at `/security.txt`) expires at
   the end of the panel's last year in `panel_years`, so step 1 renews it; it names `email_footer` as the contact, so
   make sure the incoming servant reads that mailbox (`src/pages/security-txt.11ty.js`).

The link-preview pictures (what chat apps show when someone shares a link: `src/assets/img/social-card.jpg`,
and `social-card-es.jpg` with the Spanish logo and words for the Spanish pages) are redrawn on every deploy from
`data/settings.csv` (panel, years), `data/hero.csv` (photo and credit) and the `site.card_*` rows of
`data/text/common.csv` (the words). To redraw them on your own computer: `npm run social-card` (needs Python 3 with
`pip install pillow`, and `npm install` for the site's fonts; GitHub installs the version pinned in
[`scripts/requirements-social-card.txt`](scripts/requirements-social-card.txt)). If the redraw ever fails on GitHub, the pictures in the
repository are used.

---

## Anonymity rules — read before editing

Tradition Eleven: *"we need always maintain personal anonymity at the level of press, radio, and films."*
The internet is all three. Everything here is public and permanent, and search engines index it.

**Never put on this site, in any file, flyer, calendar entry or document:**

- a member's last name. Write `Jane D.`, never `Jane Doe`.
- a personal e-mail address. Use role addresses such as `registrar@msca09aa.org`.
- a personal phone number, or a Zoom personal meeting ID. Central-office and hotline numbers are fine.
- a home address, sobriety date or home group
- a photo in which a member's face can be recognized

**The build refuses to publish** when it finds:

- a personal-looking e-mail address or phone number on a page, in a calendar (`.ics`) or data (`.json`)
  file the site serves, or in a `data/` file;
- a trusted servant written with a surname, or what looks like a full name (first name + surname) on the
  panel, committee, district or event pages (elsewhere it is a warning);
- a link to a flyer or PDF on hold (see [Flyers and PDFs on hold](#flyers-and-pdfs-on-hold)).

It also warns when a Zoom ID looks like a Southern California phone number: ask the host whether it is
their personal meeting room.

**Allow lists.** Two files tell the check what is *not* a problem:

- [`data/contact-allowlist.csv`](data/contact-allowlist.csv) (`value`, `kind` = `email`, `phone` or `email-approved`, `reason`):
  role mailboxes that happen to be on Gmail or Outlook — their name must say which role they serve — and
  public phone lines. Never a person's own address or number, with one narrow exception: `email-approved` is a
  servant's own address published at an explicit, dated request recorded in `reason`; it must be that servant's
  `email_alt` (never `email`) in trusted-servants.csv, and the reason names the seat, the servant and the date
  (today the Grapevine Chair, Oct 17, 2026, and the Inter-District Hispanic Chair, Dec 8, 2026). Pages label it "own e-mail".
- [`data/name-allowlist.csv`](data/name-allowlist.csv) (`phrase`, `reason`): words that look like a full name
  but are not a member's: venues, place names, book titles and authors, Class A (non-alcoholic) trustees,
  GSO staff. Never a member's real name.

Whatever is added to these lists is published without further checks, so a second person should look at
every change. [`.github/CODEOWNERS`](.github/CODEOWNERS) names that reviewer. It takes effect once the
repository has a ruleset (see [One-time setup](#one-time-setup-webmaster), step 5).

Git keeps history, and GitHub keeps more than git: removing something private in a new commit does not erase it,
and neither does rewriting the history on its own (a squash or a force-push). GitHub still shows an old commit to anyone
who has its id, and the **Actions** tab lists every build with the commit it built. If something private was committed or
published, tell the webmaster at once (Info@ManPasand.com). The webmaster then:
1. removes it at its source (the CSV, the Google Calendar entry, the Drive file) and commits, and changes any password,
   key or Zoom passcode it showed. For a password or key that may be enough: GitHub Support does not purge what a
   change of password already fixes;
2. rewrites the history so that no branch contains it any more. First pause both workflows (*Actions → the workflow →
   ⋯ → Disable workflow*) and lift any ruleset on `main` that blocks force pushes. Then, in a fresh clone, run
   `git-filter-repo --sensitive-data-removal` (version 2.47 or later) followed by `git push --force --mirror origin`,
   and keep the "First Changed Commit(s)" line it prints. Anyone with a clone or fork must delete it and clone again;
3. deletes the Actions runs that built the affected commits (*Actions → the workflow in the left sidebar → ⋯ at the
   right of the run in the list, not inside the opened run → Delete workflow run*);
4. only then asks GitHub Support to remove the cached views and the commits no branch points to any more, giving the
   repository name, the number of affected pull requests and the First Changed Commit(s) (GitHub's guide "Removing
   sensitive data from a repository"). Support acts only once no fork holds the data. This takes days, and the decision
   is GitHub's. Afterwards, switch the workflows and the ruleset back on.

If the data is already in no branch (for example, commits from before a squash), skip step 2.

---

## When the build turns red

Open the red run in the **Actions** tab. The *Check the built site* step lists each problem with the file
or page it is on, for example:

- a personal e-mail address or phone number (see [Anonymity rules](#anonymity-rules--read-before-editing));
- a broken row in a CSV file (a missing comma, or a `"` that is never closed) — the line number is given;
- a link to a page that does not exist;
- a text key a page uses that has no row in `data/text/*.csv`;
- a page title or description that shows `&amp;amp;` instead of `&`.

Fix the file, commit, and the next build tries again. Lines marked `!` are warnings: they never block
the site, but they are worth a look.

---

## Staying switched on

GitHub pauses the scheduled runs of a workflow after 60 days without a commit to the repository. The site
prevents that by itself: the three-hourly build switches both workflows back on once a day, and the Monday
flyer check does the same. Nobody needs to do anything.

If the site ever stops updating on its own (the "Calendar refreshed" date at the bottom of the calendar page,
`/calendar/`, stays old: it is the day of the last build), open
**Actions**, choose *Build and publish the website* (and *Check flyers and PDFs for personal details*), and
press **Enable workflow** if GitHub shows it. Then press **Run workflow** once.

---

## The app

The website can be installed like an app on any phone, tablet or computer: it then opens from the home screen,
Start menu or Dock in its own window, and the pages already opened work without internet. There is nothing to
publish in an app store, and nothing to do when something changes: the app *is* the website.

**Installing.** The app is called **MSCA09** under its icon (`app.short_name` in `data/text/common.csv`), and
**MSCA09 – A.A. Area 09** (Spanish: **MSCA09 – Área 09 de A.A.**) in install windows and app lists (`app.name`). Chrome, Edge and
Samsung Internet offer it themselves (an install button in the address bar, or in the menu). From the second page a
visitor opens, a small card at the bottom of the screen invites them to install it ("Not now" hides it on that device
for 30 days; never on the newcomers page, the form pages or where the app cannot be installed or already is). Every
page also has **Install the app** at the bottom: it opens the browser's own install window, or
shows the steps for that device (iPhone and iPad: Share → Add to Home Screen; Mac Safari: File → Add to Dock;
Firefox on Android and Windows). It is hidden where the browser cannot install apps and once the app is installed.
iPhones, iPads and Mac Safari keep the app apart from the browser and never tell the browser it was added, so there
the install window has a "Don't show this again" link. One app for both languages: it opens in the language of the
last page read on that device (an iPhone or iPad app keeps its own: the device's language at its first start, then
the last page read inside the app).

**Changes reach everyone by themselves.** Nobody needs to reload anything after an edit:

- every click in the app or the website fetches the newest page while online (a copy is kept for offline use; on a
  very slow connection a copy downloaded within the last hour may be shown first; a page the app has not saved yet
  may come from the browser's own copy, at most 10 minutes old);
- a page left open (an app in the background, a tab) checks for a newer version when it comes back on screen, when
  the device comes back online and every 10 minutes. If *that page* changed, it reloads itself at a moment that
  cannot disturb anyone: while it is not on screen, or the instant it comes back, at the same place on the page,
  and only once the new page has really arrived. It never reloads while someone is typing, a window or the photo
  viewer is open, a recording is playing, something the visitor opened (a fold, "Show more") is open, or on the
  pages with a form (budget request, expense report, Forum volunteers): those pages update at the next click. The
  "Calendar refreshed" date at the bottom of the calendar page does not count as a change;
- new styles, scripts and the offline copy follow at the next visit (the service worker updates itself).

GitHub's servers keep a copy of each file for up to 10 minutes, so a change can take about 10 minutes after the
build to reach everyone.

What does **not** update by itself: the app's **name** (`app.name`, `app.short_name` in `data/text/common.csv`)
and its **icon** (drawn from the panel logo). Chrome and Edge ask people who installed the app to approve a new
name or icon (menu → *Review app update*); iPhones, iPads and Mac Safari keep the name and icon they had when the
app was added (removing and adding it again shows the new ones). Everything else in the app follows the website.

**Offline.** Pages someone has opened (the last 80, for 30 days from their last download), the home pages (not where
the browser is set to save data) with their styles and scripts (not all their banner photos) and everything the
offline page needs are kept on the device — but for the iPhone home-screen icon and the fonts' rare extra letters
(kept once a page uses them), as the files kept at install are downloaded again on a newcomer's first visit. A page
never opened shows a short "You're offline" page listing the main pages that are saved, and opens by itself once the
device is back online. Flyer pictures are always shown from Drive while online, so a flyer replaced or taken down on
Drive is never shown from a saved copy; offline, the ones already seen are shown for 7 days after their last download.

**Switching it off.** In `data/settings.csv`, set `app` to `off`. The next build removes the app from the site, and
every device that installed it unregisters it and deletes its saved copies at its next visit (the website itself
works as before). An app icon already on a home screen, Start menu or Dock stays (no website can remove it) and
simply opens the website; people remove it themselves. Set it back to `on` to bring the app back. **Never delete `sw.js` by hand**: a device keeps the
last service worker it has as long as the address answers, so a missing file would leave old copies in place.

How it is built (for developers): `scripts/build-pwa.mjs` (the last step of `npm run build`) draws the icons from
the logo, writes `site.webmanifest` from the `app.*` rows of `data/text/common.csv` (and stops the build when one is
missing), gives every page a fingerprint
of its content and the site one of all of them (`<meta name="msca-page">`, `<meta name="msca-build">`,
`version.json`), and writes `sw.js` from `scripts/sw-template.js` with the files the offline pages need. The service
worker uses Google's open-source Workbox library (`node_modules/workbox-*`, copied to `assets/vendor/`);
`src/assets/js/pwa.js` registers it, keeps open pages up to date and runs the install button; `src/pages/offline.njk`
is the offline page. Everything is made from the built files alone, so an identical build gives identical files and
the three-hourly build still skips publishing it. `npm run check` fails the build when the pages, the manifest and
the service worker disagree. A local `npm start` has no fingerprints, so no service worker runs there (and any left
from testing a build on the same address is removed). Navigation preload (switched on in the worker's `activate`)
stays on in every visitor's browser whatever later worker it runs: to take it out, keep that listener with
`disable()` in place of `enable()` for good, as a worker that ignores it has every page requested twice.

---

## One-time setup (webmaster)

1. **Publish with GitHub Pages:** go to *Settings → Pages → Build and deployment → Source* and choose
   **GitHub Actions**. Then run *Actions → Build and publish the website → Run workflow* once.
   - Until a custom domain is set, the site is at `https://<user>.github.io/<repository>/`. Every
     link adapts to that sub-folder automatically.
2. **Use the domain msca09aa.org** when the Area is ready to retire the WordPress site:
   - Go to *Settings → Pages → Custom domain*, enter `msca09aa.org`, and save. Tick **Enforce HTTPS** once it is offered.
   - At the domain registrar, point the apex record to GitHub Pages (four `A` records: 185.199.108.153,
     185.199.109.153, 185.199.110.153, 185.199.111.153) and add a `CNAME` record for `www` → `<user>.github.io`.
   - Set the repository variable `SITE_URL` to `https://msca09aa.org` (*Settings → Secrets and variables →
     Actions → Variables*) so share links and the sitemap use the domain. (`site_url` in `data/settings.csv`
     is used for builds on your own computer; on GitHub it only confirms the domain before search engines are told
     about changed pages (see 6), so keep both on the same domain.)
   - Old WordPress addresses keep working through `data/redirects.csv` (see [Old msca09aa.org addresses](#old-msca09aaorg-addresses)).
3. **Optional — automatic document listing:** create a Google API key
   (console.cloud.google.com → APIs & Services → enable **Google Drive API** → Credentials → API key,
   restricted to the Drive API) and save it as the repository **secret** `GOOGLE_API_KEY`
   (*Settings → Secrets and variables → Actions → Secrets*). Then save the id of the Area's `MSCA09AA`
   Drive folder (the long code at the end of the folder's address in Drive) as the repository **secret**
   `DRIVE_FOLDER_ID` (*Settings → Secrets and variables → Actions → Secrets*). Use a secret, not a variable:
   the repository and its build logs are public, a variable's value is printed in the logs while a secret is
   masked, and the folder is shared as "Anyone with the link", so its id would open the whole folder. Leave `drive_folder_id` in `data/settings.csv` empty.
   The `MSCA09AA` folder must stay shared as "Anyone with the link".
4. Give other trusted servants **write** access to the repository (*Settings → Collaborators*) so
   the site never depends on one person.
5. **Optional — a reviewer for the allow lists:** *Settings → Rules → Rulesets → New branch ruleset* for
   `main`, with **Require a pull request before merging** and **Require review from Code Owners**. Add
   **GitHub Actions** to the ruleset's **bypass list**: without it, the automatic calendar-mirror and
   flyer-check commits cannot be saved. Note that every edit on github.com then becomes a pull request that
   someone approves.
6. **Search engines:** Google and Bing find every page through `https://msca09aa.org/sitemap.xml`. Adding the site to
   **Bing Webmaster Tools** (and submitting that sitemap there) is still done by the site owner, with the owner's own
   account. Nothing else to do: after each published build, the workflow tells Bing and the other IndexNow search
   engines (Yandex, Seznam, Naver …) which pages are new, gone or have a new date in the sitemap
   (`scripts/indexnow-urls.mjs`; Google ignores IndexNow and keeps reading the sitemap). Pages with no date of their
   own (the home pages, About, the districts, committees, document shelves and service pages …) are dated by what they
   say: each build compares a fingerprint of every page's text with the live site's `/assets/data/page-dates.json`
   and gives the pages whose text changed that day's date (`scripts/sitemap-dates.mjs`; never the time of the build,
   and no date at all while the live site has no such file). An edit to a CSV row therefore reaches Bing the same day,
   for every page that shows it. That step never stops the
   site from being published. It sends nothing from a github.io address, nor when the `SITE_URL` variable and
   `site_url` in `data/settings.csv` name different domains (after a domain change, update both). It proves the
   site is ours with the key file `src/static/f1f9a3cf3b8c585da33183d939e2933f.txt`, published at the root of the
   site: **never delete, rename or edit it.** (If it is ever lost, any new file there named
   `<32 characters 0–9 and a–f>.txt` that holds exactly its own name, without the `.txt`, works.)

---

## For developers

The site is an [Eleventy](https://www.11ty.dev/) 3 static site, styled with [Tailwind CSS](https://tailwindcss.com/) v4
and made interactive with [Alpine.js](https://alpinejs.dev/). Volunteers never need any of this:
GitHub Actions builds the site.

```sh
npm install
npm run fetch        # download the calendar (and the Drive listing if GOOGLE_API_KEY and DRIVE_FOLDER_ID are set),
                     # then add new link-preview flyers' sizes to data/flyer-sizes.json (commit it; never blocks)
npm start            # http://localhost:8080 — rebuilds as you edit
npm run build        # full build into _site/ (pages + CSS + search index; CSS/JS links get content hashes)
npm run check        # anonymity, links, CSV and missing-text checks on _site/ (and page size: Googlebot reads 2 MB),
                     # plus link-preview tags, canonical / hreflang / sitemap agreement and JSON-LD (scripts/lib/seo-checks.mjs)
node scripts/check-site.mjs _site_preview   # the same checks on another output folder
npm run test:site-search                    # the site search on _site/: key searches, and each hub page found by its name
npm run check:calendar                      # calendar entries that need fixing in Google Calendar
npm run test:calendar                       # the calendar parser's tests (e.g. how a Location line is read); no network
npm run check:media -- --dry-run            # read new flyers/PDFs (needs tesseract + poppler); changes nothing
npm run drive:recordings                    # add new Zoom recordings to data/recordings.csv (Drive for Desktop + ffprobe)
npm run social-card                         # redraw src/assets/img/social-card.jpg and social-card-es.jpg (Python + pillow)
```

| Path | What it is |
|---|---|
| `data/` | All content as CSV files (see `data/README.md`) plus the calendar mirror `calendar.ics` |
| `data/documents/` | The document index, split into small files (`current.csv`, `archive-*.csv`, `held.csv`) |
| `src/pages/` | One template per page type. Each is built once per language, and detail pages once per district, committee, event and so on. |
| `src/_data/` | Loaders that turn the CSVs and the calendar into page data |
| `src/_lib/` | Shared code: CSV reading, i18n (`t`, `loc`, `lurl` filters), the calendar parser, and plugins per section |
| `src/_includes/` | Layouts, partials and macros (`macros/ui.njk`, `macros/events.njk`, …) |
| `src/assets/` | CSS (Tailwind input + per-section files), browser scripts, images |
| `src/content/delegate/` | Archived Delegate's Corner posts (Markdown) |
| `scripts/` | Calendar fetch and check, Drive listing and id filler, Zoom recordings list, site check, flyer/PDF check, document scanner, social-card builder, CSS/JS content hashes, the sitemap's content dates (`sitemap-dates.mjs`), the IndexNow list of changed pages, the installable app (`build-pwa.mjs`, `sw-template.js`) |
| `.github/workflows/deploy.yml` | Build and deploy on push, every 3 hours, and on demand (a scheduled build identical to the last published site is not deployed again); after a deploy, the changed pages are announced to IndexNow |
| `.github/workflows/media-check.yml` | The Monday flyer and PDF check |

Conventions:
- Text comes from `{{ "key" | t(lang) }}`, and CSV columns are picked with `{{ row | loc("title", lang) }}`
  (reading `title_es` on Spanish pages). Both fill in `{panel}`, `{years}` and `{previous_panel}` from settings.
- Internal links are written as `/path/` and passed through `| lurl(lang)`.
- Colours come from palette names (`ocean iris coral sun sage copper blush lilac sea`) set with `style="{{ color | accent }}"`.
  The build turns each such style into `class="ac-<colour>"` (the `accentClasses` transform; the classes are in
  `site.css`, one per name of `ACCENTS` in `src/_lib/filters.js`: a new colour there needs its class too).
- Icons: `{% icon "name", "classes" %}` (Lucide) writes `<svg class="lucide …"><use href="#i-name"/></svg>`; the
  `iconSprite` transform gives each page one hidden sprite with the icons it uses, right after `<body>`, also those in
  its `<template>`s and JSON. Markup a script builds from data takes `iconSvg()` (the whole drawing) instead.
- Data files in `src/_data/` must have a single default export.
- Notices that only the browser can know are true ("This event has ended", "Happening now", "Nothing is scheduled
  right now", "The calendar didn't load", a city finder's "No city found") are never sent as page text. AI answer
  engines (ChatGPT, Claude, Perplexity, Common Crawl) read the HTML without running scripts or CSS, so a hidden
  notice reads to them as if it were shown, right next to the events it contradicts. Send the element empty, with its
  words in `data-reveal-text="{{ 'key' | t(lang) }}"`: `app.js` writes them in when `data-reveal-after` or `data-empty`
  shows the notice. In an Alpine component, use `x-text="MSCA.tr('key')"` and list the key in the page's `jsText`
  (front matter). A notice keeps its words as text only where the build itself found it true (the `{% else %}` branch
  when a list is empty at build time). A list that `app.js` cuts to its first items (`data-limit`) sends the items past
  the limit with `hidden`, so the page reads one "Next:" date and does not move when the script runs.
- Sitemap dates (`scripts/sitemap-dates.mjs`, `npm run test:dates`): a page is dated by its title, description and
  `<main>` text with its link and picture addresses. A block that rolls forward by itself as days pass or only lists
  other pages (next dates, "Coming up", countdowns, counts of what is coming) carries `data-lastmod-skip`, which does
  nothing on the page, so it never re-dates the page; mark any new such block the same way (the macros in
  `macros/events.njk` already do). A page's own `lastmod` (front matter, YYYY-MM-DD) wins and is shown in the footer
  ("Updated …"); no page ever shows the time of the build, except the calendar page: its "Calendar refreshed" line
  (`data-msca-volatile`) and the day in its footnote (`calendar.footnote`, marked `data-lastmod-skip`).
- Search engines: a page with `noindex: true` gets no canonical or hreflang links and stays out of the
  sitemap; `altNoindex: true` drops the hreflang alternates when the other-language copy is noindex (the
  English Delegate's Corner posts get it automatically). The alternates (hreflang, `og:locale:alternate`) are also
  left out by themselves when the other-language copy does not exist or is noindex (`altIndexable`, the sitemap's
  own test), and `npm run check` stops the deploy when the pages, the canonical addresses and the sitemap disagree.
  `searchExclude: true` keeps a page out of the site search only.
- Titles: `meta_title_key` (or a computed `metaTitle`) gives a page a longer title for `<title>` and `og:title` only;
  the heading, breadcrumbs, share buttons and site search keep `title`. `title_suffix_key` replaces `site.title_suffix`
  after it (the Forum pages use `prf.title_suffix`), and the suffix is added only while the whole title, ` · ` and
  suffix included, stays within 60 characters and the title does not already contain it; otherwise a title that does
  not say A.A. or Alcoholics Anonymous gets the short ` · A.A.` (`site.title_suffix_short`). A Delegate's Corner post
  is an `og:type` article with `article:published_time` / `article:modified_time` (the days of its BlogPosting data).
  `ogImageAlt` (or a text key in `og_image_alt_key`, as on the Forum pages) describes a page's `ogImage` (the default
  picture uses `site.og_image_alt`). A page whose `ogImage` is a Drive flyer (event pages, the contributions page)
  also gives its width and height, from `data/flyer-sizes.json`: `npm run fetch` reads each new flyer's size there
  (a few KB per flyer, once) and never blocks the build; a flyer it could not read simply has no size yet. A flyer
  replaced in Drive under the same file id ("Manage versions") keeps its old size: delete its row to have it read again.
- Site search (Pagefind, `npm run build:search`): each page's `<main>` is indexed. A hub page (not an event or a post)
  also carries two meta fields in attributes of `<main>`, never as text on the page: `name` (its title, and on a
  district page the other ways to write its number, on the home page `site.alt_names`) and `keywords` (its
  `search.kw.*` row). `RANKING.metaWeights` in
  `src/assets/js/app.js` weights them so the hub comes before the event pages and posts that mention it, and the
  search box never shows them. After changing either, run `npm run test:site-search`. Browsers can add the site
  search to their search engines from `/opensearch.xml` (`/es/opensearch.xml`, linked from every page; words in
  `search.opensearch_*`): it opens the search box from `/?q=…`.
- The Organization data on every page (base.njk) also says when the Area was formed (`founding_year` in
  `data/settings.csv`), that it is a member of Alcoholics Anonymous (`site.aa_name`, aa.org and its Wikidata entry)
  and that it serves in English and Spanish. It is the same node on every page, also where an Event names the Area as
  its organizer: type NGO, the English `site.name` as its name, and the Spanish name and `site.alt_names` (both
  languages) as alternate names; the pages' visible text stays in their own language.
- Breadcrumbs: a page's trail (`crumbs` for `layouts/page.njk`; the event, district, committee and Forum pages set
  their own `crumbs` list and draw it from that) is also given to search engines as a BreadcrumbList by `breadcrumbLd`
  in `macros/ui.njk`: Home plus the page at least, so a page right under Home ("Home › Districts") gets one too; the
  hubs that draw their own trail (calendar, districts, newcomers) call it with the name their trail shows. Change the
  list, not the markup, so both agree. A trail through /service/ always names it with `service.title`, so the step
  reads the same on every page.
- District pages also describe the district as an Organization (`dxOrgLd` in `src/_lib/plugins/districts.js`): its
  name in both languages, page, role e-mail, own website and founding year from `data/districts.csv`, as part of the
  Area. Its `@id` (`/districts/<slug>/#organization`, the same in both languages) is also on the Event organizer the
  calendar writes for a district's event, and after the Area on an Area meeting the district hosts (an ASC or
  Assembly "Hosted by District 10"), so search engines join the two. No address, map position or area served.

### The guide for AI assistants (`/llms.txt`)

`https://msca09aa.org/llms.txt` (English) and `/es/llms.txt` (Spanish) are a short plain-text map of the site in the
[llms.txt](https://llmstxt.org) format, for AI assistants and other programs that someone points at the site: what
Area 09 is, that it keeps no full meeting list and how to find a meeting, that times are Pacific, the anonymity rule, and
lists of the key pages, the districts, the central offices (with the date by which their numbers were checked and a
link to their events page), this panel's Area meetings (from the calendar), the officers' role e-mail addresses, how to
contribute by Zelle and the calendar files. Search engines do not need it (they read the pages and the sitemap), and it is not in the sitemap, the site
search or the app.

Nothing in it is typed by hand: `src/pages/llms-txt.11ty.js` builds both files from the data, so they follow every
edit by themselves.
- Its sentences and headings: `data/text/llms.csv` (`en` / `es`).
- The lists: the menu (`data/nav.csv`) with each page's own search-engine description, `data/districts.csv`,
  `data/central-offices.csv` (shown rows; "Phone numbers checked on or after …" is the oldest `verified` date of
  those with a number, and is left out while one has none; the `/calendar/central-offices/` link only when that page
  is built), the officer rows of `data/committees.csv` (role mailboxes `…@msca09aa.org` only, plus `email_footer` in
  `data/settings.csv` as the general contact, and its `email_contributions` and `zelle_name` for the Zelle line,
  shown only while that address is an `…@msca09aa.org` mailbox), `data/document-categories.csv` and the committees.
- The Area meetings: every one-time Assembly, ASC, Pre-Conference, FORO, Servathon or Area event of `panel_years`
  (`data/settings.csv`) in the calendar, past and coming, with its date, kind (as on the `/service/` timeline), `Host:`
  district(s), place and format; the General Service Conference is left out. It is built from the entries, not from
  the build's date window, so it changes only when the calendar does.
- Never in it: servants' names, personal e-mails or phones, Zoom details, or a build date — its only dates are data
  dates (the calendar's, the offices' `verified`), so the files change only when the data does. `npm run check` checks them like a page (contacts, full names, held files, links to this site).

---

## Credits and licences

- Site code: MIT licence (see `package.json`).
- Banner photos: credited on the page and in `data/hero.csv`. They include CC BY-SA images from
  Wikimedia Commons (credit and licence link required) and Unsplash photos (Unsplash License).
- Open-source software: Eleventy, Tailwind CSS, Alpine.js, FullCalendar, Leaflet and
  Leaflet.markercluster with © OpenStreetMap contributors, PhotoSwipe, Swiper, Fuse.js, Pagefind, ical.js,
  Luxon, markdown-it, Workbox (the app's service worker), Lucide icons, and the Inter and Outfit fonts (SIL Open
  Font License).
- A.A.®, Alcoholics Anonymous®, the Big Book®, Grapevine® and La Viña® are registered trademarks of
  A.A. World Services, Inc. and A.A. Grapevine, Inc. This site speaks for Area 09 only.
