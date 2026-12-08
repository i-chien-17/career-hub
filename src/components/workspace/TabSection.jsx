import { Plus } from 'lucide-react'
import { useId } from 'react'
import Button from '../ui/Button.jsx'

/** Heading, short description, and Add button for an Experience Hub tab. */
export default function TabSection({ title, description, addLabel, onAdd, children }) {
  const titleId = useId()
  return (
    <section aria-labelledby={titleId}>
      <div className="section-header">
        <div>
          <h2 id={titleId} className="section-title">
            {title}
          </h2>
          {description && <p className="section-description">{description}</p>}
        </div>
        {onAdd && (
          <Button variant="primary" icon={Plus} onClick={onAdd}>
            {addLabel}
          </Button>
        )}
      </div>
      {children}
    </section>
  )
}
