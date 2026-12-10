import { ExternalLink as ExternalLinkIcon } from 'lucide-react'
import { formatUrlForDisplay, isSafeHttpUrl } from '../../utils/url.js'
import { t } from '../../i18n/index.js'

/**
 * Safe external navigation (03_UI_Spec §4, PRD §8):
 * - only http/https URLs become links (javascript:, data:, etc. are refused);
 * - opens in a new tab with rel="noopener noreferrer";
 * - invalid URLs render as plain, non-clickable text.
 * Without children, shows a shortened form of the URL.
 */
export default function ExternalLink({ href, children, className = '', showIcon = true }) {
  if (!href) return children ?? null

  if (!isSafeHttpUrl(href)) {
    return (
      <span className="external-link--invalid" title={t('common.invalidLink')}>
        {children ?? href}
      </span>
    )
  }

  return (
    <a
      href={href.trim()}
      target="_blank"
      rel="noopener noreferrer"
      className={`external-link ${className}`.trim()}
    >
      {children ?? formatUrlForDisplay(href)}
      {showIcon && <ExternalLinkIcon className="external-link-icon" size={13} aria-hidden="true" />}
      <span className="visually-hidden"> {t('common.opensInNewTab')}</span>
    </a>
  )
}
