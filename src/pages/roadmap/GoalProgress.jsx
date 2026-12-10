import { t } from '../../i18n/index.js'

/**
 * Goal progress (V0.3 §3.3): completed milestones ÷ all milestones.
 * With no milestones it says "No milestones yet" instead of showing 0%.
 * progress: { total, completed, percent | null } from goalProgress().
 */
export default function GoalProgress({ title, progress }) {
  if (progress.percent === null) {
    return <p className="goal-progress goal-progress--empty text-muted">{t('roadmap.noMilestones')}</p>
  }
  const label = t('roadmap.progressLabel', { completed: progress.completed, count: progress.total })
  return (
    <div className="goal-progress">
      <div
        className="progress-bar"
        role="progressbar"
        aria-label={t('roadmap.progressAria', { title })}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress.percent}
        aria-valuetext={label}
      >
        <span className="progress-bar-fill" style={{ width: `${progress.percent}%` }} />
      </div>
      <p className="goal-progress-label">
        <span className="goal-progress-percent">{t('roadmap.percent', { percent: progress.percent })}</span>
        <span className="text-muted">{label}</span>
      </p>
    </div>
  )
}
