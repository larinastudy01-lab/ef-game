# 關卡、星星與地圖

更新日期：2026-12-03（Asia/Taipei）。驗證基準：`70a233b91283d412a00ba627e9b94e68e34ef067`。使用者最新指示先更新正式網址；目前為發布候選，資料庫驗收仍未全數通過。

進度來源改由已安全 queue 的統一結果投影；child + stage 唯一鍵，stage 已帶日／地圖 session。投影帶 resultId、task、difficulty、level、stars、completed、時間；attempt 由 resultId 關聯完整原始紀錄。各任務原 scorer 的 0～3 星不變，最近一次重玩覆寫原關星等，沒有累加。未完成結果不開放下一關。

地圖 session 依兒童持久化，assignment 保存 task、difficulty、stage 及 recommendation ID；回圖不重寫已完成關卡。舊 session 只有被同一兒童自己的歷史結果證明時才採用；未綁定的舊全域旗標和蜂蜜資料保留但不自動歸給另一名兒童。模糊歷史須人工確認，不能假稱已遷移所有舊紀錄。

原素材沿用：

- 綠：src/asset/home/icon/關卡 綠_no_bg.webp（完成）。
- 黃：src/asset/home/icon/關卡 黃_no_bg.webp（目前開放）。
- 灰：src/asset/home/icon/關卡 灰_no_bg.webp（尚未開放）。
- 星星：src/asset/home/icon/一星_no_bg.webp；未取得以原灰階 CSS 呈現，維持熊掌下方三顆。
- 手指：src/asset/mouse.webp。森林 GameMap.webp、道路、角色、故事及音效素材未修改。

移除 emoji 鎖頭及其 CSS。原灰色 WebP 自帶鎖頭，另外使用原黃色熊掌中央掌墊的灰階局部 CSS 圖層覆蓋；不改寫任何原圖片或建立新素材。保留解鎖條件；直接 query／route 改 task、stage、level 或 difficulty 不會繞過前關要求。手指依 active stage 移動，全完成則不顯示。手機修正舊 1024px min-width 與額外 padding 造成的橫向溢出，僅調整響應式尺寸與控制位置。

[修復前平板](ef-core-evidence/before-map-1180x820.png)、[修復後平板](ef-core-evidence/after-map-1180x820.png)、[修復後手機](ef-core-evidence/after-map-390x844.png)、[PM 完成後](ef-core-evidence/after-pm-completed-ipad.png)。圖片為隔離合成帳號實際執行畫面，非幼兒資料或 UI 合成圖。三種尺寸的 DOM 量測見 [瀏覽器證據](ef-core-evidence/browser-after.json)。
