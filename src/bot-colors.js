const areas = {
  ted: '#d8b26e', editorial: '#e86ca0', juridico: '#8498db',
  finanzas: '#68b99b', personal: '#4fb88a', medios: '#ad87e8',
  coral: '#e07b6b', proyectos: '#56a8e8',
};
const identities = {
  ted: 'ted', mateo: 'editorial', 'tr-editor': 'editorial', 'tr-cm': 'editorial', tadeo: 'editorial',
  julian: 'juridico', ines: 'finanzas', luna: 'personal', emiliano: 'personal', vale: 'personal',
  ceo: 'medios', rulo: 'medios', director: 'coral', apps: 'proyectos', luca: 'proyectos', libro: 'proyectos',
};

export function botColor(id) {
  return Object.hasOwn(identities, id) ? areas[identities[id]] : '';
}

export function projectColor({nombre, area, id}, responsible) {
  const label = `${nombre} ${area || ''} ${id || ''}`.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  if (/tinta[ -]rosa/.test(label)) return areas.editorial;
  if (/oficina|atelier/.test(label)) return areas.ted;
  if (/habitflow/.test(label)) return areas.proyectos;
  if (/moodle|uach|juridic/.test(label)) return areas.juridico;
  if (/finanzas|contabilidad/.test(label)) return areas.finanzas;
  return botColor(responsible);
}

export function tintStyle(color) {
  return /^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(color) ? ` style="--bot-tint:${color}"` : '';
}

export function tintBot(element, id, preferred) {
  const color = tintStyle(preferred) ? preferred : botColor(id);
  if (color) element.style.setProperty('--bot-tint', color);
  else element.style.removeProperty('--bot-tint');
}
