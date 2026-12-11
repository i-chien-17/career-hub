import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import { t } from '../../i18n/index.js'
import PromptBuilderFlow from './PromptBuilderFlow.jsx'
import RoadmapPlanFlow from './RoadmapPlanFlow.jsx'

/**
 * Page-header button that opens a Prompt Builder template for one record
 * (FR-AI-02). Roadmap Planning opens its JSON flow; others the text flow.
 * recordId may be null for templates that read the whole collection (Inbox).
 */
export default function AiPromptButton({ templateId, collection, recordId = null }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <Button icon={Sparkles} onClick={() => setOpen(true)}>
        {t(`prompts.${templateId}.button`)}
      </Button>
      {open &&
        (templateId === 'roadmapPlanning' ? (
          <RoadmapPlanFlow goalId={recordId} onClose={close} />
        ) : (
          <PromptBuilderFlow templateId={templateId} collection={collection} recordId={recordId} onClose={close} />
        ))}
    </>
  )
}
