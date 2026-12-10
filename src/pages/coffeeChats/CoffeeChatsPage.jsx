import { useSearchParams } from 'react-router-dom'
import PageHeader from '../../components/layout/PageHeader.jsx'
import Tabs from '../../components/ui/Tabs.jsx'
import ChatsTab from './ChatsTab.jsx'
import QuestionBankTab from './QuestionBankTab.jsx'
import TipBanner from '../../components/ui/TipBanner.jsx'
import { TIP_IDS } from '../../config/tips.js'
import { t } from '../../i18n/index.js'

/** Tab order and URL keys (?tab=questions). */
const COFFEE_CHAT_TABS = [{ key: 'chats' }, { key: 'questions' }].map((tab) => ({
  ...tab,
  get label() {
    return t(`coffeeChats.tabs.${tab.key}`)
  },
}))
const DEFAULT_TAB = 'chats'

/** Coffee Chat (V0.3 §3.4): chat records and the question bank. */
export default function CoffeeChatsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = searchParams.get('tab')
  const activeTab = COFFEE_CHAT_TABS.some((tab) => tab.key === requested) ? requested : DEFAULT_TAB

  return (
    <>
      <PageHeader title={t('coffeeChats.title')} description={t('coffeeChats.description')} />
      <TipBanner id={TIP_IDS.coffeeChat} title={t('coffeeChats.tipTitle')} learnMoreTo="/help#coffee-chat">
        {t('coffeeChats.tipBody')}
      </TipBanner>
      <Tabs
        tabs={COFFEE_CHAT_TABS}
        activeKey={activeTab}
        idPrefix="coffee-chats"
        label={t('coffeeChats.sections')}
        onChange={(tab) => setSearchParams(tab === DEFAULT_TAB ? {} : { tab }, { replace: true })}
      />
      <div role="tabpanel" id="coffee-chats-panel" aria-labelledby={`coffee-chats-tab-${activeTab}`} className="tab-panel">
        {activeTab === 'questions' ? <QuestionBankTab /> : <ChatsTab />}
      </div>
    </>
  )
}
