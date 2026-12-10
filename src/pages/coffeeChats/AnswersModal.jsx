import { useId, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { selectedQuestionText } from '../../config/coffeeChatQuestions.js'
import { chatQuestions } from '../../selectors/coffeeChats.js'
import { t } from '../../i18n/index.js'

/**
 * Record answers for every question of a chat in one form (V0.3 §3.4 C).
 * Questions that are not built-in can also be reworded here. Render only while open.
 * onSave(edits) with { [entryId]: { answer, text? } } returns true when saved.
 */
export default function AnswersModal({ chat, onSave, onClose }) {
  const formId = useId()
  const questions = chatQuestions(chat)
  const [values, setValues] = useState(() =>
    Object.fromEntries(questions.map((entry) => [entry.id, { answer: entry.answer ?? '', ...(entry.builtinKey ? {} : { text: entry.text }) }])),
  )
  const [errors, setErrors] = useState({})

  const setValue = (id, field, value) => {
    setValues((current) => ({ ...current, [id]: { ...current[id], [field]: value } }))
    if (field === 'text') setErrors((current) => ({ ...current, [id]: undefined }))
  }

  const submit = (event) => {
    event.preventDefault()
    const missing = Object.fromEntries(
      Object.entries(values)
        .filter(([, value]) => 'text' in value && !value.text.trim())
        .map(([id]) => [id, t('coffeeChats.questions.textRequired')]),
    )
    if (Object.keys(missing).length) {
      setErrors(missing)
      requestAnimationFrame(() => document.querySelector(`#${CSS.escape(formId)} [aria-invalid="true"]`)?.focus())
      return
    }
    if (onSave(values)) onClose()
  }

  return (
    <Modal
      open
      size="lg"
      title={t('coffeeChats.questions.answersTitle')}
      description={t('coffeeChats.questions.answersDescription')}
      onClose={onClose}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary" form={formId}>
            {t('common.saveChanges')}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={submit} className="answers-form">
        {questions.map((entry, index) => (
          <fieldset key={entry.id} className="answer-item">
            <legend className="answer-question">
              <span className="answer-number">{index + 1}.</span> {entry.builtinKey ? selectedQuestionText(entry) : t('coffeeChats.questions.ownTag')}
            </legend>
            {!entry.builtinKey && (
              <FormField label={t('coffeeChats.questions.questionText', { index: index + 1 })} required error={errors[entry.id]}>
                <input className="input" value={values[entry.id].text} onChange={(event) => setValue(entry.id, 'text', event.target.value)} />
              </FormField>
            )}
            <FormField label={t('coffeeChats.questions.answerFor', { index: index + 1 })}>
              <textarea
                className="textarea"
                rows={3}
                value={values[entry.id].answer}
                onChange={(event) => setValue(entry.id, 'answer', event.target.value)}
              />
            </FormField>
          </fieldset>
        ))}
      </form>
    </Modal>
  )
}
