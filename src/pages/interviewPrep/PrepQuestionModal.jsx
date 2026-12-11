import { useId, useState } from 'react'
import Button from '../../components/ui/Button.jsx'
import FormField from '../../components/ui/FormField.jsx'
import Modal from '../../components/ui/Modal.jsx'
import { t } from '../../i18n/index.js'

/**
 * Add / edit one interview question with its answer draft (V0.4 FR-IP-04/05).
 * question: existing { question, answerDraft } or null.
 * onSubmit({ question, answerDraft }) → true when saved (the modal then closes).
 */
export default function PrepQuestionModal({ question, onSubmit, onClose }) {
  const formId = useId()
  const questionId = useId()
  const [text, setText] = useState(question?.question ?? '')
  const [answer, setAnswer] = useState(question?.answerDraft ?? '')
  const [error, setError] = useState('')
  const editing = Boolean(question)

  const submit = (event) => {
    event.preventDefault()
    if (!text.trim()) {
      setError(t('interviewPrep.questions.required'))
      document.getElementById(questionId)?.focus()
      return
    }
    if (onSubmit({ question: text.trim(), answerDraft: answer.trim() ? answer : null })) onClose()
  }

  return (
    <Modal
      open
      size="md"
      title={t(editing ? 'interviewPrep.questions.editTitle' : 'interviewPrep.questions.addTitle')}
      description={t('forms.requiredNote')}
      onClose={onClose}
      closeOnBackdrop={false}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" type="submit" form={formId}>
            {t(editing ? 'common.saveChanges' : 'interviewPrep.questions.add')}
          </Button>
        </>
      }
    >
      <form id={formId} className="form-grid" noValidate onSubmit={submit}>
        <FormField label={t('interviewPrep.questions.question')} required error={error} className="form-field--wide">
          <textarea
            id={questionId}
            className="textarea"
            rows={2}
            value={text}
            onChange={(event) => {
              setText(event.target.value)
              setError('')
            }}
          />
        </FormField>
        <FormField label={t('interviewPrep.questions.answerDraft')} hint={t('interviewPrep.questions.answerHint')} className="form-field--wide">
          <textarea className="textarea" rows={8} value={answer} onChange={(event) => setAnswer(event.target.value)} />
        </FormField>
      </form>
    </Modal>
  )
}
