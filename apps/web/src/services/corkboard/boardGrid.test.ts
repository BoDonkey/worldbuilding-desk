import {describe, expect, it} from 'vitest';
import type {ChapterCard, PlotPoint} from '../../entityTypes';
import {buildBoardGrid, cellDescription, cellText, gridGroups} from './boardGrid';
import {buildFilterOptions, type BoardRecord} from './boardLinks';

const record = (id: string, group: string): BoardRecord => ({id, label: id, name: id, group, isCharacter: group === 'Characters', names: [id]});
const point = (title: string, patch: Partial<PlotPoint>): PlotPoint =>
  ({id: title, chapterCardId: 'c', title, order: 0, createdAt: 0, updatedAt: 0, ...patch});
const card = (id: string, patch: Partial<ChapterCard>): ChapterCard =>
  ({id, projectId: 'p', title: id, summary: '', status: 'planned', order: 0, plotPoints: [], createdAt: 0, updatedAt: 0, ...patch});

const records = [record('Leo', 'Characters'), record('Sera', 'Characters'), record('Vault', 'Places')];
const cards = [
  card('one', {viewpointEntityId: 'Sera', tags: ['clue 10'], plotPoints: [
    point('The lock', {entityIds: ['Sera', 'Vault'], tags: ['clue 2']}), point('', {entityIds: ['Sera']})
  ]}),
  card('two', {}),
  card('three', {entityIds: ['Sera', 'Leo', 'deleted'], tags: ['clue 2']})
];
const options = buildFilterOptions(cards, records);
const grid = (group: string) => {
  const {columns, rows} = buildBoardGrid(cards, options, group);
  return [columns.map((column) => column.label), ...rows.map((row) => row.cells.map((cell) => cell && cellText(cell)))];
};

describe('the Corkboard grid', () => {
  it('has every chapter in board order, with a gap where an item is absent', () => {
    expect(grid('Characters')).toEqual([['Sera', 'Leo'], ['POV 2', null], [null, null], ['Card', 'Card']]);
    expect(grid('Tags')).toEqual([['clue 2', 'clue 10'], ['1', 'Card'], [null, null], ['Card', null]]);
  });

  it('says in words what a cell holds, and names the beats', () => {
    const cell = buildBoardGrid(cards, options, 'Characters').rows[0]!.cells[0]!;
    expect(cellDescription(cell)).toBe('viewpoint, in 2 beats');
    expect(cell.beatTitles).toEqual(['The lock', 'Untitled beat']);
    expect(cellDescription(buildBoardGrid(cards, options, 'Places').rows[0]!.cells[0]!)).toBe('in 1 beat');
  });

  it('offers the groups in use, without a separate one for viewpoint', () => {
    expect(gridGroups(options)).toEqual(['Characters', 'Places', 'Tags']);
  });
});
