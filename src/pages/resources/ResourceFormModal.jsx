import { Link } from 'react-router-dom'
import FormField from '../../components/ui/FormField.jsx'
import TagInput from '../../components/ui/TagInput.jsx'
import EntityPicker from '../../components/workspace/EntityPicker.jsx'
import RecordFormModal from '../../components/workspace/RecordFormModal.jsx'
import { RESOURCE_CATEGORIES } from '../../data/schema.js'
import { useRecordForm } from '../../hooks/useRecordForm.js'
import { useSaveRecord } from '../../hooks/useSaveRecord.js'
import { RESOURCE_ENTITY_FILTERS, findDuplicateUrl, resourceHref } from '../../selectors/resources.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import Rich from '../../i18n/Rich.jsx'
import { t } from '../../i18n/index.js'

/**
 * Add / edit a Resource (V0.4 §4.2). Render only while open. record: existing or null.
 * A URL matching another resource after normalization shows a hint with a
 * link to it (FR-RD-07); it never blocks saving.
 */
export default function ResourceFormModal({ record, onClose, onSaved }) {
  const { workspace } = useWorkspace()
  const save = useSaveRecord('resources')
  const form = useRecordForm('resources', record)
  const { values, bind, errors, setField } = form
  const editing = Boolean(record)
  const [duplicate] = findDuplicateUrl(workspace, values.url, record?.id)

  const handleSubmit = () => {
    const saved = save(form, record)
    if (!saved) return
    onSaved?.(saved)
    onClose()
  }

  return (
    <RecordFormModal
      open
      title={t(editing ? 'resources.edit' : 'resources.add')}
      description={t('forms.requiredNote')}
      form={form}
      editing={editing}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <fieldset className="form-section">
        <legend className="form-section-title">{t('forms.sections.basic')}</legend>
        <div className="form-grid">
          <FormField label={t('fields.resources.name')} required error={errors.name} className="form-field--wide">
            <input className="input" autoComplete="off" {...bind('name')} />
          </FormField>
          <FormField
            label={t('fields.resources.url')}
            required
            error={errors.url}
            hint={
              duplicate ? (
                <span role="status">
                  <Rich
                    text={t('resources.duplicateHint')}
                    values={{
                      link: (
                        <Link to={resourceHref(duplicate.id)} target="_blank" rel="noopener">
                          {duplicate.name}
                        </Link>
                      ),
                    }}
                  />
                </span>
              ) : undefined
            }
            className="form-field--wide"
          >
            <input className="input" type="url" inputMode="url" placeholder="https://" autoComplete="off" {...bind('url')} />
          </FormField>
          <FormField label={t('fields.resources.category')} required error={errors.category}>
            <select className="select" {...bind('category')}>
              <option value="">{t('forms.selectCategory')}</option>
              {RESOURCE_CATEGORIES.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>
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
      </fieldset>

      {/* FR-RD-04: links to any number of Industry, Company and Role records. */}
      <fieldset className="form-section">
        <legend className="form-section-title">{t('resources.form.links')}</legend>
        <p className="form-hint">{t('resources.form.linksHint')}</p>
        <div className="form-grid">
          {RESOURCE_ENTITY_FILTERS.map(({ collection, field }) => (
            <EntityPicker
              key={field}
              collection={collection}
              multiple
              label={t(`fields.resources.${field}`)}
              value={values[field]}
              error={errors[field]}
              onChange={(ids) => setField(field, ids)}
            />
          ))}
        </div>
      </fieldset>
    </RecordFormModal>
  )
}
