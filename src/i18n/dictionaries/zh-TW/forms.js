/** 表單、詳細頁與列表頁共用的文字。 */
export default {
  forms: {
    requiredNote: '標示*的欄位為必填。',
    addHint: '按Enter或逗號新增。',
    tagsHint: '按Enter或逗號新增標籤。',
    closesWithoutSaving: '（會關閉此表單且不儲存）',
    selectCategory: '選擇類別',
    selectType: '選擇類型',
    oneDayHint: '單日活動請留空。',
    optionalHint: '選填。',
    httpOnlyHint: '僅限http或https連結。',
    date: '日期',
    time: '時間',
    sections: {
      basic: '基本資訊',
      notesAndTags: '備註與標籤',
      dateTime: '日期與時間',
      details: '詳細資料',
    },
  },

  saveRecord: {
    added: '已新增{title}。',
    saved: '已儲存{title}。',
    noChanges: '沒有需要儲存的變更。',
    deletedElsewhere: '這筆{noun}已在其他分頁中刪除，無法再儲存。請先複製需要的內容，再按取消。',
  },

  detail: {
    timestamps: '新增於{created} · 最後更新於{updated}',
    sourceLink: '來源連結',
    notFoundText: '可能已被刪除，或屬於另一個工作區。',
  },

  notFoundPage: {
    title: '找不到頁面',
    description: '你要找的頁面不存在。',
    goToDashboard: '前往總覽',
  },

  knowledgeLink: {
    failed: '無法儲存連結。{reason}',
    fallback: '無法儲存這個連結。',
    added: '已新增連結。',
    removed: '已移除連結。',
  },

  listPage: {
    clearFilters: '清除篩選',
    noMatchText: '試試其他關鍵字，或清除篩選條件。',
    showing: '顯示{shown}（共{total}筆）',
    columns: {
      actions: '操作',
      lastUpdated: '最後更新',
    },
  },
}
