import { Info } from 'lucide-react'
import { missingRequired } from '../../data/aiImport.js'
import { collectionFieldLabel } from '../../data/validators.js'
import { joinWithAnd } from '../../utils/format.js'
import { t } from '../../i18n/index.js'

/**
 * Shown at the top of a record form opened as the AI import preview (V0.3 §3.2):
 * check against the source, fields that were ignored, required fields still empty.
 * review: { values, ignored } from parseAiImport.
 */
export default function AiImportNotice({ collection, review }) {
  const missing = missingRequired(collection, review.values)
  const label = (field) => collectionFieldLabel(collection, field)
  return (
    <div className="ai-import-notice" role="note">
      <Info size={16} aria-hidden="true" />
      <div>
        <p>{t('aiImport.review.check')}</p>
        {missing.length > 0 && <p className="ai-import-notice-missing">{t('aiImport.review.missing', { fields: joinWithAnd(missing.map(label)) })}</p>}
        {review.ignored.length > 0 && (
          <p className="text-muted">{t('aiImport.review.ignored', { fields: review.ignored.join(', ') })}</p>
        )}
      </div>
    </div>
  )
}
