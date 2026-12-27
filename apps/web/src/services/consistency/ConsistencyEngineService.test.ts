import {describe, expect, it} from 'vitest';
import {readFileSync} from 'node:fs';
import {buildExtractedProposal} from './ConsistencyEngineService';
import type {ExtractProposalInput} from './types';

const baseInput = (
  text: string,
  knownEntities: ExtractProposalInput['knownEntities'] = [],
  source: ExtractProposalInput['source'] = 'workspace-save'
): ExtractProposalInput => ({
  projectId: 'project-1',
  text,
  source,
  knownEntities
});

const entityRefsFor = (
  text: string,
  knownEntities: ExtractProposalInput['knownEntities'] = [],
  source: ExtractProposalInput['source'] = 'workspace-save'
) =>
  buildExtractedProposal(baseInput(text, knownEntities, source), {
    id: 'proposal-1',
    createdAt: 1
  }).entities;

const surfacesFor = (
  text: string,
  knownEntities: ExtractProposalInput['knownEntities'] = [],
  source: ExtractProposalInput['source'] = 'workspace-save'
): string[] =>
  entityRefsFor(text, knownEntities, source).map((entity) => entity.surface);

describe('buildExtractedProposal', () => {
  it('suppresses ordinary capitalized sentence starts', () => {
    expect(surfacesFor('Three candles burned on the altar.')).not.toContain(
      'Three'
    );
    expect(
      surfacesFor('Three candles burned on the altar.', [], 'import')
    ).not.toContain('Three');
  });

  it('suppresses participial sentence starts before known names', () => {
    const surfaces = surfacesFor(
      'Reflecting on the battle, John closed the door.',
      [{id: 'character-1', name: 'John', type: 'character'}]
    );

    expect(surfaces).not.toContain('Reflecting');
    expect(surfaces).toContain('John');
    expect(
      surfacesFor('Reflecting on the battle, John closed the door.', [], 'import')
    ).not.toContain('Reflecting');
  });

  it('does not flag reflective sentence starts from imported prose', () => {
    const surfaces = surfacesFor(
      'Reflecting back, I wondered if I had overemphasized the proto-Nincendi aspects of my project. Perhaps highlighting the broader applications of my research would have been wiser. Nonetheless, I believed I addressed Dr. Harrison’s query effectively.'
    );

    expect(surfaces).not.toContain('Reflecting');
    expect(surfaces).not.toContain('Perhaps');
    expect(surfaces).not.toContain('Nonetheless');
    expect(surfaces).toContain('Dr. Harrison');
    expect(
      entityRefsFor(
        'Reflecting back, I wondered if I had overemphasized the proto-Nincendi aspects of my project. Perhaps highlighting the broader applications of my research would have been wiser. Nonetheless, I believed I addressed Dr. Harrison’s query effectively.'
      ).find((entity) => entity.surface === 'Dr. Harrison')?.detectionReason
    ).toBe('titled_name');
  });

  it('keeps unicode hyphenated titled names as one candidate', () => {
    const entities = entityRefsFor(
      'The reply from Dr. Müller-Sarkisian arrived after lunch.',
      [],
      'import'
    );
    const surfaces = entities.map((entity) => entity.surface);

    expect(surfaces).toContain('Dr. Müller-Sarkisian');
    expect(surfaces).not.toContain('Müller-Sarkisian');
    expect(surfaces).not.toContain('Sarkisian');
    expect(
      entities.find((entity) => entity.surface === 'Dr. Müller-Sarkisian')
        ?.detectionReason
    ).toBe('titled_name');
  });

  it('keeps lowercase particles inside multi-part proper names', () => {
    const surfaces = surfacesFor(
      'Garcia de Terra entered the archive before Garcia checked the lock.',
      [],
      'import'
    );

    expect(surfaces).toContain('Garcia de Terra');
  });

  it('keeps joined lowercase particles inside character names', () => {
    const entities = entityRefsFor(
      '"It\'s Garcia deTerra, Detective Moreland. If you\'re going to address me,"',
      [],
      'workspace-save'
    );
    const surfaces = entities.map((entity) => entity.surface);

    expect(surfaces).toContain('Garcia deTerra');
    expect(surfaces).toContain('Detective Moreland');
    expect(surfaces).not.toContain('Garcia');
    expect(
      entities.find((entity) => entity.surface === 'Garcia deTerra')
        ?.detectionReason
    ).toBe('multiword_proper_candidate');
  });

  it('keeps longer multiword proper names as one candidate', () => {
    const surfaces = surfacesFor(
      'Magical Substance Control Agency revised the case file.',
      [],
      'workspace-save'
    );

    expect(surfaces).toContain('Magical Substance Control Agency');
    expect(surfaces).not.toContain('Magical Substance Control');
  });

  it('treats detective titles as part of titled names', () => {
    const entities = entityRefsFor(
      'Detective Moreland waited near the loading bay.',
      [],
      'import'
    );
    const surfaces = entities.map((entity) => entity.surface);

    expect(surfaces).toContain('Detective Moreland');
    expect(surfaces).not.toContain('Moreland');
    expect(
      entities.find((entity) => entity.surface === 'Detective Moreland')
        ?.detectionReason
    ).toBe('titled_name');
  });

  it('resolves titled character mentions to existing untitled canon', () => {
    const entities = entityRefsFor(
      'Detective Garcia deTerra waited near the loading bay.',
      [{id: 'garcia', name: 'Garcia deTerra', type: 'entity'}],
      'workspace-save'
    );
    const mention = entities.find(
      (entity) => entity.surface === 'Detective Garcia deTerra'
    );

    expect(mention).toMatchObject({
      entityId: 'garcia',
      entityName: 'Garcia deTerra',
      detectionReason: 'known_entity'
    });
  });

  it('does not widen an unknown candidate to include a lowercase boundary word', () => {
    const surfaces = surfacesFor(
      "The overpowering smell of a clove cigarette that Johnson must have smoked just before the meeting lingered in my mind."
    );

    expect(surfaces).not.toContain('that Johnson');
    expect(surfaces).not.toContain('cigarette that Johnson');
  });

  it('is conservative with one-off multiword candidates during import', () => {
    const surfaces = surfacesFor(
      'The Internal Review took longer than expected. Mira entered the Ember Archive before dawn.',
      [],
      'import'
    );

    expect(surfaces).not.toContain('Internal Review');
    expect(surfaces).toContain('Ember Archive');
    expect(
      entityRefsFor(
        'The Internal Review took longer than expected. Mira entered the Ember Archive before dawn.',
        [],
        'import'
      ).find((entity) => entity.surface === 'Ember Archive')?.detectionReason
    ).toBe('leading_entity_cue');
  });

  it('suppresses normal sentence-start phrase fragments during import', () => {
    const surfaces = surfacesFor(
      'Typical Loa behavior was absent from the meeting. Despite Harlow arriving late, the committee continued.',
      [],
      'import'
    );

    expect(surfaces).not.toContain('Typical Loa');
    expect(surfaces).not.toContain('Despite Harlow');
  });

  it('suppresses common sentence-start words that otherwise highlight every instance', () => {
    const surfaces = surfacesFor(
      "Look at the notes again. Some of the conclusions don't apply. Whatever happened next was ordinary. I don't think the old look matters.",
      [],
      'import'
    );

    expect(surfaces).not.toContain('Look');
    expect(surfaces).not.toContain('Some');
    expect(surfaces).not.toContain("Don");
    expect(surfaces).not.toContain("Don't");
    expect(surfaces).not.toContain('Whatever');
  });

  it('does not mistake quoted predicates and ordinary titled nouns for names', () => {
    const fixturePaths = [
      '03-the-weighing-house.md',
      '04-sorrowsteel.md',
      '05-the-hollow-court.md'
    ];
    const surfaces = fixturePaths.flatMap((fileName) => {
      const chapter = readFileSync(
        new URL(
          `../../../../../fixtures/trust-dogfood/chapters/${fileName}`,
          import.meta.url
        ),
        'utf8'
      );
      return surfacesFor(chapter, [], 'import');
    });

    expect(surfaces).not.toEqual(
      expect.arrayContaining(['Scheduled', 'Watch', 'Done'])
    );
  });

  it('records repeated unknowns as the detection reason', () => {
    const entity = entityRefsFor(
      'Kaelor crossed the harbor. Kaelor returned before dawn.',
      [],
      'import'
    ).find((entry) => entry.surface === 'Kaelor');

    expect(entity?.detectionReason).toBe('repeated_unknown');
  });

  it('keeps common-list surnames when dialogue directly addresses them', () => {
    const entity = entityRefsFor(
      '"Garcia, get your head in the game!" Blatnor shouted. Garcia checked the seal.'
    ).find((entry) => entry.surface === 'Garcia');

    expect(entity?.detectionReason).toBe('direct_address_candidate');
  });

  it('does not turn verb complements into multiword item candidates', () => {
    const surfaces = surfacesFor(
      'The haze drew back like something alive. Warm hands wrap it carefully. She drank the Pale Draught and used the Emberglass Key.'
    );

    expect(surfaces).not.toContain('back like something');
    expect(surfaces).not.toContain('Warm');
    expect(surfaces).not.toContain('Wrap');
    expect(surfaces).toContain('Pale Draught');
    expect(surfaces).toContain('Emberglass Key');
  });

  it('keeps dogfood hazards quiet while retaining planted named candidates', () => {
    const chapter = readFileSync(
      new URL('../../../../../fixtures/trust-dogfood/chapters/01-the-salt-door.md', import.meta.url),
      'utf8'
    );
    const surfaces = surfacesFor(chapter, [], 'import');

    expect(surfaces).toEqual(
      expect.arrayContaining([
        'Sera Kestrel',
        'Salt Door',
        'The Cinder Compact',
        'Pale Draught',
        'Emberglass Key'
      ])
    );
    expect(surfaces).not.toEqual(
      expect.arrayContaining([
        "Don't rush the last ten steps",
        'Some of them',
        'back like something',
        'Warm',
        'Wrap',
        'Draught'
      ])
    );
  });

  it('surfaces the repeatedly named dogfood antagonist without promoting Ma', () => {
    const chapter = readFileSync(
      new URL('../../../../../fixtures/trust-dogfood/chapters/02-the-ledgerbound.md', import.meta.url),
      'utf8'
    );
    const entities = entityRefsFor(chapter, [], 'import');
    const surfaces = entities.map((entity) => entity.surface);

    expect(surfaces).toContain('Corvo Lash');
    expect(
      entities.find((entity) => entity.surface === 'Corvo Lash')?.detectionReason
    ).toBe('repeated_unknown');
    expect(surfaces).not.toContain('Ma');
  });

  it('carries place-list cues across conjoined one-word names', () => {
    const entities = entityRefsFor(
      "This place smells horrible. Why can't murders happen more often in Waltham or Newton where people don't crap in the streets?",
      [],
      'workspace-save'
    );

    expect(entities.map((entity) => entity.surface)).toEqual([
      'Waltham',
      'Newton'
    ]);
    expect(
      entities.find((entity) => entity.surface === 'Waltham')?.detectionReason
    ).toBe('leading_entity_cue');
    expect(
      entities.find((entity) => entity.surface === 'Newton')?.detectionReason
    ).toBe('leading_entity_cue');
  });

  it('uses common-English words as a demotion instead of a hard ban', () => {
    const noisySurfaces = surfacesFor(
      "Thanks, please review my Master's thesis. Harmony smiled politely.",
      [],
      'workspace-save'
    );

    expect(noisySurfaces).not.toContain('Thanks');
    expect(noisySurfaces).not.toContain("Master's");
    expect(noisySurfaces).not.toContain('Harmony');

    const placeCueSurfaces = surfacesFor(
      "This place smells horrible. Why can't murders happen more often in Waltham or Newton?",
      [],
      'workspace-save'
    );

    expect(placeCueSurfaces).toEqual(['Waltham', 'Newton']);
  });

  it('still resolves known canon names that are common English words', () => {
    const entities = entityRefsFor(
      'Harmony smiled politely before Harmony opened the archive.',
      [{id: 'character-harmony', name: 'Harmony', type: 'character'}],
      'workspace-save'
    );

    expect(entities.map((entity) => [entity.surface, entity.entityId])).toEqual([
      ['Harmony', 'character-harmony'],
      ['Harmony', 'character-harmony']
    ]);
  });

  it('keeps likely one-off character names without reopening generic sentence starts', () => {
    const entities = entityRefsFor(
      "Kael fought against the mad rabbit for his life. Zippy could feel depression coming on. It was Kaelor's fault.",
      [],
      'import'
    );
    const surfaces = entities.map((entity) => entity.surface);

    expect(surfaces).toContain('Kael');
    expect(surfaces).toContain('Zippy');
    expect(surfaces).toContain("Kaelor's");
    expect(
      entities.find((entity) => entity.surface === 'Kael')?.detectionReason
    ).toBe('character_context_candidate');
    expect(
      entities.find((entity) => entity.surface === 'Zippy')?.detectionReason
    ).toBe('character_context_candidate');
    expect(
      entities.find((entity) => entity.surface === "Kaelor's")
        ?.detectionReason
    ).toBe('character_context_candidate');
  });

  it('keeps one-off character names when the sentence opens with an emotional action', () => {
    const entities = entityRefsFor(
      'Kael hated the dungeon. All he wanted was to curl up with a good book.',
      [],
      'workspace-save'
    );

    expect(entities.map((entity) => entity.surface)).toContain('Kael');
    expect(
      entities.find((entity) => entity.surface === 'Kael')?.detectionReason
    ).toBe('character_context_candidate');
  });

  it('keeps one-off character names used in direct-address dialogue', () => {
    const entities = entityRefsFor(
      '"Kaelor, get your head in the game!" Blatnor shouted.',
      [],
      'workspace-autosave'
    );

    expect(entities.map((entity) => entity.surface)).toContain('Kaelor');
    expect(entities.map((entity) => entity.surface)).toContain('Blatnor');
    expect(
      entities.find((entity) => entity.surface === 'Kaelor')?.detectionReason
    ).toBe('direct_address_candidate');
  });

  it('treats one-off hyphenated nicknames as multi-part unknowns during workspace review', () => {
    const entities = entityRefsFor(
      'Lantern-Mira checked the Warrens gate alone.',
      [],
      'workspace-autosave'
    );

    expect(entities.map((entity) => entity.surface)).toContain('Lantern-Mira');
    expect(
      entities.find((entity) => entity.surface === 'Lantern-Mira')?.detectionReason
    ).toBe('multiword_proper_candidate');
  });

  it('leaves ordinary wording alone that only looks like a name (4.125)', () => {
    expect(surfacesFor('He turned away. “Anonymous call. Uniforms found the door open.”')).toEqual([]);
    expect(surfacesFor('Lines that drew a faint warmth from the floor.')).toEqual([]);
    expect(surfacesFor('The wound was old. Self-inflicted. He sat.')).toEqual([]);
    expect(surfacesFor('“Self-inflicted,” he said. “Self-inflicted, maybe.”')).toEqual([]);
  });

  it('still flags names that resemble ordinary wording (4.125)', () => {
    expect(surfacesFor('She grabbed the Glass Key.')).toContain('Glass Key');
    expect(surfacesFor('Red-Hand walked in. Ana-Lucia ran.')).toEqual(['Red-Hand', 'Ana-Lucia']);
    expect(surfacesFor('Peters found the door. Peters knocked.')).toContain('Peters');
    // The author's own action words keep finding lowercase objects.
    const cued = buildExtractedProposal({...baseInput('He quaffed emberwine.'), actionCues: ['quaffed']});
    expect(cued.entities.map((entity) => entity.surface)).toEqual(['emberwine']);
  });

  it('still links ordinary wording that is a World Bible record (4.125)', () => {
    const known: ExtractProposalInput['knownEntities'] = [
      {id: 'potion', name: 'Health Potion', type: 'entity'},
      {id: 'half-elf', name: 'Half-elf', type: 'entity'},
      {id: 'uniforms', name: 'Uniforms', type: 'entity'}
    ];
    expect(
      entityRefsFor('Bill drank a health potion. Half-elf guards came. Uniforms found him.', known)
        .map((entity) => entity.entityId)
        .filter(Boolean)
    ).toEqual(['potion', 'half-elf', 'uniforms']);
  });

  it('does not report an in-progress prefix of a known multiword entity', () => {
    const surfaces = surfacesFor(
      'Zippy could see the Ember Archiv from the road.',
      [{id: 'entity-1', name: 'Ember Archive', type: 'entity'}],
      'workspace-autosave'
    );

    expect(surfaces).toContain('Zippy');
    expect(surfaces).not.toContain('Ember Archiv');
  });

  it('does not treat ambiguous stat progression prose as a canon entity', () => {
    const surfaces = surfacesFor(
      'He felt his marrow burn with newfound strength.'
    );

    expect(surfaces).not.toContain('He');
    expect(surfaces).not.toContain('strength');
  });

  it('treats full names, hyphenated nicknames, and short aliases as known when provided', () => {
    const entities = entityRefsFor(
      'Mira Voss slipped into the Iron Warrens while Lantern-Mira checked the Warrens gate. Mira returned at dusk.',
      [
        {id: 'character-1', name: 'Mira Voss', type: 'character'},
        {id: 'character-1', name: 'Mira', type: 'character'},
        {id: 'character-1', name: 'Lantern-Mira', type: 'character'},
        {id: 'entity-1', name: 'Iron Warrens', type: 'entity'},
        {id: 'entity-1', name: 'Warrens', type: 'entity'}
      ],
      'workspace-autosave'
    );

    expect(
      entities.map((entity) => [entity.surface, entity.entityId, entity.detectionReason])
    ).toEqual([
      ['Mira Voss', 'character-1', 'known_entity'],
      ['Iron Warrens', 'entity-1', 'known_entity'],
      ['Lantern-Mira', 'character-1', 'known_entity'],
      ['Warrens', 'entity-1', 'known_entity'],
      ['Mira', 'character-1', 'known_entity']
    ]);
  });

  it('resolves article-equivalent canon names without proposing a duplicate', () => {
    const entities = entityRefsFor(
      'Sera waited beside the Salt Door.',
      [{id: 'salt-door', name: 'the Salt Door', type: 'entity'}],
      'workspace-autosave'
    );

    expect(entities.find((entity) => entity.surface === 'Salt Door')).toMatchObject({
      entityId: 'salt-door',
      entityName: 'the Salt Door',
      detectionReason: 'known_entity'
    });
  });

  it('does not mark linked exact-name character and world bible records as ambiguous', () => {
    const entities = entityRefsFor(
      '"Kaelor, get your head in the game!" Blatnor shouted. Kael thought to himself, "no."',
      [
        {id: 'entity-kael', name: 'Kael', type: 'entity'},
        {id: 'character-kael', name: 'Kael', type: 'character'}
      ],
      'workspace-autosave'
    );

    const kael = entities.find((entity) => entity.surface === 'Kael');

    expect(kael?.detectionReason).toBe('known_entity');
    expect(kael?.candidateEntities).toBeUndefined();
    expect(entities.map((entity) => entity.surface)).toEqual([
      'Kaelor',
      'Blatnor',
      'Kael'
    ]);
  });
});
