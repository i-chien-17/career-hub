import { ClipboardCopy, Download, ShieldCheck, Users } from 'lucide-react'
import { useMemo, useRef } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { markdownFileName, recordToMarkdown } from '../../data/markdownExport.js'
import { useToast } from '../../state/useToast.js'
import { copyText } from '../../utils/clipboard.js'
import { downloadTextFile } from '../../utils/download.js'
import { t } from '../../i18n/index.js'

/**
 * Markdown export (V0.4 F08): the preview is exactly what is copied or
 * downloaded, and both actions are only here (§4.8). Coffee chats show a
 * third-party reminder that covers both. Nothing is changed or sent.
 * Render only while open.
 */
export default function MarkdownExportModal({ collection, record, onClose }) {
  const { showToast } = useToast()
  const previewRef = useRef(null)
  const markdown = useMemo(() => recordToMarkdown(collection, record), [collection, record])
  const fileName = useMemo(() => markdownFileName(collection, record), [collection, record])

  const copy = async () => {
    if (await copyText(markdown)) {
      showToast({ message: t('markdownExport.copied') })
    } else {
      previewRef.current?.focus()
      previewRef.current?.select()
      showToast({ type: 'error', message: t('markdownExport.copyFailed') })
    }
  }

  const download = () => {
    downloadTextFile(fileName, markdown, 'text/markdown;charset=utf-8')
    showToast({ message: t('markdownExport.downloaded', { file: fileName }) })
  }

  return (
    <Modal
      open
      size="lg"
      title={t('markdownExport.title')}
      description={t('markdownExport.description', { type: t(`markdownExport.types.${collection}`) })}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>{t('common.close')}</Button>
          <Button icon={ClipboardCopy} onClick={copy}>
            {t('markdownExport.copy')}
          </Button>
          <Button variant="primary" icon={Download} onClick={download}>
            {t('markdownExport.download')}
          </Button>
        </>
      }
    >
      {collection === 'coffeeChats' && (
        <p className="privacy-note" role="note">
          <Users size={16} aria-hidden="true" />
          <span>{t('markdownExport.thirdParty')}</span>
        </p>
      )}
      <p className="ai-import-origin">
        <ShieldCheck size={16} aria-hidden="true" />
        <span>{t('markdownExport.note')}</span>
      </p>
      <FormField label={t('markdownExport.preview')} hint={t('markdownExport.fileName', { file: fileName })}>
        <textarea ref={previewRef} className="textarea markdown-preview" rows={16} readOnly spellCheck={false} value={markdown} />
      </FormField>
    </Modal>
  )
}
