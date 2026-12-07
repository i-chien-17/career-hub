import { Link } from 'react-router-dom'
import { toKnowledgeSearchParams, DEFAULT_KNOWLEDGE_QUERY } from '../../selectors/knowledge.js'

/**
 * Tags / roles / skills as links that open the Knowledge Library filtered
 * by that value (02 §A3: filter by role, skill, and tags).
 * param: 'tag' | 'role' | 'skill'
 */
export default function LinkedTags({ items = [], param, label, max }) {
  if (!items.length) return null
  const visible = max ? items.slice(0, max) : items
  const hidden = items.length - visible.length
  const noun = { tag: 'tag', role: 'role', skill: 'skill' }[param]

  return (
    <ul className="tag-list" aria-label={label}>
      {visible.map((value) => (
        <li key={value}>
          <Link
            className="tag tag--link"
            to={`/knowledge?${toKnowledgeSearchParams({ ...DEFAULT_KNOWLEDGE_QUERY, [param]: value })}`}
            aria-label={`Show knowledge with ${noun} ${value}`}
          >
            {value}
          </Link>
        </li>
      ))}
      {hidden > 0 && (
        <li className="tag tag--more" title={items.slice(visible.length).join(', ')}>
          {`+${hidden}`}
        </li>
      )}
    </ul>
  )
}
