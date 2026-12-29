import { alternatives } from './candidates.mjs';

export const phraseLimit = 128;
export const modelBudget = 4800;

// One turn, no transcript history. The model may select a numbered candidate
// but never return text to be spoken, executed or substituted directly.
export function reviewer({ words, choose }) {
  let active = false;
  async function review(raw, { deadline = Infinity, timeout = modelBudget } = {}) {
    if (typeof raw !== 'string' || !raw.trim()) return { kind: 'missing' };
    if (Array.from(raw).length > phraseLimit) return { kind: 'long' };
    if (/[\p{C}]/u.test(raw)) return { kind: 'invalid' };
    const generated = alternatives(raw, words);
    if (!generated.choices) return { kind: generated.kind };
    if (active) return { kind: 'busy' };
    const budget = Math.floor(Math.min(timeout, deadline - performance.now()));
    if (budget <= 0) return { kind: 'timeout' };
    active = true;
    const abort = new AbortController();
    const timer = setTimeout(() => abort.abort(), budget);
    try {
      const rows = [raw, ...generated.choices.map(option => option.text)];
      const selection = await choose(rows, abort.signal);
      if (abort.signal.aborted) return { kind: 'timeout' };
      if (!Number.isInteger(selection) || selection < 0 || selection >= rows.length) return { kind: 'invalid' };
      if (selection === 0) return { kind: 'retained' };
      const { span, word, text } = generated.choices[selection - 1];
      return { kind: 'suggested', span, word, text };
    } catch {
      return { kind: abort.signal.aborted ? 'timeout' : 'unavailable' };
    } finally {
      clearTimeout(timer);
      active = false;
    }
  }
  return { review };
}
