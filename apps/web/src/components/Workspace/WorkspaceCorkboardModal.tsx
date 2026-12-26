import {useEffect, useRef} from 'react';
import {useBeatMove} from '../../hooks/useBeatMove';
import {useEscapeToClose} from '../../hooks/useEscapeToClose';
import {useFocusTrap} from '../../hooks/useFocusTrap';
import type {ChapterCard, WritingDocument} from '../../entityTypes';
import type {useWorkspaceCorkboard} from '../../hooks/useWorkspaceCorkboard';
import {WHEN_MAX_CHARS} from '../../services/corkboard/storyTime';
import {removeSceneLink, toggleSceneLink} from '../../services/workspace/chapterCardSceneLinks';
import {BeatMoveControl, BeatMoveNotice} from '../Corkboard/BeatMove';
import {ChapterCardSceneLinks} from '../Corkboard/ChapterCardSceneLinks';
import workspaceStyles from '../../styles/WorkspaceRoute.module.css';
import styles from './WorkspaceCorkboardModal.module.css';

interface WorkspaceCorkboardModalProps {
  isOpen: boolean;
  corkboard: ReturnType<typeof useWorkspaceCorkboard>;
  documents: WritingDocument[];
  currentDocumentId?: string;
  focusCardId?: string | null;
  onFocusCardHandled?: () => void;
  onClose: () => void;
  onOpenScratchpad: () => void;
  onCurrentSceneAction: (message: string) => void;
  onCreateLinkedScene: (card: ChapterCard) => void;
  creatingLinkedSceneCardId: string | null;
}

export const WorkspaceCorkboardModal = ({
  isOpen, corkboard, documents, currentDocumentId,
  focusCardId, onFocusCardHandled,
  onClose, onOpenScratchpad, onCurrentSceneAction,
  onCreateLinkedScene, creatingLinkedSceneCardId
}: WorkspaceCorkboardModalProps) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useEscapeToClose(onClose, isOpen);
  useFocusTrap(dialogRef, isOpen);
  const cardElementsRef = useRef(new Map<string, HTMLElement>());
  const cardTitleInputsRef = useRef(new Map<string, HTMLInputElement>());
  const {
    corkboardCards: cards, corkboardStatus: status,
    corkboardLastSavedAt: lastSavedAt, corkboardPlotPointCount,
    createCorkboardCard, updateCorkboardCard, deleteCorkboardCard,
    moveCorkboardCard, addCorkboardPlotPoint, updateCorkboardPlotPoint,
    deleteCorkboardPlotPoint, moveCorkboardPlotPoint, moveCorkboardPlotPointToCard
  } = corkboard;
  const {noticeRef, moveSummary, moveBeat, undoMove, dismissMove, clearMove} =
    useBeatMove(cards, moveCorkboardPlotPointToCard);
  useEffect(() => {
    if (!isOpen) clearMove();
  }, [clearMove, isOpen]);
  useEffect(() => {
    if (!isOpen || !focusCardId) return;
    const cardElement = cardElementsRef.current.get(focusCardId);
    const titleInput = cardTitleInputsRef.current.get(focusCardId);
    if (!cardElement || !titleInput) return;
    window.requestAnimationFrame(() => {
      cardElement.scrollIntoView?.({block: 'center'});
      titleInput.focus();
      onFocusCardHandled?.();
    });
  }, [focusCardId, isOpen, onFocusCardHandled, cards]);

  if (!isOpen) return null;
  const statusLabel = status === 'loading'
    ? 'Loading corkboard...'
    : status === 'saving'
      ? 'Saving corkboard...'
      : status === 'error'
        ? 'Corkboard could not be saved.'
        : lastSavedAt
          ? `Corkboard saved at ${new Date(lastSavedAt).toLocaleTimeString()}`
          : 'Corkboard ready.';

  return (
    <div ref={dialogRef} role='dialog' aria-modal='true' aria-label='Project corkboard'
      onClick={onClose} className={workspaceStyles.modalOverlay}>
      <div onClick={(event) => event.stopPropagation()}
        className={`${workspaceStyles.modalCard} ${styles.corkboardModalCard}`}>
        <div className={styles.corkboardModalHeader}>
          <div>
            <h3 className={workspaceStyles.modalTitle}>Corkboard</h3>
            <p className={workspaceStyles.modalDescription}>
              Quick access to the same chapter cards, beats, and scene links as Planning → Corkboard.
            </p>
            <p className={workspaceStyles.modalDescription}>
              A card is your plan for a chapter; its scenes are separate documents.{' '}
              <strong>Link current scene</strong> links only the scene open in the editor to a card.
              A chapter can link several scenes.
            </p>
          </div>
          <div className={styles.corkboardHeaderActions}>
            <button type='button' className={workspaceStyles.modalSecondaryAction}
              onClick={() => createCorkboardCard()}>New Card</button>
            <button type='button' className={workspaceStyles.modalSecondaryAction}
              onClick={onClose}>Close</button>
          </div>
        </div>
        <div className={styles.corkboardMetaRow}>
          <span>{cards.length} card{cards.length === 1 ? '' : 's'}</span>
          <span>{corkboardPlotPointCount} plot point{corkboardPlotPointCount === 1 ? '' : 's'}</span>
          <span>{statusLabel}</span>
        </div>
        <BeatMoveNotice regionRef={noticeRef} summary={moveSummary} untitledLabel='Untitled plot point'
          buttonClassName={workspaceStyles.modalSecondaryAction} onUndo={undoMove} onDismiss={dismissMove} />
        {cards.length === 0 ? (
          <div className={styles.corkboardEmptyState}>
            <p className={styles.corkboardEmptyTitle}>Start with a chapter card.</p>
            <p className={styles.corkboardEmptyCopy}>
              Sketch scenes, chapter beats, or loose sequence ideas without leaving the writing workspace.
            </p>
            <button type='button' onClick={() => createCorkboardCard()}>Create first card</button>
          </div>
        ) : (
          <div className={styles.corkboardCardList}>
            {cards.map((card, index) => (
              <section
                key={card.id}
                ref={(node) => {
                  if (node) cardElementsRef.current.set(card.id, node);
                  else cardElementsRef.current.delete(card.id);
                }}
                className={styles.corkboardCard}
              >
                <div className={styles.corkboardCardHeader}>
                  <div className={styles.corkboardCardTitleRow}>
                    <span className={styles.corkboardCardIndex}>Card {index + 1}</span>
                    <input
                      ref={(node) => {
                        if (node) cardTitleInputsRef.current.set(card.id, node);
                        else cardTitleInputsRef.current.delete(card.id);
                      }}
                      type='text' value={card.title}
                      onChange={(event) => updateCorkboardCard(card.id, {title: event.target.value})}
                      placeholder='Chapter or sequence title' className={styles.corkboardTitleInput} />
                  </div>
                  <div className={styles.corkboardCardActions}>
                    <button type='button' className={workspaceStyles.modalSecondaryAction}
                      onClick={() => moveCorkboardCard(card.id, -1)} disabled={index === 0}>Up</button>
                    <button type='button' className={workspaceStyles.modalSecondaryAction}
                      onClick={() => moveCorkboardCard(card.id, 1)} disabled={index === cards.length - 1}>Down</button>
                    <button type='button' className={workspaceStyles.modalSecondaryAction}
                      onClick={() => deleteCorkboardCard(card.id)}>Delete</button>
                  </div>
                </div>
                <div className={styles.corkboardCardFields}>
                  <div className={styles.corkboardFieldStack}>
                    <label className={styles.corkboardField}>
                      <span>Status</span>
                      <select value={card.status} onChange={(event) => updateCorkboardCard(card.id, {
                        status: event.target.value as 'planned' | 'draft' | 'written'
                      })}>
                        <option value='planned'>Planned</option>
                        <option value='draft'>Draft</option>
                        <option value='written'>Written</option>
                      </select>
                    </label>
                    <label className={styles.corkboardField}>
                      <span>When</span>
                      <input type='text' value={card.when ?? ''} maxLength={WHEN_MAX_CHARS}
                        onChange={(event) => updateCorkboardCard(card.id, {when: event.target.value})}
                        placeholder='Tue Dec 8, 5 p.m.' className={styles.corkboardWhenInput} />
                    </label>
                  </div>
                  <label className={styles.corkboardField}>
                    <span>Summary</span>
                    <textarea value={card.summary}
                      onChange={(event) => updateCorkboardCard(card.id, {summary: event.target.value})}
                      placeholder='What happens in this chapter or scene sequence?'
                      className={styles.corkboardSummaryTextarea} />
                  </label>
                </div>
                <ChapterCardSceneLinks
                  card={card}
                  documents={documents}
                  currentDocumentId={currentDocumentId}
                  compact
                  onToggle={(sceneId) => updateCorkboardCard(card.id, {
                    sceneIds: toggleSceneLink(card, sceneId)
                  })}
                  onRemoveMissing={(sceneId) => updateCorkboardCard(card.id, {
                    sceneIds: removeSceneLink(card, sceneId)
                  })}
                  onCurrentSceneAction={onCurrentSceneAction}
                  onCreateLinkedScene={() => onCreateLinkedScene(card)}
                  isCreatingLinkedScene={creatingLinkedSceneCardId === card.id}
                />
                <div className={styles.corkboardPlotSection}>
                  <div className={styles.corkboardPlotHeader}>
                    <strong>Plot points</strong>
                    <button type='button' className={workspaceStyles.modalSecondaryAction}
                      onClick={() => addCorkboardPlotPoint(card.id)}>Add plot point</button>
                  </div>
                  {card.plotPoints.length === 0 ? (
                    <p className={styles.corkboardPlotEmpty}>No plot points yet.</p>
                  ) : (
                    <div className={styles.corkboardPlotList}>
                      {card.plotPoints.map((plotPoint, plotIndex) => (
                        <div key={plotPoint.id} className={styles.corkboardPlotPoint}>
                          <div className={styles.corkboardPlotPointHeader}>
                            <span className={styles.corkboardPlotIndex}>{plotIndex + 1}</span>
                            <input type='text' value={plotPoint.title}
                              onChange={(event) => updateCorkboardPlotPoint(card.id, plotPoint.id, {title: event.target.value})}
                              placeholder='Beat or turning point' className={styles.corkboardPlotTitleInput} />
                            <div className={styles.corkboardPlotActions}>
                              <button type='button' className={workspaceStyles.modalSecondaryAction}
                                onClick={() => moveCorkboardPlotPoint(card.id, plotPoint.id, -1)}
                                disabled={plotIndex === 0}>Up</button>
                              <button type='button' className={workspaceStyles.modalSecondaryAction}
                                onClick={() => moveCorkboardPlotPoint(card.id, plotPoint.id, 1)}
                                disabled={plotIndex === card.plotPoints.length - 1}>Down</button>
                              <BeatMoveControl cards={cards} currentCardId={card.id}
                                buttonClassName={workspaceStyles.modalSecondaryAction}
                                onMove={(toCardId) => moveBeat(card.id, plotPoint.id, toCardId)} />
                              <button type='button' className={workspaceStyles.modalSecondaryAction}
                                onClick={() => deleteCorkboardPlotPoint(card.id, plotPoint.id)}>Delete</button>
                            </div>
                          </div>
                          <input type='text' value={plotPoint.when ?? ''} maxLength={WHEN_MAX_CHARS}
                            onChange={(event) => updateCorkboardPlotPoint(card.id, plotPoint.id, {when: event.target.value})}
                            aria-label={`When, plot point ${plotIndex + 1}`} placeholder='When it happens (optional)'
                            className={styles.corkboardWhenInput} />
                          <textarea value={plotPoint.notes ?? ''}
                            onChange={(event) => updateCorkboardPlotPoint(card.id, plotPoint.id, {notes: event.target.value})}
                            placeholder='Optional note or reminder' className={styles.corkboardPlotNotes} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
        <div className={styles.corkboardFooterActions}>
          <button type='button' className={workspaceStyles.modalSecondaryAction}
            onClick={onOpenScratchpad}>Open Scratchpad</button>
          <button type='button' onClick={onClose}>Done</button>
        </div>
      </div>
    </div>
  );
};
