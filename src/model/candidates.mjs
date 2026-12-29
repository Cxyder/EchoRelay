// No hand-written ASR fixes. Every proposed edit requires a model decision.
const alphabet = 'abcdefghijklmnopqrstuvwxyzàèéìòù';
const protectedWords = new Set((
  'non no mai né senza nessuno nessuna niente nulla più meno solo zero uno una due tre quattro cinque sei ' +
  'sette otto nove dieci cento mille prima dopo alle ore euro minuti secondi oggi ieri domani il lo la gli le un ' +
  'mio mia miei mie tuo tua tuoi tue suo sua suoi sue loro nostro nostra nostri nostre vostro vostra vostri vostre ' +
  'a e o di da al del in nel sul si con per tra fra su hai che come cosa dove quale quali quando perché'
).split(' '));

function nearby(key, words) {
  if (words.has(key)) return [key];
  if (key.length < 7) return [];
  const found = new Set();
  const offer = w => { if (words.has(w)) found.add(w); };
  for (let i = 0; i <= key.length; i++) {
    const before = key.slice(0, i);
    const after = key.slice(i);
    if (after) offer(before + after.slice(1));
    if (after.length > 1) offer(before + after[1] + after[0] + after.slice(2));
    for (const letter of alphabet) {
      offer(before + letter + after);
      if (after) offer(before + letter + after.slice(1));
    }
  }
  return [...found];
}

// A real word can still be the wrong word. Consider a single internal
// vowel change as a lower-priority alternative, never a global substitution.
function vowelNeighbours(key, words) {
  const found = [];
  for (let i = 1; i < key.length - 1; i++) {
    if (!'aeiou'.includes(key[i])) continue;
    for (const vowel of 'aeiou') {
      const candidate = key.slice(0, i) + vowel + key.slice(i + 1);
      if (candidate !== key && words.has(candidate) && !protectedWords.has(candidate)) found.push(candidate);
    }
  }
  return found;
}

export function alternatives(raw, words) {
  const tokens = [...raw.matchAll(/[\p{L}\p{M}\p{N}]+/gu)];
  if (tokens.length < 5) return { kind: 'short' };
  const options = [];
  for (let start = 0; start < tokens.length; start++) {
    const from = tokens[start].index;
    // A single vowel is often a real word. Only consider it as the start
    // of three fragments on an exact join, with at least one unknown part.
    if (/^[aeiou]$/.test(tokens[start][0]) && tokens[start + 2]) {
      const mid = tokens[start + 1][0];
      const last = tokens[start + 2];
      const to = last.index + last[0].length;
      const span = raw.slice(from, to);
      const word = span.replaceAll(' ', '');
      if (/^[aeiou] [a-zàèéìòù]{2,} [a-zàèéìòù]{2,}$/u.test(span) && word.length >= 6 &&
          !protectedWords.has(mid) && !protectedWords.has(last[0]) && !protectedWords.has(word) &&
          (!words.has(mid) || !words.has(last[0])) && words.has(word)) {
        options.push({ from, to, span, word, rank: 2 });
      }
      continue;
    }
    for (let stop = start; stop < Math.min(start + 3, tokens.length); stop++) {
      const current = tokens[stop];
      if (!/^[a-zàèéìòù]{2,}$/u.test(current[0]) || protectedWords.has(current[0])) break;
      const to = current.index + current[0].length;
      const span = raw.slice(from, to);
      if (!/^[a-zàèéìòù ]+$/u.test(span)) break;
      const key = span.replaceAll(' ', '');
      if (key.length < 5 || key.length > 24) continue;
      const split = stop > start;
      if (!split) {
        for (const word of vowelNeighbours(key, words)) {
          options.push({ from, to, span, word, rank: -1 });
        }
        if (words.has(key)) continue;
      }
      // An Italian surface form can be absent while the corresponding plural
      // is listed. Offer the literal join too, without inventing any letters.
      if (split && key.length >= 7 && !words.has(key) && /[oae]$/.test(key)) {
        const plural = key.slice(0, -1) + (key.endsWith('a') ? 'e' : 'i');
        if (words.has(plural)) options.push({ from, to, span, word: key, rank: 1 });
      }
      for (const word of nearby(key, words)) {
        if (protectedWords.has(word) || word === span) continue;
        options.push({ from, to, span, word, rank: word === key ? 2 : Number(split) });
      }
    }
  }
  options.sort((a, b) => b.rank - a.rank || b.word.length - a.word.length);
  // Splits take precedence. Cap alternatives to keep CPU prompt evaluation short.
  const choices = [];
  for (const { from, to, word, span, rank } of options) {
    if (rank <= 0 && options[0].rank > 0) break;
    const text = raw.slice(0, from) + word + raw.slice(to);
    if (!choices.some(c => c.text === text)) choices.push({ span, word, text });
    if (choices.length === 2) break;
  }
  return choices.length ? { kind: 'choices', choices } : { kind: 'no-candidate' };
}
