/** 單筆Markdown匯出（V0.4 F08，§4.8）。 */
export default {
  markdownExport: {
    open: '匯出Markdown',
    title: '匯出為Markdown',
    description: '這筆{type}的預覽。可以複製，或下載為.md檔。',
    types: { knowledgeItems: '知識文章', internships: '實習', projects: '專案', coffeeChats: 'Coffee Chat' },
    sections: { questions: '問題與回答', followUps: '後續行動' },
    note: '預覽內容就是將被複製或下載的完整內容。只包含這筆紀錄本身的欄位，不包含關聯紀錄。全部在瀏覽器內完成，不會傳送到任何地方。',
    thirdParty: '這筆Coffee Chat可能包含他人的個人資訊：姓名、公司、職稱及交流內容。複製或下載前請先檢查預覽。Career Hub不會自動刪除或遮蔽任何內容；若有不想分享的部分，請先編輯這筆Coffee Chat。',
    preview: 'Markdown預覽',
    fileName: '檔名：{file}',
    copy: '複製Markdown',
    copied: '已複製Markdown。',
    copyFailed: '無法自動複製。已選取文字，請按Ctrl+C（Mac為Cmd+C）。',
    download: '下載.md',
    downloaded: '已下載{file}。',
  },
}
