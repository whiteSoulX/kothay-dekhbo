// UI text in English and Bangla. Keep keys identical in both languages.

const STRINGS = {
  en: {
    pageTitle: 'Kothay Dekhbo: where to watch movies in Bangladesh',
    tagline: 'Where can I watch it?',
    intro: 'Watch Bangla films and natoks free from their official channels, or find the best legal place to watch anything else in Bangladesh.',
    searchLabel: 'Movie name',
    searchPlaceholder: 'Movie name, like Hawa',
    searchButton: 'Search',
    langToggle: 'বাংলা',
    langToggleLabel: 'দেখুন বাংলায়',
    freeMovies: 'Full movies, free to watch here',
    freeNatoks: 'Natoks and dramas, free to watch here',
    freeNote: 'Uploaded free by the people who own them, like Bongo, Anupam and G-Series.',
    freeResults: 'Watch free on this site',
    whereResults: 'Where to watch other films',
    videoNotFound: 'This video isn’t in our list of official free uploads. Search for the film instead.',
    playNamed: 'Play {title}',
    officialUpload: 'Official free upload by {channel}',
    views: '{n} views',
    openYouTube: 'Open on YouTube',
    moreFrom: 'More from {channel}',
    watchHereKicker: 'Watch free right here',
    watchHereName: 'Kothay Dekhbo',
    watchHereNote: 'Official free upload from {channel}.',
    playNow: 'Play now',
    otherWays: 'Other ways to watch',
    episodeOf: '{title}, episode {n}',
    footerVideos: 'Videos play from the official YouTube channels of the people who own them. Kothay Dekhbo doesn’t host any video.',
    dirShort: 'Dir. {names}',
    seeAll: 'See all',
    browseNav: 'Browse all films',
    browseHeadingGenre: '{region}: {genre}',
    allGenres: 'All genres',
    filterCountry: 'Filter by country or industry',
    filterGenre: 'Filter by genre',
    browseEmpty: 'No films match these filters. Try another genre.',
    loadMore: 'Show more films',
    freeHindi: 'Hindi and South Indian movies, free to watch here',
    allResults: 'Films',
    director: 'Director',
    directors: 'Directors',
    writers: 'Writers',
    starring: 'Starring',
    castHeading: 'Cast',
    trending: 'Trending this week',
    popularBangla: 'Popular Bangla films',
    resultsFor: 'Results for “{q}”',
    noResults: 'No movie matches “{q}”. Check the spelling or try the English title.',
    searching: 'Searching…',
    loading: 'Loading…',
    errorNetwork: 'Couldn’t reach the movie database. Check your connection and try again.',
    errorNotFound: 'This movie isn’t in the database. Search for it by name instead.',
    retry: 'Try again',
    back: 'Back to search',
    bestConfirmed: 'Best place to watch',
    bestGuess: 'Best place to look',
    confirmedNote: 'Listed for Bangladesh by JustWatch.',
    guessNote: 'Not confirmed for Bangladesh yet. Search there first.',
    findOn: 'Find it on {name}',
    availableHeading: 'Also available in Bangladesh',
    checkHeading: 'Worth checking',
    checkHeadingNoData: 'Other places to look',
    whereToLook: 'Where to look',
    morePlatforms: 'More platforms ({n})',
    about: 'About the film',
    skip: 'Skip to results',
    indiaHint: 'Not listed for Bangladesh yet. In India it streams on {list}, which often shares its catalogue with Bangladesh.',
    noOptions: 'We couldn’t find a legal platform for this film yet. It may not be streaming anywhere in Bangladesh.',
    trailer: 'Play trailer',
    share: 'Share',
    copied: 'Link copied',
    minutes: '{h}h {m}m',
    rating: '{r} on TMDB',
    demoBanner: 'Demo mode: these are made-up films so you can try the site without a TMDB key.',
    footerLegal:
      'Kothay Dekhbo only points to licensed platforms. It doesn’t host videos or link to unauthorised streams.',
    footerTmdb: 'Movie data from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.',
    footerJustWatch: 'Streaming availability from JustWatch.',
    cost: {
      free: 'Free',
      ads: 'Free with ads',
      freemium: 'Some titles free',
      flatrate: 'Subscription',
      subscription: 'Subscription',
      rent: 'Rent',
      buy: 'Buy',
    },
  },
  bn: {
    pageTitle: 'কোথায় দেখবো: বাংলাদেশে কোথায় সিনেমা দেখবেন',
    tagline: 'সিনেমাটা কোথায় দেখবো?',
    intro: 'অফিসিয়াল চ্যানেল থেকে বাংলা সিনেমা ও নাটক ফ্রি দেখুন, আর অন্য যেকোনো সিনেমা বাংলাদেশে বৈধভাবে কোথায় দেখবেন তা জেনে নিন।',
    searchLabel: 'সিনেমার নাম',
    searchPlaceholder: 'সিনেমার নাম, যেমন হাওয়া',
    searchButton: 'খুঁজুন',
    langToggle: 'English',
    langToggleLabel: 'View in English',
    freeMovies: 'পুরো সিনেমা, এখানেই ফ্রি দেখুন',
    freeNatoks: 'নাটক ও ড্রামা, এখানেই ফ্রি দেখুন',
    freeNote: 'মালিকেরা নিজেরাই ফ্রি আপলোড করেছেন, যেমন বঙ্গ, অনুপম ও জি-সিরিজ।',
    freeResults: 'এই সাইটেই ফ্রি দেখুন',
    whereResults: 'অন্য সিনেমা কোথায় দেখবেন',
    videoNotFound: 'এই ভিডিওটি আমাদের অফিসিয়াল ফ্রি আপলোডের তালিকায় নেই। সিনেমার নাম দিয়ে খুঁজুন।',
    playNamed: '{title} চালান',
    officialUpload: '{channel}-এর অফিসিয়াল ফ্রি আপলোড',
    views: '{n} বার দেখা হয়েছে',
    openYouTube: 'YouTube-এ খুলুন',
    moreFrom: '{channel}-এর আরও ভিডিও',
    watchHereKicker: 'এখানেই ফ্রি দেখুন',
    watchHereName: 'কোথায় দেখবো',
    watchHereNote: '{channel}-এর অফিসিয়াল ফ্রি আপলোড।',
    playNow: 'এখনই দেখুন',
    otherWays: 'আরও যেভাবে দেখতে পারেন',
    episodeOf: '{title}, পর্ব {n}',
    footerVideos: 'ভিডিওগুলো মালিকদের অফিসিয়াল YouTube চ্যানেল থেকে চলে। কোথায় দেখবো কোনো ভিডিও হোস্ট করে না।',
    dirShort: 'পরিচালক {names}',
    seeAll: 'সব দেখুন',
    browseNav: 'সব সিনেমা',
    browseHeadingGenre: '{region}: {genre}',
    allGenres: 'সব ধরন',
    filterCountry: 'দেশ বা ইন্ডাস্ট্রি অনুযায়ী',
    filterGenre: 'ধরন অনুযায়ী',
    browseEmpty: 'এই ফিল্টারে কোনো সিনেমা নেই। অন্য ধরন বেছে নিন।',
    loadMore: 'আরও সিনেমা দেখুন',
    freeHindi: 'হিন্দি ও সাউথ ইন্ডিয়ান সিনেমা, এখানেই ফ্রি দেখুন',
    allResults: 'সিনেমা',
    director: 'পরিচালক',
    directors: 'পরিচালক',
    writers: 'লেখক',
    starring: 'অভিনয়ে',
    castHeading: 'অভিনয়শিল্পী',
    trending: 'এই সপ্তাহে জনপ্রিয়',
    popularBangla: 'জনপ্রিয় বাংলা সিনেমা',
    resultsFor: '“{q}” এর ফলাফল',
    noResults: '“{q}” নামে কোনো সিনেমা পাওয়া যায়নি। বানান দেখুন বা ইংরেজি নামে খুঁজুন।',
    searching: 'খোঁজা হচ্ছে…',
    loading: 'লোড হচ্ছে…',
    errorNetwork: 'মুভি ডেটাবেসে পৌঁছানো যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।',
    errorNotFound: 'এই সিনেমাটি ডেটাবেসে নেই। নাম দিয়ে খুঁজে দেখুন।',
    retry: 'আবার চেষ্টা করুন',
    back: 'সার্চে ফিরে যান',
    bestConfirmed: 'দেখার সেরা জায়গা',
    bestGuess: 'খোঁজার সেরা জায়গা',
    confirmedNote: 'JustWatch অনুযায়ী বাংলাদেশে আছে।',
    guessNote: 'বাংলাদেশে এখনো নিশ্চিত নয়। আগে এখানে খুঁজে দেখুন।',
    findOn: '{name}-এ খুঁজুন',
    availableHeading: 'বাংলাদেশে আরও যেখানে আছে',
    checkHeading: 'খুঁজে দেখতে পারেন',
    checkHeadingNoData: 'আরও যেখানে খুঁজবেন',
    whereToLook: 'যেখানে খুঁজবেন',
    morePlatforms: 'আরও প্ল্যাটফর্ম ({n})',
    about: 'সিনেমা সম্পর্কে',
    skip: 'ফলাফলে যান',
    indiaHint: 'বাংলাদেশের তালিকায় এখনো নেই। ভারতে এটি {list}-এ আছে, যার ক্যাটালগ প্রায়ই বাংলাদেশেও একই থাকে।',
    noOptions: 'এই সিনেমার জন্য এখনো কোনো বৈধ প্ল্যাটফর্ম পাওয়া যায়নি। হয়তো বাংলাদেশে কোথাও স্ট্রিম হচ্ছে না।',
    trailer: 'ট্রেলার দেখুন',
    share: 'শেয়ার করুন',
    copied: 'লিংক কপি হয়েছে',
    minutes: '{h} ঘণ্টা {m} মিনিট',
    rating: 'TMDB-তে {r}',
    demoBanner: 'ডেমো মোড: এগুলো বানানো সিনেমা, TMDB কী ছাড়াই সাইটটি চালিয়ে দেখার জন্য।',
    footerLegal: 'কোথায় দেখবো শুধু লাইসেন্সপ্রাপ্ত প্ল্যাটফর্ম দেখায়। এখানে কোনো ভিডিও নেই, অবৈধ স্ট্রিমের লিংকও নেই।',
    footerTmdb: 'সিনেমার তথ্য TMDB থেকে। এই প্রোডাক্ট TMDB API ব্যবহার করে, তবে TMDB এটি অনুমোদন বা প্রত্যয়ন করেনি।',
    footerJustWatch: 'স্ট্রিমিং তথ্য JustWatch থেকে।',
    cost: {
      free: 'ফ্রি',
      ads: 'বিজ্ঞাপনসহ ফ্রি',
      freemium: 'কিছু কনটেন্ট ফ্রি',
      flatrate: 'সাবস্ক্রিপশন',
      subscription: 'সাবস্ক্রিপশন',
      rent: 'ভাড়া',
      buy: 'কিনুন',
    },
  },
};

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';

let current = 'en';
try {
  const saved = localStorage.getItem('kd-lang');
  if (saved === 'bn' || saved === 'en') current = saved;
  else if ((navigator.language || '').startsWith('bn')) current = 'bn';
} catch {
  /* storage blocked: keep default */
}

export const getLang = () => current;

export function setLang(lang) {
  current = lang;
  try {
    localStorage.setItem('kd-lang', lang);
  } catch {
    /* ignore */
  }
}

export function num(value) {
  const s = String(value);
  return current === 'bn' ? s.replace(/[0-9]/g, (d) => BN_DIGITS[d]) : s;
}

export function t(key, vars = {}) {
  const table = STRINGS[current];
  let s = key.split('.').reduce((o, k) => (o ? o[k] : undefined), table) ?? key;
  for (const [k, v] of Object.entries(vars)) s = s.replace(`{${k}}`, v);
  return s;
}

export function languageName(code) {
  try {
    return new Intl.DisplayNames([current], { type: 'language' }).of(code) || code;
  } catch {
    return code;
  }
}
