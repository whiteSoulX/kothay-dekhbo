# Kothay Dekhbo · কোথায় দেখবো

Type a movie name and see the best **legal** place to watch it in Bangladesh. Free options are ranked first.

- Uses TMDB for search, posters and details, and JustWatch data (through TMDB) for confirmed availability in Bangladesh.
- Uses a curated list of Bangladeshi and global platforms: Toffee, Bongo, Chorki, Bioscope+, iScreen, Binge, Hoichoi, Netflix, Prime Video, HBO Max, Apple TV and Google TV.
- Has a Bangla/English toggle, works on mobile, and self-hosts its fonts.
- Has no framework and no build step. The frontend is static, plus one serverless function.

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
