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
import { pluralize } from '../../utils/format.js'
import { serializeCalendar } from '../../utils/ics.js'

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
  const breakdown = EXPORT_SOURCES.filter(({ key }) => counts[key] > 0).map(({ key, singular, plural }) => pluralize(counts[key], singular, plural))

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
      showToast({ message: `Exported ${pluralize(entries.length, 'item')} to an .ics file.` })
      onClose()
    } catch {
      showToast({ type: 'error', message: 'Could not create the calendar file. Please try again.' })
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Export Calendar (.ics)"
      description="Download a file you can import into Google Calendar, Apple Calendar, or Outlook. This is a one-time copy; later changes are not synced."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon={Download} onClick={handleExport} disabled={Boolean(rangeError) || entries.length === 0}>
            Export .ics
          </Button>
        </>
      }
    >
      <div className="export-form">
        <fieldset className="export-fieldset">
          <legend className="form-label">Date range</legend>
          <div className="segmented" role="radiogroup" aria-label="Date range preset">
            {EXPORT_PRESETS.map((option) => (
              <label key={option.value} className="segmented-option">
                <input type="radio" name={presetName} value={option.value} checked={preset === option.value} onChange={() => choosePreset(option.value)} />
                <span>{option.label}</span>
              </label>
            ))}
          </div>
          <div className="form-grid export-dates">
            <FormField label="Start date" error={rangeError?.field === 'from' ? rangeError.message : undefined}>
              <input className="input" type="date" value={range.from} onChange={(event) => setDate('from', event.target.value)} />
            </FormField>
            <FormField label="End date" error={rangeError?.field === 'to' ? rangeError.message : undefined}>
              <input className="input" type="date" value={range.to} onChange={(event) => setDate('to', event.target.value)} />
            </FormField>
          </div>
        </fieldset>

        <fieldset className="export-fieldset">
          <legend className="form-label">Options</legend>
          <label className="checkbox">
            <input type="checkbox" checked={includeCancelled} onChange={(event) => setIncludeCancelled(event.target.checked)} />
            <span>Include cancelled events</span>
          </label>
          <label className="checkbox">
            <input type="checkbox" checked={includeClosed} onChange={(event) => setIncludeClosed(event.target.checked)} />
            <span>Include closed opportunities</span>
          </label>
          <p className="form-hint">
            Closed means offered, rejected, withdrawn, or closed. Cancelled items are marked as cancelled in the file.
          </p>
        </fieldset>

        <div className="export-summary" role="status">
          {rangeError ? (
            <p className="text-muted">Fix the date range to see what will be exported.</p>
          ) : entries.length === 0 ? (
            <p className="export-empty">
              <CalendarX size={16} aria-hidden="true" />
              <span>Nothing to export between {formatRange(range.from, range.to)}.</span>
            </p>
          ) : (
            <>
              <p className="export-total">
                {pluralize(entries.length, 'item')} · {formatRange(range.from, range.to)}
              </p>
              <p className="text-muted">{breakdown.join(', ')}</p>
            </>
          )}
        </div>
      </div>
    </Modal>
  )
}
