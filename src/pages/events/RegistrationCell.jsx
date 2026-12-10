import { describeRegistration } from '../../selectors/enterpriseEvents.js'
import { t } from '../../i18n/index.js'

/** Registration deadline with an urgency hint while the event is still "Saved". */
export default function RegistrationCell({ event, today }) {
  const registration = describeRegistration(event, today)
  if (!registration) {
    return (
      <span className="text-muted" aria-label={t('common.none')}>
        —
      </span>
    )
  }
  return (
    <span className="deadline">
      <span>{registration.label}</span>
      {registration.hint && <span className={`deadline-hint deadline-hint--${registration.hint.tone}`}>{registration.hint.label}</span>}
    </span>
  )
}
