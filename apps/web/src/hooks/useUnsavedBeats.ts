import {useCallback, useEffect, useRef} from 'react';
import {useNavigate} from 'react-router';
import type {ConfirmRequest} from './useConfirmDialog';

/**
 * Asks before leaving while a beat form has unsaved text (Slice 4.121) or
 * suggested story days are not kept (4.120). `guard` wraps the board's own
 * ways off the card. Links to other pages are caught here, because the app's
 * router cannot block a page change itself.
 */
export function useUnsavedBeats(requestConfirm: (request: ConfirmRequest) => void) {
  const navigate = useNavigate();
  const unsavedRef = useRef(new Set<string>());

  const reportUnsaved = useCallback((formId: string, isUnsaved: boolean) => {
    if (isUnsaved) unsavedRef.current.add(formId);
    else unsavedRef.current.delete(formId);
  }, []);
  const hasUnsaved = useCallback(() => unsavedRef.current.size > 0, []);

  const guard = useCallback((leave: () => void) => {
    if (!hasUnsaved()) {
      leave();
      return;
    }
    requestConfirm({
      title: 'Leave without saving?',
      message: unsavedRef.current.has('story-days')
        ? 'The suggested story days are not saved. They will be lost.'
        : unsavedRef.current.size === 1
          ? 'You have an open beat with changes that are not saved. They will be lost.'
          : `You have ${unsavedRef.current.size} open beats with changes that are not saved. They will be lost.`,
      confirmLabel: 'Leave without saving',
      cancelLabel: 'Keep editing',
      variant: 'danger',
      onConfirm: leave
    });
  }, [hasUnsaved, requestConfirm]);

  useEffect(() => {
    const handleClick = (event: MouseEvent) => {
      if (!hasUnsaved() || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest('a') : null;
      if (!link?.href || link.target === '_blank' || link.origin !== window.location.origin) return;
      // The desktop app keeps the page in the part after "#".
      const path = link.hash.startsWith('#/') ? link.hash.slice(1) : `${link.pathname}${link.search}`;
      event.preventDefault();
      event.stopPropagation();
      guard(() => navigate(path));
    };
    document.addEventListener('click', handleClick, true);
    return () => document.removeEventListener('click', handleClick, true);
  }, [guard, hasUnsaved, navigate]);

  return {reportUnsaved, hasUnsaved, guard};
}
