import type {SaveStatus} from '../../hooks/useWorkspaceDocuments';
import {dispatchWorkspaceCommand} from '../../commands/workspaceCommands';
import {Tooltip} from '../common/Tooltip';
import workspaceStyles from '../../styles/WorkspaceRoute.module.css';
import styles from './WorkspaceEditorFooter.module.css';
import {useFocusModeStore} from '../../store/focusModeStore';

interface WorkspaceEditorFooterProps {
  saveStatus: SaveStatus;
  lastSavedAt: number | null;
  wordCount: number;
  onSave: () => void;
  /** Shown only for a book in a series. */
  canPromoteToParent: boolean;
  isPromotingDocument: boolean;
  onPromoteDocument: () => Promise<void>;
  onExtractMemory: () => void;
  onOpenScratchpad: () => void;
  onOpenCorkboard: () => void;
  onToggleSceneDrawer: () => void;
  onToggleContextDrawer: () => void;
}

/**
 * The bar under the editor: save now, scene snapshots, promote to the parent
 * series, extract memory, the save status and word count, and the drawer and
 * tool buttons. In focus mode it is hidden, and a bar with the word count and
 * Leave focus mode takes its place.
 */
export function WorkspaceEditorFooter({
  saveStatus,
  lastSavedAt,
  wordCount,
  onSave,
  canPromoteToParent,
  isPromotingDocument,
  onPromoteDocument,
  onExtractMemory,
  onOpenScratchpad,
  onOpenCorkboard,
  onToggleSceneDrawer,
  onToggleContextDrawer
}: WorkspaceEditorFooterProps) {
  const isFocusMode = useFocusModeStore((state) => state.isOn);
  return (
    <>
      {isFocusMode && (
        <div className={styles.focusBar} data-testid='focus-mode-bar'>
          <span>{wordCount} words</span>
          <button
            type='button'
            title='Leave focus mode (Escape)'
            onClick={() => dispatchWorkspaceCommand('toggle-focus-mode')}
          >
            Leave focus mode
          </button>
        </div>
      )}
      <div className={styles.editorFooterBar} data-stat-panel-avoid='' data-focus-hide=''>
        <Tooltip text='Save this scene now (Cmd/Ctrl+S). Changes also save on their own as you write.'>
          <button
            type='button'
            onClick={onSave}
            disabled={saveStatus === 'saving'}
          >
            Save now
          </button>
        </Tooltip>
        <Tooltip text='Save a copy of this scene as it is now, so you can compare or go back later (Cmd/Ctrl+Shift+S).'>
          <button
            type='button'
            onClick={() => dispatchWorkspaceCommand('take-snapshot')}
          >
            Take snapshot
          </button>
        </Tooltip>
        <Tooltip text='See saved copies of this scene. Compare, restore, or copy one.'>
          <button type='button' onClick={() => dispatchWorkspaceCommand('open-snapshots')}>
            Snapshots
          </button>
        </Tooltip>
        {canPromoteToParent && (
          <Tooltip text='Copy this scene’s text into the parent project’s reference material. The scene stays here.'>
            <button
              type='button'
              onClick={() => void onPromoteDocument()}
              disabled={isPromotingDocument}
            >
              {isPromotingDocument
                ? 'Promoting...'
                : 'Promote scene to parent'}
            </button>
          </Tooltip>
        )}
        <Tooltip text='Draft a short summary of this scene to keep as project memory. You review it before it is saved.'>
          <button type='button' onClick={onExtractMemory}>
            Extract memory
          </button>
        </Tooltip>
        <span className={styles.editorFooterStatus}>
          {saveStatus === 'saving' && 'Saving…'}
          {saveStatus === 'saved' && lastSavedAt && (
            <>Saved at {new Date(lastSavedAt).toLocaleTimeString()}</>
          )}
          {saveStatus === 'idle' && 'No recent changes'}
          {' · '}
          {wordCount} words
        </span>
        <div className={styles.editorFooterUtilities}>
          <Tooltip text='Hide everything but the scene and a word count (Cmd/Ctrl+Shift+F). Press Escape to leave.'>
            <button
              type='button'
              className={workspaceStyles.drawerTopButton}
              aria-pressed={isFocusMode}
              onClick={() => dispatchWorkspaceCommand('toggle-focus-mode')}
            >
              Focus mode
            </button>
          </Tooltip>
          <Tooltip text='Loose project notes that stay outside scenes and canon.'>
            <button
              type='button'
              className={workspaceStyles.drawerTopButton}
              onClick={onOpenScratchpad}
            >
              Scratchpad
            </button>
          </Tooltip>
          <Tooltip text='Your chapter cards, beats, and scene links, without leaving the Workspace.'>
            <button
              type='button'
              className={workspaceStyles.drawerTopButton}
              aria-label='Open quick Corkboard'
              onClick={onOpenCorkboard}
            >
              Corkboard
            </button>
          </Tooltip>
          <Tooltip text='Show or hide the list of scenes.'>
            <button
              type='button'
              className={workspaceStyles.drawerTopButton}
              onClick={onToggleSceneDrawer}
            >
              Scenes
            </button>
          </Tooltip>
          <Tooltip text='Show or hide the side panel: World Bible, characters, review, and more.'>
            <button
              type='button'
              className={workspaceStyles.drawerTopButton}
              onClick={onToggleContextDrawer}
            >
              Context
            </button>
          </Tooltip>
        </div>
      </div>
    </>
  );
}
