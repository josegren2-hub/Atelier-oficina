import assert from 'node:assert/strict';
import {beforeEach, test} from 'node:test';
import {avatarPhotoUrl, getAvatarVersions, initAvatarVersions, setAvatarVersions} from '../src/avatar-photo.js';

beforeEach(() => setAvatarVersions({}));

test('returns the original URL without a known version', () => {
  assert.equal(avatarPhotoUrl('tadeo'), './avatares/tadeo.webp');
  assert.equal(avatarPhotoUrl('bot 1'), './avatares/bot%201.webp');
  assert.equal(avatarPhotoUrl(null), '');
});

test('appends a known hash and encodes the ID', () => {
  setAvatarVersions({'bot 1': '3FA9c1d2e4'});
  assert.equal(avatarPhotoUrl('bot 1'), './avatares/bot%201.webp?v=3FA9c1d2e4');
  assert.deepEqual(getAvatarVersions(), {'bot 1': '3FA9c1d2e4'});
});

test('ignores invalid hashes and non-plain maps', () => {
  setAvatarVersions({ted: 'abcdef', tadeo: 'short', nia: 123456, sol: 'a'.repeat(41)});
  setAvatarVersions(Object.create({tadeo: 'abcdef'}));
  assert.deepEqual(getAvatarVersions(), {ted: 'abcdef'});
  assert.equal(avatarPhotoUrl('tadeo'), './avatares/tadeo.webp');
});

test('resolves on network, HTTP and JSON failures and preserves known versions', async () => {
  setAvatarVersions({ted: 'abcdef'});
  let scans = 0;
  const doc = {querySelectorAll: () => { scans++; return []; }};
  const failures = [
    async () => { throw new Error('Offline'); },
    async () => ({ok: false}),
    async () => ({ok: true, json: async () => JSON.parse('{')}),
    async () => ({ok: true, json: async () => ({avatars: []})}),
  ];
  for (const fetchImpl of failures) {
    await assert.doesNotReject(initAvatarVersions({fetchImpl, doc}));
    assert.deepEqual(getAvatarVersions(), {ted: 'abcdef'});
  }
  assert.equal(scans, 0);
});

test('fetches without caching and updates only images with a changed version', async () => {
  const images = [
    ['./avatares/tadeo.webp', './avatares/tadeo.webp?v=3fa9c1d2e4'],
    ['/prueba/avatares/bot%201.webp?v=aaaaaa', '/prueba/avatares/bot%201.webp?v=bbbbbb'],
    ['./avatares/tadeo.webp?v=3fa9c1d2e4'],
    ['./avatares/ted.webp'],
    ['./avatares/%invalid.webp'],
    ['./other/tadeo.webp'],
    [null],
  ];
  const writes = [];
  const doc = {
    querySelectorAll(selector) {
      assert.equal(selector, 'img');
      return images.map(([src]) => ({
        getAttribute: name => name === 'src' ? src : null,
        setAttribute: (name, value) => writes.push([src, name, value]),
      }));
    },
  };
  const requests = [];
  const fetchImpl = async (...args) => {
    requests.push(args);
    return {ok: true, json: async () => ({avatars: {tadeo: '3fa9c1d2e4', 'bot 1': 'bbbbbb'}})};
  };

  await initAvatarVersions({fetchImpl, doc});
  assert.deepEqual(requests, [['./avatares/version.json', {cache: 'no-store'}]]);
  assert.deepEqual(writes, images.filter(([, updated]) => updated).map(([src, updated]) => [src, 'src', updated]));
  assert.equal(avatarPhotoUrl('tadeo'), './avatares/tadeo.webp?v=3fa9c1d2e4');
});
