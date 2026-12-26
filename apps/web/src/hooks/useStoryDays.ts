import {useCallback, useEffect, useRef, useState} from 'react';
import type {StoryDay} from '../entityTypes';
import {pushAppToast} from '../store/notificationStore';
import {useAppStore} from '../store/appStore';

const NONE: StoryDay[] = [];

/** The project's story days, kept with its settings (4.120). Null until settings are read. */
export function useStoryDays(projectId: string | null) {
  const settings = useAppStore((state) => state.projectSettings);
  const saved = settings && settings.projectId === projectId ? settings.storyDays ?? NONE : null;
  /** Shown at once, ahead of the save that stores it. */
  const [pending, setPending] = useState<StoryDay[] | null>(null);
  const latestRef = useRef<StoryDay[] | null>(null);
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    latestRef.current = null;
    setPending(null);
  }, [projectId]);

  const saveDays = useCallback((days: StoryDay[]) => {
    latestRef.current = days;
    setPending(days);
    // One at a time, each on the settings as they are then, so a quick second change is not lost.
    queueRef.current = queueRef.current.then(async () => {
      const {projectSettings, saveProjectSettings} = useAppStore.getState();
      if (!projectSettings || projectSettings.projectId !== projectId) return;
      try {
        await saveProjectSettings({...projectSettings, storyDays: days, updatedAt: Math.max(Date.now(), projectSettings.updatedAt + 1)});
      } catch {
        pushAppToast({tone: 'error', message: 'Your story days could not be saved.'});
      } finally {
        if (latestRef.current === days) setPending(null);
      }
    });
  }, [projectId]);

  return {days: saved && (pending ?? saved), saveDays};
}
