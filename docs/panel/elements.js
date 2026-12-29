// All dynamic strings use text nodes, including imported titles and names.
export function node(tag, cls, text) {
  const part = document.createElement(tag);
  if (cls) part.className = cls;
  if (text !== undefined) part.textContent = text;
  return part;
}
export function line(cls, ...children) {
  const div = node('div', cls);
  div.append(...children);
  return div;
}
export function button(text, press, cls = '') {
  const part = node('button', cls, text);
  part.type = 'button';
  part.onclick = press;
  return part;
}
export function entry(label, input) {
  const field = node('label','field');
  input.setAttribute('aria-label',label);
  field.append(node('span','',label),input);
  return field;
}
export function field(type, value = '', max = 140) {
  const control = node(type === 'textarea' ? 'textarea' : 'input');
  if (type !== 'textarea') control.type = type;
  control.maxLength = max;
  control.value = value;
  control.autocomplete = 'off';
  return control;
}
export function external(text,url) {
  const a = node('a','external',text);
  a.href = url;
  a.rel = 'noreferrer noopener';
  return a;
}
export function message(text = '') {
  const note = node('p','feedback',text);
  note.setAttribute('role','status');
  return note;
}
export function formatTime(ms, options = {}) {
  return new Intl.DateTimeFormat('it-IT',{hour:'2-digit',minute:'2-digit',hourCycle:'h23',...options}).format(ms);
}
export function smallTime(ms) {
  return formatTime(ms, {day:'2-digit',month:'short'});
}
export function values(main, sub) {
  return line('metric',node('strong','metric-value',main),node('span','metric-sub',sub));
}

const paths = {
  weather:'M6 19a4.5 4.5 0 0 1-.7-8.94A6.5 6.5 0 0 1 18 11.5a3.75 3.75 0 1 1 0 7.5Z',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon:'M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11Z',
  partly:'M9 10a5 5 0 1 1 8 2M13 1v2m8 6h2M4 3l2 2m13 0 2-2M5 21a3.5 3.5 0 1 1 0-7 5 5 0 0 1 9.5.5 3.3 3.3 0 1 1 .5 6.5Z',
  rain:'M5 15a4 4 0 0 1 0-8 6.5 6.5 0 0 1 12.5 1 3.5 3.5 0 1 1 .5 7ZM8 18l-1 3m6-3-1 3m6-3-1 3',
  storm:'M5 15a4 4 0 0 1 0-8 6.5 6.5 0 0 1 12.5 1 3.5 3.5 0 1 1 .5 7M13 12l-4 5h5l-4 5',
  snow:'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3',
  fog:'M6 8h13M3 12h13M9 16h12M3 20h13',
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18M8 14h2m4 0h2m-8 3h2',
  usage:'M3 20h18M5 16v-4m7 4V4m7 12V8',
  world:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM3 12h18M12 3c-5 5-5 13 0 18 5-5 5-13 0-18Z',
  checklist:'M3 7l2 2 4-5M3 17l2 2 4-5m3-7h9m-9 10h9',
  note:'M4 3h16v13l-5 5H4ZM14 21v-6h6M8 8h8m-8 4h5',
  counter:'M4 9h16M4 15h16M10 3 7 21M17 3l-3 18',
  links:'M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2',
  countdown:'M5 3h14m-14 18h14M7 3v4l10 10v4m0-18v4L7 17v4',
  edit:'M4 16 16 4l4 4L8 20H4ZM13 7l4 4',
  arrow:'m9 6 6 6-6 6', up:'m6 15 6-6 6 6', down:'m6 9 6 6 6-6',
  plus:'M4 12h16M12 4v16', cross:'M6 6l12 12M6 18 18 6',
};
export function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
  const path = document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  path.setAttribute('d',paths[name] || paths.weather);
  svg.append(path);
  return svg;
}
export function control(glyph, label, press) {
  const action = button('',press,'mini');
  action.title = label;
  action.setAttribute('aria-label',label);
  action.append(icon(glyph));
  return action;
}
