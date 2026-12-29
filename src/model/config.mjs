import { readFileSync } from 'node:fs';
import { Vocabulary } from './words.mjs';

export const loadWords = () => new Vocabulary(JSON.parse(readFileSync(new URL('../../vocabulary.json', import.meta.url))));
export function configuration(env) {
  const skill = env.ALEXA_SKILL_ID?.trim();
  if (!/^amzn1\.ask\.skill\.[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(skill ?? '')) {
    throw Error('Set ALEXA_SKILL_ID to your custom skill ID');
  }
  return {
    skill, word: env.TRIAL_WORD?.trim() || null, mode: env.TRIAL_MODE ?? 'passive', minutes: Number(env.TRIAL_MINUTES ?? '480'),
    localContext: env.RELAY_CONTEXT === '1',
    filename: env.DB_PATH || './echorelay.sqlite',
  };
}
