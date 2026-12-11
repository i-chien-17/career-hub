import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import FeedbackActions from '../../components/feedback/FeedbackActions.jsx'
import { feedbackFormUrl } from '../../config/feedback.js'
import { MAIN_NAV_ITEMS, SETTINGS_NAV_ITEM } from '../../config/navigation.js'
import { DEFAULT_EVALUATION_WEIGHTS, EVALUATION_DIMENSIONS } from '../../data/schema.js'
import { t } from '../../i18n/index.js'
import Rich from '../../i18n/Rich.jsx'

/** Table of contents; ids are linked from tips and Settings (/help#id). Titles: help.sections.<key>. */
const SECTIONS = [
  { id: 'about', key: 'about' },
  { id: 'sections', key: 'sections' },
  { id: 'workspaces', key: 'workspaces' },
  { id: 'adding', key: 'adding' },
  { id: 'evaluation', key: 'evaluation' },
  { id: 'knowledge-taxonomy', key: 'knowledgeTaxonomy' },
  { id: 'resource-directory', key: 'resourceDirectory' },
  { id: 'ai-import', key: 'aiImport' },
  { id: 'ai-prompts', key: 'aiPrompt' },
  { id: 'career-roadmap', key: 'roadmap' },
  { id: 'interview-prep', key: 'interviewPrep' },
  { id: 'contacts', key: 'contacts' },
  { id: 'coffee-chat', key: 'coffeeChat' },
  { id: 'calendar-and-events', key: 'calendarAndEvents' },
  { id: 'calendar-export', key: 'calendarExport' },
  { id: 'markdown-export', key: 'markdownExport' },
  { id: 'backup', key: 'backup' },
  // V0.4 F09: only when a feedback form address is configured.
  { id: 'feedback', key: 'feedback' },
]

const visibleSections = () => SECTIONS.filter((section) => section.id !== 'feedback' || feedbackFormUrl())

/** In sidebar order. Module name comes from the navigation labels; the description from help.modules.<key>. */
const MODULES = [...MAIN_NAV_ITEMS, SETTINGS_NAV_ITEM].map((item) => ({ to: item.path, key: item.key }))

const strong = (key) => <strong>{t(key)}</strong>
const link = (to, key) => <Link to={to}>{t(key)}</Link>

/** Help / Usage Guide (04 §3.6): reachable from Settings and from first-use tips. */
export default function HelpPage() {
  const { hash } = useLocation()

  // /help#evaluation scrolls to that section (also when following a tip's link).
  useEffect(() => {
    if (!hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [hash])

  return (
    <>
      <PageHeader title={t('help.title')} description={t('help.description')} />

      <div className="help-layout">
        <nav className="card help-toc" aria-labelledby="help-toc-title">
          <h2 id="help-toc-title" className="help-toc-title">
            {t('help.onThisPage')}
          </h2>
          <ol>
            {visibleSections().map((section) => (
              <li key={section.id}>
                <Link to={{ hash: section.id }}>{t(`help.sections.${section.key}`)}</Link>
              </li>
            ))}
          </ol>
        </nav>

        <div className="help-sections">
          <HelpSection id="about">
            <p>{t('help.about')}</p>
          </HelpSection>

          <HelpSection id="sections">
            <p>{t('help.sidebar')}</p>
            <dl className="help-modules">
              {MODULES.map((module) => (
                <div key={module.to}>
                  <dt>
                    <Link to={module.to}>{t(`nav.items.${module.key}`)}</Link>
                  </dt>
                  <dd>{t(`help.modules.${module.key}`)}</dd>
                </div>
              ))}
            </dl>
          </HelpSection>

          <HelpSection id="workspaces">
            <ul>
              <li>
                <Rich text={t('help.workspaces.personal')} values={{ name: strong('workspace.personal') }} />
              </li>
              <li>
                <Rich text={t('help.workspaces.demo')} values={{ name: strong('workspace.demo') }} />
              </li>
              <li>{t('help.workspaces.separate')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="adding">
            <ul>
              <li>
                <Rich text={t('help.adding.quickAdd')} values={{ quickAdd: strong('dashboard.quickAdd') }} />
              </li>
              <li>{t('help.adding.addButtons')}</li>
              <li>
                <Rich text={t('help.adding.inbox')} values={{ inbox: link('/inbox', 'inbox.title') }} />
              </li>
              <li>{t('help.adding.links')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="evaluation">
            <p>
              <Rich text={t('help.evaluation.intro')} values={{ score: strong('help.evaluation.scoreRange') }} />
            </p>
            <p className="help-callout">{t('help.evaluation.callout')}</p>
            <table className="help-table">
              <caption className="visually-hidden">{t('help.evaluation.caption')}</caption>
              <thead>
                <tr>
                  <th scope="col">{t('evaluationUi.dimension')}</th>
                  <th scope="col">{t('help.evaluation.consider')}</th>
                  <th scope="col">{t('help.evaluation.defaultWeight')}</th>
                </tr>
              </thead>
              <tbody>
                {EVALUATION_DIMENSIONS.map((dimension) => (
                  <tr key={dimension.key}>
                    <th scope="row">{dimension.label}</th>
                    <td>{dimension.description}</td>
                    <td>{t('evaluationUi.weightPercent', { weight: DEFAULT_EVALUATION_WEIGHTS[dimension.key] })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul>
              <li>{t('help.evaluation.formula')}</li>
              <li>
                <Rich text={t('help.evaluation.weights')} values={{ settings: link('/settings#evaluation-weights', 'nav.items.settings') }} />
              </li>
              <li>{t('help.evaluation.deadline')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="ai-import">
            <p>
              <Rich text={t('help.aiImport.intro')} values={{ name: strong('aiImport.title') }} />
            </p>
            <ol>
              <li>{t('help.aiImport.step1')}</li>
              <li>{t('help.aiImport.step2')}</li>
              <li>{t('help.aiImport.step3')}</li>
            </ol>
            <ul>
              <li>
                <Rich text={t('help.aiImport.entry')} values={{ inbox: link('/inbox', 'inbox.title') }} />
              </li>
              <li>{t('help.aiImport.privacy')}</li>
              <li>{t('help.aiImport.check')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="ai-prompts">
            <p>
              <Rich
                text={t('help.aiPrompt.intro')}
                values={{
                  planning: strong('prompts.roadmapPlanning.button'),
                  summary: strong('prompts.coffeeChatSummary.button'),
                  prep: strong('prompts.interviewPreparation.button'),
                  resume: strong('prompts.resumeWriting.button'),
                  inbox: strong('prompts.inboxAnalysis.button'),
                }}
              />
            </p>
            <ul>
              <li>{t('help.aiPrompt.sections')}</li>
              <li>{t('help.aiPrompt.results')}</li>
              <li>{t('help.aiPrompt.planning')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="knowledge-taxonomy">
            <p>
              <Rich text={t('help.knowledgeTaxonomy.intro')} values={{ page: link('/knowledge', 'knowledge.title') }} />
            </p>
            <ul>
              <li>{t('help.knowledgeTaxonomy.link')}</li>
              <li>{t('help.knowledgeTaxonomy.sameName')}</li>
              <li>{t('help.knowledgeTaxonomy.roles')}</li>
              <li>{t('help.knowledgeTaxonomy.opportunities')}</li>
              <li>{t('help.knowledgeTaxonomy.delete')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="resource-directory">
            <p>
              <Rich text={t('help.resourceDirectory.intro')} values={{ page: link('/resources', 'resources.title') }} />
            </p>
            <ul>
              <li>{t('help.resourceDirectory.find')}</li>
              <li>{t('help.resourceDirectory.duplicate')}</li>
              <li>{t('help.resourceDirectory.delete')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="career-roadmap">
            <p>
              <Rich text={t('help.roadmap.intro')} values={{ page: link('/roadmap', 'roadmap.title') }} />
            </p>
            <ul>
              <li>{t('help.roadmap.levels')}</li>
              <li>{t('help.roadmap.progress')}</li>
              <li>{t('help.roadmap.order')}</li>
              <li>{t('help.roadmap.delete')}</li>
              <li>{t('help.roadmap.inbox')}</li>
              <li>{t('help.roadmap.calendar')}</li>
              <li>{t('help.roadmap.actions')}</li>
              <li>{t('help.roadmap.blocked')}</li>
              <li>{t('help.roadmap.smart')}</li>
              <li>{t('help.roadmap.backward')}</li>
              <li>{t('help.roadmap.weekly')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="interview-prep">
            <p>
              <Rich text={t('help.interviewPrep.intro')} values={{ page: link('/interview-prep', 'interviewPrep.title') }} />
            </p>
            <ul>
              <li>{t('help.interviewPrep.start')}</li>
              <li>{t('help.interviewPrep.questions')}</li>
              <li>{t('help.interviewPrep.checklist')}</li>
              <li>{t('help.interviewPrep.links')}</li>
              <li>{t('help.interviewPrep.reviews')}</li>
              <li>{t('help.interviewPrep.delete')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="contacts">
            <p>
              <Rich text={t('help.contacts.intro')} values={{ page: link('/contacts', 'contacts.title') }} />
            </p>
            <ul>
              <li>{t('help.contacts.chats')}</li>
              <li>{t('help.contacts.existing')}</li>
              <li>{t('help.contacts.inbox')}</li>
              <li>{t('help.contacts.duplicates')}</li>
              <li>{t('help.contacts.delete')}</li>
              <li>{t('help.contacts.privacy')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="coffee-chat">
            <p>
              <Rich text={t('help.coffeeChat.intro')} values={{ page: link('/coffee-chats', 'coffeeChats.title') }} />
            </p>
            <p className="help-callout">{t('help.coffeeChat.privacy')}</p>
            <ul>
              <li>{t('help.coffeeChat.bank')}</li>
              <li>{t('help.coffeeChat.language')}</li>
              <li>{t('help.coffeeChat.record')}</li>
              <li>{t('help.coffeeChat.followUps')}</li>
              <li>{t('help.coffeeChat.links')}</li>
              <li>{t('help.coffeeChat.calendar')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="calendar-and-events">
            <p>{t('help.calendar.intro')}</p>
            <ul>
              <li>
                <Rich text={t('help.calendar.events')} values={{ name: strong('help.calendar.eventsName') }} />
              </li>
              <li>
                <Rich
                  text={t('help.calendar.enterprise')}
                  values={{ name: strong('help.calendar.enterpriseName'), page: link('/events', 'events.title') }}
                />
              </li>
              <li>
                <Rich text={t('help.calendar.deadlines')} values={{ name: strong('help.calendar.deadlinesName') }} />
              </li>
              <li>
                <Rich text={t('help.calendar.coffeeChats')} values={{ name: strong('coffeeChats.title') }} />
              </li>
            </ul>
            <p>{t('help.calendar.legacy')}</p>
          </HelpSection>

          <HelpSection id="calendar-export">
            <p>
              <Rich text={t('help.export.intro')} values={{ name: strong('calendar.exportIcs') }} />
            </p>
            <ul>
              <li>{t('help.export.oneTime')}</li>
              <li>{t('help.export.timeZone')}</li>
              <li>{t('help.export.reimport')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="markdown-export">
            <p>
              <Rich text={t('help.markdownExport.intro')} values={{ name: strong('markdownExport.open') }} />
            </p>
            <ul>
              <li>{t('help.markdownExport.preview')}</li>
              <li>{t('help.markdownExport.scope')}</li>
              <li>{t('help.markdownExport.thirdParty')}</li>
            </ul>
          </HelpSection>

          <HelpSection id="backup">
            <ul>
              <li>{t('help.backup.local')}</li>
              <li>{t('help.backup.risk')}</li>
              <li>
                <Rich text={t('help.backup.export')} values={{ settings: link('/settings', 'nav.items.settings') }} />
              </li>
              <li>{t('help.backup.limit')}</li>
            </ul>
          </HelpSection>

          {feedbackFormUrl() && (
            <HelpSection id="feedback">
              <p>{t('feedback.text')}</p>
              <p>{t('feedback.privacy')}</p>
              <FeedbackActions />
            </HelpSection>
          )}
        </div>
      </div>
    </>
  )
}

function HelpSection({ id, children }) {
  const { key } = SECTIONS.find((section) => section.id === id)
  return (
    <section className="card help-section" aria-labelledby={`${id}-title`} id={id}>
      <h2 id={`${id}-title`} className="section-title">
        {t(`help.sections.${key}`)}
      </h2>
      {children}
    </section>
  )
}
