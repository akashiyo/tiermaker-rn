/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  describeSkipped,
  normalizeLabel,
  normalizeTag,
  parseItemInput,
  parseTags,
  sanitizeTags,
  validateItemLabel,
  validateTag,
  validateTierLabel,
  validateTitle,
} from '../validation.ts';

describe('validation', () => {
  test('normalizeLabel trims and collapses whitespace', () => {
    assert.equal(normalizeLabel('  Big \n  Mac  '), 'Big Mac');
  });

  test('validateTitle', () => {
    assert.ok(validateTitle('   '));
    assert.equal(validateTitle(' Movies '), null);
    assert.ok(validateTitle('x'.repeat(61)));
  });

  test('duplicate detection ignores case, spacing and accents', () => {
    assert.ok(validateItemLabel('  CAFÉ ', ['cafe']));
    assert.equal(validateItemLabel('Cafe', ['Café'], 'Café'), null, 'renaming to itself is fine');
    assert.ok(validateTierLabel('s', ['S', 'A']));
    assert.equal(validateTierLabel('S+', ['S', 'A']), null);
  });

  test('parseItemInput skips blanks, duplicates and long names', () => {
    const parsed = parseItemInput('Apple\n\n apple \nBanana\nPear\n' + 'x'.repeat(41), ['pear']);
    assert.deepEqual(parsed.labels, ['Apple', 'Banana']);
    assert.deepEqual(parsed.duplicates, ['apple', 'Pear']);
    assert.equal(parsed.tooLong.length, 1);
    assert.equal(describeSkipped(parsed), 'Seront ignorés : 2 doublons, 1 de plus de 40 caractères.');
    assert.equal(describeSkipped(parseItemInput('A\nB')), null);
  });

  test('parseItemInput enforces the item limit', () => {
    const existing = Array.from({ length: 199 }, (_, i) => `Item ${i}`);
    const parsed = parseItemInput('New 1\nNew 2', existing);
    assert.deepEqual(parsed.labels, ['New 1']);
    assert.deepEqual(parsed.overLimit, ['New 2']);
  });
});

describe('tags', () => {
  test('normalizeTag strips #, lowercases, keeps accents and joins words', () => {
    assert.equal(normalizeTag('  #Jeux Vidéo! '), 'jeux-vidéo');
    assert.equal(normalizeTag('##2024'), '2024');
    assert.equal(normalizeTag('#  '), '');
    assert.equal(normalizeTag('a -- b'), 'a-b');
  });

  test('parseTags splits on #, commas and semicolons', () => {
    assert.deepEqual(parseTags('#films, #Séries 2024;#'), ['films', 'séries-2024']);
  });

  test('validateTag rejects empty, too long, duplicate and over-limit tags', () => {
    assert.equal(validateTag('#films', []), null);
    assert.ok(validateTag('#', []));
    assert.ok(validateTag('x'.repeat(25), []));
    assert.ok(validateTag('#Cafe', ['café']), 'duplicates ignore case and accents');
    const ten = Array.from({ length: 10 }, (_, i) => `t${i}`);
    assert.ok(validateTag('#new', ten));
  });

  test('sanitizeTags normalizes, de-duplicates and caps', () => {
    assert.deepEqual(sanitizeTags(['#Films', 'films', ' ', 'séries']), ['films', 'séries']);
    assert.equal(sanitizeTags(Array.from({ length: 15 }, (_, i) => `t${i}`)).length, 10);
  });
});
