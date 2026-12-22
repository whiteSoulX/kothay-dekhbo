import assert from 'node:assert/strict';
import test from 'node:test';
import { rankOptions } from '../public/js/rank.js';

const movie = {
  original_language: 'en',
  production_countries: [{ iso_3166_1: 'US' }],
};

test('exposes only Bangladesh free and ad-supported offers as free-confirmed', () => {
  const ranked = rankOptions(movie, {
    BD: {
      free: [{ provider_id: 1, provider_name: 'YouTube' }],
      ads: [{ provider_id: 2, provider_name: 'Plex' }],
      flatrate: [{ provider_id: 3, provider_name: 'Netflix' }],
    },
    IN: {
      free: [{ provider_id: 4, provider_name: 'Other service' }],
    },
  });

  assert.deepEqual(
    ranked.freeConfirmed.map((offer) => [offer.providerName, offer.type]),
    [
      ['YouTube', 'free'],
      ['Plex', 'ads'],
    ],
  );
});

test('does not treat India-only offers or suggestions as confirmed free in Bangladesh', () => {
  const ranked = rankOptions(movie, {
    IN: {
      free: [{ provider_id: 1, provider_name: 'YouTube' }],
    },
  });

  assert.deepEqual(ranked.freeConfirmed, []);
});
