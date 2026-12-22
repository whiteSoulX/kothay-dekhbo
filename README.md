# Kothay Dekhbo · কোথায় দেখবো

Watch Bangla films and natoks **free, right on the site**, from the official YouTube channels of the people who own them. For anything else, type a movie name and see the best **legal** place to watch it in Bangladesh, with free options first.

- **Every country's films.** Search covers all of TMDB, so Hollywood, Bollywood, Telugu, Tamil, Malayalam, Korean, Japanese, Chinese and anime titles all show up with director, writers, cast and year. The home page has a row for each, and `/browse` filters by country and genre.
- **Free to watch here.** Full movies and natoks uploaded free by official channels (Bongo, Anupam, G-Series, CD Choice, Dhruba TV, Eagle, NTV, Rtv, plus Shemaroo and Goldmines for Hindi and Hindi-dubbed South Indian films) play in an embedded player on `/watch/{videoId}`. The list of channels is in `data/channels.json`.

- Uses TMDB for search, posters and details, and JustWatch data (through TMDB) for confirmed availability in Bangladesh.
- Uses a curated list of Bangladeshi and global platforms: Toffee, Bongo, Chorki, Bioscope+, iScreen, Binge, Hoichoi, Netflix, Prime Video, HBO Max, Apple TV and Google TV.
- Has a Bangla/English toggle, works on mobile, and self-hosts its fonts.
- Has no framework and no build step. The frontend is static, plus one serverless function.

## The free directory (`/free`)

A legal answer to link lists like TBCPL. `data/directory.json` lists free and legal places to watch, grouped into Bangla, Hindi and South Indian, anime, Asian dramas, Hollywood and world cinema, classics and documentaries, and live TV, plus a "paid but legal" section. Features that link lists don't have:

- **Automatic status:** `scripts/check-directory.mjs` opens every source every 6 hours and marks it Working, Slow or Down, with the time of the last check.
- **Tags and filters:** cost (free, free with ads, some titles free), sign-up needed or not, has an app, plays on this site, working now.
- **Plays here:** sources whose videos are in the catalogue link to a channel page where they play on this site.
- **Stars:** visitors can star sources; stars stay in their browser, so no account is needed.
- **Search inside the directory**, plus directory matches in the main search.
- **FAQ**, and links to suggest a source or report a broken link (GitHub issues).

Only add a source that owns or licenses what it shows.

## Other features

- **My list and Continue watching:** save films and videos, and pick up recently played videos. Stored on the device, so no account is needed.
- **Free only:** a switch on search results that hides everything you'd have to pay for.
- **Free to watch:** each movie page can show Bangladesh free or ad-supported listings confirmed by JustWatch, plus exact-title uploads from official rights-holder channels. It never redirects to unverified streaming directories.
- **Your authorized streaming site:** an optional movie-page button opens your own HTTPS title page. Configure `STREAMING_SITE` in `public/js/platforms.js`; its URL template must contain one `{id}` placeholder for the TMDB movie ID. The button stays hidden until configured.
- **Free alternatives:** when a film has no confirmed free option, its page suggests other free titles from the catalogue.
- **Dark mode**, which follows the device setting unless the visitor picks one.
- **Installable app:** a service worker (`public/sw.js`) caches the app so it opens fast and can be added to a phone's home screen.
- **Keyboard:** `/` or Ctrl/⌘+K jumps to search.

## The free-to-watch catalogue

`scripts/build-catalog.mjs` reads the channels in `data/channels.json`, keeps only full movies and natoks (no songs, clips, trailers or Shorts), checks that each video can be embedded, and writes `public/data/catalog.json`. A GitHub Action (`.github/workflows/catalog.yml`) runs it every 6 hours and commits the result, which makes Vercel redeploy.

- **Without a key**, it reads each channel's public feed (the latest 15 uploads). The catalogue grows over time because older items are kept and re-checked.
- **With a YouTube Data API key**, it reads hundreds of uploads per channel with real durations and region blocks. Create a free key in Google Cloud Console (enable "YouTube Data API v3"), then add it in GitHub under **Settings → Secrets and variables → Actions** as `YOUTUBE_API_KEY`. A full run uses about 250 of the 10,000 free daily quota units.
- **Adding a channel:** only add channels that belong to the film's producer, label, TV channel or OTT platform. Re-uploads by other people are piracy even when they're on YouTube.

## Run it locally

You need Node 18 or newer.

```bash
# 1. Demo mode: made-up films, no API key needed
npm run demo
# open http://localhost:3000

# 2. Real data
cp .env.example .env
# put your TMDB read access token in .env, then:
npm run dev
```

**Getting a TMDB key:** create a free account at themoviedb.org, go to Settings → API, and request a **Developer** key. Copy the **API Read Access Token** (the long one) into `TMDB_READ_TOKEN`.

## Deploy to Vercel (free)

1. Push this folder to a GitHub repo.
2. On vercel.com, choose **Add New → Project** and import the repo. Leave the framework preset as **Other**. There's no build command, and Vercel serves `public/` automatically.
3. Under **Environment Variables**, add `TMDB_READ_TOKEN` with your token.
4. Click **Deploy**. You'll get a `*.vercel.app` URL.

From the command line instead: `npx vercel`, then `npx vercel env add TMDB_READ_TOKEN`, then `npx vercel --prod`.

Any Node host works too, such as a VPS, Render or Railway. Run `npm start` with the same environment variable.

### Custom domain for Bangladesh

- A `.com.bd` domain is registered through BTCL or one of its authorised resellers. A `.com` or `.xyz` from any registrar works just as well and is quicker to get.
- In Vercel, go to **Project → Settings → Domains**, add the domain, and set the DNS records it shows you at your registrar.
- Vercel's edge network serves Bangladesh from nearby regions. Search results are cached at the edge for an hour and movie pages for 12 hours, so repeat visits are fast and don't use up your TMDB quota.

## Adding Google AdSense

Apply at adsense.google.com once the site has a few weeks of real traffic and its own domain. Google reviews the site first. When approved, add your `ads.txt` file to `public/`, add the AdSense script, and relax the Content-Security-Policy in `vercel.json` to allow Google's ad domains (`pagead2.googlesyndication.com`, `*.doubleclick.net`, `*.google.com`, `*.googlesyndication.com`). AdSense rules require the site to have its own content beyond embedded videos, so keep the search, where-to-watch and Bangla text features.

## Before you publish

- **TMDB terms.** The TMDB API is free for **non-commercial** projects that credit TMDB. If you add ads or make money from the site, you need a commercial licence from TMDB (sales@themoviedb.org). Their attribution rules also ask for the TMDB logo. Download an approved logo from TMDB's branding page and add it next to the footer notice.
- **JustWatch attribution** is already in the footer. Keep it, because TMDB requires it for watch-provider data.
- **Platform names** are shown as plain text, not logos, to stay clear of trademark issues.
- Check `public/js/platforms.js` every few months. OTT platforms in Bangladesh change prices, domains and free tiers often.

## How "best place to watch" is decided

See `public/js/rank.js`. In short:

1. If JustWatch lists the film for Bangladesh, those offers come first, ordered free → with ads → subscription → rent → buy.
2. If not, the site suggests platforms that fit the film. Bangladeshi Bangla films go to Toffee, Bongo, Chorki and similar. Kolkata Bangla films go to Hoichoi first. Hindi films go to Prime Video and Netflix. International films go to the global services. Cheaper platforms come first.
3. If the film is listed in India but not Bangladesh, those platforms move up, because catalogues are often shared.
4. JustWatch doesn't cover most local platforms, such as Bongo, Chorki and Toffee. So for local films the ticket usually says **"Best place to look"** and gives a search link instead of a confirmed listing.

## Project structure

```
api/tmdb.js          Vercel function: proxies whitelisted TMDB requests
data/channels.json   official YouTube channels used for free-to-watch videos
scripts/build-catalog.mjs   builds public/data/catalog.json
.github/workflows/catalog.yml   runs the catalogue builder every 6 hours
public/js/catalog.js catalogue search and matching
lib/tmdb.js          proxy logic (path + parameter whitelist, caching)
lib/mock.js          demo films for MOCK=1
server.js            local / VPS server, no dependencies
public/index.html    page shell, SEO and share tags
public/styles.css    all styles
public/js/app.js     routing, rendering, events
public/js/rank.js    ranking logic
public/js/platforms.js  the platform list (edit this)
public/js/i18n.js    English and Bangla text
public/fonts/        Anek Bangla + Tiro Bangla (SIL Open Font License)
PROMPT.md            the refined spec for this project
```

## Ideas for version 2

- **Crowd-sourced availability for local platforms.** Let users report "it's on Chorki" and show a count. This fills the gap JustWatch leaves.
- **Official partnerships.** Ask Bongo, Chorki or Toffee for a catalogue feed or affiliate links. That gives you real local availability, plus revenue once you have a commercial TMDB licence.
- **Watchlist with alerts** ("tell me when this comes to a platform in Bangladesh").
- **Bangla-script search** that falls back to English titles when transliterated spellings don't match.
- **Series support** through TMDB's `search/tv` and `tv/{id}/watch/providers`.
