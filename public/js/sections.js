// Film industries and genres used for the home page rows and the browse page.
// `params` are passed to TMDB's discover/movie endpoint.

export const REGIONS = [
  { id: 'hollywood', label: { en: 'Hollywood', bn: 'হলিউড' }, params: { with_original_language: 'en', with_origin_country: 'US' } },
  { id: 'bollywood', label: { en: 'Bollywood', bn: 'বলিউড' }, params: { with_original_language: 'hi' } },
  { id: 'bangla', label: { en: 'Bangla', bn: 'বাংলা' }, params: { with_original_language: 'bn' }, minVotes: 0 },
  { id: 'tollywood', label: { en: 'Tollywood (Telugu)', bn: 'টলিউড (তেলুগু)' }, params: { with_original_language: 'te' } },
  { id: 'tamil', label: { en: 'Tamil', bn: 'তামিল' }, params: { with_original_language: 'ta' } },
  { id: 'malayalam', label: { en: 'Malayalam', bn: 'মালয়ালম' }, params: { with_original_language: 'ml' } },
  { id: 'korean', label: { en: 'Korean', bn: 'কোরিয়ান' }, params: { with_original_language: 'ko' } },
  { id: 'japanese', label: { en: 'Japanese', bn: 'জাপানি' }, params: { with_original_language: 'ja' } },
  { id: 'anime', label: { en: 'Anime', bn: 'অ্যানিমে' }, params: { with_original_language: 'ja', with_genres: '16' } },
  { id: 'chinese', label: { en: 'Chinese', bn: 'চাইনিজ' }, params: { with_original_language: 'zh' } },
  { id: 'world', label: { en: 'All countries', bn: 'সব দেশ' }, params: {} },
];

// TMDB's movie genre ids are fixed, so they're listed here instead of fetched.
export const GENRES = [
  { id: 28, en: 'Action', bn: 'অ্যাকশন' },
  { id: 35, en: 'Comedy', bn: 'কমেডি' },
  { id: 18, en: 'Drama', bn: 'ড্রামা' },
  { id: 10749, en: 'Romance', bn: 'রোমান্স' },
  { id: 53, en: 'Thriller', bn: 'থ্রিলার' },
  { id: 27, en: 'Horror', bn: 'হরর' },
  { id: 80, en: 'Crime', bn: 'ক্রাইম' },
  { id: 878, en: 'Science fiction', bn: 'সায়েন্স ফিকশন' },
  { id: 14, en: 'Fantasy', bn: 'ফ্যান্টাসি' },
  { id: 12, en: 'Adventure', bn: 'অ্যাডভেঞ্চার' },
  { id: 16, en: 'Animation', bn: 'অ্যানিমেশন' },
  { id: 10751, en: 'Family', bn: 'পারিবারিক' },
  { id: 9648, en: 'Mystery', bn: 'রহস্য' },
  { id: 36, en: 'History', bn: 'ইতিহাস' },
  { id: 10752, en: 'War', bn: 'যুদ্ধ' },
  { id: 99, en: 'Documentary', bn: 'ডকুমেন্টারি' },
];

export const HOME_REGIONS = ['hollywood', 'bollywood', 'bangla', 'tollywood', 'tamil', 'korean', 'anime', 'chinese', 'japanese'];

export function regionById(id) {
  return REGIONS.find((r) => r.id === id) || REGIONS.find((r) => r.id === 'world');
}

export function discoverParams(region, { genre, page = 1 } = {}) {
  const today = new Date().toISOString().slice(0, 10);
  const params = {
    sort_by: 'popularity.desc',
    language: 'en-US',
    page: String(page),
    'primary_release_date.lte': today,
    'vote_count.gte': String(region.minVotes ?? 15),
    ...region.params,
  };
  if (genre) params.with_genres = [region.params.with_genres, genre].filter(Boolean).join(',');
  return params;
}
