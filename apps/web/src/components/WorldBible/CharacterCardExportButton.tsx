import {useState} from 'react';
import {useCharacterLabData} from '../../hooks/useCharacterLabData';
import {characterCardFileName} from '../../services/characterCards/characterCardExport';
import {portraitPngBytes} from '../../services/characterCards/characterCardPicture';
import {writeCardPng} from '../../services/characterCards/characterCardPng';
import {describeError} from '../../services/errors';
import {getEntityImages} from '../../services/storage';
import {triggerBytesDownload, triggerJsonDownload} from '../../utils/downloadJson';
import shared from './worldBibleShared.module.css';

/**
 * Downloads the character as a Tavern Character Card V2 (Slice 4.70), for
 * SillyTavern and card libraries. With a portrait (slice 4.100b) the card is
 * a PNG of the portrait holding the card in its `chara` chunk; JSON is always
 * offered too.
 */
export function CharacterCardExportButton({
  projectId,
  entityId,
  portraitImageId
}: {
  projectId: string;
  entityId: string;
  portraitImageId?: string;
}) {
  const lab = useCharacterLabData(projectId, true);
  const [message, setMessage] = useState<{tone: 'status' | 'alert'; text: string} | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const exportJson = () => {
    try {
      const card = lab.buildCardExport(entityId);
      triggerJsonDownload(characterCardFileName(card.data.name), card);
      setMessage({tone: 'status', text: `Saved ${characterCardFileName(card.data.name)}.`});
    } catch (error) {
      setMessage({tone: 'alert', text: describeError(error, 'This character could not be exported as a card.')});
    }
  };

  const exportPng = async () => {
    setIsSaving(true);
    try {
      const card = lab.buildCardExport(entityId);
      const images = await getEntityImages(projectId, entityId);
      const portrait = images.find((image) => image.id === portraitImageId);
      const bytes = portrait ? await portraitPngBytes(portrait) : null;
      if (!bytes) {
        setMessage({tone: 'alert', text: 'The portrait could not be read, so no PNG card was saved. Export as JSON instead.'});
        return;
      }
      const fileName = characterCardFileName(card.data.name, 'png');
      triggerBytesDownload(fileName, writeCardPng(bytes, card), 'image/png');
      setMessage({tone: 'status', text: `Saved ${fileName}.`});
    } catch (error) {
      setMessage({tone: 'alert', text: describeError(error, 'This character could not be exported as a card.')});
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div>
      {portraitImageId ? (
        <>
          <button type='button' onClick={() => void exportPng()} disabled={!lab.isLoaded || isSaving}>
            Export character card (PNG)
          </button>{' '}
          <button type='button' onClick={exportJson} disabled={!lab.isLoaded}>
            Export as JSON
          </button>
        </>
      ) : (
        <button type='button' onClick={exportJson} disabled={!lab.isLoaded}>
          Export character card
        </button>
      )}
      <p className={shared.reviewHint}>
        A SillyTavern character card with this character&apos;s fields, aliases, and accepted facts; its Notes go in
        the card&apos;s creator notes. Pending proposals, Source Notes, and story state are left out.{' '}
        {portraitImageId
          ? 'The PNG card is the portrait with the card inside it.'
          : 'Choose a portrait under Images to export a PNG card.'}
      </p>
      {message && <p role={message.tone}>{message.text}</p>}
    </div>
  );
}
