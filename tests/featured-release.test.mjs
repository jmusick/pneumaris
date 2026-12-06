import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
// Node strips the TypeScript types; releases.ts has no runtime imports.
import { albums, releaseSlug } from '../src/data/releases.ts';

const read = (path) => readFileSync(new URL(`../dist/${path}`, import.meta.url), 'utf8');
const home = read('index.html');
const music = read('music/index.html');
const featured = albums[0];

const unescape = (value) => value.replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const meta = (html, key) => {
  const tag = html.match(new RegExp(`<meta\\b[^>]*(?:name|property)="${key}"[^>]*>`))?.[0];
  assert.ok(tag, `missing <meta ${key}>`);
  return unescape(tag.match(/content="([^"]*)"/)[1]);
};
const title = (html) => unescape(html.match(/<title>([^<]*)<\/title>/)[1]);

test('the homepage metadata names the featured release', () => {
  assert.ok(title(home).includes(featured.title));
  for (const key of ['og:title', 'twitter:title', 'description', 'og:description']) {
    assert.ok(meta(home, key).includes(featured.title), `${key} names ${featured.title}`);
  }
});

test('the homepage hero image describes the featured release', () => {
  const hero = home.match(/<a\b[^>]*class="release-art"[\s\S]*?<img\b[^>]*>/)?.[0];
  assert.ok(hero, 'the hero artwork is on the homepage');
  const alt = unescape(hero.match(/\salt="([^"]*)"/)[1]);
  assert.ok(alt.includes(featured.title), `hero alt "${alt}" names ${featured.title}`);
});

test('the homepage track link and cover lead to the featured track list', () => {
  const id = `${releaseSlug(featured.title)}-track-list`;
  const url = `/music/#${id}`;
  const explore = home.match(/<a\b[^>]*>Explore all \d+ tracks<\/a>/)?.[0];
  const artwork = home.match(/<a\b[^>]*class="release-art"[^>]*>/)?.[0];
  assert.match(explore ?? '', new RegExp(`href="${url}"`));
  assert.match(artwork ?? '', new RegExp(`href="${url}"`));
  assert.match(music, new RegExp(`<h3[^>]*id="${id}"[^>]*tabindex="-1"`));
  assert.match(music, new RegExp(`<ol[^>]*aria-labelledby="${id}"`));
});

test('the music page description names the newest release', () => {
  for (const key of ['description', 'og:description']) {
    assert.ok(meta(music, key).includes(featured.title), `${key} names ${featured.title}`);
  }
});

test('the share image alt text matches the share image on both pages', () => {
  for (const html of [home, music]) {
    const image = meta(html, 'og:image');
    const alt = meta(html, 'og:image:alt');
    if (featured.socialImage) {
      assert.ok(image.endsWith(featured.socialImage));
      assert.ok(alt.includes(featured.title));
    } else {
      assert.ok(image.endsWith('/images/og-image.jpg'));
      assert.equal(alt, 'Pneumaris social sharing image', 'the site image keeps Layout\'s default alt text');
    }
  }
});
