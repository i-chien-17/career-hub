import { t } from '../../i18n/index.js'
/**
 * Read-only list of tags. Renders nothing for an empty list.
 * `max` limits visible tags and shows "+N" for the rest.
 */
export default function TagList({ tags = [], max, label = t('common.tags') }) {
  if (!tags.length) return null
  const visible = max ? tags.slice(0, max) : tags
  const hidden = tags.length - visible.length

  return (
    <ul className="tag-list" aria-label={label}>
      {visible.map((tag) => (
        <li key={tag} className="tag">
          {tag}
        </li>
      ))}
      {hidden > 0 && (
        <li className="tag tag--more" title={tags.slice(visible.length).join(', ')}>
          {`+${hidden}`}
        </li>
      )}
    </ul>
  )
}
