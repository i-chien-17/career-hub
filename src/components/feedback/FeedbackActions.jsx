import { ClipboardCopy, ExternalLink, MessageSquareWarning } from 'lucide-react'
import Button from '../ui/Button.jsx'
import { feedbackFormUrl, versionInfoText } from '../../config/feedback.js'
import { useToast } from '../../state/useToast.js'
import { copyText } from '../../utils/clipboard.js'
import { getActiveLocale, t } from '../../i18n/index.js'

/**
 * Developer Feedback buttons (V0.4 F09): open the external form in a new tab,
 * and copy version information for the user to paste if they want to.
 * Renders nothing when no form address is configured (FR-DF-04).
 */
export default function FeedbackActions({ url = feedbackFormUrl() }) {
  const { showToast } = useToast()
  if (!url) return null

  const copyVersion = async () => {
    const text = versionInfoText({ locale: getActiveLocale(), userAgent: globalThis.navigator?.userAgent })
    if (await copyText(text)) showToast({ message: t('feedback.versionCopied') })
    else showToast({ type: 'error', message: t('feedback.versionCopyFailed', { text }) })
  }

  return (
    <div className="feedback-actions">
      <a className="btn btn--primary btn--md" href={url} target="_blank" rel="noopener noreferrer">
        <MessageSquareWarning size={16} aria-hidden="true" />
        {t('feedback.open')}
        <ExternalLink size={14} aria-hidden="true" />
        <span className="visually-hidden"> {t('common.opensInNewTab')}</span>
      </a>
      <Button icon={ClipboardCopy} onClick={copyVersion}>
        {t('feedback.copyVersion')}
      </Button>
    </div>
  )
}
