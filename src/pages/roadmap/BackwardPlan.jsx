import { AlertTriangle, Flag } from 'lucide-react'
import { ROADMAP_ACTION_STATUSES, ROADMAP_STATUSES, getLabel } from '../../data/schema.js'
import { backwardPlan, planWarningCount } from '../../selectors/roadmap.js'
import { formatDate } from '../../utils/format.js'
import { t } from '../../i18n/index.js'

/**
 * Backward planning (V0.4 FR-RM-03): from the goal's target date back to
 * today — milestones latest first, each with its actions latest first.
 * A milestone dated after the goal, or an action due after its milestone,
 * gets a warning. Read-only: changes are made in the Plan view.
 */
export default function BackwardPlan({ workspace, goal }) {
  const plan = backwardPlan(workspace, goal)
  const warnings = planWarningCount(plan)
  const date = (value) => (value ? formatDate(value) : t('roadmap.backward.noDate'))

  return (
    <div className="backward-plan">
      <p className="section-description">{t('roadmap.backward.intro')}</p>
      {warnings > 0 && (
        <p className="date-warning" role="status">
          <AlertTriangle size={16} aria-hidden="true" />
          {t('roadmap.backward.warnings', { count: warnings })}
        </p>
      )}
      <ol className="backward-list">
        <li className="backward-goal">
          <Flag size={16} aria-hidden="true" />
          <span className="backward-date">{date(goal.targetDate)}</span>
          <strong>{t('roadmap.backward.goal', { title: goal.title })}</strong>
        </li>
        {plan.map(({ milestone, lateForGoal, actions }) => (
          <li key={milestone.id} className="backward-milestone">
            <div className="backward-row">
              <span className="backward-date">{date(milestone.targetDate)}</span>
              <span className="backward-title">{milestone.title}</span>
              <span className="text-muted">{getLabel(ROADMAP_STATUSES, milestone.status)}</span>
            </div>
            {lateForGoal && <p className="date-warning">{t('roadmap.backward.milestoneLate')}</p>}
            {actions.length > 0 && (
              <ol className="backward-actions">
                {actions.map(({ action, lateForMilestone }) => (
                  <li key={action.id}>
                    <div className="backward-row">
                      <span className="backward-date">{date(action.dueDate)}</span>
                      <span className={`backward-title${action.status === 'completed' ? ' action-title--done' : ''}`}>{action.title}</span>
                      <span className="text-muted">{getLabel(ROADMAP_ACTION_STATUSES, action.status)}</span>
                    </div>
                    {lateForMilestone && <p className="date-warning">{t('roadmap.backward.actionLate')}</p>}
                  </li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
