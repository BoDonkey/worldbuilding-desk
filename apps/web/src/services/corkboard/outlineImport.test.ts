import {describe, expect, it} from 'vitest';
import {parseOutline} from './outlineImport';

const LAYOUT = `# Layout

- Notes about the file: not a card.

# Part 1: What is missing

## A. Fix first

1. **Something.** Not a beat.

# Part 2: The cards

## Act I

### Card 1. Chapter One: The Warehouse
**Status:** Draft. **Scene:** 01 - Chapter One

**Summary:** Tue Dec 8. POV Mara. Turn: she refuses the *easy* answer.

[PLANT 1] The ritual is staged wrong  
Two sets of symbols: cut at different depths.

Leo refuses *(proposed)*  
He asks one question first.

**Missing:** Beat 2 is not in the draft.

### Card 2. The Bright Batch
**Status:** Planned

**Summary:** Tue Dec 15.

**Missing:** Nothing noted.

---

# Part 3: Gaps

- **No outline import.** All of it has to be typed.
`;

describe('parseOutline', () => {
  it('reads numbered cards and leaves the rest of the document alone', () => {
    const {cards, level, levels} = parseOutline(LAYOUT);
    expect(level).toBe(3);
    expect(levels).toEqual([{level: 1, count: 4}, {level: 2, count: 2}, {level: 3, count: 2}]);
    expect(cards).toEqual([
      {
        title: 'Chapter One: The Warehouse',
        summary: 'Tue Dec 8. POV Mara. Turn: she refuses the easy answer.',
        status: 'draft',
        beats: [
          {title: '[PLANT 1] The ritual is staged wrong', notes: 'Two sets of symbols: cut at different depths.'},
          {title: 'Leo refuses (proposed)', notes: 'He asks one question first.'}
        ],
        leftOut: ['Scene: 01 - Chapter One', 'Missing: Beat 2 is not in the draft.']
      },
      {
        title: 'The Bright Batch', summary: 'Tue Dec 15.', status: 'planned', beats: [],
        leftOut: ['Missing: Nothing noted.']
      }
    ]);
  });

  it('reads bulleted beats, nested bullets, wrapped lines, and an unlabelled summary', () => {
    const {cards} = parseOutline([
      '## Chapter 1: Arrival', '', 'The caravan reaches', 'the city.', '',
      '- **The gate:** It is shut.', '  - Mara knows why', '- Ambush: three riders', '  and a dog', '- They run', '',
      '## Chapter 2: Heist', '', '1. Plan it', '2) Do it'
    ].join('\r\n'));
    expect(cards).toMatchObject([
      {
        title: 'Chapter 1: Arrival',
        summary: 'The caravan reaches the city.',
        beats: [
          {title: 'The gate', notes: 'It is shut.\n- Mara knows why'},
          {title: 'Ambush', notes: 'three riders and a dog'},
          {title: 'They run', notes: ''}
        ]
      },
      {title: 'Chapter 2: Heist', summary: '', beats: [{title: 'Plan it'}, {title: 'Do it'}]}
    ]);
  });

  it('reads deeper headings as beats, and lets the author choose the card level', () => {
    const text = '# Book\n\n## Arrival\n\nThey arrive.\n\n### The gate\n\nShut.\n\n- Guarded\n\n### The wall\n\n## Heist\n';
    const {cards, level} = parseOutline(text);
    expect(level).toBe(2);
    expect(cards).toMatchObject([
      {title: 'Arrival', summary: 'They arrive.', beats: [{title: 'The gate', notes: 'Shut.\n- Guarded'}, {title: 'The wall', notes: ''}]},
      {title: 'Heist', beats: []}
    ]);
    expect(parseOutline(text, 3).cards.map((card) => card.title)).toEqual(['The gate', 'The wall']);
    expect(parseOutline(text, 6).level).toBe(2);
    expect(parseOutline('# Act I\n## Arrival\n# Act II\n## Heist').cards.map((card) => card.title)).toEqual(['Arrival', 'Heist']);
  });

  it('reads plain text with numbered chapter lines, and finds nothing without them', () => {
    const {cards} = parseOutline('Chapter 1\n\nThey arrive.\n\nCard 2\n\nThey leave.');
    expect(cards.map((card) => [card.title, card.summary])).toEqual([['Chapter 1', 'They arrive.'], ['Card 2', 'They leave.']]);
    expect(parseOutline('Just some thoughts.\n\nMore of them.')).toEqual({cards: [], levels: [], level: null});
    expect(parseOutline('').cards).toEqual([]);
  });

  it('lists tables as left out, and keeps marks that are not Markdown', () => {
    const {cards} = parseOutline('# Chapter 1\n\nSummary: 3 * 4 and snake_case stay.\n\n| a | b |\n|---|---|\n\n\\[PLANT\\] A door');
    expect(cards[0]).toMatchObject({
      summary: '3 * 4 and snake_case stay.',
      beats: [{title: '[PLANT] A door', notes: ''}],
      leftOut: ['| a | b |', '|---|---|']
    });
  });

  it('reads statuses', () => {
    const status = (value: string) => parseOutline(`# Chapter 1\nStatus: ${value}`).cards[0]!.status;
    expect(['Planned', 'Revision draft', 'Written', 'Done', 'Not written', ''].map(status))
      .toEqual(['planned', 'draft', 'written', 'written', 'planned', 'planned']);
  });

  it('reads When for cards and beats, in the outline\'s own words', () => {
    const {cards} = parseOutline(`## Card 1. The Door
**Status:** Draft. **When:** Tue Dec 8, after 5 p.m. **Scene:** 01 - The Door

**Summary:** She is late.

The lock is open
**When:** that night.
Someone has been here.

- **A second key:** Hidden.
  - When: ten years earlier
  - Tam knows.
- The date is wrong

## Card 2. The Ford
When: Wed Dec 9

Summary: They cross.

### Ambush
Date: dawn
Three riders.

## Card 3. After
Summary: It ends.

The lamp goes out

When: midnight
`);
    expect(cards[0]).toEqual({
      title: 'The Door', when: 'Tue Dec 8, after 5 p.m.', summary: 'She is late.', status: 'draft',
      beats: [
        {title: 'The lock is open', when: 'that night', notes: 'Someone has been here.'},
        {title: 'A second key', when: 'ten years earlier', notes: 'Hidden.\n- Tam knows.'},
        {title: 'The date is wrong', notes: ''}
      ],
      leftOut: ['Scene: 01 - The Door']
    });
    expect(cards[1]).toMatchObject({
      when: 'Wed Dec 9', summary: 'They cross.', beats: [{title: 'Ambush', when: 'dawn', notes: 'Three riders.'}]
    });
    expect(cards[2]!.when).toBeUndefined();
    expect(cards[2]!.beats).toEqual([{title: 'The lamp goes out', when: 'midnight', notes: ''}]);
  });

  it('reads When in the same block as the status and summary', () => {
    const {cards} = parseOutline('## Card 1. A\nStatus: Planned\nWhen: Mon\nScene: 02\n\n## Card 2. B\nSummary: It rains.\nWhen: Tue\n');
    expect(cards.map((card) => [card.when, card.summary, card.beats, card.leftOut])).toEqual([
      ['Mon', '', [], ['Scene: 02']], ['Tue', 'It rains.', [], []]
    ]);
  });

  it('gives When to a beat that has a title and no notes', () => {
    const {cards} = parseOutline('## Card 1. A\nSummary: It rains.\n\nThe lamp goes out\nWhen: midnight\n\n## Card 2. B\nShe is late.\nWhen: Tue\n');
    expect(cards.map((card) => [card.when, card.summary, card.beats])).toEqual([
      [undefined, 'It rains.', [{title: 'The lamp goes out', when: 'midnight', notes: ''}]],
      ['Tue', 'She is late.', []]
    ]);
  });

  it('reads Tags for cards and for each way of writing a beat', () => {
    const {cards} = parseOutline(`## Card 1. A
Tags: Debt, #the key

Summary: It rains.

The lamp goes out
Tags: plant 1
When: midnight

The door is open
Someone was here.
Tags: plant 2; Debt.

- **A second key:** Hidden.
  - Tags: payoff 1

### Ambush
Tags: riders
Three of them.
`);
    expect(cards[0]!.tags).toEqual(['Debt', 'the key']);
    expect(cards[0]!.beats).toEqual([
      {title: 'The lamp goes out', when: 'midnight', notes: '', tags: ['plant 1']},
      {title: 'The door is open', notes: 'Someone was here.', tags: ['plant 2', 'Debt']},
      {title: 'A second key', notes: 'Hidden.', tags: ['payoff 1']},
      {title: 'Ambush', notes: 'Three of them.', tags: ['riders']}
    ]);
    expect(cards[0]!.leftOut).toEqual([]);
  });
});
