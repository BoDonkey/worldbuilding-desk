import {useCallback, useMemo, useState} from 'react';
import {ConfirmDialog} from '../components/common/ConfirmDialog';
import styles from '../assets/components/common/ConfirmDialog.module.css';

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'danger';
  /** A choice that goes with the action, off until the author turns it on. */
  option?: {label: string; items?: string[]};
  onConfirm: (optionChosen: boolean) => void | Promise<void>;
  /**
   * Runs when the dialog is dismissed without confirming (Cancel button,
   * Escape, or overlay click). Only needed for the rare dialog where
   * "cancel" means "do the other thing" rather than "do nothing" — e.g. a
   * replace-vs-append choice. Defaults to a no-op.
   */
  onCancel?: () => void | Promise<void>;
}

/**
 * Owns one `ConfirmDialog` instance for a route/component and exposes an
 * imperative `requestConfirm(...)` function as a theme-consistent, async
 * replacement for `window.confirm(...)`. Callers that used to write:
 *
 *   if (!window.confirm('Delete this?')) return;
 *   doThing();
 *
 * instead write:
 *
 *   requestConfirm({title: 'Delete this?', message: '...', onConfirm: doThing});
 *
 * `doThing` only runs if the user confirms, same as before — the dialog
 * defers the call instead of blocking synchronously. Render `confirmDialog`
 * once near the root of the owning component/route.
 */
export function useConfirmDialog() {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);

  const [optionChosen, setOptionChosen] = useState(false);

  const requestConfirm = useCallback((next: ConfirmRequest) => {
    setOptionChosen(false);
    setRequest(next);
  }, []);

  const handleCancel = useCallback(() => {
    const pending = request;
    setRequest(null);
    void pending?.onCancel?.();
  }, [request]);

  const handleConfirm = useCallback(() => {
    const pending = request;
    setRequest(null);
    void pending?.onConfirm(optionChosen);
  }, [optionChosen, request]);

  const confirmDialog = useMemo(
    () => (
      <ConfirmDialog
        isOpen={request !== null}
        title={request?.title ?? ''}
        message={request?.message ?? ''}
        confirmLabel={request?.confirmLabel}
        cancelLabel={request?.cancelLabel}
        variant={request?.variant}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      >
        {request?.option && (
          <div className={styles.option}>
            <label>
              <input type='checkbox' checked={optionChosen} onChange={(event) => setOptionChosen(event.target.checked)} />
              {request.option.label}
            </label>
            {request.option.items && (
              <ul>{request.option.items.map((item, index) => <li key={index}>{item}</li>)}</ul>
            )}
          </div>
        )}
      </ConfirmDialog>
    ),
    [handleCancel, handleConfirm, optionChosen, request]
  );

  return {requestConfirm, confirmDialog, isConfirmOpen: request !== null};
}

export default useConfirmDialog;
