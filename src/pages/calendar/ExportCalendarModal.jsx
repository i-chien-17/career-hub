import { CalendarX, Download } from 'lucide-react'
import { useId, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import Modal from '../../components/ui/Modal.jsx'
import {
  EXPORT_PRESETS,
  EXPORT_SOURCES,
  buildExportEntries,
  countBySource,
  exportFileName,
  formatRange,
  presetRange,
  validateRange,
} from '../../selectors/calendarExport.js'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { getLocalToday } from '../../utils/date.js'
import { downloadTextFile } from '../../utils/download.js'
import { serializeCalendar } from '../../utils/ics.js'
import { t } from '../../i18n/index.js'

/**
 * Export calendar items as an .ics file (V0.2 §3.4). One-way file export;
 * nothing is sent anywhere. Render only while open.
 */
export default function ExportCalendarModal({ onClose }) {
  const { workspace } = useWorkspace()
  const { showToast } = useToast()
  const presetName = useId()
  const today = getLocalToday()
  const [preset, setPreset] = useState('this_month')
  const [range, setRange] = useState(() => presetRange('this_month', today))
  const [includeCancelled, setIncludeCancelled] = useState(false)
  const [includeClosed, setIncludeClosed] = useState(false)

  const rangeError = validateRange(range.from, range.to)
  const entries = rangeError ? [] : buildExportEntries(workspace, { ...range, includeCancelled, includeClosed })
  const counts = countBySource(entries)
  const breakdown = EXPORT_SOURCES.filter(({ key }) => counts[key] > 0).map(({ key }) =>
    t(`calendar.export.sources.${key}`, { count: counts[key] }),
  )

  const choosePreset = (value) => {
    setPreset(value)
    if (value !== 'custom') setRange(presetRange(value, today))
  }
  const setDate = (field, value) => {
    setPreset('custom')
    setRange((current) => ({ ...current, [field]: value }))
  }

  const handleExport = () => {
    if (rangeError || entries.length === 0) return
    try {
      downloadTextFile(exportFileName(range.from, range.to), serializeCalendar(entries), 'text/calendar;charset=utf-8')
      showToast({ message: t('calendar.export.exported', { count: entries.length }) })
      onClose()
    } catch {
      showToast({ type: 'error', message: t('calendar.export.failed') })
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={t('calendar.export.title')}
      description={t('calendar.export.description')}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" icon={Download} onClick={handleExport} disabled={Boolean(rangeError) || entries.length === 0}>
            {t('calendar.exportIcs')}
          </Button>
        </>
      }
    >
      <div className="export-form">
        <fieldset className="export-fieldset">
          <legend className="form-label">{t('calendar.export.dateRange')}</legend>
          <div className="segmented" role="radiogroup" aria-label={t('calendar.export.presetLabel')}>
            {EXPORT_PRESETS.map((option) => (
              <label key={option.value} className="segmented-option">
                <input type="radio" name={presetName} value={option.value} checked={preset === option.value} onChange={() => choosePreset(option.value)} />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
          <div className="form-grid export-dates">
            <FormField label={t('fields.common.startDate')} error={rangeError?.field === 'from' ? rangeError.message : undefined}>
              <input className="input" type="date" value={range.from} onChange={(event) => setDate('from', event.target.value)} />
            </FormField>
            <FormField label={t('fields.common.endDate')} error={rangeError?.field === 'to' ? rangeError.message : undefined}>
              <input className="input" type="date" value={range.to} onChange={(event) => setDate('to', event.target.value)} />
            </FormField>
          </div>
        </fieldset>

        <fieldset className="export-fieldset">
          <legend className="form-label">{t('calendar.export.options')}</legend>
          <label className="checkbox">
            <input type="checkbox" checked={includeCancelled} onChange={(event) => setIncludeCancelled(event.target.checked)} />
            <span>{t('calendar.export.includeCancelled')}</span>
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={includeClosed} onChange={(event) => setIncludeClosed(event.target.checked)} />
            <span>{t('calendar.export.includeClosed')}</span>
          </label>
          <p className="form-hint">
            {t('calendar.export.optionsHint')}
          </p>
        </fieldset>

        <div className="export-summary" role="status">
          {rangeError ? (
            <p className="text-muted">{t('calendar.export.fixRange')}</p>
          ) : entries.length === 0 ? (
            <p className="export-empty">
              <CalendarX size={16} aria-hidden="true" />
              <span>{t('calendar.export.nothing', { range: formatRange(range.from, range.to) })}</span>
            </p>
          ) : (
            <>
              <p className="export-total">
                {t('calendar.export.total', {
                  items: t('calendar.export.items', { count: entries.length }),
                  range: formatRange(range.from, range.to),
                })}
              </p>
              <p className="text-muted">{breakdown.join(t('common.listSeparator'))}</p>
              {counts.coffeeChats > 0 && <p className="form-hint">{t('calendar.export.coffeeChatPrivacy')}</p>}
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}
