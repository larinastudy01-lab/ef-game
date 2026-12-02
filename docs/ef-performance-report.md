# 效能量測

更新日期：2026-12-03（Asia/Taipei）。驗證基準：`70a233b91283d412a00ba627e9b94e68e34ef067`。使用者最新指示先更新正式網址；目前為發布候選，資料庫驗收仍未全數通過。

## 顯示快取微量測

擷取基準與修復後實際 saveDisplayCache 函式本體，各 80 次、200 筆合成歷史，每筆 20 題；兩側皆排除進度投影，隔離序列化／歷史去重成本。不是整體遊戲、瀏覽器寫磁碟或 Supabase latency。

| 版本 | Median ms | P95 ms | Maximum ms | 誤差／請求／逾時 | UTF-16 估計 bytes |
|---|---:|---:|---:|---|---:|
| before | 5.96 | 8.50 | 26.99 | 0 errors / 0 requests / 0 timeouts | 556746 |
| after | 2.73 | 3.98 | 4.56 | 0 errors / 0 requests / 0 timeouts | 556746 |

本輪沒有刪除原資料來降低容量，兩側 bytes 相同；改善來自重用序列化字串、Set 去重與移除重複 deep sanitize。不能把此時間換算成真實推薦 API 已快一半。詳 [原始量測](ef-core-evidence/display-cache-performance.json)。

## 同時瀏覽器啟動

同一台機器的不同 QA profile，同時載入地圖、完成 mock 授權／UCB 初始推薦，再離線與恢復。所有外部請求攔截；不是真實 Supabase 壓力測試。單組只有 N 個使用者樣本，20 人時量測也包含本機 CPU 與瀏覽器資源競爭。

| 人數 | Median ms | P95 ms | Maximum ms | 攔截 API 數 | Timeout |
|---:|---:|---:|---:|---:|---:|
| 1 | 696.60 | 696.60 | 696.60 | 10 | 0 |
| 3 | 1477.12 | 1491.02 | 1491.02 | 30 | 0 |
| 5 | 2211.53 | 2216.30 | 2216.30 | 50 | 0 |
| 10 | 4686.60 | 4689.15 | 4689.15 | 100 | 0 |
| 20 | 9653.30 | 9655.83 | 9656.11 | 200 | 0 |

另有 1／3／5／10／20 人之程序內 policy + progress 批次微量測，見 offline-performance.json，不能當作並發資料庫測試。核心模組不呼叫 OpenAI／RAG；快取失敗不再略過 outcome。

啟動 ready 定義為收到實際推薦 decision 的攔截服務確認，且 active stage 的 aria-busy=false。曾發現只讀初始 aria-busy 的測試競爭；該次 browser-concurrency-startup-race.json 已排除，表格使用修正後重測數據。這仍是假的遠端 transport，不代表正式資料庫負載能力。

## 尚未量測／不可推論

真實 Trial／Game Result 保存、PostgREST／Supabase、reward/pull 更新、下一關媒體載入及完整切換的 production Median／P95／Maximum 均尚無有效前後比較。已建立獨立 native DB 並執行 28 項整合，但尚無完整負載前後比較及原裝置資料；這些效能項目仍為 BLOCKED；沒有證據認定「多人上線」是原問題主因。origin estimate 與 LocalStorage quota 不能互換。正式庫壓測與跨裝置恢復未執行；真實 native DB 的 RLS 已測出兩項跨個案關聯缺口，並未宣稱與標準 Docker Supabase 完全等價。


## 後續全站稽核（2026-12-03）

此文件保留前次量測背景。最新全站帳號隔離快取、系統字型、/site/ 發布來源修復與實測，請看 [全站稽核](performance-audit.md)、[前後比較](performance-before-after.md) 與 [原始數據](performance-test-results.json)。新舊測試條件不同，不能直接混合為同一組正式服務改善幅度。
