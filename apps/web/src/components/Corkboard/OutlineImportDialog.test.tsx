import {fireEvent, render, screen, within} from '@testing-library/react';
import {describe, expect, it, vi} from 'vitest';
import type {ChapterCard} from '../../entityTypes';
import {OutlineImportDialog} from './OutlineImportDialog';

const existing: ChapterCard = {
  id: 'card-1', projectId: 'p1', title: 'arrival', summary: '', status: 'planned', order: 0,
  plotPoints: [], createdAt: 0, updatedAt: 0
};
const OUTLINE = '# Part One\n\n## Arrival\n\nThey arrive.\n\n- The gate: Shut.\n\nMissing: a name\n\n## Heist\n\n- Plan\n- Run\n';

const open = () => {
  const onImport = vi.fn();
  render(<OutlineImportDialog existingCards={[existing]} onImport={onImport} onClose={vi.fn()} />);
  return onImport;
};
const paste = (value: string) => fireEvent.change(screen.getByRole('textbox', {name: 'Outline'}), {target: {value}});

describe('OutlineImportDialog', () => {
  it('previews the cards, leaves out one already on the board, and adds the chosen ones', () => {
    const onImport = open();
    expect(screen.getByRole('button', {name: 'Add cards'})).toBeDisabled();
    paste(OUTLINE);
    expect(screen.getByRole('status')).toHaveTextContent('Found 2 cards and 3 beats.');

    const list = screen.getByRole('list', {name: 'Cards to import'});
    const [arrival, heist] = within(list).getAllByRole('checkbox');
    expect(arrival).not.toBeChecked();
    expect(heist).toBeChecked();
    expect(within(list).getByText(/already on the board/)).toBeInTheDocument();
    expect(within(list).getByText('Missing: a name')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', {name: 'Add 1 card'}));
    expect(onImport.mock.calls[0]![0].map((card: {title: string}) => card.title)).toEqual(['Heist']);
    fireEvent.click(arrival!);
    fireEvent.click(screen.getByRole('button', {name: 'Add 2 cards'}));
    expect(onImport.mock.calls[1]![0]).toHaveLength(2);
  });

  it('reads another heading level as chapters, and explains when there are none', () => {
    open();
    paste(OUTLINE);
    fireEvent.change(screen.getByRole('combobox', {name: 'Chapters are'}), {target: {value: '1'}});
    expect(screen.getByRole('status')).toHaveTextContent('Found 1 card and 2 beats.');
    paste('Only a thought');
    expect(screen.getByRole('status')).toHaveTextContent('No chapters found.');
    expect(screen.getByRole('button', {name: 'Add cards'})).toBeDisabled();
  });

  it('opens a file', async () => {
    open();
    fireEvent.change(screen.getByLabelText('Outline file'), {
      target: {files: [new File([OUTLINE], 'outline.md', {type: 'text/markdown'})]}
    });
    expect(await screen.findByText('Found 2 cards and 3 beats.')).toBeInTheDocument();
  });
});
