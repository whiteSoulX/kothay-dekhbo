# Refined prompt: Kothay Dekhbo (কোথায় দেখবো)

Use this prompt to rebuild or extend the project with any AI coding tool or developer.

---

Build a website called **Kothay Dekhbo** (কোথায় দেখবো, "where will I watch it") for people in Bangladesh.

**What it does.** A visitor types a movie name. The site shows the best **legal** place to watch that movie in Bangladesh, with free options ranked first. It never hosts video and never links to unlicensed streaming sites, link directories or APK mirrors.

**Audience.** Bangladeshi movie watchers, mostly on mobile phones with patchy data and aged 18–34, who read both Bangla and English.

**Data sources.**
- TMDB API for search, posters, details and trailers. Use `search/movie`, `movie/{id}?append_to_response=videos,watch/providers`, `trending/movie/week`, and `discover/movie?with_original_language=bn`.
- TMDB watch providers (JustWatch data) for confirmed availability in region `BD`. Use region `IN` only as a hint when `BD` is empty.
- A hand-maintained list of licensed platforms in Bangladesh, each with its cost model, the audiences it serves and a search link. The list includes Toffee, YouTube (official channels), Bongo, Chorki, Bioscope+, iScreen, Binge, Hoichoi, Netflix, Prime Video, HBO Max, Apple TV and Google TV.

**Ranking rules.**
1. Offers that JustWatch confirms for Bangladesh come first, ordered free → free with ads → subscription → rent → buy.
2. If Bangladesh has no data, suggest platforms that fit the film. Bangladeshi Bangla films go to local platforms. Kolkata Bangla films go to Hoichoi and Chorki. Hindi and South Indian films go to Prime, Netflix and Toffee. International films go to global services. Within a fit, rank cheaper first.
3. If India has data and Bangladesh doesn't, push those platforms up and say so.
4. When Bangladesh data exists, don't suggest platforms JustWatch already tracks (Netflix, Prime and so on) unless they're listed.
5. Name one "best place to watch" (confirmed) or "best place to look" (unconfirmed), and say which one it is.

**Pages.**
- Home: a large search box, a "Trending this week" row and a "Popular Bangla films" row.
- Search results: a poster grid that updates as you type (debounced) and on Enter.
- Movie page (`/movie/{id}`): title, original title, year, language, runtime and rating. Then the best option as a cinema-ticket card, the other confirmed options, a "worth checking" list, the overview, a trailer and a share button.
- Movie pages also have a **Free to watch** button that reveals Bangladesh free/ad-supported listings confirmed by JustWatch and exact-title matches from official rights-holder channels. If no exact free option is known, say so and keep other free titles clearly labeled as alternatives.

**Requirements.**
- A Bangla/English toggle that remembers the choice, with Bangla digits in Bangla mode.
- The TMDB key stays on the server. Use a serverless proxy that only allows whitelisted paths and parameters and caches at the edge.
- A demo mode with made-up films so the site runs without a key.
- Self-hosted fonts that support Bangla, with no third-party trackers.
- Accessible: visible focus, keyboard navigable, respects reduced motion, works at 360px wide.
- Attribution in the footer: "This product uses the TMDB API but is not endorsed or certified by TMDB" and "Streaming availability from JustWatch."
- Deploys to Vercel with one environment variable (`TMDB_READ_TOKEN`).

**Out of scope.** Scraping or linking to piracy sites or unlicensed stream directories, embedding third-party players, user accounts.
