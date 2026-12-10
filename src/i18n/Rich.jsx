import { Fragment } from 'react'

/**
 * Renders a translated template whose {placeholders} are React nodes, so a
 * sentence can keep inline markup in any word order:
 *   <Rich text={t('settings.data.note')} values={{ personal: <strong>{t('workspace.personal')}</strong> }} />
 * Pass the template untranslated-params (t(key) leaves unknown {names} as is).
 */
export default function Rich({ text, values = {} }) {
  const parts = String(text).split(/(\{\w+\})/g)
  return parts.map((part, index) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1]
    return <Fragment key={index}>{name && Object.hasOwn(values, name) ? values[name] : part}</Fragment>
  })
}
