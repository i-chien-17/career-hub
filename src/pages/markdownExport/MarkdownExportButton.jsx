import { FileDown } from 'lucide-react'
import { useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import { t } from '../../i18n/index.js'
import MarkdownExportModal from './MarkdownExportModal.jsx'

/** Page-header "Export Markdown" button that opens the preview (V0.4 F08). */
export default function MarkdownExportButton({ collection, record }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button icon={FileDown} onClick={() => setOpen(true)}>
        {t('markdownExport.open')}
      </Button>
      {open && <MarkdownExportModal collection={collection} record={record} onClose={() => setOpen(false)} />}
    </>
  )
}
