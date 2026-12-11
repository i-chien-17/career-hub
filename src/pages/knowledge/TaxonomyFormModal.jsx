import { Link } from 'react-router-dom'
import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { findSameName, taxonomyHref } from '../../selectors/taxonomy.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import Rich from '../../i18n/Rich.jsx'
import { t } from '../../i18n/index.js'

/**
 * Add / edit an Industry, Company or Role (V0.4 §4.1.1). Render only while open.
 * record: existing or null. defaults: prefilled values for a new record.
 * note: optional line under the title (e.g. "will be linked to this article").
 * A name matching another record of the same kind shows a hint with a link
 * (FR-KT-10); it never blocks saving.
 */
export default function TaxonomyFormModal({ collection, record, defaults, note, onClose, onSaved }) {
  const { workspace } = useWorkspace()
  const save = useSaveRecord(collection)
  const form = useRecordForm(collection, record, { defaults })
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)
  const sameName = findSameName(workspace, collection, values.name, record?.id)
  const noun = t(`records.noun.${collection}`)

  const handleSubmit = () => {
    const saved = save(form, record)
    if (!saved) return
    onSaved?.(saved)
    onClose()
  }

  return (
    <RecordFormModal
      open
      size="md"
      title={t(`taxonomy.${collection}.${editing ? 'edit' : 'add'}`)}
      description={note ? `${t('forms.requiredNote')} ${note}` : t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <div className="form-grid">
        <FormField
          label={t(`fields.${collection}.name`)}
          required
          error={errors.name}
          hint={
            sameName.length > 0 ? (
              <span role="status">
                <Rich
                  text={t('taxonomy.sameNameHint', { noun })}
                  values={{
                    link: (
                      <Link to={taxonomyHref(collection, sameName[0].id)} target="_blank" rel="noopener">
                        {sameName[0].name}
                      </Link>
                    ),
                  }}
                />
              </span>
            ) : undefined
          }
          className="form-field--wide"
        >
          <input className="input" autoComplete="off" {...bind('name')} />
        </FormField>
        {collection === 'companies' && (
          <FormField label={t('fields.companies.website')} error={errors.website} className="form-field--wide">
            <input className="input" type="url" inputMode="url" placeholder="https://" {...bind('website')} />
          </FormField>
        )}
        <FormField label={t('fields.common.description')} error={errors.description} className="form-field--wide">
          <textarea className="textarea" rows={3} {...bind('description')} />
        </FormField>
        <FormField label={t('fields.common.notes')} error={errors.notes} className="form-field--wide">
          <textarea className="textarea" rows={3} {...bind('notes')} />
        </FormField>
        <FormField label={t('fields.common.tags')} hint={t('forms.tagsHint')} error={errors.tags} className="form-field--wide">
          <TagInput value={values.tags} onChange={(tags) => setField('tags', tags)} />
        </FormField>
      </div>
    </RecordFormModal>
  )
}
