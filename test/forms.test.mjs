import test from 'node:test';
import assert from 'node:assert/strict';
import { headwords } from '../src/model/italian.mjs';
import { alternatives } from '../src/model/candidates.mjs';

test('short suffixes expand only the corresponding dictionary flags and conditions', () => {
  const forms = headwords('3\nrosso/o\nparlare/A\nverde/o',
    'SFX o Y 2\nSFX o o a o\nSFX o o i o\nSFX A are o [^i]are\nPFX o 0 super .');
  assert.deepEqual([...forms], ['rosso', 'rossa', 'rossi', 'parlare', 'parlo', 'verde']);
});

test('a condition, strip, invalid rule or continuation cannot manufacture arbitrary terms', () => {
  const forms = headwords('1\nfreddo/x', [
    'SFX x a e .', 'SFX x o i [^d]o', 'SFX x o a/B o', 'SFX x o ella o',
    'SFX x o d (.+)+', 'SFX x o a [do]o',
  ].join('\n'));
  assert.deepEqual([...forms], ['freddo', 'fredda']);
});

test('literal join can use plural evidence without changing the user’s letters', () => {
  const out = alternatives('dove posso acquistare un qua derno per la scuola', new Set(['quaderni']));
  assert.equal(out.choices[0].word, 'quaderno');
  assert.equal(out.choices[0].span, 'qua derno');
});

test('a lone initial vowel requires an exact three-part join and an unfamiliar fragment', () => {
  const words = new Set(['ospedale', 'agenda', 'erano', 'esempio', 'arco', 'casa', 'mare', 'ecasamare']);
  for (const [span, expected] of [['o spe dale', 'ospedale'], ['a gen da', null],
    ['e sem pio', 'esempio'], ['e casa mare', null], ['a rco', null], ['o, spe dale', null]]) {
    const out = alternatives('mostrami la parola ' + span + ' in italiano', words);
    assert.equal(out.choices?.find(option => option.span === span)?.word ?? null, expected);
  }
});
