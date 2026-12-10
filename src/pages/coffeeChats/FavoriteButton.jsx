import { Star } from 'lucide-react'
import Button from '../../components/ui/Button.jsx'
import { useToast } from '../../state/useToast.js'
import { useWorkspace } from '../../state/useWorkspace.js'
import { t } from '../../i18n/index.js'

/**
 * Favourite toggle for a bank question (V0.3 §3.4 A, D15): built-in ones are
 * stored in settings.favoriteBuiltinQuestionKeys, custom ones in their own
 * `favorite` field.
 */
export default function FavoriteButton({ item }) {
  const { setBuiltinQuestionFavorite, updateRecord } = useWorkspace()
  const { showToast } = useToast()

  const toggle = () => {
    const next = !item.favorite
    const result =
      item.source === 'builtin' ? setBuiltinQuestionFavorite(item.key, next) : updateRecord('coffeeChatQuestions', item.id, { favorite: next })
    if (result.ok && result.changed !== false) showToast({ message: t(next ? 'coffeeChats.bank.favorited' : 'coffeeChats.bank.unfavorited') })
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      icon={Star}
      className={`favorite-button${item.favorite ? ' favorite-button--on' : ''}`}
      aria-pressed={item.favorite}
      aria-label={t(item.favorite ? 'coffeeChats.bank.unfavorite' : 'coffeeChats.bank.favorite', { text: item.text })}
      onClick={toggle}
    />
  )
}
