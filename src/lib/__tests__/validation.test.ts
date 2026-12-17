/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  describeSkipped,
  labelFromFileName,
  makeUniqueLabel,
  normalizeLabel,
  parseItemInput,
  validateItemLabel,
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

describe('image labels', () => {
  test('labelFromFileName strips extension and separators', () => {
    assert.equal(labelFromFileName('my_cool-photo.PNG', 'Image 1'), 'my cool photo');
    assert.equal(labelFromFileName(null, 'Image 1'), 'Image 1');
    assert.equal(labelFromFileName('___.jpg', 'Image 2'), 'Image 2');
    assert.equal(labelFromFileName('x'.repeat(60) + '.jpg', 'f').length, 40);
  });

  test('makeUniqueLabel appends a counter on clashes, within the length limit', () => {
    assert.equal(makeUniqueLabel('Cat', ['Dog']), 'Cat');
    assert.equal(makeUniqueLabel('cat ', ['Cat', 'Cat (2)']), 'cat (3)');
    const long = 'y'.repeat(40);
    const unique = makeUniqueLabel(long, [long]);
    assert.equal(unique.length <= 40, true);
    assert.ok(unique.endsWith(' (2)'));
  });
});
