/** Keep one same-document entry per visible navigation level. */
export function mountHistoryBack({readLayers, closeLayer, restoreParent = () => {}}) {
  const previous = history.state?.atelierBack;
  const owner = previous?.owner || String(performance.timeOrigin);
  const stateAt = depth => ({...history.state, atelierBack: {owner, depth}});
  const depthOf = state => state?.atelierBack?.owner === owner ? state.atelierBack.depth : -1;
  let layers = [];
  let depth = Math.max(0, previous?.depth ?? 0);
  let pending = false;
  let applying = false;

  if (!previous || previous.depth < 0) {
    history.replaceState(stateAt(-1), '');
    history.pushState(stateAt(0), '');
  }

  function sync() {
    if (pending || applying) return;
    const next = readLayers();
    if (next.length < depth) {
      pending = true;
      history.go(next.length - depth);
      return;
    }
    while (depth < next.length) history.pushState(stateAt(++depth), '');
    layers = next;
  }

  function onPop(event) {
    const target = depthOf(event.state);
    if (target > depth) {
      history.go(depth - target);
      return;
    }
    const wasClosing = pending;
    pending = false;
    applying = true;
    if (!wasClosing) {
      for (const layer of layers.slice(Math.max(0, target)).reverse()) closeLayer(layer);
    }
    if (target < 0) history.pushState(stateAt(0), '');
    depth = Math.max(0, target);
    restoreParent(depth);
    applying = false;
    layers = readLayers();
    sync();
  }

  const observer = new MutationObserver(sync);
  observer.observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'hidden', 'class']});
  addEventListener('popstate', onPop);
  sync();
  return {sync, destroy() { observer.disconnect(); removeEventListener('popstate', onPop); }};
}
