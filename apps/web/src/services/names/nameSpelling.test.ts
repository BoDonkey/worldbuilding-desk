import {describe, expect, it} from 'vitest';
import {CONTINUITY_CORPUS} from '../../fixtures/continuityCorpus';
import {misspellingDistance, suggestSpellings} from './nameSpelling';

describe('misspellingDistance', () => {
  it.each([
    ['Kaelan', 'Kaelen', 1],
    ['Kaelne', 'Kaelen', 1],
    ['Kaelan Voss', 'Kaelen Voss', 1],
    ['Theodorick', 'Theoderic', 2],
    ["Vor'koht", "Vor'koth", 1],
    ["Kaelan's", 'Kaelen', 1],
    ['Кирилл', 'Кирил', 1],
    // Accents, punctuation, and a leading "the" alone.
    ['Zoe', 'Zoë', 0],
    ['the Ember-Archive', 'Ember Archive', 0]
  ])('%s looks like %s', (left, right, distance) => {
    expect(misspellingDistance(left, right)).toBe(distance);
    expect(misspellingDistance(right, left)).toBe(distance);
  });

  it.each([
    ['kaelen', 'Kaelen'],
    ['Mara', 'Sara'],
    ['Mara', 'Marra'],
    ['Kaelen', 'Maelin'],
    ['North Gate', 'South Gate'],
    ['Mira Voss', 'Mira Moss'],
    ['Vossen', 'Vossens'],
    ['Sector15', 'Sector16'],
    ['Kaelen', 'Kaelen Voss'],
    ['ハナコ', 'バナコ'],
    ['', 'Kaelen']
  ])('%s does not look like %s', (left, right) => {
    expect(misspellingDistance(left, right)).toBeNull();
    expect(misspellingDistance(right, left)).toBeNull();
  });
});

describe('suggestSpellings', () => {
  const kaelen = {id: 'kaelen', name: 'Kaelen Voss', type: 'character' as const};

  it("compares one word with each word of a character's name", () => {
    expect(suggestSpellings('Kaelan', [kaelen])).toEqual([
      {recordId: 'kaelen', recordName: 'Kaelen Voss', correction: 'Kaelen'}
    ]);
    expect(suggestSpellings('Kaelan', [{...kaelen, type: 'entity'}])).toEqual([]);
  });

  it('matches an alias and names its record', () => {
    expect(suggestSpellings('Nightjarr', [kaelen, {...kaelen, name: 'Nightjar'}])).toEqual([
      {recordId: 'kaelen', recordName: 'Kaelen Voss', correction: 'Nightjar'}
    ]);
  });

  it('keeps only the closest records', () => {
    const names = ['Theodoric', 'Theodorio', 'Theodorous'].map((name) => ({id: name, name, type: 'character' as const}));
    expect(suggestSpellings('Theodorix', names).map((entry) => entry.recordId)).toEqual(['Theodoric', 'Theodorio']);
  });

  it('leaves out a leading "The", which the text already has', () => {
    expect(suggestSpellings('Ember Archeve', [{id: 'a', name: 'The Ember Archive', type: 'entity'}])[0]?.correction).toBe(
      'Ember Archive'
    );
  });

  it('confuses no two records in the continuity corpus', () => {
    const pairs = CONTINUITY_CORPUS.flatMap(({entities}) =>
      entities.flatMap((entity, index) =>
        entities
          .slice(index + 1)
          .filter((other) => misspellingDistance(entity.name, other.name) !== null)
          .map((other) => `${entity.name} / ${other.name}`)
      )
    );
    expect(pairs).toEqual([]);
  });
});
