import {fireEvent, render, screen, waitFor, within} from '@testing-library/react';
import {useState} from 'react';
import {describe, expect, it, vi} from 'vitest';
import type {ChapterCard} from '../../entityTypes';
import {useWorkspaceCorkboard} from '../../hooks/useWorkspaceCorkboard';
import {WorkspaceCorkboardModal} from '../Workspace/WorkspaceCorkboardModal';

const makeCards = (titles: string[]): ChapterCard[] => titles.map((title, order) => ({
  id: `card-${order + 1}`, projectId: 'p1', title, summary: '', status: 'planned', order,
  plotPoints: order === 0
    ? ['First', 'Second', 'Third'].map((beat, index) => ({
        id: beat, chapterCardId: 'card-1', title: beat, notes: `${beat} notes`, order: index, createdAt: 0, updatedAt: 0
      }))
    : [],
  createdAt: 0, updatedAt: 0
}));
let stored: ChapterCard[] = [];
vi.mock('../../services/storage', () => ({
  getChapterCardsByProjectId: vi.fn(async () => structuredClone(stored)),
  saveChapterCards: vi.fn(async () => {})
}));

const Harness = () => {
  const corkboard = useWorkspaceCorkboard('p1');
  const [isOpen, setOpen] = useState(true);
  return (
    <>
      <button type='button' onClick={() => setOpen(true)}>Reopen</button>
      <WorkspaceCorkboardModal
        isOpen={isOpen} corkboard={corkboard} documents={[]} onClose={() => setOpen(false)}
        onOpenScratchpad={vi.fn()} onCurrentSceneAction={vi.fn()} onCreateLinkedScene={vi.fn()}
        creatingLinkedSceneCardId={null}
      />
    </>
  );
};

const open = async (titles: string[]) => {
  stored = makeCards(titles);
  render(<Harness />);
  await screen.findByDisplayValue('Second');
};
const section = (title: string) => screen.getByDisplayValue(title).closest('section')!;
const beats = (title: string) =>
  within(section(title)).queryAllByPlaceholderText('Beat or turning point').map((input) => (input as HTMLInputElement).value);
const moveSecondTo = (cardId: string) => {
  fireEvent.click(within(section('Arrival')).getAllByRole('button', {name: 'Move to card…'})[1]!);
  const select = screen.getByRole('combobox', {name: 'Move to'});
  expect(select).toHaveFocus();
  fireEvent.change(select, {target: {value: cardId}});
  fireEvent.click(screen.getByRole('button', {name: 'Move'}));
};

describe('moving a beat to another card', () => {
  it('lists the other cards, moves the beat, and undoes the move', async () => {
    await open(['Arrival', '', 'Escape']);
    fireEvent.click(screen.getAllByRole('button', {name: 'Move to card…'})[0]!);
    expect(within(screen.getByRole('combobox', {name: 'Move to'})).getAllByRole('option').map((option) => option.textContent))
      .toEqual(['Choose a card', '2. Untitled chapter', '3. Escape']);
    expect(screen.getByRole('button', {name: 'Move'})).toBeDisabled();
    fireEvent.click(screen.getByRole('button', {name: 'Cancel'}));
    expect(screen.getAllByRole('button', {name: 'Move to card…'})[0]).toHaveFocus();

    moveSecondTo('card-3');
    expect(beats('Arrival')).toEqual(['First', 'Third']);
    expect(beats('Escape')).toEqual(['Second']);
    expect(within(section('Escape')).getByDisplayValue('Second notes')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('“Second” moved to card 3, Escape.');

    const undo = screen.getByRole('button', {name: 'Undo'});
    expect(undo).toHaveFocus();
    fireEvent.click(undo);
    expect(beats('Arrival')).toEqual(['First', 'Second', 'Third']);
    expect(beats('Escape')).toEqual([]);
    expect(screen.getByRole('status')).toHaveTextContent('“Second” is back on card 1, Arrival.');

    fireEvent.click(screen.getByRole('button', {name: 'Dismiss'}));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(screen.getByRole('status')).toHaveFocus();
  });

  it('drops the notice when the beat is deleted or the dialog closes', async () => {
    await open(['Arrival', 'Escape']);
    moveSecondTo('card-2');
    const beat = screen.getByDisplayValue('Second').parentElement!;
    fireEvent.click(within(beat).getByRole('button', {name: 'Delete'}));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();

    fireEvent.click(within(section('Arrival')).getAllByRole('button', {name: 'Move to card…'})[0]!);
    fireEvent.change(screen.getByRole('combobox', {name: 'Move to'}), {target: {value: 'card-2'}});
    fireEvent.click(screen.getByRole('button', {name: 'Move'}));
    expect(screen.getByRole('button', {name: 'Undo'})).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', {name: 'Done'}));
    fireEvent.click(screen.getByRole('button', {name: 'Reopen'}));
    await waitFor(() => expect(screen.getByRole('status')).toBeEmptyDOMElement());
  });

  it('is hidden when the board has one card', async () => {
    await open(['Arrival']);
    expect(screen.queryByRole('button', {name: 'Move to card…'})).not.toBeInTheDocument();
  });
});
