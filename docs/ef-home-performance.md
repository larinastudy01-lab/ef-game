# 首頁 LCP 檢查與修復

更新：2026-12-03（Asia/Taipei）。基準 commit：`2ae89683cbb58b37896244b71f8bc5a0bf21984f`。

截圖的 LCP 7.86 秒表示主要內容繪製偏慢；CLS 0 表示沒有累積版面位移。截圖只標出 img，無法拆分當次 TTFB、資源等待、傳輸與繪製。新 Edge 冷啟動的兩個成功線上樣本是 2.524／2.124 秒；後續導覽另有圖片逾時，不能當作穩定的多次線上統計，也未在相同使用者裝置重現 7.86 秒。

## 發現與修正

- 首頁圖片原本需等 deferred JavaScript 執行後才開始請求。受控量測中，LCP 實際候選是登入按鈕圖片；不能只看背景圖大小判斷。
- 全站 ProjectFont 原始大小 22,478,944 bytes；一個完成的線上樣本實際傳輸約 11.4 MB（含回應額外量）。這是額外的高優先下載，並非 LCP 每次都會等待字型完成。
- 在初始 HTML 只針對首頁預載三個小型入口按鈕；webpack 自動產生實際 asset URL，避免手寫 hash。深層連結不加首頁圖片預載。
- 將實際 deferred 啟動 script 設為 high fetch priority；大型背景維持原本載入方式及高優先 img 屬性。實驗中同時預載全部圖片會延誤 JavaScript，該方案已捨棄。
- 首頁及快速設定使用系統中文字型，避免下載大型 ProjectFont；離開首頁後恢復原字型。背景、按鈕及字型檔的原始 bytes 均未修改。

初始文件提早發現 LCP 資源、同時顧及 render delay 的理由見 [Chrome LCP discovery](https://developer.chrome.com/docs/performance/insights/lcp-discovery) 與 [web.dev LCP optimization](https://web.dev/articles/optimize-lcp)。

## 同條件比較

1376×1032、每次獨立冷快取、150 ms latency、1.6 Mbps 下載、4 倍 CPU 降速；本機 HTTP/gzip 受控量測，每版三次。這與截圖的 No throttling 及當時網路並不相同。

| 指標 | 修改前 | 最終候選 |
|---|---:|---:|
| LCP 三次值（ms） | 2520／2268／2352 | 2388／1908／1812 |
| LCP 中位數 | 2.352 s | 1.908 s |
| 圖片發現延遲中位數 | 1146.8 ms | 94.1 ms |
| 首頁字型請求 | 3／3 次 | 0／3 次 |
| CLS | 全為 0 | 全為 0 |

本組 LCP 中位數改善 18.9%；不能直接把使用者截圖的 7.86 秒與此處 1.91 秒相減，或宣稱所有裝置都能達到相同數值。

## 驗證與範圍

- 相關 App audio、家長註冊與醫療登入測試 41／41 通過。
- 1376×1032、1024×1366、390×844 三種尺寸：四張首頁圖片各只下載一次、首頁與快速設定都不請求 ProjectFont、沒有橫向溢出或 page error。
- 三個入口各於三種尺寸執行實際點擊，共九次導覽；表單出現，原字型恢復。直接開啟登入深層連結沒有首頁預載。設定圖示有原有持續浮動動畫，使用實際中心座標點擊驗證。
- CI=true、PUBLIC_URL=/ef-game 建置成功，部署包 254.16 MiB 檢查通過。測試使用全新 profile，只允許本機／網站靜態 GET；沒有正式帳號登入、資料庫寫入或瀏覽器研究資料清除。
- 修改範圍只有 public/index.html、src/App.js、src/App.css 與本報告／證據；正式測驗、計分、資料結構及資料庫政策均未變更。

逐次資料與圖片原樣檢查見 [驗證 JSON](ef-home-performance-evidence.json)。最終發布完成與線上版本核對另記於本機 artifacts／.tmp，部署狀態以 GitHub Pages workflow 為準。


## 後續全站稽核（2026-12-03）

此文件保留前次量測背景。最新全站帳號隔離快取、系統字型、/site/ 發布來源修復與實測，請看 [全站稽核](performance-audit.md)、[前後比較](performance-before-after.md) 與 [原始數據](performance-test-results.json)。新舊測試條件不同，不能直接混合為同一組正式服務改善幅度。
