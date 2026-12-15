import {assertEncEnvelope, deriveMandoKey, decryptEncJson, exportRawKey, importRawKey} from './crypto.js';

let D;
const $ = function(s){return document.querySelector(s)};
const MES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
const DIAS=['domingo','lunes','martes','miércoles','jueves','viernes','sábado'];
const MESL=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
const zonaHoraria = 'America/Chihuahua';
const formatoFecha = new Intl.DateTimeFormat('es-MX', {
  timeZone: zonaHoraria, year: 'numeric', month: '2-digit', day: '2-digit',
});
const formatoHora = new Intl.DateTimeFormat('en-US', {
  timeZone: zonaHoraria, hour: 'numeric', minute: '2-digit', hour12: true,
});

function pf(s) {
  return new Date(s + 'T00:00:00Z');
}

function fechaActual() {
  const partes = Object.fromEntries(formatoFecha.formatToParts(new Date()).map(({type, value}) => [type, value]));
  return pf(partes.year + '-' + partes.month + '-' + partes.day);
}

let hoyF;
function dif(a,b){return Math.round((b-a)/86400000);}
function corta(s){let d=pf(s);return d.getUTCDate()+' '+MES[d.getUTCMonth()];}
function larga(s){let d=pf(s);return DIAS[d.getUTCDay()]+' '+d.getUTCDate()+' de '+MESL[d.getUTCMonth()];}
function cap(s){return s.charAt(0).toUpperCase()+s.slice(1);}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]});}
const ESTADO={abierto:['Abierto','c-info'],esperando_ok:['Esperando tu OK','c-wait'],hecho:['Hecho','c-ok']};
function clasePend(p){
  if(p.estado==='hecho') return 'c-ok';
  if(p.vence && dif(pf(p.vence),hoyF)>0) return 'c-late';
  return ESTADO[p.estado][1];
}
function vistaHoy(){
  let h=D.hoy, a=h.audiencias;
  $('#titulo').textContent='Hoy';
  let sise=h.acuerdos_sise.filter(function(x){return x.estado!=='subido'}).length;
  $('#subtitulo').innerHTML='<span class="chip"><span class="dot" style="background:var(--info)"></span><b>'+a.length+'</b> audiencias</span>'
    +'<span class="chip"><span class="dot" style="background:var(--wait)"></span><b>'+sise+'</b> por subir al SISE</span>'
    +'<span class="chip"><span class="dot" style="background:var(--ok)"></span>Act. '+esc(formatoHora.format(new Date(D.generado_en)).toLowerCase())+'</span>';
  let o = '';
  if (D.para_fecha) o += '<div class="callout"><b>Mañana · '+esc(larga(D.para_fecha))+'</b>'+esc(h.lo_primero)+'</div>';
  o+='<div class="sec">Audiencias<span class="n">Teamup</span></div><div class="card flat"><div class="aud-head" aria-hidden="true"><span>Hora</span><span>Causa y tipo</span><span>Nota / sala</span></div>';
  a.forEach(function(x){
    o+='<div class="aud"><div class="hr">'+esc(x.hora)+(x.hora_fin?'<small>a '+esc(x.hora_fin)+'</small>':'')+'</div>'
      +'<div class="lx"><strong>'+esc(x.causa||x.titulo)+'</strong>'+(x.tipo?'<small>'+esc(x.tipo)+'</small>':'')+'</div>'
      +'<div class="nt"><b>'+esc(x.lugar)+'</b>'+esc(x.notas)+'</div></div>';
  });
  if (!a.length) o += '<p class="vacio">No hay audiencias programadas.</p>';
  o+='</div>';
  o+='<div class="sec">Agenda<span class="n">'+h.agenda.length+'</span></div><div class="card flat">';
  h.agenda.forEach(function(x){o+='<div class="row"><div class="lx"><strong>'+esc(x.titulo)+'</strong>'+(x.detalle?'<small>'+esc(x.detalle)+'</small>':'')+'</div><span class="meta">'+esc(x.meta)+'</span></div>';});
  if (!h.agenda.length) o += '<p class="vacio">No hay eventos en la agenda.</p>';
  o+='</div>';
  o+='<div class="sec">Acuerdos para subir al SISE<span class="n">'+sise+' pendientes</span></div><div class="card flat">';
  h.acuerdos_sise.forEach(function(x){
    let e=x.estado==='subido'?['Subido','c-ok']:x.estado==='abierto'?['Abierto','c-info']:['Sin abrir','c-wait'];
    const url = enlaceGmail(x);
    let cuerpo='<div class="lx"><strong>'+esc(x.titulo)+'</strong><small>De '+esc(x.de)+'</small></div>'
      +'<span class="der"><span class="est '+e[1]+'">'+e[0]+'</span>'+(url?'<span class="abrir">Abrir <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg></span>':'')+'</span>';
    o+= url ? '<a class="row" href="'+esc(url)+'" target="_blank" rel="noopener" aria-label="Abrir en Gmail: '+esc(x.titulo)+'">'+cuerpo+'</a>'
            : '<div class="row sinliga">'+cuerpo+'</div>';
  });
  if (!h.acuerdos_sise.length) o += '<p class="vacio">No hay acuerdos para mostrar.</p>';
  o+='</div><p class="nota">'+(h.correo_revisado?'El correo se revisó esta noche.':'El correo no se revisó esta noche.')+'</p>';
  o+='<div class="sec">Lo que viene<span class="n">próximos días</span></div><div class="card flat">';
  h.lo_que_viene.forEach(function(x){
    o+='<div class="row"><span class="lead">'+esc(x.cuando)+'</span><div class="lx"><strong>'+esc(x.titulo)+'</strong>'+(x.detalle?'<small>'+esc(x.detalle)+'</small>':'')+'</div><span class="meta">'+esc(x.meta)+'</span></div>';
  });
  if (!h.lo_que_viene.length) o += '<p class="vacio">No hay eventos próximos.</p>';
  o+='</div>';
  return o;
}
let filtro='todos';
function vistaPend(){
  let P=D.pendientes;
  $('#titulo').textContent='Pendientes';
  let n={abierto:0,esperando_ok:0,hecho:0,late:0};
  P.forEach(function(p){n[p.estado]++; if(clasePend(p)==='c-late')n.late++;});
  $('#subtitulo').innerHTML='<span class="chip"><span class="dot" style="background:var(--late)"></span><b>'+n.late+'</b> vencido</span>'
    +'<span class="chip"><span class="dot" style="background:var(--wait)"></span><b>'+n.esperando_ok+'</b> esperan tu OK</span>'
    +'<span class="chip"><span class="dot" style="background:var(--ok)"></span><b>'+n.hecho+'</b> hechos</span>';
  let F=[['todos','Todos',P.length],['abierto','Abierto',n.abierto],['esperando_ok','Esperando tu OK',n.esperando_ok],['hecho','Hecho',n.hecho]];
  let o='<div class="filtros">'+F.map(function(f){return '<button data-f="'+f[0]+'" class="'+(filtro===f[0]?'on':'')+'">'+f[1]+' <i>'+f[2]+'</i></button>'}).join('')+'</div>';
  let orden={esperando_ok:0,abierto:1,hecho:2};
  let L=P.filter(function(p){return filtro==='todos'||p.estado===filtro}).sort(function(a,b){
    let la=clasePend(a)==='c-late'?-1:0, lb=clasePend(b)==='c-late'?-1:0;
    return (la-lb)||(orden[a.estado]-orden[b.estado])||a.fecha_alta.localeCompare(b.fecha_alta);});
  o+='<div style="height:8px"></div>';
  L.forEach(function(p){
    let c=clasePend(p), e=ESTADO[p.estado], vencido=c==='c-late';
    let etq = vencido?'Vencido':e[0];
    let dias = p.estado==='hecho' && !p.hecho_en ? null : dif(pf(p.fecha_alta),p.estado==='hecho' ? pf(p.hecho_en) : hoyF);
    let venc = p.vence ? corta(p.vence) : 'Sin fecha';
    let extra = '';
    if(vencido){let r=dif(pf(p.vence),hoyF); extra='<small style="color:var(--late);display:block;font-size:11px;font-weight:500">hace '+r+' día'+(r===1?'':'s')+'</small>';}
    o+='<article class="pend '+c+(p.estado==='hecho'?' hecho':'')+'"><div class="top"><h4><span class="idp">'+esc(p.id)+'</span>'+esc(cap(D.ejemplo === true ? p.titulo.replace(/^Pendiente de ejemplo: /,'') : p.titulo))+'</h4><span class="est '+c+'">'+etq+'</span></div>'
      +(p.detalle?'<p class="det">'+esc(p.detalle)+'</p>':'')
      +'<div class="fechas"><div><span>Alta</span><b>'+corta(p.fecha_alta)+'</b></div><div><span>Vence</span><b>'+venc+'</b>'+extra+'</div><div class="dias"><span>'+(p.estado==='hecho'?'Tardó':'Lleva')+'</span><b>'+(dias === null ? 'Sin fecha' : dias+' día'+(dias===1?'':'s'))+'</b></div></div></article>';
  });
  if(!L.length) o+='<p class="vacio">Nada en este filtro.</p>';
  return o;
}
function vistaPlat(){
  $('#titulo').textContent='Pláticas';
  $('#subtitulo').innerHTML='<span class="chip">Bitácora diaria</span><span class="chip">Lo más reciente arriba</span>';
  if (!D.platicas.length) return '<p class="vacio">Aún no hay pláticas registradas.</p>';
  let o='<div style="height:14px"></div>';
  D.platicas.slice().sort(function(a,b){return b.fecha.localeCompare(a.fecha)}).forEach(function(d){
    o+='<section class="dia"><header><strong>'+esc(cap(larga(d.fecha)))+'</strong><span>'+d.abierto.length+' abierto'+(d.abierto.length===1?'':'s')+'</span></header>';
    function blq(t,c,items){
      if(!items.length) return '';
      return '<div class="bloque" style="--c:var(--'+c+')"><h5>'+t+'</h5><ul>'+items.map(function(i){
        let tx=typeof i==='string'?i:i.texto, pid=typeof i==='string'?null:i.pendiente_id;
        return '<li>'+esc(tx)+(pid?'<a>'+esc(pid)+'</a>':'')+'</li>';}).join('')+'</ul></div>';
    }
    o+=blq('Lo que pediste','info',d.pidio)+blq('Lo que decidimos','ok',d.decidimos)+blq('Quedó abierto','wait',d.abierto);
    o+='<div class="fin"></div></section>';
  });
  return o;
}
let tab = pestañaActual();
function pintar(){
  if (!D) return;
  hoyF = fechaActual();
  let v = tab==='hoy'?vistaHoy():tab==='pendientes'?vistaPend():vistaPlat();
  const horas = (Date.now() - Date.parse(D.generado_en)) / 3600000;
  const edad = horas >= 48 ? Math.floor(horas / 24) + ' d' : Math.floor(horas) + ' h';
  const banner = horas > 26
    ? '<p class="datos-viejos c-wait">Datos de hace '+edad+'. La rutina de las 8 pm aún no los actualiza.</p>'
    : '';
  const nota = D.ejemplo === true ? '<p class="nota">Boceto con datos de ejemplo. Nada de esto es real.</p>' : '';
  $('#vista').innerHTML = banner + v + nota;
  document.querySelectorAll('.dock button').forEach(function(b){b.classList.toggle('on',b.dataset.tab===tab)});
  let pend=D.pendientes.filter(function(p){return p.estado==='esperando_ok'}).length;
  $('#badge-pend').textContent=pend||'';
  document.querySelectorAll('.filtros button').forEach(function(b){b.onclick=function(){filtro=b.dataset.f;pintar();}});
}

function enlaceGmail({url, message_id}) {
  if (typeof url === 'string' && url.startsWith('https://mail.google.com/')) return url;
  if (typeof message_id === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(message_id)) {
    return 'https://mail.google.com/mail/?authuser=josegren2@gmail.com#all/' + message_id;
  }
  return '';
}

function pestañaActual() {
  const nombre = location.hash.slice(1);
  return ['hoy', 'pendientes', 'platicas'].includes(nombre) ? nombre : 'hoy';
}

const claveGuardada = 'atelierMandoClave';
const bloqueo = $('#desbloqueo');
const formulario = $('#form-desbloqueo');
const campo = $('#frase');
const errorFrase = $('#error-frase');
const boton = formulario.querySelector('button');
const vista = $('#vista');
const dock = $('.dock');
const chipEjemplo = $('.chip-ejemplo');
const datosIncompletos = 'Los datos de Mi día están incompletos o tienen un formato inválido.';
let sobre;
let claveSesion;
let actualizando = false;
let desbloqueando = false;
let intento = 0;

function limpiarVista() {
  D = undefined;
  dock.hidden = true;
  chipEjemplo.hidden = true;
  $('#titulo').textContent = 'Mi día';
  $('#subtitulo').textContent = '';
  vista.textContent = '';
}

function estado(titulo, mensaje) {
  limpiarVista();
  bloqueo.hidden = true;
  vista.hidden = false;
  vista.innerHTML = '<section class="card pantalla"><h1>'+esc(titulo)+'</h1><p>'+esc(mensaje)
    +'</p><button type="button" id="reintentar">Reintentar</button></section>';
  $('#reintentar').onclick = actualizar;
}

function pedirFrase() {
  if (!bloqueo.hidden) return;
  limpiarVista();
  vista.hidden = true;
  errorFrase.hidden = true;
  bloqueo.hidden = false;
}

function validarDatos(data) {
  const objeto = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const fecha = x => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && Number.isFinite(+pf(x));
  const lista = x => Array.isArray(x) && x.every(objeto);

  if (!objeto(data) || typeof data.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(data.version)) {
    return datosIncompletos;
  }
  if (Number(data.version.split('.')[0]) !== 1) return 'Esta versión de los datos no es compatible con Mi día.';
  if (typeof data.generado_en !== 'string' || !Number.isFinite(Date.parse(data.generado_en))
      || (data.para_fecha != null && !fecha(data.para_fecha))
      || !objeto(data.hoy)
      || !['audiencias', 'agenda', 'acuerdos_sise', 'lo_que_viene'].every(campo => lista(data.hoy[campo]))
      || !lista(data.pendientes) || !lista(data.platicas)) return datosIncompletos;

  const pendientesValidos = data.pendientes.every(p => Object.hasOwn(ESTADO, p.estado)
    && typeof p.titulo === 'string' && fecha(p.fecha_alta)
    && (p.vence == null || fecha(p.vence)) && (p.hecho_en == null || fecha(p.hecho_en)));
  const platicasValidas = data.platicas.every(d => fecha(d.fecha)
    && ['pidio', 'decidimos', 'abierto'].every(campo => Array.isArray(d[campo])
      && d[campo].every(i => typeof i === 'string' || objeto(i))));
  return pendientesValidos && platicasValidas ? '' : datosIncompletos;
}

function mostrarDatos(data) {
  const error = validarDatos(data);
  if (error) {
    estado('No se pueden mostrar los datos', error);
    return false;
  }
  D = data;
  chipEjemplo.hidden = D.ejemplo !== true;
  bloqueo.hidden = true;
  vista.hidden = false;
  dock.hidden = false;
  pintar();
  return true;
}

async function leerClave(enc) {
  try {
    const saved = JSON.parse(localStorage.getItem(claveGuardada));
    if (saved?.salt === enc.salt && typeof saved.k === 'string') return await importRawKey(saved.k);
  } catch {
    // El almacenamiento puede estar bloqueado o contener un valor inválido.
  }
}

async function actualizar() {
  if (actualizando || desbloqueando) return;
  actualizando = true;
  const revision = intento;
  let enc;
  try {
    const respuesta = await fetch('datos.enc?t=' + Date.now(), {cache: 'no-store', credentials: 'omit'});
    if (!respuesta.ok) throw new Error();
    if (revision !== intento) return;
    try {
      enc = await respuesta.json();
      assertEncEnvelope(enc);
    } catch {
      if (revision === intento) estado('No se pueden abrir los datos', 'El archivo cifrado tiene un formato inválido.');
      return;
    }
    if (revision !== intento) return;
    const key = claveSesion?.salt === enc.salt ? claveSesion.key : await leerClave(enc);
    if (revision !== intento) return;
    sobre = enc;
    if (key) {
      let data;
      try {
        data = await decryptEncJson(key, enc);
      } catch (error) {
        if (revision !== intento) return;
        if (error instanceof SyntaxError) estado('No se pueden mostrar los datos', datosIncompletos);
        else pedirFrase();
        return;
      }
      if (revision !== intento) return;
      claveSesion = {salt: enc.salt, key};
      mostrarDatos(data);
    } else {
      pedirFrase();
    }
  } catch {
    if (revision === intento && !D) estado('Aún no hay datos', 'No se pudo obtener el archivo de Mi día. Intenta cargarlo de nuevo.');
  } finally {
    actualizando = false;
  }
}

formulario.onsubmit = async evento => {
  evento.preventDefault();
  if (!sobre || desbloqueando) return;
  desbloqueando = true;
  intento++;
  const enc = sobre;
  const recordar = $('#recordar').checked;
  boton.disabled = true;
  errorFrase.hidden = true;
  try {
    const derivacion = deriveMandoKey(campo.value, enc);
    campo.value = '';
    const key = await derivacion;
    const data = await decryptEncJson(key, enc);
    claveSesion = {salt: enc.salt, key};
    if (mostrarDatos(data) && recordar) {
      try {
        const k = await exportRawKey(key);
        localStorage.setItem(claveGuardada, JSON.stringify({salt: enc.salt, k}));
      } catch {
        // La clave de sesión sigue disponible si el almacenamiento está bloqueado.
      }
    }
  } catch (error) {
    if (error instanceof SyntaxError) estado('No se pueden mostrar los datos', datosIncompletos);
    else {
      errorFrase.textContent = 'Frase incorrecta';
      errorFrase.hidden = false;
      campo.focus();
    }
  } finally {
    campo.value = '';
    boton.disabled = false;
    desbloqueando = false;
  }
};

dock.querySelectorAll('button').forEach(b => {
  b.onclick = () => {
    tab = b.dataset.tab;
    history.replaceState(null, '', '#' + tab);
    window.scrollTo(0, 0);
    pintar();
  };
});
window.addEventListener('hashchange', () => {
  tab = pestañaActual();
  pintar();
});
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') actualizar();
});
setInterval(actualizar, 5 * 60 * 1000);
actualizar();
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js', {scope: './'}).catch(() => {});
}
