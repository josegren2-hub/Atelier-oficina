import test from 'node:test';
import assert from 'node:assert/strict';
import {chatHref, copyAndOpenChat, hasPromptText, promptHref, QUICK_REPLIES} from '../src/quick-replies.js';

test('chatHref builds grokbot deep link', () => {
  assert.match(chatHref('abc-123'), /^grokbot:\/\/app\/v1\/agent\?id=abc-123$/);
  assert.equal(chatHref(null), null);
});

test('promptHref encodes the bot id and preserves message spacing and newlines', () => {
  assert.equal(
    promptHref('bót ?&=', ' ¿Qué? & x=y\nSí '),
    'grokbot://app/v1/prompt?id=b%C3%B3t%20%3F%26%3D&text=%20%C2%BFQu%C3%A9%3F%20%26%20x%3Dy%0AS%C3%AD%20',
  );
  assert.equal(promptHref(null, 'Hola'), null);
});

test('promptHref limits the message to 1000 characters before encoding', () => {
  const text = 'é'.repeat(1000);
  assert.equal(new URL(promptHref('bot', text + 'extra')).searchParams.get('text'), text);
  const emojiAtLimit = new URL(promptHref('bot', 'a'.repeat(999) + '😀'));
  assert.equal(emojiAtLimit.searchParams.get('text').length, 1000);
});

test('empty and whitespace-only messages keep the prompt button disabled', () => {
  for (const text of ['', '  \n\t ', ' '.repeat(1000) + 'Hola']) {
    assert.equal(hasPromptText(text), false);
    assert.equal(promptHref('bot', text), null);
  }
  assert.equal(hasPromptText(' Hola '), true);
});

test('copyAndOpenChat copies then opens', async () => {
  const writes = [];
  const opens = [];
  const r = await copyAndOpenChat({
    agente: 'x',
    text: 'OK, adelante',
    clipboard: {writeText: async (t) => writes.push(t)},
    open: (u) => opens.push(u),
  });
  assert.equal(r.ok, true);
  assert.deepEqual(writes, ['OK, adelante']);
  assert.match(opens[0], /grokbot:/);
  assert.equal(QUICK_REPLIES.length, 3);
});
