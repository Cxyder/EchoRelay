// Read the subset of Hunspell used for common noun, adjective and verb endings.
// Single-step suffixes only. Ignore continuation classes, prefixes and long
// clitics. Conditions may contain letters, a dot or a letter class.
function shortEndings(aff) {
  const groups = new Map();
  for (const line of aff.split(/\r?\n/)) {
    const [type, flag, strip, add, condition] = line.trim().split(/\s+/);
    if (type !== 'SFX' || !condition || !/^(?:0|[a-zàèéìòù]{1,4})$/u.test(strip) ||
        !/^(?:0|[a-zàèéìòù]{1,3})$/u.test(add) ||
        !/^(?:[.a-zàèéìòù]|\[\^?[a-zàèéìòù]+\]){1,12}$/u.test(condition)) continue;
    if (!groups.has(flag)) groups.set(flag, []);
    groups.get(flag).push({ remove: strip === '0' ? '' : strip,
      append: add === '0' ? '' : add, match: new RegExp(condition + '$', 'u') });
  }
  return groups;
}

export function headwords(dic, aff = '') {
  const endings = shortEndings(aff);
  const words = new Set();
  for (const line of dic.split(/\r?\n/)) {
    const [base, flags = ''] = line.normalize('NFC').split(/\s+/, 1)[0].split('/', 2);
    if (!/^[a-zàèìòùé]+$/u.test(base)) continue;
    words.add(base);
    for (const flag of flags) {
      for (const { remove, append, match } of endings.get(flag) ?? []) {
        if (base.endsWith(remove) && match.test(base)) {
          words.add(base.slice(0, base.length - remove.length) + append);
        }
      }
    }
  }
  return words;
}
