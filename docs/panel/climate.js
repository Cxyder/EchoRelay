import { button, entry, external, field, formatTime, icon, line, message, node, values } from './elements.js';
import { forecast, MAX_AGE, savedWeather, search, sky } from './weather.js';

export function weatherFace({value, now}) {
  const snapshot = savedWeather(value);
  if (!snapshot) return values('Scegli città','Previsioni a 3 giorni');
  const {place,weather,at} = snapshot;
  if (!weather) return values(place.name, 'Tocca per aggiornare');
  const [symbol,condition] = sky(weather.code,weather.night);
  const old = now-at >= MAX_AGE || now < at;
  const label = old ? 'Salvato · ' + formatTime(at, {day:'2-digit',month:'2-digit'}) : condition;
  const main = line('temperature',icon(symbol),node('strong','metric-value',weather.temperature + '°'),
    node('span','city',place.name));
  return line('metric',main,node('span','metric-sub',label + ' · Open-Meteo'));
}

function forecastView(snapshot) {
  const {weather,place,at} = snapshot;
  const body = node('div','forecast');
  body.append(node('h3','',place.name));
  if (!weather) {
    body.append(node('p','','Previsioni non disponibili.'));
    return body;
  }
  const [symbol,label] = sky(weather.code,weather.night);
  body.append(line('temperature',icon(symbol),node('strong','',weather.temperature + ' °C'),node('span','',label)));
  for (const day of weather.days) {
    const [image,summary] = sky(day.code);
    const date = new Intl.DateTimeFormat('it-IT',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'})
      .format(new Date(day.date));
    body.append(line('forecast-day',icon(image),line('forecast-caption',node('b','',date),
      node('span','',summary + (day.rain !== null ? ' · ' + day.rain + '% pioggia' : ''))),
      node('strong','',day.min + '° / ' + day.max + '°')));
  }
  body.append(node('p','source','Ultimo aggiornamento ' + formatTime(at,{day:'numeric',month:'short'})));
  return body;
}

// At most one request at a time. Do not fetch on the public page, on a
// background tab, before consent, or just because the user typed a letter.
export function climate(store, redraw) {
  let request = null;
  let lastAttempt = 0;
  let show = null;
  function cancel() {
    if (request) request.abort();
    request = null;
  }
  async function run(operation, success, failure) {
    cancel();
    const local = new AbortController();
    request = local;
    const timeout = setTimeout(() => local.abort(),10000);
    try {
      const result = await operation(local.signal);
      if (request === local) success(result);
    } catch { if (request === local) failure(); }
    finally {
      clearTimeout(timeout);
      if (request === local) request = null;
    }
  }
  function update(place) {
    lastAttempt = Date.now();
    const changed = text => { redraw(); if (show) show(text); };
    run(signal => forecast(place,signal), weather => {
      store.set('weather',{ place,weather,at:Date.now() });
      changed('');
    },() => changed('Aggiornamento non riuscito. Controlla la rete e riprova.'));
  }
  function auto(personal, now) {
    if (!personal || document.hidden || !navigator.onLine || request) return;
    const saved = savedWeather(store.get('weather'));
    if (!saved || now-lastAttempt < MAX_AGE || now-saved.at < MAX_AGE) return;
    update(saved.place);
  }

  function detail({box}) {
    const render = feedback => {
      const snapshot = savedWeather(store.get('weather'));
      const note = message(feedback);
      const results = node('div','search-results');
      const input = field('search','',64);
      input.placeholder = 'Nome della città';
      input.enterKeyHint = 'search';
      const find = button('Cerca città',() => {
        if (input.value.trim().length < 2) {note.textContent = 'Scrivi almeno due lettere.'; return;}
        results.replaceChildren();
        note.textContent = 'Cerco…';
        run(signal => search(input.value,signal), locations => {
          note.textContent = locations.length ? 'Scegli la località per attivare il meteo.' : 'Nessuna città trovata.';
          for (const place of locations) {
            results.append(button([place.name,place.area].filter(Boolean).join(' · '),() => {
              store.set('weather',{place,at:0,weather:null});
              redraw();
              render('Aggiorno…');
              update(place);
            }));
          }
        },() => {note.textContent = 'Ricerca non riuscita. Controlla la connessione.';});
      },'primary');
      input.onkeydown = e => { if (e.key === 'Enter') {e.preventDefault();find.click();} };
      box.replaceChildren();
      if (snapshot) box.append(forecastView(snapshot),
        line('pair',button('Aggiorna',() => {note.textContent = 'Aggiorno…';update(snapshot.place);}),
          button('Dimentica città',() => {
            cancel();store.set('weather',null);redraw();render('Città rimossa.');
          },'danger')));
      box.append(entry(snapshot ? 'Cambia località' : 'Dove vuoi vedere il meteo?',input),
        node('p','source','La ricerca invia il nome a Open-Meteo. Scegliendo una città autorizzi l’invio delle sue coordinate approssimate ogni 30 minuti con il meteo personale in vista.'),
        find,note,results, line('credit',external('Open-Meteo','https://open-meteo.com/'),
          ' · ',external('GeoNames','https://www.geonames.org/'),' · ',
          external('CC BY 4.0','https://creativecommons.org/licenses/by/4.0/')));
    };
    show = render;
    render('');
  }
  return {auto,detail, cancel, leave() { show = null; cancel(); }};
}
