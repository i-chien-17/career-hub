/**
 * 繁體中文介面文字。Key 必須與 en.js 完全一致（由 i18n 測試檢查）。
 * 用詞依 docs/09_V0.3_zh-TW_Glossary.md。
 */
export default {
  language: {
    pickerLabel: '介面語言',
    settingsTitle: '語言',
    settingsDescription:
      '選擇介面語言。只會改變介面文字與訊息，你輸入的資料維持原樣。此設定同時套用於個人與示範資料，且不包含在匯出的資料中。',
  },

  nav: {
    mainNavigation: '主要導覽',
    openNavigation: '開啟導覽選單',
    closeNavigation: '關閉導覽選單',
    groups: {
      jobSearch: '求職',
      growth: '成長',
      planning: '規劃',
    },
    items: {
      dashboard: '總覽',
      opportunities: '職涯機會',
      events: '企業活動',
      knowledge: '知識庫',
      experience: '經歷中心',
      coffeeChats: 'Coffee Chat',
      inbox: '職涯收集箱',
      roadmap: '職涯藍圖',
      calendar: '職涯行事曆',
      settings: '設定',
      help: '使用說明',
    },
  },

  pageTitles: {
    opportunityDetails: '職涯機會詳情',
    knowledgeDetails: '知識詳情',
    eventDetails: '活動詳情',
    goalDetails: '目標詳情',
    coffeeChatDetails: 'Coffee Chat詳情',
    notFound: '找不到頁面',
  },

  deadline: {
    overdue: { other: '已逾期{count}天' },
    dueToday: '今天截止',
    dueTomorrow: '明天截止',
    inDays: { other: '{count}天後' },
  },

  validation: {
    required: '請填寫{label}。',
    invalidValue: '{label}的值無效。',
    mustBeText: '{label}必須是文字。',
    unsupportedValue: '{label}不支援「{value}」這個值。',
    invalidDate: '{label}必須是有效日期（YYYY-MM-DD）。',
    invalidTime: '{label}必須是有效時間（HH:mm）。',
    invalidUrl: '{label}必須是以http://或https://開頭的完整網址。',
    mustBeTextList: '{label}必須是文字清單。',
    mustBeBoolean: '{label}必須是true或false。',
    intRange: '{label}必須是{min}到{max}的整數。',
    intMin: '{label}必須是至少{min}的整數。',
    invalidReference: '{label}的參照無效。',
    mustBeIdList: '{label}必須是紀錄ID清單。',
    mustBeTimestamp: '{label}必須是ISO時間戳記。',
    idMissing: '缺少ID。',
    endDateBeforeStart: '結束日期不可早於開始日期。',
    allDayNoStartTime: '全天活動不可設定開始時間。',
    allDayNoEndTime: '全天活動不可設定結束時間。',
    startTimeRequired: '非全天活動必須填寫開始時間。',
    endTimeBeforeStart: '同一天內，結束時間不可早於開始時間。',
    notForWorkReviews: '工作回顧不適用{label}。',
    notForInterviewReviews: '面試心得不適用{label}。',
    danglingReference: '{label}：找不到此ID的{target}。',
    referenceTargets: {
      opportunities: '職涯機會',
      resumeVersions: '履歷版本',
      internships: '實習經歷',
      projects: '專案',
      inboxItems: '收集箱項目',
      roadmapGoals: '目標',
      roadmapMilestones: '里程碑',
    },
    mustBeObjectList: '{label}必須是項目清單。',
    itemNotObject: '{label}：第{index}項格式無效。',
    itemFieldRequired: '{label}：第{index}項缺少{part}。',
    itemFieldInvalid: '{label}：第{index}項的{part}無效。',
    itemDuplicateId: '{label}：第{index}項的ID與其他項目重複。',
    favoritesInvalid: '收藏的內建題目必須是題目代碼清單。',
    weightsInvalid: '評估權重缺少或無效。',
    weightRange: '{label}的權重必須是0到100的整數。',
    weightUnknown: '未知的評估權重「{key}」。',
    weightsTotal: '權重合計必須為100%（目前為{total}%）。',
  },
}
