import { Milestone } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import ChecklistEditor from '../../components/workspace/ChecklistEditor.jsx'
import { doneCount } from '../../selectors/orderedItems.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/**
 * Follow-ups of a coffee chat (V0.4 FR-CH-04): add, tick off, reorder, and
 * remove, each saved right away. "Add to Roadmap" (FR-CH-12) opens the
 * Roadmap action form through onToRoadmap(item). The older free-text
 * follow-up notes are shown below, unchanged.
 */
export default function FollowUpsSection({ chat, onToRoadmap }) {
  const { updateRecord } = useWorkspace()
  const { showToast } = useToast()
  const { done, total } = doneCount(chat.followUps)

  const saveList = (followUps, message) => {
    const result = updateRecord('coffeeChats', chat.id, { followUps })
    if (result.ok) {
      if (message) showToast({ message })
      return true
    }
    if (result.notFound) showToast({ type: 'error', message: t('coffeeChats.gone') })
    else if (result.errors?.length) showToast({ type: 'error', message: result.errors[0].message })
    return false
  }

  return (
    <section className="card detail-section" aria-labelledby="chat-follow-ups">
      <h2 id="chat-follow-ups" className="section-title" tabIndex={-1}>
        {t('coffeeChats.followUps.title')}
        {total > 0 && <span className="section-title-meta">{t('coffeeChats.followUps.progress', { done, total })}</span>}
      </h2>

      <ChecklistEditor
        items={chat.followUps}
        onSave={saveList}
        labels="coffeeChats.followUps"
        idPrefix="fu"
        focusId="chat-follow-ups"
        itemActions={(item) => (
          <Button size="sm" variant="ghost" icon={Milestone} onClick={() => onToRoadmap(item)} aria-label={t('coffeeChats.followUps.toRoadmapAria', { text: item.text })}>
            {t('coffeeChats.followUps.toRoadmap')}
          </Button>
        )}
      />

      {chat.followUpActions && (
        <div className="follow-up-notes">
          <h3 className="subsection-title">{t('coffeeChats.followUps.oldNotes')}</h3>
          <p className="detail-text">{chat.followUpActions}</p>
        </div>
      )}
    </section>
  )
}
