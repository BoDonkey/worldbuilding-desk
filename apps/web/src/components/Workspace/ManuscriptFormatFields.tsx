import {useId, useState} from 'react';
import {
  readManuscriptSettings,
  writeManuscriptSettings,
  type ManuscriptFont,
  type ManuscriptSettings
} from '../../utils/manuscriptFormat';
import styles from './ManuscriptFormatFields.module.css';

/**
 * The Manuscript format option on DOCX export (slice 4.101), remembered for
 * this project on this computer. Export reads the stored value when it runs.
 */
export function ManuscriptFormatFields({
  projectId,
  projectName,
  onEnabledChange
}: {
  projectId: string;
  projectName: string;
  onEnabledChange?: (enabled: boolean) => void;
}) {
  const [settings, setSettings] = useState<ManuscriptSettings>(() => readManuscriptSettings(projectId));
  const id = useId();
  const update = (patch: Partial<ManuscriptSettings>) => {
    const next = {...settings, ...patch};
    setSettings(next);
    writeManuscriptSettings(projectId, next);
    if (patch.enabled !== undefined) onEnabledChange?.(patch.enabled);
  };
  return (
    <fieldset className={styles.manuscript}>
      <label className={styles.toggle}>
        <input type='checkbox' checked={settings.enabled} onChange={(event) => update({enabled: event.target.checked})} />
        Manuscript format
      </label>
      <p className={styles.hint}>
        Standard manuscript format for agents and publishers: 12pt, double spaced, 1&quot; margins, indented
        paragraphs, <code>#</code> between scenes, each chapter on a new page, and a title page with your contact
        details and a rounded word count. Scene titles are left out; chapters come from chapter cards&apos; linked
        scenes.
      </p>
      {settings.enabled && (
        <>
          <div className={styles.fields}>
            <label htmlFor={`${id}-author`}>Author name</label>
            <input
              id={`${id}-author`}
              value={settings.authorName}
              onChange={(event) => update({authorName: event.target.value})}
              autoComplete='name'
            />
            <label htmlFor={`${id}-contact`}>Contact</label>
            <textarea
              id={`${id}-contact`}
              value={settings.contact}
              onChange={(event) => update({contact: event.target.value})}
              placeholder={'Street address\nCity, State ZIP\nemail@example.com\nPhone'}
            />
            <label htmlFor={`${id}-short-title`}>Short title</label>
            <input
              id={`${id}-short-title`}
              value={settings.shortTitle}
              onChange={(event) => update({shortTitle: event.target.value})}
              placeholder={projectName}
            />
            <label htmlFor={`${id}-font`}>Font</label>
            <select
              id={`${id}-font`}
              value={settings.font}
              onChange={(event) => update({font: event.target.value as ManuscriptFont})}
            >
              <option value='times'>Times New Roman</option>
              <option value='courier'>Courier New</option>
            </select>
          </div>
          <p className={styles.hint}>
            Your name and contact details are kept on this computer for this project and only go into the file.
          </p>
        </>
      )}
    </fieldset>
  );
}
