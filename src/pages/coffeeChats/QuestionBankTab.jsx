import { SearchX } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Button from '../../components/ui/Button.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import DeleteRecordDialog from '../../components/workspace/DeleteRecordDialog.jsx'
import TabSection from '../../components/workspace/TabSection.jsx'
import { QUESTION_TOPICS, getLabel } from '../../data/schema.js'
import {
  BANK_VIEWS,
  DEFAULT_BANK_QUERY,
  filterBankQuestions,
  groupByTopic,
  hasActiveBankFilters,
  listBankQuestions,
  parseBankQuery,
} from '../../selectors/coffeeChats.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import CustomQuestionFormModal from './CustomQuestionFormModal.jsx'
import FavoriteButton from './FavoriteButton.jsx'
import { t } from '../../i18n/index.js'

/**
 * Question bank (V0.3 §3.4 A): built-in questions (interface language, not
 * deletable) and custom ones (as written). Filters live in the URL:
 * ?tab=questions &q= &topic= &show=favorites|builtin|custom
 */
export default function QuestionBankTab() {
  const { workspace } = useWorkspace()
  const [searchParams, setSearchParams] = useSearchParams()
  const [formRecord, setFormRecord] = useState(undefined)
  const [deleting, setDeleting] = useState(null)

  const query = parseBankQuery(searchParams)
  const all = listBankQuestions(workspace)
  const items = filterBankQuestions(all, query)
  const groups = groupByTopic(items)
  const filtered = hasActiveBankFilters(query)

  const updateQuery = (changes) => {
    const params = new URLSearchParams({ tab: 'questions' })
    for (const [key, value] of Object.entries({ ...query, ...changes })) if (value && value !== DEFAULT_BANK_QUERY[key]) params.set(key, value)
    setSearchParams(params, { replace: true })
  }
  const clearFilters = () => setSearchParams({ tab: 'questions' }, { replace: true })
  const viewOptions = BANK_VIEWS.filter((view) => view !== 'all').map((view) => ({ value: view, label: t(`coffeeChats.bank.views.${view}`) }))

  return (
    <TabSection
      title={t('coffeeChats.tabs.questions')}
      description={t('coffeeChats.bank.intro')}
      addLabel={t('coffeeChats.bank.add')}
      onAdd={() => setFormRecord(null)}
    >
      <div className="list-panel">
        <div className="toolbar">
          <SearchInput
            label={t('coffeeChats.bank.searchLabel')}
            placeholder={t('coffeeChats.bank.searchPlaceholder')}
            value={query.q}
            onChange={(q) => updateQuery({ q })}
          />
          <FilterSelect
            label={t('fields.coffeeChatQuestions.topic')}
            allLabel={t('coffeeChats.bank.allTopics')}
            options={QUESTION_TOPICS}
            value={query.topic}
            onChange={(topic) => updateQuery({ topic })}
          />
          <FilterSelect
            label={t('coffeeChats.bank.showLabel')}
            allLabel={t('coffeeChats.bank.views.all')}
            options={viewOptions}
            value={query.show === 'all' ? '' : query.show}
            onChange={(show) => updateQuery({ show: show || 'all' })}
          />
        </div>

        <div className="list-meta">
          <p className="list-count" role="status">
            {filtered
              ? t('listPage.showing', { shown: t('coffeeChats.bank.count', { count: items.length }), total: all.length })
              : t('coffeeChats.bank.count', { count: all.length })}
          </p>
          {filtered && (
            <Button size="sm" variant="ghost" onClick={clearFilters}>
              {t('listPage.clearFilters')}
            </Button>
          )}
        </div>

        {groups.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={SearchX}
              title={t('coffeeChats.bank.noMatchTitle')}
              description={t('listPage.noMatchText')}
              action={<Button onClick={clearFilters}>{t('listPage.clearFilters')}</Button>}
            />
          </div>
        ) : (
          <div className="question-bank" aria-label={t('coffeeChats.bank.list')} role="region">
            {groups.map((group) => (
              <section key={group.topic} className="card question-group" aria-labelledby={`topic-${group.topic}`}>
                <h3 id={`topic-${group.topic}`} className="question-group-title">
                  {getLabel(QUESTION_TOPICS, group.topic)}
                </h3>
                <ul className="question-list">
                  {group.items.map((item) => (
                    <li key={item.id} className="question-row">
                      <FavoriteButton item={item} />
                      <div className="question-main">
                        <span className="question-text">{item.text}</span>
                        <span className={`question-source question-source--${item.source}`}>
                          {t(`coffeeChats.bank.${item.source}`)}
                        </span>
                      </div>
                      {item.source === 'custom' && (
                        <RowActions recordLabel={item.text} onEdit={() => setFormRecord(item.record)} onDelete={() => setDeleting(item.record)} />
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>

      {formRecord !== undefined && <CustomQuestionFormModal record={formRecord} onClose={() => setFormRecord(undefined)} />}

      <DeleteRecordDialog
        open={Boolean(deleting)}
        collection="coffeeChatQuestions"
        record={deleting}
        recordLabel={deleting?.text ?? ''}
        onCancel={() => setDeleting(null)}
        onDeleted={() => setDeleting(null)}
      />
    </TabSection>
  )
}
