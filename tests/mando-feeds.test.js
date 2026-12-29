import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {agendaDays, agendaSource, agendaTime} from '../src/agenda-calendario.js';
import {buildPizarronModel, mergeAgenda} from '../src/pizarron.js';
import {createMandoFeedCache, pendingChatsHtml, routineBots, searchMandoItems} from '../src/mando-feeds.js';
import {normalizeUso} from '../src/uso-feed.js';
import {renderIaStats} from '../src/resumen-panel.js';

test('agenda conserva metadatos y agrupa hoy y siete días en Chihuahua', () => {
  const hearing = {fecha: '2026-12-22', titulo: 'Prueba', hora_inicio: '12:00', hora_fin: '12:30', calendario: 'A', fuente: 'outlook'};
  const model = buildPizarronModel({mando: {
    audiencias: {items: [hearing]},
    agenda: {eventos: [
      {...hearing, es_audiencia: true},
      {...hearing, calendario: 'B', fuente: 'google'},
      {fecha: '2026-12-29', titulo: 'Fin de ventana', todo_el_dia: true},
      {fecha: '2026-12-30', titulo: 'Fuera de ventana'},
    ]},
  }});
  const days = agendaDays(mergeAgenda([...model.aud, ...model.agenda]), '2026-12-22');
  assert.equal(days.length, 8);
  assert.equal(days[0].label, 'Hoy · Mar 22 dic');
  assert.equal(days[1].label, 'Mañana · Mié 23 dic');
  assert.equal(days[0].items.length, 2);
  assert.deepEqual(days[0].items.map(agendaSource), ['Outlook', 'Google']);
  assert.equal(days[0].items[0].tipo, 'aud');
  assert.equal(agendaTime(days[0].items[0]), '12:00–12:30');
  assert.equal(agendaTime(days[7].items[0]), 'Todo el día');
});

test('uso conserva la metodología y distingue conteos exactos de estimaciones', () => {
  const ia_stats = {hasta: '2026-12-22', metodologia: 'Método de prueba', ias: [
    {nombre: 'A', pct_aprox: 75, verificado: 'exacto_local'},
    {nombre: 'B', pct_aprox: 25, verificado: 'estimado_menciones'},
  ]};
  assert.equal(normalizeUso({semana_pct: 12, ia_stats}).ia_stats, ia_stats);
  assert.equal(normalizeUso({semana_pct: 12}).ia_stats, undefined);
  const html = renderIaStats(ia_stats);
  assert.match(html, /≈ 75 %.*[\s\S]*Conteo exacto/);
  assert.match(html, /Conteo estimado/);
  assert.match(html, /Corte al 2026-12-22. Método de prueba/);
});

test('HOY ofrece desbloqueo y escapa contenido y enlaces', () => {
  assert.match(pendingChatsHtml(null), /Desbloquear mando/);
  assert.match(pendingChatsHtml({pendientes_hoy: []}), /No hay pendientes/);
  const html = pendingChatsHtml({pendientes_hoy: [
    {titulo: '<strong>Prueba</strong>', bot_id: 'ted', estado: 'esperando_ok', antiguedad_dias: 1, chat_url: 'grokbot://app/v1/agent?id=test'},
    {titulo: 'Otra prueba', color: '" onmouseover="alert(1)', chat_url: 'javascript:alert(1)'},
  ]});
  assert.match(html, /--bot-tint:/);
  assert.match(html, /&lt;strong&gt;Prueba/);
  assert.match(html, /grokbot:\/\/app\/v1\/agent\?id=test/);
  assert.match(html, /En espera de tu OK · 1 día/);
  assert.doesNotMatch(html, /javascript:|onmouseover/);
});

test('rutinas filtra bots por los conteos del inventario', () => {
  const both = {activas_count: 2, pausadas_count: 1};
  const paused = {activas_count: 0, pausadas_count: 3};
  assert.deepEqual(routineBots([both, paused], ''), [both, paused]);
  assert.deepEqual(routineBots([both, paused], 'activas'), [both]);
  assert.deepEqual(routineBots([both, paused], 'pausadas'), [both, paused]);
});

test('búsqueda combina términos sin acentos y filtros por bot y tipo', () => {
  const chat = {t: 'chat', b: 'a', x: 'Revisión jurídica'};
  const memory = {t: 'memoria', b: 'a', x: 'Revisión'};
  const rule = {t: 'regla', b: 'b', x: 'Revisión jurídica'};
  const data = {bots: {a: {n: 'Ágata'}, b: {n: 'B'}}, items: [chat, memory, rule]};
  assert.deepEqual(searchMandoItems(data, {q: ' revision JURIDICA ', bot: 'a', tipo: 'chat'}), [chat]);
  assert.deepEqual(searchMandoItems(data, {q: 'agata', tipo: 'memoria'}), [memory]);
  assert.deepEqual(searchMandoItems(data, {q: 'revision', bot: 'b'}), [rule]);
});

test('los archivos se leen bajo demanda y el bloqueo descarta la caché', async () => {
  const calls = [];
  const cache = createMandoFeedCache('busqueda', async (name, key) => calls.push([name, key]));
  const key = {};
  assert.equal(cache.use(null), null);
  assert.equal(calls.length, 0);
  const first = cache.use(key);
  assert.equal(cache.use(key), first);
  await first;
  cache.clear();
  await cache.use(key);
  assert.equal(calls.length, 2);
});

test('el menú registra las tres hojas y elimina el bloque provisional', () => {
  const nav = readFileSync(new URL('../src/nav-shell.js', import.meta.url), 'utf8');
  assert.doesNotMatch(nav, /bg-nd|Todavía no disponible/);
  for (const name of ['rutinas', 'productividad', 'busqueda']) {
    assert.ok(nav.includes(`sheets.open('${name}')`));
    assert.ok(nav.includes(`mandoFeedTitles.${name}`));
  }
});
