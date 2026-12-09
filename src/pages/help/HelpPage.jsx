import { useEffect } from 'react'
import { Link, useLocation } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import { DEFAULT_EVALUATION_WEIGHTS, EVALUATION_DIMENSIONS } from '../../data/schema.js'

/** Table of contents; ids are linked from tips and Settings (/help#id). */
const SECTIONS = [
  { id: 'about', title: 'What Career Hub is for' },
  { id: 'sections', title: 'Sections at a glance' },
  { id: 'workspaces', title: 'Personal and Demo workspaces' },
  { id: 'adding', title: 'Adding records' },
  { id: 'evaluation', title: 'Opportunity Priority Score' },
  { id: 'calendar-and-events', title: 'Calendar events and enterprise events' },
  { id: 'calendar-export', title: 'Exporting to your calendar (.ics)' },
  { id: 'backup', title: 'Backups and storage limits' },
]

const MODULES = [
  { to: '/', name: 'Dashboard', text: "Today's priorities, upcoming deadlines and events, and recent activity. Quick Add creates any record." },
  { to: '/opportunities', name: 'Opportunities', text: 'Jobs, internships, and programs you track, with status, deadline, and an optional evaluation.' },
  { to: '/knowledge', name: 'Knowledge Library', text: 'Articles, industry research, and skill notes, linkable to your internships and projects.' },
  {
    to: '/experience',
    name: 'Experience Hub',
    text: 'Internships, projects, reviews (lessons learned), resume versions, and your career profile.',
  },
  { to: '/calendar', name: 'Career Calendar', text: 'A month view of everything with a date. It can be exported as an .ics file.' },
  { to: '/events', name: 'Enterprise Events', text: 'Company briefings, career fairs, company visits, and workshops, with registration deadlines.' },
  { to: '/inbox', name: 'Career Inbox', text: 'A quick place for ideas, questions, and resources to sort out later.' },
  { to: '/settings', name: 'Settings', text: 'Backups, workspaces, evaluation weights, and these tips.' },
]

const percent = (value) => `${value}%`

/** Help / Usage Guide (04 §3.6): reachable from Settings and from first-use tips. */
export default function HelpPage() {
  const { hash } = useLocation()

  // /help#evaluation scrolls to that section (also when following a tip's link).
  useEffect(() => {
    if (!hash) return
    document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' })
  }, [hash])

  return (
    <>
      <PageHeader title="Help & Guide" description="How Career Hub works, what each section is for, and where your data is kept." />

      <div className="help-layout">
        <nav className="card help-toc" aria-labelledby="help-toc-title">
          <h2 id="help-toc-title" className="help-toc-title">
            On this page
          </h2>
          <ol>
            {SECTIONS.map((section) => (
              <li key={section.id}>
                <Link to={{ hash: section.id }}>{section.title}</Link>
              </li>
            ))}
          </ol>
        </nav>

        <div className="help-sections">
          <HelpSection id="about">
            <p>
              Career Hub keeps your career planning in one place: the opportunities you are considering, what you learn, your
              experience and resumes, and the dates that matter. It is a personal tool — there is no account, and your data stays in
              this browser.
            </p>
          </HelpSection>

          <HelpSection id="sections">
            <dl className="help-modules">
              {MODULES.map((module) => (
                <div key={module.to}>
                  <dt>
                    <Link to={module.to}>{module.name}</Link>
                  </dt>
                  <dd>{module.text}</dd>
                </div>
              ))}
            </dl>
          </HelpSection>

          <HelpSection id="workspaces">
            <ul>
              <li>
                <strong>Personal</strong> holds your own data. Only Personal is exported and imported as a backup.
              </li>
              <li>
                <strong>Demo</strong> is filled with fictional sample data — the companies, people, and events in it are made up. Use it to
                try features freely; Settings can reset it at any time.
              </li>
              <li>The two workspaces are stored separately and never mix. Switch between them at the top of the page.</li>
            </ul>
          </HelpSection>

          <HelpSection id="adding">
            <ul>
              <li>
                <strong>Quick Add</strong> on the Dashboard creates any kind of record: an opportunity, knowledge item, internship,
                project, review, calendar event, enterprise event, or inbox item.
              </li>
              <li>Each section also has its own Add button at the top of the page.</li>
              <li>
                Not sure where something belongs yet? Write it down in the <Link to="/inbox">Career Inbox</Link> and sort it out later.
              </li>
              <li>
                Links between records — such as a knowledge item and the project it helped with, or the resume version used for an
                application — are added from the record's detail page or form.
              </li>
            </ul>
          </HelpSection>

          <HelpSection id="evaluation">
            <p>
              You can rate an opportunity from 1 to 5 on five dimensions. Career Hub combines the ratings with your weights into a{' '}
              <strong>Priority Score from 20 to 100</strong>.
            </p>
            <p className="help-callout">
              The score shows how much <em>you</em> want to pursue an opportunity, based on your own judgment. It is not a chance of
              getting an offer.
            </p>
            <table className="help-table">
              <caption className="visually-hidden">Evaluation dimensions and default weights</caption>
              <thead>
                <tr>
                  <th scope="col">Dimension</th>
                  <th scope="col">What to consider</th>
                  <th scope="col">Default weight</th>
                </tr>
              </thead>
              <tbody>
                {EVALUATION_DIMENSIONS.map((dimension) => (
                  <tr key={dimension.key}>
                    <th scope="row">{dimension.label}</th>
                    <td>{dimension.description}</td>
                    <td>{percent(DEFAULT_EVALUATION_WEIGHTS[dimension.key])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <ul>
              <li>Score = the sum of (rating ÷ 5 × weight). All five ratings are needed; otherwise the opportunity shows “Not evaluated”.</li>
              <li>
                Change the weights in <Link to="/settings#evaluation-weights">Settings</Link>. A weight of 0% leaves that dimension out.
              </li>
              <li>The score is shown next to the deadline, never combined with it — check both when deciding what to do first.</li>
            </ul>
          </HelpSection>

          <HelpSection id="calendar-and-events">
            <p>The Career Calendar shows several kinds of items together:</p>
            <ul>
              <li>
                <strong>Calendar events</strong> are entries you add on the calendar itself — interviews, personal tasks, reminders.
              </li>
              <li>
                <strong>Enterprise events</strong> are managed in <Link to="/events">Enterprise Events</Link>. They appear on the calendar
                automatically, together with their registration deadlines, so there is no need to add them twice.
              </li>
              <li>
                <strong>Opportunity deadlines</strong> come from the deadline you set on each opportunity.
              </li>
            </ul>
            <p>
              Calendar events of type Career Event or Workshop that you created before Enterprise Events existed stay as they are; they
              are not converted. You can keep them, or re-create them as enterprise events to track registration and status.
            </p>
          </HelpSection>

          <HelpSection id="calendar-export">
            <p>
              <strong>Export .ics</strong> on the Career Calendar downloads a file that Google Calendar, Apple Calendar, and Outlook can
              import. Choose a date range; cancelled events and closed opportunities are left out unless you include them.
            </p>
            <ul>
              <li>The file is a one-time copy, not a live subscription. After changing something in Career Hub, export again.</li>
              <li>Times use your local time zone as entered, without time-zone conversion.</li>
              <li>Whether re-importing updates or duplicates items depends on your calendar app.</li>
            </ul>
          </HelpSection>

          <HelpSection id="backup">
            <ul>
              <li>All data is stored in this browser's LocalStorage. Nothing is sent to a server, and nothing syncs between devices.</li>
              <li>
                Clearing browsing data, private/incognito mode, or another browser or device can remove your data or make it
                unavailable.
              </li>
              <li>
                Export a JSON backup regularly from <Link to="/settings">Settings</Link> and keep it somewhere safe. Importing a backup
                replaces the Personal workspace.
              </li>
              <li>Browsers limit LocalStorage to a few megabytes, which is plenty for text records; files and images are not stored.</li>
            </ul>
          </HelpSection>
        </div>
      </div>
    </>
  )
}

function HelpSection({ id, children }) {
  const { title } = SECTIONS.find((section) => section.id === id)
  return (
    <section className="card help-section" aria-labelledby={`${id}-title`} id={id}>
      <h2 id={`${id}-title`} className="section-title">
        {title}
      </h2>
      {children}
    </section>
  )
}
