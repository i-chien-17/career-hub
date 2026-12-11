/**
 * 繁體中文示範資料文字（V0.3 P2）。
 *
 * 只覆寫文字欄位；結構、日期、狀態、評分與關聯都沿用 src/data/demoData.js。
 * records：以範例紀錄的 key 對應要覆寫的欄位；未列出的欄位保留英文原文。
 * tags：標籤對照，套用到所有紀錄的 tags。
 * 公司皆為虛構。外商維持英文名稱；台商與台灣組織使用中文名稱（英文版使用其英文名稱）。
 */
export default {
  tags: {
    data: '資料',
    priority: '優先',
    consulting: '顧問',
    finance: '金融',
    rotational: '輪調',
    healthcare: '醫療',
    operations: '營運',
    sustainability: '永續',
    'case-interview': '個案面試',
    research: '研究',
    automation: '自動化',
    marketing: '行銷',
    dashboard: '儀表板',
    web: '網頁',
    interview: '面試',
    networking: '人脈',
    daily: '每日',
    alumni: '校友',
  },

  records: {
    // 履歷版本
    resumeData: {
      name: '資料分析履歷v3',
      targetRole: '資料分析師',
      notes: '強調SQL儀表板與共享單車分析專案。',
    },
    resumeConsulting: {
      name: '顧問履歷v1',
      targetRole: '商業分析師',
      notes: '個案競賽成果放最前面；一頁。',
    },

    // 職涯機會
    oppLumen: {
      position: '資料分析實習生',
      source: '學校職涯中心',
      location: '台北',
      description: '跨國數據分析公司台北辦公室。協助分析團隊製作每週報表與臨時分析。',
      requirements: 'SQL、試算表能力、基礎Python。每週可工作3天。',
      coverLetterNotes: '提到共享單車儀表板與社團資料整理。',
      evaluationNotes: '資料團隊很強；面試時有提到導師制度。',
    },
    oppHarborview: {
      position: '商業分析實習生',
      description: '全球策略顧問公司台北辦公室，面試以英文進行。',
      source: '公司徵才頁面',
      location: '台北',
      requirements: '結構化解決問題、Excel、簡報能力。',
      coverLetterNotes: '把個案競賽經驗連結到他們的零售業務。',
      evaluationNotes: '學習曲線很陡；預期工時較長。',
    },
    oppYuheng: {
      company: '玉衡商業銀行',
      position: '儲備幹部計畫',
      source: '就業博覽會',
      location: '台北／新竹',
      description: '本土銀行。為期兩年的輪調計畫，涵蓋零售金融、風險管理與數位部門。',
      evaluationNotes: '穩定的輪調計畫；實際動手分析的機會較少。',
    },
    oppTidewater: {
      position: 'UX研究實習生',
      source: '朋友推薦',
      location: '遠端',
      description: '海外設計工作室，全遠端、以英文溝通的團隊。',
      notes: '申請前先問Amy（虛構聯絡人）團隊文化如何。',
      evaluationNotes: 'UX研究工作很有趣，但我缺乏研究方法的經驗。',
    },
    oppNorthbeam: {
      position: '初階資料分析師',
      source: '求職網站',
      location: '台中',
      description: '國際數位醫療公司的台中資料團隊。',
      notes: '錯過截止日了？確認是否仍接受申請。',
      evaluationNotes: '已開始評分；需要先了解團隊。',
    },
    oppChangying: {
      company: '長鷹物流',
      position: '營運實習生',
      location: '桃園',
      description: '本土物流集團，在機場設有貨運轉運中心。',
      result: '現場面試後未錄取。回饋：加強供應鏈相關的實例。',
    },
    oppChengfeng: {
      company: '澄峰半導體',
      position: '永續分析師（兼職）',
      location: '新竹',
      description: '台灣晶片製造商。協助ESG團隊整理碳排放資料與報告。',
      result: '已收到錄取通知；下個月前需回覆。',
    },
    oppSongyue: {
      company: '松岳青年基金會',
      position: '青年計畫專員',
      notes: '尚未公布截止日。',
    },

    // 行事曆行程
    evLumenDeadline: {
      title: 'Lumen Data申請截止',
      description: '與職涯機會截止日同一天，只會顯示一次（去重）。',
    },
    evHarborviewR2: {
      title: 'Harborview Consulting第二輪面試',
      location: '線上（視訊）',
    },
    evHarborviewR1: { title: 'Harborview Consulting第一輪面試' },
    evPortfolioTask: { title: '更新作品集個案' },
    evCancelled: { title: '校友Coffee Chat' },
    evScholarship: { title: '交換學生獎學金申請截止' },

    // 心得回顧
    rvHarborviewR1: {
      position: '商業分析實習生',
      stage: '第一輪（HR＋個案）',
      process: '先15分鐘HR問題，接著與顧問進行30分鐘的市場規模估算個案。',
      questions: ['為什麼想做顧問？為什麼選擇我們公司？', '估算台北手搖飲的年度市場規模。', '說說你與難相處的隊友合作的經驗。'],
      highlights: '個案架構清楚；每一步都有做小結。',
      reflection: '計算時速度變慢；應該多練習心算。',
      advice: '建立架構前先提出釐清問題。',
    },
    rvChangying: {
      company: '長鷹物流',
      position: '營運實習生',
      stage: '現場面試',
      process: '與兩位主管進行小組面試，接著做簡短的Excel練習。',
      questions: ['你會如何減少延遲送達？', '說明一個你做過的樞紐分析表。'],
      reflection: '需要更具體的供應鏈實例。',
    },
    rvBrightlineWork: {
      position: '研究助理實習生',
      workPeriod: '暑期實習（2個月）',
      roleDescription: '清理問卷資料，並為專案負責人撰寫每週摘要。',
      highlights: '把原本要花半天的週報自動化。',
      reflection: '學到要及早記錄資料假設。',
      advice: '第一週就先要範例成品來參考。',
      publishPlatform: '個人部落格',
    },

    // 實習經歷
    inBrightline: {
      position: '研究助理實習生',
      description: '國際市場研究公司（虛構）台北辦公室。參與消費者問卷調查專案。',
      responsibilities: ['清理並編碼問卷回覆', '製作每週摘要表', '撰寫客戶進度簡報'],
      skills: ['資料清理', '問卷分析'],
      problems: '每週收到的問卷資料格式都不一致。',
      solutions: '寫了一個小型Python腳本來統一檔案格式。',
      outcomes: '每週準備時間從4小時縮短到約1小時。',
      reflection: '小小的自動化就能把時間留給真正的分析。',
    },
    inFengting: {
      company: '楓町生活百貨',
      position: '行銷實習生',
      responsibilities: ['排程社群貼文', '追蹤活動成效指標'],
      skills: ['內容規劃'],
      outcomes: '協助春季活動期間電子報訂閱數成長。',
    },

    // 專案
    prBikeShare: {
      name: '城市共享單車需求分析',
      category: '課程專案',
      objective: '找出哪些站點、在什麼時段會沒車可借。',
      role: '組長（3人）',
      contribution: '資料處理流程、站點分群與最終儀表板。',
      methods: ['時間序列分析', 'K-means分群'],
      skills: ['資料視覺化', '故事化呈現'],
      results: '找出12個高缺車站點；在課堂上以即時儀表板發表。',
      reflection: '應該更早用領域資料驗證分群結果。',
    },
    prClubApp: {
      name: '學生社團會員管理工具',
      category: '個人專案',
      objective: '取代社團報名用的共用試算表。',
      role: '獨立開發',
      methods: ['使用者訪談'],
      skills: ['前端開發'],
      results: '一個約60人的社團正在使用。',
    },

    // 知識項目
    knConsulting: {
      title: '顧問專案團隊如何分工',
      source: '範例職涯部落格',
      relatedRoles: ['商業分析師', '顧問'],
    },
    knFintech: {
      title: '金融科技產業概覽（虛構報告）',
      source: '範例研究',
      relatedRoles: ['儲備幹部'],
      relatedSkills: ['產業分析'],
      summary: '支付與數位銀行主導成長；法規影響新進業者。',
      keyTakeaways: ['純網銀主打年輕族群', '法遵職缺持續增加'],
    },
    knSql: {
      title: 'SQL視窗函數速查表',
      summary: 'ROW_NUMBER、RANK、LAG/LEAD與累計加總的範例。',
      keyTakeaways: ['PARTITION BY會重設視窗', '用LAG計算期間變化'],
      personalNotes: '用共享單車資料集練習。',
    },
    knAnalystRole: {
      title: '資料分析師的日常工作',
      relatedRoles: ['資料分析師'],
      relatedSkills: ['SQL', '溝通'],
      keyTakeaways: ['一半的工作是釐清問題'],
    },
    knInsight: {
      title: '第一次個案面試的心得',
      personalNotes: '開口前先把架構寫在紙上。',
    },

    // 產業、公司、職務（V0.4）
    indConsulting: { name: '管理顧問', description: '為企業提供策略與營運建議；以專案團隊運作。' },
    indFintech: { name: '金融與金融科技', description: '銀行、支付與數位銀行。', notes: '比較傳統銀行與純網銀。' },
    indSemiconductor: { name: '半導體' },
    coHarborview: { description: '中型策略顧問公司（虛構）。' },
    coYuheng: { name: '玉衡商業銀行', description: '個人與企業金融銀行（虛構）。' },
    roleDataAnalyst: { name: '資料分析師', description: '把商業問題轉成資料分析與報告。', notes: '核心技能：SQL、試算表、溝通。' },
    roleBusinessAnalyst: { name: '商業分析師', description: '以研究、分析與簡報支援專案。' },

    // 聯絡人（V0.4，人物皆為虛構）
    ctMeiLin: { name: '林美', jobTitle: '資深顧問', notes: '透過校友網絡認識。願意幫忙做模擬個案面試。' },
    ctAlexChen: { name: '陳立安', jobTitle: '數據分析主管', notes: '在校園就業博覽會短暫交談；建議投遞後再聯繫。' },

    // 週回顧（V0.4）
    wrLastWeek: {
      accomplishments: '完成Harborview的Coffee Chat並寄出感謝信。清理共享單車騎乘資料。',
      unfinished: '個案的需求圖表。',
      blockers: '期中報告占用了兩個晚上。',
      nextFocus: '完成圖表並草擬個案摘要；練習一題市場規模估算。',
    },
    wrTwoWeeksAgo: {
      accomplishments: '完成SQL視窗函數課程。',
      nextFocus: '準備Harborview會談的題目。',
      notes: '早上讀書比晚上有效率。',
    },

    // 面試準備（V0.4）
    prepHarborview: {
      position: '商業分析實習生',
      title: 'Harborview第二輪面試',
      companyResearch: '零售與消費品業務在台北持續成長。團隊三到五人，資淺成員從第一週起負責一個工作項目。',
      roleResearch: '商業分析師負責建立個案架構、計算數字並草擬簡報。第二輪是與經理進行的個案面試。',
      skillGaps: '時間壓力下的心算。每週練習兩題市場規模估算，並練習口頭總結。',
      questions: {
        q1: {
          question: '為什麼選擇顧問業？為什麼是Harborview？',
          answerDraft: '個案競賽讓我發現自己喜歡把複雜的問題結構化。Harborview的零售業務和我的共享單車專案很契合。',
        },
        q2: {
          question: '請分享一個你用資料改變決策的專案。',
          answerDraft: '共享單車需求分析：發現兩個站點在尖峰時段車輛不足，社團因此調整了週末的取車地點。',
        },
        q3: { question: '請估算台北市有多少家便利商店。' },
      },
      checklist: {
        c1: { text: '重讀第一輪面試心得' },
        c2: { text: '練習兩題市場規模估算個案' },
        c3: { text: '準備兩個要問面試官的問題' },
        c4: { text: '測試視訊設備' },
      },
    },
    prepLumen: {
      position: '資料分析實習生',
      title: 'Lumen Data第一次面試',
      roleResearch: '為分析團隊製作每週報表與臨時分析；會現場測驗SQL。',
      questions: {
        q1: {
          question: '如何用SQL找出每月營收前三名的產品？',
          answerDraft: '依月份與產品分組，再用視窗函數排名，保留名次≤3的資料。',
        },
      },
      checklist: {
        c1: { text: '完成視窗函數單元' },
        c2: { text: '列印資料職缺用的履歷版本' },
      },
    },

    // 資源目錄（V0.4）
    resJobBoard: { name: '校園求職平台', description: '大學職涯中心彙整的實習與新鮮人職缺。' },
    resSqlCourse: {
      name: '分析師的SQL課',
      description: '免費線上課程：JOIN、彙總與視窗函數。',
      notes: 'Lumen面試前先完成視窗函數單元。',
    },
    resChartGuide: { name: '圖表風格指南', description: '不同比較情境該用哪種圖表。' },
    resConsultingPodcast: { name: '顧問業內行話Podcast', description: '顧問分享入行頭幾年的工作經驗。' },
    resFintechReport: { name: '數位銀行市場報告', description: '純網銀與支付產業的年度概覽。' },
    resHarborviewSite: { name: 'Harborview Consulting觀點文章', description: '公司發表的文章；可用來準備關於其業務的面試問題。' },

    // 企業活動
    eeCareerFair: {
      title: '校園就業博覽會',
      organizer: '大學職涯中心',
      location: '大禮堂',
      notes: '帶紙本履歷；前一週先查看參展廠商名單。',
    },
    eeWorkshop: {
      title: '履歷撰寫工作坊（2天）',
      organizer: '學生職涯服務處',
      location: '學生活動中心301室',
    },
    eeYuhengBriefing: {
      title: '玉衡商業銀行儲備幹部說明會',
      organizer: '玉衡商業銀行',
      location: '線上（網路研討會）',
    },
    eeTidewaterVisit: {
      title: 'Tidewater Studio辦公室參訪',
      notes: '認識了兩位UX研究員；他們重視易用性測試報告。',
    },
    eeChangyingSession: {
      title: '長鷹物流企業說明會',
      organizer: '長鷹物流',
      notes: '未錄取後取消；保留作為參考。',
    },

    // 收集箱
    ibIdea: { content: '把共享單車分析整理成作品集的簡短個案。' },
    ibQuestion: { content: '金融科技的分析職缺會要求Python嗎？還是實習生會SQL就夠了？' },
    ibResource: { content: '免費的問卷設計課程，可加強UX研究能力。' },
    ibGoal: { content: '這學期至少申請三個資料相關實習。' },

    // 職涯檔案
    pfPortfolio: { title: '作品集網站', description: '精選資料與UX專案。' },
    pfGithub: { title: '程式碼儲存庫' },
    pfLinkedin: { title: '職涯個人檔案' },
    pfCert: { title: '資料分析證書（虛構）', description: '已完成線上課程，共6個單元。' },

    // 職涯藍圖：目標
    goalDataInternship: {
      title: '明年暑假錄取資料分析實習',
      description: '培養資料團隊重視的技能與作品集，並提早申請。',
      notes: '多數實習計畫會在三到四個月前開放申請。',
      specific: '在台北的科技或數據分析公司取得資料分析實習。',
      measurable: '至少一個錄取，或進入三場最終面試。',
      achievable: '申請前完成SQL課程，並發表兩篇作品集個案。',
      relevant: '在決定論文題目前，確認自己是否喜歡資料分析工作。',
    },
    goalConsulting: {
      title: '了解顧問團隊的工作方式',
      description: '決定是否申請前，先和顧問業的前輩聊聊。',
    },
    goalEnglish: {
      title: '英文達到可應付面試的商務程度',
      description: '用英文練習個案討論與自我介紹。',
      notes: '期中考期間暫停，下個月恢復。',
    },

    // 職涯藍圖：里程碑
    msSkills: { title: '加強SQL與Python' },
    msPortfolio: { title: '完成兩篇作品集個案' },
    msApply: { title: '申請八個實習職缺', description: '台商與外商都納入。' },
    msChats: { title: '與三位顧問進行Coffee Chat' },

    // 職涯藍圖：行動
    acSqlCourse: { title: '完成SQL視窗函數課程' },
    acPythonPractice: { title: '完成20題pandas練習' },
    acCaseStudy: {
      title: '撰寫共享單車分析個案',
      checklist: {
        c1: { text: '清理騎乘資料' },
        c2: { text: '繪製需求圖表' },
        c3: { text: '撰寫摘要與README' },
      },
    },
    acReview: { title: '請學長姐幫忙看個案', description: '等個案初稿完成。' },
    acShortlist: { title: '從就業博覽會整理目標公司清單' },
    acPrepQuestions: { title: '準備Harborview會談的題目' },
    acThankYou: { title: '每次會談後寄感謝信' },
    acMarketSizing: { title: '練習兩題市場規模估算個案' },

    // Coffee Chat（人物皆為虛構）
    ccHarborview: {
      contactName: '林美',
      jobTitle: '資深顧問',
      selectedQuestions: {
        q1: { answer: '一開始做市場研究，參加MBA個案競賽後轉到顧問業。' },
        q2: { answer: '早上和客戶開會，下午做分析與簡報；大約每月出差一週。' },
        q3: { text: '資淺顧問如何選擇專注的產業？', answer: '通常做過兩、三個專案後決定；每半年會討論一次人力配置偏好。' },
      },
      reflection: '工作節奏很緊湊，但學習曲線符合我對第一份工作的期待。',
      generalNotes: '專案團隊規模小（三到五人）。資淺顧問從第一週起就負責一個工作項目。',
      keyTakeaways: ['個案面試重視架構，多於標準答案', '做過幾個專案後才決定專注的產業'],
      followUps: {
        f1: { text: '寄感謝信' },
        f2: { text: '練習兩題市場規模估算個案' },
        f3: { text: '兩週後請對方幫忙做模擬個案面試' },
      },
      followUpActions: '寄感謝信。這週練習兩題市場規模估算。',
    },
    ccChengfeng: {
      contactName: '王小明',
      company: '澄峰半導體',
      jobTitle: '資料工程師',
      selectedQuestions: {
        q2: { text: '您的團隊日常使用哪些資料工具？' },
      },
    },
    ccTidewater: { followUpActions: '作品集審閱後再重新約時間。' },

    // Coffee Chat自訂題目
    cqIndustryFocus: { text: '資淺顧問如何選擇專注的產業？' },
    cqDataTools: { text: '您的團隊日常使用哪些資料工具？' },
  },
}
