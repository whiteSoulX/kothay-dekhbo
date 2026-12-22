import assert from 'node:assert/strict';
import test from 'node:test';
import { streamingUrl } from '../public/js/platforms.js';

test('hides the custom streaming button until its URL template is configured', () => {
  assert.equal(streamingUrl(123), null);
});

test('builds an HTTPS title link using the TMDB movie ID', () => {
  assert.equal(streamingUrl(123, 'https://watch.example/movie/{id}'), 'https://watch.example/movie/123');
});

test('rejects insecure or malformed streaming URL templates', () => {
  assert.throws(() => streamingUrl(123, 'http://watch.example/movie/{id}'), /HTTPS URL/);
  assert.throws(() => streamingUrl(123, 'https://watch.example/movie/'), /placeholder/);
});
