// Public, non-commercial Open-Meteo endpoints. No automatic location lookup.
// The controller requests updates only after a deliberate choice on the personal page.
export const MAX_AGE = 30 * 60 * 1000;
const inRange = (v, min, max) => Number.isFinite(v) && v >= min && v <= max;
const degrees = value => inRange(value,-110,70);
const isCode = value => Number.isInteger(value) && value >= 0 && value <= 99;
const short = t => typeof t === 'string' ? t.trim().slice(0,55) : '';

export function location(raw) {
  if (!raw || !short(raw.name) || !inRange(raw.latitude,-90,90) || !inRange(raw.longitude,-180,180)) return null;
  return { name:short(raw.name), area:short(raw.area), latitude:Number(raw.latitude.toFixed(2)),
    longitude:Number(raw.longitude.toFixed(2)) };
}
export function normalize(raw) {
  if (!raw?.current || !raw?.daily || !degrees(raw.current.temperature_2m) ||
    !isCode(raw.current.weather_code)) return null;
  const { current, daily } = raw;
  const days = [];
  for (let i=0; i<3; i++) {
    const date = daily.time?.[i], code = daily.weather_code?.[i];
    const min = daily.temperature_2m_min?.[i], max = daily.temperature_2m_max?.[i];
    const rain = daily.precipitation_probability_max?.[i];
    if (typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
      !degrees(min) || !degrees(max) || !isCode(code) || min > max) return null;
    days.push({date,code,min:Math.round(min),max:Math.round(max),rain:inRange(rain,0,100)?Math.round(rain):null});
  }
  return { temperature:Math.round(current.temperature_2m),code:current.weather_code,night:current.is_day === 0,days };
}

export function savedWeather(raw) {
  const place = location(raw?.place);
  if (!place) return null;
  const {weather:w, at} = raw;
  if (!w || !degrees(w.temperature) || !isCode(w.code) || !Number.isSafeInteger(at) || at < 1 ||
    !Array.isArray(w.days) || w.days.length !== 3 || !w.days.every(d => d &&
      typeof d.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(d.date) && Number.isFinite(Date.parse(d.date)) &&
      degrees(d.min) && degrees(d.max) && isCode(d.code) && (d.rain === null || inRange(d.rain,0,100)))) {
    return {place,weather:null,at:0};
  }
  return {place,weather:w,at};
}

async function request(endpoint, params, signal) {
  const url = new URL(endpoint);
  url.search = new URLSearchParams(params).toString();
  const response = await fetch(url, {credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal});
  if (!response.ok) throw Error('Meteo non disponibile.');
  return response.json();
}

export async function search(city, signal) {
  const name = city.trim();
  if (name.length < 2 || name.length > 64) return [];
  const raw = await request('https://geocoding-api.open-meteo.com/v1/search',
    {name,count:5,language:'it',format:'json'}, signal);
  return (raw.results || []).slice(0,5).map(r => location({
    ...r,area:[short(r.admin1),short(r.country)].filter(Boolean).join(', '),
  })).filter(Boolean);
}
export async function forecast(place, signal) {
  const { latitude,longitude } = location(place);
  const raw = await request('https://api.open-meteo.com/v1/forecast', {
    latitude,longitude,current:'temperature_2m,weather_code,is_day',
    daily:'weather_code,temperature_2m_min,temperature_2m_max,precipitation_probability_max',
    timezone:'auto',forecast_days:3,
  },signal);
  const weather = normalize(raw);
  if (!weather) throw Error('Previsioni incomplete.');
  return weather;
}
export function sky(code, night = false) {
  if (code === 0) return [night ? 'moon':'sun','Sereno'];
  if (code === 1 || code === 2) return ['partly',code === 1 ? 'Poco nuvoloso' : 'Nubi sparse'];
  if (code === 3) return ['cloud','Coperto'];
  if (code === 45 || code === 48) return ['fog','Nebbia'];
  if (code >= 95) return ['storm','Temporali'];
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return ['snow','Neve'];
  if (code >= 51 && code <= 57) return ['rain','Pioviggine'];
  if (code >= 61 && code <= 82) return ['rain',code >= 80 ? 'Rovesci':'Pioggia'];
  return ['cloud','Condizioni variabili'];
}
