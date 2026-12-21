import {useMemo} from 'react';
import {sourceNoteContentToHtml} from '../../services/lore/sourceNoteFormat';
import styles from '../../assets/components/common/FormattedReply.module.css';

/**
 * A model reply with its Markdown formatted through the sanitized Source Note
 * renderer. Display only: the stored reply is unchanged.
 */
export function FormattedReply({content}: {content: string}) {
  const html = useMemo(() => sourceNoteContentToHtml(content, 'markdown'), [content]);
  return <div className={styles.reply} dangerouslySetInnerHTML={{__html: html}} />;
}
