import {loadArchiveroMap, foldersFor} from './archivero-map.js';
import {avatarPhotoUrl} from './avatar-photo.js';
import {floorCaption} from './view-layout.js';
import {tintBot} from './bot-colors.js';

export function mountDriveFolders({getKey, getBots, onUnlock}) {
  const dialog = document.createElement('dialog');
  dialog.className = 'drive-dialog';
  dialog.setAttribute('aria-labelledby', 'drive-title');
  dialog.innerHTML = '<header class="detail-top"><h2 id="drive-title">Carpetas de Drive</h2><button type="button" class="sj-x" aria-label="Cerrar carpetas">✕</button></header><p class="drive-status" role="status"></p><div class="drive-content"></div>';
  document.body.append(dialog);
  const status = dialog.querySelector('.drive-status');
  const content = dialog.querySelector('.drive-content');
  let revision = 0;

  async function refresh() {
    if (!dialog.open) return;
    const request = ++revision;
    const key = getKey();
    content.replaceChildren();
    if (!key) {
      status.textContent = 'Desbloquea el mando para consultar las carpetas de cada oficina.';
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'sj-btn gold';
      button.textContent = 'Desbloquear mando';
      button.addEventListener('click', onUnlock);
      content.append(button);
      return;
    }

    status.textContent = 'Cargando carpetas…';
    try {
      const map = await loadArchiveroMap(key);
      if (!dialog.open || request !== revision || getKey() !== key) return;
      const bots = new Map(getBots().map(bot => [bot.id, bot]));
      let folderCount = 0;
      let officeCount = 0;
      for (const [id, row] of Object.entries(map?.bots || {})) {
        const links = document.createElement('ul');
        for (const folder of foldersFor(map, id)) {
          if (typeof folder?.url !== 'string' || !URL.canParse(folder.url)) continue;
          const url = new URL(folder.url);
          if (url.protocol !== 'https:') continue;
          const item = document.createElement('li');
          const link = document.createElement('a');
          link.href = url.href;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = folder.label || folder.path || 'Carpeta';
          item.append(link);
          links.append(item);
        }
        if (!links.childElementCount) continue;
        const bot = bots.get(id);
        const card = document.createElement('section');
        card.className = 'drive-office bot-tinted';
        tintBot(card, id, row?.color);
        const header = document.createElement('header');
        const avatar = document.createElement('img');
        avatar.src = avatarPhotoUrl(id);
        avatar.alt = '';
        avatar.width = avatar.height = 34;
        const identity = document.createElement('div');
        const name = document.createElement('h3');
        name.textContent = bot?.name || row?.nombre || id;
        const area = document.createElement('small');
        area.textContent = bot ? floorCaption(bot.floor) : row?.area || '';
        identity.append(name, area);
        header.append(avatar, identity);
        card.append(header, links);
        content.append(card);
        folderCount += links.childElementCount;
        officeCount++;
      }
      status.textContent = `${folderCount} ${folderCount === 1 ? 'carpeta' : 'carpetas'} · ${officeCount} ${officeCount === 1 ? 'oficina' : 'oficinas'}`;
    } catch {
      if (request === revision && dialog.open) status.textContent = 'No se pudieron cargar las carpetas. Cierra y vuelve a abrir esta hoja para reintentar.';
    }
  }

  function close() {
    revision++;
    content.replaceChildren();
    if (dialog.open) dialog.close();
  }
  dialog.querySelector('.sj-x').addEventListener('click', close);
  dialog.addEventListener('close', () => { if (!dialog.open) close(); });
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const {left, right, top, bottom} = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) close();
  });
  return {open() { dialog.showModal(); refresh(); }, close, refresh, isOpen: () => dialog.open};
}
