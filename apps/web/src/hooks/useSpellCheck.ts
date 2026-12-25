import {useCallback, useEffect, useState} from 'react';
import {useAppStore} from '../store/appStore';
import {RECORDS_CHANGED} from '../services/recordEvents';
import {getAliasesByProject, getCharactersByProject, getEntitiesByProject} from '../services/storage';
import {setSpellCheckState, spellCheckBridge} from '../services/spelling/spelling';

const NAME_EVENTS = [RECORDS_CHANGED.character, RECORDS_CHANGED.entity, RECORDS_CHANGED.alias];

/** Names and aliases of a project's characters and World Bible records. */
export async function projectCanonNames(projectId: string): Promise<string[]> {
  // One store that cannot be read must not cost the names of the others.
  const [characters, entities, aliases] = await Promise.all([
    getCharactersByProject(projectId).catch(() => []),
    getEntitiesByProject(projectId).catch(() => []),
    getAliasesByProject(projectId).catch(() => [])
  ]);
  return [
    ...characters.map((character) => character.name),
    ...entities.map((entity) => entity.name),
    ...aliases.map((alias) => alias.alias)
  ].filter((name): name is string => typeof name === 'string' && name.trim() !== '');
}

/**
 * Keeps the desktop spell checker in step with the app (slice 4.104): the
 * page follows Check spelling, and the open project's canon names are not
 * underlined. A name saved later is accepted from then on; a copy of it
 * already underlined loses the underline once it is edited. Mounted once, in
 * the app shell.
 */
export function useSpellCheckSync(): void {
  const projectId = useAppStore((state) => state.activeProject?.id ?? null);

  useEffect(() => {
    const bridge = spellCheckBridge();
    if (!bridge) return;
    let cancelled = false;
    void bridge.get().then((preferences) => {
      if (!cancelled) setSpellCheckState({enabled: preferences.enabled});
    });
    const unsubscribe = bridge.onChange((preferences) => setSpellCheckState({enabled: preferences.enabled}));
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const bridge = spellCheckBridge();
    if (!bridge) return;
    let cancelled = false;
    const load = async () => {
      const names = projectId ? await projectCanonNames(projectId) : [];
      if (cancelled) return;
      await bridge.setProjectWords(names).catch(() => undefined);
      if (!cancelled) setSpellCheckState({namesReady: true});
    };
    // Off while another project's names are in the checker.
    setSpellCheckState({namesReady: false});
    void load();
    const reload = () => void load();
    for (const event of NAME_EVENTS) window.addEventListener(event, reload);
    return () => {
      cancelled = true;
      for (const event of NAME_EVENTS) window.removeEventListener(event, reload);
    };
  }, [projectId]);
}

/** Check spelling and the author's word list, for Settings. Null in the web build. */
export function useSpellCheckPreferences() {
  const [preferences, setPreferences] = useState<ElectronSpellCheckPreferences | null>(null);

  useEffect(() => {
    const bridge = spellCheckBridge();
    if (!bridge) return;
    let cancelled = false;
    void bridge.get().then((next) => {
      if (!cancelled) setPreferences(next);
    });
    const unsubscribe = bridge.onChange(setPreferences);
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  // Shown at once; the saved preferences replace it when they come back.
  const setEnabled = useCallback((enabled: boolean) => {
    const bridge = spellCheckBridge();
    if (!bridge) return;
    setPreferences((current) => (current ? {...current, enabled} : current));
    void bridge.setEnabled(enabled).then(setPreferences);
  }, []);
  const removeWord = useCallback((word: string) => {
    const bridge = spellCheckBridge();
    if (!bridge) return;
    setPreferences((current) => (current ? {...current, words: current.words.filter((w) => w !== word)} : current));
    void bridge.removeWord(word).then(setPreferences);
  }, []);

  return {preferences, setEnabled, removeWord};
}
