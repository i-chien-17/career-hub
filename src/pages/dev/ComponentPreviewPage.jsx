/**
 * TEMPORARY component preview (P2). Development builds only (see App.jsx).
 * Must be removed before P3 ends (03_UI_Spec §6 P2).
 */
import { Briefcase, CalendarClock, Plus, SearchX } from 'lucide-react'
import { useState } from 'react'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Button from '../../components/ui/Button.jsx'
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx'
import EmptyState from '../../components/ui/EmptyState.jsx'
import ExternalLink from '../../components/ui/ExternalLink.jsx'
import FilterSelect from '../../components/ui/FilterSelect.jsx'
import FormField from '../../components/ui/FormField.jsx'
import Modal from '../../components/ui/Modal.jsx'
import RecordList from '../../components/ui/RecordList.jsx'
import RowActions from '../../components/ui/RowActions.jsx'
import SearchInput from '../../components/ui/SearchInput.jsx'
import StatCard from '../../components/ui/StatCard.jsx'
import StatusBadge from '../../components/ui/StatusBadge.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import TagList from '../../components/ui/TagList.jsx'
import { useToast } from '../../state/useToast.js'

const SAMPLE_ROWS = [
  { id: '1', company: 'Company A', position: 'Data Intern', category: 'Internship', status: 'Preparing', deadline: '2026-12-20' },
  { id: '2', company: 'Company B', position: 'Business Analyst', category: 'Full-time', status: 'Applied', deadline: null },
  { id: '3', company: 'Company C', position: 'Consulting Intern', category: 'Internship', status: 'Interviewing', deadline: '2026-12-28' },
]

const STATUS_TONES = { Preparing: 'warning', Applied: 'info', Interviewing: 'primary' }

function Section({ title, children }) {
  return (
    <section className="card" style={{ display: 'grid', gap: 16, marginBottom: 20 }}>
      <h2 style={{ fontSize: 'var(--font-size-lg)' }}>{title}</h2>
      {children}
    </section>
  )
}

const row = { display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }

export default function ComponentPreviewPage() {
  const { showToast } = useToast()
  const [modalOpen, setModalOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [tags, setTags] = useState(['SQL', 'Python'])
  const [demoTags, setDemoTags] = useState(['SQL'])
  const [confirmResult, setConfirmResult] = useState('No action yet.')
  const [company, setCompany] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const companyError = submitted && !company.trim() ? 'Company is required.' : undefined

  const filteredRows = SAMPLE_ROWS.filter(
    (r) =>
      (!category || r.category === category) &&
      `${r.company} ${r.position}`.toLowerCase().includes(search.trim().toLowerCase()),
  )

  return (
    <>
      <PageHeader
        title="Component Preview"
        description="Temporary P2 page (development only). Removed before P3 ends."
        actions={<Button variant="primary" icon={Plus} onClick={() => setModalOpen(true)}>Open Modal</Button>}
      />

      <Section title="Button">
        <div style={row}>
          <Button variant="primary" icon={Plus}>Primary</Button>
          <Button>Secondary</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="ghost">Ghost</Button>
          <Button size="sm">Small</Button>
          <Button disabled>Disabled</Button>
          <Button icon={Plus} aria-label="Add (icon only)" />
        </div>
      </Section>

      <Section title="StatusBadge · TagList">
        <div style={row}>
          {['neutral', 'primary', 'info', 'success', 'warning', 'danger', 'muted'].map((tone) => (
            <StatusBadge key={tone} tone={tone} label={tone} />
          ))}
        </div>
        <TagList tags={['SQL', 'Python', 'Excel', '資料分析', 'Tableau']} max={3} />
      </Section>

      <Section title="StatCard">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
          <StatCard label="Saved Opportunities" value={12} icon={Briefcase} to="/opportunities" />
          <StatCard label="Upcoming Deadlines" value={3} icon={CalendarClock} tone="accent" hint="Next 14 days" />
          <StatCard label="Overdue" value={1} tone="danger" />
        </div>
      </Section>

      <Section title="SearchInput · FilterSelect · RecordList · RowActions">
        <div className="toolbar">
          <SearchInput value={search} onChange={setSearch} label="Search opportunities" placeholder="Search company or role…" />
          <FilterSelect
            label="Category"
            value={category}
            onChange={setCategory}
            allLabel="All categories"
            options={[
              { value: 'Internship', label: 'Internship' },
              { value: 'Full-time', label: 'Full-time' },
            ]}
          />
        </div>
        <RecordList
          caption="Sample opportunities"
          rows={filteredRows}
          columns={[
            { key: 'company', header: 'Company', primary: true },
            { key: 'position', header: 'Position' },
            { key: 'category', header: 'Category' },
            { key: 'status', header: 'Status', render: (r) => <StatusBadge label={r.status} tone={STATUS_TONES[r.status]} /> },
            { key: 'deadline', header: 'Deadline' },
            {
              key: 'actions',
              header: 'Actions',
              actions: true,
              render: (r) => (
                <RowActions
                  recordLabel={`${r.company} · ${r.position}`}
                  onView={() => showToast({ message: `View ${r.company}`, type: 'info' })}
                  onEdit={() => setModalOpen(true)}
                  onDelete={() => setConfirmOpen(true)}
                />
              ),
            },
          ]}
          emptyState={
            <EmptyState
              icon={SearchX}
              title="No matching opportunities"
              description="Try a different search or clear the filters."
              action={<Button onClick={() => { setSearch(''); setCategory('') }}>Clear filters</Button>}
            />
          }
        />
      </Section>

      <Section title="EmptyState">
        <EmptyState
          title="No opportunities yet"
          description="Add your first job, internship, or program to start tracking it."
          action={<Button variant="primary" icon={Plus}>Add Opportunity</Button>}
        />
      </Section>

      <Section title="ExternalLink">
        <ul style={{ display: 'grid', gap: 6, margin: 0, paddingLeft: 20 }}>
          <li>Valid: <ExternalLink href="https://example.com/jobs/123" /></li>
          <li>Valid with text: <ExternalLink href="https://example.com">Company careers page</ExternalLink></li>
          <li>Refused (javascript:): <ExternalLink href="javascript:alert(1)" /></li>
          <li>Refused (no protocol): <ExternalLink href="example.com" /></li>
        </ul>
      </Section>

      <Section title="Modal (focus trap)">
        <p className="text-muted">
          Open the modal, then press Tab and Shift+Tab repeatedly. Focus should cycle through: Close (×) →
          Company → Category → Skills → Responsibilities → toast button → Cancel → Save → back to Close.
          It must never reach the browser address bar.
        </p>
        <div style={row}>
          <Button variant="primary" onClick={() => setModalOpen(true)}>Open Modal</Button>
        </div>
      </Section>

      <Section title="ConfirmDialog">
        <p className="text-muted">
          Expected: focus starts on Cancel; clicking the dark backdrop does nothing; Esc or Cancel closes;
          Delete confirms. (The trash icons in the RecordList above open the same dialog.)
        </p>
        <div style={row}>
          <Button variant="danger" onClick={() => setConfirmOpen(true)}>Delete sample record…</Button>
          <span className="text-muted" aria-live="polite">Last result: {confirmResult}</span>
        </div>
      </Section>

      <Section title="TagInput">
        <p className="text-muted">
          Try: type a word + Enter · type “a, b,” (comma adds) · paste “Excel, Tableau” or several lines ·
          Backspace in the empty input removes the last chip · “sql” or “SQL ” is ignored as a duplicate ·
          type text then Tab away (it is added on blur) · Enter must not submit anything.
        </p>
        <FormField label="Skills (standalone demo)" hint="Press Enter or comma to add. Backspace removes the last one.">
          <TagInput value={demoTags} onChange={setDemoTags} placeholder="e.g. Python" />
        </FormField>
        <p className="text-muted">
          Current value: <code>{JSON.stringify(demoTags)}</code>
        </p>
        <div style={row}>
          <Button size="sm" onClick={() => setDemoTags(['SQL'])}>Reset to ["SQL"]</Button>
        </div>
      </Section>

      <Section title="Toast">
        <div style={row}>
          <Button onClick={() => showToast({ message: 'Opportunity saved.' })}>Success toast</Button>
          <Button onClick={() => showToast({ message: 'Exported 24 records.', type: 'info' })}>Info toast</Button>
          <Button onClick={() => showToast({ message: 'Could not save: storage is full.', type: 'error' })}>Error toast</Button>
        </div>
      </Section>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Opportunity"
        description="Form layout preview. Nothing is saved."
        footer={
          <>
            <Button onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="primary" type="submit" form="preview-form">Save</Button>
          </>
        }
      >
        <form
          id="preview-form"
          noValidate
          style={{ display: 'grid', gap: 16 }}
          onSubmit={(event) => {
            event.preventDefault()
            setSubmitted(true)
            if (!company.trim()) return
            setModalOpen(false)
            setSubmitted(false)
            setCompany('')
            showToast({ message: 'Saved (preview only).' })
          }}
        >
          <FormField label="Company" required error={companyError} hint="Submit empty to see validation.">
            <input className="input" value={company} onChange={(e) => setCompany(e.target.value)} />
          </FormField>
          <FormField label="Category" required>
            <select className="select" defaultValue="internship">
              <option value="internship">Internship</option>
              <option value="full_time">Full-time</option>
            </select>
          </FormField>
          <FormField label="Skills" hint="Press Enter or comma to add. Backspace removes the last one.">
            <TagInput value={tags} onChange={setTags} />
          </FormField>
          <FormField label="Responsibilities" hint="One item per line.">
            <textarea className="textarea" />
          </FormField>
          <Button onClick={() => showToast({ message: 'Toast above an open modal.', type: 'error' })}>
            Show toast while modal is open
          </Button>
        </form>
      </Modal>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete opportunity?"
        message="2 reviews and 1 calendar event are linked to this opportunity. The links will be removed; those records will be kept."
        confirmLabel="Delete"
        onCancel={() => {
          setConfirmOpen(false)
          setConfirmResult('Cancelled.')
        }}
        onConfirm={() => {
          setConfirmOpen(false)
          setConfirmResult('Confirmed (Delete).')
          showToast({ message: 'Deleted (preview only).' })
        }}
      />
    </>
  )
}
