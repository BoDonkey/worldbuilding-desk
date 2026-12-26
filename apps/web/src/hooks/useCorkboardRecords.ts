import {useEffect, useState} from 'react';
import {getAliasesByProject, getCategoriesByProject, getEntitiesByProject} from '../services/storage';
import {RECORDS_CHANGED} from '../services/recordEvents';
import {buildBoardRecords, type BoardRecord} from '../services/corkboard/boardLinks';

/** World Bible records that Corkboard cards can link to; null until they are read (4.117). */
export function useCorkboardRecords(projectId: string | null): BoardRecord[] | null {
  const [loaded, setLoaded] = useState<{projectId: string; records: BoardRecord[]} | null>(null);

  useEffect(() => {
    if (!projectId) return;
    let latest = 0;
    let closed = false;
    const load = async () => {
      const request = ++latest;
      try {
        const [entities, categories, aliases] = await Promise.all([
          getEntitiesByProject(projectId),
          getCategoriesByProject(projectId),
          getAliasesByProject(projectId)
        ]);
        if (closed || request !== latest) return;
        setLoaded({projectId, records: buildBoardRecords(entities, categories, aliases)});
      } catch {
        // Links stay as they are; without records the board cannot say who they are.
      }
    };
    void load();
    window.addEventListener(RECORDS_CHANGED.entity, load);
    window.addEventListener(RECORDS_CHANGED.alias, load);
    return () => {
      closed = true;
      window.removeEventListener(RECORDS_CHANGED.entity, load);
      window.removeEventListener(RECORDS_CHANGED.alias, load);
    };
  }, [projectId]);

  return loaded?.projectId === projectId ? loaded.records : null;
}
