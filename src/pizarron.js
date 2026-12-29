import {agendaDays, agendaSource, agendaTime} from './agenda-calendario.js';
import {botColor, tintStyle} from './bot-colors.js';
import {avatarPhotoUrl} from './avatar-photo.js';
/** Ted's whiteboard: Agenda y pendientes de hoy (public + mando-unlocked only). */
export function buildPizarronModel({mando = null, waiting = [], bots = []} = {}) {
  const byId = new Map(bots.map(b => [b.id, b]));
  // s11 (boceto C): «Te esperan» vive aquí y se ve también con el Mando bloqueado (solo nombre y tiempo; el pendiente, solo desbloqueado).
  const esp = (waiting || []).map(b => ({
    id: b.id,
    nombre: b.name || byId.get(b.id)?.name || b.id,
    desde: typeof b.waitingSince === 'string' ? b.waitingSince : '',
    pendiente: mando && typeof b.pendiente === 'string' ? b.pendiente : '',
    autorizacion: mando && Array.isArray(b.authorization) ? b.authorization.filter(Boolean) : [],
  }));
  if (!mando) return {unlocked: false, aud: [], esp, pend: [], gen: null, audEstado: null};
  const a = mando.audiencias;
  const aud = a && (!a.estado || a.estado === 'ok') && Array.isArray(a.items) ? a.items : [];
  const pend = (mando.bots || []).flatMap(b => (b.pendientes || []).map(p => ({
    id: b.id,
    n: byId.get(b.id)?.name || b.nombre || b.id,
    t: typeof p === 'string' ? p : (p?.texto || p?.txt || ''),
  }))).filter(p => p.t);
  const g = mando.agenda;
  const agenda = g && (!g.estado || g.estado === 'ok') && Array.isArray(g.eventos)
    ? g.eventos.map(e => normalizeEvent(e, e.es_audiencia ? 'aud' : 'cal'))
    : [];
  const audF = aud.map(x => normalizeEvent(x, 'aud', a?.fecha));
  return {unlocked: true, aud: audF, agenda, agendaEstado: g?.estado || null, esp, pend, gen: mando.generado || null, audEstado: a?.estado || null, audFecha: a?.fecha || null};
}


function normalizeEvent(event, tipo, fallbackDate = null) {
  return {...event, tipo, fecha: event.fecha || fallbackDate,
    titulo: event.titulo || event.asunto || event.txt || '',
    hora: event.hora_inicio ?? event.hora, fin: event.hora_fin ?? event.fin,
    todoElDia: event.todo_el_dia === true || event.todoElDia === true};
}

export function mergeAgenda(items) {
  const seen = new Set();
  return items.filter(event => {
    const key = JSON.stringify([event.fecha, event.hora || '', event.titulo, event.calendario || '', event.fuente || '']);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function eventMeta(event) {
  return `${event.calendario ? `<span class="pz-badge">${escapeHtml(event.calendario)}</span>` : ''}${agendaSource(event) ? ` <span class="s">${agendaSource(event)}</span>` : ''}`;
}

function agendaList(items) {
  const days = agendaDays(items).filter((day, index) => index < 2 || day.items.length);
  return days.map(day => `<section class="pz-day"><h5>${escapeHtml(day.label)}</h5>${day.items.length ? `<ul>${day.items.map(event =>
    `<li class="pz-list-event pz-${event.tipo}"><b>${escapeHtml(event.titulo)}</b><div><span class="${event.todoElDia ? 'pz-badge' : ''}">${escapeHtml(agendaTime(event))}</span>${event.lugar ? ` · ${escapeHtml(event.lugar)}` : ''}</div><div>${event.tipo === 'aud' ? '<span class="pz-badge">Audiencia</span>' : ''}${eventMeta(event)}</div></li>`
  ).join('')}</ul>` : '<p class="s">Sin eventos.</p>'}</section>`).join('');
}

const TZ = 'America/Chihuahua';
function ymd(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit'}).formatToParts(date);
  const g = k => parts.find(p => p.type === k)?.value;
  return `${g('year')}-${g('month')}-${g('day')}`;
}
function minutesOf(hora) {
  const m = /^(\d{1,2})[:.h](\d{2})/.exec(String(hora || '').trim());
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2]);
  return h >= 0 && h < 24 && mi >= 0 && mi < 60 ? h * 60 + mi : null;
}
/** C36: lay agenda items into day columns (today / today+tomorrow) by hour. Never invents events. */
export function buildCalendar(items = [], {days = 1, now = new Date(), fallbackFecha = null} = {}) {
  const cols = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(now.getTime() + i * 86400000);
    cols.push({ymd: ymd(d), label: d.toLocaleDateString('es-MX', {timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short'}), events: []});
  }
  const sinHora = [];
  for (const it of items || []) {
    const f = String(it?.fecha || fallbackFecha || cols[0].ymd).slice(0, 10);
    const col = cols.find(c => c.ymd === f);
    if (!col) continue;
    const start = it?.todoElDia ? null : minutesOf(it?.hora);
    const endM = minutesOf(it?.fin);
    const ev = {...it, titulo: it?.titulo || it?.asunto || it?.txt || '', hora: it?.hora || '', fin: it?.fin || '', lugar: it?.lugar || '', tipo: it?.tipo || 'aud', start, dur: start != null && endM != null && endM > start ? Math.max(20, endM - start) : 60};
    const dup = start != null && col.events.some(x => x.start === start && x.titulo.trim().toLowerCase() === ev.titulo.trim().toLowerCase() && x.calendario === ev.calendario && x.fuente === ev.fuente);
    if (dup) continue;
    if (start == null) sinHora.push({...ev, col: col.label}); else col.events.push(ev);
  }
  let first = 8 * 60, last = 19 * 60;
  for (const c of cols) for (const e of c.events) { first = Math.min(first, Math.floor(e.start / 60) * 60); last = Math.max(last, Math.ceil((e.start + (e.dur || 60)) / 60) * 60); }
  const nowMin = (() => { const p = new Intl.DateTimeFormat('en-GB', {timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false}).format(now).split(':'); return Number(p[0]) * 60 + Number(p[1]); })();
  return {cols, first, last, nowMin, todayYmd: ymd(now), sinHora};
}

/** D14: side-by-side lanes for overlapping events within one day column (interval packing). */
export function assignLanes(events = []) {
  const list = events.filter(e => e && e.start != null).sort((a, b) => a.start - b.start || (b.dur || 60) - (a.dur || 60));
  let group = [], groupEnd = -1, laneEnds = [];
  const flush = () => { const n = laneEnds.length || 1; for (const e of group) e.lanes = n; group = []; laneEnds = []; };
  for (const e of list) {
    const end = e.start + (e.dur || 60);
    if (group.length && e.start >= groupEnd) flush(), groupEnd = -1;
    let lane = laneEnds.findIndex(x => x <= e.start);
    if (lane < 0) { lane = laneEnds.length; laneEnds.push(end); } else laneEnds[lane] = end;
    e.lane = lane; group.push(e); groupEnd = Math.max(groupEnd, end);
  }
  flush();
  return list;
}

/** «hace 3 h», «hace 40 min», «hace 2 días». */
export function haceText(iso, now = Date.now()) {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const min = Math.max(0, Math.round((now - t) / 60000));
  if (min < 60) return `hace ${min} min`;
  const h = Math.round(min / 60);
  if (h < 48) return `hace ${h} h`;
  return `hace ${Math.round(h / 24)} días`;
}

export function mountPizarron({
  getModel = () => buildPizarronModel(),
  onSelect = () => {},
  onPostpone = () => {},
} = {}) {
  const dialog = document.createElement('dialog');
  dialog.id = 'v17pizarron';
  dialog.className = 'pizarron-dialog';
  dialog.setAttribute('aria-label', 'Agenda y pendientes de hoy');
  document.body.append(dialog);
  let days = 1;
  let who = 'ted'; // C46c: 'ted' = toda la agenda; 'julian' = solo agenda de trabajo

  function esperanHtml(list) {
    let h = `<section class="pz-esp" aria-label="Te esperan"><h4>Te esperan · ${list.length}</h4>`;
    if (!list.length) return h + '<p class="s">Nadie te espera ahora.</p></section>';
    for (const b of list) {
      const linea = [b.pendiente, haceText(b.desde)].filter(Boolean).join(' · ');
      h += `<article class="pz-card bot-tinted"${tintStyle(botColor(b.id))}><img class="av" src="${escapeHtml(avatarPhotoUrl(b.id))}" alt="" width="28" height="28" loading="lazy"><div class="pz-card-m"><b>${escapeHtml(b.nombre)}</b>${linea ? `<p class="s">${escapeHtml(linea)}</p>` : ''}${b.autorizacion?.length ? `<p class="s">Autorización: ${escapeHtml(b.autorizacion.join(' · '))}</p>` : ''}<div class="pz-acts"><button type="button" data-ficha="${escapeHtml(b.id)}">Abrir ficha</button><button type="button" data-pos="${escapeHtml(b.id)}">Posponer 3 h</button></div></div></article>`;
    }
    return h + '</section>';
  }

  function render() {
    const d = getModel() || {unlocked: false};
    const jul = who === 'julian';
    dialog.classList.toggle('pz-julian', jul);
    dialog.setAttribute('aria-label', jul ? 'Pizarrón de Julián · Solo agenda de trabajo' : 'Agenda y pendientes de hoy');
    let h = jul
      ? `<div class="lt"><b>Pizarrón de Julián</b><button type="button" class="lcerrar" aria-label="Cerrar">✕</button></div><p class="pz-sub">Solo agenda de trabajo</p>`
      : `<div class="lt"><b>Pizarrón</b><button type="button" class="lcerrar" aria-label="Cerrar">✕</button></div>`;
    if (d.unlocked) {
      const when = d.gen ? new Date(d.gen).toLocaleString('es-MX', {timeZone: 'America/Chihuahua', hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short'}) : '—';
      h += `<p class="s">Se actualiza solo · datos al ${escapeHtml(when)}</p>`;
    }
    if (!jul) h += esperanHtml(d.esp || []);
    if (!d.unlocked) {
      h += '<p class="s">La agenda y los pendientes se ven solo con el Mando desbloqueado. Sin la clave no se muestra contenido privado.</p>';
    } else {
      if (jul) h += `<div class="pz-tog" role="group" aria-label="Días"><button type="button" data-days="1" aria-pressed="${days === 1}">Hoy</button><button type="button" data-days="2" aria-pressed="${days === 2}">2 días</button></div>`;
      h += '<h4>Agenda</h4>';
      if (d.audEstado && d.audEstado !== 'ok') h += '<p class="s">Audiencias sin datos disponibles.</p>';
      const items = mergeAgenda(jul ? d.aud : [...d.aud, ...(d.agenda || [])]);
      if (!jul) h += agendaList(items);
      else {
        const cal = buildCalendar(items, {days, fallbackFecha: d.audFecha});
        const pxMin = 0.8, H = (cal.last - cal.first) * pxMin;
        h += `<div class="pz-cal" style="--cols:${cal.cols.length}"><div class="pz-hd"><span></span>${cal.cols.map(c => `<b>${escapeHtml(c.label)}</b>`).join('')}</div>`;
        h += `<div class="pz-grid" style="height:${Math.round(H)}px"><div class="pz-hours">`;
        for (let m = cal.first; m <= cal.last; m += 60) h += `<span style="top:${Math.round((m - cal.first) * pxMin)}px">${String(m / 60).padStart(2, '0')}:00</span>`;
        h += '</div>';
        for (const c of cal.cols) {
          h += '<div class="pz-col">';
          for (let m = cal.first; m <= cal.last; m += 60) h += `<i class="pz-line" style="top:${Math.round((m - cal.first) * pxMin)}px"></i>`;
          if (c.ymd === cal.todayYmd && cal.nowMin >= cal.first && cal.nowMin <= cal.last) h += `<i class="pz-now" style="top:${Math.round((cal.nowMin - cal.first) * pxMin)}px"></i>`;
          assignLanes(c.events);
          for (const e of c.events) h += `<div class="pz-ev pz-${e.tipo === 'cal' ? 'cal' : 'aud'}${(e.lanes || 1) > 1 ? ' pz-lane' : ''}" style="--lane:${e.lane || 0};--lanes:${e.lanes || 1};top:${Math.round((e.start - cal.first) * pxMin) + 1}px;height:${Math.max(16, Math.round((e.dur || 60) * pxMin) - 3)}px"><b>${escapeHtml(e.titulo)}</b><small>${escapeHtml(e.hora)}${e.fin ? `–${escapeHtml(e.fin)}` : ''}${e.lugar ? ` · ${escapeHtml(e.lugar)}` : ''}</small><small>${eventMeta(e)}</small></div>`;
          h += '</div>';
        }
        h += '</div></div>';
        if (!cal.sinHora.length && !cal.cols.some(c => c.events.length)) h += `<p class="s">${jul ? 'Sin audiencias en estos días.' : 'Sin eventos en estos días.'}</p>`;
        h += '<p class="s">Fuente: audiencias (trabajo).</p>';
        if (cal.sinHora.length) h += '<ul>' + cal.sinHora.map(e => `<li>${escapeHtml(e.titulo)} <span class="s">${agendaTime(e)}</span> ${eventMeta(e)}</li>`).join('') + '</ul>';
        h += '<p class="s">Cada cita se muestra con su horario del calendario; si no trae hora de fin, se dibuja de 1 h.</p>';
      }
      if (!jul) {
      h += '<h4>Pendientes</h4>';
      h += d.pend.length
        ? '<ul>' + d.pend.slice(0, 30).map(p => `<li data-id="${escapeHtml(p.id)}"><b>${escapeHtml(p.n)}:</b> ${escapeHtml(p.t)}</li>`).join('') + '</ul>'
        : '<p class="s">Sin pendientes.</p>';
      }
    }
    dialog.innerHTML = h;
  }

  dialog.addEventListener('click', e => {
    if (e.target === dialog) { close(); return; }
    if (e.target.closest('.lcerrar')) { close(); return; }
    const fi = e.target.closest('[data-ficha]');
    if (fi) { close(); onSelect(fi.dataset.ficha); return; }
    const po = e.target.closest('[data-pos]');
    if (po) { onPostpone(po.dataset.pos); render(); return; }
    const tg = e.target.closest('[data-days]');
    if (tg) { days = Number(tg.dataset.days) === 2 ? 2 : 1; render(); return; }
    const row = e.target.closest('[data-id]');
    if (row?.dataset.id) { close(); onSelect(row.dataset.id); }
  });

  // Rob t300: non-modal so the 3D stays movable behind it; tapping outside / Esc / back closes it.
  // Rob t301: if the agenda data is for tomorrow, open showing 2 días (today + tomorrow) so it is not empty.
  function defaultDays() {
    try { const d = getModel(); if (!d?.unlocked || !d.audFecha) return 1; return d.audFecha > buildCalendar([], {days: 1}).todayYmd ? 2 : 1; } catch { return 1; }
  }
  function open(opts = {}) { who = opts.who === 'julian' ? 'julian' : 'ted'; if (!dialog.open) days = defaultDays(); render(); if (!dialog.open) { if (typeof dialog.show === 'function') dialog.show(); else dialog.open = true; } }
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && dialog.open) { e.preventDefault(); close(); } });
  function close() { if (dialog.open) dialog.close(); }
  function isOpen() { return !!dialog.open; }

  return {open, close, isOpen, who: () => who, refresh: () => { if (dialog.open) render(); }, element: dialog, destroy() { close(); dialog.remove(); }};
}
