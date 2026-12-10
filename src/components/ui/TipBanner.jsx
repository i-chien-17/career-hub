import { Lightbulb, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { isTipDismissed } from '../../config/tips.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/**
 * Dismissible first-use tip (04 §3.6). Inline, never modal, so it does not
 * block the page; once closed it stays closed (meta.dismissedTips) until
 * "Show tips again" in Settings. Focus moves to the main region after closing
 * so keyboard users are not left on a removed button.
 */
export default function TipBanner({ id, title, children, learnMoreTo }) {
  const { meta, dismissTip } = useWorkspace()
  if (isTipDismissed(meta, id)) return null

  const handleDismiss = () => {
    dismissTip(id)
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }

  return (
    <aside className="tip-banner" aria-label={t('common.tip')}>
      <Lightbulb size={18} className="tip-banner-icon" aria-hidden="true" />
      <div className="tip-banner-body">
        <p className="tip-banner-title">{title}</p>
        <p className="tip-banner-text">
          {children}
          {learnMoreTo && (
            <>
              {' '}
              <Link to={learnMoreTo} className="tip-banner-link">
                {t('common.learnMore')}
              </Link>
            </>
          )}
        </p>
      </div>
      <button type="button" className="icon-button tip-banner-close" onClick={handleDismiss} aria-label={t('common.dismissTip', { title })}>
        <X size={16} aria-hidden="true" />
      </button>
    </aside>
  )
}
