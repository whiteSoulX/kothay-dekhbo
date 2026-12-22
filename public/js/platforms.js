// Licensed platforms people in Bangladesh can use.
// Edit this list as platforms change. Nothing else in the code needs to change.
//
// cost:     what most viewers pay to watch here
//           'free' | 'freemium' | 'subscription' | 'rent'
// audience: which films this platform is strongest for, best match first
//           'bn-bd'  Bangladeshi Bangla films
//           'bn-in'  Indian Bangla (Kolkata) films
//           'in'     Hindi and South Indian films
//           'global' Hollywood and other international films
// match:    lower-case names JustWatch/TMDB may use for this platform
// trackedByJustWatch: true for platforms JustWatch covers in Bangladesh, so a
//           missing listing means the film isn't there.
// search:   where the "Search" button goes. {q} is replaced by the title.
//           Platforms without a public search page use a Google search
//           limited to their own site.

const site = (domain) => `https://www.google.com/search?q=site%3A${domain}+{q}`;

export const STREAMING_SITE = {
  name: 'your streaming site',
  urlTemplate: '',
};

export function streamingUrl(movieId, urlTemplate = STREAMING_SITE.urlTemplate) {
  const template = urlTemplate.trim();
  if (!template) return null;

  const id = String(movieId);
  if (!/^\d{1,9}$/.test(id)) throw new TypeError('Movie ID must be numeric.');
  if ((template.match(/\{id\}/g) || []).length !== 1) {
    throw new Error('STREAMING_SITE.urlTemplate must contain exactly one {id} placeholder.');
  }

  const url = new URL(template.replace('{id}', encodeURIComponent(id)));
  if (url.protocol !== 'https:' || !url.hostname || url.username || url.password) {
    throw new Error('STREAMING_SITE.urlTemplate must be an HTTPS URL without embedded credentials.');
  }
  return url.href;
}

export const PLATFORMS = [
  {
    id: 'toffee',
    name: 'Toffee',
    cost: 'free',
    audience: ['bn-bd', 'in'],
    match: ['toffee', 'toffee live'],
    home: 'https://toffeelive.com',
    search: site('toffeelive.com'),
    note: { en: 'Movies and dramas are free. Sports may need a pack.', bn: 'সিনেমা ও নাটক ফ্রি। খেলা দেখতে প্যাক লাগতে পারে।' },
  },
  {
    id: 'youtube',
    name: 'YouTube',
    cost: 'free',
    audience: ['bn-bd', 'bn-in', 'in'],
    match: ['youtube', 'youtube free'],
    home: 'https://www.youtube.com',
    search: 'https://www.youtube.com/results?search_query={q}+full+movie',
    note: { en: 'Free when the producer uploads it. Check it is the official channel.', bn: 'প্রযোজক আপলোড করলে ফ্রি। অফিসিয়াল চ্যানেল কিনা দেখে নিন।' },
  },
  {
    id: 'bongo',
    name: 'Bongo',
    cost: 'freemium',
    audience: ['bn-bd', 'in'],
    match: ['bongo', 'bongobd', 'bongo bd'],
    home: 'https://bongobd.com',
    search: site('bongobd.com'),
    note: { en: 'Some Bangla films are free. Premium titles need a subscription.', bn: 'কিছু বাংলা সিনেমা ফ্রি। প্রিমিয়াম কনটেন্টে সাবস্ক্রিপশন লাগে।' },
  },
  {
    id: 'chorki',
    name: 'Chorki',
    cost: 'freemium',
    audience: ['bn-bd', 'bn-in'],
    match: ['chorki'],
    home: 'https://www.chorki.com',
    search: site('chorki.com'),
    note: { en: 'Bangladeshi originals. Some titles are free.', bn: 'বাংলাদেশি অরিজিনাল কনটেন্ট। কিছু কনটেন্ট ফ্রি।' },
  },
  {
    id: 'bioscope',
    name: 'Bioscope+',
    cost: 'subscription',
    audience: ['bn-bd', 'bn-in', 'in', 'global'],
    match: ['bioscope', 'bioscope+', 'bioscope live', 'bioscope plus'],
    home: 'https://www.bioscopelive.com',
    search: site('bioscopelive.com'),
    note: { en: 'Grameenphone’s app. Brings several OTT catalogues together.', bn: 'গ্রামীণফোনের অ্যাপ। কয়েকটি ওটিটির কনটেন্ট এক জায়গায়।' },
  },
  {
    id: 'iscreen',
    name: 'iScreen',
    cost: 'subscription',
    audience: ['bn-bd'],
    match: ['iscreen'],
    home: 'https://www.google.com/search?q=iScreen+Channel+i+OTT',
    search: 'https://www.google.com/search?q=iScreen+{q}',
    note: { en: 'Channel i’s platform for Bangla films and series.', bn: 'চ্যানেল আই-এর প্ল্যাটফর্ম, বাংলা সিনেমা ও সিরিজ।' },
  },
  {
    id: 'binge',
    name: 'Binge',
    cost: 'subscription',
    audience: ['bn-bd', 'in', 'global'],
    match: ['binge', 'binge bd'],
    home: 'https://binge.buzz',
    search: site('binge.buzz'),
    note: { en: 'Movies, series and live TV.', bn: 'সিনেমা, সিরিজ ও লাইভ টিভি।' },
  },
  {
    id: 'hoichoi',
    name: 'Hoichoi',
    cost: 'subscription',
    audience: ['bn-in', 'bn-bd'],
    match: ['hoichoi'],
    home: 'https://www.hoichoi.tv',
    search: site('hoichoi.tv'),
    note: { en: 'Kolkata Bangla films and series, plus some from Bangladesh.', bn: 'কলকাতার বাংলা সিনেমা ও সিরিজ, কিছু বাংলাদেশিও।' },
  },
  {
    id: 'netflix',
    trackedByJustWatch: true,
    name: 'Netflix',
    cost: 'subscription',
    audience: ['global', 'in', 'bn-bd'],
    match: ['netflix', 'netflix basic with ads', 'netflix standard with ads'],
    home: 'https://www.netflix.com',
    search: 'https://www.netflix.com/search?q={q}',
    note: { en: 'Catalogue in Bangladesh differs from other countries.', bn: 'বাংলাদেশের ক্যাটালগ অন্য দেশের থেকে আলাদা।' },
  },
  {
    id: 'prime',
    trackedByJustWatch: true,
    name: 'Prime Video',
    cost: 'subscription',
    audience: ['in', 'global'],
    match: ['amazon prime video', 'prime video', 'amazon prime video with ads'],
    home: 'https://www.primevideo.com',
    search: 'https://www.primevideo.com/search/ref=atv_nb_sug?phrase={q}',
    note: { en: 'Strong on Hindi and South Indian films.', bn: 'হিন্দি ও দক্ষিণ ভারতীয় সিনেমা বেশি।' },
  },
  {
    id: 'hbomax',
    trackedByJustWatch: true,
    name: 'HBO Max',
    cost: 'subscription',
    audience: ['global'],
    match: ['hbo max', 'max'],
    home: 'https://www.hbomax.com',
    search: site('hbomax.com'),
    note: { en: 'Warner Bros. and HBO films.', bn: 'ওয়ার্নার ব্রাদার্স ও এইচবিও-র সিনেমা।' },
  },
  {
    id: 'appletv',
    trackedByJustWatch: true,
    name: 'Apple TV',
    cost: 'rent',
    audience: ['global'],
    match: ['apple tv', 'apple itunes', 'apple tv store', 'itunes'],
    home: 'https://tv.apple.com',
    search: 'https://tv.apple.com/search?term={q}',
    note: { en: 'Rent or buy single films.', bn: 'আলাদা করে ভাড়া বা কিনে দেখুন।' },
  },
  {
    id: 'googleplay',
    trackedByJustWatch: true,
    name: 'Google TV',
    cost: 'rent',
    audience: ['global', 'in'],
    match: ['google play movies', 'google play movies & tv', 'google tv'],
    home: 'https://play.google.com/store/movies',
    search: 'https://play.google.com/store/search?q={q}&c=movies',
    note: { en: 'Rent or buy single films.', bn: 'আলাদা করে ভাড়া বা কিনে দেখুন।' },
  },
];

export function platformFor(providerName) {
  const n = String(providerName || '').toLowerCase().trim();
  return PLATFORMS.find((p) => p.match.includes(n)) || null;
}

export function searchUrl(platform, title) {
  return platform.search.replace('{q}', encodeURIComponent(title).replace(/%20/g, '+'));
}
