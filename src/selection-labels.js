/** HTML selection labels above avatars: circular photo + name + status (C21/C27, Rob t295).
 *  Lightweight: each pin's HTML is built once and rebuilt only when its content changes;
 *  positions move via transform each frame (C41); frozen while a panel is open.
 *  s9d (Rob t370u): no "+N" clustering — each bot keeps its own circle, even if they overlap.
 *  Overlay lives on #canvas-container (same layer as the WebGL canvas), like Oficina-bots.
 *  s9e (Rob t375u): pin *visuals* are painted on a 2D canvas in the same frame as the 3D,
 *  because CSS transforms can stay frozen on Android while a finger is down.
 *  s13 (Rob t410u): chrome (view menu, dock, header, floors, sheets) stacks above the pin
 *  canvas; pins that sit under those zones are not painted and do not steal taps. */
import {statusLabels} from './data.js';
import {avatarPhotoUrl} from './avatar-photo.js';

const statusClass = status => status === 'working' ? 'trabajando' : status === 'review' ? 'te' : status === 'idle' ? 'pausa' : status === 'error' ? 'error' : 'unknown';


/** Axis-aligned overlap. Rects are {x,y,w,h}. */
export function rectsOverlap(a, b) {
  if (!a || !b) return false;
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export const PIN = {
  size: 26,
  height: 32,
  font: '600 13px Inter, system-ui, sans-serif',
  photoBorder: 1.2,
  leftPad: 3,
  gap: 8,
  rightPad: 13,
  dotR: 4,
  headGap: 3,
  touchMin: 44,
};

export function firstPinName(name) {
  return String(name).trim().split(/\s+/)[0];
}

export function capsuleWidth(ctx, name) {
  return Math.ceil(PIN.leftPad + PIN.size + PIN.gap + ctx.measureText(name).width + PIN.rightPad);
}

export function capsuleBox(item, width) {
  return {x: item.x - width / 2, y: item.y - PIN.height - PIN.headGap, w: width, h: PIN.height};
}

export function pinBox(item, width = PIN.touchMin) {
  const w = Math.max(width, PIN.touchMin);
  const h = Math.max(PIN.height, PIN.touchMin);
  const cy = item.y - PIN.headGap - PIN.height / 2;
  return {x: item.x - w / 2, y: cy - h / 2, w, h};
}

export const CHROME_SELECTORS = [
  '#vista-toolbar', '#floors',
  '#dock',
  '.ns-tabbar',
  '#app > header',
  'header.chrome-top',
  '#floors',
  'dialog[open]',
  '#mas-panel.open',
  '#paneles-sheet.open',
  '.proy-sheet.open',
  'aside.team',
  '#ficha-flotante.open',
];

/** Chrome rectangles in the same coordinate space as projectBots (container client space). */
export function chromeRectsIn(container, doc = typeof document !== 'undefined' ? document : null) {
  if (!container || !doc || typeof container.getBoundingClientRect !== 'function') return [];
  const crect = container.getBoundingClientRect();
  const out = [];
  for (const sel of CHROME_SELECTORS) {
    let els;
    try { els = doc.querySelectorAll(sel); } catch { continue; }
    for (const el of els) {
      if (el.id === 'capa-sel' || el.classList?.contains('capa-sel') || el.classList?.contains('capa-sel-draw') || el.closest?.('#capa-sel')) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) continue;
      let hidden = false;
      try {
        const st = (doc.defaultView || globalThis).getComputedStyle?.(el);
        if (st && (st.display === 'none' || st.visibility === 'hidden' || st.pointerEvents === 'none' && (st.opacity === '0' || Number(st.opacity) === 0))) hidden = true;
        // Equipo sheet stays in DOM when closed (visibility:hidden / opacity 0).
        if (st && (st.visibility === 'hidden' || Number.parseFloat(st.opacity || '1') === 0)) hidden = true;
      } catch {}
      if (hidden) continue;
      out.push({x: r.left - crect.left, y: r.top - crect.top, w: r.width, h: r.height});
    }
  }
  return out;
}

export function pinBlockedByChrome(box, chromeRects) {
  return (chromeRects || []).some((r) => rectsOverlap(box, r));
}


function panelOpen() {
  if (typeof document === 'undefined') return false;
  const b = document.body;
  if (b && (b.classList.contains('equipo-abierto') || b.classList.contains('sheet-open'))) return true;
  try { return !!document.querySelector('dialog[open]:not(.pizarron-dialog),#mas-panel.open,#paneles-sheet.open,.proy-sheet.open,#ficha-flotante.open'); } catch { return false; }
}

/** true si hay que (re)pintar posiciones; false si el panel sigue abierto y las posiciones ya se congelaron (t369u). El ocultado bajo chrome puede repetirse aparte (t425u). */
export function shouldPaintPins(panelIsOpen, alreadyPaintedWhileOpen) {
  return !(panelIsOpen && alreadyPaintedWhileOpen);
}

export function mountSelectionLabels({
  getSnapshot = () => ({}),
  getSelected = () => null,
  projectBots = () => [],
  onSelect = () => {},
  container = document.body,
} = {}) {
  const capa = document.createElement('div');
  capa.id = 'capa-sel';
  capa.className = 'capa-sel capa-sel-canvas-on';
  capa.setAttribute('aria-hidden', 'false');
  container.append(capa);
  const draw = document.createElement('canvas');
  draw.className = 'capa-sel-draw';
  draw.setAttribute('aria-hidden', 'true');
  container.append(draw);
  const pins = new Map();
  const statusColors = {trabajando:'#22c55e', te:'#ffcb65', pausa:'#94a3b8', error:'#f17c81', unknown:'#64748b'};
  const ctx = draw.getContext('2d');

  function paintCanvas(items) {
    const w = capa.clientWidth, h = capa.clientHeight;
    if (w <= 0 || h <= 0) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const tw = Math.max(1, Math.round(w * dpr)), th = Math.max(1, Math.round(h * dpr));
    if (draw.width !== tw || draw.height !== th) { draw.width = tw; draw.height = th; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.font = PIN.font;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const {item, rec, width} of items) {
      const img = rec.img;
      const size = PIN.size;
      const {x, y} = capsuleBox(item, width);
      const cx = x + PIN.leftPad + size / 2;
      const cy = y + PIN.height / 2;
      ctx.beginPath();
      ctx.roundRect(x, y, width, PIN.height, PIN.height / 2);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.38)';
      ctx.shadowBlur = 10 * dpr;
      ctx.shadowOffsetY = 3 * dpr;
      ctx.fillStyle = 'rgba(24, 18, 28, 0.72)';
      ctx.fill();
      ctx.restore();
      ctx.lineWidth = 1;
      ctx.strokeStyle = rec.selected ? 'rgba(255,255,255,0.70)' : 'rgba(255,255,255,0.24)';
      ctx.stroke();
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, size / 2, 0, Math.PI * 2);
      ctx.clip();
      if (img && img.complete && img.naturalWidth) {
        ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size);
      } else {
        ctx.fillStyle = '#e8edf5';
        ctx.fill();
        if (img && !img.dataset.repaintBound) {
          img.dataset.repaintBound = '1';
          img.addEventListener('load', () => { try { paint(); } catch {} }, {once: true});
        }
      }
      ctx.restore();
      ctx.beginPath();
      ctx.arc(cx, cy, size / 2 - 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = PIN.photoBorder;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + size * .36, cy + size * .36, PIN.dotR, 0, Math.PI * 2);
      ctx.fillStyle = statusColors[rec.status];
      ctx.fill();
      ctx.strokeStyle = '#0e1118';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(rec.name, cx + size / 2 + PIN.gap, cy);
    }
  }

  function ensure(id) {
    let rec = pins.get(id);
    if (rec) return rec;
    const el = document.createElement('button');
    el.type = 'button';
    el.className = 'v17pin';
    el.dataset.id = id;
    const img = document.createElement('img');
    img.src = avatarPhotoUrl(id);
    img.alt = '';
    img.decoding = 'async';
    img.hidden = true;
    el.append(img);
    el.addEventListener('click', e => { e.stopPropagation(); onSelect(id); });
    // s18: la rueda sobre un pin visible sigue haciendo zoom en el 3D (antes se perdía en el botón).
    el.addEventListener('wheel', e => { const cv = container.querySelector?.('canvas'); if (!cv) return; e.preventDefault(); cv.dispatchEvent(new WheelEvent('wheel', e)); }, {passive: false});
    capa.append(el);
    rec = {el, img, key: '', tf: '', shown: true};
    pins.set(id, rec);
    return rec;
  }

  let lastProjected = [];

  function paint(opts = {}) {
    const snapshot = getSnapshot() || {};
    const selected = getSelected();
    const byId = new Map((snapshot.bots || []).map(b => [b.id, b]));
    // t369u: no reproyectar sobre un 3D detenido. t425u: sí volver a ocultar
    // bajo el chrome cuando la hoja termina de abrirse o de animarse.
    let projected;
    if (opts.reuse && lastProjected.length) {
      projected = lastProjected.filter(i => i?.id && byId.has(i.id));
    } else {
      projected = (projectBots() || []).filter(i => i?.id && !i.hidden && byId.has(i.id));
      lastProjected = projected;
    }
    const chrome = chromeRectsIn(container);
    // s9d (Rob t370u): every visible bot keeps its own photo on its head. Overlap is OK.
    const seen = new Set();
    const drawable = [];
    const lejos = document.body.classList.contains('v17lejos');
    ctx.font = PIN.font;
    for (const item of projected) {
      seen.add(item.id);
      const bot = byId.get(item.id);
      const rec = ensure(item.id);
      rec.status = statusClass(bot.status);
      rec.selected = selected === bot.id;
      rec.name = firstPinName(bot.name || bot.id);
      const key = `${bot.name}|${bot.status}`;
      if (key !== rec.key) {
        rec.key = key;
        rec.el.setAttribute('aria-label', `${bot.name}, ${statusLabels[bot.status] || 'Sin señal'}`);
      }
      const width = capsuleWidth(ctx, rec.name);
      const box = pinBox(item, width);
      const tf = `translate(${box.x.toFixed(1)}px, ${box.y.toFixed(1)}px)`;
      if (tf !== rec.tf) { rec.tf = tf; rec.el.style.transform = tf; }
      rec.el.style.width = `${box.w}px`;
      rec.el.style.height = `${box.h}px`;
      if (!rec.shown) { rec.shown = true; rec.el.style.display = ''; }
      const blocked = pinBlockedByChrome(box, chrome);
      rec.el.style.pointerEvents = (blocked || lejos) ? 'none' : 'auto';
      rec.el.style.visibility = (blocked || lejos) ? 'hidden' : '';
      if (!blocked && !lejos) drawable.push({item, rec, width});
    }
    for (const [id, rec] of pins) {
      if (!seen.has(id) && rec.shown) { rec.shown = false; rec.el.style.display = 'none'; }
    }
    paintCanvas(drawable);
  }

  // Only paint after a 3D frame (Rob t369u): an independent loop would move pins
  // against a stale canvas whenever the 3D tick is busy or skips a frame.
  // s16 (Rob t425u): al abrir un menú se congelan las posiciones y se sigue
  // ocultando bajo el chrome (las hojas a menudo terminan de animarse después).
  let paintedWhilePanel = false;
  let live = true;
  let hideRaf = 0;
  const stopHideLoop = () => {
    if (hideRaf) {
      try { cancelAnimationFrame(hideRaf); } catch {}
      hideRaf = 0;
    }
  };
  const startHideLoop = () => {
    if (!live) return;
    paint({ reuse: true });
    paintedWhilePanel = true;
    if (hideRaf) return;
    const tick = () => {
      hideRaf = 0;
      if (!live || !panelOpen()) return;
      paint({ reuse: true });
      hideRaf = requestAnimationFrame(tick);
    };
    hideRaf = requestAnimationFrame(tick);
  };
  const syncPanelPaint = () => {
    if (!live) return;
    if (panelOpen()) { startHideLoop(); return; }
    stopHideLoop();
    if (paintedWhilePanel) { paintedWhilePanel = false; paint(); }
  };
  globalThis.__atelierAfterRender = () => {
    if (!live) return;
    if (panelOpen()) { startHideLoop(); return; }
    stopHideLoop();
    paintedWhilePanel = false;
    paint();
  };
  // Si el 3D se detiene al abrir un menú, el hook de arriba no corre: el observer y estos retardos arrancan el bucle de ocultar.
  const onUi = () => {
    requestAnimationFrame(syncPanelPaint);
    setTimeout(syncPanelPaint, 0);
    setTimeout(syncPanelPaint, 80);
    setTimeout(syncPanelPaint, 200);
    setTimeout(syncPanelPaint, 350);
  };
  let mo = null;
  if (typeof document !== 'undefined') {
    document.addEventListener('click', onUi, true);
    document.addEventListener('toggle', onUi, true);
    if (typeof MutationObserver === 'function') {
      mo = new MutationObserver(() => { syncPanelPaint(); });
      mo.observe(document.body, {attributes: true, attributeFilter: ['class', 'open', 'hidden', 'aria-hidden'], subtree: true, childList: true});
    }
  }

  return {
    element: capa,
    refresh: paint,
    destroy() {
      live = false;
      stopHideLoop();
      globalThis.__atelierAfterRender = null;
      try { mo && mo.disconnect(); } catch {}
      if (typeof document !== 'undefined') {
        document.removeEventListener('click', onUi, true);
        document.removeEventListener('toggle', onUi, true);
      }
      capa.remove();
      draw.remove();
      pins.clear();
    },
  };
}
