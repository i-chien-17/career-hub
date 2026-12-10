/** App 外框、歡迎畫面、錯誤畫面，以及資料與儲存相關訊息。 */
export default {
  app: {
    skipToContent: '跳到主要內容',
    loading: '載入中…',
  },

  welcome: {
    title: '你的個人職涯工作區',
    description: '追蹤職涯機會與申請進度、建立職涯知識庫、記錄實習經歷、專案與面試心得，並把職涯相關日期整合在同一個行事曆。',
    createPersonal: '建立個人工作區',
    exploreDemo: '瀏覽示範資料',
    note: '你的資料只存在這個瀏覽器（不需帳號、不上傳雲端）。其他瀏覽器或裝置看不到，清除瀏覽器資料也會一併刪除，請定期從「設定」匯出備份。示範資料是虛構的範例，與你的個人資料完全分開。',
  },

  pageError: {
    title: '無法載入此頁面',
    body: '可能是Career Hub在你開啟後已更新，或是網路連線中斷。',
    hint: '重新載入即可繼續。你的資料很安全，都存放在這個瀏覽器中。',
    reload: '重新載入',
  },

  dataError: {
    unavailableTitle: '無法使用瀏覽器儲存空間',
    unavailableHint: 'Career Hub將資料存放在此瀏覽器的LocalStorage。請允許此網站儲存資料（或離開嚴格的無痕模式）後重新載入。',
    title: '無法讀取你的{workspace}工作區資料',
    body: '儲存的資料沒有被更動。你可以原封不動地下載這份資料（例如用來修正或保留副本），或重設此工作區；也可以從上方切換到另一個工作區。',
    showDetails: { other: '顯示詳細資訊（{count}個問題）' },
    more: '…還有{count}個。',
    download: '下載原始資料',
    reset: '重設此工作區',
    resetTitle: '要重設{workspace}工作區嗎？',
    resetDemoMessage: '儲存的示範資料會被永久替換為新的範例資料。你的個人工作區不受影響。',
    resetPersonalMessage: '儲存的個人資料會被永久替換為空白工作區。如果之後可能需要，請先下載原始資料。示範資料工作區不受影響。',
    resetConfirm: '重設工作區',
    noRawData: '沒有可下載的已儲存資料。',
  },

  externalChange: {
    notice: '此工作區已在其他分頁更新。你在這裡輸入的內容仍保留著。',
    overwrite: '儲存後，這筆紀錄會被此表單中的內容覆寫。',
  },

  storage: {
    full: '瀏覽器儲存空間已滿。請先匯出備份並刪除部分資料後再試一次。',
    unavailable: '無法使用瀏覽器儲存空間（可能被封鎖，或處於受限制的無痕模式）。',
    notAvailable: '無法使用瀏覽器儲存空間。',
    invalidJson: '儲存的資料不是有效的JSON。',
    wrongFormat: '儲存的資料格式不符合預期。',
    notSerializable: '無法轉換資料以進行儲存。',
    noPersonalToExport: '目前還沒有可匯出的個人工作區。',
    personalUnreadableExport: '無法讀取個人資料，因此無法匯出。請開啟個人工作區以下載原始資料。',
    personalUnreadableCount: '無法讀取目前的個人資料，因此無法計算紀錄數量。',
  },

  dataFormat: {
    notWorkspace: '這份資料不是Career Hub工作區格式。',
    unknownVersion: '未知的資料格式版本：{version}。',
    newerVersion: '這份資料由較新版本的Career Hub建立（格式版本{version}），此版本僅支援格式版本{supported}。',
    noMigration: '無法從格式版本{version}升級。',
    unsupportedVersion: '不支援的資料格式版本：{version}（此版本支援{supported}）。',
    invalidLastUpdated: 'lastUpdatedAt必須是ISO時間戳記或null。',
    missingCollection: '缺少「{collection}」，或它不是清單。',
    notRecord: '{path}不是有效的紀錄物件。',
    duplicateId: '{location} · id：{collection}中有重複的ID。',
    danglingReference: '{location} · {field}：找不到此ID的{target}。',
    fileEmpty: '檔案是空的。',
    fileNotJson: '檔案不是有效的JSON（{detail}）。',
    backupProblems: { other: '備份檔有{count}個問題，未匯入任何資料。' },
  },

  workspaceToast: {
    notReady: '目前沒有開啟的工作區。',
    createFailed: '無法建立個人工作區。{detail}',
    created: '已建立個人工作區。',
    resetDemoFailed: '無法重設示範資料。{detail}',
    demoReset: '示範資料已重設。',
    resetFailed: '無法重設工作區。{detail}',
    personalReset: '個人工作區已重設。',
    demoWorkspaceReset: '示範資料工作區已重設。',
    importFailed: '匯入失敗，你的資料沒有變更。{detail}',
    imported: '已將備份匯入個人工作區。',
    saveFailed: '無法儲存。{detail}',
    recordGone: '這筆紀錄已不存在。',
    updatedElsewhere: '資料已在其他分頁更新。',
    unreadableElsewhere: '資料已在其他分頁變更，此處無法再讀取。',
  },
}
