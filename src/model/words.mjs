// Deliberately keep spaces. "Dio ramo" is an explicit alias, not a rule
// that removes spaces or edits words inside an arbitrary sentence.
export function normalize(text) {
  return String(text ?? '').normalize('NFC').trim().toLocaleLowerCase('it-IT').replace(/\s+/gu, ' ');
}

export class Vocabulary {
  #terms = new Map();
  #byId = new Map();

  constructor(entries) {
    if (!Array.isArray(entries) || !entries.length) throw Error('Empty vocabulary');
    for (const { id, name, aliases } of entries) {
      if (typeof id !== 'string' || !/^[a-z][a-z0-9_]{0,47}$/.test(id) || this.#byId.has(id)) {
        throw Error('Invalid or duplicate vocabulary ID');
      }
      if (!Array.isArray(aliases)) throw Error('Aliases must be an array');
      const entry = { id, name, aliases };
      this.#byId.set(id, entry);
      for (const value of [name, ...aliases]) {
        if (typeof value !== 'string' || value.length > 60 || !/^[\p{L}][\p{L} '’-]*$/u.test(value)) {
          throw Error('Use Italian words for slot names and aliases');
        }
        const key = normalize(value);
        if (this.#terms.has(key)) throw Error('Duplicate word or alias: ' + key);
        this.#terms.set(key, entry);
      }
    }
  }

  word(id) {
    if (!id) return null;
    const word = this.#byId.get(id);
    if (!word) throw Error('TRIAL_WORD must be an ID from vocabulary.json');
    return word;
  }

  toSlotValues() {
    return [...this.#byId.values()].map(({ id, name, aliases }) => ({
      id, name: { value: name, ...(aliases.length ? { synonyms: aliases } : {}) },
    }));
  }

  // This is the slot supplied by Alexa, never a microphone recording.
  resolve(slot) {
    const raw = typeof slot?.value === 'string' ? slot.value : '';
    if (!normalize(raw)) return { raw, kind: 'missing' };
    const exact = this.#terms.get(normalize(raw));
    const resolutions = slot.resolutions?.resolutionsPerAuthority ?? [];
    const ids = new Set();
    for (const result of resolutions) {
      if (result.status?.code !== 'ER_SUCCESS_MATCH') continue;
      for (const candidate of result.values ?? []) {
        ids.add(candidate.value?.id ?? '');
      }
    }
    if (ids.size > 1 || (exact && ids.size && !ids.has(exact.id))) {
      return { raw, kind: 'ambiguous' };
    }
    const resolved = this.#byId.get([...ids][0]);
    const entry = exact ?? resolved;
    if (!entry) return { raw, kind: 'unknown' };
    const kind = !exact ? 'entity' : normalize(entry.name) === normalize(raw) ? 'literal' : 'alias';
    return { raw, kind, name: entry.name, id: entry.id, entityMatched: !!resolved };
  }
}

export function hear(intent, vocabulary) {
  if (['WordIntent', 'MeaningIntent'].includes(intent.name)) return vocabulary.resolve(intent.slots?.termine);
  if (intent.name === 'QuestionIntent') {
    const raw = intent.slots?.frase?.value;
    // SearchQuery is the control condition. Do not repair free text silently.
    return typeof raw === 'string' && raw.trim() ? { raw, kind: 'free' } : { raw: '', kind: 'missing' };
  }
  return null;
}
