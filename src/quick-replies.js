/** Respuestas rápidas OK / Luego / No + grokbot:// (copia al portapapeles, como Oficina v16.16). */
export const QUICK_REPLIES = Object.freeze([
  ['OK', 'OK, adelante'],
  ['Luego', 'Lo veo más tarde'],
  ['No', 'No, gracias'],
]);

export function chatHref(agente) {
  if (!agente) return null;
  return `grokbot://app/v1/agent?id=${encodeURIComponent(agente)}`;
}

export const PROMPT_MAX_LENGTH = 1000;

export function hasPromptText(text) {
  return Boolean(text.slice(0, PROMPT_MAX_LENGTH).trim());
}

export function promptHref(agente, text) {
  if (!agente || !hasPromptText(text)) return null;
  // Avoid a lone surrogate if the limit cuts through an emoji.
  const message = text.slice(0, PROMPT_MAX_LENGTH).replace(/[\uD800-\uDFFF]/gu, '\uFFFD');
  return `grokbot://app/v1/prompt?id=${encodeURIComponent(agente)}&text=${encodeURIComponent(message)}`;
}

export function mountChatPrompt(root, getBot) {
  const id = root.id;
  root.innerHTML = `
    <label for="${id}-text">Mensaje para el bot</label>
    <textarea id="${id}-text" rows="3" maxlength="${PROMPT_MAX_LENGTH}" autocomplete="off"
      aria-describedby="${id}-count ${id}-help"></textarea>
    <div class="chat-prompt-meta">
      <p id="${id}-help">Se abre el chat del bot con tu mensaje listo; tú lo envías.</p>
      <span id="${id}-count"></span>
    </div>
    <button type="button" class="sj-btn" disabled>Escribir en Grok Bot</button>`;
  const input = root.querySelector('textarea');
  const count = root.querySelector('span');
  const button = root.querySelector('button');
  let botId;

  function update() {
    count.textContent = `${input.value.length} / ${PROMPT_MAX_LENGTH}`;
    button.disabled = root.hidden || !hasPromptText(input.value);
  }

  function refresh(bot) {
    root.hidden = bot?.mandoUnlocked !== true || !bot.agente;
    if (root.hidden || bot?.id !== botId) input.value = '';
    botId = bot?.id;
    update();
  }

  input.addEventListener('input', update);
  button.addEventListener('click', () => {
    const bot = getBot();
    if (root.hidden || bot?.id !== botId || bot?.mandoUnlocked !== true) return;
    const href = promptHref(bot.agente, input.value);
    if (href) location.href = href;
  });
  refresh(getBot());
  return {refresh};
}

export async function copyAndOpenChat({agente, text, clipboard = navigator.clipboard, open = (u) => { location.href = u; }} = {}) {
  const href = chatHref(agente);
  if (!href) return {ok: false, reason: 'sin-agente'};
  try {
    if (text && clipboard?.writeText) await clipboard.writeText(text);
  } catch { /* clipboard may be blocked; still open chat */ }
  try { open(href); } catch { return {ok: false, reason: 'open-failed', href}; }
  return {ok: true, href, copied: Boolean(text)};
}

export function mountQuickReplies(container, {getBot, onToast} = {}) {
  if (!container) return {refresh() {}};
  const root = document.createElement('div');
  root.className = 'ficha-extras';
  root.hidden = true;
  container.appendChild(root);

  function refresh(bot) {
    const b = bot || getBot?.();
    root.replaceChildren();
    if (!b) { root.hidden = true; return; }
    root.hidden = false;
    const unlocked = b.mandoUnlocked === true;
    const waiting = b.status === 'review' && !b.stale;

    // The official «Abrir chat» control lives next to «Ir al avatar» in #detail-chat.
    if (!unlocked) {
      const lock = document.createElement('p');
      lock.className = 'muted';
      lock.textContent = 'Chat y respuestas rápidas con el mando desbloqueado.';
      root.appendChild(lock);
    }

    if (waiting && unlocked && b.agente) {
      const wrap = document.createElement('span');
      wrap.className = 'v16rr';
      for (const [label, text] of QUICK_REPLIES) {
        const a = document.createElement('a');
        a.className = 'mir v16r';
        a.href = chatHref(b.agente);
        a.textContent = label;
        a.title = `Copia “${text}” y abre el chat`;
        a.addEventListener('click', (e) => {
          e.preventDefault();
          copyAndOpenChat({agente: b.agente, text}).then((r) => {
            if (r.ok) onToast?.('Copiado, pégalo en el chat');
            else onToast?.('No se pudo copiar / abrir el chat');
          });
        });
        wrap.appendChild(a);
      }
      root.appendChild(wrap);
    }
    root.hidden = !root.childElementCount;
  }

  return {refresh, root};
}
