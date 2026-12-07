import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useWorkspace } from '../../state/useWorkspace.js'

/**
 * Shown inside an open form when another tab changed the workspace after the
 * form opened (02 §C3). The form keeps its input; nothing is cleared.
 */
export default function ExternalChangeNotice({ editing = false }) {
  const { externalChangeCount } = useWorkspace()
  const [countWhenOpened] = useState(externalChangeCount)

  if (externalChangeCount === countWhenOpened) return null
  return (
    <div className="notice notice--warning" role="status">
      <RefreshCw size={16} aria-hidden="true" />
      <p>
        This workspace was updated in another tab. Your input here has been kept.
        {editing ? ' Saving will overwrite this record with the values in this form.' : ''}
      </p>
    </div>
  )
}
