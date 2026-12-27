// @vitest-environment jsdom
import {act, cleanup, renderHook, waitFor} from '@testing-library/react';
import {afterEach, describe, expect, it, vi} from 'vitest';
import type {ChapterCard} from '../entityTypes';
import {saveChapterCards} from '../services/storage';
import {useWorkspaceCorkboard} from './useWorkspaceCorkboard';

const stored: ChapterCard[] = ['Arrival', 'Heist', 'Escape'].map((title, order) => ({
  id: title.toLowerCase(),
  projectId: 'p1',
  title,
  summary: '',
  status: 'planned',
  order,
  plotPoints: ['One', 'Two', 'Three'].map((pointTitle, pointOrder) => ({
    id: `${title}-${pointTitle}`.toLowerCase(),
    chapterCardId: title.toLowerCase(),
    title: pointTitle,
    order: pointOrder,
    createdAt: 0,
    updatedAt: 0
  })),
  createdAt: 0,
  updatedAt: 0
}));

vi.mock('../services/storage', () => ({
  getChapterCardsByProjectId: vi.fn(async () => structuredClone(stored)),
  saveChapterCards: vi.fn(async () => {})
}));

// Unmounting cancels a pending autosave, so it cannot land in the next test.
afterEach(cleanup);

describe('useWorkspaceCorkboard moves', () => {
  it('adds a card above or below another, or at the end (4.122)', async () => {
    const {result} = renderHook(() => useWorkspaceCorkboard('p1'));
    await waitFor(() => expect(result.current.corkboardCards).toHaveLength(3));

    act(() => {
      result.current.createCorkboardCard({title: 'Above'}, {cardId: 'heist', side: 'above'});
      result.current.createCorkboardCard({title: 'Below'}, {cardId: 'heist', side: 'below'});
      result.current.createCorkboardCard({title: 'End'});
    });
    expect(result.current.corkboardCards.map((card) => card.title)).toEqual(['Arrival', 'Above', 'Heist', 'Below', 'Escape', 'End']);
    expect(result.current.corkboardCards.map((card) => card.order)).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('moves a card and a plot point, and the move survives normalizing', async () => {
    const {result} = renderHook(() => useWorkspaceCorkboard('p1'));
    await waitFor(() => expect(result.current.corkboardCards).toHaveLength(3));

    act(() => result.current.moveCorkboardCard('escape', -1));
    expect(result.current.corkboardCards.map((card) => card.title)).toEqual(['Arrival', 'Escape', 'Heist']);
    expect(result.current.corkboardCards.map((card) => card.order)).toEqual([0, 1, 2]);

    act(() => {
      result.current.moveCorkboardCard('heist', -1);
      result.current.moveCorkboardCard('heist', -1);
    });
    expect(result.current.corkboardCards.map((card) => card.title)).toEqual(['Heist', 'Arrival', 'Escape']);

    act(() => result.current.moveCorkboardPlotPoint('arrival', 'arrival-three', -1));
    expect(result.current.corkboardCards[1]!.plotPoints.map((point) => point.title)).toEqual(['One', 'Three', 'Two']);
  });
});

describe('useWorkspaceCorkboard moving a plot point to another card', () => {
  const load = async () => {
    vi.mocked(saveChapterCards).mockClear();
    const {result} = renderHook(() => useWorkspaceCorkboard('p1'));
    await waitFor(() => expect(result.current.corkboardCards).toHaveLength(3));
    const titles = (index: number) => result.current.corkboardCards[index]!.plotPoints.map((point) => point.title);
    return {result, titles};
  };

  it('appends it to the other card, keeps its identity, and renumbers both', async () => {
    const {result, titles} = await load();
    act(() => result.current.moveCorkboardPlotPointToCard('arrival', 'arrival-two', 'escape'));

    expect(titles(0)).toEqual(['One', 'Three']);
    expect(titles(2)).toEqual(['One', 'Two', 'Three', 'Two']);
    expect(result.current.corkboardCards[0]!.plotPoints.map((point) => point.order)).toEqual([0, 1]);
    expect(result.current.corkboardCards[2]!.plotPoints.map((point) => point.order)).toEqual([0, 1, 2, 3]);
    expect(result.current.corkboardCards[2]!.plotPoints[3]).toMatchObject({
      id: 'arrival-two', chapterCardId: 'escape', createdAt: 0
    });
  });

  it('returns it to a given position', async () => {
    const {result, titles} = await load();
    act(() => result.current.moveCorkboardPlotPointToCard('arrival', 'arrival-two', 'escape'));
    act(() => result.current.moveCorkboardPlotPointToCard('escape', 'arrival-two', 'arrival', 1));
    expect(titles(0)).toEqual(['One', 'Two', 'Three']);
    expect(titles(2)).toEqual(['One', 'Two', 'Three']);
  });

  it('changes nothing when the beat or the target card is missing', async () => {
    const {result} = await load();
    const before = result.current.corkboardCards.map((card) => card.plotPoints);
    act(() => {
      result.current.moveCorkboardPlotPointToCard('arrival', 'gone', 'escape');
      result.current.moveCorkboardPlotPointToCard('arrival', 'arrival-two', 'gone');
      result.current.moveCorkboardPlotPointToCard('arrival', 'arrival-two', 'arrival');
    });
    expect(result.current.corkboardCards.map((card) => card.plotPoints)).toEqual(before);
  });

  it('saves both cards in one call, and keeps the beat on one card when the save fails', async () => {
    const {result, titles} = await load();
    vi.mocked(saveChapterCards).mockRejectedValueOnce(new Error('disk full'));
    act(() => result.current.moveCorkboardPlotPointToCard('arrival', 'arrival-two', 'escape'));
    await waitFor(() => expect(result.current.corkboardStatus).toBe('error'));

    expect(saveChapterCards).toHaveBeenCalledTimes(1);
    expect(vi.mocked(saveChapterCards).mock.calls[0]![0].map((card) => card.id)).toEqual(['arrival', 'heist', 'escape']);
    expect(titles(0)).toEqual(['One', 'Three']);
    expect(titles(2)).toEqual(['One', 'Two', 'Three', 'Two']);
  });

  it('stores the whole move when another card field is saved immediately', async () => {
    const {result} = await load();
    act(() => result.current.moveCorkboardPlotPointToCard('arrival', 'arrival-two', 'escape'));
    await act(() => result.current.updateCorkboardCard('arrival', {sceneIds: ['s1']}, {persistImmediately: true}));

    const saved = vi.mocked(saveChapterCards).mock.calls[0]![0];
    expect(saved.flatMap((card) => card.plotPoints).filter((point) => point.id === 'arrival-two'))
      .toEqual([expect.objectContaining({chapterCardId: 'escape'})]);
    expect(saved[0]).toMatchObject({id: 'arrival', sceneIds: ['s1']});
  });
});

describe('useWorkspaceCorkboard autosave', () => {
  const lastSaved = () => vi.mocked(saveChapterCards).mock.calls.at(-1)!;
  const load = async () => {
    vi.mocked(saveChapterCards).mockReset().mockResolvedValue(undefined);
    const hook = renderHook(({projectId}) => useWorkspaceCorkboard(projectId), {initialProps: {projectId: 'p1' as string | null}});
    await waitFor(() => expect(hook.result.current.corkboardStatus).toBe('saved'));
    return hook;
  };

  it('keeps and saves an edit made while an earlier save is running', async () => {
    const {result} = await load();
    let finish = () => {};
    vi.mocked(saveChapterCards).mockImplementationOnce(() => new Promise((resolve) => { finish = () => resolve(); }));
    act(() => void result.current.updateCorkboardCard('arrival', {summary: 'First'}));
    await waitFor(() => expect(saveChapterCards).toHaveBeenCalledTimes(1));

    act(() => {
      void result.current.updateCorkboardCard('arrival', {summary: 'First, then more'});
      result.current.deleteCorkboardCard('escape');
    });
    await act(async () => finish());
    expect(result.current.corkboardCards[0]!.summary).toBe('First, then more');

    await waitFor(() => expect(saveChapterCards).toHaveBeenCalledTimes(2));
    expect(lastSaved()[0].map((card) => card.id)).toEqual(['arrival', 'heist']);
    expect(lastSaved()[0][0]!.summary).toBe('First, then more');
    expect(lastSaved()[1]).toEqual(['escape']);
    await waitFor(() => expect(result.current.corkboardStatus).toBe('saved'));
  });

  it('saves a waiting edit when the screen closes', async () => {
    const {result, unmount} = await load();
    act(() => {
      void result.current.updateCorkboardCard('arrival', {summary: 'Last words'});
      result.current.deleteCorkboardCard('escape');
    });
    unmount();
    expect(saveChapterCards).toHaveBeenCalledTimes(1);
    expect(lastSaved()[0][0]!.summary).toBe('Last words');
    expect(lastSaved()[1]).toEqual(['escape']);
  });

  it('saves a waiting edit when the project changes, and nothing when there is no edit', async () => {
    const {result, rerender, unmount} = await load();
    act(() => void result.current.updateCorkboardCard('arrival', {summary: 'Last words'}));
    rerender({projectId: null});
    expect(saveChapterCards).toHaveBeenCalledTimes(1);
    expect(lastSaved()[0][0]!.summary).toBe('Last words');
    unmount();
    expect(saveChapterCards).toHaveBeenCalledTimes(1);
  });
});
