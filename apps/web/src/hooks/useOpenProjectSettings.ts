import {useEffect} from 'react';
import {useAppStore} from '../store/appStore';

/**
 * Loads the open project's settings after a reload (4.114). The project is
 * remembered across a reload but its settings are not, and only some pages
 * load them for themselves.
 */
export function useOpenProjectSettings(): void {
  const projectId = useAppStore((state) => state.activeProject?.id);
  const isIdle = useAppStore((state) => state.projectSettingsStatus === 'idle');

  useEffect(() => {
    // Read again: the page's own effects run first and may have started a load.
    const {projectSettingsStatus, loadProjectSettings} = useAppStore.getState();
    if (!projectId || projectSettingsStatus !== 'idle') return;
    // The store records a failure for the pages to show.
    loadProjectSettings(projectId).catch(() => undefined);
  }, [isIdle, projectId]);
}
