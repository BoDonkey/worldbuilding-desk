import {useState} from 'react';
import type {StoryDashboard as StoryDashboardData} from '../../services/dashboard/storyDashboard';
import {
  buildCraftContextChunks,
  buildWritingCoachPrompt,
  dedupeCraftCitations,
  summarizeStoryDashboardForCoach
} from '../../services/coach/writingCoachConsultation';
import {resolveResponseTokenLimit} from '../../services/llm/modelRun';
import {useFeatureModelRun} from '../../hooks/useFeatureModelRun';
import {ModelRunProgress} from '../common/ModelRunProgress';
import type {ProjectAISettings} from '../../entityTypes';
import {useConsultationBudget} from '../../hooks/useConsultationBudget';
import {ConsultationBudgetNotice} from '../common/ConsultationBudgetNotice';
import {getCraftLibraryService} from '../../services/craft/getCraftLibraryService';
import {getRAGService} from '../../services/rag/getRAGService';
import type {CraftCitation} from '../../services/craft/types';
import {CraftCitationList} from '../CraftCitationList';
import {AssistantReplyReader} from '../AIAssistant/AssistantReplyReader';
import {AIProposalPreview} from '../common/AIProposalPreview';
import {FormattedReply} from '../common/FormattedReply';
import {saveDraftSourceNoteFromAssistantOutput} from '../../services/lore/sourceNoteCapture';
import styles from '../../styles/CorkboardRoute.module.css';
import {describeError} from '../../services/errors';
import {readAISwitches} from '../../services/llm/aiSwitches';

/** Base retrieval query for the manuscript-wide coach: the dashboard's evidence is aggregate
 * numbers, not prose, so a fixed structural query finds relevant patterns better than searching
 * on the numbers themselves. */
const BASE_SEARCH_QUERY = 'story structure pacing chapter rhythm scene rhythm continuity distribution';
const NOT_CONFIGURED = 'Configure an AI provider in Settings first.';
const MECHANICS_SEARCH_QUERY = 'progression advancement rate mechanics pacing';

interface WritingCoachSectionProps {
  dashboard: StoryDashboardData;
  projectId: string;
  aiConfig?: ProjectAISettings;
}

export function WritingCoachSection({dashboard, projectId, aiConfig}: WritingCoachSectionProps) {
  const [status, setStatus] = useState<'idle' | 'loading' | 'ready' | 'error'>('idle');
  const [response, setResponse] = useState<{content: string; craftCitations: CraftCitation[]} | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savedNoteTitle, setSavedNoteTitle] = useState<string | null>(null);
  const [isReviewingNote, setIsReviewingNote] = useState(false);
  const [isReading, setIsReading] = useState(false);
  const [sessionId] = useState(() => crypto.randomUUID());
  const inspector = aiConfig?.inspectorSettings;
  const consultationEnabled = readAISwitches(aiConfig).coaching;
  const budget = useConsultationBudget(projectId, inspector, aiConfig);
  const {run: runModel, modelRun} = useFeatureModelRun({aiConfig, budget, providerMessages: {notConfigured: NOT_CONFIGURED}});
  const hasEvidence = dashboard.scenes.length > 0;
  const isAsking = status === 'loading' || modelRun.isRunning;
  const canSaveNote = Boolean(response?.content) && status === 'ready' && !isAsking && !savedNoteTitle;

  const askCoach = async () => {
    if (!aiConfig) {
      setStatus('error');
      setError(NOT_CONFIGURED);
      return;
    }
    if (!consultationEnabled) {
      setStatus('error');
      setError('AI coaching is off for this project. Turn it on in Settings → AI Settings.');
      return;
    }
    if (budget.blocked) {
      setStatus('error');
      setError(budget.blockedMessage ?? 'AI consultation budget reached for today.');
      return;
    }

    setStatus('loading');
    setError(null);
    setSavedNoteTitle(null);
    setIsReviewingNote(false);

    try {
      const evidence = summarizeStoryDashboardForCoach(dashboard);
      const searchQuery = dashboard.mechanics
        ? `${BASE_SEARCH_QUERY} ${MECHANICS_SEARCH_QUERY}`
        : BASE_SEARCH_QUERY;
      const craftLibrary = await getCraftLibraryService();
      const craftResults = await craftLibrary.search(searchQuery, 4);
      const craftContext = buildCraftContextChunks(craftResults);
      const craftCitations = dedupeCraftCitations(craftResults);
      const {systemPrompt, userPrompt} = buildWritingCoachPrompt({
        scope: 'manuscript',
        evidenceLabel: 'Deterministic manuscript measurements (not full prose)',
        evidenceText: evidence
      });

      setResponse({content: '', craftCitations});
      setStatus('ready');
      await runModel(
        {
          feature: 'writing-coach',
          messages: [{role: 'user', content: userPrompt}],
          context: craftContext,
          systemPrompt,
          model: inspector?.lowCostModel?.trim() || undefined,
          maxTokens: resolveResponseTokenLimit(aiConfig.provider, inspector?.maxResponseTokens)
        },
        ({answer}) => setResponse({content: answer, craftCitations})
      );
    } catch (askError) {
      setStatus('error');
      setError(describeError(askError, 'The writing coach could not be reached.'));
    }
  };

  return (
    <section className={styles.dashboardSection} aria-labelledby='dashboard-coach'>
      <div className={styles.dashboardSectionHeader}>
        <div>
          <span className={styles.derivedEyebrow}>Author-triggered, model-assisted</span>
          <h2 id='dashboard-coach'>Writing coach</h2>
        </div>
      </div>

      <div className={styles.coachPanel} aria-busy={status === 'loading'}>
        <div className={styles.coachPanelHeader}>
          <strong className={styles.coachPanelTitle}>Ask about this manuscript&apos;s shape</strong>
          <span className={styles.coachPanelMeta}>
            {budget.isLocal ? 'Local model' : `${budget.status.used}/${budget.status.limit} today`}
          </span>
        </div>

        {!hasEvidence ? (
          <p className={styles.coachHint}>Add a scene in Workspace before asking the coach.</p>
        ) : status === 'error' && error ? (
          <p className={styles.coachError} role='alert'>{error}</p>
        ) : response ? (
          <>
            {response.content && (
              <div className={styles.coachResponseActions}>
                <button type='button' onClick={() => setIsReading(true)} aria-label='Expand reply in a reading view'>
                  Expand
                </button>
              </div>
            )}
            <div className={`${styles.coachResponse} ${styles.coachReplyText}`}>
              <FormattedReply content={response.content} />
            </div>
            {response.craftCitations.length > 0 && (
              <details>
                <summary>Craft reference material (not your canon)</summary>
                <CraftCitationList citations={response.craftCitations} />
              </details>
            )}
          </>
        ) : (
          <p className={styles.coachHint}>
            Pairs cited craft patterns with this dashboard&apos;s own measurements - word/dialogue
            counts, chapter rollups, continuity distribution, and mechanics rates. It never reads
            raw scene prose for this manuscript-wide question.
          </p>
        )}

        <ModelRunProgress run={modelRun} />

        <ConsultationBudgetNotice
          status={budget.status}
          isLocal={budget.isLocal}
          onGrantMore={budget.grantMore}
          hidden={!consultationEnabled || !hasEvidence}
        />

        <div className={styles.actionRow}>
          <button
            type='button'
            onClick={() => void askCoach()}
            disabled={isAsking || !hasEvidence || !consultationEnabled}
          >
            {isAsking ? 'Asking the coach...' : 'Ask the coach'}
          </button>
          {canSaveNote && !isReviewingNote && (
            <button type='button' onClick={() => setIsReviewingNote(true)}>
              Save as Source Note
            </button>
          )}
        </div>

        {savedNoteTitle && !isAsking && (
          <p className={styles.coachHint}>Saved as Source Note &quot;{savedNoteTitle}&quot;.</p>
        )}
        {response && canSaveNote && isReviewingNote && (
          <AIProposalPreview
            title='Save this note as a draft Source Note'
            text={response.content}
            onDismiss={() => setIsReviewingNote(false)}
            onConfirm={async () => {
              const ragService = await getRAGService(projectId).catch(() => null);
              const document = await saveDraftSourceNoteFromAssistantOutput({
                projectId,
                sessionId,
                content: response.content,
                ragService
              });
              setSavedNoteTitle(document.title);
            }}
          />
        )}
      </div>
      {isReading && response && (
        <AssistantReplyReader
          content={response.content}
          craftCitations={response.craftCitations}
          isStreaming={isAsking}
          onClose={() => setIsReading(false)}
        />
      )}
    </section>
  );
}
