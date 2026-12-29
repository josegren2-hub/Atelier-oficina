import test from 'node:test';
import assert from 'node:assert/strict';
import {ymdChihuahua, addDays} from '../src/agenda-calendario.js';
import {buildPizarronModel, mountPizarron} from '../src/pizarron.js';

test('pizarrón locked without mando', () => {
  const m = buildPizarronModel({mando: null, waiting: [{id:'ted',name:'Ted'}], bots:[]});
  assert.equal(m.unlocked, false);
});

test('pizarrón unlocked aggregates audiencias, waiting and pendientes', () => {
  const mando = {
    generado: '2026-11-09T12:00:00Z',
    audiencias: {estado:'ok', items:[{hora:'10:00', titulo:'Junta', lugar:'Sala'}]},
    bots: [{id:'ted', pendientes:['Revisar A', {texto:'B'}]}, {id:'luna', pendientes:[]}],
  };
  const m = buildPizarronModel({
    mando,
    waiting: [{id:'luna', name:'Luna', status:'review', stale:false}],
    bots: [{id:'ted', name:'Ted'}, {id:'luna', name:'Luna'}],
  });
  assert.equal(m.unlocked, true);
  assert.equal(m.aud.length, 1);
  assert.equal(m.esp.length, 1);
  assert.equal(m.esp[0].nombre, 'Luna');
  assert.equal(m.pend.length, 2);
  assert.equal(m.pend[0].n, 'Ted');
});

test('pizarrón never invents audiencias when estado not ok', () => {
  const m = buildPizarronModel({
    mando: {generado:'x', audiencias:{estado:'error'}, bots:[]},
    waiting: [],
    bots: [],
  });
  assert.equal(m.aud.length, 0);
  assert.equal(m.audEstado, 'error');
});

test('el Pizarrón de Ted renderiza agenda multi-calendario y audiencias del Mando', t => {
  const dialog = {
    open: false,
    classList: {toggle() {}},
    setAttribute() {},
    addEventListener() {},
    show() { this.open = true; },
  };
  t.after(() => { delete globalThis.document; });
  globalThis.document = {
    createElement: () => dialog,
    body: {append() {}},
    addEventListener() {},
  };
  const fecha = ymdChihuahua();
  const mando = {
    agenda: {estado: 'ok', eventos: [
      {fecha, titulo: 'Evento <prueba>', calendario: 'Calendario A', fuente: 'google', todo_el_dia: true},
      {fecha: addDays(fecha, 1), titulo: 'Evento Outlook', calendario: 'Calendario B', fuente: 'outlook', hora_inicio: '09:00', hora_fin: '09:30'},
    ]},
    audiencias: {estado: 'ok', items: [
      {fecha, titulo: 'Audiencia de prueba', calendario: 'Calendario C', fuente: 'outlook', hora_inicio: '11:00', hora_fin: '12:00', lugar: 'Sala & acceso'},
    ]},
  };
  const board = mountPizarron({getModel: () => buildPizarronModel({mando})});
  board.open({who: 'ted'});

  assert.equal(board.isOpen(), true);
  const html = dialog.innerHTML;
  assert.match(html, /Evento &lt;prueba&gt;.*Todo el día.*Calendario A.*Google/);
  assert.match(html, /Mañana · .*Evento Outlook.*09:00–09:30.*Calendario B.*Outlook/s);
  assert.match(html, /pz-list-event pz-aud.*Audiencia de prueba.*11:00–12:00.*Sala &amp; acceso.*Calendario C.*Outlook/);
});
