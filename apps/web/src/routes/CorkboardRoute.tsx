import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useLocation, useNavigate} from 'react-router';
import type {ChapterCardStatus, WritingDocument} from '../entityTypes';
import {useAppStore} from '../store/appStore';
import {useWorkspaceCorkboard} from '../hooks/useWorkspaceCorkboard';
import {PageHeader} from '../components/PageHeader';
import {ProjectScratchpadButton} from '../components/ProjectScratchpadButton';
import {useBeatMove} from '../hooks/useBeatMove';
import {useOutlineImport} from '../hooks/useOutlineImport';
import {useConfirmDialog} from '../hooks/useConfirmDialog';
import {useStoryDays} from '../hooks/useStoryDays';
import {useUnsavedBeats} from '../hooks/useUnsavedBeats';
import {useCorkboardRecords} from '../hooks/useCorkboardRecords';
import {useCollapsedPreference} from '../hooks/useCollapsedPreference';
import {useStoryDashboardData} from '../hooks/useStoryDashboardData';
import {useProgressionContinuityCandidates} from '../hooks/useProgressionContinuityCandidates';
import {StoryDashboard} from '../components/Corkboard/StoryDashboard';
import {BeatMoveNotice} from '../components/Corkboard/BeatMove';
import {CardBeats} from '../components/Corkboard/CardBeats';
import {BoardGrid} from '../components/Corkboard/BoardGrid';
import {BoardFilter} from '../components/Corkboard/BoardFilter';
import {CardLinksField, MentionSuggestions, ViewpointField} from '../components/Corkboard/BoardLinks';
import {ChapterCardSceneLinks} from '../components/Corkboard/ChapterCardSceneLinks';
import {StoryDays} from '../components/Corkboard/StoryDays';
import {OutlineImportDialog} from '../components/Corkboard/OutlineImportDialog';
import {CorkboardPlanningChat} from '../components/Corkboard/CorkboardPlanningChat';
import {
  boardTags, buildFilterOptions, filterCards, type UnlinkedMention
} from '../services/corkboard/boardLinks';
import {boardWordsLines, cardWordsDetail, cardWordsLine, parseTarget} from '../services/corkboard/wordCounts';
import {WHEN_MAX_CHARS} from '../services/corkboard/storyTime';
import {removeSceneLink, toggleSceneLink} from '../services/workspace/chapterCardSceneLinks';
import {canDraftScenes, isSceneDraftable} from '../services/sceneDraft/sceneDraft';
import {getProjectCapabilities} from '../projectMode';
import {useWorkspaceUiStore} from '../store/workspaceUiStore';
import styles from '../styles/CorkboardRoute.module.css';

const STATUS_LABELS: Record<ChapterCardStatus, string> = {
  planned: 'Planned',
  draft: 'Draft',
  written: 'Written'
};

const summarize = (value: string, limit = 140): string => {
  const normalized = value.replace(/\s+/g, ' ').trim();
  if (normalized.length <= limit) {
    return normalized;
  }
  return `${normalized.slice(0, limit).trim()}...`;
};

const getChapterRailStorageKey = (projectId: string) =>
  `wbd:corkboard:chapter-rail-collapsed:${projectId}`;

function CorkboardRoute() {
  const navigate = useNavigate();
  const location = useLocation();
  const activeProject = useAppStore((s) => s.activeProject);
  const projectSettings = useAppStore((s) => s.projectSettings);
  const {
    corkboardCards,
    corkboardStatus,
    corkboardLastSavedAt,
    corkboardPlotPointCount,
    createCorkboardCard,
    updateCorkboardCard,
    deleteCorkboardCard,
    moveCorkboardCard,
    addCorkboardPlotPoint,
    updateCorkboardPlotPoint,
    deleteCorkboardPlotPoint,
    moveCorkboardPlotPoint,
    moveCorkboardPlotPointToCard,
    importCorkboardCards,
    deleteCorkboardCards
  } = useWorkspaceCorkboard(activeProject?.id ?? null);
  const {noticeRef, moveSummary, moveBeat, undoMove, dismissMove} = useBeatMove(
    corkboardCards,
    moveCorkboardPlotPointToCard
  );
  const {requestConfirm, confirmDialog} = useConfirmDialog();
  const {reportUnsaved, hasUnsaved, guard} = useUnsavedBeats(requestConfirm);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const records = useCorkboardRecords(activeProject?.id ?? null);
  const [filterKeys, setFilterKeys] = useState<string[]>([]);
  const {
    collapsed: isChapterRailCollapsed,
    setCollapsed: setIsChapterRailCollapsed,
    toggle: handleToggleChapterRail
  } = useCollapsedPreference(activeProject ? getChapterRailStorageKey(activeProject.id) : null);
  const [view, setView] = useState<'planning' | 'grid' | 'days' | 'dashboard'>('planning');
  const {days: storyDays, saveDays} = useStoryDays(activeProject?.id ?? null);
  const [gridGroup, setGridGroup] = useState<string | null>(null);
  const {dashboard, documents, events, ruleset, status: dashboardStatus} = useStoryDashboardData({
    projectId: activeProject?.id ?? null,
    cards: corkboardCards,
    mechanicsEnabled: getProjectCapabilities(projectSettings).tracksStoryMechanics
  });
  const {candidates: progressionContinuityCandidates} = useProgressionContinuityCandidates({
    projectId: activeProject?.id ?? null,
    documents,
    events,
    ruleset
  });

  useEffect(() => {
    if (corkboardCards.length === 0) {
      setSelectedCardId(null);
      return;
    }
    setSelectedCardId((current) =>
      current && corkboardCards.some((card) => card.id === current)
        ? current
        : corkboardCards[0].id
    );
  }, [corkboardCards]);

  useEffect(() => {
    const state = location.state as {focusCardId?: string} | null;
    const focusCardId = state?.focusCardId;
    if (!focusCardId || corkboardStatus !== 'saved') return;
    const card = corkboardCards.find((entry) => entry.id === focusCardId);
    if (!card) return;
    setView('planning');
    setIsChapterRailCollapsed(false);
    setSelectedCardId(card.id);
    setFilterKeys([]);
    navigate(location.pathname, {replace: true, state: {}});
  }, [corkboardCards, corkboardStatus, location.pathname, location.state, navigate, setIsChapterRailCollapsed]);

  const selectedCard = useMemo(
    () => corkboardCards.find((card) => card.id === selectedCardId) ?? null,
    [corkboardCards, selectedCardId]
  );

  const titleRef = useRef<HTMLInputElement | null>(null);
  const newCardIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!selectedCard || selectedCard.id !== newCardIdRef.current) return;
    newCardIdRef.current = null;
    titleRef.current?.focus();
  }, [selectedCard]);

  const knownTags = useMemo(() => boardTags(corkboardCards), [corkboardCards]);
  const filterOptions = useMemo(() => buildFilterOptions(corkboardCards, records ?? []), [corkboardCards, records]);
  // An item removed from its last card can no longer be chosen, so it stops filtering.
  const activeFilter = filterKeys.filter((key) => filterOptions.some((option) => option.key === key));
  const shownCards = filterCards(corkboardCards, activeFilter);

  const handleLinkMentions = (mentions: UnlinkedMention[]) => {
    if (!selectedCard) return;
    const onCard = mentions.filter((mention) => mention.onCard).map((mention) => mention.record.id);
    if (onCard.length > 0) {
      updateCorkboardCard(selectedCard.id, {entityIds: [...(selectedCard.entityIds ?? []), ...onCard]});
    }
    for (const point of selectedCard.plotPoints) {
      const onBeat = mentions.filter((mention) => mention.beatIds.includes(point.id)).map((mention) => mention.record.id);
      if (onBeat.length === 0) continue;
      const entityIds = [...(point.entityIds ?? []), ...onBeat];
      updateCorkboardPlotPoint(selectedCard.id, point.id, {entityIds});
    }
  };

  // Scenes load after the cards; until then a linked card would look unlinked.
  const areWordsReady = dashboardStatus === 'ready';

  const statusLabel =
    corkboardStatus === 'loading'
      ? 'Loading corkboard...'
      : corkboardStatus === 'saving'
        ? 'Saving corkboard...'
        : corkboardStatus === 'error'
          ? 'Corkboard could not be saved.'
          : corkboardLastSavedAt
            ? `Corkboard saved at ${new Date(corkboardLastSavedAt).toLocaleTimeString()}`
            : 'Corkboard ready.';
  const isCorkboardLoading = corkboardStatus === 'loading';

  /** Adds a card and opens it with the cursor in its title. */
  const handleCreateCard = (beside?: {cardId: string; side: 'above' | 'below'}) => guard(() => {
    const cardId = createCorkboardCard(undefined, beside);
    if (!cardId) return;
    newCardIdRef.current = cardId;
    setSelectedCardId(cardId);
    // A new card has no links yet, so a filter would hide it.
    setFilterKeys([]);
  });

  const handleDeleteCard = (cardId: string, cardTitle: string) => {
    requestConfirm({
      title: `Delete "${cardTitle || 'this chapter card'}"?`,
      message: 'This chapter card and its plot points will be permanently removed.',
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: () => deleteCorkboardCard(cardId)
    });
  };

  const handleDeleteBeat = (cardId: string, pointId: string, pointTitle: string) => {
    requestConfirm({
      title: `Delete "${pointTitle || 'this plot point'}"?`,
      message: 'This plot point will be permanently removed.',
      confirmLabel: 'Delete',
      variant: 'danger',
      onConfirm: () => deleteCorkboardPlotPoint(cardId, pointId)
    });
  };

  const guardView = (next: typeof view) => {
    if (next !== view) guard(() => setView(next));
  };
  const openCardFromView = (cardId: string) => guard(() => {
    setSelectedCardId(cardId);
    setFilterKeys([]);
    setView('planning');
  });

  const handleSelectCard = (cardId: string) => {
    if (cardId !== selectedCard?.id) guard(() => setSelectedCardId(cardId));
  };

  const showImportedCard = useCallback((cardId: string) => {
    // Stay on this card while it has an unsaved beat; the import is listed either way.
    if (!hasUnsaved()) setSelectedCardId(cardId);
    setIsChapterRailCollapsed(false);
    setFilterKeys([]);
  }, [hasUnsaved, setIsChapterRailCollapsed]);
  const {isOutlineImportOpen, openOutlineImport, closeOutlineImport, importOutline} = useOutlineImport(
    activeProject?.id ?? null,
    {importCorkboardCards, deleteCorkboardCards},
    showImportedCard
  );

  const openScene = (sceneId: string) => navigate('/workspace', {state: {focusDocumentId: sceneId}});
  const handleOpenScene = (sceneId: string) => guard(() => openScene(sceneId));
  const requestSceneDraft = useWorkspaceUiStore((state) => state.requestSceneDraft);
  const handleDraftScene = (sceneId: string) => guard(() => {
    requestSceneDraft(sceneId);
    openScene(sceneId);
  });
  const canDraftScene = canDraftScenes(projectSettings?.aiSettings)
    ? (document: WritingDocument) => isSceneDraftable(document.content)
    : undefined;

  if (!activeProject) {
    return (
      <section className={styles.page}>
        <PageHeader
          eyebrow='Planning'
          title='Corkboard'
          description='Open or create a project first to plan story arcs and chapter beats.'
        />
      </section>
    );
  }

  return (
    <section className={styles.page}>
      <PageHeader
        eyebrow='Planning'
        title='Corkboard'
        description='Plan story arcs, chapters, and turning points without changing the writing workspace. The quick workspace modal uses these same cards.'
        actions={<ProjectScratchpadButton projectId={activeProject.id} />}
      />

      <div className={styles.utilityRow}>
        <div className={styles.viewSwitch} aria-label='Corkboard view'>
          <button
            type='button'
            className={view === 'planning' ? styles.viewSwitchActive : ''}
            aria-pressed={view === 'planning'}
            onClick={() => guardView('planning')}
          >
            Planning
          </button>
          <button
            type='button'
            className={view === 'grid' ? styles.viewSwitchActive : ''}
            aria-pressed={view === 'grid'}
            onClick={() => guardView('grid')}
          >
            Grid
          </button>
          <button
            type='button'
            className={view === 'days' ? styles.viewSwitchActive : ''}
            aria-pressed={view === 'days'}
            onClick={() => guardView('days')}
          >
            Story Days
          </button>
          <button
            type='button'
            className={view === 'dashboard' ? styles.viewSwitchActive : ''}
            aria-pressed={view === 'dashboard'}
            onClick={() => guardView('dashboard')}
          >
            Story Dashboard
          </button>
        </div>
        <div className={styles.utilityActions}>
          {view === 'planning' && corkboardCards.length > 0 && (
            <button
              type='button'
              onClick={handleToggleChapterRail}
            >
              {isChapterRailCollapsed ? 'Show Chapter Cards' : 'Hide Chapter Cards'}
            </button>
          )}
          {view === 'planning' && (
            <>
              <button type='button' onClick={openOutlineImport} disabled={isCorkboardLoading}>
                Import Outline
              </button>
              <button type='button' onClick={() => handleCreateCard()} disabled={isCorkboardLoading}>
                New Chapter Card
              </button>
            </>
          )}
        </div>
      </div>

      <div className={styles.metaRow}>
        {view === 'planning' ? (
          <>
            <span className={styles.countChip}>{corkboardCards.length} card{corkboardCards.length === 1 ? '' : 's'}</span>
            <span className={styles.countChip}>{corkboardPlotPointCount} beat{corkboardPlotPointCount === 1 ? '' : 's'}</span>
            {areWordsReady && boardWordsLines(corkboardCards, dashboard).map((line) => (
              <span key={line} className={styles.countChip}>{line}</span>
            ))}
            <span className={styles.status} role='status'>{statusLabel}</span>
          </>
        ) : (
          <span className={styles.status} role='status'>
            {view === 'grid'
              ? 'The grid shows what is linked on your cards and does not edit it.'
              : view === 'days'
                ? 'Story days are kept with this project and never move your chapters.'
                : 'Dashboard uses saved project data and does not edit it.'}
          </span>
        )}
      </div>

      {view === 'dashboard' ? (
        <StoryDashboard
          dashboard={dashboard}
          status={dashboardStatus}
          onOpenScene={handleOpenScene}
          projectId={activeProject.id}
          aiConfig={projectSettings?.aiSettings}
          documents={documents}
          progressionContinuityCandidates={progressionContinuityCandidates}
        />
      ) : view === 'grid' ? (
        <BoardGrid
          cards={corkboardCards}
          options={filterOptions}
          isLoading={isCorkboardLoading || records === null}
          group={gridGroup}
          onGroupChange={setGridGroup}
          onOpenCard={openCardFromView}
        />
      ) : view === 'days' ? (
        <StoryDays
          cards={corkboardCards}
          days={isCorkboardLoading ? null : storyDays}
          onSave={saveDays}
          onOpenCard={openCardFromView}
          onUnsavedChange={reportUnsaved}
        />
      ) : corkboardCards.length === 0 ? (
        <div className={styles.panel}>
          <p className={styles.emptyState}>
            Start with a chapter card, or import an outline you have already written. You can add beats after
            the first card exists.
          </p>
          <button
            type='button'
            onClick={() => handleCreateCard()}
            disabled={isCorkboardLoading}
            className={styles.createFirstButton}
          >
            Create first card
          </button>
        </div>
      ) : (
        <>
        <div
          className={`${styles.layout} ${
            isChapterRailCollapsed ? styles.layoutRailCollapsed : ''
          }`}
        >
          {!isChapterRailCollapsed && (
            <aside className={`${styles.panel} ${styles.listPanel}`} aria-label='Chapter cards'>
              <div className={styles.panelHeader}>
                <h2 className={styles.panelTitle}>Chapters</h2>
                <span className={styles.countChip}>{corkboardCards.length}</span>
              </div>
              <BoardFilter
                options={filterOptions}
                chosen={activeFilter}
                shownCount={shownCards.length}
                totalCount={corkboardCards.length}
                onChange={setFilterKeys}
              />
              <ul className={styles.chapterList}>
                {shownCards.map((card) => (
                  <li key={card.id}>
                    <button
                      type='button'
                      className={`${styles.chapterButton} ${
                        card.id === selectedCard?.id ? styles.chapterButtonActive : ''
                      }`}
                      onClick={() => handleSelectCard(card.id)}
                    >
                      <div className={styles.chapterButtonTop}>
                        <span className={styles.orderChip}>Ch {corkboardCards.indexOf(card) + 1}</span>
                        <span className={styles.status}>{STATUS_LABELS[card.status]}</span>
                      </div>
                      <span className={styles.chapterTitle}>
                        {card.title.trim() || 'Untitled chapter'}
                      </span>
                      {card.when?.trim() && <span className={styles.when}>{card.when}</span>}
                      {areWordsReady && cardWordsLine(card, dashboard.chapters) && (
                        <span className={styles.cardWords}>{cardWordsLine(card, dashboard.chapters)}</span>
                      )}
                      {card.summary.trim() && (
                        <span className={styles.chapterSummary}>{summarize(card.summary)}</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </aside>
          )}

          {selectedCard && (
            <div className={`${styles.panel} ${styles.editorPanel}`}>
              <div className={styles.panelHeader}>
                <h2 className={styles.panelTitle}>Chapter Card</h2>
                <div className={styles.cardActions}>
                  <button type='button' onClick={() => handleCreateCard({cardId: selectedCard.id, side: 'above'})}>
                    Add Above
                  </button>
                  <button type='button' onClick={() => handleCreateCard({cardId: selectedCard.id, side: 'below'})}>
                    Add Below
                  </button>
                  <button
                    type='button'
                    onClick={() => moveCorkboardCard(selectedCard.id, -1)}
                    disabled={corkboardCards[0]?.id === selectedCard.id}
                  >
                    Move Up
                  </button>
                  <button
                    type='button'
                    onClick={() => moveCorkboardCard(selectedCard.id, 1)}
                    disabled={corkboardCards.at(-1)?.id === selectedCard.id}
                  >
                    Move Down
                  </button>
                  <button
                    type='button'
                    onClick={() => handleDeleteCard(selectedCard.id, selectedCard.title)}
                  >
                    Delete
                  </button>
                </div>
              </div>

              <div className={styles.formGrid}>
                <label className={styles.field}>
                  Title
                  <input
                    ref={titleRef}
                    type='text'
                    value={selectedCard.title}
                    onChange={(event) =>
                      updateCorkboardCard(selectedCard.id, {title: event.target.value})
                    }
                    placeholder='Chapter or sequence title'
                  />
                </label>
                <label className={styles.field}>
                  Status
                  <select
                    value={selectedCard.status}
                    onChange={(event) =>
                      updateCorkboardCard(selectedCard.id, {
                        status: event.target.value as ChapterCardStatus
                      })
                    }
                  >
                    <option value='planned'>Planned</option>
                    <option value='draft'>Draft</option>
                    <option value='written'>Written</option>
                  </select>
                </label>
                <label className={styles.field}>
                  When
                  <input
                    type='text'
                    value={selectedCard.when ?? ''}
                    maxLength={WHEN_MAX_CHARS}
                    onChange={(event) =>
                      updateCorkboardCard(selectedCard.id, {when: event.target.value})
                    }
                    placeholder='When it happens in the story: Tue Dec 8, 5 p.m., or three days later'
                  />
                </label>
                <ViewpointField
                  className={styles.field}
                  value={selectedCard.viewpointEntityId}
                  records={records}
                  onChange={(viewpointEntityId) => updateCorkboardCard(selectedCard.id, {viewpointEntityId})}
                />
                <div className={styles.field}>
                  <span>Words</span>
                  <span className={styles.wordsReadout}>
                    {areWordsReady ? cardWordsDetail(selectedCard, dashboard.chapters) : 'Counting...'}
                  </span>
                </div>
                <label className={styles.field}>
                  Word target (optional)
                  <input
                    type='text'
                    inputMode='numeric'
                    value={selectedCard.targetWords ?? ''}
                    onChange={(event) =>
                      updateCorkboardCard(selectedCard.id, {targetWords: parseTarget(event.target.value)})
                    }
                    placeholder='3000'
                  />
                </label>
              </div>

              <label className={styles.field}>
                Summary
                <textarea
                  value={selectedCard.summary}
                  onChange={(event) =>
                    updateCorkboardCard(selectedCard.id, {summary: event.target.value})
                  }
                  placeholder='What changes in this chapter? What pressure does it add to the arc?'
                />
              </label>

              {/* Siblings need different keys, or switching cards leaves old copies behind. */}
              <CardLinksField
                key={`links-${selectedCard.id}`}
                card={selectedCard}
                records={records}
                knownTags={knownTags}
                onChange={(links) => updateCorkboardCard(selectedCard.id, links)}
              />
              <MentionSuggestions card={selectedCard} records={records} onLink={handleLinkMentions} />

              <ChapterCardSceneLinks
                card={selectedCard}
                documents={documents}
                onToggle={(sceneId) => updateCorkboardCard(selectedCard.id, {
                  sceneIds: toggleSceneLink(selectedCard, sceneId)
                })}
                onRemoveMissing={(sceneId) => updateCorkboardCard(selectedCard.id, {
                  sceneIds: removeSceneLink(selectedCard, sceneId)
                })}
                onOpenScene={handleOpenScene}
                onDraftScene={canDraftScene ? handleDraftScene : undefined}
                canDraftScene={canDraftScene}
                onCreateLinkedScene={() => guard(() => navigate('/workspace', {
                  state: {createLinkedSceneCardId: selectedCard.id}
                }))}
              />

              <CardBeats
                key={`beats-${selectedCard.id}`}
                card={selectedCard}
                cards={corkboardCards}
                records={records}
                knownTags={knownTags}
                filterKeys={activeFilter}
                onAdd={(beat) => addCorkboardPlotPoint(selectedCard.id, beat)}
                onUpdate={(beatId, beat) => updateCorkboardPlotPoint(selectedCard.id, beatId, beat)}
                onMove={(beatId, direction) => moveCorkboardPlotPoint(selectedCard.id, beatId, direction)}
                onMoveToCard={(beatId, toCardId) => moveBeat(selectedCard.id, beatId, toCardId)}
                onDelete={(point) => handleDeleteBeat(selectedCard.id, point.id, point.title)}
                onUnsavedChange={reportUnsaved}
              >
                <BeatMoveNotice
                  regionRef={noticeRef}
                  summary={moveSummary}
                  untitledLabel='Untitled beat'
                  onUndo={undoMove}
                  onDismiss={dismissMove}
                />
              </CardBeats>
            </div>
          )}
        </div>
        <CorkboardPlanningChat
          projectId={activeProject.id}
          aiConfig={projectSettings?.aiSettings}
          cards={corkboardCards}
          documents={documents}
          selectedCard={selectedCard}
          actions={{
            createCorkboardCard,
            updateCorkboardCard,
            moveCorkboardCard,
            addCorkboardPlotPoint,
            updateCorkboardPlotPoint,
            moveCorkboardPlotPoint
          }}
        />
        </>
      )}

      {isOutlineImportOpen && (
        <OutlineImportDialog
          existingCards={corkboardCards}
          onImport={importOutline}
          onClose={closeOutlineImport}
        />
      )}
      {confirmDialog}
    </section>
  );
}

export default CorkboardRoute;
