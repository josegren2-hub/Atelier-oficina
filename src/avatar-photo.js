let avatarVersions = Object.create(null);

function isPlainObject(value) {
  if (value === null || typeof value !== 'object') return false;
  const prototype = Object.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}

export function setAvatarVersions(map) {
  if (!isPlainObject(map)) return;
  const versions = Object.create(null);
  for (const [id, hash] of Object.entries(map)) {
    if (typeof hash === 'string' && /^[0-9a-f]{6,40}$/i.test(hash)) versions[id] = hash;
  }
  avatarVersions = versions;
}

export function getAvatarVersions() {
  return {...avatarVersions};
}

/** Public circular portraits (same filenames as Oficina-bots /avatares). */
export function avatarPhotoUrl(id) {
  if (typeof id !== 'string' || !id) return '';
  const url = `./avatares/${encodeURIComponent(id)}.webp`;
  const hash = avatarVersions[id];
  return hash ? `${url}?v=${encodeURIComponent(hash)}` : url;
}

export async function initAvatarVersions(options = {}) {
  try {
    const {fetchImpl = globalThis.fetch, doc = globalThis.document, base = './'} = options;
    const directory = base && !base.endsWith('/') ? `${base}/` : base;
    const response = await fetchImpl(`${directory}avatares/version.json`, {cache: 'no-store'});
    if (!response.ok) return;
    const manifest = await response.json();
    if (!isPlainObject(manifest) || !isPlainObject(manifest.avatars)) return;
    setAvatarVersions(manifest.avatars);

    for (const img of doc?.querySelectorAll('img') ?? []) {
      const src = img.getAttribute('src');
      const match = src?.match(/^([^?#]*\/)?avatares\/([^/?#]+)\.webp(?:\?v=[^&#]*)?$/);
      if (!match) continue;
      let id;
      try {
        id = decodeURIComponent(match[2]);
      } catch {
        continue;
      }
      if (!avatarVersions[id]) continue;
      const versionedSrc = (match[1] ?? '') + avatarPhotoUrl(id).slice(2);
      if (src !== versionedSrc) img.setAttribute('src', versionedSrc);
    }
  } catch {
    // Portraits keep working when the manifest is unavailable.
  }
}
