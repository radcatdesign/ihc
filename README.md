# IHEARTCOMIX

The iheartcomix.com website: plain static HTML, CSS and JS, a few small serverless functions for the email forms and the case study builder. Hosted on Vercel.

## What's in here

| Path | What it is |
| --- | --- |
| `index.html`, `work.html`, `about.html`, `news-press.html`, `gotg.html`, `404.html` | Top level pages |
| `case-study/` | Case study pages (`/case-study/<slug>`), built from `content/case-studies/` |
| `case-studies-items/` | Older links from the Work grid. They forward to `/case-study/<slug>` and hold each page's hand-picked Related Work list |
| `content/case-studies/` | Each case study as building blocks (JSON). The builder edits these |
| `builder/` | The drag and drop case study builder at `/builder`, plus the page template and renderer |
| `news/` | News detail pages (`/news/<slug>`) |
| `cms/`, `internal/styleguide.html` | Internal utility pages carried over from the old site |
| `css/`, `js/` | Styles and scripts. File names carry a content hash for caching |
| `images/`, `media/`, `fonts/`, `data/` | Images, video, the Founders Grotesk webfont, Lottie JSON |
| `api/subscribe.js` | Receives sign-ups from the Join popup and footer Subscribe forms |
| `api/builder/` | Login, file reads, publishing and uploads for the builder |
| `scripts/build-case-studies.js` | Rebuilds every case study page from its blocks (`npm run case-studies`) |
| `vercel.json` | Clean URLs (`/work` serves `work.html`) and long cache headers on assets |
| `sitemap.xml`, `robots.txt` | SEO basics |

URLs match the old site one to one, so existing links and search results keep working.

## Versions and branches

- **`main` is the live site.** Vercel deploys it to production, which is what the client sees and uses (including the builder at `/builder`). Releases are tagged: `v1.0.0` is the first. The builder shows its version next to its name.
- **`next` is the next version** (social media tools first). Every push to it gets a Vercel preview deployment, private to the Vercel team. A preview's builder publishes to its own branch, never to `main`, and shows a yellow "Test build" flag so it's never mistaken for the live one.
- **Fixes for the live site** go on `main` (tag `v1.0.1` and so on), then get merged into `next`.
- **Content keeps flowing on `main`**: case studies the client publishes land there. Merge `main` into `next` now and then so the preview has current content.
- **Releasing**: merge `next` into `main` and tag `v2.0.0`.
- For the preview's builder to sign in and save, `BUILDER_PASSWORD`, `GITHUB_TOKEN` and the Blob variables need **Preview** ticked in Vercel's Environment Variables (they're per environment). To be extra safe, also add `GITHUB_BRANCH` = `next` for Preview.

## Deploying on Vercel

1. In the IHEARTCOMIX Vercel team, **Add New > Project** and import `radcatdesign/ihc`.
2. Framework preset: **Other**. Leave Build Command and Output Directory empty.
3. Add the environment variable `SUBSCRIBE_WEBHOOK_URL` (see Forms below), plus the builder's variables (see Case study builder below).
4. Deploy, check the preview URL, then add `www.iheartcomix.com` (and the bare domain redirecting to it) under **Settings > Domains** and update DNS as Vercel instructs.

Every push to `main` redeploys production. Branches get preview URLs.

## Forms

Both sign-up forms post to `/api/subscribe`, which forwards the email as JSON to whatever URL is in `SUBSCRIBE_WEBHOOK_URL`. A Zapier or Make webhook is the quickest option and can push to Klaviyo, Mailchimp, a Google Sheet or Slack. Until that variable is set, the forms show their error message instead of quietly dropping sign-ups.

## Case study builder

Go to `/builder` on the site. It lists every case study. Open one, or start a new one (blank or as a copy of an existing page), and build it from blocks:

- **Section:** the colored accordion panels on the page. Drag the dots to reorder them. The palette button in a section's header sets its color (Auto follows the page's usual color order).
- **Words:** Text, Two columns, Photo + text, Quote, Marquee (giant scrolling words), Steps.
- **Photos, video and sound:** Gallery, Wide gallery, Big image (photo or loop), Two-up, Photo grid (three, four or mosaic), Social row (vertical clips), Before + after (drag slider), Video (an uploaded video or a Vimeo link), Audio (a radio spot, podcast clip or soundtrack).
- **Results and credits:** Stats, Logos, Credits.
- **Intro photos:** photos next to the intro text, only in the Intro. Layout is Slider (one at a time) or Vertical, for posters, phone screens and story frames: every photo whole in a staggered wall, two across, with the text pinned beside it. On phones the text comes first and the photos swipe sideways.

Hover a block in the left column to see a real render of it (on a phone, the Add sheet shows the same previews). The preview images live in `builder/previews/`. Drag a block onto the page, or click it to add it to the selected section. The live preview on the right is the real page template. Work in progress is saved in the browser until you publish, and Undo/Redo covers everything.

**Photos** go through a crop step first (Original, Free, Square, 4:5, 3:2, 16:9, 9:16; bubble photos start square). Logos, GIFs and SVGs skip it. Intro photos in the Slider layout start on a **Slider** shape (800 × 530, the slider's desktop size) with a dashed guide for the part phones and 768 to 991 px windows keep; shapes live in `SLOTS` in builder.js. Any photo already in a tray can be re-cropped from the crop button on its tile: the builder loads the uploaded copy (through `/api/builder/photo` for Blob and Webflow CDN photos), runs the crop step and uploads the new crop in its place, keeping the alt text. Then they're resized and compressed to WebP in the browser: if the result is still over about 1.6 MB, the quality and then the size step down until it fits, so a 15 MB camera photo lands well under 1 MB. A toast shows the saving ("14 MB → 676 KB, 95% smaller") and the slot keeps it on the photo. Everything is stored in Vercel Blob.

**Videos** (MP4, MOV or WebM) are converted to WebM (VP9, with Opus sound where it's kept) in the browser before they upload, with a progress readout and the saving shown at the end. Long side up to 1920 (1280 for the vertical hero), up to 30 fps. Loops drop the sound; videos in galleries and the Video block keep it. Conversion runs at roughly real time on a recent laptop in Chrome or Edge. Browsers that can't make WebM upload MP4 and WebM files as they are. The encoder is [mediabunny](https://mediabunny.dev) 1.65.2 (MPL-2.0), vendored in `builder/vendor/` and only loaded when a video is dropped in. Where videos go:

- Galleries: uploaded videos play in the slider with controls (Vimeo links still work).
- Video block: upload a file or paste a Vimeo link.
- Hero: a background video (muted loop) instead of a Vimeo link.
- Big image, Two-up, Photo grid, Social row: muted loops, as before.

**Audio** takes an MP3, M4A or WAV. The builder reads the waveform and length in the browser (so the page can draw the player without loading the file), and re-encodes big or uncompressed files to AAC (M4A) at 128 kbps where the browser can (Chrome and Safari on a Mac or PC). On the page it's a white pill player: play, a waveform you can click, drag or arrow through, the time, and 1×/1.25×/1.5×/2× speed. Only one plays at a time and closing its section pauses it. Files over 4 MB need `BLOB_READ_WRITE_TOKEN`; without it the builder squeezes long files to fit (down to 48 kbps mono) and says so.

**Hero layout** is either Photo or video (the usual) or **Vertical videos**: up to three 9:16 cards (Reels, TikToks, Stories; photos work too) standing in the middle over a blurred copy of the middle one, with the big title running behind them and the client and services along the bottom. On phones they stack: cards, then the title, then client and services.

**Templates** are saved layouts (intro blocks and sections, with their colors and settings). In a case study, the Templates button saves the current layout as one, either just the layout or with the words and photos, or loads one in (replace the blocks or add its sections to the end; Undo puts things back). The Templates tab on the case study list lists them, opens them in the same editor to change, deletes them, and starts new case studies from them. They live in `content/templates/`.

**Awards** sit under Services in the hero card. They show as filled bubbles ahead of the service bubbles on the case study hero and the Work page, the Work page filter gets an Awards group, and `/work?awards=<slug>` links straight to a filtered list.

**Page settings** holds the page title and description for Google and link previews, whether the page shows on the Work page (with its summary; the Work page uses the hero photo on the grid and behind the list on hover, and only a page with no hero photo keeps a separate Work photo) and whether it gets a homepage bubble (category, bubble photo, hover clip, award badge).

**Publish** commits the page, its block data, and any changes to `work.html`, `cms/cs.html`, `sitemap.xml` and `content/index.json` to `main` in one commit. Vercel redeploys and the builder tells you when it's live, usually within a minute or two. If someone else published the same case study after you opened it, it stops and asks you to reload first.

### Setup (once)

In the Vercel project, **Settings > Environment Variables** (Production):

| Variable | Value |
| --- | --- |
| `BUILDER_PASSWORD` | The password for `/builder`. Share it with whoever edits case studies |
| `GITHUB_TOKEN` | A GitHub fine-grained token: Repository access **Only select repositories > radcatdesign/ihc**, Permissions **Contents: Read and write** |
| `BLOB_STORE_ID` | Added for you when a **public** Blob store is connected to the project (**Storage** tab). A private store won't work: the photos are for the public site |
| `BLOB_READ_WRITE_TOKEN` | Needed for any upload that's still over 4 MB after compression (most hero and full-length videos), which goes straight from the browser to Blob. Copy it from the Blob store's `.env.local` tab |

Optional: `GITHUB_REPO` (default `radcatdesign/ihc`) and `GITHUB_BRANCH` (default `main`). Redeploy after adding variables.

### Changing the template or block styles

Case study pages are rendered from `builder/case-study.template` by `builder/render.js`. Styles for the newer blocks live in `builder/src/cs-blocks.css` and a small helper script in `builder/src/cs-blocks.js`. After changing any of these, run `npm run case-studies` to rebuild every page (and re-hash the CSS/JS), then commit. Hand edits to `case-study/*.html` get replaced the next time that page is published, so make content changes in the builder or the JSON.

### The Hatstack hat

Once you're signed in to the live builder, a flower hat sits in the bottom right. It's the client's line to the Hatstack team: ask for a change, report a bug or book time, and the answer comes back in the same chat. It's loaded by `hatChat()` in `builder/builder.js` from `hatstack.work/hat.js`, and never on the sign-in screen, a local copy or a test build.

## Editing content

Case studies are edited in the builder (above). Everything else is plain HTML.

- **New images:** drop them in `images/` and reference them as `/images/<file>`. Export web sizes (2000px wide max, WebP or AVIF) and keep files under a few hundred KB.
- **Homepage bubble photos:** each project bubble shows one featured photo, the bubble photo set in the builder's Page settings.
- **CSS or JS changes:** CSS and JS are minified. If you edit a hashed file like `css/ihc.<hash>.css`, rename it with a new hash (or any new suffix) and update the references, otherwise returning visitors keep the cached copy for up to a year.

## Previewing locally

```
npx serve .
```

`serve` handles the clean URLs. Use `npx vercel dev` if you also want the forms function running locally.

## Notes

- Responsive image variants wider than 2000px were left out to keep the deployment under Vercel's 1 GB static file limit. Pages already fall back to the 2000px versions.
- Homepage bubbles use 800px WebP thumbnails (`*-t800.webp`), and the hover previews are animated WebP instead of GIF. Both are referenced from `cms/cs.html`, which the homepage reads for its project list.
- Hover backgrounds on the Work list, homepage previews and the reel video only load when they're on screen (see the small `ihc*` helpers at the top of each page's `<head>`).
- Videos live in `media/`. Re-encode new ones with FFmpeg before adding them: VP9 WebM at CRF 42 plus H.265 MP4 at CRF 30, sized to about twice their on-screen width, audio removed for muted backgrounds.
- The mobile intro animation still loads from IHC's CloudFront bucket (`d1e09wm0wupq53.cloudfront.net/ihc/ihc-mob-intro`).
- `news-press---test*.html` are test pages that were live on the old site. They're not in the sitemap and can be deleted any time.
- New case studies use the default Related Work list at the bottom of the page. The hand-picked lists for older pages live in `case-studies-items/<slug>.html`.
- The builder's drag and drop is SortableJS and its upload client is `@vercel/blob`, both vendored in `builder/vendor/` with their licenses.

## Homepage Top 30 (1.3.0, on `staging` until approved)
- **Top 30** (`listing.home.showHomepage`, `q-show-homepage` in cms/cs.html) puts a case study in the homepage pool. Set it in Page settings, or several at once with **Edit Top 30** on the case study list, which publishes every change in one commit (`publishTop30` in builder.js). Only pages on the Work page count.
- Each load, the homepage shuffles the Top 30 and keeps one project per client (client names split on `•`, so "Universal Pictures • Peacock" blocks both), skipping any repeated photo. A client with several Top 30 projects shows a different one from load to load.
- Bubbles use the hero photo (`q-image`, about 800px). No hover GIFs. Related work rows on case study pages use the hero photo too (`q-hero`, about 1200px).
- Layout: laid out fresh each load (`layoutTile` in index.html). Items take sizes from the hand-placed spots of their kind, start on a jittered grid in random order, and push apart (and away from the reel) until the gaps are even. The tile covers about 70% with bubbles (`DENSITY`) and is always bigger than the screen plus one bubble, so nothing shows twice at once; big screens get extra news and quotes instead of wider gaps.
- News bubbles come from the News page (`getNews` reads /news-press): photo with a NEWS tag, headline and outlet on hover, opening the story. 8 per load on desktop (5 on phones), more on big screens. One quote per article or project, and no news story a quote already links to.
- The News link is back in the menu on every page (it was there but hidden). It has no menu hover picture yet, so hovering it keeps the current page's picture.

## Video player (1.3.0, on `staging` until approved)
- Vimeo and YouTube embeds on case study pages (video blocks, gallery slides, vertical intro) become the IHC player: poster with the red speech-bubble play button, then a white control pill with play/pause, a scrubbable playhead, time, sound and full screen. Players load only on play. Vimeo through player.js with `controls=0` (needs a paid Vimeo plan on the video's account, otherwise Vimeo's own controls show as well), YouTube through the IFrame API. Code at the end of `builder/src/cs-blocks.js`; styles under "IHC video player" in `builder/src/cs-blocks.css`. Hero background videos are left alone.

### Sharing a preview
The builder's preview bar has **Copy a share link** (link icon) and **Open in a new tab**. Both save the preview as it looks right now, published or not, and give it an address anyone can open: `www.iheartcomix.com/preview/<id>` (not indexed). Each case study keeps one link per browser, so sharing again updates the page behind a link that was already sent. Snapshots live in the Blob store under `previews/` and are served by `api/preview.js`; `api/builder/share.js` saves them.

Before 1.2.4, Open in a new tab made a `blob:` page that only existed in that browser. Pasted elsewhere those addresses became `www.iheartcomix.com/<id>` and gave a 404; they now show a page explaining how to get a share link.
