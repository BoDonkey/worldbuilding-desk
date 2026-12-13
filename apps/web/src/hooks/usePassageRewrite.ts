import {useCallback, useEffect, useRef, useState} from 'react';
import {createDocument, getHTMLFromFragment, type Editor, type JSONContent} from '@tiptap/core';
import {Fragment} from 'prosemirror-model';
import {TextSelection, type Transaction} from 'prosemirror-state';
import type {SceneSnapshot} from '../entityTypes';
import {WORKSPACE_COMMAND_EVENT, type WorkspaceCommandId} from '../commands/workspaceCommands';
import {
  buildPassageRewrite,
  findPassage,
  isPassageUnchanged,
  mapPassageRange,
  passageSlice,
  passageText,
  savePassageAlternative,
  type PassageRange
} from '../services/editor/passageRewrite';
import {takeSceneSnapshot} from '../services/editor/sceneSnapshots';
import {describeError} from '../services/errors';
import {pushAppToast} from '../store/notificationStore';

/** Opens Rewrite beside original on a passage, or on a saved alternative. */
export const PASSAGE_REWRITE_EVENT = 'wbd:open-passage-rewrite';

export type PassageRewriteRequest =
  | {documentId: string; range: PassageRange}
  | {documentId: string; alternative: SceneSnapshot};

export const requestPassageRewrite = (detail: PassageRewriteRequest) =>
  window.dispatchEvent(new CustomEvent<PassageRewriteRequest>(PASSAGE_REWRITE_EVENT, {detail}));

/** Puts a saved alternative in place of its passage in one step (Use this version). */
export const USE_PASSAGE_ALTERNATIVE_EVENT = 'wbd:use-passage-alternative';

/**
 * What Use this version did: `used`, `refused` when the original passage is
 * not in the scene exactly once (or was changed), or `unavailable` when no
 * editor has that scene open.
 */
export type UsePassageAlternativeResult = 'used' | 'refused' | 'unavailable';

interface UsePassageAlternativeRequest {
  documentId: string;
  alternative: SceneSnapshot;
  respond: (result: UsePassageAlternativeResult) => void;
}

/** Asks the open scene editor to use `alternative`; the editor answers synchronously. */
export function requestUsePassageAlternative(documentId: string, alternative: SceneSnapshot): UsePassageAlternativeResult {
  let result: UsePassageAlternativeResult = 'unavailable';
  window.dispatchEvent(new CustomEvent<UsePassageAlternativeRequest>(USE_PASSAGE_ALTERNATIVE_EVENT, {
    detail: {documentId, alternative, respond: (answer) => { result = answer; }}
  }));
  return result;
}

export interface PassageRewriteSession {
  token: number;
  originalText: string;
  originalHtml: string;
  /** The editable copy's starting text: the original, or a saved alternative. */
  rewriteHtml: string;
  alternativeName?: string;
}

/**
 * Rewrite beside the original (slice 4.97) for the scene editor. The passage's
 * range is mapped through every edit while the rewrite is open, so typing
 * elsewhere in the scene is fine; editing the passage itself makes the
 * rewrite stale, and Use rewrite then refuses rather than replace other text.
 * A saved alternative can also replace its passage in one step (Use this
 * version, 4.105), found again by the passage's text.
 */
export function usePassageRewrite({editor, projectId, documentId}: {
  editor: Editor | null;
  projectId?: string;
  documentId?: string;
}) {
  const [session, setSession] = useState<PassageRewriteSession | null>(null);
  const [isStale, setStale] = useState(false);
  const [isWorking, setWorking] = useState(false);
  const rangeRef = useRef<PassageRange | null>(null);
  const sessionRef = useRef<PassageRewriteSession | null>(null);
  const enabled = Boolean(editor && projectId && documentId);

  const close = useCallback(() => {
    sessionRef.current = null;
    rangeRef.current = null;
    setSession(null);
    setStale(false);
  }, []);

  const start = useCallback((range: PassageRange, rewriteHtml?: string, alternativeName?: string) => {
    if (!editor) return;
    if (sessionRef.current) {
      pushAppToast({tone: 'error', message: 'Finish or discard the open rewrite first.'});
      return;
    }
    const originalText = passageText(editor.state.doc, range);
    if (!originalText.trim()) {
      pushAppToast({tone: 'error', message: 'Select a passage to rewrite.'});
      return;
    }
    const originalHtml = getHTMLFromFragment(passageSlice(editor.state.doc, range).content, editor.schema);
    const next = {token: Date.now(), originalText, originalHtml, rewriteHtml: rewriteHtml ?? originalHtml, alternativeName};
    rangeRef.current = range;
    sessionRef.current = next;
    setSession(next);
    setStale(false);
  }, [editor]);

  // Close on another scene; follow the passage through every edit.
  useEffect(() => close, [close, documentId]);
  useEffect(() => {
    if (!editor) return;
    const onTransaction = ({transaction}: {transaction: Transaction}) => {
      const current = sessionRef.current;
      if (!current || !transaction.docChanged) return;
      rangeRef.current = rangeRef.current && mapPassageRange(rangeRef.current, transaction);
      setStale(!isPassageUnchanged(editor.state.doc, rangeRef.current, current.originalText));
    };
    editor.on('transaction', onTransaction);
    return () => {
      editor.off('transaction', onTransaction);
    };
  }, [editor]);

  useEffect(() => {
    if (!enabled || !editor) return;
    const onCommand = (event: Event) => {
      const id = (event as CustomEvent<{id?: WorkspaceCommandId}>).detail?.id;
      if (id !== 'rewrite-beside-original') return;
      const {from, to} = editor.state.selection;
      start({from, to});
    };
    const onRequest = (event: Event) => {
      const detail = (event as CustomEvent<PassageRewriteRequest>).detail;
      if (!detail || detail.documentId !== documentId) return;
      if ('range' in detail) {
        start(detail.range);
        return;
      }
      const range = detail.alternative.passage && findPassage(editor.state.doc, detail.alternative.passage.originalText);
      if (!range) {
        pushAppToast({
          tone: 'error',
          message: 'The original passage is no longer in this scene exactly once. Copy the alternative instead.'
        });
        return;
      }
      start(range, detail.alternative.content, detail.alternative.name);
    };
    window.addEventListener(WORKSPACE_COMMAND_EVENT, onCommand);
    window.addEventListener(PASSAGE_REWRITE_EVENT, onRequest);
    return () => {
      window.removeEventListener(WORKSPACE_COMMAND_EVENT, onCommand);
      window.removeEventListener(PASSAGE_REWRITE_EVENT, onRequest);
    };
  }, [documentId, editor, enabled, start]);

  /**
   * Puts `rewrite` in place of the passage at `range` as one undoable change,
   * after saving the scene as a "before a rewrite was used" snapshot. Returns
   * why it refused, or null once it replaced the passage.
   */
  const replacePassage = useCallback((
    range: PassageRange | null,
    originalText: string,
    rewrite: Fragment,
    {select}: {select: boolean}
  ): 'changed' | 'empty' | null => {
    if (!editor || !projectId || !documentId) return 'changed';
    const before = editor.getHTML();
    const result = buildPassageRewrite(editor.state, range, originalText, rewrite);
    if (!result.ok) return result.reason;
    let transaction = result.transaction;
    if (select && range) {
      const from = transaction.mapping.map(range.from, -1);
      const to = transaction.mapping.map(range.to, 1);
      transaction = transaction.setSelection(
        TextSelection.between(transaction.doc.resolve(from), transaction.doc.resolve(to))
      );
    }
    editor.view.dispatch(transaction.scrollIntoView());
    editor.commands.focus();
    takeSceneSnapshot({projectId, sceneId: documentId, content: before, kind: 'before-rewrite'}).catch(() =>
      pushAppToast({tone: 'error', message: 'The new version was used, but the snapshot before it could not be saved.'})
    );
    return null;
  }, [documentId, editor, projectId]);

  /** Replaces the passage with the rewrite, one undoable change, after a snapshot. */
  const applyRewrite = useCallback((rewrite: JSONContent) => {
    const current = sessionRef.current;
    if (!editor || !current || !projectId || !documentId) return;
    const refusal = replacePassage(
      rangeRef.current,
      current.originalText,
      Fragment.fromJSON(editor.schema, rewrite.content ?? []),
      {select: false}
    );
    if (refusal === 'changed') {
      setStale(true);
      return;
    }
    if (refusal === 'empty') {
      pushAppToast({tone: 'error', message: 'The rewrite is empty. Discard it to keep the original.'});
      return;
    }
    close();
    pushAppToast({message: 'Rewrite used. Undo brings back the original.'});
  }, [close, documentId, editor, projectId, replacePassage]);

  // Use this version (4.105): a saved alternative replaces its passage in one step.
  useEffect(() => {
    if (!enabled || !editor) return;
    const onUse = (event: Event) => {
      const detail = (event as CustomEvent<UsePassageAlternativeRequest>).detail;
      if (!detail || detail.documentId !== documentId) return;
      const passage = detail.alternative.passage;
      const range = passage ? findPassage(editor.state.doc, passage.originalText) : null;
      const refusal = passage && range
        ? replacePassage(
          range,
          passage.originalText,
          createDocument(detail.alternative.content, editor.schema).content,
          {select: true}
        )
        : 'changed';
      if (refusal) {
        detail.respond('refused');
        return;
      }
      detail.respond('used');
      pushAppToast({message: 'Alternative used. Undo brings back the original.'});
    };
    window.addEventListener(USE_PASSAGE_ALTERNATIVE_EVENT, onUse);
    return () => window.removeEventListener(USE_PASSAGE_ALTERNATIVE_EVENT, onUse);
  }, [documentId, editor, enabled, replacePassage]);

  /** Saves the rewrite as an alternative in the scene's Snapshots, and leaves the scene alone. */
  const saveAlternative = useCallback(async (rewriteHtml: string, name: string) => {
    const current = sessionRef.current;
    if (!current || !projectId || !documentId) return;
    setWorking(true);
    try {
      const saved = await savePassageAlternative({
        projectId,
        sceneId: documentId,
        originalHtml: current.originalHtml,
        originalText: current.originalText,
        rewriteHtml,
        name
      });
      close();
      pushAppToast({
        message: `Saved "${saved.name}" under Snapshots → Passage alternatives; the scene is unchanged.`
      });
    } catch (error) {
      pushAppToast({tone: 'error', message: describeError(error, 'Unable to save the alternative.')});
    } finally {
      setWorking(false);
    }
  }, [close, documentId, projectId]);

  return {session, isStale, isWorking, applyRewrite, saveAlternative, discard: close};
}
