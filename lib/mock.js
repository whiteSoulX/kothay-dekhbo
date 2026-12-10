// Demo data for running the site without a TMDB key (MOCK=1).
// Every title here is fictional. Provider names match what JustWatch uses,
// so the ranking code is exercised the same way as with real data.

const p = (provider_id, provider_name) => ({ provider_id, provider_name, logo_path: null, display_priority: 1 });

const MOVIES = [
  {
    id: 9001, title: 'Borsha Raat', original_title: 'বর্ষা রাত', original_language: 'bn',
    release_date: '2023-06-30', runtime: 128, vote_average: 7.6, origin: ['BD'],
    genres: ['Drama', 'Romance'],
    overview: 'A ferry ticket seller in Barishal keeps meeting the same stranger on stormy nights, until the river floods the town.',
    providers: { BD: { flatrate: [p(1001, 'Chorki')] } },
  },
  {
    id: 9002, title: 'Nodir Naam', original_title: 'নদীর নাম', original_language: 'bn',
    release_date: '2019-04-14', runtime: 112, vote_average: 7.1, origin: ['BD'],
    genres: ['Drama'],
    overview: 'Two brothers return to their village on Pohela Boishakh to settle a land dispute their father started forty years ago.',
    providers: { BD: { ads: [p(1002, 'Toffee')], flatrate: [p(1003, 'Bioscope')] } },
  },
  {
    id: 9003, title: 'Signal Lost', original_title: 'Signal Lost', original_language: 'en',
    release_date: '2024-09-20', runtime: 117, vote_average: 6.9, origin: ['US'],
    genres: ['Thriller', 'Science Fiction'],
    overview: 'A satellite engineer receives a message from a probe that was switched off ten years ago.',
    providers: {
      BD: { flatrate: [p(8, 'Netflix')], rent: [p(2, 'Apple TV'), p(3, 'Google Play Movies')], buy: [p(2, 'Apple TV')] },
      IN: { flatrate: [p(8, 'Netflix')] },
    },
  },
  {
    id: 9004, title: 'Kolkata Postcards', original_title: 'কলকাতার পোস্টকার্ড', original_language: 'bn',
    release_date: '2022-10-07', runtime: 105, vote_average: 7.3, origin: ['IN'],
    genres: ['Drama', 'Comedy'],
    overview: 'A retired postman delivers the letters that were never sent from a closed College Street post office.',
    providers: { IN: { flatrate: [p(315, 'Hoichoi')] } },
  },
  {
    id: 9005, title: 'The Last Ferry', original_title: 'The Last Ferry', original_language: 'en',
    release_date: '2021-03-12', runtime: 98, vote_average: 6.2, origin: ['GB'],
    genres: ['Mystery'],
    overview: 'Passengers on a night ferry across the North Sea realise one of them is not on the manifest.',
    providers: {},
  },
  {
    id: 9006, title: 'Dhaka Nights', original_title: 'ঢাকার রাত', original_language: 'bn',
    release_date: '2025-12-12', runtime: 121, vote_average: 7.8, origin: ['BD'],
    genres: ['Crime', 'Thriller'],
    overview: 'A CNG driver becomes the only witness to a robbery in Motijheel and spends one night proving he is not involved.',
    providers: { BD: { flatrate: [p(1004, 'Bongo')] } },
  },
  {
    id: 9007, title: 'Monsoon Letters', original_title: 'Monsoon Letters', original_language: 'hi',
    release_date: '2020-08-14', runtime: 134, vote_average: 6.8, origin: ['IN'],
    genres: ['Romance'],
    overview: 'Pen pals in Shillong and Mumbai write for a decade without meeting.',
    providers: { BD: { flatrate: [p(119, 'Amazon Prime Video')] }, IN: { flatrate: [p(119, 'Amazon Prime Video')] } },
  },
  {
    id: 9008, title: 'Orbit', original_title: 'Orbit', original_language: 'en',
    release_date: '2023-07-21', runtime: 126, vote_average: 7.0, origin: ['US'],
    genres: ['Science Fiction', 'Adventure'],
    overview: 'The crew of a cargo station must decide whether to answer a distress call that could be a trap.',
    providers: { BD: { rent: [p(3, 'Google Play Movies')] } },
  },
  {
    id: 9009, title: 'Shimul Tree', original_title: 'শিমুল গাছ', original_language: 'bn',
    release_date: '2018-02-21', runtime: 96, vote_average: 7.4, origin: ['BD'],
    genres: ['Family', 'Drama'],
    overview: 'A schoolteacher in Rajshahi fights to save the hundred-year-old tree outside her classroom.',
    providers: { BD: { free: [p(192, 'YouTube')] } },
  },
  {
    id: 9010, title: 'Tide Runner', original_title: '물때', original_language: 'ko',
    release_date: '2022-05-25', runtime: 119, vote_average: 7.2, origin: ['KR'],
    genres: ['Action', 'Drama'],
    overview: 'A diver on Jeju Island races the tide to clear her brother’s name.',
    providers: { BD: { flatrate: [p(8, 'Netflix')] } },
  },
  {
    id: 9011, title: 'Paper Lanterns', original_title: '紙の灯籠', original_language: 'ja',
    release_date: '2024-07-19', runtime: 104, vote_average: 8.1, origin: ['JP'],
    genres: ['Animation', 'Fantasy'],
    overview: 'A girl who repairs lanterns in a seaside town finds one that shows the town as it will be in fifty years.',
    providers: { BD: { flatrate: [p(8, 'Netflix')] } },
  },
  {
    id: 9012, title: 'Jade River', original_title: '玉河', original_language: 'zh',
    release_date: '2023-02-10', runtime: 131, vote_average: 7.0, origin: ['CN'],
    genres: ['Action', 'History'],
    overview: 'A boatwoman smuggles a deposed prince down a river held by three rival warlords.',
    providers: {},
  },
  {
    id: 9013, title: 'Rail Gate', original_title: 'Rail Gate', original_language: 'te',
    release_date: '2025-01-14', runtime: 156, vote_average: 6.6, origin: ['IN'],
    genres: ['Action', 'Drama'],
    overview: 'A level-crossing keeper takes on the contractor who wants the village line closed.',
    providers: { BD: { flatrate: [p(119, 'Amazon Prime Video')] } },
  },
];

// Made-up cast and crew for the demo films.
const PEOPLE = ['Rafi Ahmed', 'Nadia Karim', 'Sumon Das', 'Tisha Haque', 'Arif Hossain', 'Mim Sultana', 'Jamal Uddin', 'Priya Sen', 'Kenji Mori', 'Li Wen', 'Ravi Teja Rao', 'Anna Clarke'];
function creditsFor(m) {
  const pick = (i) => PEOPLE[(m.id + i * 5) % PEOPLE.length];
  return {
    cast: Array.from({ length: 8 }, (_, i) => ({ id: m.id * 10 + i, name: pick(i), character: `Role ${i + 1}`, order: i, profile_path: null })),
    crew: [
      { id: m.id * 10 + 90, name: pick(9), job: 'Director', department: 'Directing' },
      { id: m.id * 10 + 91, name: pick(10), job: 'Screenplay', department: 'Writing' },
      { id: m.id * 10 + 92, name: pick(11), job: 'Story', department: 'Writing' },
    ],
  };
}

const summary = (m) => ({
  id: m.id,
  title: m.title,
  original_title: m.original_title,
  original_language: m.original_language,
  release_date: m.release_date,
  overview: m.overview,
  poster_path: null,
  backdrop_path: null,
  vote_average: m.vote_average,
  origin_country: m.origin,
});

const page = (results) => ({ page: 1, results, total_pages: 1, total_results: results.length });

function providersFor(m) {
  const results = {};
  for (const [region, data] of Object.entries(m.providers)) {
    results[region] = { link: `https://www.themoviedb.org/movie/${m.id}/watch?locale=${region}`, ...data };
  }
  return { id: m.id, results };
}

export function mockResponse(path, params) {
  if (path === 'search/movie') {
    const q = (params.get('query') || '').toLowerCase().trim();
    if (!q) return page([]);
    return page(
      MOVIES.filter((m) => m.title.toLowerCase().includes(q) || m.original_title.toLowerCase().includes(q)).map(summary),
    );
  }
  if (path.startsWith('trending/movie')) {
    return page(MOVIES.filter((m) => m.original_language !== 'bn').map(summary));
  }
  if (path === 'discover/movie') {
    const lang = params.get('with_original_language');
    const genreIds = (params.get('with_genres') || '').split(',').filter(Boolean).map(Number);
    const GENRE_IDS = { Action: 28, Adventure: 12, Animation: 16, Comedy: 35, Crime: 80, Drama: 18, Family: 10751, Fantasy: 14, History: 36, Mystery: 9648, Romance: 10749, 'Science Fiction': 878, Thriller: 53 };
    return page(
      MOVIES.filter(
        (m) =>
          (!lang || m.original_language === lang) &&
          (!genreIds.length || genreIds.every((g) => m.genres.some((name) => GENRE_IDS[name] === g))),
      ).map((m) => ({ ...summary(m), genre_ids: m.genres.map((n) => GENRE_IDS[n]).filter(Boolean) })),
    );
  }
  const match = path.match(/^movie\/(\d+)(\/watch\/providers)?$/);
  if (match) {
    const m = MOVIES.find((x) => x.id === Number(match[1]));
    if (!m) return { success: false, status_message: 'Not found' };
    if (match[2]) return providersFor(m);
    const detail = {
      ...summary(m),
      runtime: m.runtime,
      genres: m.genres.map((name, i) => ({ id: i + 1, name })),
      production_countries: m.origin.map((iso_3166_1) => ({ iso_3166_1, name: iso_3166_1 })),
    };
    const append = (params.get('append_to_response') || '').split(',');
    if (append.includes('videos')) detail.videos = { results: [] };
    if (append.includes('watch/providers')) detail['watch/providers'] = { results: providersFor(m).results };
    if (append.includes('credits')) detail.credits = creditsFor(m);
    return detail;
  }
  return page([]);
}
