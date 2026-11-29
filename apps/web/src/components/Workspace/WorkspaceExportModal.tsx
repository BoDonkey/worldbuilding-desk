import {useRef, useState} from 'react';
import {useEscapeToClose} from '../../hooks/useEscapeToClose';
import {useFocusTrap} from '../../hooks/useFocusTrap';
import type {WorkspaceExportFormat, WorkspaceExportItem} from '../../store/workspaceUiStore';
import workspaceStyles from '../../styles/WorkspaceRoute.module.css';
import styles from './WorkspaceExportModal.module.css';
import {ExportParagraphStyleChoice} from './ExportParagraphStyleChoice';
import {ManuscriptFormatFields} from './ManuscriptFormatFields';
import {readManuscriptSettings} from '../../utils/manuscriptFormat';

interface WorkspaceExportModalProps {
  isOpen: boolean;
  projectId: string;
  projectName?: string;
  format: WorkspaceExportFormat;
  selection: WorkspaceExportItem[];
  onClose: () => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onToggle: (id: string) => void;
  onToggleAll: (included: boolean) => void;
  onExport: () => void;
}

export const WorkspaceExportModal = ({
  isOpen, projectId, projectName = '', format, selection, onClose, onMove, onToggle,
  onToggleAll, onExport
}: WorkspaceExportModalProps) => {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useEscapeToClose(onClose, isOpen);
  useFocusTrap(dialogRef, isOpen);
  const [manuscript, setManuscript] = useState<{projectId: string; enabled: boolean} | null>(null);
  if (!isOpen) return null;
  const manuscriptOn =
    format === 'docx' &&
    (manuscript?.projectId === projectId ? manuscript.enabled : readManuscriptSettings(projectId).enabled);
  return (
    <div ref={dialogRef} role='dialog' aria-modal='true' className={workspaceStyles.modalOverlay}>
      <div className={`${workspaceStyles.modalCard} ${styles.exportModalCard}`}>
        <h3 className={workspaceStyles.modalTitle}>
          Export scenes as {format === 'markdown' ? 'Markdown' : format === 'docx' ? 'DOCX' : 'EPUB'}
        </h3>
        <p className={workspaceStyles.modalDescription}>
          Choose which scenes to export and adjust their order for the final file.
        </p>
        {format === 'docx' && (
          <ManuscriptFormatFields
            key={`manuscript-${projectId}`}
            projectId={projectId}
            projectName={projectName}
            onEnabledChange={(enabled) => setManuscript({projectId, enabled})}
          />
        )}
        {format !== 'markdown' && !manuscriptOn && <ExportParagraphStyleChoice key={projectId} projectId={projectId} />}
        <div className={styles.exportControlRow}>
          <button type='button' onClick={() => onToggleAll(true)}>Select all</button>
          <button type='button' onClick={() => onToggleAll(false)}>Clear all</button>
        </div>
        <div className={styles.exportListContainer}>
          {selection.length === 0 ? (
            <p className={styles.exportEmpty}>No scenes available to export.</p>
          ) : (
            <ul className={styles.exportList}>
              {selection.map((item, index) => (
                <li key={item.id} className={styles.exportListItem}>
                  <label className={styles.exportItemLabel}>
                    <input type='checkbox' checked={item.included}
                      onChange={() => onToggle(item.id)} />
                    <span className={styles.exportItemTitle}>{index + 1}. {item.title}</span>
                  </label>
                  <div className={styles.exportMoveActions}>
                    <button type='button' onClick={() => onMove(item.id, -1)}
                      disabled={index === 0} className={styles.exportMoveButton}>Up</button>
                    <button type='button' onClick={() => onMove(item.id, 1)}
                      disabled={index === selection.length - 1}
                      className={styles.exportMoveButton}>Down</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className={workspaceStyles.modalActions}>
          <button type='button' onClick={onClose} className={workspaceStyles.modalSecondaryAction}>Cancel</button>
          <button type='button' onClick={onExport}>Export</button>
        </div>
      </div>
    </div>
  );
};
