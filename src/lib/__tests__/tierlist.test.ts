/// <reference types="node" />
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  addItems,
  addTier,
  createTierList,
  findContainer,
  moveItem,
  moveTier,
  recolorTier,
  referencedImages,
  removeItem,
  removeTier,
  renameItem,
  renameList,
  renameTier,
  repairTierList,
  resetPlacements,
  setItemImage,
  setTags,
  setCover,
  filterByTag,
  tagCounts,
} from '../tierlist.ts';
import { type TierList, UNRANKED } from '../types.ts';

function sample(): TierList {
  return createTierList({ title: '  Snacks  ', itemLabels: ['Chips', 'Cookies', 'Popcorn'], now: 1000 });
}

/** Every item must live in exactly one container. */
function assertConsistent(list: TierList) {
  const all = [...list.unrankedIds, ...list.tiers.flatMap((t) => t.itemIds)];
  assert.equal(new Set(all).size, all.length, 'no duplicate placements');
  assert.deepEqual([...all].sort(), Object.keys(list.items).sort(), 'every item placed once');
}

const idOf = (list: TierList, label: string) => Object.values(list.items).find((i) => i.label === label)!.id;

describe('createTierList', () => {
  test('creates default tiers and unranked items with unique ids', () => {
    const list = sample();
    assert.equal(list.title, 'Snacks');
    assert.deepEqual(list.tiers.map((t) => t.label), ['S', 'A', 'B', 'C', 'D']);
    assert.equal(list.unrankedIds.length, 3);
    const ids = [list.id, ...list.tiers.map((t) => t.id), ...list.unrankedIds];
    assert.equal(new Set(ids).size, ids.length);
    assertConsistent(list);
  });
});

describe('moveItem', () => {
  test('moves from unranked into a tier and between tiers', () => {
    let list = sample();
    const chips = idOf(list, 'Chips');
    const [s, a] = list.tiers;
    list = moveItem(list, chips, s.id);
    assert.equal(findContainer(list, chips), s.id);
    list = moveItem(list, chips, a.id);
    assert.equal(findContainer(list, chips), a.id);
    assert.deepEqual(list.tiers[0].itemIds, []);
    assertConsistent(list);
  });

  test('inserts at an index and reorders within a container', () => {
    let list = sample();
    const s = list.tiers[0].id;
    const [chips, cookies, popcorn] = ['Chips', 'Cookies', 'Popcorn'].map((l) => idOf(list, l));
    list = moveItem(list, chips, s);
    list = moveItem(list, cookies, s);
    list = moveItem(list, popcorn, s, 0);
    assert.deepEqual(list.tiers[0].itemIds, [popcorn, chips, cookies]);
    list = moveItem(list, popcorn, s, 2);
    assert.deepEqual(list.tiers[0].itemIds, [chips, cookies, popcorn]);
    assertConsistent(list);
  });

  test('returns the same object for a no-op or unknown target', () => {
    const list = sample();
    const chips = idOf(list, 'Chips');
    assert.equal(moveItem(list, chips, UNRANKED, 0), list);
    assert.equal(moveItem(list, chips, 'tier_missing'), list);
    assert.equal(moveItem(list, 'item_missing', UNRANKED), list);
  });

  test('bumps updatedAt on change', () => {
    const list = sample();
    const moved = moveItem(list, idOf(list, 'Chips'), list.tiers[0].id);
    assert.ok(moved.updatedAt > list.updatedAt);
  });
});

describe('tiers', () => {
  test('add, rename, recolor, reorder', () => {
    let list = addTier(sample(), ' F ');
    assert.equal(list.tiers.length, 6);
    const f = list.tiers[5];
    assert.equal(f.label, 'F');
    list = renameTier(list, f.id, 'Nope');
    list = recolorTier(list, f.id, '#CED4DA');
    list = moveTier(list, f.id, -1);
    assert.equal(list.tiers[4].label, 'Nope');
    assert.equal(list.tiers[4].color, '#CED4DA');
    assert.equal(moveTier(list, list.tiers[0].id, -1), list, 'cannot move above the top');
  });

  test('removing a tier sends its items to unranked', () => {
    let list = sample();
    const chips = idOf(list, 'Chips');
    const s = list.tiers[0].id;
    list = moveItem(list, chips, s);
    list = removeTier(list, s);
    assert.equal(list.tiers.length, 4);
    assert.equal(list.unrankedIds[0], chips);
    assertConsistent(list);
  });
});

describe('items and list', () => {
  test('add, rename, remove items', () => {
    let list = addItems(sample(), ['Nachos']);
    const nachos = idOf(list, 'Nachos');
    list = moveItem(list, nachos, list.tiers[1].id);
    list = renameItem(list, nachos, '  Loaded   nachos ');
    assert.equal(list.items[nachos].label, 'Loaded nachos');
    list = removeItem(list, nachos);
    assert.equal(list.items[nachos], undefined);
    assert.deepEqual(list.tiers[1].itemIds, []);
    assertConsistent(list);
  });

  test('rename list ignores blanks; reset returns everything to unranked', () => {
    let list = sample();
    assert.equal(renameList(list, '   '), list);
    list = renameList(list, 'Late-night snacks');
    assert.equal(list.title, 'Late-night snacks');
    list = moveItem(list, idOf(list, 'Chips'), list.tiers[0].id);
    list = resetPlacements(list);
    assert.equal(list.unrankedIds.length, 3);
    assert.ok(list.tiers.every((t) => t.itemIds.length === 0));
  });
});

describe('repairTierList', () => {
  test('rejects garbage', () => {
    assert.equal(repairTierList(null), null);
    assert.equal(repairTierList({ title: 'no id' }), null);
  });

  test('fixes dangling, duplicate, and orphaned ids', () => {
    const repaired = repairTierList({
      id: 'list_1',
      title: 'Fixed',
      items: { a: { label: 'A' }, b: { label: 'B' }, c: { label: 'C' }, bad: { nope: 1 } },
      tiers: [
        { id: 't1', label: 'S', color: '#FF7A7A', itemIds: ['a', 'ghost', 'a'] },
        { id: 't1', label: 'dup', color: '#FF7A7A', itemIds: [] },
        { id: 't2', label: 'A', color: 'red', itemIds: ['b'] },
      ],
      unrankedIds: ['b'],
      createdAt: 5,
    });
    if (!repaired) throw new Error('expected a repaired list');
    assert.deepEqual(repaired.tiers.map((t) => t.id), ['t1', 't2']);
    assert.deepEqual(repaired.tiers[0].itemIds, ['a']);
    assert.deepEqual(repaired.tiers[1].itemIds, ['b']);
    assert.match(repaired.tiers[1].color, /^#[0-9A-F]{6}$/i);
    assert.deepEqual(repaired.unrankedIds, ['c']);
    assert.equal(repaired.updatedAt, 5);
    assertConsistent(repaired);
  });
});

describe('images', () => {
  test('items can carry an image file name and fall back to label-only', () => {
    let list = addItems(sample(), [{ label: 'Cat', image: 'img_abc.jpg' }, 'Dog']);
    const cat = idOf(list, 'Cat');
    const dog = idOf(list, 'Dog');
    assert.equal(list.items[cat].image, 'img_abc.jpg');
    assert.equal(list.items[dog].image, undefined);
    assert.deepEqual([...referencedImages([list])], ['img_abc.jpg']);

    list = setItemImage(list, dog, 'img_dog.png');
    list = setItemImage(list, cat, undefined);
    assert.equal('image' in list.items[cat], false, 'removed image leaves a plain item');
    assert.deepEqual([...referencedImages([list])], ['img_dog.png']);
    assert.equal(setItemImage(list, dog, 'img_dog.png'), list, 'no-op returns same list');
    assertConsistent(list);
  });

  test('repair keeps safe image names and drops unsafe ones', () => {
    const repaired = repairTierList({
      id: 'l',
      items: {
        a: { label: 'A', image: 'img_a.webp' },
        b: { label: 'B', image: '../../etc/passwd' },
        c: { label: 'C', image: 42 },
      },
      tiers: [],
      unrankedIds: ['a', 'b', 'c'],
    });
    if (!repaired) throw new Error('expected a repaired list');
    assert.equal(repaired.items.a.image, 'img_a.webp');
    assert.equal(repaired.items.b.image, undefined);
    assert.equal(repaired.items.c.image, undefined);
  });
});

describe('tags', () => {
  test('createTierList and setTags store normalized unique tags', () => {
    let list = createTierList({ title: 'Films', itemLabels: ['A'], tags: ['#Films', 'films', '#2024'], now: 1 });
    assert.deepEqual(list.tags, ['films', '2024']);
    list = setTags(list, ['#séries']);
    assert.deepEqual(list.tags, ['séries']);
    assert.equal(setTags(list, ['séries']), list, 'no-op returns same list');
  });

  test('repairTierList gives old lists an empty tag array and cleans bad tags', () => {
    const old = repairTierList({ id: 'l', title: 'Old', tiers: [], unrankedIds: [], items: {} });
    assert.deepEqual(old?.tags, []);
    const messy = repairTierList({ id: 'l', title: 'X', tags: ['#A', 42, 'a', ''] });
    assert.deepEqual(messy?.tags, ['a']);
  });

  test('tagCounts and filterByTag', () => {
    const a = createTierList({ title: 'A', itemLabels: ['x'], tags: ['films', 'top'] });
    const b = createTierList({ title: 'B', itemLabels: ['x'], tags: ['films'] });
    const c = createTierList({ title: 'C', itemLabels: ['x'] });
    assert.deepEqual(tagCounts([a, b, c]), [
      { tag: 'films', count: 2 },
      { tag: 'top', count: 1 },
    ]);
    assert.deepEqual(filterByTag([a, b, c], 'films').map((l) => l.title), ['A', 'B']);
    assert.equal(filterByTag([a, b, c], null).length, 3);
  });
});

describe('cover', () => {
  test('setCover sets, replaces and removes the cover', () => {
    let list = createTierList({ title: 'C', itemLabels: ['x'], cover: 'img_a.jpg', now: 1 });
    assert.equal(list.cover, 'img_a.jpg');
    list = setCover(list, 'img_b.png');
    assert.equal(list.cover, 'img_b.png');
    assert.equal(setCover(list, 'img_b.png'), list, 'no-op returns same list');
    list = setCover(list, undefined);
    assert.equal('cover' in list, false);
  });

  test('referencedImages includes covers so their files are kept, and freed once removed', () => {
    const list = createTierList({ title: 'C', itemLabels: [{ label: 'x', image: 'img_item.jpg' }], cover: 'img_cover.jpg' });
    assert.deepEqual([...referencedImages([list])].sort(), ['img_cover.jpg', 'img_item.jpg']);
    assert.deepEqual([...referencedImages([setCover(list, undefined)])], ['img_item.jpg']);
  });

  test('repairTierList keeps a valid cover and drops unsafe ones', () => {
    assert.equal(repairTierList({ id: 'l', title: 'X', cover: 'img_c.webp' })?.cover, 'img_c.webp');
    assert.equal(repairTierList({ id: 'l', title: 'X', cover: '../etc/passwd' })?.cover, undefined);
    assert.equal(repairTierList({ id: 'l', title: 'X' })?.cover, undefined);
  });
});
