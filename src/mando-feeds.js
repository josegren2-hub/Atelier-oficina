import {botColor, tintStyle} from './bot-colors.js';
import {loadMandoFeed} from './mando-session.js';
import {chatHref} from './quick-replies.js';

export const mandoFeedTitles = Object.freeze({
  rutinas: 'Inventario de rutinas',
  productividad: 'Productividad de agentes',
  busqueda: 'Búsqueda en memorias y chats',
});

const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);
const normalize = value => String(value ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
const number = new Intl.NumberFormat('es-MX');
const metric = (value, unit = '') => Number.isFinite(value) ? number.format(value) + unit : '—';
const delta = value => (value > 0 ? '+' : '') + metric(value, ' %');

function chatLink(url) {
  if (typeof url !== 'string' || !/^grokbot:\/\/app\/v1\/agent\?id=[\w%-]+$/.test(url)) return '';
  return `<a class="mando-chat" href="${escapeHtml(url)}">Abrir chat</a>`;
}

function botCard(id, color, name, body) {
  return `<article class="mando-card bot-tinted"${tintStyle(color) || tintStyle(botColor(id))}>
    <h3>${escapeHtml(name || id)}</h3>${body}
  </article>`;
}

const pendingStates = {
  esperando_vivo: 'En espera de respuesta', esperando_ok: 'En espera de tu OK',
  pendiente_confirmacion: 'Pendiente de confirmación', abierto: 'Abierto',
};

export function pendingChatsHtml(mando) {
  if (!mando) return '<p>Mando bloqueado. Desbloquéalo para consultar los pendientes.</p><button type="button" class="ns-btn p" data-act="mando">Desbloquear mando</button>';
  if (!Array.isArray(mando.pendientes_hoy)) return '<p>El Mando aún no incluye estos pendientes.</p>';
  if (!mando.pendientes_hoy.length) return '<p>No hay pendientes con chat.</p>';
  return `<div class="mando-results">${mando.pendientes_hoy.map(item => {
    const age = item.antiguedad_dias;
    const state = pendingStates[item.estado] || 'Estado sin informar';
    return botCard(item.bot_id, item.color, item.bot_nombre,
      `<p>${escapeHtml(item.titulo)}</p><small>${state}${Number.isFinite(age) ? ` · ${metric(age)} ${age === 1 ? 'día' : 'días'}` : ''}</small>${chatLink(item.chat_url)}`);
  }).join('')}</div>`;
}

function metrics(entries) {
  return `<dl class="mando-metrics">${entries.map(([label, value]) =>
    `<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl>`;
}

function options(entries) {
  return entries.map(([value, label]) => `<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`).join('');
}

export function routineBots(bots, state) {
  return bots.filter(bot => state === 'activas' ? bot.activas_count > 0
    : state === 'pausadas' ? bot.pausadas_count > 0 : true);
}

function routineResults(data, {estado}) {
  const cards = routineBots(data.bots, estado).map(bot => {
    let body = '';
    if (estado !== 'pausadas' && bot.activas?.length) {
      body += `<ul>${bot.activas.map(routine =>
        `<li>${escapeHtml(routine.nombre)}${routine.cantidad > 1 ? ` × ${metric(routine.cantidad)}` : ''}</li>`).join('')}</ul>`;
    }
    if (estado !== 'activas' && bot.pausadas_count > 0) {
      body += `<p>${metric(bot.pausadas_count)} ${bot.pausadas_count === 1 ? 'pausada' : 'pausadas'}${bot.pausadas_nota ? ` · ${escapeHtml(bot.pausadas_nota)}` : ''}</p>`;
    }
    return botCard(bot.bot_id, bot.color, bot.bot_nombre, body + chatLink(bot.chat_url));
  });
  return cards.join('') || '<p>Sin rutinas para este filtro.</p>';
}

function productivityResults(data) {
  const bots = [...data.bots].sort((a, b) => (b.mensajes_7d ?? -1) - (a.mensajes_7d ?? -1));
  return bots.map((bot, index) => botCard(bot.bot_id, bot.color, `${index + 1}. ${bot.bot_nombre || bot.bot_id}`,
    metrics([
      ['Mensajes en 7 días', metric(bot.mensajes_7d)], ['Mensajes hoy', metric(bot.mensajes_hoy)],
      ['Variación en 7 días', delta(bot.delta_7d_pct)], ['Respuesta promedio', metric(bot.respuesta_prom_min, ' min')],
      ['Cuota semanal usada', metric(bot.uso_semanal_pct, ' %')],
    ]) + chatLink(bot.chat_url))).join('') || '<p>Sin métricas por agente.</p>';
}

export function searchMandoItems(data, {q = '', tipo = '', bot = ''} = {}) {
  const terms = normalize(q).split(/\s+/).filter(Boolean);
  return data.items.filter(item => {
    if ((tipo && item.t !== tipo) || (bot && item.b !== bot)) return false;
    const text = normalize([item.x, item.r, data.bots[item.b]?.n].join(' '));
    return terms.every(term => text.includes(term));
  });
}

const searchTypes = {chat: 'Chat', memoria: 'Memoria', regla: 'Regla'};

function searchResults(data, filters) {
  const rows = searchMandoItems(data, filters);
  return `<p class="mando-count" role="status">${rows.length} de ${data.items.length} resultados</p>` + rows.map(item => {
    const bot = data.bots[item.b];
    return `<article class="mando-card">
      <span class="mando-badge bot-tinted"${tintStyle(bot?.c) || tintStyle(botColor(item.b))}>${escapeHtml(bot?.n || item.b)}</span>
      <small>${escapeHtml(searchTypes[item.t] || item.t)}${item.f ? ` · ${escapeHtml(item.f)}` : ''}</small>
      <p>${escapeHtml(item.x)}</p>${chatLink(chatHref(bot?.u))}
    </article>`;
  }).join('');
}

const views = {
  rutinas: {
    valid: data => Array.isArray(data?.bots),
    controls: ({resumen: r = {}}) => metrics([
      ['Total', metric(r.total)], ['Activas', metric(r.activas)], ['Pausadas', metric(r.pausadas)],
      ['Bots con activas', metric(r.bots_con_activas)],
    ]) + `<label>Estado <select name="estado">${options([['', 'Todas'], ['activas', 'Activas'], ['pausadas', 'Pausadas']])}</select></label>`,
    results: routineResults,
  },
  productividad: {
    valid: data => Array.isArray(data?.bots),
    controls: ({resumen: r = {}}) => metrics([
      ['Mensajes hoy', metric(r.mensajes_hoy)], ['Mensajes en 7 días', metric(r.mensajes_7d)],
      ['Variación en 7 días', delta(r.delta_7d_pct)], ['Bots activos hoy', metric(r.bots_activos_hoy)],
      ['Bots activos en 7 días', metric(r.bots_activos_7d)],
    ]),
    results: productivityResults,
  },
  busqueda: {
    valid: data => Array.isArray(data?.items) && data.bots && typeof data.bots === 'object',
    controls: data => `<label>Buscar <input type="search" name="q" autocomplete="off"></label>
      <label>Tipo <select name="tipo">${options([['', 'Todos'], ...Object.entries(searchTypes)])}</select></label>
      <label>Agente <select name="bot">${options([['', 'Todos'], ...Object.entries(data.bots).map(([id, bot]) => [id, bot.n || id]).sort((a, b) => a[1].localeCompare(b[1], 'es'))])}</select></label>`,
    results: searchResults,
  },
};

export function createMandoFeedCache(name, load = loadMandoFeed) {
  let key;
  let pending;
  return {
    use(nextKey) {
      if (nextKey !== key) { key = nextKey; pending = undefined; }
      if (!key) return null;
      if (!pending) {
        const request = load(name, key).catch(error => {
          if (pending === request) pending = undefined;
          throw error;
        });
        pending = request;
      }
      return pending;
    },
    clear() { key = undefined; pending = undefined; },
  };
}

export function mountMandoFeed(name, {getKey, onUnlock}) {
  const view = views[name];
  const cache = createMandoFeedCache(name);
  const dialog = document.createElement('dialog');
  dialog.className = 'drive-dialog mando-feed-dialog';
  dialog.setAttribute('aria-labelledby', `mando-feed-${name}`);
  dialog.innerHTML = `<header class="detail-top"><h2 id="mando-feed-${name}">${mandoFeedTitles[name]}</h2>
    <button type="button" class="sj-x" aria-label="Cerrar">✕</button></header>
    <p class="drive-status" role="status"></p><div class="drive-content">
    <form class="mando-filters"></form><div class="mando-results"></div></div>`;
  document.body.append(dialog);
  const status = dialog.querySelector('.drive-status');
  const controls = dialog.querySelector('form');
  const results = dialog.querySelector('.mando-results');
  let currentKey;
  let data;
  let revision = 0;

  function renderResults() {
    if (data) results.innerHTML = view.results(data, Object.fromEntries(new FormData(controls)));
  }

  function reset() {
    revision++;
    currentKey = undefined;
    data = undefined;
    controls.replaceChildren();
    results.replaceChildren();
    status.textContent = '';
  }

  async function refresh() {
    const key = getKey();
    if (!key) cache.clear();
    if (!dialog.open || currentKey === key) return;
    reset();
    currentKey = key;
    const request = revision;
    if (!key) {
      status.textContent = 'Mando bloqueado. Desbloquéalo para consultar estos datos.';
      results.innerHTML = '<button type="button" class="sj-btn gold" data-unlock>Desbloquear mando</button>';
      return;
    }
    status.textContent = 'Cargando datos del Mando…';
    try {
      const payload = await cache.use(key);
      if (request !== revision || !dialog.open || getKey() !== key) return;
      if (!view.valid(payload)) { cache.clear(); throw new Error('Formato de datos inesperado'); }
      data = payload;
      status.textContent = '';
      controls.innerHTML = view.controls(data);
      renderResults();
    } catch {
      if (request !== revision || !dialog.open) return;
      currentKey = undefined;
      status.textContent = 'No se pudieron cargar los datos del Mando.';
      results.innerHTML = '<button type="button" class="sj-btn" data-retry>Reintentar</button>';
    }
  }

  function close() {
    reset();
    if (dialog.open) dialog.close();
  }

  controls.addEventListener('submit', event => event.preventDefault());
  controls.addEventListener('input', renderResults);
  dialog.querySelector('.sj-x').addEventListener('click', close);
  dialog.addEventListener('click', event => {
    if (event.target.closest('[data-unlock]')) onUnlock();
    if (event.target.closest('[data-retry]')) refresh();
  });
  dialog.addEventListener('close', () => { if (!dialog.open) reset(); });
  return {open() { dialog.showModal(); refresh(); }, close, refresh, isOpen: () => dialog.open};
}
