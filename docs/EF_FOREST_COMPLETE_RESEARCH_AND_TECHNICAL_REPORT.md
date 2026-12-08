# 蒐秘蜜（EF Forest）完整研究與系統技術白皮書

**Research and Technical White Paper · 文件版號 W1.0 · 稽核日 2026-12-09（Asia/Taipei）**

本文件描述實際程式、已提交版本、公開部署與可取得證據；不把設計構想、程式存在、測試成功、臨床效度視為同一件事。所有範例均為合成資料或概念圖。本次只建立本 Markdown，不修改遊戲、環境變數、資料庫、部署或既有工作區變更。

1. [封面、版本與稽核方法](#c01)
2. [中文摘要](#c02)
3. [English abstract](#c03)
4. [Executive Summary：審查與交接要點](#c04)
5. [研究背景](#c05)
6. [研究動機、目的與目標使用者](#c06)
7. [執行功能與發展理論](#c07)
8. [遊戲化、遊戲式學習及適性學習](#c08)
9. [相關研究與系統比較](#c09)
10. [世界觀與故事](#c10)
11. [角色與素材](#c11)
12. [整體生命週期與操作旅程](#c12)
13. [六項關卡配置](#c13)
14. [關卡解鎖](#c14)
15. [熊掌狀態](#c15)
16. [前導、步驟影片、語音與結尾](#c16)
17. [正式評測](#c17)
18. [日常訓練](#c18)
19. [SRT：松鼠弟弟採橡實](#c19)
20. [PM：湖中女神與兔子妹妹](#c20)
21. [CBT：鹿先生要過河](#c21)
22. [DCCS：孔雀小姐的服飾店](#c22)
23. [ARI／ART：貓狗合唱團](#c23)
24. [LB：幫助迷路的綿羊奶奶](#c24)
25. [六任務與雙模式比較](#c25)
26. [任務內適性難度](#c26)
27. [六項遊戲升降級機制](#c27)
28. [歷史難度繼承](#c28)
29. [Multi-Armed Bandit](#c29)
30. [UCB1](#c30)
31. [Reward 函數](#c31)
32. [冷啟動](#c32)
33. [雙層適性訓練架構](#c33)
34. [完整訓練歷程模擬](#c34)
35. [猜帽子遊戲](#c35)
36. [猜帽子進入與操作條件](#c36)
37. [帽子及獎勵機制](#c37)
38. [成就系統](#c38)
39. [完整成就解鎖條件](#c39)
40. [成就進度與保存](#c40)
41. [遊戲化獎勵循環](#c41)
42. [遊戲化設計的研究依據](#c42)
43. [RAG 理論](#c43)
44. [RAG 知識庫](#c44)
45. [文獻匯入](#c45)
46. [Chunking](#c46)
47. [Embedding](#c47)
48. [pgvector](#c48)
49. [檢索機制](#c49)
50. [LLM Generation](#c50)
51. [文獻引用](#c51)
52. [RAG 應用案例](#c52)
53. [RAG 額度及錯誤處理](#c53)
54. [RAG 評估](#c54)
55. [RAG、UCB1 與整體遊戲系統關係](#c55)
56. [Trial 行為資料](#c56)
57. [研究指標及公式](#c57)
58. [Session 與 Game Result](#c58)
59. [家長端](#c59)
60. [醫療端](#c60)
61. [研究端](#c61)
62. [資料匯出與去識別化](#c62)
63. [系統整體架構](#c63)
64. [前端](#c64)
65. [後端](#c65)
66. [API](#c66)
67. [資料庫](#c67)
68. [RLS](#c68)
69. [UML](#c69)
70. [離線暫存](#c70)
71. [自動補傳](#c71)
72. [多裝置併發](#c72)
73. [系統效能](#c73)
74. [資源最佳化](#c74)
75. [資安與隱私](#c75)
76. [部署與版本管理](#c76)
77. [系統功能完成度](#c77)
78. [測試結果](#c78)
79. [系統穩定性](#c79)
80. [研究效度](#c80)
81. [遊戲化效果的驗證限制](#c81)
82. [研究倫理](#c82)
83. [專題貢獻](#c83)
84. [已知問題](#c84)
85. [未完成項目](#c85)
86. [未來研究方向](#c86)
87. [完整 APA 7 參考文獻](#c87)
88. [研究主張與文獻對照](#c88)
89. [RAG 知識庫文獻清單](#c89)
90. [附錄 A：程式碼索引](#c90)
91. [附錄 B：API 完整清單](#c91)
92. [附錄 C：資料庫字典](#c92)
93. [附錄 D：六項遊戲完整規格](#c93)
94. [附錄 E：所有難度及升降級條件](#c94)
95. [附錄 F：所有成就及解鎖條件](#c95)
96. [附錄 G：猜帽子及獎勵規格](#c96)
97. [附錄 H：數學公式](#c97)
98. [附錄 I：測試證據](#c98)
99. [附錄 J：功能狀態稽核](#c99)
100. [附錄 K：圖表索引](#c100)

# 第一篇：研究背景與理論

<a id="c01"></a>
## 1. 封面、版本與稽核方法

| 項目 | 執行日確認 |
|---|---|
| 中文名稱 | 蒐秘蜜；不沿用誤植「蒐秘密」作為現行產品名稱 |
| 英文名稱 | EF Forest（本報告名稱）；Repository／套件識別仍為 ef-game，未更動識別碼 |
| Branch／HEAD | main／b6c4a41b1d743716c9d4f5c7928cea99d92cf1e4 |
| HEAD 已提交版本 | 0.1.2；2026-12-09 的同步／完整性修復 |
| 本機工作目錄 | 0.2.0，含尚未提交的 SRT 正式規格 3.0.0-pilot.1；不能稱為已上線 |
| 正式前端 | https://larinastudy01-lab.github.io/ef-game/site/；本次唯讀 HTTP 200，title 為蒐秘蜜 |
| 正式公開版本 | version.json 回傳上述 b6c4a41 完整 SHA；main.63141bce.js；公開宣告 SHA-256 為 4314596d519fd1cc3eb77a6d06d3a1723054b31007670282b8a34200d3425d5d |
| 規範 | 搜尋 Repository 與父層未找到實體 AGENTS.md；遵循本次對話提供的 AGENTS.md 指示。自動通知收件人規則與本次文件工作無直接關係，不寄信 |
| 初始狀態 | 已有 15 個 tracked 修改及多個 untracked 原型／SRT 檔案；含 .gitignore，全部保留。初始2348個ASCII路徑檔保存SHA-256；另256個中文路徑追蹤素材，以初始／結束Git status與末次Git blob比對補核，合計2604個既有檔；未把未取得的雙時點hash說成已取得 |
| 掃描方法 | 完整檔案清冊與雜湊；深入讀取路由、六任務 protocol／頁面／analyzer、持久化、API、SQL、推薦、成就、帽子、研究分析及 CI；影音採引用／檔案資訊盤點，不宣稱逐格人工觀看 |
| 其他來源 | HackMD 指定文件可用唯讀 HTTP 200 取得；其「重新設計提案」不直接當作現行實作 |
| 安全邊界 | 雲端僅查 RAG 書目與文件／段落數，GET／HEAD 方法守衛；不查幼兒原始內容，不呼叫生成模型，不執行任何資料庫寫入 |

報告中的程式連結以**目前工作目錄**行號為準，與 HEAD 不完全相同。程式證據索引見[第 90 章](#c90)。歷史報告只作該次版本證據，不自動提升為本次新驗證。資料快照、統計與缺口均有時間範圍。

| 實作狀態 | 定義 | 驗證程度另列 |
|---|---|---|
| Implemented | 可追蹤的完整實作鏈 | 靜態／單元／整合／E2E／正式環境，須分別註明 |
| Partial | 有模組但串接、語意或一致性未完整 | 不用「已有檔案」代替實際呼叫證據 |
| Planned | 只在提案或規格中 | 尚未驗證 |
| Blocked | 所需環境或證據不可取得 | 例如實體 iPad 或正式後端 |
| Deprecated | 已被取代／停用 | 仍可能留相容程式與歷史資料 |
| Not Verified | 尚缺足夠證據 | 不能推定不存在或正常 |
| Not Applicable | 該機制不適用 | 例如沒有時間上限的任務不填假秒數 |

<a id="c02"></a>
## 2. 中文摘要

蒐秘蜜以森林故事包裝六項觸控認知活動，提供正式評測與日常訓練兩種模式，記錄逐題正確性、反應時間、提示與錯誤歷程，並以任務內規則式難度建議及跨任務 UCB1 推薦形成雙層適性架構。遊戲化參與包含熊掌關卡狀態、金幣／蜂蜜、成長徽章與猜帽子貼紙活動；這些制度的資格與資料來源不同，不能混為認知能力分數。

工程架構為 React 靜態前端、Supabase Auth／PostgreSQL／RLS 與另行執行的 Express 知識助手 API。結果先進入依帳號、幼兒及 Attempt 隔離的 IndexedDB，再由同步工作者上傳並核對行為階層；推薦更新與原始結果確認分離。醫療及研究介面保留資料品質與來源完整性差異。RAG 已有匯入、384 維向量、檢索、提示組裝及多模型供應者程式；本次唯讀查得 239 份文件、11,194 個段落，但所有文件尚待書目審查，不能稱為 239 篇已核實文獻。

本專題目前可定位為研究型工程原型及前導驗證平台。沒有足以證明幼兒訓練遷移、臨床診斷效度、常模或遊戲化動機效果的受試者實驗證據。本機新版 SRT 的 1,200 ms 視窗與既有正式站 500 ms 規格並存，分析與報告必須保留版本。

<a id="c03"></a>
## 3. English abstract

EF Forest is a research-oriented web platform combining six child-facing cognitive activities with separate assessment and training modes. It records trial-level responses, timing and assistance events. Task-specific rule-based difficulty adjustment and task-level UCB1 recommendation are distinct mechanisms. Storytelling, progression markers, growth badges and a hat-tracking sticker activity support the intended participation experience; their motivational or clinical benefits have not been established in this project.

The implementation combines a React frontend, Supabase authentication and PostgreSQL access policies, an IndexedDB-first result pipeline, and an independently hosted Express assistant. A read-only audit identified 239 knowledge documents and 11,194 chunks, while all document metadata remained marked for review. Source inspection, historical test evidence and current public deployment checks are reported separately. The working tree contains an unpublished SRT pilot protocol, so it must not be conflated with the currently deployed assessment. No production research records were modified during this documentation task.

<a id="c04"></a>
## 4. Executive Summary：審查與交接要點

1. 六任務都有獨立頁面與五級訓練設定，但不具有共用的升降門檻；相同「中等」不代表等值負荷。[E04–E09](#c90)
2. 正式評測地圖順序為 ARI → DCCS → PM → CBT → LB → SRT；訓練地圖是依設定及推薦產生的 Stage 序列，不是同一套解鎖規則。[E02–E03](#c90)
3. UCB1 線上鏈選 task arm，再使用任務歷史建構實際難度；Reward 偏向較高正確性與效率，不能直接宣稱「專挑最弱能力」。[E17–E19](#c90)
4. 新成長徽章為六類、每類五階；舊制 20 類保留收藏，不能把全部圖檔當作仍會更新的成就。[E13–E14](#c90)
5. 帽子本體已實作五回合與 23 種貼紙；5～8 關邀請排程模組存在，但未找到產品呼叫串接，且頁面有 fallback session。這是 Partial，不是已完成的進入防護。[E15–E16](#c90)
6. 正式站只確認前端資源與公開版本；Express／Ollama 的公網可用性、RLS 正式實例與實體 iPad 效果，不以靜態程式或隔離測試代替。
7. RAG、UCB1、任務難度、成就及貼紙是不同控制／資料鏈。RAG 不直接改變六任務規則。[E18–E23](#c90)

<a id="c05"></a>
## 5. 研究背景

執行功能涉及依目標調節思考與行動。Diamond（2013）區分抑制控制、工作記憶及認知彈性；Miyake 等人（2000）以成人潛在變項研究呈現相關但可分離的控制成分。[R01–R02](#c87) 後者並非 2～5 歲常模，不可直接將其成人三因素結果套到本系統幼兒分數。

幼兒作答同時受到語言理解、視聽辨識、動作速度、觸控熟悉度與陪同支持影響。因此，需要逐題資料、技術事件與施測條件，才能區分「未看到／未聽到」「不理解」「未反應」與真正的認知控制表現。本系統的細粒度紀錄設計回應此工程需求，但不是心理計量效度的替代品。

<a id="c06"></a>
## 6. 研究動機、目的與目標使用者

| 面向 | 本專題可支持的定位 | 證據／限制 |
|---|---|---|
| 幼兒操作 | 故事、圖像、動物、觸控、語音及練習協助理解 | 主要設計對象為學齡前幼兒；2～5 歲為需求範圍，不代表已對每一歲驗證 |
| 家長 | 建立／切換幼兒、選模式、設定訓練、查看歷史與同步 | 實際角色權限見第 59／68 章 |
| 醫療專業人員 | 授權個案、逐題查核、同條件歷次描述與助手 | 不等同臨床診斷或處方系統 |
| 研究人員 | 特徵、統計、模擬、去識別化匯出與可重現性 | 目前多依 professional 角色路由，不假設另有獨立 researcher 資料庫角色 |
| 研究方法 | 工程實作、程式／測試稽核、合成流程檢驗，後續需前導及效度研究 | 本報告不生成幼兒實驗結果 |

目的包括降低資料取得與追蹤成本、保存原始行為、提供可解釋規則與跨角色描述，並建立後續可驗證的研究管線。核心問題不是「已有 AI 即可測出能力」，而是不同施測條件是否可追溯、資料是否完整、適性決策是否符合宣告目標。

<a id="c07"></a>
## 7. 執行功能與發展理論

工作記憶包含暫時保存及依任務處理資訊；PM 的看圖再認與 CBT 的位置序列重現，主要提供視覺／視空間短期保存與序列負荷觀察，不能自動等同所有工作記憶成分。Gathercole 等人（2004）的兒童資料與 Baddeley（2012）的理論提供背景，並不直接支持本專題每個跨度或秒數。[R11、R16](#c87)

抑制控制包括抑制優勢反應及排除干擾。SRT 有 Go／No-Go 比例，ARI 有聲音到相反動物的映射；兩者也要求持續注意、辨識、規則維持與動作。認知彈性要求依新規則重新配置反應；DCCS 的規則階段與 LB 的交替顏色路徑屬不同操作化，不能將它們互換成同一標準分數。[R01、R03](#c87)

2～5 歲內發展差異很大。較小幼兒可能需要更直接示範、較長等待及成人協助；這些支持本身應記錄並分層分析。尚未找到本專題完整年齡分層信效度、重測信度或測量恆等性證據。注意力不是處理速度，處理速度也不是純粹執行功能；RT 必須與正確性及感覺／動作需求合看。

<a id="f02"></a>
<a id="f03"></a>
**F02 研究架構；F03 構念與任務關係。** 來源：Diamond／Miyake等文獻及六任務操作；概念分析。箭頭是設計欲觀察的行為，不代表已完成因素分析或六個純粹EF分量表。

```mermaid
flowchart TD
 EF["執行控制與發展背景"] --> WM["工作記憶"]
 EF --> INH["抑制控制"]
 EF --> FLEX["認知彈性"]
 WM --> PM["PM視覺再認／CBT序列回憶"]
 INH --> ARI["ARI反向聲音選擇"]
 FLEX --> DCCS["DCCS規則變更／LB交替"]
 ATT["持續注意與處理速度"] --> SRT["SRT目標／非目標與RT"]
 MOTOR["觸控、語言、視聽與動作能力"] --> Obs["各任務觀察分數"]
 PM --> Obs
 ARI --> Obs
 DCCS --> Obs
 SRT --> Obs
 Obs --> Validation["仍需信度、效標、構念與分齡驗證"]
```

<a id="c08"></a>
## 8. 遊戲化、遊戲式學習及適性學習

遊戲化指在非遊戲活動中運用遊戲設計元素；遊戲式學習以遊戲活動承載學習過程；嚴肅遊戲以娛樂以外的目的組織遊戲。蒐秘蜜兼有完整互動活動與關卡／徽章等遊戲化元素，不能只用「加分數」概括。[R07、R13](#c87)

自我決定理論可用來提出自主、勝任與關聯的設計假設：家長／孩子選擇活動提供有限自主；階段性成功與徽章呈現進展；幫助動物提供故事關係。但本系統尚未量測這三種心理需求是否改善。[R08](#c87) 外在獎勵也可能改變參與理由與速度策略；獎勵型態、期待及控制語氣需與單純正向回饋區分。[R09](#c87)

即時回饋適合訓練支持，卻可能改變正式評測刺激與作答歷程。中性觸及回饋的程式一致性測試只排除已測的紀錄差異，不能證明對幼兒行為無影響。故事、貼紙與成就的研究目的為增加參與可能性，效果仍是待檢驗假設。

<a id="c09"></a>
## 9. 相關研究與系統比較

| 對照 | 可借鏡之處 | 與蒐秘蜜差異 | 可支持主張 |
|---|---|---|---|
| 原始 DCCS／Zelazo | 規則維持及轉換 | 本系統為衣物、袋內顏色、觸控與新增練習／訓練級別 | 任務理論關聯，不能直接繼承原常模 |
| Corsi 標準化研究 | 空間序列呈現、順序回憶 | 本系統 3×3 固定版面，非傳統不規則擺位；訓練方塊數與座標會變 | 類似構念，數位版本需另驗證 |
| 幼兒 CPT／Go-No-Go | 刺激、反應窗與目標比例需明確 | 2023 CPT 與 2019 EEG 任務的時間及比例不同；本機新 SRT 為延伸設計 | 適齡參數的參考，非標準化複製 |
| EF Touch Silly Sounds | 聲音與不相符動物的反向選擇 | ARI 正式版改為豬／羊、牛／猴，20 題；訓練貓／狗 12 題 | 音訊反向規則關聯，非相同題本 |
| 一般腦力訓練研究 | 需區分近遷移、遠遷移與練習效應 | 本專題缺控制組與長期追蹤效果證據 | 不能以遊戲進步推論一般認知提升 |

比較證據來源與正式書目見[第 87–88 章](#c87)；其中 RAG 文獻庫尚待逐份書目核對，與本報告已核對的引用集分開。

# 第二篇：整體遊戲設計

<a id="c10"></a>
## 10. 世界觀與故事

森林是共同場域，幼兒透過幫助動物收集食物、找回物件、過河、分類衣物與尋路完成活動。實際產品未呈現一個可證明所有支線都有持久化劇情旗標的完整敘事引擎；故事主要由各任務前導／教學、角色與結果場景承載。任務完成後回地圖、進度與獎勵的更新不代表具有另存的「故事章節通關資料表」。

<a id="f11"></a>
**F11 森林故事世界觀。** 來源：HomePage、TestMapPage、GameMenuPage；E01–E03。狀態：Implemented／靜態。這是場景與目的的關係，不是臨床構念因果模型。

```mermaid
flowchart TD
 Forest["蒐秘蜜：森林故事"] --> Mission["協助動物完成任務"]
 Mission --> Formal["正式評測：固定條件"]
 Mission --> Training["日常訓練：個人歷程"]
 Training --> Progress["熊掌／成長徽章／收藏"]
 Progress --> Return["再次進入森林"]
 Hat["帽子貼紙頁"] -. "邀請排程尚未接入" .-> Training
```

<a id="c11"></a>
## 11. 角色與素材

| 任務 | 角色／情境 | 正式刺激 | 訓練刺激 |
|---|---|---|---|
| SRT | 松鼠弟弟採橡實 | 01 葡萄好／壞；02 蘋果好／壞 | 普通、壞、金色橡實 |
| PM | 湖中女神、兔子妹妹 | car／clothes 或 car／furniture，搭配 unclassified | food 或 ball，搭配 unclassified |
| CBT | 鹿先生過河／小橋 | 01 荷葉、02 木塊，九個位置 | 訓練石頭與各級配置 |
| ARI | 貓狗合唱團 | 01 豬／羊；02 牛／猴 | 貓／狗；語意角色 key cat／dog 不必然等於正式動物 |
| DCCS | 孔雀小姐服飾店 | 顏色、衣物種類、袋內衣物 | 同類素材，專業級增加風中反向規則 |
| LB | 幫助迷路的綿羊奶奶 | 01 淺／深灰石頭；02 紅／紫信箱 | 黃／藍門牌，內部第一色仍可用 red 相容 key |

角色、背景與完成卡片主要為遊戲化介面；好壞水果、物件池、方塊座標、動物音訊、衣物維度及路線門牌是**測量刺激**，改動需要規格分版。WebP、MP3、MP4 的檔案數、大小與引用清冊見附錄，不推定所有素材皆由生成式 AI 製作。Repository 原型／製作腳本只能證明部分製作歷程；缺少素材逐項來源、授權與生成參數登錄仍列風險。[E04–E09、E50](#c90)

<a id="c12"></a>
## 12. 整體生命週期與操作旅程

共通的取得資料流程為選取幼兒及模式、載入規格／素材、影片／規則／試玩、開始 Attempt、記錄 Trial、完成或中斷、本機持久化、背景同步、回地圖或查結果。各遊戲的影片、語音與試玩順序不完全一致，不以一個共用元件假設六項都相同。

<a id="f13"></a>
<a id="f21"></a>
**F13／F21 遊戲生命週期與中斷恢復。** 來源：useTestAttempt、resultManager、resultSync；E10–E12。狀態：Implemented／靜態＋歷史整合。雲端暫時失敗不走遊戲中斷分支；本機失敗則安全暫停。

```mermaid
flowchart TD
 Entry["登入／選幼兒／模式／任務"] --> Media["載入／說明／練習"]
 Media --> Begin["捕捉owner與attempt UUID"]
 Begin --> Trial["呈現與反應紀錄"]
 Trial --> Checkpoint["本機持久化checkpoint"]
 Checkpoint --> More{"完成規則？"}
 More -->|否| Trial
 More -->|是| Complete["terminal完成紀錄持久化"]
 Complete --> Outbox["背景上傳＋完整查回"]
 Outbox --> End["已驗證ACK／結果投影"]
 Trial -->|真正離開或技術故障| Interrupted["保存有效資料／interrupted"]
 Checkpoint -->|IDB失敗| Pause["STORAGE_FAILED暫停與重試"]
 Outbox -->|網路失敗| Pending["保留pending與退避"]
 Pending --> Outbox
 Interrupted --> Reenter["重開讀回中斷紀錄；依原規範重新開始"]
```

<a id="f14"></a>
<a id="f15"></a>
**F14／F15 首次與重複使用旅程。** 來源：登入／ChildSelect／ModeSelect／TestMap／GameMenu；E01–E03。狀態：Implemented／靜態。journey 的1–5值只用於圖形排列，非真實滿意度評分。

```mermaid
journey
 title 首次與重複使用的操作階段（示意）
 section 首次
  登入與選幼兒: 3: 家長
  選正式評測與練習: 3: 家長,幼兒
  固定任務與本機保存: 3: 幼兒,系統
 section 重複使用
  讀個人訓練歷史: 3: 系統
  接受或略過推薦: 3: 家長
  訓練與成就進度: 3: 幼兒,系統
  家長或專業端查看: 3: 家長,專業人員
```

<a id="c13"></a>
## 13. 六項關卡配置

正式地圖固定 ARI、DCCS、PM、CBT、LB、SRT。訓練選單的能力群為專注（SRT／ARI）、記憶（PM／CBT）、規則（DCCS／LB）；這是介面分組，不是因素分析結果。訓練 Stage 數與順序由家長設定、訓練計畫及線上推薦組合。每日分鐘設定參與計畫產生，不能理解為所有遊戲在該分鐘數一到即中止；各任務仍用各自的時間／題數終止規則。[E02、E03、E31](#c90)

<a id="f12"></a>
**F12 六項場景與任務代碼。** 來源：TestMapPage與task display config；E02、E50。狀態：Implemented／靜態。連線表示同一森林入口，沒有表示六個分數為同一心理量尺。

```mermaid
flowchart LR
 Map["森林地圖"] --> ARI["ARI 貓狗合唱團"]
 Map --> DCCS["DCCS 衣物分類"]
 Map --> PM["PM 圖片記憶"]
 Map --> CBT["CBT 石頭路序列"]
 Map --> LB["LB 綿羊奶奶門牌"]
 Map --> SRT["SRT 松鼠採橡實"]
```

<a id="c14"></a>
## 14. 關卡解鎖

正式地圖的完成判定為有該遊戲 result、星數 ≥1 或 completionMarker 任一成立；可進入則包括已完成、位於目前順序可用範圍、前項有結果／星數／marker。這不是「一定要高分才解鎖」。它是前端進度投影，不能用來證明該 Result 雲端完整或臨床有效。`useTemporaryTestUnlock` 另有測試用解鎖旗標，需與正常研究流程區分。[E02](#c90)

訓練地圖 `stageStateMap` 以此前所有 Stage 完成才開下一 Stage；已完成者可再進入。資料來自依幼兒／Stage 保存、由持久化結果投影的進度。未完成、儲存失敗不應投影為完成；離線但完成本機持久化者可更新本機進度，不代表已同步。[E03、E31](#c90)

UCB 候選來自所選訓練任務集合，與正式地圖是否已通關不是同一過濾器；沒有找到「只能推薦正式已解鎖任務」的一般條件，不應自行加上這種敘述。

<a id="f18"></a>
**F18 正式與訓練解鎖。** 來源：TestMapPage gamesWithStatus；GameMenu stageStateMap；E02、E03。狀態：Implemented／靜態。正式的本機完成投影不等於醫療有效評測；測試解鎖旗標是例外。

```mermaid
flowchart TD
 Mode{"模式"} -->|正式| First["ARI初始入口；固定六任務順序"]
 First --> Stored{"前項有結果／星數達1／完成marker？"}
 Stored -->|是| Next["可開後項；已完成項可重入"]
 Stored -->|否| Locked["後項維持鎖定；測試旗標例外"]
 Mode -->|訓練| Stage["家長任務設定與Stage序列"]
 Stage --> Prev{"前Stage均完成或本Stage已完成？"}
 Prev -->|是| Play["開放；未完成者active"]
 Prev -->|否| Gray["灰掌鎖定"]
```

<a id="c15"></a>
## 15. 熊掌狀態

<a id="f19"></a>
**F19 熊掌狀態表**。來源：`GameMenuPage.stageStateMap` 與 pawAsset 選擇；Implemented／靜態確認。此表適用訓練地圖，不擴張成所有頁面共同的狀態機。

| 顏色 | 精確條件 | 實際狀態 | 可進入 | 資料／更新 |
|---|---|---|---|---|
| 綠 | completedStageIds 包含本 stageId | 本機有完整完成投影 | 是 | stage result／progress；完成、focus、pageshow、storage／visibility refresh |
| 黃 | unlocked 且未 completed | 目前可操作 Stage | 是 | 第一項，或此前 Stage 皆 completed；測試解鎖可覆寫 |
| 灰 | 未 completed 且未 active | 尚未開放 Stage | 正常流程否 | 前序缺完成；不是雲端同步失敗色碼 |

熊掌不表示遊戲難度、徽章階級或 UCB 分數。綠色也不表示醫療品質檢查通過。不同幼兒進度隔離由 owner-scoped storage 及 childId／stageId key 保證其設計意圖；跨裝置的最新程度仍依結果是否完成同步與重新讀取而定。[E03、E11–E12、E31](#c90)

**F19 熊掌狀態轉換。** 來源：GameMenuPage stageStateMap與paw assets；E03。狀態：Implemented／靜態。顏色對應前端Stage狀態，非資料品質等級。

```mermaid
stateDiagram-v2
 [*] --> Gray
 Gray: 灰掌＝未解鎖
 Yellow: 黃掌＝已解鎖未完成
 Green: 綠掌＝已完成
 Gray --> Yellow: 前序完成或測試開放
 Yellow --> Green: 合法Stage完成投影
 Green --> Green: 重看／重入仍保留完成
```

<a id="c16"></a>
## 16. 前導、步驟影片、語音與結尾

資源集中在既有 asset 與各任務設定，頁面透過 import 讓 CRA 產生帶雜湊 URL；不是把開發用 `src/asset/...` 字串直接送到正式站。影片的存在、實際引用與流程要分開查核。CBT 訓練頁以 import endingVideo 引用 CBT_end.mp4，再由 VideoOnlyPage.onDone 進結果；正式 CBT 頁未引用結尾影片，顯示其完成卡，不能替它補造相同影片流程；LB／SRT 結尾取消 chicken、SRT 結尾使用 SRT_icon.webp，是已提交版本的介面變更，不延伸到其他任務。[E04–E09、E50](#c90)

正式評測前的理解提示與訓練中提示應分開紀錄；正式刺激音與旁白／背景音互不干擾的設計須按遊戲確認。ARI runtime 有實際解碼與單一刺激播放器；不能因其存在就宣稱其他五項共用同樣 runtime。Service Worker 並非持久化結果的必要依賴，未找到已註冊的 PWA 離線整站保證。

<a id="f20"></a>
**F20 前導與結尾媒體流程。** 來源：六test／training頁；E04–E09。狀態：Implemented／靜態。各任務可略過／播放的階段不同；不將所有正式流程假定均有結尾影片。

```mermaid
flowchart LR
 Task["任務頁"] --> Intro["既有前導／操作影片"]
 Intro --> Practice["規則語音與練習"]
 Practice --> Actual["正式或訓練試次"]
 Actual --> Save["先完成結果保存流程"]
 Save --> End["依各頁顯示結尾影片或完成卡"]
 End --> Buttons["原有下一步／結果／森林按鈕"]
```

# 第三篇：認知任務與雙模式

<a id="c17"></a>
## 17. 正式評測

正式評測以相對固定的規格、題本、規則及開始／結束條件取得可追溯行為。PM／CBT 依既定停止規則提前結束仍可能屬完成該規格；技術中斷則不應被標記為完整評測。正式流程不由 UCB1 決定題目難度，亦不應繼承訓練難度。原始結果保存版本、mode、status、Trial 與提示；品質判定、來源完整性與解鎖投影須分開。[E04–E12](#c90)

重複施測的替代素材降低單一刺激重複，但不能消除策略、練習、規則熟悉度與重測影響。不同題本、提示、規格及裝置條件需要在比較中保留。正式過程原有中性觸及／點擊音等回饋不是臨床無影響的證據。

<a id="f16"></a>
**F16 正式評測固定流程。** 來源：TestMap與六test頁；E02、E04–E09。狀態：Implemented／靜態。UCB1不改正式順序與規格。

```mermaid
flowchart TD
 Map["ARI→DCCS→PM→CBT→LB→SRT"] --> Version["捕捉正式副本與protocol"]
 Version --> Practice["各任務既有練習通過條件"]
 Practice --> Formal["固定正式刺激與時間"]
 Formal --> Terminal{"完整／合法停止／技術中斷"}
 Terminal --> Local["保存原始Trial及狀態"]
 Local --> Verify["背景同步與完整性查回"]
 Verify --> Clinical["可用性與來源品質再判定"]
```

<a id="c18"></a>
## 18. 日常訓練

訓練提供五級支持與挑戰，各場開始時解析並固定其設定；完成後 analyzer 建議下次難度。PM／CBT 在訓練地圖的 Stage 與獨立遊戲入口具有不同分組邊界：地圖可固定本 Stage 起始負荷、兩題後結束，下一 Stage 才進一步負荷；獨立入口保留所選級別的跨度範圍。不能只讀 protocol 的 min/max 就說每個地圖 Stage 一定把所有跨度跑完。[E03、E31–E32、E40–E45](#c90)

每日分鐘是計畫參數，SRT 自己有固定時長，PM／CBT 有題數與停止規則，ARI 有 12 題，DCCS 各級有 6～15 題，LB 每場十個正確目標或逾時中止。帽子排程不等於這些任務的完成條件。完整 mode 比較見[第 25 章](#c25)。

<a id="f17"></a>
**F17 訓練與下一次決策。** 來源：GameMenu、trainingStageProgress、onlineRecommendation；E03、E18、E31。狀態：Implemented／靜態。analyzer與UCB為兩個輸出；帽子邀請缺口另見F56。

```mermaid
flowchart TD
 Setup["家長允許任務與時間規劃"] --> Catalog["讀各任務最近完成級別"]
 Catalog --> Recommend["UCB推薦一個task action"]
 Recommend --> Select["可接受或自行選擇"]
 Select --> Training["該Stage的訓練protocol"]
 Training --> Save["保存／分析／Stage進度"]
 Save --> Difficulty["下次難度"]
 Save --> Outcome["符合配對才更新推薦outcome"]
 Save --> Badge["符合assignment才累積成就"]
```

<a id="c19"></a>
## 19. SRT：松鼠弟弟採橡實

英文識別在程式同時見 Simple Reaction Time／Simple Reaction Task；現有機制含非目標抑制與持續注意，不能當成只有單一刺激、單一按鍵的純 simple RT。故事名保留採橡實，正式題本實際為水果。訓練刺激有 normal／rotten／golden；golden 的用途為遊戲獎勵，不是另一個純認知分項。[E04、E38、E40](#c90)

| 項目 | 正式站 b6c4a41／2.2.0 | 本機 3.0.0-pilot.1 |
|---|---|---|
| 全場 | 480,000 ms | 480,000 ms，絕對單調時鐘 deadline |
| 可見／作答窗 | 500 ms，首答後移除 | 1,200 ms，首答鎖定但保留完整刺激視窗 |
| interval 定義 | onset-to-onset SOA，1,000／3,000 ms | SOA，2,000／3,000 ms，非 ISI；名目空白為 800／1,800 ms |
| 比例 | 四題三 normal、一 rotten | 相同；組內洗牌，保留跨組避免連續 rotten 的條件 |
| 位置 | 安全區隨機 | x 18～82%、y 24～78%，原設定不變 |
| 題本 | 01 葡萄、02 蘋果 | 相同；正式開始才消耗同瀏覽器 child-specific 輪替 |
| RT | rAF 的 performance.now 起點至 click | 先等圖片載入／解碼，DOM 提交後 rAF 顯示才起算；仍為 round(now-onset) |
| 最後試次 | 舊流程未明確記錄完整視窗有效性 | 不夠 1,200 ms 不開新題；未完整者保存 truncated／not-presented，不作正常漏答 |
| 技術狀態 | 依既有 Attempt 中斷 | render／background／>100 ms frame gap 保留技術性無效資料，不產正式完成分數 |

本機保存沿用 `stimulusOnsetMs`，新增 `stimulusOffsetMs`、`responseWindowMs`、`trialValidity`，並記 `protocolVersion`、實際前一 SOA 與設定下一 SOA。rAF 是呈現代理，不是光電測量。100 ms 是本版工程門檻，需 iPad 前導確認。技術無效以 null correctness、false timeout／miss、completed=false 與必要的 observedResponse 保留，不推定為能力不足。

| 訓練級別 | 全場 ms | 可見／作答窗 ms | SOA ms | normal／rotten／golden | 支持 |
|---|---:|---|---|---|---|
| beginner | 180,000 | 等待點擊，無固定逾時 | 點擊後 1,000 | 100／0／0% | 3,000 ms idle 滑鼠提示 |
| easy | 210,000 | 1,000 | 1,000 | 100／0／0% | 無 |
| medium | 300,000 | 1,000 | 1,000 | 65／30／5% | 無 |
| hard | 390,000 | 1,000 | 隨機 1,000、1,500、2,000、2,500、3,000 | 70／20／10% | 無 |
| expert | 480,000 | 800 | 同 hard | 75／10／15% | 無 |

訓練每 20 個刺激組塊依比例產生並洗牌；正式每四個刺激的配置不同。漏答、點壞物、背景與過快反應分開。既有 RT 統計排除 <150 ms；不足樣本不以零變異解讀。計分權重為正確 35、速度 25、穩定 15、注意維持 10、抑制 10、獎勵搜尋 5，缺少合格子項時依實際可用項目重加權；不得把遊戲總分稱為標準化 EF 分數。完整 scoring 證據見附錄 D，數學共通式見附錄 H。升降條件見第 27／94 章。

<a id="f22"></a>
<a id="f28"></a>
**F22／F28 SRT流程與新正式時間。** 來源：srtProtocol、srtAssessmentPresentation、TestPage_SRT；E04、E38。狀態：Implemented（本機pilot未部署）／靜態＋歷史測試。示例SOA從刺激起始到下一起始；隱藏期不是另加2或3秒。

```mermaid
sequenceDiagram
 participant P as Presentation
 participant D as DOM及rAF
 participant T as TrialRecorder
 P->>D: preload與decode已完成
 P->>D: 對應stimulusId設為可見
 D-->>P: rAF確認onset proxy
 P->>T: onset與1200ms window
 Note over P,T: 點擊先紀錄RT與Trial，再安排中性漣漪
 P->>D: onset+1200ms隱藏
 P->>T: offset／validity
 Note over P,D: onset+2000或3000ms才開始下一刺激
 P->>P: 剩餘不足完整window不開新題
```

<a id="c20"></a>
## 20. PM：湖中女神與兔子妹妹

Picture Memory 為看過物件後從選項找回目標的視覺再認活動，含目標負荷、干擾選擇、觸控與自行送出歷程；不是直接複製單一標準化記憶量表。[E05、E41](#c90)

| 模式／級別 | 記憶物件 | 候選數 | 記憶時間 | 作答上限 | 題數／停止 |
|---|---|---|---|---|---|
| 正式 | 2、3、4、5、6、7 | min(2×目標數,12)，目標皆保留 | 固定 5 秒 | 15 秒 | 各 2 題，最多 12；同跨度兩錯或連續兩逾時依頁面規則停止 |
| beginner | 2 | 同候選公式 | 3 秒 | 15 秒 | 每跨度 2 題；3 秒未操作可提示 |
| easy | 3～4 | 同上 | 3 個為 3 秒；4 個為 5 秒 | 15 秒 | 每跨度 2；地圖 Stage 可只取起始跨度 |
| medium | 4～5 | 同上 | 5 秒 | 15 秒 | 同上 |
| hard | 5～6 | 同上 | 5 秒 | 15 秒 | 同上 |
| expert | 6～7 | 同上，最高負荷只有 5 個干擾物 | 5 秒 | 15 秒 | 同上；記憶量最多 7 |

訓練 min/max 不是全部入口的強制題數。正式倒數與圖片觀看分開，倒數不計觀看／作答時間；實際程式較舊規格文字有細節差異時，應按 page phase 與 runtime 紀錄核對。試玩為 2 目標與 2 干擾，通過理解門檻後才開始正式 Attempt。

新版素材池 81 張：未分類 26、car 7、clothes 8、furniture 17、food 15、ball 8。正式 01 池 41、02 池 50；訓練 01 池 41、02 池 34。每題目標至少含一個指定分類及一個共用未分類；不強制每題抽相似干擾。以 child／mode 的素材呈現次數挑版本，並非所有情況嚴格 01／02 交替。[E50](#c90)

物件選項採共用圓形背景與 contain 圖片。PMScatterBoard以ResizeObserver量測容器、seed固定題內位置，createPMScatterLayout最大直徑220px，保留選取放大1.05、14px總halo與gap，密集時退回安全cell配置；button與圓形選項同尺寸、img填滿並contain。送出按鈕另保留clamp(88px,17dvh,138px)操作列，低高畫面可80px；這是目前尺寸規則，非固定每裝置都220px。既有放大修正應按 CSS／元件及畫面寬度閱讀，不用素材原始解析度當作實際觸控大小。選取、取消、背景與 blocked_select 事件留在 tapLogs；最終錯選才做 visual_similarity → same_category → unrelated 的互斥分類。這是「可能混淆」關聯，不證明幼兒真正錯因。

主分數以正確 50、記憶 35、作答過程 15 組成；RT 及變異的主分數權重為 0，取消不直接扣主分。升級需要獨立成功的跨度證據，不因慢速回想單獨降級。Trial 保存 correctIds、selectedIds、memoryCount、選項、提示、時間、點擊與混淆分析；完整欄位見第 93 章。

<a id="f23"></a>
<a id="f29"></a>
**F23／F29 PM記憶與選圖流程。** 來源：TestPage_PM、TrainingPage_PM、pmProtocol；E05。狀態：Implemented／靜態。正式顯示5秒；訓練依span 3或5秒；候選保留所有目標。

```mermaid
flowchart TD
 Pool["依副本／使用次數取素材"] --> Targets["抽m個記憶物件"]
 Targets --> Memorize["正式5秒；訓練m≤3為3秒，否則5秒"]
 Memorize --> Options["min(2m,12)候選；圓背景"]
 Options --> Answer["15秒內選圖；記錄選取／取消／背景"]
 Answer --> Submit["送出或逾時"]
 Submit --> Judge["比較最終集合；分類漏選與錯選"]
 Judge --> Stop{"兩錯／兩逾時／該入口終止？"}
 Stop -->|否| Targets
 Stop -->|是| Save["保存與span分析"]
```

<a id="c21"></a>
## 21. CBT：鹿先生要過河

Corsi Block Tapping 的空間序列記憶啟發本任務。九方塊是常見原型設定，不是所有變體的必然規範；傳統不規則擺位與本系統規則 3×3 在路徑與編碼策略上不同。沒有將成人 Corsi 常模轉成幼兒數位版標準分數。[R04](#c87)

| 模式／難度 | 可見位置數 | 序列範圍 | 單步呈現 | 作答上限 | 座標／支持 |
|---|---:|---|---|---|---|
| 正式 | 9 | 2～7，各 2 題，最多 12 | 800 ms | 15 秒 | 固定 3×3，順向重現；01 荷葉／02 木塊 |
| beginner | 5 | 2～3 | 1,000 ms | 15 秒 | 固定位置、無環境干擾；3 秒 idle 提示 |
| easy | 6 | 3～4 | 800 ms | 15 秒 | 固定位置、無環境干擾 |
| medium | 7 | 4～5 | 800 ms | 15 秒 | 每題變位、有觀察期環境干擾 |
| hard | 8 | 5～6 | 800 ms | 15 秒 | 同上 |
| expert | 9 | 6～7 | 800 ms | 15 秒 | 同上 |

Protocol 的 `blockCount=min(9,maxLevel+2)` 不等於單純序列長度。增加位置數提高空間選擇／辨識負荷，增加序列長度提高需保持的順序資訊；不宜以同一個 span 代表兩者。`backwardRecall=false`、`allowActiveReplay=false`，不能把 analyzer 的「建議重播支持」描述成頁面已開放倒序／任意重播。[E06、E42](#c90)

序列避免相鄰重複，包含前題末格與新題首格的限制；位置可在序列中非相鄰再出現。正確須按順序完整重現。正式依既定兩次試次與失敗／逾時停止規則結束，不將技術未呈現當空間錯誤。訓練地圖 Stage 固定起始序列兩題的邊界，與獨立入口 min..max 不同。錯誤分類含位置、順序、前段、逾時及支持，最高獨立 span 與有提示成功需分開。結尾引用 CBT_end.mp4 的資源鏈與完成事件不等於影片播放前已雲端同步。

<a id="f24"></a>
<a id="f30"></a>
**F24／F30 CBT序列呈現與作答。** 來源：CBT protocol／formal／training page；E06。狀態：Implemented／靜態。正式800ms亮＋260ms gap；回憶必須同序，不是倒背。

```mermaid
flowchart TD
 Board["正式九石固定；訓練5–9石"] --> Seq["抽序列；禁止相鄰同ID"]
 Seq --> Show["逐步呈現；正式800ms亮"]
 Show --> Gap["260ms間隔；續下一步"]
 Gap --> All{"全部呈現完？"}
 All -->|否| Show
 All -->|是| Cue["作答語音與15秒視窗"]
 Cue --> Recall["依序點擊；記錄每步／首次錯位／提示"]
 Recall --> Rule{"本跨度2次／停止規則"}
 Rule --> Next["下一span或完成保存"]
```

<a id="c22"></a>
## 22. DCCS：孔雀小姐的服飾店

Dimensional Change Card Sort 的核心為先依一個維度分類，再切換另一維度。本系統使用顏色、衣物種類及透明袋內衣物顏色；不能將「袋內顏色」和所有傳統 bordered DCCS 條件視為同一標準程序。[E07](#c90)、[R03](#r03)

正式三段以 `buildDccsTrialSets` 的固定題集合為準，01／02目前皆4＋4＋4＝12題；每段先有規則引導與練習，連續兩題正確是**練習通過門檻**，不是正式成績通過門檻。正式可見刺激與作答不設訓練式 10／15 秒期限；實際各段題數與固定刺激清單由附錄 D 的函式來源重現，不用訓練表的 6／8／12／15 反推。每次首次正式刺激真正開放時才標記副本已用；語音重播及中斷保留事件。

| 訓練級別 | 規則／切換點 | 題數 | 每題上限 | 提示／干擾 |
|---|---|---:|---|---|
| beginner | color | 6 | 15 秒 | idle 3 秒 |
| easy | color → type，4 題後切換 | 8 | 15 秒 | idle 3 秒 |
| medium | color → type → bagColor，4／8 切換 | 12 | 15 秒 | idle 3 秒 |
| hard | 同 medium | 12 | 10 秒 | 無提示 |
| expert | 同三階段，5／10 切換 | 15 | 10 秒 | 無提示；最後袋子階段，該題經 6 秒起風時選相反箱，題末停風 |

`interferenceRate=0.5`、`bagInterferenceRate=0.5` 是訓練配置。各級內規則階段推進不是「難度升級」；analyzer 只決定下次級別。持續性錯誤需有前規則與實際反應的比較資料，不能把每個 switch trial 的錯誤都叫 perseveration。測驗／訓練保存 rule、matchBy、isReverseRule、expected／actual position、switch 與 old-rule 相容性；缺值不補成臨床異常。[E07、E44](#c90)

<a id="f25"></a>
<a id="f31"></a>
**F25／F31 DCCS正式三階段。** 來源：buildDccsTrialSets、formalSets、DCCS_RULES；E07。狀態：Implemented／靜態。兩副本皆4+4+4題；dualRule未納入formalSets。

```mermaid
flowchart TD
 A["顏色練習：連續2正確"] --> B["顏色正式4題"]
 B --> C["種類練習：連續2正確"]
 C --> D["種類正式4題"]
 D --> E["袋內顏色練習：連續2正確"]
 E --> F["袋內顏色正式4題"]
 F --> Save["保存12題正式及分離練習資訊"]
 Wrong["練習錯誤"] --> Reset["連對歸零，依規範再練習"]
```

<a id="c23"></a>
## 23. ARI／ART：貓狗合唱團

現行代碼為 **ARI（Auditory Rule Inhibition）**。本次未找到 ART 可無損替代 ARI 的一般映射，不更改舊代碼或把所有歷史 ART／SSG 直接歸入 ARI。遊戲中文名為貓狗合唱團，但正式題本為豬／羊及牛／猴。cat／dog 是歷史 scoring roles，實際 animal ID／label 另存。[E08](#c90)

Silly Sounds Stroop 有看圖發相反叫聲及聽聲點不相符動物等文獻版本；本系統是聽覺刺激到相反圖像的選擇，不是口語 Stroop 的完全複製。正式其他動物的熟悉度、音訊長度及辨識性可能改變負荷；尚無替代題本等值證據。

| 模式／級別 | 題數 | 聲音前等待 | 作答上限 | 重播 | 提示／干擾 |
|---|---:|---:|---:|---|---|
| 正式 | 20 | 500 ms | 5,000 ms | 否 | 01 豬↔羊、02 牛↔猴；不使用訓練提示 |
| beginner | 12 | 500 ms | 10,000 ms | 是 | 3 秒提示，連錯 3 次提示；無背景干擾 |
| easy | 12 | 500 ms | 10,000 ms | 是 | 無答案提示、無背景干擾 |
| medium | 12 | 500 ms | 5,000 ms | 否 | 無答案提示／背景干擾 |
| hard | 12 | 500 ms | 5,000 ms | 否 | 背景干擾，volume 0.25 |
| expert | 12 | 500 ms | 3,000 ms | 否 | 背景干擾，volume 0.25 |

刺激本身沒有統一固定音檔毫秒長度；依素材原生音訊播放，不能把 500 ms 前等待填為音檔長度。RT 維持由 HTMLMediaElement `playing` 事件起算，與 `play()` 呼叫或 fetch 開始不同。音訊預載會實際讀取及解碼，開始操作同步 unlock AudioContext／audio，單一刺激播放器與有界快取避免每題重抓。未開始的特定暫時錯誤可有限重試；已部分播放不直接重播當正常題，技術中斷不計幼兒錯誤。[E37](#c90)

Trial 包含 soundType、實際動物對照、expected／selected target、anticipation、sameAnimalError、timeout、hint／replay 與音訊技術事件。音訊 runtime 的工程修復不能證明四台實體 iPad 的根因已被完全定位；缺現場 error diagnostics 時仍列 Not Verified／Blocked。

<a id="f26"></a>
<a id="f32"></a>
**F26／F32 ARI聲音呈現與技術失敗。** 來源：ariAudioRuntime、ariProtocol、TestPage_ARI；E08、E37。狀態：Implemented／靜態＋歷史音訊測試。playing以前不開始RT；部分播放後不當正常題重播。

```mermaid
flowchart TD
 Gesture["開始按鈕：同步unlock/resume"] --> Load["預載／decode所有必要刺激"]
 Load --> Ready{"已準備？"}
 Ready -->|否| Hold["不開正式Trial；顯示可恢復錯誤"]
 Ready -->|是| Delay["500ms前置等待"]
 Delay --> Play["單一刺激channel play"]
 Play --> Started{"playing已發生？"}
 Started -->|是| Window["記錄onset；正式5000ms作答"]
 Started -->|否| Retry["僅可重試錯誤有限次；不計RT"]
 Retry --> Play
 Window --> Answer["選相反動物或逾時"]
 Window -->|部分播放技術故障| Invalid["技術中斷；保存先前有效Trial"]
 Answer --> Next["正式20題／訓練12題或停止"]
```

<a id="c24"></a>
## 24. LB：幫助迷路的綿羊奶奶

歷史代碼 Linking Balloons 保留，現行畫面主要是門牌／路標選擇與奶奶尋路，不是需要連續畫線的氣球活動。不能單憑英文代碼把它稱為標準化 Trail Making Test。數字、顏色、順序及動作控制共同影響結果。[E09、E45](#c90)

| 模式／級別 | 選項／目標 | 正確路線 | 上限 | 支持 |
|---|---|---|---|---|
| 正式第一段 | 1～10 單色目標 | 正序 | 不套用訓練期限 | 先有 1～5 試玩 |
| 正式第二段 | 每數兩色，共 20 選項；10 目標 | 第一色 1、第二色 2…第二色 10 | 同上 | 先有交替至 6 的試玩 |
| beginner | 10／10 | 單色 1→10 | 每目標 20 秒 | 3 秒正確目標提示 |
| easy | 20／10 | 黃 1、藍 2…藍 10 | 15 秒 | 3 秒或顏色規則錯誤立即提示 |
| medium | 20／10 | 同 easy | 15 秒 | 無 |
| hard | 10／10 | 單色 10→1 | 15 秒 | 無 |
| expert | 20／10 | 藍 10、黃 9…黃 1 | 15 秒 | 無 |

訓練每一步答對前進，誤點不延長該步期限；逾時保存進度、非完整完成。正式按頁面處理完整路線與判定，不套用訓練的逐步提示／倒序。門牌每次開局在安全位置洗牌，同輪提示、等待與誤點不重新洗牌。完成回顧中奶奶逐牌前進、進屋，鎖定作答後才保存完成結果。這段回放不是作答 RT。[E09](#c90)

提示總數 promptCount 與 idle／rule-error 子型、expected／selected step、number／color、switch／backward、wrong-order／rule-error、reactionTime、timeout 與位置需保留。資料中 red 相容 key 不能直接顯示成紅色訓練刺激，現行美術是黃／藍。

<a id="f27"></a>
<a id="f33"></a>
**F27／F33 LB步驟與錯誤判斷。** 來源：LB pages／lbProtocol／lbScoring；E09、E45。狀態：Implemented／靜態。名稱沿用Linking Balloons，畫面實為門牌點擊。

```mermaid
flowchart TD
 Route["建立數字／顏色目標序列"] --> Expected["目前expected number/color"]
 Expected --> Click["點擊門牌並擷取RT"]
 Click --> Match{"符合當前步？"}
 Match -->|是| Advance["記錄正確並前進"]
 Match -->|否| Wrong["記錄順序／規則錯誤，不前進"]
 Wrong --> Expected
 Advance --> End{"完成路徑？"}
 End -->|否| Expected
 End -->|是| Review["既有回顧／保存／完成卡"]
 Timeout["訓練各步15或20秒到時"] --> Record["記錄timeout依既有流程處理"]
```

<a id="c25"></a>
## 25. 六任務與雙模式比較

<a id="f34"></a>
**F34 六任務難度總表**。來源：六 protocol 與訓練頁，Implemented／靜態確認；共有 6×5＝30 個現行訓練設定，不把題本或正式內部跨度再算為訓練級別。

| 項目 | 正式評測 | 日常訓練 |
|---|---|---|
| 目的／順序 | 固定規格取得行為；正式地圖 ARI→DCCS→PM→CBT→LB→SRT | 家長所選任務與計畫 Stage；UCB 可推薦下一 task |
| 難度 | 固定題本／負荷進程／既定停止 | 各任務五級；開始時固定本場設定 |
| 升降級 | 不由 UCB／訓練 analyzer 改正式刺激 | 完成後建議下一場；PM／CBT 地圖 Stage 有負荷邊界 |
| 練習 | 獨立練習、理解門檻，不混成正式 Trial | 通常沿用步驟影片後進訓練，依各頁支持 |
| 回饋 | 既有中性接收回饋、開始／完成語音按任務 | 較多提示、正誤回饋及故事動畫 |
| 解鎖 | 前端正式完成投影，不代表雲端有效 | 依 Stage 完成順序，非認知門檻共同模型 |
| 成長徽章 | 新制不累積 | 指派難度＋completed=true＋accuracy≥80% 等資格 |
| 猜帽子 | 不屬正式能力計分；無正式共用邀請鏈證據 | 小遊戲可進，5～8 Stage 排程串接不完整 |
| 保存／中斷 | Attempt／Result／Trial；技術與正常停止分開 | 同持久化底層，但完成與支持語意按任務 |
| 研究解讀 | 需保留 protocol／題本／裝置與提示 | 需保留實際難度、支持、Stage、推薦與完成狀態 |

完整數值不以單一難易表互相比較；30 級設定的常數快照與逐項升降級原始判斷見附錄 D／E。原始 Trial 與雲端確認不得被星星、徽章或地圖顏色取代。

# 第四篇：適性訓練與演算法

<a id="c26"></a>
## 26. 任務內適性難度

六項任務各有專用 analyzer，並非一條「正確率高就升級」的共用規則。輸出為下一次訓練的難度、記憶廣度與觀察性建議；正式評測不接受這些輸出。新一場通常採五級 `beginner/easy/medium/hard/expert`，數值映射為 1–5。初始值與任務最近完成訓練的 `nextDifficultyLevel` 有關，沒有證據顯示線上 UCB1 直接以年齡、診斷或正式測驗原始分數計算初始級別。[E31、E32、E40–E45](#c90)

「同一場內 PM／CBT 隨記憶長度前進」與「下一場訓練難度」是兩種調整。地圖 Stage 也可固定跨度、只做該跨度兩次，而非每次入口都跑完整級別範圍。應把入口、Stage、difficulty、memory span 一併保存，不能只比較 difficulty 名稱。

<a id="f36"></a>
<a id="f37"></a>
<a id="f38"></a>
<a id="f39"></a>
<a id="f40"></a>
<a id="f41"></a>
<a id="f44"></a>
**F36／F37／F38／F39／F40／F41／F44 六任務適性決策狀態。** 來源：六training analyzer；E40–E45；精確條件第27/94章。狀態：Implemented／靜態。合併表示共同輸出形狀；並非六任務共用同一門檻。CBT可降兩級。

```mermaid
stateDiagram-v2
 [*] --> Analyze
 Analyze: 使用當前任務專用analyzer
 Hold: 維持目前級別
 Up: 下一級＋1並clamp
 Down: 下一級−1；CBT分支可−2
 Analyze --> Hold: 資料不足或維持優先條件
 Analyze --> Up: 該任務全部升級門檻通過
 Analyze --> Down: 該任務降級分支命中
 Up --> Saved: 寫入nextDifficulty
 Down --> Saved
 Hold --> Saved
 Saved --> Analyze: 下次訓練；非正式規格
```

<a id="c27"></a>
## 27. 六項遊戲升降級機制

以下為 analyzer 實際判斷的摘要。百分比門檻用 0–100 表示；PM 原始比率用 0–1，特別標明。空值是否可通過必須依各條件判斷，不能用 0 補齊。完整優先序、邊界及回傳程式見[附錄 E](#c94)。

<a id="f35"></a>
**F35 六任務升降級條件。** 來源：六個 training analyzer；狀態 Implemented／靜態確認。此為工程規則，尚無研究支持這組門檻是幼兒常模或最佳學習區。

| 任務 | 升級條件（須同時滿足，另述例外） | 降級條件（任一或優先序） | 維持與邊界 |
|---|---|---|---|
| SRT | 有效 Trial ≥15、有效 RT ≥8；正確率 ≥85、獨立命中 ≥80、漏答 ≤10、背景誤點 ≤10、協助 ≤20；足量抑制資料時誤點率 ≤15；CV 無值或 ≤0.35；疲勞非 high | 資料足量後：正確率 <65、漏答 >25、足量抑制誤點 >30、背景誤點 >25、協助 >40、CV >0.5 或疲勞 high | 資料不足維持；升級優先於降級；±1，限制 1–5 |
| PM | 至少 2 題，正確率 ≥0.85、逾時 ≤0.15、協助 ≤0.10；達本級最大 span 且 <7、無 earlyStop；另須該 span 至少兩次獨立正確 | span_two_timeouts、逾時 ≥0.5、正確率 <0.5，或 span_two_failed 且正確率 <0.65 | 不符即維持；±1；next span 升時 +1、降時 −1，再夾限下一級範圍 |
| CBT | 排除前置弱點／疲勞條件後，綜合 score 達當級 65／70／75／85／90 | 正確率 <0.55 且早期錯誤 ≥0.4；位置錯誤 ≥0.45；逾時 ≥0.3 且正確率 ≥0.5；或分數 40–<55 降一級、<40 降兩級 | 無題維持；疲勞落差 ≥0.3、順序錯誤 ≥0.45、救援正確 ≥0.4、閒置提示 ≥0.35 會優先維持並給建議；一般 55 至升級門檻維持 |
| DCCS | 資料足量（beginner至少3題、其餘至少4題）；總分 ≥83、正確率 ≥0.8；需要切換時切換題存在且 ≥0.7；需要干擾時題目存在、控制 ≥0.75、干擾正確率 ≥0.65；疲勞 low、穩定分數 ≥50、無缺必要條件 | 疲勞 high 優先降；或總分 <52、正確率 <0.55、必要切換正確率 <0.5、必要干擾控制 <0.5、舊規則錯誤 ≥3 或其比例 ≥0.5 | 無足量資料維持；±1，限制 1–5；未發生切換不等於切換表現完美 |
| ARI | 至少 6／12 題；AI score ≥82；各級正確率 ≥85／85／85／90／90；逾時、同動物錯誤、搶答各 ≤12／12／10／8／8；穩定度 ≥60／60／65／70／70；無可靠的 ≥20 點前後半下降 | 足量時 AI score <55；或正確率 <50／50／55／58／58；逾時或同動物錯誤 ≥38／38／32／28／28。少於 6 題僅正確率 <45、逾時 ≥45 或同動物 ≥45 才降 | ±1；其餘維持。stabilizer 可要求重複升級，但缺 previousAnalysis 直接回傳原決策，不能宣稱線上固定要兩場 |
| LB | 至少 5 個可分析步驟，總分 ≥82、正確率 ≥82、切換正確率 ≥72、逾時 ≤15、提示 ≤30、最長連錯 ≤2。更高門檻為總分／正確率 ≥92、切換 ≥85、逾時 ≤5、提示 ≤10、連錯 ≤1 | 嚴重：正確率 <35、切換 <30、逾時 ≥45、連錯 ≥5 或總分 <35；一般：正確率 <58、切換 <52、逾時 ≥30、提示 ≥55、連錯 ≥3 或總分 <55 | 降級優先；兩種升級皆只 +1，降級 −1；無切換時採分析器既有可用指標替代，不能解讀為已測得切換能力 |

CV 為 RT 的變異係數；各任務的 fatigue 是行為規則估計，不是生理疲勞量測。CBT 的「建議增加重播」只是文字分析；protocol 明確禁用主動重播時，建議不會自動改寫 protocol。SRT 的 150 ms RT 品質下限與通用研究管線 80 ms 下限屬不同層次，見第 57 章。

<a id="c28"></a>
## 28. 歷史難度繼承

`trainingStageProgress.nextTrainingLevel` 優先讀 `rawResult.nextDifficultyLevel`，再讀 DCCS／adaptiveAnalysis／aiAnalysis 相容欄位，限制 1–5。`buildTrainingActionCatalog` 對每個可選任務讀最近**完成訓練**，產生一個下一級 action；PM 可附 `memory_span`。兒童、訓練 Session、Stage 均參與本機進度鍵，帳號隔離另由 storage runtime 處理。[E31、E32](#c90)

不完整／中斷訓練不應推進 completed Stage。換帳號不是沿用前一個帳號的 outbox；同幼兒跨裝置繼承則取決於雲端回傳與本機恢復順序，沒有伺服器端分散式 difficulty 鎖的證據。因此「同裝置重開讀回」與「兩台同時開始永遠採相同最新版難度」須分開驗證。

<a id="f42"></a>
**F42 跨次訓練難度繼承。** 來源：trainingStageProgress、trainingDifficulty；E31、E32。狀態：Implemented／靜態。同幼兒與任務最近完成訓練；中斷不當完成進度。

```mermaid
flowchart LR
 Result["最近完成training rawResult"] --> Priority["nextDifficultyLevel優先；相容欄位fallback"]
 Priority --> Clamp["限制1–5"]
 Clamp --> Catalog["每task一個action；PM可附span"]
 Catalog --> Entry["下次Stage啟動參數"]
 Owner["owner＋child隔離"] --> Result
```

<a id="c29"></a>
## 29. Multi-Armed Bandit

MAB 在多個可選 action 中，利用已觀察的 reward 與尚未探索的不確定性做選擇。本專題 UCBPolicy 的 arm 是**任務代碼**，不是把全部 30 個 task×difficulty 當成 30 個獨立 arm。任務難度先由各 analyzer 與最近歷史設定，再交給 policy 選任務。Random、EpsilonGreedy、ContextualBandit 模組另存在，不能因此宣稱正式入口同時部署四種策略。[E17、E18](#c90)

探索是讓樣本較少的任務有機會被選；利用是偏向歷史平均 reward 高者。Regret 的理論定義為相對未知最佳 arm 的累積期望報酬差，不是幼兒「損失多少認知能力」。Auer 等人的有界、平穩 bandit 理論沒有證明本系統的六種行為量尺可互換，也沒有證明訓練轉移。[R12](#r12)

<a id="f45"></a>
<a id="f48"></a>
**F45／F48 MAB探索與利用。** 來源：UCBPolicy與Auer等；E17、R12。狀態：Implemented／概念示意。選擇次數少使探索項高；高平均reward使利用項高。

```mermaid
flowchart TD
 History["完成outcome歷史"] --> Mean["各task平均reward"]
 History --> Count["各task次數n與總t"]
 Mean --> Exploit["利用：偏高表現報酬"]
 Count --> Explore["探索：sqrt(2 ln t / n)"]
 Exploit --> Score["相加排序；未試task先選"]
 Explore --> Score
 Score --> Task["選一個task arm"]
```

<a id="c30"></a>
## 30. UCB1

標準式與預設實作一致，探索係數預設 2：

$$
U_i(t)=\bar r_i+\sqrt{\frac{c\ln(\max(t,1))}{n_i}},\quad c=2,\ n_i>0.
$$

`t` 是已記錄 outcome 的累計數；`n_i` 是該任務已更新數；不是點擊推薦卡次數。未試過的 arm 先行處理，不會真的除以 0。`update` 逐次平均：

$$
n_i\leftarrow n_i+1,\qquad \bar r_i\leftarrow\bar r_i+\frac{r-\bar r_i}{n_i}.
$$

呼叫鏈：GameMenu → `createOnlineRecommendation` → child-scoped 歷史 hydration → `buildTrainingActionCatalog` → `recommendAndLog` → `makeRecommendation` → `allowedActionBoundary` → `UCBPolicy.recommend` → 寫入 decision 後回傳。完成訓練後才經 `completeActiveRecommendation` 配對同 Stage／Session／task 的結果更新 outcome。未完成不當作完成 reward；忽略推薦玩其他任務，不能把結果配到原推薦任務。[E18](#c90)

`allowedActionBoundary` 有兩條路：提供 `task_difficulties` 時只接受該任務指定級別；沒有時才採 current±max_step（預設 1），當數值非有限值時才走≤2 fallback；但預設null經Number(null)=0，直接呼叫沒有task_difficulties時實際只留下L1，與註解「無目前難度允許1或2」有落差。線上catalog使用task_difficulties而不走這條分支。線上目錄會傳各任務 analyzer 決定的級別，因此不能把一般 ±1 邊界描述為可以抵銷 CBT 的 −2 建議。

平手依候選陣列穩定排序與首次出現順序。候選來源是家長選定訓練任務，沒有傳入正式地圖鎖定狀態；不能聲稱 UCB1 一定只推薦「正式評測已解鎖」遊戲。年齡未直接進入 UCB score；context 中部分變化／變異欄位目前為 0 佔位。decision ID 是輸入字串的 32-bit hash，不是 UUID；資料庫唯一鍵會阻止覆寫，但極大規模存在碰撞風險。

<a id="f50"></a>
<a id="f51"></a>
**F50 UCB 數值表；F51 排名。** 來源：本次以實際 UCBPolicy 公式重算的合成例；狀態 Implemented／純函式數值確認。各歷史 reward 只為示例，非兒童資料；`t=13`。

| 任務 | n | 合成歷史 reward | 平均 | 探索項 | UCB | 排名 |
|---|---:|---|---:|---:|---:|---:|
| CBT | 4 | 0.8,0.8,0.8,0.8 | 0.8000 | 1.1325 | 1.9325 | 5 |
| PM | 2 | 0.75,0.75 | 0.7500 | 1.6015 | 2.3515 | 3 |
| SRT | 1 | 0.9 | 0.9000 | 2.2649 | 3.1649 | 1 |
| ARI | 3 | 0.6,0.6,0.6 | 0.6000 | 1.3077 | 1.9077 | 6 |
| LB | 2 | 0.7,0.7 | 0.7000 | 1.6015 | 2.3015 | 4 |
| DCCS | 1 | 0.65 | 0.6500 | 2.2649 | 2.9149 | 2 |

推薦 SRT，並非單因正確率最低。SRT 再完成一場 reward=0.91 後，`t=14,n=2,mean=0.905`，UCB 約 2.5295；DCCS 尚只有一次，約 2.9474，排名會改變。低次數的探索項可能大於 1；reward 有界不代表 UCB score 必須在 0–1。

<a id="f46"></a>
**F46 UCB1線上呼叫與紀錄。** 來源：GameMenu→onlineRecommendation→engine→decisionLog；E17、E18。狀態：Implemented／靜態＋歷史整合。推薦先保存；只匹配完成訓練更新一次outcome。

```mermaid
sequenceDiagram
 participant M as GameMenu
 participant O as OnlineRecommendation
 participant P as UCBPolicy
 participant DB as Supabase
 M->>O: child／allowedTasks／Stage
 O->>DB: 授權participant及完成歷史
 DB-->>O: 歷史outcomes
 O->>P: 重建counts/means與合法actions
 P-->>O: 第一未試或最大UCB
 O->>DB: insert decision
 DB-->>O: decision ACK
 O-->>M: 推薦卡；可自行選擇
 M->>O: 完成且task/Stage/Session匹配
 O->>DB: 寫一次outcome；失回應查回source_result_id
```

**F51 UCB長條比較（F50同一合成資料）。** 來源：實際公式重算，Implemented／數值確認。縱軸為UCB分數、非正確率；不是兒童或臨床成效資料。使用Mermaid xychart，較舊的Markdown預覽器若不支援，仍可閱讀F50數值表。

```mermaid
xychart-beta
 title "合成案例：六任務UCB分數"
 x-axis ["CBT", "PM", "SRT", "ARI", "LB", "DCCS"]
 y-axis "UCB score" 0 --> 3.5
 bar [1.9325, 2.3515, 3.1649, 1.9077, 2.3015, 2.9149]
```

<a id="c31"></a>
## 31. Reward 函數

`reward_balanced_v1` 把正確率、速度效率、RT 穩定度與完成狀態組成報酬。令 `clip(x)=min(1,max(0,x))`、`A=clip(accuracy)`、`T=target_rt_ms||1000`，則：

$$
E=A\,\operatorname{clip}\left(\frac{T}{\max(RT,0.25T)}\right),\quad
S=1-\operatorname{clip}\left(\frac{SD_{RT}\ \text{或}\ 0}{\max(T,1)}\right),\quad
C=\mathbf1[completed\ne false].
$$

$$
r=\operatorname{clip}(0.55A+0.20E+0.15S+0.10C).
$$

無有效非負 RT 時 `E=0.5A`；accuracy／efficiency 版本分別只回傳 A／E。例 A=0.9、RT=900、T=1000、SD=100、completed=true：E=0.9、S=0.9，reward=**0.91**。正確率 0.5、其餘相同時為 0.61。[E19](#c90)

注意 `onlineRecommendation.buildRecommendationOutcome` 常以 `Number(summary.avgReactionTime||0)` 供值；缺 RT 可能進到 **0 ms 分支**，效率反而滿額；缺 SD 也得到 S=1。因此不能聲稱缺資料一定受保守處罰。completed 判斷是嚴格 `===false`，呼叫端完成資格閘門仍必要。

這是「表現及完成報酬」，不是 `1-accuracy` 的補弱報酬，不包含能力增益、需求差距、成就數、帽子獎勵或 RAG 回答。傾向高 reward 任務並兼顧探索，不能直接宣稱「優先訓練最弱認知能力」。難度未直接出現在公式，難度改變會間接改變 A／RT／SD；不同任務 target RT 與缺值模式也影響公平性。這些是研究限制，本次未修改公式。

<a id="f47"></a>
**F47 balanced reward計算。** 來源：calculateReward；E19。狀態：Implemented／純函式數值確認。不含徽章／帽子／RAG；缺值處理限制見31章。

```mermaid
flowchart LR
 A["accuracy clip0–1"] --> W["0.55A＋0.20E＋0.15S＋0.10C"]
 RT["RT與target"] --> E["效率E"]
 SD["RT變異"] --> S["穩定S"]
 Completed["completed===false？"] --> C["完成C"]
 E --> W
 S --> W
 C --> W
 W --> Clip["clip0–1；versioned reward"]
```

<a id="c32"></a>
## 32. 冷啟動

無歷史時按候選陣列挑第一個未試任務；預設 catalog 次序為 CBT→PM→SRT→ARI→LB→DCCS，實際可受家長 allowedTasks 順序影響。所有 arm 試過才比較 UCB。若 allowedTasks 刪除任務，只從剩餘候選選；若歷史讀取失敗，不應捏造「已完成六項」歷史。API、RLS 或找不到 participant 時，前端降級與錯誤呈現須與一個合法的無歷史兒童分開。

`simulation` decision 在 persistence 層被拒絕，避免離線模擬冒充觀察紀錄。recommendation outcome 用 `source_result_id` 查回確認；推薦更新失敗由獨立工作重試，不撤銷已驗證的原始行為資料。

<a id="f49"></a>
**F49 冷啟動與資料不足。** 來源：UCBPolicy／allowedActionBoundary／onlineRecommendation；E17、E18。狀態：Implemented／靜態。API失敗不是合法空歷史；不假造已探索次數。

```mermaid
flowchart TD
 Actions["建立合法候選"] --> Any{"候選為空？"}
 Any -->|是| Error["明確錯誤；不越界推薦"]
 Any -->|否| Untried{"有n=0的task？"}
 Untried -->|是| First["依候選順序第一未試"]
 Untried -->|否| Scores["計算UCB並穩定排序"]
 First --> Persist["保存decision"]
 Scores --> Persist
```

<a id="c33"></a>
## 33. 雙層適性訓練架構

| 比較 | 任務內難度 | 跨任務 UCB1 |
|---|---|---|
| 問題 | 同一任務下一次用多難 | 候選任務下次先玩哪一個 |
| 輸入 | 該任務 Trial、錯誤、提示、逾時、RT／變異 | 匿名 participant、既有 outcome reward、allowed actions |
| 方法 | 六套規則式 analyzer | 有界 reward 的平均＋探索項 |
| 輸出 | 下一級及 PM／CBT span、建議 | task＋已受難度邊界限制的 action |
| 時點 | 一場訓練分析後 | 入口推薦與完成後 outcome 更新 |
| 保存 | rawResult／aiAnalysis／child-scoped Stage progress | recommendation_decisions；政策由完成歷史重建 |
| 正式評測 | 不驅動正式規格 | 不選擇正式評測難度或計分 |
| 證據限制 | 門檻未完成心理計量校準 | reward 最大化不等於認知增益 |

<a id="f53"></a>
<a id="f54"></a>
**F53／F54 雙層適性閉環。** 來源：trainingStageProgress／analyzers／onlineRecommendation；E18、E31、E40–E45。狀態：Implemented／靜態。資料回圈只針對訓練，不將正式評測插入UCB更新。

```mermaid
flowchart TD
 History["個人完成訓練歷史"] --> Levels["各task下一級"]
 Levels --> UCB["跨任務UCB候選與選擇"]
 UCB --> Play["使用者選擇並執行"]
 Play --> Trials["Trial／有效性／提示"]
 Trials --> Save["本機完成持久化"]
 Save --> Analyzer["任務analyzer→nextDifficulty"]
 Save --> Reward["匹配decision→reward/outcome"]
 Analyzer --> History
 Reward --> History
```

<a id="c34"></a>
## 34. 完整訓練歷程模擬

本章全部是**合成案例**。本次在記憶體載入 `UCBPolicy`、`calculateReward` 實際模組，未呼叫持久化、API 或正式資料庫。以下固定 RT=900 ms、SD=100 ms、target=1000 ms，初始全 L1；UCB 表故意固定 action 的 difficulty=1，以隔離推薦數學。難度案例另列，不能把這張表當成自動跑過六頁遊戲。

<a id="f43"></a>
<a id="f52"></a>
**F43 合成表現歷程；F52 選擇／歷史更新。** 來源：實際純函式執行；Implemented／數值確認；非訓練成效資料。

| 次數 | 任務 | 正確率 | Reward | 更新後該任務平均 | 下一推薦 | 難度／成就／帽子解讀 |
|---:|---|---:|---:|---:|---|---|
| 1 | CBT | 90% | 0.9100 | 0.9100 | PM | 冷啟動；成就另需有效 assignment |
| 2 | PM | 100% | 0.9850 | 0.9850 | SRT | 同上；跨度不能由 reward 推算 |
| 3 | SRT | 90% | 0.9100 | 0.9100 | ARI | 同上 |
| 4 | ARI | 90% | 0.9100 | 0.9100 | LB | 同上 |
| 5 | LB | 90% | 0.9100 | 0.9100 | DCCS | 帽子排程尚未接入，不自動宣稱收到邀請 |
| 6 | DCCS | 100% | 0.9850 | 0.9850 | PM | 六臂已探索；PM 與 DCCS 平手按目錄順序 |
| 7 | PM | 50% | 0.6100 | 0.7975 | DCCS | 表現下降；成就未達 80% 不計 |
| 8 | DCCS | 90% | 0.9100 | 0.9475 | CBT | 更新後其他一次樣本 arm 探索值較大 |
| 9 | CBT | 90% | 0.9100 | 0.9100 | SRT | 同日同任務不重計成長日 |
| 10 | SRT | 90% | 0.9100 | 0.9100 | ARI | 同上 |
| 11 | ARI | 90% | 0.9100 | 0.9100 | LB | 同上 |
| 12 | LB | 90% | 0.9100 | 0.9100 | DCCS | 新結果可進 UCB，與成就日上限不同 |

六套難度規則的可重算邊界例（條件皆為合成，依第 27／94 章判斷，不宣稱已執行遊戲頁）：

| 任務 | 原級及輸入 | 決策 | 下一次 |
|---|---|---|---|
| SRT | L2、20 Trial/20 RT、正確 90、獨立 90、漏答 5、背景 0、協助 0、足量抑制誤點 0、CV .20、疲勞 low | 全部升級條件成立 | L3 |
| PM | L1、span2 兩題均獨立正確、逾時／協助 0、無停止 | increase | L2、span3 |
| CBT | L3、10 題、score80、accuracy .8、各錯誤率與疲勞落差 0 | 80≥75 | L4 |
| DCCS | L1、足量 6 題、score90、accuracy .9、疲勞 low、穩定80 | 單規則不強求不存在的切換題 | L2 |
| ARI | L3、12 題、AI90、正確90、逾時／同動物／搶答0、穩定80、無前後下降、無 previousAnalysis | increase，stabilizer 不延遲首份資料 | L4 |
| LB | L3、10 步、score90、正確90、切換80、逾時0、提示0、連錯1 | ready 且 score≥82 | L4 |
| CBT | L3、score30，但位置錯誤率 .50 | 前置位置分支先命中，非分數 −2 分支 | L2 |
| 任務邊界 | L5 符合升級／L1 符合降級 | clamp | 分別仍 L5／L1 |

首次使用 A：註冊／登入→選幼兒→正式地圖首項 ARI；正式結果不產生成長日；訓練初始讀自己的歷史，無歷史通常 L1。持續進步 B：完成本機保存→analyzer 下一級→UCB outcome→符合 assignment 時每日一次成長 credit。下降 C：保持或降級而非一律鼓勵升級。重複 D：新 result 可更新 UCB，但同日同任務成長 credit 不再加；相同 result 重送另被去重。斷線 E：本機已持久化仍可完成並排隊；本機成就若寫入成功可顯示，不能宣稱雲端已保存；帽子跨裝置一致性另未完成。

# 第五篇：遊戲化與獎勵

<a id="c35"></a>
## 35. 猜帽子遊戲

`HatStickerGamePage` 是額外視覺追蹤與貼紙收藏活動，路由 `/hat-sticker-game`。未找到把其反應轉成六任務 canonical Trial、正式分數或 UCB reward 的程式。不能把它新增為第七項已驗證認知測驗，也不能把完成它稱為抑制能力提升。[E15](#c90)

| 回合 | 帽子數 | 交換次數 | 每次移動 | 預覽 | 交換後等待 |
|---:|---:|---:|---:|---:|---:|
| 1 | 3 | 2 | 760 ms | 3000 ms | 250 ms |
| 2 | 4 | 3 | 680 ms | 3000 ms | 250 ms |
| 3 | 5 | 4 | 590 ms | 3000 ms | 250 ms |
| 4 | 6 | 5 | 510 ms | 3000 ms | 250 ms |
| 5 | 7 | 6 | 440 ms | 3000 ms | 250 ms |

所有帽子使用同一 cap 素材，數量不代表五種帽子收藏。答案隨機挑某個 hat ID；交換的是位置，答案 ID 跟著帽子，不是在按下時才臨時決定答案。每次交換從當前帽子挑兩個不同位置；選擇期沒有發現倒數或總猜測次數限制。成功可進下一回合，錯誤可重新開始該回合；重開會重新抽答案／貼紙，並非保留原答案的無限重猜。

<a id="f55"></a>
<a id="f57"></a>
<a id="f58"></a>
**F55／F57／F58 帽子答案與回合狀態。** 來源：HatStickerGamePage；E15。狀態：Implemented／靜態＋歷史測試。貼紙均勻抽23種；答案ID跟帽子移動，錯後重試重新抽。

```mermaid
stateDiagram-v2
 [*] --> Ready
 Ready --> Preview: beginRound抽winningHat與sticker
 Preview --> Shuffling: 3000ms後
 Shuffling --> Choose: 交換2–6次後250ms
 Choose --> Success: hatId等於winningHatId
 Choose --> Failure: hatId不同
 Failure --> Preview: 重試本回合重新抽
 Success --> Preview: 未達第5回合則下一回合
 Success --> Finish: 第5回合完成
 Finish --> [*]
```

<a id="c36"></a>
## 36. 猜帽子進入與操作條件

必須區分**頁面已存在**與**完成主遊戲後自動邀請**。`hatRewardScheduler` 包含完成 5–8 次有效訓練 Stage 後邀請、accept/skip/complete/cancel 與防重複計數函式；但全 `src` 引用追蹤未找到正式元件 import 此排程模組。App 路由也沒有由這個模組包住入口。測試選單可直接進入帽子頁，因此「每訓練 5–8 關必定出現」為 Partial，不能當成正式流程。[E01、E15、E16](#c90)

| 項目 | 查核結果 | 狀態 |
|---|---|---|
| 帽子頁與五回合操作 | 已實作、可由測試入口到達 | Implemented／靜態＋歷史測試 |
| 完成 5–8 Stage 的計數排程 | 模組有演算法；間隔均勻抽 5,6,7,8 | Partial／尚未接入正式入口 |
| 以成就解鎖才能入場 | 未找到此限制 | Not Applicable |
| 正式評測中途強制插入帽子 | 無此呼叫證據 | Not Applicable |
| 直接 URL 必須有合法一次性雲端票券 | 無伺服器票券／路由 guard 證據 | Planned |
| 每日入場與獎勵上限 | 未找到統一每日上限 | Not Verified |

<a id="f56"></a>
**F56 帽子入口現況與缺口。** 來源：App route、GameTestingMenu、hatRewardScheduler；E01、E16。狀態：Partial／靜態引用查核。虛線表示模組存在但沒有正式呼叫鏈，不能作已上線資格保證。

```mermaid
flowchart TD
 Testing["測試選單／直接URL"] --> Page["hat-sticker-game頁"]
 Page --> Fallback["有state/session用既有ID；缺時本機新建"]
 Stage["有效訓練Stage"] -. "尚未找到正式import" .-> Scheduler["scheduler：5–8次間隔"]
 Scheduler -. "尚未接入" .-> Invitation["邀請／接受／略過"]
 Invitation -. "尚未接入" .-> Page
```

<a id="c37"></a>
## 37. 帽子及獎勵機制

貼紙候選為 R1–R23，共 **23 種**。`Math.floor(Math.random()*23)` 等機率抽取，理論每種 1/23≈4.35%；沒有稀有度權重、保底、新品優先或避免重複。答案帽子的抽樣與貼紙品項獨立；答對才呼叫 award，抽到重複貼紙時增加 count，不會強制換成未有品項。全部名稱及 key 見[附錄 G](#c96)。

`hatStickerCollection_<childId>` 保存 id/count/firstObtainedAt/lastObtainedAt/source，`hatStickerClaims_<childId>` 保存 `${rewardSessionId}:round-${round}` 已領；`activeHatSession_<childId>` 在 sessionStorage 延續回合領取身分。頁面接受 navigation state 的 rewardSessionId／sessionId，缺時建本機 session，並非雲端安全票券。集合與 claims 為兩次邏輯寫入，不是同一筆跨鍵領獎交易；部分失敗、session 消失／另開與跨裝置皆有一致性風險。[E15](#c90)

主遊戲星星／金幣另由 economyManager 處理：1/2/3 星基礎 10/20/30，難度倍率 easy 1、normal 1.5、hard 2，結果取整。它沒有把金幣送入 UCB reward。avatar/furniture 房間功能旗標 `SHOW_AVATAR_ROOM=false`，有模組不等於目前可見。帽子獎勵不是抽實體物品、也無研究證據支持隨機獎勵會改善認知表現。[E33](#c90)

<a id="f59"></a>
<a id="f60"></a>
**F59／F60 帽子領取與保存順序。** 來源：HatStickerGamePage awardSticker；E15。狀態：Implemented但非原子／靜態。中間失敗可造成collection與claim不一致，未證跨裝置冪等。

```mermaid
sequenceDiagram
 participant G as 帽子頁
 participant C as CollectionStorage
 participant K as ClaimsStorage
 G->>K: 檢查sessionId:round-n
 K-->>G: 未領
 G->>C: 更新sticker count與時間
 C-->>G: 第一個寫入結果
 G->>K: 寫入已領claim
 K-->>G: 第二個寫入結果
 Note over C,K: 兩個邏輯寫入；無雲端唯一授獎交易
```

<a id="c38"></a>
## 38. 成就系統

成就有兩代：新版 `achievementProtocol` 六任務成長徽章，以及 Achievement 頁面 20 種舊成就定義。新版每種五階（銅／銀／金／鑽石／星耀），舊版已得獎快照保留但不再用新訓練自動推進。不能將 26 種定義全算成目前同時開放的新獎項，也不能把 130 個圖示階段當成 130 種獨立條件。[E13、E14](#c90)

新版成長 credit 只給**有效訓練 assignment 下完成且 accuracy≥80%** 的當日一次任務；不是所有遊戲正確一次就給徽章。來源必須為 system_plan／system_recommendation／system_default／clinician，assignment v2 的幼兒／任務／難度匹配，結果完成、題數≥1、時間不早於發派。QA、無幼兒、正式評測、中斷或無效 assignment 都不計。雖接受 clinician 來源，尚不足證明已有完整醫療端處方開立 UI。

<a id="f62"></a>
**F62 新版與舊版成就分類。** 來源：achievementProtocol與Achievement；E13、E14。狀態：Implemented／Deprecated並列。26種定義；不是130個獨立新成就。

```mermaid
flowchart LR
 Achievement["成就與收藏頁"] --> Growth["6種current growth"]
 Growth --> Levels["各5階：有效任務日1/3/6/10/15"]
 Achievement --> Legacy["20種legacy定義"]
 Legacy --> Frozen["保留舊獎快照；不新增進度"]
 Achievement --> Stickers["23貼紙collection；非成長徽章"]
```

<a id="c39"></a>
## 39. 完整成就解鎖條件

<a id="f63"></a>
**F63 完整成就條件總表入口。** 來源：achievementProtocol、Achievement；Implemented／Deprecated 並列。全 **26 種** ID、名稱、metric、五階門檻與狀態逐列放在[附錄 F](#c95)，本節列目前開放的六種。

| ID | 名稱 | 階段門檻（有效任務日） | 額外物品獎勵 |
|---|---|---|---|
| growth_srt | 橡實守護者 | 1／3／6／10／15 | 未發現由此自動派發貼紙／帽子 |
| growth_pm | 圖片記憶家 | 同上 | 同上 |
| growth_cbt | 石頭路記憶家 | 同上 | 同上 |
| growth_ari | 聲音反轉家 | 同上 | 同上 |
| growth_dccs | 規則切換家 | 同上 | 同上 |
| growth_lb | 門牌導航員 | 同上 | 同上 |

80% 用未四捨五入的有效正確率；79.99% 不算。一天以 Asia/Taipei 決定；同日同任務不因多次或提高難度而加兩次。沒有要求連續 15 天，也沒有登入日自動計分。不是改難度就解鎖；降級後符合已發派難度仍可取得當日 credit。徽章升階不回收既有階，無手動領取金幣流程。舊紀錄不符合新版 assignment 時不強制回溯補算，保留 legacy snapshot。

<a id="f64"></a>
<a id="f65"></a>
<a id="f66"></a>
**F64／F65／F66 成就資格、去重與升階。** 來源：recordAchievementResult；E13。狀態：Implemented／靜態＋歷史單元。未達條件不增加credit；已得階不回收。

```mermaid
flowchart TD
 R["完成result"] --> Mode{"training／真實child／非QA？"}
 Mode -->|否| No["不計成長credit"]
 Mode -->|是| Assign{"v2 assignment來源與child/task/difficulty相符？"}
 Assign -->|否| No
 Assign -->|是| Qual{"completed=true／題數≥1／時間有效／accuracy≥80？"}
 Qual -->|否| No
 Qual -->|是| Seen{"resultId或台北日task已計？"}
 Seen -->|是| Keep["保持既有進度"]
 Seen -->|否| Credit["增加有效任務日"]
 Credit --> Tier["達1/3/6/10/15則升階並保存"]
```

<a id="c40"></a>
## 40. 成就進度與保存

`useTrainingAchievementAssignment` 在開始時捕捉 assignment；`saveUnifiedResult` 在保存流程呼叫 `recordAchievementResult`。資料鍵為 `achievementProgress_v2_<childId>`，舊獎鍵為 `achievementLegacyAwards_v1_<childId>`；依 resultId 防重送、依 task/day 防同日重計。新 credit 清單不以 500 筆截斷；金幣舊本機 receipt 上限與成就規則不同。[E10、E13](#c90)

| 情境 | 成就結果 | 保存／限制 |
|---|---|---|
| 首次有效訓練，合格且 ≥80% | 該任務 1 credit，銅階 | 本機保存後投影 |
| 第一次正式評測完成 | 不加新版成長 credit | 正式結果另保存 |
| 同日同任務新 result | 不再加 credit | 不阻止結果保存或 UCB outcome |
| 另一日再次合格 | +1，達 3／6／10／15 升階 | 非連續天數要求 |
| 指定難度完成／升降級 | 檢查 assignment 匹配，沒有獨立新版「升級獎」 | 難度與成就分離 |
| 猜帽子成功 | 貼紙 count；不自動加成長 credit | 帽子 collection 獨立 |
| 中斷、未完成、QA | 不計 | 有效 Trial 仍可存 interrupted 紀錄 |
| 離線合格完成 | 本機成就可更新，雲端結果排隊 | 本機失敗不能假成功 |
| 同 result 重新提交 | resultId 去重 | 本機防護非跨裝置交易 |
| 兩裝置各自同日達標 | 各自有 task/day 防護 | 未有雲端成就合併／唯一 credit 證據，跨裝置一致性 Partial |

<a id="f67"></a>
**F67 訓練進度與成就不同步驟。** 來源：saveUnifiedResult與trainingStageProgress；E10、E13、E31。狀態：Implemented／靜態。Stage完成、成長credit與雲端ACK不能互相推定。

```mermaid
flowchart LR
 Save["合法訓練完成結果"] --> Stage["Stage completion投影"]
 Save --> Qualification["assignment＋80%＋同日去重"]
 Qualification --> Badge["growth credit／徽章階"]
 Save --> Outbox["雲端結果完整驗證"]
 Badge --> Display["本機成就頁"]
 Outbox --> Synced["同步狀態"]
```

<a id="c41"></a>
## 41. 遊戲化獎勵循環

實際整合必須保留邊界：關卡解鎖決定入口；熊掌投影進度；analyzer 決定下一級；UCB1 建議下一任務；成就依 assignment／日資格累積；帽子頁自己發貼紙；RAG 回答專業問題。帽子邀請與完整跨裝置收藏雲端同步仍是缺口，不能把概念循環的每條箭頭都畫成實線。

| 機制 | 輸入→輸出 | 適性演算法 | 正式評測影響 |
|---|---|---|---|
| 解鎖／熊掌 | 已存結果／Stage→可進入與顏色 | 否 | 入口順序，非分數效度 |
| 任務內難度 | 訓練行為→下級／span | 是，規則式 | 不覆寫正式參數 |
| UCB1 | 合法完成 outcome→下個任務 | 是，跨任務 | 不調整正式題目 |
| 成就 | 發派且達標訓練→有效任務日／徽章 | 否 | 正式不累積新版 credit |
| 帽子 | 視覺追蹤答對→貼紙 | 否 | 無正式 trial／分數連線 |
| RAG | 問題／個案摘要／文獻→有來源回答 | 否 | 不重算正式成績 |

<a id="f68"></a>
<a id="f69"></a>
<a id="f70"></a>
<a id="f90"></a>
**F68／F69／F70／F90 遊戲化與適性資料邊界。** 來源：遊戲、progress、achievement、hat與recommendation；E10、E13–E19。狀態：Implemented／Partial並列。實線是現有資料依賴；帽子邀請缺口為虛線。

```mermaid
flowchart TD
 Game["認知任務完成"] --> Raw["Trial／結果"]
 Raw --> Difficulty["analyzer下一級"]
 Raw --> UCB["UCB outcome reward"]
 Raw --> Progress["Stage／熊掌"]
 Raw --> Badge["合格assignment→growth credit"]
 Progress -. "排程尚未接入" .-> Hat["帽子活動"]
 Hat --> Sticker["23種貼紙collection"]
 Badge --> Page["Achievement頁展示"]
 Sticker --> Page
 Difficulty --> Next["下次訓練"]
 UCB --> Next
```

<a id="c42"></a>
## 42. 遊戲化設計的研究依據

故事、動物與熟悉森林情境可作為操作支架；熊掌與徽章顯示進度，可能提供勝任感；可選任務與忽略推薦保留自主性；親子共玩可能支持關係感。但自我決定理論中的三種需求不是「有星星就必然滿足」。[R07–R09、R13](#c87)

<a id="f107"></a>
**F107 遊戲化設計與文獻關係。** 概念分析；非本系統介入試驗。隨機貼紙機率只是工程規則，未有實測證明好奇心、動機或留存提升。

| 設計 | 理論連結 | 可研究的假設 | 尚無法主張 |
|---|---|---|---|
| 動物故事、前導動畫 | 遊戲式學習情境、理解支架 | 規則理解錯誤、練習通過率 | 自動提升 EF |
| 熊掌、完成卡、徽章 | 進度回饋與勝任感 | 再訪率、兒童／家長可用性 | 受試者更有內在動機 |
| 可選任務與推薦 | 自主支持、適性挑戰 | 推薦接受率及選擇偏差 | 所有幼兒偏好推薦 |
| 帽子與貼紙 | 外在獎勵、好奇與收藏 | 自願回訪、對獎勵依賴、退出反應 | 隨機獎勵對 2 歲適齡／有效 |
| 降級與提示 | 避免挫折、支架 | 放棄率與協助需求 | 門檻已心理計量校準 |

外在獎勵效果取決於期待性、控制感與回饋方式，不能由 Deci 等人的統合分析推出所有獎勵一定有害，也不能反過來稱本系統無風險。正式評測需控制故事、提示、獎勵與音訊版本；訓練後成績進步亦可能是熟悉題目／觸控練習，不必然是廣泛遷移。[R09、R14、R15](#c87)

# 第六篇：RAG 與智慧資訊輔助

<a id="c43"></a>
## 43. RAG 理論

RAG 將檢索與生成串接：先將問題轉成向量，從知識庫取得相關段落，再交給語言模型回答。Embedding 是保留語意關係的數值表示，不是把論文的品質、真實性或因果證據壓成分數。Vector database 儲存向量與來源，Top-K 只表示這次取前 K 個候選；context grounding 要求回答依據提供內容，仍可能出現斷章取義或來源不支持的主張。[R18、R20、R21](#c87)

Lewis 等人 2020 年的 RAG 架構結合參數式模型與非參數式檢索。此專題是工程上的 retrieval→prompt→generation 管線，不是重新訓練該論文的 RAG 模型，也沒有證據顯示重現其 benchmark。RAG 可降低某些無來源回答風險，不保證醫療判斷正確。

<a id="f71"></a>
**F71 RAG整體管線。** 來源：clinical-assistant、importer、RAG SQL；E20–E22。狀態：Implemented／靜態；corpus唯讀確認。檢索與生成分離；人工審核尚未完成。

```mermaid
flowchart LR
 PDF["PDF corpus"] --> Import["擷取／切段"]
 Import --> Vec["passage embedding384"]
 Vec --> DB["pgvector documents/chunks"]
 Q["授權使用者問題"] --> Query["query embedding384"]
 Query --> Search["cosine RPC／metadata filter"]
 DB --> Search
 Search --> Context["最多6段／引用metadata"]
 Context --> Model["LLM或retrieval-only"]
 Model --> Answer["answer＋sources＋ragUsed"]
```

<a id="c44"></a>
## 44. RAG 知識庫

本次以**限 GET／HEAD 的程式守衛**讀取知識庫 metadata 與 document_id/chunk_index 計數，未讀取個案、作答、Token、向量內容，未執行 RPC、生成、匯入或任何正式寫入。可確認：**239 份 documents、11,194 個 chunks，239 份均有段落，11,194 筆 embedding 非 NULL**。非 NULL 不等於已逐向量重新計算或檢索品質通過；維度依 Schema 為 384。[E21、E22](#c90)

本機設定檔白名單讀值為Ollama context16384、timeout180000ms、retrievalFallback=true；未探查執行中服務的process.env或生成。PDF目錄有257份PDF；此數字與雲端 239 不同，可能涉及重複雜湊、匯入上限或尚未匯入，不可逕稱 18 份失敗。雲端 **239/239 的 authors、publication_year、journal、source_url 皆未填；requires_review=true、evidence_level=unknown**。標題多由檔名產生，不能當成完成 APA 書目查核。全文語言比例未逐篇核對，不能用英文檔名推導 100% 英文內容。

<a id="f84"></a>
**F84 知識庫分類。** 來源：本次唯讀雲端 metadata；Implemented／正式知識庫讀取確認。分類是匯入目錄分類，非經專家評定的證據分級。

| 分類 | 文件數 | 主要對應 |
|---|---:|---|
| 00 共同理論／執行功能與兒童發展 | 16 | 共同背景 |
| 01 SRT／反應時間與處理速度 | 11 | SRT |
| 02 PM／視覺工作記憶 | 29 | PM |
| 03 CBT／序列與空間工作記憶 | 28 | CBT |
| 04 ARI／選擇性注意與反應抑制 | 51 | ARI |
| 05 DCCS／認知彈性與規則切換 | 29 | DCCS |
| 06 LB／規則序列與規劃 | 11 | LB |
| 07 信效度／練習效應與測驗限制 | 32 | 測量限制 |
| 08 特殊族群與介入研究 | 24 | 人群／介入背景 |
| 09 神經機制與其他延伸 | 8 | 延伸背景 |
| 合計 | **239** | **11,194 chunks** |

全 239 份逐筆 ID、來源標題、任務、段落數與驗證狀態見[第 89 章](#c89)。白皮書外查文獻、雲端已收錄文件、本機未必匯入的 PDF 為三個集合，不能互相替代。

<a id="c45"></a>
## 45. 文獻匯入

`scripts/import-knowledge-base.mjs` 讀 `.env.rag`（密鑰僅伺服器使用）、掃描 PDF、以 SHA-256 file_hash 去重、`pdf-parse` 擷取文字、清理與切段、建立 passage embedding，寫入 document 與 chunks。預設 `IMPORT_MODE=all`、`IMPORT_LIMIT=239` 是程式預設，不是每次一定成功 239 份的保證。embedding concurrency 預設 4、寫入 batch 16；每份文件建立失敗時有對應 document 的 rollback，非一次全 corpus 的單一 transaction。[E21](#c90)

更新／刪除涉及 service role 與 document FK cascade，這些工具存在但**本次未執行**。file_hash 相同不重複匯入；同篇不同版本 PDF 可能不同 hash，需書目層去重，程式雜湊不能辨認同一研究的 accepted manuscript 與出版社版。

<a id="f72"></a>
**F72 知識庫建置與失敗回滾。** 來源：import-knowledge-base；E21。狀態：Implemented／靜態。本次未執行匯入；每文件rollback不等於整批交易。

```mermaid
flowchart TD
 Scan["掃描PDF"] --> Hash["file_hash查重"]
 Hash --> Extract["PDFParse擷取與清理"]
 Extract --> Chunk["1800字元／overlap250／min200"]
 Chunk --> Embed["passage embedding；concurrency4"]
 Embed --> Doc["建立document UUID"]
 Doc --> Batch["chunks batch16"]
 Batch --> OK["文件完成"]
 Batch -->|失敗| Roll["刪除此document及其chunks，回報失敗"]
```

<a id="c46"></a>
## 46. Chunking

本專題 `chunkSize=1800`、`overlap=250`、最短 200，單位為**字元**，不是 token。段落優先拼接；過長段落再依約 `1800−250=1550` 步長切開。token_count 是另外的 metadata，不應將 1800 characters 宣稱為精準 1800 tokens。重疊減少邊界切斷，但也會使相近段落重複命中，影響 context 的資訊多樣性。

1800 字元在多語 tokenizer 下可能超過 encoder 有效長度，實際 truncation／長段落語意損失需另評估；目前未逐段做 token coverage 稽核。PDF 排版、雙欄、表格、掃描頁與頁碼對齊亦可能失真，不能只由 PDFParse 沒丟錯誤就判定內容正確。

<a id="f73"></a>
**F73 字元切段與重疊。** 來源：importer chunkText；E21。狀態：Implemented／靜態。示意位置非真實論文內容；不是token數。

```mermaid
flowchart LR
 Text["清理後段落"] --> A["chunk1：最長1800字元"]
 A --> Overlap["尾端250字元重疊"]
 Overlap --> B["chunk2：約1550字元步長"]
 B --> Tail["短尾段依min200規則處理"]
```

<a id="c47"></a>
## 47. Embedding

設定與程式預設一致為 `Xenova/multilingual-e5-small`，384 維；Transformers.js feature-extraction，mean pooling、normalize。文件加 `passage:`，問題加 `query:`；兩者用途不同，不應把中文 ability 顯示文字直接送作 exact metadata filter。模型初始化 Promise 單例快取，第一次失敗清除 Promise 可重試，檔案快取預設 `.cache/huggingface`。[E20、E21](#c90)

E5 的多語訓練支持多語檢索用途，但不代表臺灣幼兒臨床中文問題已得到相同檢索效度。更換模型、維度、pooling 或 prefix 需要重建／版本區隔向量，不能混用舊向量而只改 query 模型。[R20](#r20)

<a id="f74"></a>
**F74 向量產生與模型快取。** 來源：importer／clinical-assistant embedding；E20、E21。狀態：Implemented／靜態。同模型同維度的query/passage，非直接把整PDF當一向量。

```mermaid
flowchart TD
 Model["單例Transformers.js multilingual-e5-small"] --> Pass["passage:段落"]
 Model --> Query["query:問題"]
 Pass --> Pool["mean pooling＋normalize"]
 Query --> Pool
 Pool --> Vec["384維向量"]
 Failure["首次初始化失敗"] --> Reset["清Promise供下次重試"]
```

<a id="c48"></a>
## 48. pgvector

文件表 `clinical_knowledge_documents` 與段落表 `clinical_knowledge_chunks` 由 document UUID 關聯；chunk 唯一鍵 `(document_id,chunk_index)`，embedding `extensions.vector(384) NOT NULL`，索引為 **HNSW/vector_cosine_ops**，不是本報告任意選擇 IVFFlat。SQL 使用 `<=>` cosine distance，回傳 `similarity=1−distance`。[E22](#c90)

$$
\operatorname{cos}(q,d)=\frac{q^\top d}{\|q\|_2\|d\|_2},\qquad d_{cos}=1-\operatorname{cos}(q,d).
$$

normalize 後內積與 cosine 有關，但本系統查詢算子仍以 SQL `<=>` 為準。相似度 0.45 是檢索閾值，不是文獻有 45% 正確，也不是臨床風險機率。

<a id="f75"></a>
<a id="f76"></a>
**F75／F76 向量資料庫與cosine。** 來源：RAG SQL；E22。狀態：Implemented／靜態與非空計數。HNSW近鄰候選與相似度不是文獻證據等級。

```mermaid
erDiagram
 CLINICAL_KNOWLEDGE_DOCUMENTS ||--o{ CLINICAL_KNOWLEDGE_CHUNKS : contains
 CLINICAL_KNOWLEDGE_DOCUMENTS {
  uuid id PK
  text title
  text file_hash UK
  boolean requires_review
 }
 CLINICAL_KNOWLEDGE_CHUNKS {
  uuid id PK
  uuid document_id FK
  int chunk_index
  text content
  vector embedding384
 }
```

<a id="c49"></a>
## 49. 檢索機制

clinical-assistant 接受問題、近期最多 30 紀錄、最多 10 則 history；先驗證／正規化，再 query embedding，以 RPC `match_clinical_knowledge` 要求 **12 候選（6×2）**、最低相似度 **0.45**，依 game_key、ability 做 metadata filter，整理去重後最多 **6 段來源**。每段最多 **4000 字元**、總 context **18000 字元**。段落數不等於六篇不同論文；是否跨文件去重依實際 key，不能預設一定六篇。[E20](#c90)

SQL function 的預設 match_count=8、上限 20，與 handler 實際傳 12 必須區分；migration 中相容 overload 也不能當成兩套同時被呼叫。檢索 catch 可讓文獻缺失而回答限定的個案資料，回傳 ragUsed=false；不能把這種回答標成有文獻佐證。

**關鍵缺口：** prompt 使用「人工審核知識庫」措辭，但目前 metadata 全部 requires_review=true，且 SQL/handler 未把 requires_review=false 作為必要 filter。故「已入庫／可檢索」與「人工已審核」不一致，本次只記錄，未改動程式或資料。

<a id="f77"></a>
<a id="f78"></a>
**F77／F78 Top-K與context組裝。** 來源：clinical-assistant retrieval；E20。狀態：Implemented／靜態。12候選→去重最多6來源；不保證6篇不同研究。

```mermaid
flowchart LR
 Q["問題／game／ability"] --> E["query embedding"]
 E --> SQL["cosine RPC：count12／threshold0.45"]
 SQL --> Filter["排序／去重／正規化metadata"]
 Filter --> K["最多6段"]
 K --> Size["各≤4000字元；合計≤18000"]
 Size --> Context["帶局部來源編號的context"]
```

<a id="c50"></a>
## 50. LLM Generation

| 設定 | 程式／目前本機設定 | 驗證界線 |
|---|---|---|
| provider | 程式預設 openai；本機白名單讀值 **ollama** | 不代表正式 API 正在使用同一 provider |
| 本機模型 | qwen3:4b-instruct-2507-q4_K_M | 設定存在；本次未生成／查模型載入 |
| OpenAI 預設 | gpt-5-mini | 選項存在；本次未驗證額度或模型存取 |
| 本機 context | 16384 tokens；輸入＋輸出＋512 預留超限拒絕 | 不靜默裁切個案資料 |
| 輸出 | handler 最多 1800 tokens | 字元限制與 token 限制不同 |
| temperature | Ollama 0.2；OpenAI 呼叫未見同值明設 | 不將 0.2 套用全部 provider |
| timeout | 本機預設 180000 ms，可由 env 調整 | OpenAI 此封裝未明設；不可套用本機 timeout |
| retry | 模型／embedding 失敗可於下次初始化重試 | 無證據支持每次固定三次模型重試 |
| cache | embedding／tokenizer Promise＋磁碟模型快取；Ollama keep_alive=5m | 未發現全體答案永久共用快取 |
| fallback | `AI_RETRIEVAL_FALLBACK === "true"` 或 retrieval 模式；本機env檔已設true | 不可推定正式程序同值；缺sources仍不能造成功 |

`model-provider` 限 Ollama URL 為 loopback，OpenAI Responses `store:false`；前者限制的是 API 主機到本機模型，不是允許任意外部模型網址。輸出空白、未 done 或 length 截斷會判失敗，不能把半句臨床解釋當成功。[E48](#c90)

Prompt 將 system rules、有限 history、目前 question、去識別化 context、程式 verifiedCalculations 與 professionalKnowledge 分區；指示不診斷、不編造引用、不重新杜撰數值。這些是防護指令，不等於模型一定遵守。原始自由文字可能包含使用者自行貼入的個資，欄位 allowlist 並不等於全文匿名化。

<a id="f79"></a>
**F79 Prompt分區。** 來源：SYSTEM_INSTRUCTIONS／buildInputMessages；E20。狀態：Implemented／靜態。prompt稱已審核與實際metadata待審的不一致另列為風險。

```mermaid
flowchart TD
 System["system：限行為解釋／不診斷／不編引用"] --> Input["模型請求"]
 History["最多10則history"] --> Input
 Question["目前問題"] --> Input
 Patient["最小個案context"] --> Input
 Calc["verifiedCalculations"] --> Input
 Know["professionalKnowledge與source編號"] --> Input
 Input --> Answer["生成或明示受限回答"]
```

<a id="c51"></a>
## 51. 文獻引用

`buildResponseSources` 回傳 citationNumber、document id、title、author、year、page、url、sourceType、evidenceLevel、gameKey、ability、similarity；前端可對照 [1] 等來源。當 authors/year/url 原本缺失時，不能由模型補成看似完整 APA。來源被檢索到不代表生成的每個句子都受其支持，仍需逐主張核對。[E20](#c90)

報告中 Rxx 是外部核對文獻；KBxxx 是實際雲端 metadata 快照索引；AI 回答的 [1] 是該次 context 的局部編號，三者不可共用同一「文獻數」統計。不可把 Lewis/E5/RAGAs 等技術文獻自動列為已向量化知識庫資料。

<a id="f81"></a>
**F81 檢索來源與引用追蹤。** 來源：buildResponseSources；E20。狀態：Implemented／靜態。來源metadata缺值必須保留未知，不能由模型補APA。

```mermaid
flowchart LR
 Chunk["命中chunk"] --> Doc["document id／title／author／year／url／page"]
 Doc --> Number["本次citationNumber"]
 Number --> Prompt["context的來源標籤"]
 Prompt --> Generated["回答中的引用"]
 Number --> Sources["sources陣列供人工核對"]
 Generated --> Check["主張是否真受來源支持：仍需審核"]
```

<a id="c52"></a>
## 52. RAG 應用案例

以下為**依程式契約設計的情境**，本次未呼叫正式生成，沒有虛構模型輸出、引用或成功率。

| 問題示例 | 可提供的 context／計算 | 合法回答範圍 | 不應輸出 |
|---|---|---|---|
| 「最近 SRT 變慢代表什麼？」 | 同 protocol/version 的 RT、accuracy、缺漏、session time | 描述速度／正確權衡、疲勞或裝置因素為可能性；文獻來源另列 | 診斷 ADHD、將版本差異當退步 |
| 「PM 錯選與漏選有何差別？」 | final selection、omitted targets、confusion 分類 | 解釋系統標記及限制 | 認定每次取消都是衝動 |
| 「ARI 這次少兩題是能力差？」 | technical interrupt、audio diag、有效 Trial 數 | 先說技術不完整，不能作完整正式比較 | 把未播放題目算幼兒錯誤 |
| 「比較不同日期成績」 | 日期、difficulty、form/version、有效性 | 只比條件相容的資料；揭露練習效應 | 混合 SRT 2.2.0 與 3.0.0-pilot.1 宣稱療效 |
| 「知識庫沒有相關資料」 | sources=[]、ragUsed=false | 限制個案描述或拒答，標示未檢索支持 | 虛構 DOI 或假裝有文獻 |

<a id="f80"></a>
**F80 RAG API時序。** 來源：server、api-security、clinical-assistant、model-provider；E20、E23、E47、E48。狀態：Implemented／靜態。本次未觸發生成、付費或email。

```mermaid
sequenceDiagram
 participant U as 專業前端
 participant A as Express
 participant S as Supabase
 participant E as Embedding
 participant L as ModelProvider
 U->>A: Bearer＋問題＋最小context
 A->>S: getUser與profile角色
 S-->>A: 授權結果
 A->>A: CORS／限流／payload檢查
 A->>E: query embedding
 A->>S: match_clinical_knowledge
 S-->>A: 候選段落／metadata
 A->>L: prompt＋verified calculations
 L-->>A: answer或明確錯誤
 A-->>U: answer／sources／ragUsed／fallback
```

<a id="c53"></a>
## 53. RAG 額度及錯誤處理

LLM 401 表示服務授權錯誤，429 可能是 rate limit 或 `insufficient_quota/credit_balance_exhausted`，不是幼兒作答保存失敗。前端登入 401、角色 403、API payload 413、服務 503、空生成 502 等也需區分。Express 預設 256kb body 會先於 handler 的 500000 字元檢查；這是不同層的限制，不是等價兩次檢查。[E20、E23、E47](#c90)

API 以已驗證 userId 限流，預設 60 秒 20 次；email 60 秒 10 次，回 Retry-After。這是單程序記憶體 limiter，多個 API instance 沒有共享計數器，不能視為全域配額控管。OpenAI 額度不足時不影響無關的六任務本機計分／結果 outbox；但若伺服器與資料庫同時故障，仍需各自診斷，不能從文字訊息推論共同原因。

retrieval-only 與允許的 fallback 會明示限制；無可用 sources 不能回一份假文獻摘要。本次未檢查付費帳戶剩餘額度、未觸發費用、未寄送 email。

<a id="f82"></a>
**F82 AI錯誤與降級。** 來源：clinical-assistant與model-provider；E20、E48。狀態：Implemented／靜態。錯誤不可轉為幼兒儲存失敗，也不保證所有情況可fallback。

```mermaid
flowchart TD
 Req["AI請求"] --> Auth{"token／角色／限流／大小"}
 Auth -->|不通過| Reject["401／403／429／413"]
 Auth -->|通過| Retrieve["文獻檢索"]
 Retrieve --> Gen["模型生成或retrieval模式"]
 Gen -->|成功| Answer["來源與回答"]
 Gen -->|額度／服務失敗| Allowed{"允許retrieval fallback且有sources？"}
 Allowed -->|是| Limited["明示受限檢索回答"]
 Allowed -->|否| Err["明確錯誤／sources狀態，不造成功"]
```

<a id="c54"></a>
## 54. RAG 評估

既有 `scripts/rag` 有 50 個離線情境與 79 項相關測試；其中需生成與應拒答情境由 scenarios 定義。離線 fixture 的 PASS 驗證 prompt／契約／安全分支，不是現行 239 文件檢索 recall 或正式模型臨床正確率。需要另建專家標註問題、gold passages、拒答／數值／版本／隱私案例，再測 recall@K、MRR、context relevance、faithfulness、answer relevance、citation precision 與 coverage。[E20、E39](#c90)

RAGAs 提供評估拆解方法，但以模型作裁判仍有偏差，不能取代專家複核。[R21](#r21) 本專題未找到足以公開宣稱臨床回答正確率或與醫師一致性的實驗。全文 239 筆 metadata 的缺漏亦使 citation 評估受限。

<a id="c55"></a>
## 55. RAG、UCB1 與整體遊戲系統關係

RAG 是專業／家長資訊輔助；UCB1 是用完成的訓練 outcome 選 task；task analyzers 是規則式下一級分析；研究 ML 是另一路模型實驗。它們不可全部叫「AI 自動診斷」。RAG 沒有出現在 UCB score、reward、正式判分呼叫鏈。AI 產生的文字建議不會自動取代固定 protocol 或 RLS。

<a id="f83"></a>
**F83 RAG、UCB與任務規則邊界。** 來源：實際跨模組引用；E18–E23。狀態：Implemented／靜態。沒有RAG→正式計分或RAG→UCB reward的箭頭。

```mermaid
flowchart LR
 Trials["原始行為結果"] --> Metrics["程式指標"]
 Metrics --> Analyzer["任務下一級規則"]
 Metrics --> UCB["UCB reward／推薦"]
 Metrics --> Context["授權個案摘要"]
 KB["文獻知識庫"] --> RAG["RAG資訊輔助"]
 Context --> RAG
 RAG --> Human["家長／專業人員理解與審核"]
```

# 第七篇：資料與使用者端

<a id="c56"></a>
## 56. Trial 行為資料

原始遊戲 rawResult 保留任務細節；canonical behavioral hierarchy 將它們對應到 participant→Session→task_session→Trial，衍生資料另存而不覆寫 raw。不是所有「click」都產生一個新 Trial；例如 LB 每個目標步驟、PM 最後提交與 clickLogs、SRT 背景事件分別有不同語意。[E10、E24、E25](#c90)

| 共通類 | 內容與用途 | 品質界線 |
|---|---|---|
| 身分／關聯 | owner、child／participant、resultId、sessionId、task_session_id、trial_index／stable trial id | 不用名字作鍵；owner 在 attempt 開始捕捉 |
| 條件 | mode、task code、difficulty、protocol、form/stimulusSet、開始／完成時間 | 不同條件不可直接混分 |
| 刺激與反應 | stimulus id/type、response、correct／timeout、RT、提示／重播 | technical invalid 不當認知錯誤 |
| 完整性 | completed／interrupted、trialValidity、planned/actual count、cloud ack | UI 完成≠雲端完整驗證 |
| provenance | source result、adapter/version、derivation algorithm | 原始與衍生資料分開 |

| 任務 | 特有 Trial 欄位族（實際欄位依 mapper 相容） |
|---|---|
| SRT | normal/rotten/golden、hit/miss/false alarm、onset/offset、response window、background taps、validity |
| PM | memoryCount、target/option/selected ids、omissions、wrong objects、deselect/clickLogs、prompt、span summaries |
| CBT | sequence、userInput、span、firstErrorPosition、order/location/timeout、tap timestamps、cleanCorrect、hint/replay |
| DCCS | rule/stage、card dimensions、expected/selected side、previous-rule side、switch／perseveration、practice separated |
| ARI | sound stimulus、opposite target、selected animal、same-animal／anticipatory／timeout、audio start／technical status |
| LB | expected/selected number/color、step、switch/backward、wrong-order／rule error、RT、timeout／prompt |

SRT 新欄位使用現有 JSON／Trial 擴充結構，不宣稱正式資料庫新增七個獨立 columns。舊資料缺 validity／protocol 不能默默填成新版本。原始作答是研究資料，不應為了圖表漂亮刪除極端值。

<a id="f87"></a>
**F87 Trial資料生命週期。** 來源：useTestAttempt／behavioralSync／features；E10、E24、E25。狀態：Implemented／靜態。raw保存與分析可用性分離；中斷資料不刪但不當完整正式分析。

```mermaid
flowchart LR
 Stim["刺激＋stimulusId"] --> Response["原作答事件捕捉RT"]
 Response --> Raw["原始Trial／技術有效性"]
 Raw --> IDB["checkpoint持久化"]
 IDB --> Cloud["穩定ID冪等同步"]
 Cloud --> Derive["版本式derivation"]
 Derive --> Features["有效性閘門後features"]
 Features --> Report["研究／醫療／家長視圖"]
```

<a id="c57"></a>
## 57. 研究指標及公式

Accuracy 的分母必須是有可判定正確性的有效 Trial；`correct=null`、technical invalid 或不適用欄位不能自動當錯。Go/No-Go 的命中率分母為 target trials，false-alarm rate 分母為 non-target trials，與跨任務一般 accuracy 分母不同。RT 應限有效反應，漏答不填成 0 ms。[E25、E26](#c90)

$$
Accuracy=\frac{N_{correct}}{N_{correct}+N_{incorrect}},\quad
HitRate=\frac{Hit}{Hit+Miss},\quad FAR=\frac{FA}{FA+CR}.
$$

$$
\overline{RT}=\frac1n\sum_{j=1}^nRT_j,\qquad
s_{RT}=\sqrt{\frac{\sum_j(RT_j-\overline{RT})^2}{n-1}},\qquad CV=\frac{s_{RT}}{\overline{RT}}.
$$

通用 features 的 SD 與統計描述採樣本分母 n−1；不同任務 analyzer 可能另有 normalization 或母體式分母，不可把同名 variability 當同一值。SRT scoring 排除 <150 ms RT，而通用 trial validation 有 80 ms 品質下限；兩層並存，做研究需指定使用哪個資料集與排除原因。單一值 SD 回 0 是工程處理，不代表已估得穩定性。

常用衍生量：PM/CBT span 是成功記憶長度，不是答題數；DCCS switch cost 應在可比的 switch/repeat 題計算；ARI 同動物錯誤與搶答不能和 audio 技術中斷混合；LB 路徑完成、規則切換與純數字能力非同一構念。前後段差可能反映疲勞、熟悉或條件改變，不能直接作因果標籤。

統計模組支援描述、分布、相關、配對／群組差異與 BH-FDR。相關 auto：成對 N≥10、兩變項 |skew|<1、Tukey outlier rate≤5% 才採 Pearson，否則 Spearman。群組至少各 5 筆、參數檢定須明設近似常態；對應 Welch／Mann–Whitney、paired t／Wilcoxon、ANOVA／Kruskal–Wallis。bootstrap CI 有 seed；極小樣本與 tied ranks 近似需專家覆核。跨任務相關要求同匿名 participant **且同 shared Session**，目前多數頁面建立單任務 Session，可能沒有足量配對。[E26](#c90)

$$
p_{(k)}\le \frac{k}{m}\alpha\quad\text{（Benjamini–Hochberg 門檻）},\qquad
\Delta x=x_{latest}-x_{baseline}.
$$

縱向 slope 至少 3 次；rolling 預設 3 個完整觀測。mixed-effects readiness 需至少 20 位各 3 次可比重複觀測，但 `model_fitted=false`，屬 Planned，不能報告不存在的係數／p 值。資料不相容時再多樣本也不能直接合併。[E28](#c90)

<a id="c58"></a>
## 58. Session 與 Game Result

本系統有 UI 的 training session/stage、outbox Attempt/resultId、研究 behavioral_sessions／behavioral_task_sessions、資料表 game_results 等層次。必須清楚指出某個 session_id 是哪一層，不能因命名相似自行合併。[E10–E12、E24](#c90)

行為同步先確認 participant／Session 父層，再 task_session、Trial 批次冪等 upsert，最後查回 counts／內容／所有權。前端顯示「測驗紀錄已暫存」表示本機保存與待同步，不等於伺服器一定未收到：也可能伺服器提交但回應遺失。只有 readback 完整驗證後才 cloudVerified/SYNCED；推薦 outcome ACK 另外追蹤。

正式完整評測需 completed、有效 Trial 完整與 technical 狀態符合規則。ARI 規定 20 題可直接核 expected count；SRT 是時間式且受 SOA／末題規則影響，不能強制每人同一個 Trial 數。PM/CBT 合法提早停止也不能用「小於 12」就一律判資料遺失。

<a id="f86"></a>
<a id="f88"></a>
<a id="f89"></a>
**F86／F88／F89 兩模式的保存與父子關係。** 來源：behavioral hierarchy／resultSync；E10–E12、E24。狀態：Implemented／靜態＋歷史整合。兩模式共用可靠保存；訓練才有推薦job與成長資格。

```mermaid
flowchart TD
 Mode["assessment／training"] --> Local["owner＋child＋attempt result本機commit"]
 Local --> Participant["確認research participant"]
 Participant --> Session["behavioral_session"]
 Session --> Task["behavioral_task_session"]
 Task --> Trials["behavioral_trials batch200"]
 Trials --> Derived["derivation版本／查回完整性"]
 Derived --> Ack["game_result verified ACK"]
 Ack --> RawDone["原始資料已同步"]
 Mode -->|只限匹配完成training| Rec["獨立recommendation job"]
```

<a id="c59"></a>
## 59. 家長端

家長負責登入、選幼兒、查看評測／訓練歷史與結果、安排可用任務及每日訓練時間、在非作答區查看待同步與重試。ResultSyncStatus 區分本機持久化、同步中、待同步、登入失效、永久／暫時失敗；待同步數來自**此帳號／此瀏覽器**佇列，不代表所有裝置總數。[E12、E35](#c90)

每日分鐘數是訓練規劃依據，不是全六任務共同的硬停止計時器。完成 Stage 及 honey day progress 是不同投影；目前有效日採 ≥3 Stage 或 ≥6 stars 的條件，不是只登入就完成一天。家長 AI handler 與專業 RAG 角色驗證分離，不應讓家長任意傳別人的 patient id 取資料。

<a id="f91"></a>
**F91 家長資料流。** 來源：ParentResults、Settings、ResultSyncStatus；E35。狀態：Implemented／靜態。pending只反映目前裝置owner佇列，非全裝置總量。

```mermaid
flowchart LR
 Parent["家長登入"] --> Child["自己的幼兒"]
 Child --> Games["正式／訓練入口"]
 Games --> Local["本機結果與pending"]
 Local --> Status["同步狀態／手動重試"]
 Cloud["RLS授權結果"] --> History["歷史／結果頁"]
 Local --> History
 History --> Parent
```

<a id="c60"></a>
## 60. 醫療端

醫療工作台讀 RLS 授權個案、結果與 canonical Trial，另提供備註、提醒、完整性、同條件比較、專業 AI 等。狀態「待確認／品質檢查通過／來源待確認／資料不足／資料異常」屬品質／provenance 分類；它們**不等價**於瀏覽器 outbox 是否待同步。伺服器無法知道另一台 iPad 尚未上傳的本機筆數。[E34](#c90)

`recordDataIntegrity`／`clinicalRecordIntegrity` 查 Session→task→Trial，分頁讀取每頁 200，區別不可取得與確實缺漏；舊來源未驗證保留標示，不直接升格有效正式資料。`professionalMetrics.recordConditions` 依 protocol、form、mode、difficulty、time limit／刺激組成等判斷相容性，本機 SRT pilot 與舊版須分組。

ClinicianDashboard 有 focus／online／可見時約 60 秒刷新、single-flight 與 unmount abort，保留正在編輯的草稿。這可減少已補傳後仍看舊狀態，但不是 realtime server push，亦非本次重新對正式病患查詢驗證。品質門檻不能為消除「待確認」而放寬。

<a id="f92"></a>
**F92 醫療端完整性與品質。** 來源：ClinicianDashboard、clinicalRecordIntegrity、professionalMetrics；E34。狀態：Implemented／靜態＋歷史隔離情境。不把待確認直接當待同步；無法得知他台尚未上傳筆數。

```mermaid
flowchart TD
 Access["角色＋授權＋同意"] --> Query["讀已到雲端結果"]
 Query --> Readback["Session／task／Trial查核"]
 Readback --> Integrity["同步完整性／來源驗證"]
 Integrity --> Condition["protocol／副本／mode／difficulty相容"]
 Condition --> Quality["品質規則與需人工確認"]
 Quality --> View["摘要／詳情／同條件圖表"]
 Refresh["focus／online／可見60秒"] --> Query
```

<a id="c61"></a>
## 61. 研究端

研究端包含 canonical features、統計、ML、縱向、可解釋性與可重現匯出。受角色／RLS 控制，不是公開排行榜。資料不足或來源不明列為品質問題，不能為模型自動補正常／異常標籤。[E25–E29、E46](#c90)

ML pipeline 以匿名 participant 分組：固定 20% 外層 untouched test，開發集 GroupKFold／StratifiedGroupKFold；中位數補值、標準化與零變異過濾只 fit training fold。分類有 logistic／weighted logistic／decision tree；迴歸有 linear／tree；random forest 至少 30 participants 才啟用。SVM、KNN、XGBoost、MLP 為明確 skipped，不能畫成已訓練正式模型。

目標只限後段表現、下一次相同任務表現或跨任務表現，沒有標準化外部診斷 ground truth。AI behavioral 頁不足 20 位可建構對象時使用明示 SYNTHETIC demo；demo 禁止當 observed experiment 持久化。線性 contribution／特定 reference 下 additive SHAP 與 tree 置換／擾動解釋不同，不能全部標 SHAP。[E27、E29](#c90)

縱向 baseline 是個人第一個可用觀測，不是同齡常模。特徵重要度穩定性、模型預測分數與臨床有效性也不是同一概念。研究工作台有軟體實作，不代表已完成前瞻外部驗證。

<a id="f93"></a>
**F93 研究端分析管線。** 來源：analytics features/statistics/ml/longitudinal/explainability；E25–E29。狀態：Implemented／Planned分離。mixed-effects尚未fit；demo不能當受試者成果。

```mermaid
flowchart TD
 Canonical["RLS授權canonical Trial"] --> Valid["有效性與processing version"]
 Valid --> Features["features_v1"]
 Features --> Stats["statistics_v1"]
 Features --> ML["participant分組ML"]
 Features --> Long["個人baseline／rolling"]
 ML --> XAI["模型選擇與解釋穩定性"]
 Long -. "僅readiness" .-> Mixed["mixed-effects未fit"]
 Stats --> Export["可重現匯出"]
 XAI --> Export
```

<a id="c62"></a>
## 62. 資料匯出與去識別化

export 模組提供 task／participant features、descriptive／correlations／longitudinal、recommendation history 與 experiment bundle；CSV 加可讀任務名稱，同時保留 task code／version。ARI 歷史 task name 應由 ARI code 映射「貓狗合唱團」，不覆寫 raw research 名稱。[E46、E36](#c90)

匿名 research_participants.id 與私有 patient bridge 分離；匯出避免姓名、生日、email、電話、token。這是**假名化**，不是保證不可再識別：罕見日期、精細時間序列、自由文字或小樣本組合仍可能回推身分。對外分享需最小化、合法授權、用途／保留期限與人工檢視；不能把 RLS 授權等同研究倫理同意。

<a id="f94"></a>
<a id="f95"></a>
**F94／F95 匯出與假名化。** 來源：researchDashboard exports／dataset builders；E36、E46。狀態：Implemented／靜態。不是不可逆匿名保證；自由文字與稀有組合需再審。

```mermaid
flowchart LR
 Data["授權可用資料"] --> Filter["排除不可分析／標示缺漏"]
 Filter --> Pseudo["保留匿名participant；移除identity bridge"]
 Pseudo --> Human["最小欄位／可讀任務名稱／版本"]
 Human --> CSV["CSV／experiment bundle"]
 CSV --> Review["對外分享前人工檢視與合法授權"]
```

# 第八篇：系統工程

<a id="c63"></a>
## 63. 系統整體架構

前端為 React 18 SPA，以 React Router 處理 GitHub Pages `/ef-game/site` base；Supabase SDK 直接負責 Auth、受 RLS 控制的 PostgREST／RPC；Node/Express 另提供 AI 與 email API。RAG ingestion 為管理端腳本；Ollama 是 API 主機的本機模型服務。**GitHub Pages 不會執行 Express、PostgreSQL 或 Ollama**。[E01、E23、E24、E30](#c90)

<a id="f01"></a>
**F01 整體工程架構。** 來源：App／Supabase／Express／RAG；E01、E20–E24。狀態：Implemented／靜態；前端正式GET確認。後端與模型部署位置是服務責任，不代表本次確認有公開常駐服務。

```mermaid
flowchart LR
 Client["React瀏覽器"] --> IDB["本機IndexedDB outbox"]
 Client --> Auth["Supabase Auth"]
 Client --> Rest["PostgREST／RPC／RLS"]
 Rest --> DB["PostgreSQL行為與關聯資料"]
 Client --> API["獨立Express API"]
 API --> Vector["RAG documents/chunks＋pgvector"]
 API --> Model["Ollama loopback或OpenAI"]
 Admin["管理端PDF importer"] --> Vector
 Pages["GitHub Pages靜態檔"] --> Client
```

<a id="c64"></a>
## 64. 前端

`App.js` 組合 登入狀態處理與 ProfessionalWorkspaceProvider、route guards、首頁／家長、六任務 test/training、結果、專業研究頁與測試入口。`src/config` 管正式副本與顯示映射；`src/utils` 管 protocol、timer、media、results、progress；`src/ai` 多為規則分析，`src/analytics` 為可重現的行為處理；`src/components`／styles 負責呈現。完整來源與 route 清單見附錄 A/B。

package 宣告 React ^18.2.0、router ^6.22.0、CRA react-scripts 5.0.1、Supabase ^2.108.2、recharts ^3.8.1；這些是宣告範圍，lockfile 才是安裝解決版本。沒有新增套件；本白皮書不把所有 dependencies 都當成首頁下載執行內容。[E01](#c90)

React rerender 不是遊戲中斷。attempt/lifecycle 以 captured identity 與 live registration 避免 callback 身分變動造成卸載中斷；真正離開、pagehide、技術失敗另有路徑。SRT 正式 touch overlay 以 imperative DOM／CSS 在原本紀錄後排入渲染，不因 ripple 重跑整個 game state。QA runtime 使用隔離 storage，測試捷徑不得帶到正式研究結果。

<a id="f07"></a>
<a id="f10"></a>
**F07／F10 Component與Repository責任。** 來源：src模組與路由引用；E01、E10、E18、E20。狀態：Implemented／靜態。資料與控制責任分區；不表示每個檔案都被首頁bundle載入。

```mermaid
flowchart TD
 App["App與route guards"] --> Pages["pages：任務／家長／專業頁"]
 Pages --> Components["components＋styles"]
 Pages --> Config["config：protocol副本／顯示"]
 Pages --> Utils["utils：attempt／storage／media"]
 Pages --> AI["ai：六任務規則分析"]
 Pages --> Analytics["analytics：features／stats／ML／UCB"]
 Utils --> Lib["lib：Auth／database／sync"]
 Lib --> SQL["supabase SQL"]
 Pages --> API["src/api：AI與email"]
 Scripts["scripts：建置／隔離測試／匯入"] --> SQL
```

<a id="c65"></a>
## 65. 後端

Express 5.2.1 宣告版本，API 預設 3001，與 CRA port 分離；JSON 限制預設 256kb、CORS 生產需 allowlist、Bearer 經 Supabase `auth.getUser` 再查 profiles role。service role 僅服務端，故需要每個 API 自行驗證對象所有權／授權，不可只驗 token 存在。[E23、E47](#c90)

臨床預設角色 clinician/medical/doctor；parent/email 依各 handler 角色表另設定。rate limiter 以 userId 為 key，降低同 Wi-Fi 不同帳號互相限流，但它是單實例記憶體實作，不是分散式總量控制。`trust proxy=1` 假設一層可信代理，實際拓樸若不同須重新檢視，不能把任何 X-Forwarded-For 都視為可信。

目前只確認前端 GitHub Pages 部署；後端公開域名、長期運行、TLS proxy、Ollama 資源與 production health 未於本次重驗，標為 Not Verified。管理腳本不是一般瀏覽器端 API，不能放入公開 JS 執行。

<a id="c66"></a>
## 66. API

API 分三類：自建 Express 路由、Supabase Auth／PostgREST、資料庫 RPC。附錄 B 完整列出實際引用的 endpoint／table／RPC 及檔案行號，不憑 URL 外觀猜測一個不存在的 REST server。

| 類型 | 例 | 授權／結果 |
|---|---|---|
| 健康 | GET `/`、`/healthz` | 公開服務狀態；不證明 DB／模型端對端可用 |
| 臨床 AI | POST `/api/clinical-assistant`，alias `/clinical-assistant` | Bearer＋專業角色＋CORS＋限流；answer/sources/ragUsed |
| 家長 AI | POST `/api/parent-assistant` | 家長角色／授權資料範圍 |
| Email | POST `/api/assistant-email` | 獨立角色與限流；本次未寄送 |
| Supabase data | `/rest/v1/game_results` 等 SDK 呼叫 | anon public key＋使用者 JWT＋RLS，非公開讀寫 |
| RPC | `ensure_research_participant`、`match_clinical_knowledge` 等 | 函式內所有權與 SQL grants；讀寫性不同 |

<a id="f08"></a>
**F08 前後端資料分流。** 來源：database／behavioralSync與AI呼叫；E20、E24、E49。狀態：Implemented／靜態。作答同步不需等待AI回答；JWT不由分享URL自動改目的地。

```mermaid
sequenceDiagram
 participant B as 瀏覽器
 participant I as IndexedDB
 participant S as Supabase
 participant A as ExpressAI
 B->>I: 作答checkpoint／完成commit
 I-->>B: 持久化結果
 B->>S: 背景owner-scoped冪等上傳
 S-->>B: 查回完整性後ACK
 Note over B,A: 另行使用AI，不阻塞正式Trial
 B->>A: 已確認endpoint＋Bearer＋最小context
 A-->>B: 回答／來源／明確失敗
```

<a id="c67"></a>
## 67. 資料庫

Schema 包含登入 profile／patient bridge／clinician access、game_results、匿名 behavioral hierarchy、derived trials、recommendation、ML／experiment metadata、notes/reminders、access consent／audit，以及 RAG documents/chunks。完整 CREATE／ALTER 來源、型別、constraint／FK 見附錄 C。SQL 檔代表可部署設計，**本次未以正式 DB catalog 全量比對每個 column／policy**。[E22、E24](#c90)

game_results.payload 保留原始輸入及同步驗證 metadata；canonical Trial 與 derivation 分開，以 immutable／版本式機制避免重新計算覆蓋歷史。唯一鍵與 FK 阻止部分錯配，但不會自動證明每一個醫療可用 Session 完整。client 多階段 upsert／readback 也不是整條 Session→結果→Trial 一個 atomic transaction；既有 ownership RPC 只保障它涵蓋的部分。

<a id="f85"></a>
**F85 資料庫ERD（核心階層）。** 來源：rebuild／migrations；E22、E24；附錄C。狀態：Implemented設計／正式catalog未全量核對。圖分核心與其他關聯，避免把本機成就誤畫為已存在雲端表。auth.users為FK身分來源；profiles是其一對一公開延伸。

```mermaid
erDiagram
 AUTH_USERS ||--|| PROFILES : profile
 AUTH_USERS ||--o{ PATIENTS : guardian
 AUTH_USERS ||--o{ CLINICIAN_PATIENT_ACCESS : clinician
 PATIENTS ||--o{ CLINICIAN_PATIENT_ACCESS : authorized
 PATIENTS ||--o{ GAME_RESULTS : owns
 GAME_RESULTS o|--o| BEHAVIORAL_SESSIONS : source_result
 PATIENTS ||--o| RESEARCH_PARTICIPANTS : bridge
 RESEARCH_PARTICIPANTS ||--o{ BEHAVIORAL_SESSIONS : attends
 BEHAVIORAL_SESSIONS ||--o{ BEHAVIORAL_TASK_SESSIONS : contains
 BEHAVIORAL_TASK_SESSIONS ||--o{ BEHAVIORAL_TRIALS : contains
 BEHAVIORAL_TRIALS ||--o{ BEHAVIORAL_TRIAL_DERIVATIONS : versions
 RESEARCH_PARTICIPANTS ||--o{ RECOMMENDATION_DECISIONS : decisions
```

**F85 補圖：授權、審核與管理資料關聯。** 來源：rebuild07–09及access code／honey migration；Implemented設計／正式catalog Not Verified。這些為實際FK；audit target等JSON關係不擅自畫成FK。

```mermaid
erDiagram
 AUTH_USERS ||--o{ CLINICIAN_APPLICATIONS : applies
 CLINICIAN_APPLICATIONS ||--o{ CLINICIAN_VERIFICATION_HISTORY : reviewed
 AUTH_USERS ||--o{ SECURITY_AUDIT_LOGS : actor
 PATIENTS ||--o{ CLINICIAN_NOTES : notes
 PATIENTS ||--o{ PARENT_REMINDERS : reminders
 PATIENTS ||--o{ CLINICIAN_ACCESS_INVITATIONS : invitations
 CLINICIAN_ACCESS_INVITATIONS ||--o| PATIENT_ACCESS_CONSENTS : consent
 PATIENTS ||--o{ PATIENT_ACCESS_CONSENTS : consented
 PATIENTS ||--o{ PATIENT_ACCESS_CODES : code
 AUTH_USERS ||--o{ PATIENT_ACCESS_CODE_ATTEMPTS : clinician
 PATIENTS ||--o| HONEY_MISSION_PROGRESS : progress
 AUTH_USERS ||--o{ ML_EXPERIMENTS : created_by
```

RAG文件／段落ERD見F75，推薦見核心ERD；合併涵蓋字典23表，auth.users屬Supabase Auth外部Schema，不另算public第24表。

<a id="c68"></a>
## 68. RLS

<a id="f96"></a>
**F96 權限矩陣。** 來源：rebuild、migrations、accessVerification 與 API middleware；Implemented／靜態與既有隔離測試，正式 policy parity 尚未驗證。

| 對象 | 家長 | 被授權醫療人員 | 研究／專業角色 | anon | service role |
|---|---|---|---|---|---|
| profiles／patients | 本人／自己幼兒，依政策 | 依關係授權，非所有兒童 | 依角色及資料契約 | 拒絕私有資料 | 服務端可繞過，須自行檢查 |
| game_results | 所屬幼兒 | 授權且同意範圍 | 依研究存取政策 | 拒絕 | 同左風險 |
| research participant／hierarchy | 自己幼兒對應 | 專業授權判定 | 假名化授權資料 | 拒絕 | 管理工具 |
| recommendation | participant 所有權 | 依明定 policy | 合法研究讀取 | 拒絕 | 維護 |
| clinical knowledge | 一般家長非直接專業 SQL 讀取 | active 文件、professional check | 依 is_professional | 拒絕 | 匯入／檢索服務 |
| audit／consent | 依專用函式與政策 | 授權範圍 | 不等於可公開 | 拒絕 | 後端生命週期操作 |

前端 route guard 只是 UI 層，真正資料權限依 RLS／RPC；SQL SECURITY DEFINER 函式必須固定 search_path、驗 auth.uid／patient relation、限制 execute grant。不能以 `service_role` 出現在後端就推論資料安全已全面通過。正式 RLS、schema、connection／statement timeout、平台限制與原始事故 log 仍 Blocked，未因本機測試通過而消失。

<a id="c69"></a>
## 69. UML

本章圖是依現有程式責任整理的**概念 UML**：React function component 並非程式中真的有同名 class。用 case 圖以 Mermaid flowchart 表達角色／功能，class diagram 描述資料契約，component／deployment 另見第 63/64/76 章。沒有以不存在的 UML 類別宣稱新增物件模型。

<a id="f04"></a>
<a id="f05"></a>
<a id="f06"></a>
**F04／F05／F06 角色Use Case與資料契約Class。** 來源：ProtectedRoute、App、result shape；E01、E10、E24。狀態：Implemented／概念UML。class為資料責任抽象，不是宣稱React全部使用class元件。

```mermaid
classDiagram
 class Acquisition {
  resultId
  ownerId
  childId
  protocolVersion
  checkpoint()
  complete()
  interrupt()
 }
 class TaskTrial {
  trialId
  stimulusId
  reactionTime
  validity
 }
 class DurableOutbox {
  ownerScope
  syncPhase
  retryCount
  commit()
  verifyAck()
 }
 class Recommendation {
  decisionId
  selectedAction
  actualReward
 }
 Acquisition "1" *-- "many" TaskTrial
 DurableOutbox --> Acquisition : persists
 Recommendation --> Acquisition : source_result_id
```

**F04／F05 補圖：角色與Use Case。** 來源：App guards、各角色頁面與資料契約；Implemented／靜態。研究端權限仍受專業角色／RLS，非獨立公開入口。

```mermaid
flowchart LR
 Child["幼兒"] --> Play["在家長協助下操作六任務"]
 Parent["家長"] --> Manage["自己幼兒／訓練設定／歷史"]
 Parent --> Play
 Parent --> Sync["檢視本機同步／手動重試"]
 Clinician["授權醫療人員"] --> Clinical["個案完整性／備註／比較"]
 Professional["有權專業／研究使用者"] --> Research["統計／ML／縱向／匯出"]
 Professional --> RAG["資訊助手與來源審核"]
 Admin["管理角色"] --> Review["醫療人員申請／驗證"]
```

<a id="c70"></a>
## 70. 離線暫存

`resultStore` 使用 IndexedDB `ef-game:results:v1`，schema v1，10 stores：outbox、pending、interrupted、history、recovery、migration、mirrors、payloads、metadata、displayCache。payload 與 metadata／投影分離，降低 checkpoint 每次完整複製的壓力；owner/child/result 組合鍵與 immutable payload reference 防止帳號切換誤寫。[E11](#c90)

IDB transaction 完成才算持久化成功；本機 quota、SecurityError、TransactionInactive／Abort 等錯誤必須 STORAGE_FAILED，暫停並提供 retry／recovery。localStorage display cache 寫成功不能代替 IDB commit。瀏覽器資料被清除、私密模式限制、系統驅逐、儲存裝置故障仍可能遺失未上傳內容，沒有伺服器副本時不能保證無限期保存。

「可離線保存已載入遊戲結果」不等於「首次完全離線可開整個網站」。未找到正式註冊 Service Worker 的證據；manifest 存在不足以證明 PWA offline cache。媒體 URL、模型磁碟快取與結果 IDB 是三種不同 cache。

<a id="f98"></a>
**F98 離線保存與恢復。** 來源：resultStore／runtime／sync；E11、E12。狀態：Implemented／靜態＋歷史整合。本機真正失敗不得繼續假保存；網路失敗不阻止已持久化完成。

```mermaid
flowchart TD
 Write["Trial checkpoint"] --> Commit{"IDB transaction committed？"}
 Commit -->|否| Fail["STORAGE_FAILED暫停"]
 Fail --> Retry["保留記憶體／recovery並重試"]
 Retry --> Commit
 Commit -->|是| Local["本機完成／pending"]
 Local --> Network{"可用登入與網路？"}
 Network -->|否| Wait["保留佇列，重開仍讀回"]
 Network -->|是| Sync["背景上傳與查回"]
 Wait -->|online／登入／手動重試| Sync
 Sync --> Ack["完整驗證才SYNCED"]
```

<a id="c71"></a>
## 71. 自動補傳

worker 依 owner 過濾；pending／中斷結果恢復、lease/revision/heartbeat、網路／登入事件啟動，raw hierarchy 完整 ACK 後才將結果標為已同步。recommendation outcome job 另處理，失敗不重傳已確認原始 Trial。手動重試保留 IDs、payload、伺服器 Retry-After；不為消除提示刪 outbox。[E12](#c90)

重試基底 30 秒、指數增長、jitter 0.75–1.25、上限 5 分鐘，最後取與 Retry-After 較大的值；亂數用 crypto 或獨立 fallback，不消耗遊戲刺激 Math.random 序列。401／PGRST token error 等待登入；403／42501／FK／資料格式錯誤永久失敗；408/429/5xx、PG57014/40001/40P01 可重試；409 與未知錯誤達第 5 次不再無限重試。

$$
D_k=\max\left(\min\left(300000,\min(300000,30000\,2^{\min(k-1,4)})J\right),R_{server}\right),\quad J\in[0.75,1.25).
$$

`reliableFetch` 的 20 秒 deadline 涵蓋 response body，避免 headers 回來但 body 卡住。網路 timeout 時伺服器可能已提交；後續用原 result/session/trial keys 查回／冪等修補，而非另建 UUID。這是前端可靠同步，不依賴 Safari Background Sync API。[E12、E24](#c90)

<a id="f99"></a>
<a id="f100"></a>
**F99／F100 同步狀態與API錯誤分類。** 來源：syncRetryPolicy／resultSync；E12。狀態：Implemented／靜態＋歷史故障注入。INTERRUPTED屬遊戲生命週期，不能以網路重試直接觸發。

```mermaid
stateDiagram-v2
 [*] --> IN_PROGRESS
 IN_PROGRESS --> COMPLETED_LOCAL: terminal持久化成功
 IN_PROGRESS --> INTERRUPTED: 真正離開或技術中斷
 IN_PROGRESS --> STORAGE_FAILED: 本機commit失敗
 STORAGE_FAILED --> IN_PROGRESS: 恢復成功
 COMPLETED_LOCAL --> PENDING_SYNC
 PENDING_SYNC --> SYNCING: owner與登入相符
 SYNCING --> SYNCED: 完整查回ACK
 SYNCING --> SYNC_FAILED: HTTP／DB錯誤
 SYNC_FAILED --> PENDING_SYNC: 可重試與退避／登入恢復
 SYNC_FAILED --> SYNC_FAILED: 永久錯誤保留原始資料
```

<a id="c72"></a>
## 72. 多裝置併發

不同裝置不共享 Cookie、SessionStorage、LocalStorage 或 IndexedDB；每次 attempt UUID、task/trial stable id、owner/participant FK／RLS 才是隔離依據。Navigator locks 只協調同瀏覽器／origin，不是 iPad 之間的 distributed lock。各帳號 API limiter key、child-scoped recommendation job 可減少共用 Wi-Fi 互相影響，但不能保證 Wi-Fi／OS 音訊裝置／Supabase 排隊無瓶頸。

既有 0.1.2 隔離 PostgreSQL/Auth/PostgREST 併發測試為 1/2/4/8/10/20 context，四 context 做三輪，包含人工注入技術中斷。它是可信的**本機服務整合**證據，但其 24-Trial transport fixture 不是六任務全部真實正式規格。較新的 SRT 0.2.0 四 UI context 使用 synthetic clock／mock narration，亦不能代表四實體 iPad Safari。

原始四 iPad ARI 兩台中斷的 error name／HTTP／AudioContext／OS log 未提供，不能只從畫面認定共用 Wi-Fi、Supabase 免費額度或 WebKit 就是根因。ARI runtime 的實際修復與保護條件見第 23/79 章；原始事故因果仍 Blocked。

<a id="f97"></a>
**F97 不同裝置並行與隔離。** 來源：owner-scoped queues／RLS；E11、E12、E24。狀態：Implemented／歷史本機整合；實體Blocked。兩裝置獨立儲存，伺服器以JWT與關聯約束授權，不共用前端鎖。

```mermaid
sequenceDiagram
 participant A as 裝置A帳號A
 participant QA as A的IndexedDB
 participant DB as Supabase與RLS
 participant QB as B的IndexedDB
 participant B as 裝置B帳號B
 par A執行
 A->>QA: attempt A持久化
 QA-->>A: 本機成功
 A->>DB: JWT A／participant A／result A
 and B執行
 B->>QB: attempt B持久化
 QB-->>B: 本機成功
 B->>DB: JWT B／participant B／result B
 end
 DB-->>A: 僅授權A的ACK
 DB-->>B: 僅授權B的ACK
 Note over A,B: A離線或重新登入不應取消B；實體仍待驗證
```

<a id="c73"></a>
## 73. 系統效能

<a id="f101"></a>
**F101 瓶頸／監測點。** 來源：現有程式及歷史測試；靜態風險分析，非本次新 benchmark。

| 區段 | 可能瓶頸 | 現有處理 | 不能由現有證據保證 |
|---|---|---|---|
| 首頁／影片 | 大圖、MP4、字型、網路冷 cache | optimized assets、路由載入、比例控制 | 所有 iPad 首屏延遲達固定目標 |
| 刺激與 RT | image decode、main thread stall、timer throttling | SRT actual onset gate／rAF、資料有效性 | 真實像素點亮時間誤差 0 ms |
| ARI | autoplay、decode、context suspended、play rejection | 預載／decode／使用者解鎖／序列 token | 原始兩台失敗已重現並證實根因 |
| 本機保存 | serialization、IDB queue/quota | payload ref、transaction、recover | OS 清資料後仍可恢復無雲端副本 |
| 雲端 | auth、父子層建立、batch／readback、RLS 查詢 | batch 200、20s deadline、backoff | 正式 Supabase 純 SQL P95 與容量 |
| RAG | 首次模型下載、CPU／RAM、vector query、LLM | 單例／模型快取、Top-K／token cap | 20 人同時本機 LLM 仍達延遲 SLA |

第 78 章的 latency 是 browser-API 測試量測，含認證、proxy 與注入錯誤，不是資料庫 execution time。不同版本前後數據若負載、cache、機器、fixture 不同，不做改善百分比比較。本次未跑寫入 benchmark。

<a id="c74"></a>
## 74. 資源最佳化

WebP、MP4、音訊及字型由 bundler import／PUBLIC_URL 正確 base 管理，避免 GitHub Pages 子目錄 404。CBT 結尾訓練頁 VideoOnlyPage 對應 `optimized/mp4/CBT_end.mp4`，其他任務影片各自保留。PM 的 object-fit:contain／圓背景與 responsive 尺寸是 UI 可用性設計，不是臨床視覺辨識效度。[E50](#c90)

素材盤點依實體檔案計數，不把同檔多個 import 計多次；prototype／輸出影片與 src 正式資產分開。完整 extension／目錄／大檔表見附錄 A。現有生成式圖像／影片相關腳本／紀錄僅能證明輔助製作流程，未有逐素材完整 prompt、模型版本、授權／同意及人工校對鏈，不能替每張圖補造來源。

優化壓縮可能改變正式刺激邊緣／對比／音訊，研究上應固定 asset hash；不能為效能任意替換測量素材。清除舊 JS cache 不應附帶清除尚未同步的 IndexedDB。

<a id="c75"></a>
## 75. 資安與隱私

公開 anon key 的用途不同於 service role；後者不得進前端／GitHub Pages。API 確認 Bearer、角色、對象、CORS；前端 AI endpoint suggestion 必須使用者確認才可保存，防分享 URL 靜默把登入 token／個案傳往陌生站。normalize URL 只允許 HTTPS 或 loopback HTTP、無帳密／query／path。[E47、E49](#c90)

匿名診斷只保留裝置 alias、版本、瀏覽器／OS、attempt/session/trial alias、階段、API path、HTTP／DB／IDB code、duration／retry／queue／sync status／時間，不應存 token、幼兒姓名或原始作答。匿名 alias 仍可連結同裝置事件，應有保留期限與存取限制。診斷資料可追蹤，不等於完全匿名。

已知風險：自由文字個資、分享 endpoint、服務端錯誤 message 可能過多、service role 的應用層授權責任、跨裝置帽子／成就一致性、沒有證據證明全部部署 secrets rotation／備份還原／滲透測試已完成。此次未展示或外傳任何密鑰，也未接觸正式個案。

<a id="c76"></a>
## 76. 部署與版本管理

GitHub Actions deploy-pages：Node 20、checkout LFS、npm ci（legacy-peer-deps、略 audit/fund、skip ONNX install）、CI build、PUBLIC_URL `/ef-game/site`、建立 404、結構檢查、打包 Pages artifact、deploy。workflow concurrency cancel-in-progress；權限為 contents read／pages write／id-token write。[E30](#c90)

本次正式站 GET 200，title「蒐秘蜜」，公開 version manifest 回報 commit `b6c4a41b1d743716c9d4f5c7928cea99d92cf1e4`，main `main.63141bce.js`。本機 appVersion/package 為 0.2.0、SRT protocol 3.0.0-pilot.1，尚未提交／上線；正式版仍是 0.1.2 的提交。manifest 的 mainSha256 是其宣告，本次若未重新下載 bundle 全檔比對，不視為獨立 hash 證明。

文件版為本次白皮書修訂，**不提高 app version、不更動 CHANGELOG、不觸發部署**，因本任務只允許單一報告檔案。回滾文件只需還原／移除此新增 Markdown；既有未提交 SRT 與 demo 工作必須保留。功能版回滾須固定已驗證 SHA，不能覆蓋新舊 protocol 的歷史資料。

<a id="f09"></a>
**F09 部署責任分布。** 來源：deploy-pages workflow與API設定；E23、E30。狀態：Implemented／Partial部署確認。Pages前端已GET確認；API／模型常駐與正式RLS parity未驗證。

```mermaid
flowchart TD
 Git["main提交"] --> Action["GitHub Actions Node20 build"]
 Action --> Artifact["canonical site＋404＋root redirect"]
 Artifact --> Pages["GitHub Pages /ef-game/site"]
 Pages --> Browser["使用者瀏覽器"]
 Browser --> Supabase["外部Supabase Auth／DB"]
 Browser -. "另設已確認HTTPS endpoint" .-> API["獨立API主機"]
 API --> Ollama["同主機loopback Ollama"]
 API --> External["或外部模型provider"]
```

# 第九篇：研究成果與驗證

<a id="c77"></a>
## 77. 系統功能完成度

<a id="f103"></a>
**F103 功能稽核。** 去重單位採附錄 J 的 PFxx；相同功能出現在多個章節、route 或圖表不重複加數。Implemented 表示已有連接的實作，驗證程度另外列；Partial 是部分或未串接；Planned 是只有設計／尚未落實；Blocked 是所需驗證受環境阻擋；Not Verified 是無足夠證據；Deprecated、Not Applicable 不加入「已實作」總數。

七大核心特色中：六任務與雙模式、細粒度資料、雙層適性、跨角色資料應用已有可追溯實作；遊戲化中帽子邀請／跨裝置收藏仍 Partial；RAG 檢索管線與 corpus 已存在，但 metadata 審核／引用品質仍不足。詳細功能表包含角色、技術、檔案、狀態、驗證與限制，不以單一完成百分比掩蓋 P0 缺口。

| 狀態 | 不重複PF功能數 |
|---|---|
| Implemented | 47 |
| Partial | 5 |
| Deprecated | 2 |
| Planned | 4 |
| Not Verified | 2 |
| Blocked | 2 |

合計 62 項；尚未實作採Planned，無法驗證採Blocked＋Not Verified；Deprecated另列，不併入新實作。功能計數是盤點分類，非完成率／安全認證。

<a id="c78"></a>
## 78. 測試結果

<a id="f104"></a>
**F104 測試結果矩陣。** 以下整理既有 artifacts，並未在本次重跑遊戲測試／建置。時間、SHA／source hash、fixture 必須與結果一起讀。只讀文件結構、Mermaid parser 與純函式計算是本次新增的驗證。

| 證據 | 版本／範圍 | 歷史結果 | 此次解讀 |
|---|---|---|---|
| p0-integrity/verification.json | 0.1.2 | Jest 134 suites／1145 tests／4 snapshots；API33；RAG79；build/assets/deploy package PASS | 部分來源已受本機 SRT 改動，不能整批視為目前版本重測 |
| srt-pilot/verification.json | 未提交 0.2.0／protocol 3.0.0-pilot.1 | 136 suites／1159 tests／4 snapshots；SRT 最後回歸87；API33；RAG79；build PASS | 最新本機既有證據；本次未重跑 |
| SRT training preservation | 500 seeded blocks／80 scoring cases／35 protected files | PASS | 支持指定 training 規則未變，不代表全世界所有輸入等價 |
| SRT 四 UI context | 真圖片、synthetic clock、narration mock | 4 Results／765 Trials；0 overlap／invalid／page error；IDs／owner 0 異常 | 非實體 Safari 音訊／觸控驗證 |
| P0 native service concurrency | loopback PostgreSQL/Auth/PostgREST，24-Trial transport fixture | 293 Results／7032 Trials；0 mixup／duplicate／persisted loss | 非六任務完整正式測驗 |
| strict lint | 7 個 production/new files | PASS | 舊回歸測試 baseline 88 errors、1 warning；不可稱全專案 lint PASS |
| 實體 iPad | 四台、三輪 | BLOCKED | 沒有裝置控制與現場測試紀錄 |
| 正式 DB policy／平台容量 | 未壓測、未寫入 | BLOCKED | 本機替代測試不等於 production parity |
| 本次文件驗證 | 章節、數值、參照、Mermaid、檔案雜湊 | 見附錄 I 最終稽核 | 不測臨床效度 |

歷史 API latency（ms，含故障注入；不是純 DB latency）：

| Context負載 | API請求樣本數 | Median | P95 | Max | Timeout | Error rate |
|---|---|---|---|---|---|---|
| 1 | 326 | 6 | 358 | 493 | 0 | 0.0000% |
| 2 | 352 | 10 | 465 | 791 | 0 | 0.0000% |
| 4 | 4021 | 6 | 389 | 20004 | 4 | 0.3482% |
| 8 | 608 | 50 | 392 | 726 | 0 | 0.0000% |
| 10 | 760 | 70 | 427 | 965 | 0 | 0.0000% |
| 20 | 1520 | 100 | 859 | 3138 | 0 | 0.0000% |

四 context 那一列包括 **3 輪**與注入 timeout／offline／技術中斷，4 個 timeout 與 error rate 不是自然環境失敗率，最終同步成功率仍 100%。不得刪去故障列來製造「零錯誤」宣傳。第一版 browser-concurrency 模擬 API 的結果另屬 mocked，不拿來替代 native service 證據。

<a id="c79"></a>
## 79. 系統穩定性

ARI 原先每 Trial 的播放路徑可能在音訊尚未開始時就被 play rejection 中斷；現有 runtime 將 preload／decode、使用者 gesture unlock、單一 stimulus channel、generation token／取消、playing onset 與安全重試分開。最多三次載入嘗試；開始前 Abort／Timeout／Network 可有限重試，NotAllowed／NotSupported 不盲目重播；已部分播放不得當正常新題重播。有效已完成 Trial 保存，技術失敗不算認知錯誤。[E37](#c90)

這些程式與測試證明保護條件存在，**不證明原始兩台 iPad 的實際錯誤就是上述某個分支**。需現場收集匿名 audio asset id、AudioContext state、Safari/iPadOS、play rejection name、playing/currentTime、HTTP/MIME／load/decode duration、前景背景與 storage outcome。

資料穩定性以本機 commit→背景冪等傳輸→readback→ACK 分段；推薦與醫療品質分類不拖累原始 ACK。仍有瀏覽器 quota／eviction、停電、共享網路、平台限流、分散式 local rewards 的邊界。研究端 features_v1 對 interrupted/abandoned Session 不納入正式分析，並不表示原始已完成 Trial 被刪除；技術中斷資料保存與分析資格不同。

<a id="c80"></a>
## 80. 研究效度

| 層級 | 現有證據 | 狀態／限制 |
|---|---|---|
| 技術可行性 | React／API／資料管線／現有 build、單元與隔離整合 | 有實作與指定環境證據 |
| 功能完整性 | 六頁、流程、結果、同步與角色功能 | 局部未串接／實體與正式平台未驗證 |
| 可用性 | responsive UI、觸控區與既有截圖／合成操作 | 無完整 2–5 歲分齡可用性研究 |
| 信度 | 有固定 protocol／version 及細資料 | 未有本系統 test–retest／內部一致／評分者一致報告 |
| 構念／效標效度 | 與原始任務有理論相似性 | 不能由相似性取得標準測驗常模／診斷 cut-off |
| 訓練有效性 | 有訓練歷程與個人變化工具 | 未有受控介入、遠遷移或追蹤證據 |
| 遊戲化效果 | 理論與設計映射 | 未有動機／留存因果實驗 |
| 臨床有效性 | 醫療端輔助與資料品質閘門 | 尚未完成臨床效度／標準化驗證 |

SRT pilot 調整為參考幼兒文獻的**待前導驗證新規格**；480 秒、75/25、SOA 2/3 秒、1200 ms 視窗是本專題組合，不是任何一篇文章整套移植。2 歲至 5 歲發展差異、觸控熟練、語言理解、視聽與動作能力、陪同者提示、裝置刷新率、任務順序／疲勞均可能混入分數。[R01–R06、R14–R16、R19](#c87)

<a id="c81"></a>
## 81. 遊戲化效果的驗證限制

有遊戲動畫、貼紙與徽章不等於動機提升；高訓練次數可能來自家長安排或獎勵追逐。應分開量測規則理解、操作成功率、自主再玩、退出／挫折、家長負擔與有效 Trial 比例。需要適齡量測與盲化／對照設計，而非用成人問卷分數替代幼兒經驗。

觸及漣漪的程式等價測試僅確認同合成輸入產生同 Trial／RT／分數，未證明視覺回饋不改變幼兒注意或速度。正式測驗動畫與語音版本需固定；帽子獎勵若未來接入，位置與提示應預先指定，不可在不同受試者中任意插入。

<a id="c82"></a>
## 82. 研究倫理

蒐秘蜜涉及幼兒與研究資料，應在監護人同意、可理解的兒童參與意願、適當休息／停止、最小資料、角色授權與用途限制下使用。repo 的 consent／access／audit 模組是支援工具，不能代替倫理審查核准；本次未取得或確認研究 IRB 編號，標為 Not Verified。

不得用未驗證分數貼疾病／正常異常標籤；技術中斷必須揭露並保留有效資料，不能為取得漂亮完成率刪掉中斷。對外報告應呈現缺漏與版本、受試者退出、設備差異與不良體驗。生成式素材、文獻 PDF 取得與模型使用也需授權／條款及出處紀錄。

<a id="c83"></a>
## 83. 專題貢獻

可確認的貢獻是把六種文獻導向任務做成一致森林情境、區別正式與訓練、保留 Trial／版本／provenance、整合規則式難度與 UCB1 任務推薦、建立持久化 outbox 與多角色研究工具，以及 239 文件的 RAG 工程管線。這些是**系統整合與可追溯工程成果**。

尚不能宣稱創造標準化臨床量表、優於既有 CPT／EF Touch／Corsi、提升整體認知能力，或已證明 RAG 能提供醫師等級建議。白皮書的價值之一是把實作、部署、測試、研究證據與缺口放在同一可核對脈絡。

<a id="c84"></a>
## 84. 已知問題

<a id="f102"></a>
**F102 風險矩陣。** 來源：本次程式／metadata 與歷史證據；嚴重度為工程評估，不是量化發生機率。

| 風險 | 影響 | 證據／狀態 | 後續驗證 |
|---|---|---|---|
| 四 iPad ARI 原事故根因未取得 log | P0，有效測驗中斷 | Blocked | 三輪四裝置＋匿名 audio/network/storage log |
| 正式 DB policy／constraint／容量 parity | P0，安全與完整性 | Blocked | 授權唯讀 catalog＋隔離同版壓測 |
| RAG 全239 metadata待審且prompt說已審 | 高，來源可信度 | 已觀察；Partial | 書目與全文／授權／證據分級人工審核 |
| 帽子邀請 scheduler 無正式呼叫 | 中，流程未完成 | Partial | 另立功能任務，不能此時改碼 |
| 帽子 claims/collection 非原子／無雲端授獎唯一鍵 | 中，重複／跨裝置不一致 | Partial | 中斷寫入／兩裝置對撞測試 |
| 新版成就本機計數跨裝置合併 | 中，進度一致性 | Partial | 明確 server identity／merge 設計 |
| UCB reward 缺 RT/SD 可能過度樂觀 | 高，推薦解釋偏差 | 程式證據；未修 | 研究先定 missingness 規則及 version |
| UCB 32-bit recommendation hash | 中，極大量碰撞 | 靜態風險 | 保留 DB 唯一錯誤診斷，不聲稱零機率 |
| SRT 文件／本機／正式版本不同 | 高，混合評分比較 | 已觀察 | 固定 version、資產與 export 條件 |
| 本機資料被 OS 清除 | 高，未上傳資料遺失 | 平台限制 | 上傳前不要清 browser data；恢復／備份政策 |
| 全專案 lint baseline 未全通過 | 中，維護 | 歷史 88 errors／1 warning | 獨立清理，不污染此次文件任務 |
| 2 歲操作／信效度／動機效果無研究 | 高，過度推論 | Not Verified | 分齡前導與受控研究 |

<a id="c85"></a>
## 85. 未完成項目

尚未串接與尚未驗證須分開：帽子自動邀請、跨裝置收藏／成就一致性、正式部署 API 可用性、完整 RAG metadata 與人工審核、mixed-effects fitting、跳過的進階 ML 模型，以及實體 iPad／臨床／動機驗證。不存在的功能以 Planned／Not Applicable 表示，不提供虛構按鈕、API 或資料表。

本次僅文件，沒有替缺口新增程式，沒有更新正式評測、training、RLS、UCB、RAG 或素材，也沒有提交／部署。附錄 J 是後續開發與研究驗收清單，不能把每個項目視為此次已修復。

<a id="c86"></a>
## 86. 未來研究方向

<a id="f108"></a>
**F108 研究限制與下一步。** 來源：上述證據缺口；Planned／研究建議。先處理資料與操作可信度，再評估行為與臨床效果。

**F108 研究與工程驗證路徑。** 來源：第80–85章稽核缺口。狀態：Planned／未執行。箭頭是後續驗證依賴，不是排程承諾或已完成實驗。

```mermaid
flowchart LR
 Reliability["裝置／音訊／資料可信度"] --> Pilot["分齡操作與protocol前導"]
 Pilot --> Psychometrics["信度／效標／構念"]
 Psychometrics --> Intervention["適性與動機對照研究"]
 Intervention --> Transfer["遠遷移與追蹤"]
 Transfer --> External["外部驗證與適用範圍"]
```

建議依序：①匿名故障證據與實體並行；②protocol／副本／設備固定的分齡前導；③RAG 書目與來源審核；④適性與 reward 的可比性／缺值／非平穩研究；⑤動機與可用性對照；⑥信度／效標／遠遷移與追蹤；⑦在樣本與倫理許可下外部驗證。每項應預先定義排除、主要結果、最小樣本理由與資料版本，不能事後只挑有利指標。

# 第十篇：參考文獻與附錄

<a id="c87"></a>
## 87. 完整 APA 7 參考文獻

以下 Rxx 為本次由 DOI registry／原出版社／官方論文頁核對的書目。核對書目不等於逐篇重做實驗或完成系統外部效度。若僅能確認摘要／方法或書目，限制另列。長英文題名保留正式原文。每篇與本專題之關係、研究對象／限制與 KB 收錄判定另列於第 88 章；KB 只以檔名疑似相符時不升格為確定收錄。

<a id="r12"></a>
**R12** Auer, P., Cesa-Bianchi, N., & Fischer, P. (2002). Finite-time analysis of the multiarmed bandit problem. *Machine Learning, 47*(2–3), 235–256. [DOI／出版者](https://doi.org/10.1023/A:1013689704352)

<a id="r16"></a>
**R16** Baddeley, A. (2012). Working memory: Theories, models, and controversies. *Annual Review of Psychology, 63*(1), 1–29. [DOI／出版者](https://doi.org/10.1146/annurev-psych-120710-100422)

<a id="r09"></a>
**R09** Deci, E. L., Koestner, R., & Ryan, R. M. (1999). A meta-analytic review of experiments examining the effects of extrinsic rewards on intrinsic motivation. *Psychological Bulletin, 125*(6), 627–668. [DOI／出版者](https://doi.org/10.1037/0033-2909.125.6.627)

<a id="r05"></a>
**R05** Deodhar, A. V., & Bertenthal, B. I. (2023). How attention factors into executive function in preschool children. *Frontiers in Psychology, 14*, Article 1146101. [DOI／出版者](https://doi.org/10.3389/fpsyg.2023.1146101)

<a id="r07"></a>
**R07** Deterding, S., Dixon, D., Khaled, R., & Nacke, L. (2011). From game design elements to gamefulness: Defining gamification. In *Proceedings of the 15th International Academic MindTrek Conference: Envisioning Future Media Environments* (pp. 9–15). ACM. [DOI／出版者](https://doi.org/10.1145/2181037.2181040)

<a id="r01"></a>
**R01** Diamond, A. (2013). Executive functions. *Annual Review of Psychology, 64*(1), 135–168. [DOI／出版者](https://doi.org/10.1146/annurev-psych-113011-143750)

<a id="r21"></a>
**R21** Es, S., James, J., Espinosa Anke, L., & Schockaert, S. (2024). RAGAs: Automated evaluation of retrieval augmented generation. In *Proceedings of the 18th Conference of the European Chapter of the Association for Computational Linguistics: System Demonstrations* (pp. 150–158). Association for Computational Linguistics. [DOI](https://doi.org/10.18653/v1/2024.eacl-demo.16)

<a id="r11"></a>
**R11** Gathercole, S. E., Pickering, S. J., Ambridge, B., & Wearing, H. (2004). The structure of working memory from 4 to 15 years of age. *Developmental Psychology, 40*(2), 177–190. [DOI／出版者](https://doi.org/10.1037/0012-1649.40.2.177)

<a id="r22"></a>
**R22** Hamari, J., Koivisto, J., & Sarsa, H. (2014). Does gamification work? A literature review of empirical studies on gamification. In *2014 47th Hawaii International Conference on System Sciences* (pp. 3025–3034). IEEE. [DOI](https://doi.org/10.1109/HICSS.2014.377)

<a id="r04"></a>
**R04** Kessels, R. P. C., van Zandvoort, M. J. E., Postma, A., Kappelle, L. J., & de Haan, E. H. F. (2000). The Corsi Block-Tapping Task: Standardization and normative data. *Applied Neuropsychology, 7*(4), 252–258. [DOI／出版者](https://doi.org/10.1207/S15324826AN0704_8)

<a id="r19"></a>
**R19** Kuhn, L. J., Camerota, M., Willoughby, M. T., & Blair, C. (2024). A comparison of three executive function batteries in a preschool-aged sample. *Children, 11*(7), Article 811. [DOI](https://doi.org/10.3390/children11070811)

<a id="r18"></a>
**R18** Lewis, P., Perez, E., Piktus, A., Petroni, F., Karpukhin, V., Goyal, N., Küttler, H., Lewis, M., Yih, W.-t., Rocktäschel, T., Riedel, S., & Kiela, D. (2020). Retrieval-augmented generation for knowledge-intensive NLP tasks. *Advances in Neural Information Processing Systems, 33*, 9459–9474. [官方論文](https://papers.nips.cc/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html)

<a id="r10"></a>
**R10** Luck, S. J., & Vogel, E. K. (1997). The capacity of visual working memory for features and conjunctions. *Nature, 390*(6657), 279–281. [DOI／出版者](https://doi.org/10.1038/36846)

<a id="r15"></a>
**R15** Melby-Lervåg, M., Redick, T. S., & Hulme, C. (2016). Working memory training does not improve performance on measures of intelligence or other measures of “far transfer”: Evidence from a meta-analytic review. *Perspectives on Psychological Science, 11*(4), 512–534. [DOI／出版者](https://doi.org/10.1177/1745691616635612)

<a id="r02"></a>
**R02** Miyake, A., Friedman, N. P., Emerson, M. J., Witzki, A. H., Howerter, A., & Wager, T. D. (2000). The unity and diversity of executive functions and their contributions to complex “frontal lobe” tasks: A latent variable analysis. *Cognitive Psychology, 41*(1), 49–100. [DOI／出版者](https://doi.org/10.1006/cogp.1999.0734)

<a id="r13"></a>
**R13** Plass, J. L., Homer, B. D., & Kinzer, C. K. (2015). Foundations of game-based learning. *Educational Psychologist, 50*(4), 258–283. [DOI／出版者](https://doi.org/10.1080/00461520.2015.1122533)

<a id="r17"></a>
**R17** Reitan, R. M. (1958). Validity of the Trail Making Test as an indicator of organic brain damage. *Perceptual and Motor Skills, 8*(3), 271–276. [DOI／出版者](https://doi.org/10.2466/pms.1958.8.3.271)

<a id="r08"></a>
**R08** Ryan, R. M., & Deci, E. L. (2000). Self-determination theory and the facilitation of intrinsic motivation, social development, and well-being. *American Psychologist, 55*(1), 68–78. [DOI／出版者](https://doi.org/10.1037/0003-066X.55.1.68)

<a id="r14"></a>
**R14** Simons, D. J., Boot, W. R., Charness, N., Gathercole, S. E., Chabris, C. F., Hambrick, D. Z., & Stine-Morrow, E. A. L. (2016). Do “brain-training” programs work?. *Psychological Science in the Public Interest, 17*(3), 103–186. [DOI／出版者](https://doi.org/10.1177/1529100616661983)

<a id="r06"></a>
**R06** St. John, A. M., Finch, K., & Tarullo, A. R. (2019). Socioeconomic status and neural processing of a go/no-go task in preschoolers: An assessment of the P3b. *Developmental Cognitive Neuroscience, 38*, Article 100677. [DOI／出版者](https://doi.org/10.1016/j.dcn.2019.100677)

<a id="r20"></a>
**R20** Wang, L., Yang, N., Huang, X., Yang, L., Majumder, R., & Wei, F. (2024). *Multilingual E5 text embeddings: A technical report*. arXiv. [DOI／原始報告](https://doi.org/10.48550/arXiv.2402.05672)

<a id="r03"></a>
**R03** Zelazo, P. D. (2006). The Dimensional Change Card Sort (DCCS): A method of assessing executive function in children. *Nature Protocols, 1*(1), 297–301. [DOI／出版者](https://doi.org/10.1038/nprot.2006.46)

技術原始文件（另列、不混入22篇研究文獻數）：[pgvector官方README](https://github.com/pgvector/pgvector)、[Supabase RLS官方文件](https://supabase.com/docs/guides/database/postgres/row-level-security)、[WebKit iOS媒體政策](https://webkit.org/blog/6784/new-video-policies-for-ios/)、[multilingual-e5-small模型卡](https://huggingface.co/intfloat/multilingual-e5-small)。WebKit該篇談video政策，僅補充user gesture／媒體限制背景，不把它當現行所有iPad音訊行為的保證。

<a id="c88"></a>
## 88. 研究主張與文獻對照

<a id="f105"></a>
<a id="f106"></a>
**F105 文獻與遊戲參數差異；F106 研究主張矩陣。** 來源：已核對原始文獻與本機 protocol；概念／設計稽核，不是效度驗證。

| 系統主張／設計 | 文獻及原始設定 | 本系統差異 | 設計分類／證據限制 |
|---|---|---|---|
| EF 包含 WM／inhibition／flexibility | Diamond；Miyake 的成人 latent task 架構 | 六任務有混合注意／速度／動作負荷 | 理論支持；非六個純量尺 |
| SRT 1200 ms | Deodhar/Bertenthal 2023：1200 ms＋750 ms ITI、100 trials；低／高目標 20/80% 條件 | 本機 480 秒、SOA 2000/3000、75/25、四題 block | 文獻延伸＋自行設計，待前導 |
| 幼兒 Go/No-Go | St. John et al.：750 ms 顯示＋500 ms 空白可作答、75/25、280 trials | 1200 ms 視窗無刺激消失後額外 500 ms，8 分鐘 | 不直接移植標準化測驗 |
| PM 2–7 物件／3或5秒 | Luck/Vogel 成人視覺 WM；Gathercole 4–15 歲發展 | 幼兒故事物件再認、15 秒選圖、五級 | 構念延伸；7 物件不是已證幼兒常模上限 |
| CBT 九石／2–7 步 | Kessels Corsi 標準化研究 | 森林圖形、觸控、提示、訓練5–9石 | 任務家族延伸；不是所有 Corsi 變體必須九塊 |
| DCCS 顏色→種類→袋內顏色 | Zelazo 維度改變分類 | 素材、副本、袋圖第三階段與 4/4/4 bank | 延伸設計；非直接採原任務常模 |
| ARI 聽聲反選 | EF Touch／Kuhn 等 SSS auditory reverse response | 動物副本、20 題、5000 ms、聲音實際開始起算 | 家族相似；ART 名稱與同音刺激不能憑縮寫認定 |
| LB 門牌順序／兩色交替 | Reitan TMT 是歷史相關，非直接同一工具 | 1–10數字與兩色，非成人數字字母紙筆 | 自行改編；原 Linking Balloons 確切來源未確認 |
| 六任務 5 級升降閾值 | 無文獻直接支持 repo 這組全部數字 | 第27/94章工程條件 | 專題自行設計，尚缺實證校準 |
| UCB1 exploration | Auer et al. bounded stationary bandit | 幼兒能力、難度與 reward 非平穩 | 理論機制支持；不證訓練效益 |
| 故事／帽子／徽章 | Deterding、Plass、SDT、Hamari | 23貼紙、5回合、有效任務日門檻 | 理論啟發；未有本系統動機實驗 |
| RAG／E5／pgvector | Lewis、Wang、RAGAs；官方向量文件 | 239文件、1800字元、384維、top6 | 工程延伸；未證醫療回答可替代專家 |
| 重測表現進步 | Simons／Melby-Lervåg 的訓練轉移限制 | 本系統無受控遠遷移實驗 | 不能把 task gain 當廣泛 EF 或臨床改善 |

| 文獻 | 研究對象／類型 | 支持的主張 | 使用限制 | 是否確認收錄KB |
|---|---|---|---|---|
| R01 | EF綜述，含兒童發展 | 三核心EF背景 | 綜述，不提供本系統常模 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R02 | 成人大學生，latent-variable研究 | 相關但可分離控制成分 | 非幼兒三因素驗證 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R03 | 幼兒DCCS程序 | 規則轉換與保留舊規則 | 本系統三階段與素材不同 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R04 | Corsi標準化與常模研究 | 序列空間記憶任務家族 | 不是本系統觸控／幼兒常模 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R05 | 學齡前兒童，CPT及EF | 1200ms、注意負荷與EF關係 | 比例／SOA／時長不同；不證新規格效度 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R06 | 4.5–5.5歲兒童Go/No-Go與ERP | 750ms＋500ms視窗／75:25 | ERP與社經關係非本系統診斷或介入結果 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R07 | 概念／設計論文 | gamification定義 | 不是幼兒對照實驗 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R08 | 自我決定理論綜述 | 自主／勝任／關係 | 不保證本介面滿足需求 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R09 | 128項外在獎勵研究統合 | 獎勵效應依形式與情境 | 非所有獎勵皆有害；非本系統研究 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R10 | 成人視覺短期記憶實驗 | 視覺物件容量背景 | 不可外推幼兒7物件標準 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R11 | 4–15歲兒童工作記憶 | 發展與WM結構 | 沒有2歲本系統norm | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R12 | 數學bandit分析 | UCB1探索公式與理論 | 平穩有界reward前提非認知效益 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R13 | 遊戲式學習理論綜述 | 設計與學習互動 | 不證帽子／貼紙動機效果 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R14 | 多種brain-training研究綜述 | 限制訓練效果與遠遷移推論 | 非本系統直接成效評估 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R15 | WM訓練meta-analysis | 近遠遷移證據需區分 | 不代表每種幼兒介入皆無效 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R16 | WM模型綜述 | 系統元件與理論爭議 | 不是PM/CBT計分依據 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R17 | 歷史TMT效度研究 | LB比較背景 | 僅核對書目；未確認Linking Balloons直接來源 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R18 | 知識密集NLP基準 | retrieval＋generation | 非醫療／本corpus驗證 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R19 | 3–5歲846人，三EF battery比較 | EF Touch／SSS與幼兒battery背景 | 不能借用EF Touch效度當本系統效度 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R20 | 多語檢索模型技術報告 | E5 prefix／embedding用途 | 非幼兒臨床問答benchmark | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R21 | RAG評估方法與NLP評估 | context／faithfulness／answer拆解 | 模型裁判不取代臨床專家 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |
| R22 | gamification實證文獻回顧 | 情境與研究品質影響效果 | 書目已核；本次未取得IEEE全文，結論不作細量化引用 | Not Verified；KB authors/year/DOI未填，不能只憑檔名確證 |

<a id="c89"></a>
## 89. RAG 知識庫文獻清單

本清單為執行日唯讀快照的 **239 份實際 documents**，每筆均有對應段落／非空向量；只讀 document_id/chunk_index，不下載向量或全文。KBxxx 是此報告按 UUID 排序的索引，不是正式永久文獻代碼；保留原 document UUID 以便管理端核對。

全部 239 筆作者／年份／期刊／來源網址原欄位未填，因此逐列以「未填」明示；不能由檔名編造作者、年份或 DOI。題名欄忠實記錄雲端 title，可能是縮寫、檔名或重複版本。所有標記 requires_review=true、evidence_level=unknown；「向量非空」不代表內容／授權／效度已審查。中文／英文全文比例、每篇研究對象及摘要未重新擷取，標為 Not Verified。

| 索引／document UUID | 雲端title（原始metadata） | 作者／年／期刊／DOI或URL | 分類／task／ability | chunks／向量 | 使用範圍／審核 |
|---|---|---|---|---|---|
| KB001 · 002f3590-2c67-4925-80e5-15db2e4febc3 | nihms789964 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB002 · 00885ef9-3c00-4b38-af41-1eb7b84cf59a | At the nexus of neuroscience and educa 2012 Developmental Cognitive Neurosci | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 22／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB003 · 009f2b19-ce1c-42a1-b77a-00c20c0d8b95 | Limits of visual WM 2017 preprint | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 83／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB004 · 02c93ba0-855b-4c56-a779-3c7941e5ab6d | bf03213479 (1) | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 46／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB005 · 04bfbd2c-971f-4cb8-8a49-39e4ed1589f4 | 2442 | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 31／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB006 · 05b5eeb4-bc6a-4681-9c44-dd08233aa4d7 | Develop Med Child Neuro 2013 Bodimeade Executive function in children and adolescents with unilateral cerebral palsy | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 29／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB007 · 062da4f4-d80b-4e2d-8a6c-c424833e5916 | nihms355621 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 53／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB008 · 0851185b-f2d4-43f6-8ede-582ad1e31002 | Hauscknecht1 Retesting in Selction | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 80／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB009 · 08ac84c7-4704-480c-860e-fb4b1acd6745 | Working Memory Power Test for Children | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 16／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB010 · 097c9c37-2382-41e1-adb0-d7c54b8b0470 | Scherf etal 06 JOCN | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 46／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB011 · 09f3a733-64b6-46fa-9e67-12d2635ccf79 | Visuospatial Processing in the Resolutio | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 33／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB012 · 0ab451a0-0d53-4f1b-bd35-028d6b579e00 | Deficits in visual short term memory bin | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 8／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB013 · 0b4c2574-a645-49f5-ad65-e3c800c56cfc | Develop Med Child Neuro 2019 Houdt Executive function deficits in children born preterm or at low birthweight a | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 41／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB014 · 0bf36089-a739-4270-a196-23df7f5e3ae4 | fulltext | 未填／未填／未填／未填 | 01_SRT_反應時間與處理速度 · SRT · reaction_time_processing_speed | 45／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB015 · 0c16632f-4519-48be-b23c-1a53b681b293 | 2010 IJP | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 43／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB016 · 0d731fa7-6a47-4622-b88b-ea41a0c3935f | s13428 017 0916 4 | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 42／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB017 · 0ea1d96a-e894-4dd7-84a3-9357c6ac86b0 | nihms818341 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 46／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB018 · 0f8f9bb0-2fd4-4488-91ff-642d07285283 | s00426 023 01803 1 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 32／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB019 · 0ff4fe57-784c-48e4-b76f-1fa584f5ba72 | s40595 013 0012 3 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 25／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB020 · 12207dc0-e197-41c6-8184-166f62730cac | moriguchi hiraki 2009 neural origin of cognitive shifting in young children | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 23／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB021 · 123bfb94-aca6-4159-9f6f-85ee0a791852 | Develop Med Child Neuro 2011 HILL How does exercise benefit performance on cognitive tests in primary%E2%80%90school pupils | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 25／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB022 · 150f10e8-b7ef-44e3-9ae5-286a17619e6b | rennieetal | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 46／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB023 · 178d47e5-77d8-47e0-a005-4588dea86d85 | nihms254283 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 32／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB024 · 17da0ab3-91d0-434c-aa93-ffc0fbd4a140 | s10648 019 09470 8 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 55／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB025 · 1836c491-d8c1-49bb-bd2d-9156513f9f77 | file (1) | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 45／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB026 · 183b3868-88a0-4c52-8ef9-54403ea50477 | From ERPs to academics 2012 Developmental Cognitive Neuroscience | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 31／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB027 · 18f82d65-ea24-4ec0-a757-f50b5b6c613b | BJDP08 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 46／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB028 · 1984286f-ae01-45c9-a444-745c20a45284 | i2164 2591 6 4 3 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 31／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB029 · 1cad41c5-80cc-4d95-994a-054bae1a9beb | CognitiveBenefitsofBilingualism | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 89／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB030 · 1e5f62a8-a4dc-42ae-a3fb-b0bf5091c746 | Fluid reasoning working memory and planning ability in assessment of risk for mathematical difficulties | 未填／未填／未填／未填 | 06_LB_規則序列與規劃 · LB · rule_sequence_planning | 32／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB031 · 1e8c9e54-b837-4f76-af2f-1053fbcb221d | Enhanced efficiency of the executive attention network a 2012 Developmental | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 63／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB032 · 1eba6493-46b7-4e99-bb2e-c5a3770c604c | Exploring developmental differences in v | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 29／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB033 · 1ed45f54-38f6-4718-bc90-92cf19be7975 | nihms534936 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 31／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB034 · 1f273007-6b93-44d5-84d3-6ce58d09cf92 | acx067 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 24／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB035 · 201d86ac-4b78-4dc3-b6e8-6b6dada72c8d | VirtualReality BasedExerciseReduces 2020 | 未填／未填／未填／未填 | 01_SRT_反應時間與處理速度 · SRT · reaction_time_processing_speed | 17／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB036 · 210f071e-4514-4468-8d14-d3c62ca4b6d7 | cdev12044 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 55／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB037 · 24d6c367-4b6e-4570-975e-2b0767581904 | nihms460077 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 71／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB038 · 2583638c-5ca1-4036-b46b-6a514cda6823 | Cognitive flexibility training has direct and near transfer effects but no far transfer effects in preschoolers | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB039 · 261f7898-05ff-4676-82e8-c21031cbdc0c | The role of working memory capacity in implicit and explicit sequence learning of children | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 47／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB040 · 26771eea-680c-4635-b901-797900dba347 | What limits childrens working memory spa | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 91／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB041 · 269d5696-908b-4e4f-bc09-b6568c64ebd0 | The Elusive Nature of Executive Functions A Review of our Current Understandin 2007 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 83／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB042 · 26d66117-ad16-4990-ad26-1c0d76295272 | Carrettietal.2005 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB043 · 2b3d7fab-9fff-47ad-bcab-69899ff51268 | 2020 55829 001 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 82／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB044 · 2bcf149a-f63c-4b62-914e-cd2826120169 | The role of selective attention on academic foundat 2012 Developmental Cogni | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 79／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB045 · 2cd89173-f0e2-4303-b3e9-cc0303d29ead | Brain function during probabilistic learning in re 2012 Developmental Cognit | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 49／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB046 · 2e33016d-d67f-4cf7-b227-cfa62842d0de | Learning rule described and non rule des | 未填／未填／未填／未填 | 06_LB_規則序列與規劃 · LB · rule_sequence_planning | 69／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB047 · 2e70bab6-4a69-438b-9bef-c836df42e9bc | Perspectives | 未填／未填／未填／未填 | 09_神經機制與其他延伸 · COMMON · neural_mechanism_extended_topic | 40／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB048 · 305d93cf-7d2b-4fb0-b864-b6b90871e9db | Mullane Corkum Klein McLaughlin 2009 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 56／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB049 · 30cff7ab-cb35-4cf0-944c-30660e7c1dd1 | fpsyg 05 00213 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 34／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB050 · 314ee918-60a0-413b-9bf6-426345801436 | 797d2497 6dd6 499f 838b b49229479401 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 29／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB051 · 31ccd74b-71f8-4d61-945b-a54e343c66f1 | GentnerMedina98 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 92／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB052 · 32715830-510e-4d9b-9325-8cfd62bb63dd | The timing of educational investment A neuros 2012 Developmental Cognitive | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 53／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB053 · 332ffdaa-7047-474f-b171-ff3c2f744b25 | brainsci 13 00655 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 39／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB054 · 351458e9-73f6-4798-bae5-19392bb7fd37 | 2835883 Passolunghi Costa 2016 PostPrint | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 44／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB055 · 3522b9e7-318e-460e-845d-21fd74d579c1 | nihms 274757 | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 34／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB056 · 36ac363c-cbfa-49b5-82bd-e94eef42531b | oliveira et al 2024 reliability of the serial reaction time task if at first you don t succeed try try try again | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 93／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB057 · 37e2e451-3d86-49f7-9ab6-c8963fe0c7c9 | The Validity and Reliability Study of the Working Memory Rating Scale in Early Childhood[#989031] 1949467 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 106／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB058 · 38c7a993-658d-4b3d-bddf-0405a00401a7 | British J of Psychology 2026 Song The developmental trajectories of working memory updating from early childhood to | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 95／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB059 · 3904dd55-abfa-4251-bf69-6744322d2882 | Reaction Time Variability in Children With ADHD Symptoms and or Dyslexia | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 52／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB060 · 3aef7fef-bf13-419e-9c1a-904dd4cd2e89 | Rakoczy Young CogDev 1552953 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 25／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB061 · 3af30b38-8f75-4697-8296-79fe5c2c2468 | nihms16819 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB062 · 3b0ab385-4ed9-40e2-8885-d0a4051e77a5 | VanSchooten2019 CatchTheRuler ConcurrentValidityAnd | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 30／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB063 · 3d626a9a-bce2-402b-9813-9ff16f630dc8 | medi 97 e11678 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 24／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB064 · 417203b5-bc9f-4263-98b0-bb9213b260a5 | nihms689860 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 41／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB065 · 42211f68-4b1f-4c3e-81e3-e6de65ea6a7d | Executive function and verbal self regul | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 59／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB066 · 42224842-5c20-496d-b736-feb809ca711e | nihms 688234 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB067 · 423e5579-c644-413f-bbad-fccb72812a46 | Practice effects in the developing brain A 2012 Developmental Cognitive Neu | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB068 · 425568eb-2284-469d-860d-d8dbda6051ca | vandervenetal2013visuospatialWMleaind | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 49／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB069 · 4277a5d1-8b94-43b9-ac5d-9bd7288054d3 | The Diagnostic Utility of Executive Func | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 29／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB070 · 431d8c6b-3c5d-42e7-a2a2-d1cf6f4c1130 | Perspective taking and cognitive flexibi | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 34／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB071 · 43456b99-0d3f-4e15-8b58-c8a55cb37c17 | nihms 93801 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 46／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB072 · 4598ecce-8112-44c8-86de-804df18a4098 | fpsyg 11 00281 | 未填／未填／未填／未填 | 06_LB_規則序列與規劃 · LB · rule_sequence_planning | 35／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB073 · 471ae36a-4f9c-467c-b982-347ff5ebaa03 | LiWei.DevelopmentalTrajectoryofRuleDetection.pdf15620056 | 未填／未填／未填／未填 | 06_LB_規則序列與規劃 · LB · rule_sequence_planning | 30／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB074 · 4797a151-d606-48d8-863b-77143c791406 | s10802 008 9235 7 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 40／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB075 · 47a2e5a6-4006-4380-90ca-21b17a7f1db1 | Eskandari%2C%20Jansari%20%26%20Bagheri Persian%20version%20JEFc | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 49／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB076 · 48f232e5-6047-4549-b7bb-de02551fcde7 | s40817 019 00070 6 | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 47／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB077 · 4b6fb581-6d70-4c6f-805e-6353bec57ba4 | srep14200 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 38／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB078 · 4bc06e63-2a2f-4eee-be87-a32dd174fcfd | Changes in the capacity of visual working memory in 5 to 10 year olds 2006 | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 22／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB079 · 4bf5435a-12ac-4d6e-9a1b-10620c7e5dbd | A Reevaluation of Working Memory Capacit | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 65／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB080 · 4d5e8ba5-805a-4be0-8bcc-4ed2e0712331 | Executive Function Measures for Children | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 29／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB081 · 4dc5a105-a0ff-41b2-b9d6-18fdf1f863fc | COGDEVPicturesuperiorityeffect | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 29／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB082 · 51cc2f3b-1552-4109-aae4-b1836f3c159c | Bialystok Martin 20041 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB083 · 51e3f4a0-ea5e-482c-970b-7dc185b57038 | BF03197067 | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 39／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB084 · 52212f99-df18-4717-aab6-06e5c7d35060 | jsr article p828 | 未填／未填／未填／未填 | 01_SRT_反應時間與處理速度 · SRT · reaction_time_processing_speed | 14／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB085 · 5323c4c2-1b8f-4103-95f0-c92aa240dd10 | On the stability of instability Optimisi | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 28／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB086 · 56bcb622-e9f1-48b7-9bd7-49bbeb9ed4e9 | 2016 31176 001 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 108／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB087 · 586ce1dd-f95c-42e9-bee9-0b47c5d218cb | s42113 020 00074 y | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 58／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB088 · 596319b0-7cfd-49e2-9fa6-f670d2d2ed85 | Evidence of Developmental Differences in | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 47／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB089 · 59cb5ee1-45ee-4131-936e-96c84f20ff06 | 10.26650 SP2022 1138580 2517928 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 50／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB090 · 5a0d5676-c0d0-4d9b-a5e2-b9c0d6981dc1 | nihms746341 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 41／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB091 · 5a445e81-cf4f-4c48-a700-7203a7c56f5e | 21097 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB092 · 5b4770e8-62a3-4aad-ba72-f5ed4003ce48 | acp 13 177 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 43／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB093 · 5c1b4a86-c131-42e5-b03f-527b6fbee85f | i1062 6050 46 4 409 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 23／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB094 · 5c7cf3aa-a231-4e2d-a504-ee61c1841f1f | EJ1052008 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 31／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB095 · 5c8ea9ee-00bb-46b4-b563-20c731182516 | 2008 ardila evolutionary origen executive functions | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 44／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB096 · 5f274470-075f-4424-89e5-5ced616177a8 | 2019 18463 001 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 65／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB097 · 601f9dfd-585e-4c6d-8662-f9c0e9514d40 | IsquithRothGioia2013ContributionsofRatingScalestoAssessmentofEF | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 34／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB098 · 6091be79-ba3c-414b-84dc-bf6a3cacf702 | jssm 13 145 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 23／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB099 · 612d49cd-b2c4-490d-a710-37653ab343ef | cochetal05 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 60／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB100 · 6343b0ea-a0ef-435b-a8da-0d59c8c92945 | fpsyg 15 1280739 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 43／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB101 · 637ffa21-6261-49f1-82b1-4efbf4d7def5 | Development of planning in 4 to 10 year | 未填／未填／未填／未填 | 06_LB_規則序列與規劃 · LB · rule_sequence_planning | 48／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB102 · 64397460-8f92-45f5-bc7b-6ff39d5f5efe | Alloway JECP04 | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 50／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB103 · 6676a2db-92a9-42c7-a1d5-830b5e8b41ce | fpsyg 08 01040 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 28／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB104 · 66aeb62a-bf30-40f4-b9de-7967a2e118f6 | Allowayetal08 LEAID3 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 25／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB105 · 678f7acd-fbf5-403b-b8cd-59a9099ffe8a | 2016 18387 001 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 59／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB106 · 69fbb900-07c9-4de0-aaca-400a43f8dec7 | nihms 9706 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 87／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB107 · 6b3e7d14-3c41-4d6b-93d4-1a427abec83f | Develop Med Child Neuro 2007 Schouten Set%E2%80%90shifting in healthy children and in children with idiopathic or cryptogenic | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 26／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB108 · 6b9bb4a8-dd63-4e1c-bc43-6d4d99ec9f8b | The Effects of Feedback on Perseverative | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 27／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB109 · 6cb3448f-c6f7-4aae-9d57-1e26ddd3a33a | nihms 611266 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 42／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB110 · 7124cd7f-a071-4dac-befc-a5d956501f8b | fnhum 14 561223 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 51／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB111 · 720defb6-474f-4530-8bb2-b4ee94bb1b10 | Selective attention event related potent | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 34／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB112 · 7310cdee-6290-4109-9595-52657c6f0cf4 | Developmental changes in picture recogni | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 30／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB113 · 737f94f2-8b1c-4c80-85cc-16e91fc06cb2 | AssessingaRemedialInterventionProgrammeinDevelopingthePlanningSkillsofGrade4and5Learners FINAL | 未填／未填／未填／未填 | 06_LB_規則序列與規劃 · LB · rule_sequence_planning | 38／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB114 · 751cb562-b659-43f7-9152-c814cb548518 | 8647.full | 未填／未填／未填／未填 | 09_神經機制與其他延伸 · COMMON · neural_mechanism_extended_topic | 25／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB115 · 75385b5e-86cd-448f-8fd3-4811a6cdb37c | nihms291748 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 49／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB116 · 75c66800-e9c8-4d3f-92a3-d0997f6095b7 | Orienting Attention Within Visual Short | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB117 · 78a53142-7365-4823-bcd0-0626bf73cac1 | 01 Gapin jsep 10 0018 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 26／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB118 · 794094f6-a8b9-4f05-8b3f-9c975862851d | 1806 9282 ramb 65 05 0618 | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 24／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB119 · 7aa13844-9241-4c32-b9db-e3357ba1e107 | Alloway CD06 | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 61／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB120 · 7b46367b-27a1-4e40-9048-8d3f03023e88 | s13423 024 02597 y | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 68／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB121 · 7b979b6a-2e5e-4afe-957b-19a2f8314f7e | THE DEVELOPMENT OF EXECUTIVE FUNCTION IN | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 238／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB122 · 7be6679a-e256-4823-b4b8-faa5e4c6349c | djt068 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 8／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB123 · 7c3fb88c-e8bc-4456-858a-e1801b24f1a2 | Childrencannotignorewhattheyhear | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 45／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB124 · 7d2a3f39-53b3-4178-900d-6fdf36dbf1c5 | Methylphenidate improves working memory | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 48／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB125 · 7d6e16f0-3c0d-49e5-b618-b95230b1653e | BioMed Research International 2019 Lo The Effect of Judo Training on Set%E2%80%90Shifting in School Children | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 26／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB126 · 80db240e-fe19-4c96-8dc1-64de6dca9836 | fphar 16 1588284 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 49／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB127 · 80e5ef54-15d4-4f6d-a9d9-73d47bafe4bc | EJ1350507 | 未填／未填／未填／未填 | 01_SRT_反應時間與處理速度 · SRT · reaction_time_processing_speed | 50／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB128 · 83836fe8-cc32-44cf-8afb-3972f61807be | The%20assessment%20of%20executive%20functioning%20in%20children | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 56／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB129 · 847ff6b7-1726-4ad0-a129-a6042b6b272a | nihms362623 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB130 · 851798b8-9c35-42a4-bcb2-f18ee894a6e3 | Sanders Audat 3 5 Neuropsy 2006 v4wny4 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 49／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB131 · 86cdce4a-6ac2-484d-8a82-b03162c65433 | the assessment of verbal and visuospatial working memory | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 49／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB132 · 88c0d574-7ecb-4bf4-bbff-3c074513e249 | 01 memisevic | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 24／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB133 · 8a046c4c-bf34-4adb-8ce7-7e37ca7f4932 | Effects of age reminders and task diffic | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 41／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB134 · 8b57acc7-8b9c-4b49-8749-823e2407ad6c | fpsyg 17 1713652 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 20／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB135 · 8d6beb24-e781-4c15-aed0-df3189fde4ac | Reliability and validity of the revised Gibson Test of Cognitive Skills a computer based test battery for assessing cognition across the lifespan | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 33／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB136 · 8d7b47c4-4ee2-47c0-a155-42a63b7af94e | 1471 2202 9 82 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 74／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB137 · 8fd94097-8795-49e6-a2d4-cff8aad4a3ba | s13428 022 02038 5 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 55／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB138 · 92c222e7-245a-4be8-9f99-081d7957eedb | Differential effects of social and non s | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 43／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB139 · 941ebb40-3491-49c3-9805-adec08fde93c | PalmerPfordresher2003PsychRev | 未填／未填／未填／未填 | 06_LB_規則序列與規劃 · LB · rule_sequence_planning | 3／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB140 · 94ae7207-8b12-4446-aac7-46b948768d57 | nihms801037 | 未填／未填／未填／未填 | 09_神經機制與其他延伸 · COMMON · neural_mechanism_extended_topic | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB141 · 94fb818c-99da-4da5-a151-d7241091a57e | Orbitofrontal cortex related executive f | 未填／未填／未填／未填 | 09_神經機制與其他延伸 · COMMON · neural_mechanism_extended_topic | 43／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB142 · 95cb4a88-bf90-4dd1-8837-43299f8efd29 | s13428 010 0024 1 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 31／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB143 · 99784e21-7303-4f63-b326-25fec8a35939 | Maturation of brain function associated | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 29／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB144 · 9aaaba9e-f5c0-4718-92e8-6cd809a04d54 | s41598 021 90560 5 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 44／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB145 · 9d6445f7-87cb-4fac-8aae-fdd1c4e47b79 | Develop Med Child Neuro 2007 Largo Neuromotor development from 5 to 18 years Part 1 timed performance | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 28／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB146 · 9decc337-c534-4d88-b11e-0f9c1baff827 | Executive Functions 2013 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 95／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB147 · 9ec47254-4c0d-4506-ae33-fb2aff55fbc9 | Executive functions and inhibitory contr | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 55／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB148 · 9ed45d42-4645-4897-86ef-e0238d9ffb76 | rsos.221542 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 59／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB149 · a07d110f-508b-40fc-90ed-eda86d1629b3 | Executive functions 2019 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 85／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB150 · a09674a9-010b-4758-a038-2034f81e2135 | 2022 44608 001 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 60／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB151 · a0e942c3-599a-44d2-937f-8658357cc3ce | An envisioned bridge Schooling as a neurocognit 2012 Developmental Cognitiv | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 56／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB152 · a146cb5a-d8bc-4d91-bd53-484321c0ad7c | Heritability of Response Inhibition in C | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 39／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB153 · a20bc1ed-c3c8-44eb-a37f-288fc105e05f | ajol file journals 242 articles 241136 submission proof 241136 2881 580481 1 10 20230208 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 31／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB154 · a24d2a3f-4218-4795-84a5-b6c1af99bb29 | Learn. Mem. 2003 Vuontela 74 81 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 28／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB155 · a294b7f2-5602-4f61-9cf0-6147de701f1e | Infant and Child Development How Specifi | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 51／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB156 · a5c25393-0b9a-4f0e-9e8f-26bfe017a5b0 | qt2pr4v5z1 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 46／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB157 · a66eaf8f-f703-4adb-a8d5-7270c64e4429 | Early adversity and neural correlates of executive f 2012 Developmental Cogn | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 41／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB158 · aa5efa79-7863-4193-92c0-fa7f8a5f71d3 | Voigt et al 2014 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 53／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB159 · ab3c053a-f7ef-4fc2-b0ab-bb8c4cd17eaa | nihms230971 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 76／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB160 · aba3f7c6-222a-4226-8e76-2e623ecb52c3 | Differentiating preschoolers sequential | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 30／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB161 · ad50c173-d0af-4e80-9813-414290ca15a8 | 2015 28407 001 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 71／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB162 · ade04a94-9ded-45c5-a95f-b8d2ef54522f | Preler LEAIND13 | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 36／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB163 · b0b17031-3242-4877-9dca-10f07cd364c4 | nihms646943 | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 117／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB164 · b22cc7de-91ee-4907-b1ac-a778ae72b507 | Neural development of selective attentio | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 55／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB165 · b2f1a124-c977-4141-b34a-4daf959500c9 | 000327 implicit sequence learning in children | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 54／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB166 · b4a97d5a-9420-489f-8239-49b1260eda7e | Tsuchida2005b | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 18／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB167 · b4ec4b82-538e-4322-b638-50e675fe936b | Gathercole, Pickering, Ambridge & Waring (2004) | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 48／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB168 · b539df47-6dd8-4914-99ff-5746a14e4bb6 | 1752763468410 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 56／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB169 · b5419bf2-dca2-448e-9344-5a31376e8c64 | fpsyg 06 00562 | 未填／未填／未填／未填 | 06_LB_規則序列與規劃 · LB · rule_sequence_planning | 32／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB170 · b803c35d-9dd2-46c4-b296-05d54a2b92fa | blankenship 1938 memory | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 52／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB171 · b853d2e1-045f-42bf-810e-636ee489393f | EJ1092502 | 未填／未填／未填／未填 | 06_LB_規則序列與規劃 · LB · rule_sequence_planning | 13／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB172 · b9683e04-9c4f-40d1-9647-da00a138885c | file02 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 39／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB173 · bb9b8993-ddd4-41c3-abc6-39b6229befef | s41809 020 00056 3 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 67／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB174 · bbd242d5-ed78-4b00-a30b-2b57cc174c51 | ED611705 | 未填／未填／未填／未填 | 01_SRT_反應時間與處理速度 · SRT · reaction_time_processing_speed | 23／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB175 · bd154d29-ce78-4ddf-91bd-1d991356060e | DevPsychology2010 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 66／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB176 · bfef3304-489f-49be-9ea3-d5666d4ab9db | journal.pone.0223160 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 51／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB177 · c038b30d-0566-4701-818f-5e1645a83a6a | primary review 2 1a report cognitive development learning 071214 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 88／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB178 · c2048351-c748-4717-8f1c-64b23ebf2a35 | nihms732247 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 97／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB179 · c23b42a2-9816-4962-9aeb-247f2f77cda1 | The two component model of memory development and i 2012 Developmental Cogn | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 45／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB180 · c3996373-edb3-4bef-8e53-a3f148848847 | nihms 994448 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 57／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB181 · c4f98c5c-05c6-43f0-ba6c-6768d32f56a6 | nihms 638228 | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 42／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB182 · c58b746c-2f09-449c-969a-91413a69ecfd | Relationships among processing speed wor | 未填／未填／未填／未填 | 01_SRT_反應時間與處理速度 · SRT · reaction_time_processing_speed | 89／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB183 · c60f9acb-3297-48a1-976a-d7587e57b759 | LechugaPelegrinaPelaezMartn PugaJusticia2014 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 51／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB184 · c6278b73-72e6-454f-87f0-09cde9330dc1 | The contribution of inhibitory control to preschoo | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 45／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB185 · c6918566-759c-4203-b585-3e502f44e54d | fpsyg 12 692228 | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 41／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB186 · c694a43b-e0d4-4265-aa96-9ba58325a5b9 | DAnguilli etAl SESandERP Neuropsyc2008 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 33／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB187 · c6c11d71-2721-4d7b-8c93-283dfbaa655f | 2023inpact091 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 7／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB188 · c793035d-6cb1-4e2a-a89d-9dd873999e5b | desc.13254 | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 68／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB189 · c886b4c5-ed98-4f75-95c1-9269c647f908 | fpsyg 07 01169 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 35／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB190 · c96d3487-d50b-4f85-951f-00a0fa80faee | Counting on Working Memory When Learning | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 61／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB191 · c9fb175d-d000-4c1f-8e1c-03c9575bd7d9 | The serial use of child neurocognitive t | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 35／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB192 · ca41b046-20fb-4acd-8766-dcfa73e0e718 | Differences in neural activation between preterm and full 2012 Developmental | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 56／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB193 · ca685f90-88e5-44b0-980f-0d37ec066690 | jn.00087.2018 | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 79／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB194 · ca7eda3b-7af1-4ea9-b902-9e35f0121644 | LAttout dvlptalpsy final 2013 2444 RRR | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 73／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB195 · caf55fc1-67f1-4179-abf0-4107f44f399d | 2014 Injoque Ricle Barreyro Calero Burin Tower of London | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 26／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB196 · cb2d7f94-87e6-4028-819c-c92dcb221693 | Cytomegalovirus infection in day care ce | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 26／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB197 · cdacf597-8bf3-4b62-b96e-78ce133f353a | nihms 1679218 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 23／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB198 · ce2e9ff6-be46-4486-a550-35906dcf3345 | Thomas AAM | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 58／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB199 · cf1b33e6-2c21-4635-a0bb-9692e7e15f49 | Executive functions and processing speed in children with mild to borderline intellectual disabilities and externalizing behavior problems | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 59／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB200 · d1212e9f-0c22-4004-bc39-2c7348e78cf3 | The Role of Negative Priming In Preschoo | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 65／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB201 · d3607283-8df4-42e0-bb0e-15fc1307ef04 | Editorial Board 2012 Developmental Cognitive Neuroscience | 未填／未填／未填／未填 | 09_神經機制與其他延伸 · COMMON · neural_mechanism_extended_topic | 3／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB202 · d3fb4a0c-efc3-4b52-9733-97cb6de5b5b0 | alfers et al 2024 assessing the speed accuracy tradeoff in psychological testing using experimental manipulations | 未填／未填／未填／未填 | 01_SRT_反應時間與處理速度 · SRT · reaction_time_processing_speed | 60／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB203 · d43eb1b5-77a5-4585-8175-642880723de9 | nihms831076 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 48／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB204 · d4dc5571-6d84-4443-80d5-32fee68b741a | fnins 08 00150 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 88／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB205 · d5584af7-3536-4a05-a24d-7427eef23e47 | Attentional set shifting and social abil | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 37／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB206 · d5ca5de1-b964-446d-9dd1-783dbe99bc5c | nihms426799 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 39／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB207 · d779c92d-c318-4900-a0be-bdaca5478f01 | Neural circuitry associated with two different ap 2012 Developmental Cogniti | 未填／未填／未填／未填 | 09_神經機制與其他延伸 · COMMON · neural_mechanism_extended_topic | 60／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB208 · d77dec7c-45b0-421b-97c7-f18d104af2fe | s00221 025 07005 y | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 66／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB209 · d81baf03-b4ad-4511-8d12-ed9a795b8f70 | nihms 1733563 | 未填／未填／未填／未填 | 01_SRT_反應時間與處理速度 · SRT · reaction_time_processing_speed | 47／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB210 · d8c4466d-a63c-4ab8-a2c7-9c3379c517e3 | nihms591586 | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 36／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB211 · d9db8d22-68fb-44a6-9473-a5c36b2f2f09 | N2 amplitude as a neural marker of executive function in y 2012 Developmenta | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 37／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB212 · de99ecb6-cec0-44f1-ac3b-55d3ed7c71ce | Borella deribaupierre Lerarning WM comprehension children IndividualDifferences 2014 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 34／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB213 · dfc60569-d1f6-4942-abec-004ec9c8412f | Neural indicators of error processing an | 未填／未填／未填／未填 | 09_神經機制與其他延伸 · COMMON · neural_mechanism_extended_topic | 35／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB214 · e08cde6b-dcc9-48c3-b9ea-88f4f5fadfca | Spatial reconstruction following virtual | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 36／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB215 · e0e1395e-b576-4bf3-a0f6-32b05a33e1bd | Weak task related modulation and stimulus representation 2012 Developmental | 未填／未填／未填／未填 | 06_LB_規則序列與規劃 · LB · rule_sequence_planning | 56／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB216 · e3a5dbaf-8bc5-48a5-9377-dfbb2bfa78b8 | nihms876064 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 66／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB217 · e43c0439-509c-48ea-a532-f82b18ca1bd4 | nihms455265 | 未填／未填／未填／未填 | 01_SRT_反應時間與處理速度 · SRT · reaction_time_processing_speed | 40／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB218 · e4fdbdfb-1c35-43f7-af14-e543a19686bc | nihms206827 | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 47／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB219 · e6d52415-fd4a-4f9f-978b-179cca2be8be | Dibbets Jolles 2006 The Switch Task for Children Measuring mental flexibility in young children | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 31／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB220 · e984c6c0-de68-448f-8ee4-9b571fc92b8c | Early math achievement and functional connectivit 2012 Developmental Cogniti | 未填／未填／未填／未填 | 09_神經機制與其他延伸 · COMMON · neural_mechanism_extended_topic | 50／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB221 · e9a551d0-52a4-408a-a314-936bb6b7bfbe | bul bul0000311 | 未填／未填／未填／未填 | 00_共同理論_執行功能與兒童發展 · COMMON · executive_function_child_development | 75／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB222 · e9a73592-ea16-4d24-b4ad-390d88a4ddb0 | Impact of phonological processing skills on written 2012 Developmental Cogni | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 45／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB223 · ea6c48f2-fde1-459f-a102-95a972548454 | file | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 31／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB224 · ed1f18fc-b16f-4019-b5dd-968bfcc1169c | Berchetal.1998 CorsiBlock TappingTask | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 44／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB225 · edde1672-9ed9-40e4-914f-67a9d37d9770 | fpsyg 11 580329 | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 56／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB226 · ee4abd4e-7545-4409-9539-96503ad6c5c0 | Emotionalsetshifting | 未填／未填／未填／未填 | 05_DCCS_認知彈性與規則切換 · DCCS · cognitive_flexibility_task_switching | 42／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB227 · ef533ce1-d6ee-464c-8509-cb7c8b3de13b | szucsetal jocn.2009 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 44／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB228 · f01cb646-088f-4d58-b204-2cdb244cb35f | Developmental Science 2012 Burnett Heyes Development of visual working memory precision in childhood | 未填／未填／未填／未填 | 02_PM_視覺工作記憶 · PM · visual_working_memory | 41／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB229 · f4cd1db5-2d88-4709-9e17-8e8ba088ae1d | fpsyg 10 02910 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 21／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB230 · f5313b8f-e7f2-459c-a637-d8c50e0ce314 | Zelazo NP 06 | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 18／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB231 · f6e86a7b-fa1e-4d38-9ff9-98f20238aa4e | McCormackIJP1999 | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 51／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB232 · f818d8c7-0264-419c-b1c0-77849355c57f | children 11 00986 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 41／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB233 · f85f20e0-c0f5-4a5d-a028-d2bfc53c20ce | Berlin.Bohlin.2002 | 未填／未填／未填／未填 | 08_特殊族群與介入研究 · COMMON · special_population_intervention | 39／非空 | SPECIAL；requires_review=true／unknown證據；書目與全文待核 |
| KB234 · f86b92b8-1aba-47a0-b528-a86d52ac8f31 | vanDijckAbrahamseFias ANAS inpress | 未填／未填／未填／未填 | 03_CBT_序列與空間工作記憶 · CBT · sequence_spatial_working_memory | 30／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB235 · fa00ddae-b80b-473f-9c86-70212651ee30 | fpsyg 09 00582 | 未填／未填／未填／未填 | 01_SRT_反應時間與處理速度 · SRT · reaction_time_processing_speed | 17／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB236 · fbcd1460-5a47-4002-9b8f-7c8fca87fae5 | Assessment of reaction speed tests using the BlazePod system | 未填／未填／未填／未填 | 07_信效度_練習效應與測驗限制 · COMMON · reliability_validity_practice_effects_limitations | 31／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB237 · fe75dc87-43e6-479b-aa85-7d92d317fe3f | file03 | 未填／未填／未填／未填 | 04_ARI_選擇性注意與反應抑制 · ARI · selective_attention_response_inhibition | 43／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB238 · ff5979c6-81bc-4785-b22d-f11fee6b920a | 313 1158 1 PB | 未填／未填／未填／未填 | 01_SRT_反應時間與處理速度 · SRT · reaction_time_processing_speed | 16／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |
| KB239 · ffaac813-7f34-4680-b45e-ace1bad4cbb2 | Neuronal effects following working memory 2012 Developmental Cognitive Neuro | 未填／未填／未填／未填 | 06_LB_規則序列與規劃 · LB · rule_sequence_planning | 70／非空 | GENERAL；requires_review=true／unknown證據；書目與全文待核 |

<a id="c90"></a>
## 90. 附錄 A：程式碼索引

E 編號指向實際檔案、元件／函式與執行日行號。行號對應目前工作區，不強制套用未提交內容到 HEAD；相對連結可在 repo 閱讀，GitHub committed link 只適用已存在於該提交的內容。下列每筆同時標示呼叫責任與主要限制；完整模組／資產盤點接續。

| 證據ID／責任 | 實際檔案／執行日行號 | 函式／常數入口 | 狀態與驗證界線 |
|---|---|---|---|
| E01 路由與入口 | [src/App.js:158](../src/App.js#L158) | function App | 靜態確認；對應測試／部署限制見主文 |
| E01 路由與入口 | [src/components/ProtectedRoute.jsx:24](../src/components/ProtectedRoute.jsx#L24) | function ProtectedRoute | 靜態確認；對應測試／部署限制見主文 |
| E01 路由與入口 | [src/config/featureFlags.js:3](../src/config/featureFlags.js#L3) | SHOW_AVATAR_ROOM | 靜態確認；對應測試／部署限制見主文 |
| E02 正式地圖與解鎖 | [src/pages/TestMapPage.jsx:396](../src/pages/TestMapPage.jsx#L396) | gamesWithStatus | 靜態確認；對應測試／部署限制見主文 |
| E03 訓練地圖／推薦／熊掌 | [src/pages/GameMenuPage.jsx:1051](../src/pages/GameMenuPage.jsx#L1051) | stageStateMap | 靜態確認；對應測試／部署限制見主文 |
| E04 SRT正式／訓練規格 | [src/utils/srtProtocol.js:3](../src/utils/srtProtocol.js#L3) | SRT_TEST_PROTOCOL_VERSION | 靜態確認；對應測試／部署限制見主文 |
| E04 SRT正式／訓練規格 | [src/pages/TestPage_SRT.jsx:50](../src/pages/TestPage_SRT.jsx#L50) | function Test | 靜態確認；對應測試／部署限制見主文 |
| E04 SRT正式／訓練規格 | [src/pages/TrainingPage_SRT.jsx:1](../src/pages/TrainingPage_SRT.jsx#L1) | file entry | 靜態確認；對應測試／部署限制見主文 |
| E04 SRT正式／訓練規格 | [src/config/srtAssessmentConfig.js:45](../src/config/srtAssessmentConfig.js#L45) | SRT_ASSESSMENT | 靜態確認；對應測試／部署限制見主文 |
| E04 SRT正式／訓練規格 | [src/config/srtTouchFeedback.js:3](../src/config/srtTouchFeedback.js#L3) | SRT_ | 靜態確認；對應測試／部署限制見主文 |
| E05 PM頁面／protocol | [src/pages/TestPage_PM.jsx:72](../src/pages/TestPage_PM.jsx#L72) | function | 靜態確認；對應測試／部署限制見主文 |
| E05 PM頁面／protocol | [src/pages/TrainingPage_PM.jsx:261](../src/pages/TrainingPage_PM.jsx#L261) | function | 靜態確認；對應測試／部署限制見主文 |
| E05 PM頁面／protocol | [src/utils/pmProtocol.js:7](../src/utils/pmProtocol.js#L7) | PM_TRAINING_CONFIG | 靜態確認；對應測試／部署限制見主文 |
| E05 PM頁面／protocol | [src/config/pmStimulusConfig.js:5](../src/config/pmStimulusConfig.js#L5) | PM_ | 靜態確認；對應測試／部署限制見主文 |
| E05 PM頁面／protocol | [src/components/PMScatterBoard.jsx:4](../src/components/PMScatterBoard.jsx#L4) | function | 靜態確認；對應測試／部署限制見主文 |
| E06 CBT頁面／protocol | [src/pages/TestPage_CBT.jsx:41](../src/pages/TestPage_CBT.jsx#L41) | SHOW_SPEED | 靜態確認；對應測試／部署限制見主文 |
| E06 CBT頁面／protocol | [src/pages/TrainingPage_CBT.jsx:13](../src/pages/TrainingPage_CBT.jsx#L13) | endingVideo | 靜態確認；對應測試／部署限制見主文 |
| E06 CBT頁面／protocol | [src/utils/cbtProtocol.js:27](../src/utils/cbtProtocol.js#L27) | CBT_TRAINING_CONFIG | 靜態確認；對應測試／部署限制見主文 |
| E07 DCCS正式與訓練 | [src/pages/TestPage_DCCS.jsx:358](../src/pages/TestPage_DCCS.jsx#L358) | buildDccsTrialSets | 靜態確認；對應測試／部署限制見主文 |
| E07 DCCS正式與訓練 | [src/pages/TrainingPage_DCCS.jsx:324](../src/pages/TrainingPage_DCCS.jsx#L324) | function | 靜態確認；對應測試／部署限制見主文 |
| E07 DCCS正式與訓練 | [src/utils/dccsTrainingProtocol.js:17](../src/utils/dccsTrainingProtocol.js#L17) | DCCS_TRAINING_CONFIG | 靜態確認；對應測試／部署限制見主文 |
| E07 DCCS正式與訓練 | [src/config/dccsAssessmentVersions.js:47](../src/config/dccsAssessmentVersions.js#L47) | DCCS_ASSESSMENT_VERSIONS | 靜態確認；對應測試／部署限制見主文 |
| E07 DCCS正式與訓練 | [src/utils/dccsCardUtils.js:43](../src/utils/dccsCardUtils.js#L43) | pickDiverseDccsCards | 靜態確認；對應測試／部署限制見主文 |
| E08 ARI頁面／protocol | [src/pages/TestPage_ARI.jsx:60](../src/pages/TestPage_ARI.jsx#L60) | function | 靜態確認；對應測試／部署限制見主文 |
| E08 ARI頁面／protocol | [src/pages/TrainingPage_ARI.jsx:71](../src/pages/TrainingPage_ARI.jsx#L71) | function | 靜態確認；對應測試／部署限制見主文 |
| E08 ARI頁面／protocol | [src/utils/ariProtocol.js:4](../src/utils/ariProtocol.js#L4) | ARI_TRAINING_CONFIG | 靜態確認；對應測試／部署限制見主文 |
| E08 ARI頁面／protocol | [src/config/ariAssessmentConfig.js:42](../src/config/ariAssessmentConfig.js#L42) | ARI_ASSESSMENT | 靜態確認；對應測試／部署限制見主文 |
| E09 LB頁面／protocol | [src/pages/TestPage_LB.jsx:78](../src/pages/TestPage_LB.jsx#L78) | function | 靜態確認；對應測試／部署限制見主文 |
| E09 LB頁面／protocol | [src/pages/TrainingPage_LB.jsx:137](../src/pages/TrainingPage_LB.jsx#L137) | function | 靜態確認；對應測試／部署限制見主文 |
| E09 LB頁面／protocol | [src/utils/lbProtocol.js:28](../src/utils/lbProtocol.js#L28) | LB_TRAINING_CONFIG | 靜態確認；對應測試／部署限制見主文 |
| E09 LB頁面／protocol | [src/config/lbAssessmentConfig.js:1](../src/config/lbAssessmentConfig.js#L1) | LB_ | 靜態確認；對應測試／部署限制見主文 |
| E10 Attempt與結果保存 | [src/utils/resultManager.js:470](../src/utils/resultManager.js#L470) | saveUnifiedResult | 靜態確認；對應測試／部署限制見主文 |
| E10 Attempt與結果保存 | [src/utils/useTestAttempt.js:20](../src/utils/useTestAttempt.js#L20) | createTestAttempt | 靜態確認；對應測試／部署限制見主文 |
| E10 Attempt與結果保存 | [src/utils/useAttemptLifecycle.js:5](../src/utils/useAttemptLifecycle.js#L5) | function | 靜態確認；對應測試／部署限制見主文 |
| E10 Attempt與結果保存 | [src/utils/useResultAcquisitionIdentity.js:9](../src/utils/useResultAcquisitionIdentity.js#L9) | function | 靜態確認；對應測試／部署限制見主文 |
| E11 IDB與隔離runtime | [src/utils/resultStore.js:75](../src/utils/resultStore.js#L75) | commitResultRows | 靜態確認；對應測試／部署限制見主文 |
| E11 IDB與隔離runtime | [src/utils/resultStorageRuntime.js:27](../src/utils/resultStorageRuntime.js#L27) | function | 靜態確認；對應測試／部署限制見主文 |
| E12 補傳／重試／狀態 | [src/utils/resultSync.js:516](../src/utils/resultSync.js#L516) | flushResultOutbox | 靜態確認；對應測試／部署限制見主文 |
| E12 補傳／重試／狀態 | [src/utils/syncRetryPolicy.js:14](../src/utils/syncRetryPolicy.js#L14) | planSyncRetry | 靜態確認；對應測試／部署限制見主文 |
| E12 補傳／重試／狀態 | [src/components/ResultSyncStatus.jsx:5](../src/components/ResultSyncStatus.jsx#L5) | function | 靜態確認；對應測試／部署限制見主文 |
| E13 新版成就資格與保存 | [src/utils/achievementProtocol.js:54](../src/utils/achievementProtocol.js#L54) | evaluateAchievementResult | 靜態確認；對應測試／部署限制見主文 |
| E13 新版成就資格與保存 | [src/utils/useTrainingAchievementAssignment.js:5](../src/utils/useTrainingAchievementAssignment.js#L5) | createTrainingAchievementAssignment | 靜態確認；對應測試／部署限制見主文 |
| E14 舊成就與顯示 | [src/pages/Achievement.jsx:63](../src/pages/Achievement.jsx#L63) | LEGACY_ACHIEVEMENTS | 靜態確認；對應測試／部署限制見主文 |
| E14 舊成就與顯示 | [src/utils/achievementAssets.js:3](../src/utils/achievementAssets.js#L3) | export | 靜態確認；對應測試／部署限制見主文 |
| E15 帽子活動 | [src/pages/HatStickerGamePage.jsx:161](../src/pages/HatStickerGamePage.jsx#L161) | function HatStickerGamePage | 靜態確認；對應測試／部署限制見主文 |
| E16 帽子排程（未接入） | [src/utils/hatRewardScheduler.js:19](../src/utils/hatRewardScheduler.js#L19) | MIN_TRIGGER_INTERVAL | Partial／無正式import |
| E17 UCB政策與action邊界 | [src/analytics/recommendation/policies/UCBPolicy.js:3](../src/analytics/recommendation/policies/UCBPolicy.js#L3) | class UCBPolicy | 靜態確認；對應測試／部署限制見主文 |
| E17 UCB政策與action邊界 | [src/analytics/recommendation/actions.js:10](../src/analytics/recommendation/actions.js#L10) | allowedActionBoundary | 靜態確認；對應測試／部署限制見主文 |
| E17 UCB政策與action邊界 | [src/analytics/recommendation/engine.js:6](../src/analytics/recommendation/engine.js#L6) | makeRecommendation | 靜態確認；對應測試／部署限制見主文 |
| E18 線上推薦與一次outcome | [src/analytics/recommendation/onlineRecommendation.js:124](../src/analytics/recommendation/onlineRecommendation.js#L124) | createOnlineRecommendation | 靜態確認；對應測試／部署限制見主文 |
| E18 線上推薦與一次outcome | [src/analytics/recommendation/decisionLog.js:15](../src/analytics/recommendation/decisionLog.js#L15) | persistRecommendationOutcome | 靜態確認；對應測試／部署限制見主文 |
| E19 Reward版本 | [src/analytics/recommendation/rewards.js:6](../src/analytics/recommendation/rewards.js#L6) | calculateReward | 靜態確認；對應測試／部署限制見主文 |
| E20 RAG retrieval／prompt／citation | [src/api/clinical-assistant.mjs:58](../src/api/clinical-assistant.mjs#L58) | MAX_RAG_DOCUMENTS | 靜態確認；對應測試／部署限制見主文 |
| E21 PDF匯入與embedding | [scripts/import-knowledge-base.mjs:135](../scripts/import-knowledge-base.mjs#L135) | CHUNK | 靜態確認；對應測試／部署限制見主文 |
| E22 RAG Schema／RLS／向量索引 | [supabase/rebuild/05_CREATE_CLINICAL_RAG.sql:9](../supabase/rebuild/05_CREATE_CLINICAL_RAG.sql#L9) | create table | 靜態確認；對應測試／部署限制見主文 |
| E23 Express路由 | [src/api/server.mjs:52](../src/api/server.mjs#L52) | app.get | 靜態確認；對應測試／部署限制見主文 |
| E24 所有權／DB／行為同步 | [src/lib/database.js:1](../src/lib/database.js#L1) | file entry | 靜態確認；對應測試／部署限制見主文 |
| E24 所有權／DB／行為同步 | [src/lib/accessVerification.js:12](../src/lib/accessVerification.js#L12) | function | 靜態確認；對應測試／部署限制見主文 |
| E24 所有權／DB／行為同步 | [src/lib/supabaseClient.js:1](../src/lib/supabaseClient.js#L1) | createClient | 靜態確認；對應測試／部署限制見主文 |
| E24 所有權／DB／行為同步 | [src/lib/behavioralSync.js:243](../src/lib/behavioralSync.js#L243) | syncGameResult | 靜態確認；對應測試／部署限制見主文 |
| E24 所有權／DB／行為同步 | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:7](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L7) | create table | 靜態確認；對應測試／部署限制見主文 |
| E24 所有權／DB／行為同步 | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:5](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L5) | create table | 靜態確認；對應測試／部署限制見主文 |
| E25 canonical資料與feature | [src/analytics/trials/buildBehavioralHierarchy.js:11](../src/analytics/trials/buildBehavioralHierarchy.js#L11) | export | 靜態確認；對應測試／部署限制見主文 |
| E25 canonical資料與feature | [src/analytics/trials/validation.js:3](../src/analytics/trials/validation.js#L3) | export | 靜態確認；對應測試／部署限制見主文 |
| E25 canonical資料與feature | [src/analytics/features/pipeline.js:34](../src/analytics/features/pipeline.js#L34) | export | 靜態確認；對應測試／部署限制見主文 |
| E25 canonical資料與feature | [src/analytics/features/generalFeatures.js:58](../src/analytics/features/generalFeatures.js#L58) | export | 靜態確認；對應測試／部署限制見主文 |
| E26 統計與多重比較 | [src/analytics/statistics/analysisPipeline.js:13](../src/analytics/statistics/analysisPipeline.js#L13) | export | 靜態確認；對應測試／部署限制見主文 |
| E26 統計與多重比較 | [src/analytics/statistics/groupComparisons.js:142](../src/analytics/statistics/groupComparisons.js#L142) | export | 靜態確認；對應測試／部署限制見主文 |
| E26 統計與多重比較 | [src/analytics/statistics/multipleComparison.js:1](../src/analytics/statistics/multipleComparison.js#L1) | export | 靜態確認；對應測試／部署限制見主文 |
| E26 統計與多重比較 | [src/analytics/statistics/correlations.js:19](../src/analytics/statistics/correlations.js#L19) | export | 靜態確認；對應測試／部署限制見主文 |
| E27 ML與分組防洩漏 | [src/analytics/ml/pipeline.js:41](../src/analytics/ml/pipeline.js#L41) | export | 靜態確認；對應測試／部署限制見主文 |
| E27 ML與分組防洩漏 | [src/analytics/ml/splitting.js:5](../src/analytics/ml/splitting.js#L5) | export | 靜態確認；對應測試／部署限制見主文 |
| E27 ML與分組防洩漏 | [src/analytics/ml/models.js:6](../src/analytics/ml/models.js#L6) | export | 靜態確認；對應測試／部署限制見主文 |
| E28 縱向與readiness | [src/analytics/longitudinal/pipeline.js:7](../src/analytics/longitudinal/pipeline.js#L7) | export | 靜態確認；對應測試／部署限制見主文 |
| E28 縱向與readiness | [src/analytics/longitudinal/modelReadiness.js:3](../src/analytics/longitudinal/modelReadiness.js#L3) | export | 靜態確認；對應測試／部署限制見主文 |
| E29 可解釋性 | [src/analytics/explainability/pipeline.js:7](../src/analytics/explainability/pipeline.js#L7) | export | 靜態確認；對應測試／部署限制見主文 |
| E29 可解釋性 | [src/analytics/explainability/individual.js:3](../src/analytics/explainability/individual.js#L3) | export | 靜態確認；對應測試／部署限制見主文 |
| E30 Pages部署 | [.github/workflows/deploy-pages.yml:1](../.github/workflows/deploy-pages.yml#L1) | name: | 靜態確認；對應測試／部署限制見主文 |
| E30 Pages部署 | [scripts/check-deployment.mjs:1](../scripts/check-deployment.mjs#L1) | deployment structure validation | 靜態確認；對應測試／部署限制見主文 |
| E31 訓練Stage繼承 | [src/utils/trainingStageProgress.js:19](../src/utils/trainingStageProgress.js#L19) | nextTrainingLevel | 靜態確認；對應測試／部署限制見主文 |
| E32 難度正規化 | [src/utils/trainingDifficulty.js:3](../src/utils/trainingDifficulty.js#L3) | export | 靜態確認；對應測試／部署限制見主文 |
| E32 難度正規化 | [src/ai/trainingProfileManager.js:1](../src/ai/trainingProfileManager.js#L1) | export | 靜態確認；對應測試／部署限制見主文 |
| E33 經濟與獎勵 | [src/utils/economyManager.js:2](../src/utils/economyManager.js#L2) | export | 靜態確認；對應測試／部署限制見主文 |
| E33 經濟與獎勵 | [src/utils/stickerManager.js:22](../src/utils/stickerManager.js#L22) | export | 靜態確認；對應測試／部署限制見主文 |
| E34 醫療完整性與更新 | [src/pages/ClinicianDashboard.jsx:72](../src/pages/ClinicianDashboard.jsx#L72) | function | 靜態確認；對應測試／部署限制見主文 |
| E34 醫療完整性與更新 | [src/lib/clinicalRecordIntegrity.js:21](../src/lib/clinicalRecordIntegrity.js#L21) | verifyClinicalCloudRecords | 靜態確認；對應測試／部署限制見主文 |
| E34 醫療完整性與更新 | [src/utils/recordDataIntegrity.js:2](../src/utils/recordDataIntegrity.js#L2) | recordDataIntegrity | 靜態確認；對應測試／部署限制見主文 |
| E34 醫療完整性與更新 | [src/utils/professionalMetrics.js:21](../src/utils/professionalMetrics.js#L21) | recordConditions | 靜態確認；對應測試／部署限制見主文 |
| E35 家長結果／設定／AI | [src/pages/ParentResultsPage.jsx:55](../src/pages/ParentResultsPage.jsx#L55) | function | 靜態確認；對應測試／部署限制見主文 |
| E35 家長結果／設定／AI | [src/pages/SettingsPage.jsx:43](../src/pages/SettingsPage.jsx#L43) | function | 靜態確認；對應測試／部署限制見主文 |
| E35 家長結果／設定／AI | [src/api/parent-assistant.mjs:4](../src/api/parent-assistant.mjs#L4) | PARENT_ASSISTANT_ROLES | 靜態確認；對應測試／部署限制見主文 |
| E36 去識別匯出 | [src/analytics/features/datasetBuilders.js:19](../src/analytics/features/datasetBuilders.js#L19) | export | 靜態確認；對應測試／部署限制見主文 |
| E36 去識別匯出 | [src/analytics/reproducibility/exportBundle.js:7](../src/analytics/reproducibility/exportBundle.js#L7) | export | 靜態確認；對應測試／部署限制見主文 |
| E37 ARI音訊與診斷 | [src/utils/ariAudioRuntime.js:3](../src/utils/ariAudioRuntime.js#L3) | export | 靜態確認；對應測試／部署限制見主文 |
| E37 ARI音訊與診斷 | [src/utils/ariAudioDiagnostics.js:27](../src/utils/ariAudioDiagnostics.js#L27) | export | 靜態確認；對應測試／部署限制見主文 |
| E38 SRT實際呈現與touch | [src/utils/srtAssessmentPresentation.js:3](../src/utils/srtAssessmentPresentation.js#L3) | export | 靜態確認；對應測試／部署限制見主文 |
| E38 SRT實際呈現與touch | [src/components/SrtTouchFeedback.jsx:6](../src/components/SrtTouchFeedback.jsx#L6) | function | 靜態確認；對應測試／部署限制見主文 |
| E38 SRT實際呈現與touch | [src/styles/SrtTouchFeedback.css:1](../src/styles/SrtTouchFeedback.css#L1) | file entry | 靜態確認；對應測試／部署限制見主文 |
| E39 驗證證據／規格差異 | [docs/p0-integrity-reliability.md:1](../docs/p0-integrity-reliability.md#L1) | file entry | 既有artifact；非本次重跑 |
| E39 驗證證據／規格差異 | [docs/srt-pilot-protocol.md:1](../docs/srt-pilot-protocol.md#L1) | file entry | 既有artifact；非本次重跑 |
| E39 驗證證據／規格差異 | [artifacts/p0-integrity/verification.json:1](../artifacts/p0-integrity/verification.json#L1) | file entry | 既有artifact；非本次重跑 |
| E39 驗證證據／規格差異 | [artifacts/srt-pilot/verification.json:1](../artifacts/srt-pilot/verification.json#L1) | file entry | 既有artifact；非本次重跑 |
| E40 SRT訓練決策 | [src/ai/srtTrainingAnalyzer.js:668](../src/ai/srtTrainingAnalyzer.js#L668) | recommendNextSrtDifficulty | 靜態確認；對應測試／部署限制見主文 |
| E41 PM訓練決策 | [src/ai/pmTrainingAnalyzer.js:82](../src/ai/pmTrainingAnalyzer.js#L82) | getDifficultyDecision | 靜態確認；對應測試／部署限制見主文 |
| E42 CBT訓練決策 | [src/ai/cbtTrainingAnalyzer.js:675](../src/ai/cbtTrainingAnalyzer.js#L675) | recommendCBTNextDifficulty | 靜態確認；對應測試／部署限制見主文 |
| E43 ARI訓練決策 | [src/ai/ariTrainingAnalyzer.js:1122](../src/ai/ariTrainingAnalyzer.js#L1122) | getDifficultyDirection | 靜態確認；對應測試／部署限制見主文 |
| E44 DCCS訓練決策 | [src/ai/dccsTrainingAnalyzer.js:1844](../src/ai/dccsTrainingAnalyzer.js#L1844) | determineAdjustment | 靜態確認；對應測試／部署限制見主文 |
| E45 LB訓練決策 | [src/ai/lbTrainingAnalyzer.js:845](../src/ai/lbTrainingAnalyzer.js#L845) | determineAdjustment | 靜態確認；對應測試／部署限制見主文 |
| E46 研究與可讀匯出 | [src/utils/professionalResearch.js:4](../src/utils/professionalResearch.js#L4) | export | 靜態確認；對應測試／部署限制見主文 |
| E46 研究與可讀匯出 | [src/analytics/researchDashboard/readableExports.js:2](../src/analytics/researchDashboard/readableExports.js#L2) | export | 靜態確認；對應測試／部署限制見主文 |
| E46 研究與可讀匯出 | [src/pages/ResearchProfessionalDashboard.jsx:33](../src/pages/ResearchProfessionalDashboard.jsx#L33) | function | 靜態確認；對應測試／部署限制見主文 |
| E47 API安全 | [src/api/api-security.mjs:36](../src/api/api-security.mjs#L36) | createClinicalAuthMiddleware | 靜態確認；對應測試／部署限制見主文 |
| E48 生成模型供應者 | [src/api/model-provider.mjs:9](../src/api/model-provider.mjs#L9) | getModelSettings | 靜態確認；對應測試／部署限制見主文 |
| E49 前端AI endpoint | [src/utils/clinicalApi.js:50](../src/utils/clinicalApi.js#L50) | clinicalApiUrl | 靜態確認；對應測試／部署限制見主文 |
| E50 素材／名稱／結尾 | [src/config/taskDisplayNames.js:3](../src/config/taskDisplayNames.js#L3) | TASK_DISPLAY_NAMES | 靜態確認；對應測試／部署限制見主文 |
| E50 素材／名稱／結尾 | [src/config/pmAssets.js:83](../src/config/pmAssets.js#L83) | export | 靜態確認；對應測試／部署限制見主文 |
| E50 素材／名稱／結尾 | [src/pages/TrainingPage_CBT.jsx:13](../src/pages/TrainingPage_CBT.jsx#L13) | endingVideo | 靜態確認；對應測試／部署限制見主文 |
| E50 素材／名稱／結尾 | [src/pages/TestPage_SRT.jsx:8](../src/pages/TestPage_SRT.jsx#L8) | resultIcon | 靜態確認；對應測試／部署限制見主文 |
| E50 素材／名稱／結尾 | [src/pages/TestPage_LB.jsx:78](../src/pages/TestPage_LB.jsx#L78) | function | 靜態確認；對應測試／部署限制見主文 |

### A.1 全部程式／樣式模組清單

清冊共有 359 個 src JS/JSX/MJS/CSS 檔，排除一般 .test／__tests__／setupTests；其中仍含少數 testSupport／testUtils，明列路徑以供辨識。不是359項使用者功能，也不是每檔均執行動態驗證。

| 群組 | 檔數 | 全部檔案 |
|---|---|---|
| src/App.css | 1 | [src/App.css:1](../src/App.css#L1) |
| src/App.js | 1 | [src/App.js:1](../src/App.js#L1) |
| src/ai | 13 | [src/ai/aiDifficultyEngine.js:1](../src/ai/aiDifficultyEngine.js#L1)；[src/ai/ariTrainingAnalyzer.js:1](../src/ai/ariTrainingAnalyzer.js#L1)；[src/ai/trainingProfileManager.js:1](../src/ai/trainingProfileManager.js#L1)；[src/ai/srtTrainingAnalyzer.js:1](../src/ai/srtTrainingAnalyzer.js#L1)；[src/ai/pmTrainingAnalyzer.js:1](../src/ai/pmTrainingAnalyzer.js#L1)；[src/ai/performanceAnalyzer.js:1](../src/ai/performanceAnalyzer.js#L1)；[src/ai/overallPerformanceAnalyzer.js:1](../src/ai/overallPerformanceAnalyzer.js#L1)；[src/ai/lbTrainingAnalyzer.js:1](../src/ai/lbTrainingAnalyzer.js#L1)；[src/ai/gameResultTemplate.js:1](../src/ai/gameResultTemplate.js#L1)；[src/ai/fatigueAnalyzer.js:1](../src/ai/fatigueAnalyzer.js#L1)；[src/ai/errorAnalyzer.js:1](../src/ai/errorAnalyzer.js#L1)；[src/ai/dccsTrainingAnalyzer.js:1](../src/ai/dccsTrainingAnalyzer.js#L1)；[src/ai/cbtTrainingAnalyzer.js:1](../src/ai/cbtTrainingAnalyzer.js#L1) |
| src/analytics/explainability | 7 | [src/analytics/explainability/individual.js:1](../src/analytics/explainability/individual.js#L1)；[src/analytics/explainability/index.js:1](../src/analytics/explainability/index.js#L1)；[src/analytics/explainability/importance.js:1](../src/analytics/explainability/importance.js#L1)；[src/analytics/explainability/modelSelection.js:1](../src/analytics/explainability/modelSelection.js#L1)；[src/analytics/explainability/narrative.js:1](../src/analytics/explainability/narrative.js#L1)；[src/analytics/explainability/pipeline.js:1](../src/analytics/explainability/pipeline.js#L1)；[src/analytics/explainability/version.js:1](../src/analytics/explainability/version.js#L1) |
| src/analytics/features | 7 | [src/analytics/features/math.js:1](../src/analytics/features/math.js#L1)；[src/analytics/features/index.js:1](../src/analytics/features/index.js#L1)；[src/analytics/features/generalFeatures.js:1](../src/analytics/features/generalFeatures.js#L1)；[src/analytics/features/datasetBuilders.js:1](../src/analytics/features/datasetBuilders.js#L1)；[src/analytics/features/version.js:1](../src/analytics/features/version.js#L1)；[src/analytics/features/taskSpecificFeatures.js:1](../src/analytics/features/taskSpecificFeatures.js#L1)；[src/analytics/features/pipeline.js:1](../src/analytics/features/pipeline.js#L1) |
| src/analytics/longitudinal | 7 | [src/analytics/longitudinal/version.js:1](../src/analytics/longitudinal/version.js#L1)；[src/analytics/longitudinal/timeline.js:1](../src/analytics/longitudinal/timeline.js#L1)；[src/analytics/longitudinal/rolling.js:1](../src/analytics/longitudinal/rolling.js#L1)；[src/analytics/longitudinal/pipeline.js:1](../src/analytics/longitudinal/pipeline.js#L1)；[src/analytics/longitudinal/modelReadiness.js:1](../src/analytics/longitudinal/modelReadiness.js#L1)；[src/analytics/longitudinal/index.js:1](../src/analytics/longitudinal/index.js#L1)；[src/analytics/longitudinal/features.js:1](../src/analytics/longitudinal/features.js#L1) |
| src/analytics/ml | 11 | [src/analytics/ml/preprocessing.js:1](../src/analytics/ml/preprocessing.js#L1)；[src/analytics/ml/pipeline.js:1](../src/analytics/ml/pipeline.js#L1)；[src/analytics/ml/models.js:1](../src/analytics/ml/models.js#L1)；[src/analytics/ml/metrics.js:1](../src/analytics/ml/metrics.js#L1)；[src/analytics/ml/index.js:1](../src/analytics/ml/index.js#L1)；[src/analytics/ml/experimentTracking.js:1](../src/analytics/ml/experimentTracking.js#L1)；[src/analytics/ml/synthetic.js:1](../src/analytics/ml/synthetic.js#L1)；[src/analytics/ml/splitting.js:1](../src/analytics/ml/splitting.js#L1)；[src/analytics/ml/random.js:1](../src/analytics/ml/random.js#L1)；[src/analytics/ml/targets.js:1](../src/analytics/ml/targets.js#L1)；[src/analytics/ml/version.js:1](../src/analytics/ml/version.js#L1) |
| src/analytics/recommendation | 15 | [src/analytics/recommendation/version.js:1](../src/analytics/recommendation/version.js#L1)；[src/analytics/recommendation/simulation.js:1](../src/analytics/recommendation/simulation.js#L1)；[src/analytics/recommendation/rewards.js:1](../src/analytics/recommendation/rewards.js#L1)；[src/analytics/recommendation/policies/UCBPolicy.js:1](../src/analytics/recommendation/policies/UCBPolicy.js#L1)；[src/analytics/recommendation/policies/ThompsonSamplingPolicy.js:1](../src/analytics/recommendation/policies/ThompsonSamplingPolicy.js#L1)；[src/analytics/recommendation/policies/RuleBasedPolicy.js:1](../src/analytics/recommendation/policies/RuleBasedPolicy.js#L1)；[src/analytics/recommendation/policies/RandomPolicy.js:1](../src/analytics/recommendation/policies/RandomPolicy.js#L1)；[src/analytics/recommendation/policies/EpsilonGreedyPolicy.js:1](../src/analytics/recommendation/policies/EpsilonGreedyPolicy.js#L1)；[src/analytics/recommendation/policies/ContextualBanditPolicy.js:1](../src/analytics/recommendation/policies/ContextualBanditPolicy.js#L1)；[src/analytics/recommendation/onlineRecommendation.js:1](../src/analytics/recommendation/onlineRecommendation.js#L1)；[src/analytics/recommendation/index.js:1](../src/analytics/recommendation/index.js#L1)；[src/analytics/recommendation/engine.js:1](../src/analytics/recommendation/engine.js#L1)；[src/analytics/recommendation/decisionLog.js:1](../src/analytics/recommendation/decisionLog.js#L1)；[src/analytics/recommendation/context.js:1](../src/analytics/recommendation/context.js#L1)；[src/analytics/recommendation/actions.js:1](../src/analytics/recommendation/actions.js#L1) |
| src/analytics/reproducibility | 4 | [src/analytics/reproducibility/version.js:1](../src/analytics/reproducibility/version.js#L1)；[src/analytics/reproducibility/index.js:1](../src/analytics/reproducibility/index.js#L1)；[src/analytics/reproducibility/exportBundle.js:1](../src/analytics/reproducibility/exportBundle.js#L1)；[src/analytics/reproducibility/experimentRegistry.js:1](../src/analytics/reproducibility/experimentRegistry.js#L1) |
| src/analytics/researchDashboard | 3 | [src/analytics/researchDashboard/readableExports.js:1](../src/analytics/researchDashboard/readableExports.js#L1)；[src/analytics/researchDashboard/index.js:1](../src/analytics/researchDashboard/index.js#L1)；[src/analytics/researchDashboard/exports.js:1](../src/analytics/researchDashboard/exports.js#L1) |
| src/analytics/statistics | 11 | [src/analytics/statistics/version.js:1](../src/analytics/statistics/version.js#L1)；[src/analytics/statistics/reports.js:1](../src/analytics/statistics/reports.js#L1)；[src/analytics/statistics/multipleComparison.js:1](../src/analytics/statistics/multipleComparison.js#L1)；[src/analytics/statistics/longitudinal.js:1](../src/analytics/statistics/longitudinal.js#L1)；[src/analytics/statistics/inferenceMath.js:1](../src/analytics/statistics/inferenceMath.js#L1)；[src/analytics/statistics/index.js:1](../src/analytics/statistics/index.js#L1)；[src/analytics/statistics/groupComparisons.js:1](../src/analytics/statistics/groupComparisons.js#L1)；[src/analytics/statistics/distributions.js:1](../src/analytics/statistics/distributions.js#L1)；[src/analytics/statistics/descriptive.js:1](../src/analytics/statistics/descriptive.js#L1)；[src/analytics/statistics/correlations.js:1](../src/analytics/statistics/correlations.js#L1)；[src/analytics/statistics/analysisPipeline.js:1](../src/analytics/statistics/analysisPipeline.js#L1) |
| src/analytics/trials | 4 | [src/analytics/trials/validation.js:1](../src/analytics/trials/validation.js#L1)；[src/analytics/trials/taskFieldMappers.js:1](../src/analytics/trials/taskFieldMappers.js#L1)；[src/analytics/trials/constants.js:1](../src/analytics/trials/constants.js#L1)；[src/analytics/trials/buildBehavioralHierarchy.js:1](../src/analytics/trials/buildBehavioralHierarchy.js#L1) |
| src/api | 6 | [src/api/server.mjs:1](../src/api/server.mjs#L1)；[src/api/parent-assistant.mjs:1](../src/api/parent-assistant.mjs#L1)；[src/api/model-provider.mjs:1](../src/api/model-provider.mjs#L1)；[src/api/clinical-assistant.mjs:1](../src/api/clinical-assistant.mjs#L1)；[src/api/assistant-email.mjs:1](../src/api/assistant-email.mjs#L1)；[src/api/api-security.mjs:1](../src/api/api-security.mjs#L1) |
| src/components | 44 | [src/components/PMPractice.jsx:1](../src/components/PMPractice.jsx#L1)；[src/components/PMNarrator.jsx:1](../src/components/PMNarrator.jsx#L1)；[src/components/HandPointerHint.jsx:1](../src/components/HandPointerHint.jsx#L1)；[src/components/DccsWindEffect.jsx:1](../src/components/DccsWindEffect.jsx#L1)；[src/components/DccsTrainingNarrator.jsx:1](../src/components/DccsTrainingNarrator.jsx#L1)；[src/components/DccsShadowCloth.jsx:1](../src/components/DccsShadowCloth.jsx#L1)；[src/components/DccsAssessmentBoard.jsx:1](../src/components/DccsAssessmentBoard.jsx#L1)；[src/components/AssistantEmailControls.jsx:1](../src/components/AssistantEmailControls.jsx#L1)；[src/components/AssistantConnectionSettings.jsx:1](../src/components/AssistantConnectionSettings.jsx#L1)；[src/components/AriPractice.jsx:1](../src/components/AriPractice.jsx#L1)；[src/components/AriPageStyles.jsx:1](../src/components/AriPageStyles.jsx#L1)；[src/components/AriNarrator.jsx:1](../src/components/AriNarrator.jsx#L1)；[src/components/CBTPhaseCue.jsx:1](../src/components/CBTPhaseCue.jsx#L1)；[src/components/CBTNarrator.jsx:1](../src/components/CBTNarrator.jsx#L1)；[src/components/CBTAssessmentStage.jsx:1](../src/components/CBTAssessmentStage.jsx#L1)；[src/components/CBTReadyCountdown.jsx:1](../src/components/CBTReadyCountdown.jsx#L1)；[src/components/CBTPractice.jsx:1](../src/components/CBTPractice.jsx#L1)；[src/components/ResultStorageBoundary.jsx:1](../src/components/ResultStorageBoundary.jsx#L1)；[src/components/ResultAccessRoute.jsx:1](../src/components/ResultAccessRoute.jsx#L1)；[src/components/ResultAccessRoute.css:1](../src/components/ResultAccessRoute.css#L1)；[src/components/clinician/ClinicianDashboardShell.jsx:1](../src/components/clinician/ClinicianDashboardShell.jsx#L1)；[src/components/SrtTargetFeedback.jsx:1](../src/components/SrtTargetFeedback.jsx#L1)；[src/components/SrtRuleIllustration.jsx:1](../src/components/SrtRuleIllustration.jsx#L1)；[src/components/SrtNarrator.jsx:1](../src/components/SrtNarrator.jsx#L1)；[src/components/ResultSyncStatus.jsx:1](../src/components/ResultSyncStatus.jsx#L1)；[src/components/SrtTouchFeedback.jsx:1](../src/components/SrtTouchFeedback.jsx#L1)；[src/components/SrtTestTutorial.jsx:1](../src/components/SrtTestTutorial.jsx#L1)；[src/components/TrainingAccessRoute.jsx:1](../src/components/TrainingAccessRoute.jsx#L1)；[src/components/research/ResearchPresentation.jsx:1](../src/components/research/ResearchPresentation.jsx#L1)；[src/components/research/ResearchDataExports.jsx:1](../src/components/research/ResearchDataExports.jsx#L1)；[src/components/ProtectedRoute.jsx:1](../src/components/ProtectedRoute.jsx#L1)；[src/components/PMScatterBoard.jsx:1](../src/components/PMScatterBoard.jsx#L1)；[src/components/research/ResearchStudioUI.jsx:1](../src/components/research/ResearchStudioUI.jsx#L1)；[src/components/research/ResearchStudioLayout.jsx:1](../src/components/research/ResearchStudioLayout.jsx#L1)；[src/components/research/ResearchQualityPanel.jsx:1](../src/components/research/ResearchQualityPanel.jsx#L1)；[src/components/research/ResearchTaskGuide.jsx:1](../src/components/research/ResearchTaskGuide.jsx#L1)；[src/components/research/ResearchWorkspaceContext.jsx:1](../src/components/research/ResearchWorkspaceContext.jsx#L1)；[src/components/professional/RewardSimulation.jsx:1](../src/components/professional/RewardSimulation.jsx#L1)；[src/components/professional/ProfessionalWorkspaceContext.jsx:1](../src/components/professional/ProfessionalWorkspaceContext.jsx#L1)；[src/components/professional/ProfessionalResearch.jsx:1](../src/components/professional/ProfessionalResearch.jsx#L1)；[src/components/professional/ProfessionalRecords.jsx:1](../src/components/professional/ProfessionalRecords.jsx#L1)；[src/components/professional/ProfessionalNavigation.jsx:1](../src/components/professional/ProfessionalNavigation.jsx#L1)；[src/components/professional/ProfessionalData.jsx:1](../src/components/professional/ProfessionalData.jsx#L1)；[src/components/professional/ObservationResults.jsx:1](../src/components/professional/ObservationResults.jsx#L1) |
| src/config | 20 | [src/config/lbAssessmentConfig.js:1](../src/config/lbAssessmentConfig.js#L1)；[src/config/furnitureConfig.js:1](../src/config/furnitureConfig.js#L1)；[src/config/featureFlags.js:1](../src/config/featureFlags.js#L1)；[src/config/dccsClothingData.js:1](../src/config/dccsClothingData.js#L1)；[src/config/dccsAssessmentVersions.js:1](../src/config/dccsAssessmentVersions.js#L1)；[src/config/dccsAssessmentConfig.js:1](../src/config/dccsAssessmentConfig.js#L1)；[src/config/cbtAssessmentConfig.js:1](../src/config/cbtAssessmentConfig.js#L1)；[src/config/ariAssessmentConfig.js:1](../src/config/ariAssessmentConfig.js#L1)；[src/config/appVersion.js:1](../src/config/appVersion.js#L1)；[src/config/researchTaskGuide.js:1](../src/config/researchTaskGuide.js#L1)；[src/config/professionalIndicators.js:1](../src/config/professionalIndicators.js#L1)；[src/config/pmAssets.js:1](../src/config/pmAssets.js#L1)；[src/config/srtAudioConfig.js:1](../src/config/srtAudioConfig.js#L1)；[src/config/srtAssessmentConfig.js:1](../src/config/srtAssessmentConfig.js#L1)；[src/config/researchTasks.js:1](../src/config/researchTasks.js#L1)；[src/config/srtTouchFeedback.js:1](../src/config/srtTouchFeedback.js#L1)；[src/config/srtPracticeConfig.js:1](../src/config/srtPracticeConfig.js#L1)；[src/config/stickerConfig.js:1](../src/config/stickerConfig.js#L1)；[src/config/taskDisplayNames.js:1](../src/config/taskDisplayNames.js#L1)；[src/config/pmStimulusConfig.js:1](../src/config/pmStimulusConfig.js#L1) |
| src/index.css | 1 | [src/index.css:1](../src/index.css#L1) |
| src/index.js | 1 | [src/index.js:1](../src/index.js#L1) |
| src/lib | 10 | [src/lib/supabaseClient.js:1](../src/lib/supabaseClient.js#L1)；[src/lib/reliableFetch.js:1](../src/lib/reliableFetch.js#L1)；[src/lib/performance.js:1](../src/lib/performance.js#L1)；[src/lib/database.js:1](../src/lib/database.js#L1)；[src/lib/clinicalRecordIntegrity.js:1](../src/lib/clinicalRecordIntegrity.js#L1)；[src/lib/behavioralSync.js:1](../src/lib/behavioralSync.js#L1)；[src/lib/behavioralStore.testSupport.js:1](../src/lib/behavioralStore.testSupport.js#L1)；[src/lib/authRegistration.js:1](../src/lib/authRegistration.js#L1)；[src/lib/authErrors.js:1](../src/lib/authErrors.js#L1)；[src/lib/accessVerification.js:1](../src/lib/accessVerification.js#L1) |
| src/pages | 49 | [src/pages/TrainingPage_SRT.jsx:1](../src/pages/TrainingPage_SRT.jsx#L1)；[src/pages/TrainingPage_PM.jsx:1](../src/pages/TrainingPage_PM.jsx#L1)；[src/pages/TrainingPage_LB.jsx:1](../src/pages/TrainingPage_LB.jsx#L1)；[src/pages/TrainingPage_DCCS.jsx:1](../src/pages/TrainingPage_DCCS.jsx#L1)；[src/pages/TrainingPage_CBT.jsx:1](../src/pages/TrainingPage_CBT.jsx#L1)；[src/pages/TrainingPage_ARI.jsx:1](../src/pages/TrainingPage_ARI.jsx#L1)；[src/pages/TrainingMapPage.jsx:1](../src/pages/TrainingMapPage.jsx#L1)；[src/pages/TestPage_SRT.jsx:1](../src/pages/TestPage_SRT.jsx#L1)；[src/pages/TestPage_PM.jsx:1](../src/pages/TestPage_PM.jsx#L1)；[src/pages/TestPage_LB.jsx:1](../src/pages/TestPage_LB.jsx#L1)；[src/pages/TestPage_DCCS.jsx:1](../src/pages/TestPage_DCCS.jsx#L1)；[src/pages/TestPage_CBT.jsx:1](../src/pages/TestPage_CBT.jsx#L1)；[src/pages/TestPage_ARI.jsx:1](../src/pages/TestPage_ARI.jsx#L1)；[src/pages/TestMapPage.jsx:1](../src/pages/TestMapPage.jsx#L1)；[src/pages/SettingsPage.jsx:1](../src/pages/SettingsPage.jsx#L1)；[src/pages/ResultPage_SRT.jsx:1](../src/pages/ResultPage_SRT.jsx#L1)；[src/pages/ResultPage_PM.jsx:1](../src/pages/ResultPage_PM.jsx#L1)；[src/pages/ResultPage_PA.jsx:1](../src/pages/ResultPage_PA.jsx#L1)；[src/pages/ResultPage_LB.jsx:1](../src/pages/ResultPage_LB.jsx#L1)；[src/pages/ResultPage_DCCS.jsx:1](../src/pages/ResultPage_DCCS.jsx#L1)；[src/pages/ResultPage_DC.jsx:1](../src/pages/ResultPage_DC.jsx#L1)；[src/pages/ResultPage_CH.jsx:1](../src/pages/ResultPage_CH.jsx#L1)；[src/pages/ResultPage_CBT.jsx:1](../src/pages/ResultPage_CBT.jsx#L1)；[src/pages/ResultPage_ARI.jsx:1](../src/pages/ResultPage_ARI.jsx#L1)；[src/pages/RestPage.jsx:1](../src/pages/RestPage.jsx#L1)；[src/pages/ResearchTools.jsx:1](../src/pages/ResearchTools.jsx#L1)；[src/pages/ResearchStatistics.jsx:1](../src/pages/ResearchStatistics.jsx#L1)；[src/pages/ResearchProfessionalDashboard.jsx:1](../src/pages/ResearchProfessionalDashboard.jsx#L1)；[src/pages/RegisterPage.jsx:1](../src/pages/RegisterPage.jsx#L1)；[src/pages/PatientDetail.jsx:1](../src/pages/PatientDetail.jsx#L1)；[src/pages/ParentResultsPage.jsx:1](../src/pages/ParentResultsPage.jsx#L1)；[src/pages/ModeSelectPage.jsx:1](../src/pages/ModeSelectPage.jsx#L1)；[src/pages/LongitudinalDashboard.jsx:1](../src/pages/LongitudinalDashboard.jsx#L1)；[src/pages/LoginPage.jsx:1](../src/pages/LoginPage.jsx#L1)；[src/pages/HomePage.jsx:1](../src/pages/HomePage.jsx#L1)；[src/pages/HatStickerGamePage.jsx:1](../src/pages/HatStickerGamePage.jsx#L1)；[src/pages/GameMenuPage.jsx:1](../src/pages/GameMenuPage.jsx#L1)；[src/pages/Furniture.jsx:1](../src/pages/Furniture.jsx#L1)；[src/pages/Dashboard.jsx:1](../src/pages/Dashboard.jsx#L1)；[src/pages/ClinicianLoginPage.jsx:1](../src/pages/ClinicianLoginPage.jsx#L1)；[src/pages/ClinicianDashboard.jsx:1](../src/pages/ClinicianDashboard.jsx#L1)；[src/pages/ClinicianApplicationPage.jsx:1](../src/pages/ClinicianApplicationPage.jsx#L1)；[src/pages/ChildSelectPage.jsx:1](../src/pages/ChildSelectPage.jsx#L1)；[src/pages/Avatar_Room.jsx:1](../src/pages/Avatar_Room.jsx#L1)；[src/pages/AIBehavioralAnalysis.jsx:1](../src/pages/AIBehavioralAnalysis.jsx#L1)；[src/pages/AdminClinicianApplicationsPage.jsx:1](../src/pages/AdminClinicianApplicationsPage.jsx#L1)；[src/pages/AddPatientPage.jsx:1](../src/pages/AddPatientPage.jsx#L1)；[src/pages/AdaptiveRecommendationResearch.jsx:1](../src/pages/AdaptiveRecommendationResearch.jsx#L1)；[src/pages/Achievement.jsx:1](../src/pages/Achievement.jsx#L1) |
| src/reportWebVitals.js | 1 | [src/reportWebVitals.js:1](../src/reportWebVitals.js#L1) |
| src/styles | 48 | [src/styles/AriNarrator.css:1](../src/styles/AriNarrator.css#L1)；[src/styles/AIBehavioralAnalysis.css:1](../src/styles/AIBehavioralAnalysis.css#L1)；[src/styles/AdaptiveRecommendationResearch.css:1](../src/styles/AdaptiveRecommendationResearch.css#L1)；[src/styles/ARITraining.css:1](../src/styles/ARITraining.css#L1)；[src/styles/ARIPractice.css:1](../src/styles/ARIPractice.css#L1)；[src/styles/AssessmentResultScene.css:1](../src/styles/AssessmentResultScene.css#L1)；[src/styles/AssistantEmailControls.css:1](../src/styles/AssistantEmailControls.css#L1)；[src/styles/CBTAssessmentStage.css:1](../src/styles/CBTAssessmentStage.css#L1)；[src/styles/TrainingMapPage.css:1](../src/styles/TrainingMapPage.css#L1)；[src/styles/TestStepVideo.css:1](../src/styles/TestStepVideo.css#L1)；[src/styles/TestMapPage.css:1](../src/styles/TestMapPage.css#L1)；[src/styles/SrtTouchFeedback.css:1](../src/styles/SrtTouchFeedback.css#L1)；[src/styles/SrtTestTutorial.css:1](../src/styles/SrtTestTutorial.css#L1)；[src/styles/SrtTargetFeedback.css:1](../src/styles/SrtTargetFeedback.css#L1)；[src/styles/SrtRuleIllustration.css:1](../src/styles/SrtRuleIllustration.css#L1)；[src/styles/SrtNarrator.css:1](../src/styles/SrtNarrator.css#L1)；[src/styles/SrtAssessmentIntro.css:1](../src/styles/SrtAssessmentIntro.css#L1)；[src/styles/SettingsPage.css:1](../src/styles/SettingsPage.css#L1)；[src/styles/ResultPage_PA.css:1](../src/styles/ResultPage_PA.css#L1)；[src/styles/ResultPage_DC.css:1](../src/styles/ResultPage_DC.css#L1)；[src/styles/ResultPage_CH.css:1](../src/styles/ResultPage_CH.css#L1)；[src/styles/RestPage.css:1](../src/styles/RestPage.css#L1)；[src/styles/ResearchTools.css:1](../src/styles/ResearchTools.css#L1)；[src/styles/ResearchStudio.css:1](../src/styles/ResearchStudio.css#L1)；[src/styles/ResearchStatistics.css:1](../src/styles/ResearchStatistics.css#L1)；[src/styles/ResearchProfessionalDashboard.css:1](../src/styles/ResearchProfessionalDashboard.css#L1)；[src/styles/ResearchDashboardTheme.css:1](../src/styles/ResearchDashboardTheme.css#L1)；[src/styles/ResearchClinicalTheme.css:1](../src/styles/ResearchClinicalTheme.css#L1)；[src/styles/ProfessionalWorkspace.css:1](../src/styles/ProfessionalWorkspace.css#L1)；[src/styles/PMPractice.css:1](../src/styles/PMPractice.css#L1)；[src/styles/ParentResultsPage.css:1](../src/styles/ParentResultsPage.css#L1)；[src/styles/ModeSelectPage.css:1](../src/styles/ModeSelectPage.css#L1)；[src/styles/LongitudinalDashboard.css:1](../src/styles/LongitudinalDashboard.css#L1)；[src/styles/LBPractice.css:1](../src/styles/LBPractice.css#L1)；[src/styles/HatStickerGamePage.css:1](../src/styles/HatStickerGamePage.css#L1)；[src/styles/HandPointerHint.css:1](../src/styles/HandPointerHint.css#L1)；[src/styles/GamePage_SRT.css:1](../src/styles/GamePage_SRT.css#L1)；[src/styles/GamePage_PM.css:1](../src/styles/GamePage_PM.css#L1)；[src/styles/GamePage_LB.css:1](../src/styles/GamePage_LB.css#L1)；[src/styles/GamePage_DCCS.css:1](../src/styles/GamePage_DCCS.css#L1)；[src/styles/GamePage_CBT.css:1](../src/styles/GamePage_CBT.css#L1)；[src/styles/GamePage_ARI.css:1](../src/styles/GamePage_ARI.css#L1)；[src/styles/GameMenuPage.css:1](../src/styles/GameMenuPage.css#L1)；[src/styles/Furniture.css:1](../src/styles/Furniture.css#L1)；[src/styles/DccsTrainingProtocol.css:1](../src/styles/DccsTrainingProtocol.css#L1)；[src/styles/DccsAssessment.css:1](../src/styles/DccsAssessment.css#L1)；[src/styles/ChildSelectPage.css:1](../src/styles/ChildSelectPage.css#L1)；[src/styles/CBTPractice.css:1](../src/styles/CBTPractice.css#L1) |
| src/temporaryGameTesting | 5 | [src/temporaryGameTesting/runtime.js:1](../src/temporaryGameTesting/runtime.js#L1)；[src/temporaryGameTesting/GameTestingMenu.jsx:1](../src/temporaryGameTesting/GameTestingMenu.jsx#L1)；[src/temporaryGameTesting/GameTestingControls.jsx:1](../src/temporaryGameTesting/GameTestingControls.jsx#L1)；[src/temporaryGameTesting/gameTesting.css:1](../src/temporaryGameTesting/gameTesting.css#L1)；[src/temporaryGameTesting/catalog.js:1](../src/temporaryGameTesting/catalog.js#L1) |
| src/testSupport | 1 | [src/testSupport/srtPresentationFixture.js:1](../src/testSupport/srtPresentationFixture.js#L1) |
| src/testUtils | 2 | [src/testUtils/mockAriAudioRuntime.js:1](../src/testUtils/mockAriAudioRuntime.js#L1)；[src/testUtils/ariNativeAudioDoubles.js:1](../src/testUtils/ariNativeAudioDoubles.js#L1) |
| src/utils | 87 | [src/utils/activePatientStorage.js:1](../src/utils/activePatientStorage.js#L1)；[src/utils/achievementProtocol.js:1](../src/utils/achievementProtocol.js#L1)；[src/utils/achievementAssets.js:1](../src/utils/achievementAssets.js#L1)；[src/utils/ariPracticeAudio.js:1](../src/utils/ariPracticeAudio.js#L1)；[src/utils/ariClinicalMetrics.js:1](../src/utils/ariClinicalMetrics.js#L1)；[src/utils/ariAudioRuntime.js:1](../src/utils/ariAudioRuntime.js#L1)；[src/utils/ariAudioDiagnostics.js:1](../src/utils/ariAudioDiagnostics.js#L1)；[src/utils/ariAssessmentVersion.js:1](../src/utils/ariAssessmentVersion.js#L1)；[src/utils/assistantEmail.js:1](../src/utils/assistantEmail.js#L1)；[src/utils/ariScoring.js:1](../src/utils/ariScoring.js#L1)；[src/utils/ariProtocol.js:1](../src/utils/ariProtocol.js#L1)；[src/utils/cbtClinicalMetrics.js:1](../src/utils/cbtClinicalMetrics.js#L1)；[src/utils/cbtAssessmentLayout.js:1](../src/utils/cbtAssessmentLayout.js#L1)；[src/utils/cbtPracticeAudio.js:1](../src/utils/cbtPracticeAudio.js#L1)；[src/utils/dccsCardUtils.js:1](../src/utils/dccsCardUtils.js#L1)；[src/utils/dccsAssessmentVersion.js:1](../src/utils/dccsAssessmentVersion.js#L1)；[src/utils/dccsAssessmentProtocol.js:1](../src/utils/dccsAssessmentProtocol.js#L1)；[src/utils/dccsAssessmentAudio.js:1](../src/utils/dccsAssessmentAudio.js#L1)；[src/utils/clinicianExcelExport.js:1](../src/utils/clinicianExcelExport.js#L1)；[src/utils/clinicianDashboardFormatters.js:1](../src/utils/clinicianDashboardFormatters.js#L1)；[src/utils/clinicalApi.js:1](../src/utils/clinicalApi.js#L1)；[src/utils/cbtScoring.js:1](../src/utils/cbtScoring.js#L1)；[src/utils/cbtProtocol.js:1](../src/utils/cbtProtocol.js#L1)；[src/utils/lbAssessmentVersion.js:1](../src/utils/lbAssessmentVersion.js#L1)；[src/utils/hatRewardScheduler.js:1](../src/utils/hatRewardScheduler.js#L1)；[src/utils/economyManager.js:1](../src/utils/economyManager.js#L1)；[src/utils/demoClinicalResults.js:1](../src/utils/demoClinicalResults.js#L1)；[src/utils/dccsTrainingProtocol.js:1](../src/utils/dccsTrainingProtocol.js#L1)；[src/utils/dccsTrainingAudio.js:1](../src/utils/dccsTrainingAudio.js#L1)；[src/utils/dccsScoring.js:1](../src/utils/dccsScoring.js#L1)；[src/utils/dccsClinicalMetrics.js:1](../src/utils/dccsClinicalMetrics.js#L1)；[src/utils/lbDoorplateAssets.js:1](../src/utils/lbDoorplateAssets.js#L1)；[src/utils/lbClinicalMetrics.js:1](../src/utils/lbClinicalMetrics.js#L1)；[src/utils/lbPracticeAudio.js:1](../src/utils/lbPracticeAudio.js#L1)；[src/utils/lbPracticeProtocol.js:1](../src/utils/lbPracticeProtocol.js#L1)；[src/utils/lbProtocol.js:1](../src/utils/lbProtocol.js#L1)；[src/utils/useTrainingAchievementAssignment.js:1](../src/utils/useTrainingAchievementAssignment.js#L1)；[src/utils/useTestAttempt.js:1](../src/utils/useTestAttempt.js#L1)；[src/utils/useTemporaryTestUnlock.js:1](../src/utils/useTemporaryTestUnlock.js#L1)；[src/utils/useSrtClickSound.js:1](../src/utils/useSrtClickSound.js#L1)；[src/utils/useResultAcquisitionIdentity.js:1](../src/utils/useResultAcquisitionIdentity.js#L1)；[src/utils/useLBPracticeFlow.js:1](../src/utils/useLBPracticeFlow.js#L1)；[src/utils/useAttemptLifecycle.js:1](../src/utils/useAttemptLifecycle.js#L1)；[src/utils/trainingStageProgress.js:1](../src/utils/trainingStageProgress.js#L1)；[src/utils/trainingDifficulty.js:1](../src/utils/trainingDifficulty.js#L1)；[src/utils/trainingDataUtils.js:1](../src/utils/trainingDataUtils.js#L1)；[src/utils/TestFlowManager.js:1](../src/utils/TestFlowManager.js#L1)；[src/utils/syncRetryPolicy.js:1](../src/utils/syncRetryPolicy.js#L1)；[src/utils/storageDiagnostics.js:1](../src/utils/storageDiagnostics.js#L1)；[src/utils/stickerManager.js:1](../src/utils/stickerManager.js#L1)；[src/utils/srtScoring.js:1](../src/utils/srtScoring.js#L1)；[src/utils/srtProtocol.js:1](../src/utils/srtProtocol.js#L1)；[src/utils/srtPracticeProtocol.js:1](../src/utils/srtPracticeProtocol.js#L1)；[src/utils/srtPracticeAudio.js:1](../src/utils/srtPracticeAudio.js#L1)；[src/utils/srtClinicalMetrics.js:1](../src/utils/srtClinicalMetrics.js#L1)；[src/utils/srtAssessmentVersion.js:1](../src/utils/srtAssessmentVersion.js#L1)；[src/utils/srtAssessmentPresentation.js:1](../src/utils/srtAssessmentPresentation.js#L1)；[src/utils/rewardPresentation.js:1](../src/utils/rewardPresentation.js#L1)；[src/utils/resultSync.js:1](../src/utils/resultSync.js#L1)；[src/utils/resultStore.js:1](../src/utils/resultStore.js#L1)；[src/utils/resultStorageRuntime.js:1](../src/utils/resultStorageRuntime.js#L1)；[src/utils/resultManager.js:1](../src/utils/resultManager.js#L1)；[src/utils/resultIdentity.js:1](../src/utils/resultIdentity.js#L1)；[src/utils/resultCompletion.js:1](../src/utils/resultCompletion.js#L1)；[src/utils/resetTestRecords.js:1](../src/utils/resetTestRecords.js#L1)；[src/utils/researchStudioPresentation.js:1](../src/utils/researchStudioPresentation.js#L1)；[src/utils/researchPresentation.js:1](../src/utils/researchPresentation.js#L1)；[src/utils/reliabilityDiagnostics.js:1](../src/utils/reliabilityDiagnostics.js#L1)；[src/utils/recordDataIntegrity.js:1](../src/utils/recordDataIntegrity.js#L1)；[src/utils/recommendationRequest.js:1](../src/utils/recommendationRequest.js#L1)；[src/utils/professionalStatus.js:1](../src/utils/professionalStatus.js#L1)；[src/utils/professionalResearch.js:1](../src/utils/professionalResearch.js#L1)；[src/utils/professionalReport.js:1](../src/utils/professionalReport.js#L1)；[src/utils/professionalMetrics.js:1](../src/utils/professionalMetrics.js#L1)；[src/utils/professionalLabels.js:1](../src/utils/professionalLabels.js#L1)；[src/utils/professionalFormatters.js:1](../src/utils/professionalFormatters.js#L1)；[src/utils/pmStimulusUsage.js:1](../src/utils/pmStimulusUsage.js#L1)；[src/utils/pmScoring.js:1](../src/utils/pmScoring.js#L1)；[src/utils/pmScatterLayout.js:1](../src/utils/pmScatterLayout.js#L1)；[src/utils/pmProtocol.js:1](../src/utils/pmProtocol.js#L1)；[src/utils/pmPracticeAudio.js:1](../src/utils/pmPracticeAudio.js#L1)；[src/utils/pmItems.js:1](../src/utils/pmItems.js#L1)；[src/utils/pmClinicalMetrics.js:1](../src/utils/pmClinicalMetrics.js#L1)；[src/utils/parentAssistant.js:1](../src/utils/parentAssistant.js#L1)；[src/utils/numericUtils.js:1](../src/utils/numericUtils.js#L1)；[src/utils/lbVoiceGuide.js:1](../src/utils/lbVoiceGuide.js#L1)；[src/utils/lbScoring.js:1](../src/utils/lbScoring.js#L1) |

根目錄 `EF_Forest_Demo.html` 與影音／報告產生腳本屬原型／交付輔助，未在 App 正式 routes 引用；不併入已上線六任務清單。`supabase_schema.sql` 是舊基底，rebuild／migrations 是另外的版本來源；`scripts/p0/sql/*.draft.sql` 為草稿，不視為正式已套用 migration。

### A.2 實體素材盤點

來源：本次 src/asset 檔案資訊；Implemented／靜態。共 838 個非程式素材檔；bytes是原檔大小，非gzip或瀏覽器每頁實際下載量。

| 副檔名 | 個數 | bytes |
|---|---|---|
| .docx | 1 | 22150 |
| .gif | 2 | 3836896 |
| .mp3 | 161 | 19535871 |
| .mp4 | 19 | 144643486 |
| .png | 1 | 731833 |
| .svg | 1 | 158200 |
| .ttf | 1 | 22478944 |
| .webp | 652 | 79712967 |

| 素材目錄 | 個數 | bytes |
|---|---|---|
| src/asset/ARI | 14 | 1106353 |
| src/asset/ARI_icon.webp | 1 | 32932 |
| src/asset/BGM.mp3 | 1 | 330252 |
| src/asset/CBT | 14 | 9395286 |
| src/asset/CBT_icon.webp | 1 | 29564 |
| src/asset/Click.mp3 | 1 | 33408 |
| src/asset/DCCS | 32 | 1066668 |
| src/asset/DCCS_icon.webp | 1 | 38022 |
| src/asset/Furniture | 118 | 4342348 |
| src/asset/GameMap.webp | 1 | 2695047 |
| src/asset/HomePage | 4 | 206496 |
| src/asset/Home_background.webp | 1 | 71598 |
| src/asset/Honey.webp | 1 | 35784 |
| src/asset/LB | 194 | 2442366 |
| src/asset/LB_icon.webp | 1 | 36074 |
| src/asset/PM | 82 | 47706277 |
| src/asset/PM_icon.webp | 1 | 26896 |
| src/asset/SRT | 11 | 5488862 |
| src/asset/SRT_icon.webp | 1 | 29550 |
| src/asset/Set_icon.webp | 1 | 6102 |
| src/asset/assist.webp | 1 | 8428 |
| src/asset/avatar | 8 | 145002 |
| src/asset/badge | 1 | 57778 |
| src/asset/cap.webp | 1 | 18706 |
| src/asset/chicken.webp | 1 | 924806 |
| src/asset/chicken01.webp | 1 | 890634 |
| src/asset/coin.webp | 1 | 51152 |
| src/asset/database.webp | 1 | 224474 |
| src/asset/fonts | 1 | 22478944 |
| src/asset/home | 37 | 3273125 |
| src/asset/honeycomb_no_bg.webp | 1 | 33328 |
| src/asset/logo.svg | 1 | 158200 |
| src/asset/mouse.webp | 1 | 66550 |
| src/asset/mp4 | 1 | 21791935 |
| src/asset/optimized | 18 | 122851551 |
| src/asset/parents.webp | 1 | 176969 |
| src/asset/question.webp | 1 | 202416 |
| src/asset/return.webp | 1 | 179727 |
| src/asset/sticker | 124 | 2324108 |
| src/asset/test.webp | 1 | 36636 |
| src/asset/test_icon.webp | 1 | 6730 |
| src/asset/training.webp | 1 | 43468 |
| src/asset/voice | 151 | 18837030 |
| src/asset/voice.webp | 1 | 1218765 |

最大15項（存在不代表首頁全載入）：

| 檔案 | bytes |
|---|---|
| [src/asset/fonts/Regular.ttf:1](../src/asset/fonts/Regular.ttf#L1) | 22478944 |
| [src/asset/mp4/DCCS_step.mp4:1](../src/asset/mp4/DCCS_step.mp4#L1) | 21791935 |
| [src/asset/optimized/mp4/ARI_start.mp4:1](../src/asset/optimized/mp4/ARI_start.mp4#L1) | 9920363 |
| [src/asset/optimized/mp4/CBT_start.mp4:1](../src/asset/optimized/mp4/CBT_start.mp4#L1) | 9572523 |
| [src/asset/optimized/mp4/ARI_end.mp4:1](../src/asset/optimized/mp4/ARI_end.mp4#L1) | 9214507 |
| [src/asset/optimized/mp4/SRT_step.mp4:1](../src/asset/optimized/mp4/SRT_step.mp4#L1) | 8796760 |
| [src/asset/optimized/mp4/LB_step.mp4:1](../src/asset/optimized/mp4/LB_step.mp4#L1) | 8752150 |
| [src/asset/optimized/mp4/CBT_step.mp4:1](../src/asset/optimized/mp4/CBT_step.mp4#L1) | 8751788 |
| [src/asset/optimized/mp4/ARI_step.mp4:1](../src/asset/optimized/mp4/ARI_step.mp4#L1) | 8558035 |
| [src/asset/optimized/mp4/PM_end.mp4:1](../src/asset/optimized/mp4/PM_end.mp4#L1) | 8531165 |
| [src/asset/optimized/mp4/PM_start.mp4:1](../src/asset/optimized/mp4/PM_start.mp4#L1) | 8031500 |
| [src/asset/optimized/mp4/PM_step.mp4:1](../src/asset/optimized/mp4/PM_step.mp4#L1) | 7069883 |
| [src/asset/optimized/mp4/LB_start.mp4:1](../src/asset/optimized/mp4/LB_start.mp4#L1) | 6687478 |
| [src/asset/optimized/mp4/DCCS_end.mp4:1](../src/asset/optimized/mp4/DCCS_end.mp4#L1) | 5845291 |
| [src/asset/optimized/mp4/LB_end.mp4:1](../src/asset/optimized/mp4/LB_end.mp4#L1) | 5364908 |

<a id="c91"></a>
## 91. 附錄 B：API 完整清單

以下自動從現有呼叫／宣告抽取，含來源行號；同名 endpoint/table/RPC 合併引用，不把相同函式的多處呼叫當多支 API。RPC 有讀有寫，列出不代表本次呼叫。Auth token、project secret、私有 endpoint 與真實個案參數均不列。

### B.1 Express endpoints

| 方法／路徑 | 請求→回應 | 授權／錯誤 | 來源 |
|---|---|---|---|
| GET / | 無→服務字串 | 公開；不證模型就緒 | [src/api/server.mjs:52](../src/api/server.mjs#L52) |
| GET /healthz | 無→status/provider/model | 公開設定摘要；不做完整DB/LLM probe | [src/api/server.mjs:55](../src/api/server.mjs#L55) |
| POST /api/clinical-assistant；/clinical-assistant | question/context/computedAnalysis/history→answer/sources/ragUsed/fallback | 專業Bearer；400/401/403/413/429/5xx | [src/api/server.mjs:79](../src/api/server.mjs#L79) |
| OPTIONS上述兩路徑 | CORS preflight | allowlist；不回個案 | [src/api/server.mjs:77](../src/api/server.mjs#L77) |
| POST/OPTIONS /api/parent-assistant | 問題／最小context→家長回答與來源 | parent handler角色與資料授權 | [src/api/server.mjs:81](../src/api/server.mjs#L81) |
| POST/OPTIONS /api/assistant-email | 允許的收件／摘要／內容欄位→寄送結果 | 獨立角色與10/60s；本次未執行 | [src/api/server.mjs:83](../src/api/server.mjs#L83) |

### B.2 SPA routes（不是後端API）

| path | 來源 |
|---|---|
| / | [src/App.js:422](../src/App.js#L422) |
| /register | [src/App.js:423](../src/App.js#L423) |
| /login | [src/App.js:424](../src/App.js#L424) |
| /clinician-login | [src/App.js:425](../src/App.js#L425) |
| /clinician-apply | [src/App.js:429](../src/App.js#L429) |
| /admin/clinician-applications | [src/App.js:430](../src/App.js#L430) |
| /achievement | [src/App.js:434](../src/App.js#L434) |
| /avatar-room | [src/App.js:435](../src/App.js#L435) |
| /furniture | [src/App.js:436](../src/App.js#L436) |
| /hat-sticker-game | [src/App.js:437](../src/App.js#L437) |
| /child-select | [src/App.js:443](../src/App.js#L443) |
| /mode-select | [src/App.js:444](../src/App.js#L444) |
| /game-menu | [src/App.js:445](../src/App.js#L445) |
| /test-map | [src/App.js:446](../src/App.js#L446) |
| /rest | [src/App.js:447](../src/App.js#L447) |
| /result-pa | [src/App.js:450](../src/App.js#L450) |
| /result-dc | [src/App.js:451](../src/App.js#L451) |
| /training-srt | [src/App.js:454](../src/App.js#L454) |
| /test-srt | [src/App.js:455](../src/App.js#L455) |
| /result-srt | [src/App.js:456](../src/App.js#L456) |
| /result | [src/App.js:459](../src/App.js#L459) |
| /training-picture-memory | [src/App.js:465](../src/App.js#L465) |
| /test-picture-memory | [src/App.js:469](../src/App.js#L469) |
| /result-picture-memory | [src/App.js:473](../src/App.js#L473) |
| /training-cbt | [src/App.js:479](../src/App.js#L479) |
| /test-cbt | [src/App.js:480](../src/App.js#L480) |
| /result-cbt | [src/App.js:481](../src/App.js#L481) |
| /training-linking-balloons | [src/App.js:484](../src/App.js#L484) |
| /test-linking-balloons | [src/App.js:488](../src/App.js#L488) |
| /result-lb | [src/App.js:492](../src/App.js#L492) |
| /training-ari | [src/App.js:495](../src/App.js#L495) |
| /test-ari | [src/App.js:499](../src/App.js#L499) |
| /result-ari | [src/App.js:500](../src/App.js#L500) |
| /training-dccs | [src/App.js:503](../src/App.js#L503) |
| /test-dccs | [src/App.js:507](../src/App.js#L507) |
| /result-dccs | [src/App.js:508](../src/App.js#L508) |
| /training-dcss | [src/App.js:511](../src/App.js#L511) |
| /training-Dcss | [src/App.js:515](../src/App.js#L515) |
| /training-DCCS | [src/App.js:519](../src/App.js#L519) |
| /test-Dcss | [src/App.js:523](../src/App.js#L523) |
| /test-DCCS | [src/App.js:527](../src/App.js#L527) |
| /result-DCCS | [src/App.js:531](../src/App.js#L531) |
| /add-patient | [src/App.js:537](../src/App.js#L537) |
| /clinician-dashboard | [src/App.js:538](../src/App.js#L538) |
| /research-tools | [src/App.js:542](../src/App.js#L542) |
| /research-statistics | [src/App.js:543](../src/App.js#L543) |
| /ai-behavioral-analysis | [src/App.js:544](../src/App.js#L544) |
| /adaptive-recommendation-research | [src/App.js:545](../src/App.js#L545) |
| /longitudinal-dashboard | [src/App.js:546](../src/App.js#L546) |
| /research-professional-dashboard | [src/App.js:547](../src/App.js#L547) |
| /settings | [src/App.js:548](../src/App.js#L548) |
| /parent-results | [src/App.js:549](../src/App.js#L549) |
| * | [src/App.js:555](../src/App.js#L555) |

### B.3 Supabase資料端點

`/rest/v1/<table>` 由SDK與RLS管理；select/insert/update/upsert是否允許依角色policy，不是列在表中就可任意CRUD。動態table參數與後端／管理腳本另見來源。

| table／REST資源 | src中直接字串引用 | Schema證據 |
|---|---|---|
| behavioral_sessions | [src/lib/behavioralSync.js:60](../src/lib/behavioralSync.js#L60)；[src/lib/behavioralSync.js:162](../src/lib/behavioralSync.js#L162)；[src/lib/behavioralSync.js:199](../src/lib/behavioralSync.js#L199) | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:16](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L16)；[supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:17](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L17) |
| behavioral_task_sessions | [src/lib/database.js:372](../src/lib/database.js#L372)；[src/lib/behavioralSync.js:62](../src/lib/behavioralSync.js#L62)；[src/lib/behavioralSync.js:163](../src/lib/behavioralSync.js#L163)；[src/lib/behavioralSync.js:200](../src/lib/behavioralSync.js#L200) | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:35](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L35)；[supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:35](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L35) |
| behavioral_trial_derivations | [src/lib/behavioralSync.js:185](../src/lib/behavioralSync.js#L185)；[src/lib/behavioralSync.js:193](../src/lib/behavioralSync.js#L193)；[src/lib/behavioralSync.js:195](../src/lib/behavioralSync.js#L195) | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:73](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L73)；[supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:72](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L72) |
| behavioral_trials | [src/lib/behavioralSync.js:167](../src/lib/behavioralSync.js#L167) | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:59](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L59)；[supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:58](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L58) |
| clinical_knowledge_chunks | 動態／RPC／管理端；未找到直接src字串from | [supabase/rebuild/05_CREATE_CLINICAL_RAG.sql:35](../supabase/rebuild/05_CREATE_CLINICAL_RAG.sql#L35)；[supabase/migrations/20260807_schema_reconciliation_and_rag.sql:274](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L274) |
| clinical_knowledge_documents | 動態／RPC／管理端；未找到直接src字串from | [supabase/rebuild/05_CREATE_CLINICAL_RAG.sql:9](../supabase/rebuild/05_CREATE_CLINICAL_RAG.sql#L9)；[supabase/migrations/20260807_schema_reconciliation_and_rag.sql:248](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L248) |
| clinician_access_invitations | 動態／RPC／管理端；未找到直接src字串from | [supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:5](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L5) |
| clinician_applications | [src/pages/ClinicianApplicationPage.jsx:24](../src/pages/ClinicianApplicationPage.jsx#L24)；[src/pages/ClinicianApplicationPage.jsx:65](../src/pages/ClinicianApplicationPage.jsx#L65)；[src/pages/ClinicianApplicationPage.jsx:65](../src/pages/ClinicianApplicationPage.jsx#L65)；[src/pages/AdminClinicianApplicationsPage.jsx:7](../src/pages/AdminClinicianApplicationsPage.jsx#L7) | [supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql:84](../supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql#L84) |
| clinician_notes | [src/lib/database.js:302](../src/lib/database.js#L302)；[src/lib/database.js:320](../src/lib/database.js#L320)；[src/pages/ClinicianDashboard.jsx:997](../src/pages/ClinicianDashboard.jsx#L997)；[src/pages/ClinicianDashboard.jsx:1598](../src/pages/ClinicianDashboard.jsx#L1598) | [supabase/rebuild/03_CREATE_NOTES_REMINDERS.sql:5](../supabase/rebuild/03_CREATE_NOTES_REMINDERS.sql#L5) |
| clinician_patient_access | [src/lib/database.js:340](../src/lib/database.js#L340)；[src/pages/ClinicianDashboard.jsx:890](../src/pages/ClinicianDashboard.jsx#L890) | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:30](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L30) |
| clinician_verification_history | 動態／RPC／管理端；未找到直接src字串from | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:24](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L24) |
| game_results | [src/lib/database.js:168](../src/lib/database.js#L168)；[src/lib/database.js:423](../src/lib/database.js#L423)；[src/lib/behavioralSync.js:246](../src/lib/behavioralSync.js#L246)；[src/lib/behavioralSync.js:286](../src/lib/behavioralSync.js#L286)；[src/lib/behavioralSync.js:287](../src/lib/behavioralSync.js#L287)；[src/lib/behavioralSync.js:297](../src/lib/behavioralSync.js#L297)；[src/lib/behavioralSync.js:330](../src/lib/behavioralSync.js#L330)；[src/lib/behavioralSync.js:369](../src/lib/behavioralSync.js#L369)；[src/api/parent-assistant.mjs:78](../src/api/parent-assistant.mjs#L78) | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:38](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L38) |
| honey_mission_progress | [src/pages/GameMenuPage.jsx:308](../src/pages/GameMenuPage.jsx#L308)；[src/pages/GameMenuPage.jsx:325](../src/pages/GameMenuPage.jsx#L325) | [supabase/migrations/20260902_create_honey_mission_progress.sql:2](../supabase/migrations/20260902_create_honey_mission_progress.sql#L2) |
| ml_experiments | [src/lib/database.js:508](../src/lib/database.js#L508)；[src/analytics/ml/experimentTracking.js:35](../src/analytics/ml/experimentTracking.js#L35) | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:98](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L98)；[supabase/migrations/20260730_phase4_ml_experiment_tracking.sql:2](../supabase/migrations/20260730_phase4_ml_experiment_tracking.sql#L2) |
| parent_reminders | [src/lib/database.js:188](../src/lib/database.js#L188)；[src/lib/database.js:202](../src/lib/database.js#L202)；[src/lib/database.js:217](../src/lib/database.js#L217)；[src/lib/database.js:236](../src/lib/database.js#L236)；[src/lib/database.js:265](../src/lib/database.js#L265)；[src/lib/database.js:288](../src/lib/database.js#L288)；[src/pages/SettingsPage.jsx:898](../src/pages/SettingsPage.jsx#L898)；[src/pages/SettingsPage.jsx:923](../src/pages/SettingsPage.jsx#L923)；[src/pages/ClinicianDashboard.jsx:1016](../src/pages/ClinicianDashboard.jsx#L1016)；[src/pages/ClinicianDashboard.jsx:1572](../src/pages/ClinicianDashboard.jsx#L1572) | [supabase/rebuild/03_CREATE_NOTES_REMINDERS.sql:13](../supabase/rebuild/03_CREATE_NOTES_REMINDERS.sql#L13) |
| patient_access_code_attempts | 動態／RPC／管理端；未找到直接src字串from | [supabase/migrations/20260901_create_patient_access_codes.sql:17](../supabase/migrations/20260901_create_patient_access_codes.sql#L17) |
| patient_access_codes | 動態／RPC／管理端；未找到直接src字串from | [supabase/migrations/20260901_create_patient_access_codes.sql:4](../supabase/migrations/20260901_create_patient_access_codes.sql#L4) |
| patient_access_consents | 動態／RPC／管理端；未找到直接src字串from | [supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:28](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L28) |
| patients | [src/lib/database.js:38](../src/lib/database.js#L38)；[src/lib/database.js:108](../src/lib/database.js#L108)；[src/lib/database.js:126](../src/lib/database.js#L126)；[src/lib/database.js:353](../src/lib/database.js#L353)；[src/lib/accessVerification.js:112](../src/lib/accessVerification.js#L112)；[src/lib/accessVerification.js:126](../src/lib/accessVerification.js#L126)；[src/api/parent-assistant.mjs:74](../src/api/parent-assistant.mjs#L74)；[src/pages/ClinicianDashboard.jsx:913](../src/pages/ClinicianDashboard.jsx#L913)；[src/pages/AddPatientPage.jsx:209](../src/pages/AddPatientPage.jsx#L209)；[src/analytics/recommendation/onlineRecommendation.js:81](../src/analytics/recommendation/onlineRecommendation.js#L81) | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:17](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L17) |
| profiles | [src/lib/accessVerification.js:97](../src/lib/accessVerification.js#L97)；[src/api/api-security.mjs:49](../src/api/api-security.mjs#L49)；[src/pages/RegisterPage.jsx:85](../src/pages/RegisterPage.jsx#L85)；[src/pages/LoginPage.jsx:56](../src/pages/LoginPage.jsx#L56)；[src/pages/ClinicianLoginPage.jsx:35](../src/pages/ClinicianLoginPage.jsx#L35)；[src/pages/ClinicianApplicationPage.jsx:19](../src/pages/ClinicianApplicationPage.jsx#L19) | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:7](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L7) |
| recommendation_decisions | [src/analytics/recommendation/onlineRecommendation.js:113](../src/analytics/recommendation/onlineRecommendation.js#L113)；[src/analytics/recommendation/decisionLog.js:7](../src/analytics/recommendation/decisionLog.js#L7)；[src/analytics/recommendation/decisionLog.js:16](../src/analytics/recommendation/decisionLog.js#L16)；[src/analytics/recommendation/decisionLog.js:22](../src/analytics/recommendation/decisionLog.js#L22)；[src/analytics/recommendation/decisionLog.js:32](../src/analytics/recommendation/decisionLog.js#L32) | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:125](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L125)；[supabase/migrations/20260730_phase6_recommendation_decisions.sql:2](../supabase/migrations/20260730_phase6_recommendation_decisions.sql#L2) |
| research_participants | [src/lib/database.js:426](../src/lib/database.js#L426)；[src/lib/behavioralSync.js:139](../src/lib/behavioralSync.js#L139)；[src/analytics/recommendation/onlineRecommendation.js:99](../src/analytics/recommendation/onlineRecommendation.js#L99)；[src/analytics/recommendation/onlineRecommendation.js:103](../src/analytics/recommendation/onlineRecommendation.js#L103) | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:5](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L5)；[supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:6](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L6) |
| security_audit_logs | 動態／RPC／管理端；未找到直接src字串from | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:8](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L8) |

### B.4 SQL函式／RPC／trigger函式完整宣告清冊

26個不同函式名稱；其中trigger／權限helper不是使用者可呼叫的業務REST API。正式EXPOSE／GRANT／overload需核對部署catalog，本次未執行函式。

| 函式 | 用途分類 | 宣告來源／行號 | 直接src字串rpc引用 |
|---|---|---|---|
| can_access_patient | 授權／病患／帳號管理 | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:159](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L159)；[supabase/migrations/20260807_schema_reconciliation_and_rag.sql:45](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L45) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| can_read_research_participant | 所有權檢查／匿名bridge | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:162](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L162)；[supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:109](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L109) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| can_write_research_participant | 所有權檢查／匿名bridge | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:176](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L176)；[supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:131](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L131) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| clinician_create_patient | 授權／病患／帳號管理 | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:243](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L243)；[supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:244](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L244)；[supabase/migrations/20260730_clinician_create_patient.sql:3](../supabase/migrations/20260730_clinician_create_patient.sql#L3)；[supabase/migrations/20260807_schema_reconciliation_and_rag.sql:187](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L187) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| create_my_patient | 授權／病患／帳號管理 | [supabase/rebuild/10_FIX_PATIENT_CREATION_RPC.sql:4](../supabase/rebuild/10_FIX_PATIENT_CREATION_RPC.sql#L4) | [src/lib/database.js:67](../src/lib/database.js#L67) |
| create_patient_access_code | 授權／病患／帳號管理 | [supabase/migrations/20260901_create_patient_access_codes.sql:40](../supabase/migrations/20260901_create_patient_access_codes.sql#L40) | [src/pages/ResultPage_PA.jsx:652](../src/pages/ResultPage_PA.jsx#L652) |
| ensure_research_participant | 所有權檢查／匿名bridge | [supabase/migrations/20260901_fix_recommendation_participant_rpc.sql:3](../supabase/migrations/20260901_fix_recommendation_participant_rpc.sql#L3) | [src/lib/behavioralSync.js:132](../src/lib/behavioralSync.js#L132)；[src/analytics/recommendation/onlineRecommendation.js:94](../src/analytics/recommendation/onlineRecommendation.js#L94) |
| expire_due_clinician_verifications | 授權／病患／帳號管理 | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:263](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L263) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| handle_new_user_profile | 內部trigger/helper或管理用途，依SQL | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:108](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L108)；[supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql:47](../supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql#L47)；[supabase/migrations/20260807_schema_reconciliation_and_rag.sql:84](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L84) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| is_admin | 角色helper／管理 | [supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql:14](../supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql#L14) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| is_professional | 角色helper／管理 | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:145](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L145)；[supabase/migrations/20260807_schema_reconciliation_and_rag.sql:31](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L31) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| match_clinical_knowledge | 向量檢索 | [supabase/rebuild/05_CREATE_CLINICAL_RAG.sql:88](../supabase/rebuild/05_CREATE_CLINICAL_RAG.sql#L88)；[supabase/rebuild/05_CREATE_CLINICAL_RAG.sql:145](../supabase/rebuild/05_CREATE_CLINICAL_RAG.sql#L145)；[supabase/migrations/20260807_schema_reconciliation_and_rag.sql:313](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L313)；[supabase/migrations/20260807_schema_reconciliation_and_rag.sql:347](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L347) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| prevent_profile_role_escalation | 內部trigger/helper或管理用途，依SQL | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:89](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L89)；[supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql:31](../supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql#L31)；[supabase/migrations/20260807_schema_reconciliation_and_rag.sql:106](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L106) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| prevent_raw_behavioral_mutation | 內部trigger/helper或管理用途，依SQL | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:191](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L191)；[supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:151](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L151) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| protect_recommendation_decision | 內部trigger/helper或管理用途，依SQL | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:212](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L212)；[supabase/migrations/20260730_phase6_recommendation_decisions.sql:30](../supabase/migrations/20260730_phase6_recommendation_decisions.sql#L30) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| record_clinician_verification_history | 內部trigger/helper或管理用途，依SQL | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:114](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L114) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| redact_audit_data | 內部trigger/helper或管理用途，依SQL | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:66](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L66) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| redeem_patient_access_code | 授權／病患／帳號管理 | [supabase/migrations/20260901_create_patient_access_codes.sql:68](../supabase/migrations/20260901_create_patient_access_codes.sql#L68) | [src/pages/ClinicianDashboard.jsx:1271](../src/pages/ClinicianDashboard.jsx#L1271) |
| request_patient_access | 授權／病患／帳號管理 | [supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:95](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L95) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| respond_to_access_invitation | 授權／病患／帳號管理 | [supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:144](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L144) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| review_clinician_application | 授權／病患／帳號管理 | [supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql:176](../supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql#L176) | [src/pages/AdminClinicianApplicationsPage.jsx:9](../src/pages/AdminClinicianApplicationsPage.jsx#L9) |
| revoke_patient_access | 授權／病患／帳號管理 | [supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:205](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L205) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| set_clinician_account_status | 授權／病患／帳號管理 | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:187](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L187) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| set_clinician_verification_expiry | 授權／病患／帳號管理 | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:136](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L136) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| set_updated_at | 內部trigger/helper或管理用途，依SQL | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:71](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L71) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |
| write_security_audit_log | 授權／病患／帳號管理 | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:87](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L87) | 可能由動態名稱／SQL內部呼叫；不推定前端使用 |

### B.5 SQL函式的全部版本簽章

42筆宣告（26個名稱，含重建／migration及overload）；參數與回傳型別採原SQL。這是宣告清冊，不代表全部對authenticated暴露Execute。

| 函式 | 參數與default | 回傳 | 來源 |
|---|---|---|---|
| set_updated_at | 無 | trigger | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:71](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L71) |
| prevent_profile_role_escalation | 無 | trigger | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:89](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L89) |
| handle_new_user_profile | 無 | trigger | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:108](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L108) |
| is_professional | target_user_id uuid default auth.uid() | boolean | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:145](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L145) |
| can_access_patient | target_patient_id uuid | boolean | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:159](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L159) |
| clinician_create_patient | p_guardian_email text, p_nickname text, p_full_name text default null, p_birth_date date default null, p_gender text default null | uuid | [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:243](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L243) |
| can_read_research_participant | target_participant_id uuid | boolean | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:162](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L162) |
| can_write_research_participant | target_participant_id uuid | boolean | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:176](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L176) |
| prevent_raw_behavioral_mutation | 無 | trigger | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:191](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L191) |
| protect_recommendation_decision | 無 | trigger | [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:212](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L212) |
| match_clinical_knowledge | query_embedding extensions.vector(384), match_count integer default 8, filter_game_key text default null, filter_ability text default null, similarity_threshold double precision default 0.55 | table ( chunk_id uuid, document_id uuid, title text, authors text, publication_year integer, journal text, source_url text, file_name text, content text, page_number integer, section_title text, game_key text, ability text, population text, similarity double precision ) | [supabase/rebuild/05_CREATE_CLINICAL_RAG.sql:88](../supabase/rebuild/05_CREATE_CLINICAL_RAG.sql#L88) |
| match_clinical_knowledge | query_embedding extensions.vector(384), match_threshold double precision, match_count integer, filter_game_key text, filter_population text | table ( chunk_id uuid, document_id uuid, title text, authors text, publication_year integer, journal text, source_url text, file_name text, content text, page_number integer, section_title text, game_key text, ability text, population text, similarity double precision ) | [supabase/rebuild/05_CREATE_CLINICAL_RAG.sql:145](../supabase/rebuild/05_CREATE_CLINICAL_RAG.sql#L145) |
| is_admin | target_user_id uuid default auth.uid() | boolean | [supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql:14](../supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql#L14) |
| prevent_profile_role_escalation | 無 | trigger | [supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql:31](../supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql#L31) |
| handle_new_user_profile | 無 | trigger | [supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql:47](../supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql#L47) |
| review_clinician_application | target_application_id uuid, decision text, reviewer_note text default null, checked_source text default 'MOHW medical personnel directory' | public.clinician_applications | [supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql:176](../supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql#L176) |
| request_patient_access | target_patient_id uuid, guardian_email text, access_purpose text default 'clinical_follow_up' | public.clinician_access_invitations | [supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:95](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L95) |
| respond_to_access_invitation | target_invitation_id uuid, response text, note text default null | public.clinician_access_invitations | [supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:144](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L144) |
| revoke_patient_access | target_patient_id uuid, target_clinician_id uuid, reason text default null | boolean | [supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:205](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L205) |
| clinician_create_patient | p_guardian_email text, p_nickname text, p_full_name text default null, p_birth_date date default null, p_gender text default null | uuid | [supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:244](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L244) |
| redact_audit_data | source_data jsonb | jsonb | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:66](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L66) |
| write_security_audit_log | 無 | trigger | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:87](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L87) |
| record_clinician_verification_history | 無 | trigger | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:114](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L114) |
| set_clinician_verification_expiry | 無 | trigger | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:136](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L136) |
| set_clinician_account_status | target_user_id uuid, account_action text, admin_note text default null, checked_source text default 'MOHW medical personnel directory' | public.clinician_applications | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:187](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L187) |
| expire_due_clinician_verifications | 無 | integer | [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:263](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L263) |
| create_my_patient | patient_nickname text, patient_full_name text default null, patient_birth_date date default null, patient_gender text default null, patient_avatar text default null, patient_note text default null | public.patients | [supabase/rebuild/10_FIX_PATIENT_CREATION_RPC.sql:4](../supabase/rebuild/10_FIX_PATIENT_CREATION_RPC.sql#L4) |
| clinician_create_patient | p_guardian_email text, p_nickname text, p_full_name text default null, p_birth_date date default null, p_gender text default null | uuid | [supabase/migrations/20260730_clinician_create_patient.sql:3](../supabase/migrations/20260730_clinician_create_patient.sql#L3) |
| can_read_research_participant | target_participant_id uuid | boolean | [supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:109](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L109) |
| can_write_research_participant | target_participant_id uuid | boolean | [supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:131](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L131) |
| prevent_raw_behavioral_mutation | 無 | trigger | [supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:151](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L151) |
| protect_recommendation_decision | 無 | trigger | [supabase/migrations/20260730_phase6_recommendation_decisions.sql:30](../supabase/migrations/20260730_phase6_recommendation_decisions.sql#L30) |
| is_professional | target_user_id uuid default auth.uid() | boolean | [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:31](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L31) |
| can_access_patient | target_patient_id uuid | boolean | [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:45](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L45) |
| handle_new_user_profile | 無 | trigger | [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:84](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L84) |
| prevent_profile_role_escalation | 無 | trigger | [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:106](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L106) |
| clinician_create_patient | p_guardian_email text, p_nickname text, p_full_name text default null, p_birth_date date default null, p_gender text default null | uuid | [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:187](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L187) |
| match_clinical_knowledge | query_embedding extensions.vector(384), match_count integer default 8, filter_game_key text default null, filter_ability text default null, similarity_threshold double precision default 0.55 | table ( chunk_id uuid, document_id uuid, title text, authors text, publication_year integer, journal text, source_url text, file_name text, content text, page_number integer, section_title text, game_key text, ability text, population text, similarity double precision ) | [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:313](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L313) |
| match_clinical_knowledge | query_embedding extensions.vector(384), match_threshold double precision, match_count integer, filter_game_key text, filter_population text | table ( chunk_id uuid, document_id uuid, title text, authors text, publication_year integer, journal text, source_url text, file_name text, content text, page_number integer, section_title text, game_key text, ability text, population text, similarity double precision ) | [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:347](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L347) |
| create_patient_access_code | target_patient_id uuid | table(access_code text, expires_at timestamptz) | [supabase/migrations/20260901_create_patient_access_codes.sql:40](../supabase/migrations/20260901_create_patient_access_codes.sql#L40) |
| redeem_patient_access_code | provided_code text | table(success boolean, patient_id uuid, patient_nickname text, message text) | [supabase/migrations/20260901_create_patient_access_codes.sql:68](../supabase/migrations/20260901_create_patient_access_codes.sql#L68) |
| ensure_research_participant | target_patient_id uuid | uuid | [supabase/migrations/20260901_fix_recommendation_participant_rpc.sql:3](../supabase/migrations/20260901_fix_recommendation_participant_rpc.sql#L3) |

### B.6 Supabase Auth實際呼叫

| SDK方法 | 用途 | 程式引用 |
|---|---|---|
| getSession | 讀SDK目前Session；可能由SDK更新 | [src/utils/assistantEmail.js:10](../src/utils/assistantEmail.js#L10)；[src/pages/ClinicianLoginPage.jsx:71](../src/pages/ClinicianLoginPage.jsx#L71)；[src/pages/ClinicianDashboard.jsx:81](../src/pages/ClinicianDashboard.jsx#L81)；[src/pages/LoginPage.jsx:127](../src/pages/LoginPage.jsx#L127)；[src/utils/parentAssistant.js:29](../src/utils/parentAssistant.js#L29)；[src/utils/parentAssistant.js:39](../src/utils/parentAssistant.js#L39)；[src/components/AssistantEmailControls.jsx:39](../src/components/AssistantEmailControls.jsx#L39) |
| getUser | 向Auth確認使用者 | [src/lib/accessVerification.js:81](../src/lib/accessVerification.js#L81)；[src/pages/ClinicianApplicationPage.jsx:34](../src/pages/ClinicianApplicationPage.jsx#L34)；[src/pages/AddPatientPage.jsx:187](../src/pages/AddPatientPage.jsx#L187)；[src/pages/SettingsPage.jsx:889](../src/pages/SettingsPage.jsx#L889)；[src/analytics/recommendation/onlineRecommendation.js:73](../src/analytics/recommendation/onlineRecommendation.js#L73)；[src/api/api-security.mjs:44](../src/api/api-security.mjs#L44)；[src/lib/database.js:18](../src/lib/database.js#L18) |
| onAuthStateChange | 本機Auth事件訂閱；非獨立REST路由 | [src/lib/accessVerification.js:26](../src/lib/accessVerification.js#L26)；[src/pages/ClinicianApplicationPage.jsx:35](../src/pages/ClinicianApplicationPage.jsx#L35)；[src/pages/ClinicianDashboard.jsx:823](../src/pages/ClinicianDashboard.jsx#L823)；[src/utils/resultSync.js:594](../src/utils/resultSync.js#L594)；[src/components/AssistantEmailControls.jsx:35](../src/components/AssistantEmailControls.jsx#L35)；[src/components/ResultAccessRoute.jsx:156](../src/components/ResultAccessRoute.jsx#L156)；[src/components/ProtectedRoute.jsx:84](../src/components/ProtectedRoute.jsx#L84)；[src/components/professional/ProfessionalWorkspaceContext.jsx:19](../src/components/professional/ProfessionalWorkspaceContext.jsx#L19) |
| resetPasswordForEmail | 密碼重設信 | [src/pages/LoginPage.jsx:159](../src/pages/LoginPage.jsx#L159) |
| signInWithPassword | 密碼登入 | [src/pages/ClinicianApplicationPage.jsx:53](../src/pages/ClinicianApplicationPage.jsx#L53)；[src/pages/ClinicianLoginPage.jsx:141](../src/pages/ClinicianLoginPage.jsx#L141)；[src/pages/LoginPage.jsx:100](../src/pages/LoginPage.jsx#L100) |
| signOut | 登出 | [src/pages/ClinicianApplicationPage.jsx:74](../src/pages/ClinicianApplicationPage.jsx#L74)；[src/pages/ClinicianApplicationPage.jsx:75](../src/pages/ClinicianApplicationPage.jsx#L75)；[src/pages/ClinicianLoginPage.jsx:56](../src/pages/ClinicianLoginPage.jsx#L56)；[src/pages/ClinicianLoginPage.jsx:65](../src/pages/ClinicianLoginPage.jsx#L65)；[src/pages/ClinicianLoginPage.jsx:76](../src/pages/ClinicianLoginPage.jsx#L76)；[src/pages/ClinicianLoginPage.jsx:88](../src/pages/ClinicianLoginPage.jsx#L88)；[src/pages/ClinicianLoginPage.jsx:154](../src/pages/ClinicianLoginPage.jsx#L154)；[src/pages/ClinicianLoginPage.jsx:160](../src/pages/ClinicianLoginPage.jsx#L160)；[src/pages/ClinicianDashboard.jsx:884](../src/pages/ClinicianDashboard.jsx#L884)；[src/pages/ClinicianDashboard.jsx:1242](../src/pages/ClinicianDashboard.jsx#L1242)；[src/pages/LoginPage.jsx:69](../src/pages/LoginPage.jsx#L69) |
| signUp | 註冊 | [src/lib/authRegistration.js:6](../src/lib/authRegistration.js#L6) |

本次未呼叫上述登入、註冊、密碼重設或寄信方法；只讀知識庫client停用persistSession／autoRefreshToken。Token更新由SDK與已有auth狀態邏輯管理；帳號失效與儲存失敗分開提示。

<a id="c92"></a>
## 92. 附錄 C：資料庫字典

以下按 repo SQL 的 CREATE TABLE 與 ALTER TABLE ADD COLUMN 盤點，逐表列欄位宣告／default／check／unique／FK，保留定義來源與行號；同表不同版本定義分列，不能假定本機 SQL 等同正式 catalog。reset／rollback 檔不當成有效建表來源，亦未執行任何 SQL。動態 SQL／JSON payload 的任務欄位另外由 mapper 與 protocol 定義，不能自行增加成關聯欄位。

目前來源清冊有 **23個不同表名、32個CREATE TABLE版本定義、9條ADD COLUMN語句**。重複CREATE用於重建／migration相容，不是32張實體表。以下欄位採原始SQL宣告，constraint列亦保留；JSONB內部遊戲欄位不在此關聯欄位數內。

### C.1 profiles — [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:7](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L7)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key references auth.users(id) on delete cascade |
| email | email text |
| full_name | full_name text |
| role | role text not null default 'guardian'     check (role in ('guardian', 'parent', 'clinician', 'medical', 'doctor')) |
| created_at | created_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |

### C.2 patients — [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:17](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L17)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| guardian_id | guardian_id uuid not null references auth.users(id) on delete cascade |
| nickname | nickname text not null check (length(btrim(nickname)) between 1 and 50) |
| full_name | full_name text |
| birth_date | birth_date date check (birth_date is null or birth_date &lt;= current_date) |
| gender | gender text |
| avatar | avatar text |
| note | note text |
| created_at | created_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |

### C.3 clinician_patient_access — [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:30](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L30)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| clinician_id | clinician_id uuid not null references auth.users(id) on delete cascade |
| patient_id | patient_id uuid not null references public.patients(id) on delete cascade |
| created_at | created_at timestamptz not null default now() |
| unique | unique (clinician_id, patient_id) |

### C.4 game_results — [supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql:38](../supabase/rebuild/01_CREATE_AUTH_PATIENTS_RESULTS.sql#L38)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id text primary key |
| patient_id | patient_id uuid not null references public.patients(id) on delete cascade |
| guardian_id | guardian_id uuid not null references auth.users(id) on delete cascade |
| game_id | game_id text |
| game_name | game_name text |
| mode | mode text check (mode is null or mode in ('test', 'training')) |
| difficulty | difficulty text |
| score | score numeric not null default 0 |
| stars | stars integer not null default 0 check (stars &gt;= 0) |
| accuracy | accuracy numeric not null default 0 check (accuracy &gt;= 0 and accuracy &lt;= 100) |
| avg_reaction_time | avg_reaction_time numeric not null default 0 check (avg_reaction_time &gt;= 0) |
| total_trials | total_trials integer not null default 0 check (total_trials &gt;= 0) |
| correct_count | correct_count integer not null default 0 check (correct_count &gt;= 0) |
| error_count | error_count integer not null default 0 check (error_count &gt;= 0) |
| started_at | started_at timestamptz |
| finished_at | finished_at timestamptz not null default now() |
| payload | payload jsonb not null default '{}'::jsonb |
| created_at | created_at timestamptz not null default now() |
| check | check (started_at is null or finished_at &gt;= started_at) |
| check | check (correct_count &lt;= total_trials) |
| check | check (error_count &lt;= total_trials) |

### C.5 clinician_notes — [supabase/rebuild/03_CREATE_NOTES_REMINDERS.sql:5](../supabase/rebuild/03_CREATE_NOTES_REMINDERS.sql#L5)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| clinician_id | clinician_id uuid not null references auth.users(id) on delete cascade |
| patient_id | patient_id uuid not null references public.patients(id) on delete cascade |
| note | note text not null check (length(btrim(note)) between 1 and 10000) |
| created_at | created_at timestamptz not null default now() |

### C.6 parent_reminders — [supabase/rebuild/03_CREATE_NOTES_REMINDERS.sql:13](../supabase/rebuild/03_CREATE_NOTES_REMINDERS.sql#L13)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| clinician_id | clinician_id uuid not null references auth.users(id) on delete cascade |
| patient_id | patient_id uuid not null references public.patients(id) on delete cascade |
| reminder_type | reminder_type text not null default 'custom' |
| title | title text |
| message | message text not null check (length(btrim(message)) between 1 and 5000) |
| status | status text not null default 'unread'     check (status in ('unread', 'read', 'done')) |
| read_at | read_at timestamptz |
| created_at | created_at timestamptz not null default now() |
| check | check (status = 'unread' or read_at is not null) |

### C.7 research_participants — [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:5](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L5)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| patient_id | patient_id uuid not null unique references public.patients(id) on delete cascade |
| participant_status | participant_status text not null default 'active'     check (participant_status in ('active', 'withdrawn', 'archived')) |
| created_at | created_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |

### C.8 behavioral_sessions — [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:16](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L16)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key |
| participant_id | participant_id uuid not null references public.research_participants(id) on delete restrict |
| session_type | session_type text not null default 'single_task_session' |
| assessment_or_training | assessment_or_training text not null     check (assessment_or_training in ('assessment', 'training')) |
| started_at | started_at timestamptz |
| completed_at | completed_at timestamptz |
| device_information | device_information jsonb not null default '{}'::jsonb |
| task_order | task_order text[] not null default '{}'::text[] |
| session_status | session_status text not null default 'in_progress'     check (session_status in ('in_progress', 'completed', 'interrupted', 'abandoned')) |
| source_result_id | source_result_id text unique references public.game_results(id) on delete set null |
| schema_version | schema_version text not null |
| created_at | created_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |
| check | check (completed_at is null or started_at is null or completed_at &gt;= started_at) |

### C.9 behavioral_task_sessions — [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:35](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L35)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key |
| session_id | session_id uuid not null references public.behavioral_sessions(id) on delete cascade |
| task_code | task_code text not null check (task_code in ('CBT', 'PM', 'SRT', 'ARI', 'LB', 'DCCS')) |
| task_name | task_name text not null |
| task_order_index | task_order_index integer not null default 1 check (task_order_index &gt; 0) |
| difficulty | difficulty text |
| started_at | started_at timestamptz |
| completed_at | completed_at timestamptz |
| total_trials | total_trials integer not null default 0 check (total_trials &gt;= 0) |
| correct_trials | correct_trials integer not null default 0 check (correct_trials &gt;= 0) |
| incorrect_trials | incorrect_trials integer not null default 0 check (incorrect_trials &gt;= 0) |
| mean_reaction_time_ms | mean_reaction_time_ms numeric check (mean_reaction_time_ms is null or mean_reaction_time_ms &gt;= 0) |
| completion_status | completion_status text not null default 'in_progress'     check (completion_status in ('in_progress', 'completed', 'interrupted', 'abandoned')) |
| raw_task_data | raw_task_data jsonb not null default '{}'::jsonb |
| raw_schema_version | raw_schema_version text not null |
| created_at | created_at timestamptz not null default now() |
| unique | unique (session_id, task_order_index) |
| check | check (correct_trials &lt;= total_trials) |
| check | check (incorrect_trials &lt;= total_trials) |
| check | check (completed_at is null or started_at is null or completed_at &gt;= started_at) |

### C.10 behavioral_trials — [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:59](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L59)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key |
| task_session_id | task_session_id uuid not null references public.behavioral_task_sessions(id) on delete cascade |
| source_trial_key | source_trial_key text not null |
| trial_index | trial_index integer check (trial_index is null or trial_index &gt;= 0) |
| occurred_at | occurred_at timestamptz |
| received_at | received_at timestamptz not null default now() |
| raw_data | raw_data jsonb not null |
| raw_schema_version | raw_schema_version text not null |
| raw_data_sha256 | raw_data_sha256 text |
| created_at | created_at timestamptz not null default now() |
| unique | unique (task_session_id, source_trial_key) |

### C.11 behavioral_trial_derivations — [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:73](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L73)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| trial_id | trial_id uuid not null references public.behavioral_trials(id) on delete cascade |
| participant_id | participant_id uuid not null references public.research_participants(id) on delete restrict |
| task_name | task_name text not null |
| task_code | task_code text not null check (task_code in ('CBT', 'PM', 'SRT', 'ARI', 'LB', 'DCCS')) |
| trial_index | trial_index integer |
| stimulus | stimulus jsonb |
| condition | condition text |
| difficulty | difficulty text |
| expected_response | expected_response jsonb |
| actual_response | actual_response jsonb |
| is_correct | is_correct boolean |
| reaction_time_ms | reaction_time_ms numeric check (reaction_time_ms is null or reaction_time_ms &gt;= 0) |
| error_type | error_type text |
| task_specific_metadata | task_specific_metadata jsonb not null default '{}'::jsonb |
| valid_trial | valid_trial boolean not null |
| exclusion_reasons | exclusion_reasons text[] not null default '{}'::text[] |
| processing_version | processing_version text not null |
| is_current | is_current boolean not null default true |
| processed_at | processed_at timestamptz not null default now() |
| unique | unique (trial_id, processing_version) |
| check | check (not valid_trial or cardinality(exclusion_reasons) = 0) |

### C.12 ml_experiments — [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:98](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L98)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id text primary key |
| created_by | created_by uuid not null default auth.uid() references auth.users(id) on delete restrict |
| dataset_version | dataset_version text not null |
| feature_version | feature_version text not null |
| ml_pipeline_version | ml_pipeline_version text not null |
| research_question | research_question text |
| result_path | result_path text |
| target_definition | target_definition text not null |
| target_type | target_type text not null check (target_type in ('classification', 'regression')) |
| model_name | model_name text not null |
| hyperparameters | hyperparameters jsonb not null default '{}'::jsonb |
| random_seed | random_seed integer not null |
| split_method | split_method text not null     check (split_method in ('ParticipantHoldout + GroupKFold', 'ParticipantHoldout + StratifiedGroupKFold')) |
| train_participants | train_participants jsonb not null |
| validation_participants | validation_participants jsonb not null |
| test_participants | test_participants jsonb not null |
| metrics | metrics jsonb not null |
| class_distribution | class_distribution jsonb |
| training_time_ms | training_time_ms integer check (training_time_ms is null or training_time_ms &gt;= 0) |
| training_timestamp | training_timestamp timestamptz not null |
| code_model_version | code_model_version text |
| data_mode | data_mode text not null default 'observed_research' check (data_mode = 'observed_research') |
| created_at | created_at timestamptz not null default now() |

### C.13 recommendation_decisions — [supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql:125](../supabase/rebuild/04_CREATE_RESEARCH_RECOMMENDATION.sql#L125)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id text primary key |
| participant_id | participant_id uuid not null references public.research_participants(id) on delete restrict |
| created_by | created_by uuid not null default auth.uid() references auth.users(id) on delete restrict |
| recommendation_timestamp | recommendation_timestamp timestamptz not null |
| recommendation_version | recommendation_version text not null |
| policy_name | policy_name text not null |
| policy_version | policy_version text not null |
| reward_version | reward_version text not null |
| context | context jsonb not null |
| available_actions | available_actions jsonb not null |
| selected_action | selected_action jsonb not null |
| predicted_reward | predicted_reward numeric |
| exploration | exploration boolean not null default false |
| actual_outcome | actual_outcome jsonb |
| actual_reward | actual_reward numeric check (actual_reward is null or actual_reward between 0 and 1) |
| reward_components | reward_components jsonb |
| outcome_recorded_at | outcome_recorded_at timestamptz |
| created_at | created_at timestamptz not null default now() |
| check | check (     (actual_outcome is null and actual_reward is null and outcome_recorded_at is null)     or (actual_outcome is not null and actual_reward is not null and outcome_recorded_at is not null)   ) |

### C.14 clinical_knowledge_documents — [supabase/rebuild/05_CREATE_CLINICAL_RAG.sql:9](../supabase/rebuild/05_CREATE_CLINICAL_RAG.sql#L9)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| title | title text not null |
| authors | authors text |
| publication_year | publication_year integer check (publication_year is null or publication_year between 1800 and 2200) |
| journal | journal text |
| source_url | source_url text |
| file_name | file_name text not null |
| file_path | file_path text |
| file_hash | file_hash text not null unique |
| document_type | document_type text not null default 'research_article' |
| category | category text |
| game_key | game_key text |
| ability | ability text |
| population | population text not null default 'GENERAL' |
| age_min | age_min numeric check (age_min is null or age_min &gt;= 0) |
| age_max | age_max numeric check (age_max is null or age_max &gt;= 0) |
| evidence_level | evidence_level text not null default 'unknown' |
| is_core | is_core boolean not null default false |
| is_active | is_active boolean not null default true |
| requires_review | requires_review boolean not null default true |
| created_at | created_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |
| check | check (age_min is null or age_max is null or age_max &gt;= age_min) |

### C.15 clinical_knowledge_chunks — [supabase/rebuild/05_CREATE_CLINICAL_RAG.sql:35](../supabase/rebuild/05_CREATE_CLINICAL_RAG.sql#L35)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| document_id | document_id uuid not null references public.clinical_knowledge_documents(id) on delete cascade |
| chunk_index | chunk_index integer not null check (chunk_index &gt;= 0) |
| content | content text not null check (length(btrim(content)) &gt; 0) |
| page_number | page_number integer check (page_number is null or page_number &gt; 0) |
| section_title | section_title text |
| category | category text |
| game_key | game_key text |
| ability | ability text |
| population | population text not null default 'GENERAL' |
| token_count | token_count integer check (token_count is null or token_count &gt;= 0) |
| embedding | embedding extensions.vector(384) not null |
| created_at | created_at timestamptz not null default now() |
| unique | unique (document_id, chunk_index) |

### C.16 clinician_applications — [supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql:84](../supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql#L84)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| user_id | user_id uuid not null unique references auth.users(id) on delete cascade |
| legal_name | legal_name text not null check (length(btrim(legal_name)) between 2 and 100) |
| profession_type | profession_type text not null check (profession_type in (     'physician',     'clinical_psychologist',     'occupational_therapist',     'physical_therapist',     'speech_therapist',     'nurse',     'other'   )) |
| profession_type_other | profession_type_other text |
| practice_city | practice_city text not null check (length(btrim(practice_city)) between 2 and 50) |
| institution_name | institution_name text not null check (length(btrim(institution_name)) between 2 and 200) |
| department | department text |
| license_number | license_number text |
| institutional_email | institutional_email text |
| institution_phone | institution_phone text |
| verification_document_path | verification_document_path text |
| status | status text not null default 'pending' check (status in (     'pending', 'needs_more_info', 'approved', 'rejected', 'suspended', 'expired'   )) |
| applicant_declaration | applicant_declaration boolean not null default false     check (applicant_declaration) |
| privacy_consent_at | privacy_consent_at timestamptz not null |
| submitted_at | submitted_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |
| reviewed_by | reviewed_by uuid references auth.users(id) on delete set null |
| reviewed_at | reviewed_at timestamptz |
| verification_source | verification_source text |
| verification_checked_at | verification_checked_at timestamptz |
| review_note | review_note text |
| check | check (profession_type &lt;&gt; 'other' or nullif(btrim(profession_type_other), '') is not null) |
| check | check (institutional_email is null or institutional_email ~* '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$') |
| check | check (     (status in ('pending', 'needs_more_info') and reviewed_at is null)     or (status in ('approved', 'rejected', 'suspended', 'expired') and reviewed_at is not null)   ) |

### C.17 clinician_access_invitations — [supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:5](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L5)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| clinician_id | clinician_id uuid not null references auth.users(id) on delete cascade |
| guardian_id | guardian_id uuid not null references auth.users(id) on delete cascade |
| patient_id | patient_id uuid not null references public.patients(id) on delete cascade |
| initiated_by | initiated_by uuid not null references auth.users(id) on delete restrict |
| status | status text not null default 'pending'     check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'expired')) |
| purpose | purpose text not null default 'clinical_follow_up'     check (length(btrim(purpose)) between 3 and 500) |
| requested_at | requested_at timestamptz not null default now() |
| expires_at | expires_at timestamptz not null default (now() + interval '14 days') |
| responded_at | responded_at timestamptz |
| response_note | response_note text |
| created_at | created_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |
| check | check (expires_at &gt; requested_at) |
| check | check (     (status = 'pending' and responded_at is null)     or (status &lt;&gt; 'pending' and responded_at is not null)   ) |

### C.18 patient_access_consents — [supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql:28](../supabase/rebuild/08_CREATE_ACCESS_CONSENT.sql#L28)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| invitation_id | invitation_id uuid not null unique references public.clinician_access_invitations(id) on delete restrict |
| clinician_id | clinician_id uuid not null references auth.users(id) on delete restrict |
| guardian_id | guardian_id uuid not null references auth.users(id) on delete restrict |
| patient_id | patient_id uuid not null references public.patients(id) on delete cascade |
| consent_status | consent_status text not null default 'granted'     check (consent_status in ('granted', 'revoked')) |
| consent_scope | consent_scope text[] not null default array[     'patient_profile' |
| constraint | 'game_results' |
| constraint | 'clinical_notes' |
| constraint | 'research_views'   ]::text[] |
| granted_at | granted_at timestamptz not null default now() |
| revoked_at | revoked_at timestamptz |
| revoked_by | revoked_by uuid references auth.users(id) on delete set null |
| revocation_reason | revocation_reason text |
| created_at | created_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |
| check | check (     (consent_status = 'granted' and revoked_at is null and revoked_by is null)     or (consent_status = 'revoked' and revoked_at is not null and revoked_by is not null)   ) |

### C.19 security_audit_logs — [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:8](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L8)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id bigint generated always as identity primary key |
| occurred_at | occurred_at timestamptz not null default now() |
| actor_id | actor_id uuid references auth.users(id) on delete set null |
| actor_role | actor_role text |
| event_type | event_type text not null |
| target_table | target_table text not null |
| target_record_id | target_record_id text |
| old_data | old_data jsonb |
| new_data | new_data jsonb |
| request_id | request_id text |
| created_at | created_at timestamptz not null default now() |

### C.20 clinician_verification_history — [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:24](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L24)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id bigint generated always as identity primary key |
| application_id | application_id uuid not null references public.clinician_applications(id) on delete restrict |
| clinician_user_id | clinician_user_id uuid not null references auth.users(id) on delete restrict |
| previous_status | previous_status text |
| new_status | new_status text not null |
| reviewer_id | reviewer_id uuid references auth.users(id) on delete set null |
| verification_source | verification_source text |
| verification_checked_at | verification_checked_at timestamptz |
| verification_expires_at | verification_expires_at timestamptz |
| review_note | review_note text |
| recorded_at | recorded_at timestamptz not null default now() |

### C.21 research_participants — [supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:6](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L6)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| patient_id | patient_id uuid not null unique references public.patients(id) on delete cascade |
| participant_status | participant_status text not null default 'active' check (participant_status in ('active', 'withdrawn', 'archived')) |
| created_at | created_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |

### C.22 behavioral_sessions — [supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:17](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L17)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| participant_id | participant_id uuid not null references public.research_participants(id) on delete restrict |
| session_type | session_type text not null default 'single_task_session' |
| assessment_or_training | assessment_or_training text not null check (assessment_or_training in ('assessment', 'training')) |
| started_at | started_at timestamptz |
| completed_at | completed_at timestamptz |
| device_information | device_information jsonb not null default '{}'::jsonb |
| task_order | task_order text[] not null default '{}'::text[] |
| session_status | session_status text not null default 'in_progress'     check (session_status in ('in_progress', 'completed', 'interrupted', 'abandoned')) |
| source_result_id | source_result_id text unique |
| schema_version | schema_version text not null |
| created_at | created_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |
| check | check (completed_at is null or started_at is null or completed_at &gt;= started_at) |

### C.23 behavioral_task_sessions — [supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:35](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L35)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| session_id | session_id uuid not null references public.behavioral_sessions(id) on delete cascade |
| task_code | task_code text not null check (task_code in ('CBT', 'PM', 'SRT', 'ARI', 'LB', 'DCCS')) |
| task_name | task_name text not null |
| task_order_index | task_order_index integer not null default 1 check (task_order_index &gt; 0) |
| difficulty | difficulty text |
| started_at | started_at timestamptz |
| completed_at | completed_at timestamptz |
| total_trials | total_trials integer not null default 0 check (total_trials &gt;= 0) |
| correct_trials | correct_trials integer not null default 0 check (correct_trials &gt;= 0) |
| incorrect_trials | incorrect_trials integer not null default 0 check (incorrect_trials &gt;= 0) |
| mean_reaction_time_ms | mean_reaction_time_ms numeric |
| completion_status | completion_status text not null default 'in_progress'     check (completion_status in ('in_progress', 'completed', 'interrupted', 'abandoned')) |
| raw_task_data | raw_task_data jsonb not null default '{}'::jsonb |
| raw_schema_version | raw_schema_version text not null |
| created_at | created_at timestamptz not null default now() |
| unique | unique (session_id, task_order_index) |
| check | check (completed_at is null or started_at is null or completed_at &gt;= started_at) |

### C.24 behavioral_trials — [supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:58](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L58)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| task_session_id | task_session_id uuid not null references public.behavioral_task_sessions(id) on delete cascade |
| source_trial_key | source_trial_key text not null |
| trial_index | trial_index integer |
| occurred_at | occurred_at timestamptz |
| received_at | received_at timestamptz not null default now() |
| raw_data | raw_data jsonb not null |
| raw_schema_version | raw_schema_version text not null |
| raw_data_sha256 | raw_data_sha256 text |
| created_at | created_at timestamptz not null default now() |

### C.25 behavioral_trial_derivations — [supabase/migrations/20260730_phase1_behavioral_data_architecture.sql:72](../supabase/migrations/20260730_phase1_behavioral_data_architecture.sql#L72)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| trial_id | trial_id uuid not null references public.behavioral_trials(id) on delete cascade |
| participant_id | participant_id uuid not null references public.research_participants(id) on delete restrict |
| task_name | task_name text not null |
| task_code | task_code text not null check (task_code in ('CBT', 'PM', 'SRT', 'ARI', 'LB', 'DCCS')) |
| trial_index | trial_index integer |
| stimulus | stimulus jsonb |
| condition | condition text |
| difficulty | difficulty text |
| expected_response | expected_response jsonb |
| actual_response | actual_response jsonb |
| is_correct | is_correct boolean |
| reaction_time_ms | reaction_time_ms numeric |
| error_type | error_type text |
| task_specific_metadata | task_specific_metadata jsonb not null default '{}'::jsonb |
| valid_trial | valid_trial boolean not null |
| exclusion_reasons | exclusion_reasons text[] not null default '{}'::text[] |
| processing_version | processing_version text not null |
| is_current | is_current boolean not null default true |
| processed_at | processed_at timestamptz not null default now() |
| unique | unique (trial_id, processing_version) |
| check | check (not valid_trial or cardinality(exclusion_reasons) = 0) |

### C.26 ml_experiments — [supabase/migrations/20260730_phase4_ml_experiment_tracking.sql:2](../supabase/migrations/20260730_phase4_ml_experiment_tracking.sql#L2)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id text primary key |
| created_by | created_by uuid not null default auth.uid() references auth.users(id) on delete restrict |
| dataset_version | dataset_version text not null |
| feature_version | feature_version text not null |
| ml_pipeline_version | ml_pipeline_version text not null |
| target_definition | target_definition text not null |
| target_type | target_type text not null check (target_type in ('classification', 'regression')) |
| model_name | model_name text not null |
| hyperparameters | hyperparameters jsonb not null default '{}'::jsonb |
| random_seed | random_seed integer not null |
| split_method | split_method text not null check (split_method in ('ParticipantHoldout + GroupKFold', 'ParticipantHoldout + StratifiedGroupKFold')) |
| train_participants | train_participants jsonb not null |
| validation_participants | validation_participants jsonb not null |
| test_participants | test_participants jsonb not null |
| metrics | metrics jsonb not null |
| class_distribution | class_distribution jsonb |
| training_time_ms | training_time_ms integer check (training_time_ms &gt;= 0) |
| training_timestamp | training_timestamp timestamptz not null |
| code_model_version | code_model_version text |
| data_mode | data_mode text not null default 'observed_research' check (data_mode = 'observed_research') |
| created_at | created_at timestamptz not null default now() |

### C.27 recommendation_decisions — [supabase/migrations/20260730_phase6_recommendation_decisions.sql:2](../supabase/migrations/20260730_phase6_recommendation_decisions.sql#L2)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id text primary key |
| participant_id | participant_id uuid not null references public.research_participants(id) on delete restrict |
| created_by | created_by uuid not null default auth.uid() references auth.users(id) on delete restrict |
| recommendation_timestamp | recommendation_timestamp timestamptz not null |
| recommendation_version | recommendation_version text not null |
| policy_name | policy_name text not null |
| policy_version | policy_version text not null |
| reward_version | reward_version text not null |
| context | context jsonb not null |
| available_actions | available_actions jsonb not null |
| selected_action | selected_action jsonb not null |
| predicted_reward | predicted_reward numeric |
| exploration | exploration boolean not null default false |
| actual_outcome | actual_outcome jsonb |
| actual_reward | actual_reward numeric check (actual_reward is null or (actual_reward &gt;= 0 and actual_reward &lt;= 1)) |
| reward_components | reward_components jsonb |
| outcome_recorded_at | outcome_recorded_at timestamptz |
| created_at | created_at timestamptz not null default now() |
| check | check ((actual_outcome is null and actual_reward is null) or (actual_outcome is not null and actual_reward is not null)) |

### C.28 clinical_knowledge_documents — [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:248](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L248)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| title | title text not null |
| authors | authors text |
| publication_year | publication_year integer check (publication_year is null or publication_year between 1800 and 2200) |
| journal | journal text |
| source_url | source_url text |
| file_name | file_name text not null |
| file_path | file_path text |
| file_hash | file_hash text not null unique |
| document_type | document_type text not null default 'research_article' |
| category | category text |
| game_key | game_key text |
| ability | ability text |
| population | population text not null default 'GENERAL' |
| age_min | age_min numeric check (age_min is null or age_min &gt;= 0) |
| age_max | age_max numeric check (age_max is null or age_max &gt;= 0) |
| evidence_level | evidence_level text not null default 'unknown' |
| is_core | is_core boolean not null default false |
| is_active | is_active boolean not null default true |
| requires_review | requires_review boolean not null default true |
| created_at | created_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |
| check | check (age_min is null or age_max is null or age_max &gt;= age_min) |

### C.29 clinical_knowledge_chunks — [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:274](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L274)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| document_id | document_id uuid not null references public.clinical_knowledge_documents(id) on delete cascade |
| chunk_index | chunk_index integer not null check (chunk_index &gt;= 0) |
| content | content text not null check (length(btrim(content)) &gt; 0) |
| page_number | page_number integer check (page_number is null or page_number &gt; 0) |
| section_title | section_title text |
| category | category text |
| game_key | game_key text |
| ability | ability text |
| population | population text not null default 'GENERAL' |
| token_count | token_count integer check (token_count is null or token_count &gt;= 0) |
| embedding | embedding extensions.vector(384) not null |
| created_at | created_at timestamptz not null default now() |
| unique | unique (document_id, chunk_index) |

### C.30 patient_access_codes — [supabase/migrations/20260901_create_patient_access_codes.sql:4](../supabase/migrations/20260901_create_patient_access_codes.sql#L4)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id uuid primary key default gen_random_uuid() |
| patient_id | patient_id uuid not null references public.patients(id) on delete cascade |
| guardian_id | guardian_id uuid not null references auth.users(id) on delete cascade |
| code_hash | code_hash text not null |
| expires_at | expires_at timestamptz not null |
| consumed_at | consumed_at timestamptz |
| consumed_by | consumed_by uuid references auth.users(id) on delete set null |
| created_at | created_at timestamptz not null default now() |
| check | check (expires_at &gt; created_at) |
| check | check ((consumed_at is null and consumed_by is null) or (consumed_at is not null and consumed_by is not null)) |

### C.31 patient_access_code_attempts — [supabase/migrations/20260901_create_patient_access_codes.sql:17](../supabase/migrations/20260901_create_patient_access_codes.sql#L17)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| id | id bigint generated always as identity primary key |
| clinician_id | clinician_id uuid not null references auth.users(id) on delete cascade |
| attempted_at | attempted_at timestamptz not null default now() |
| succeeded | succeeded boolean not null default false |

### C.32 honey_mission_progress — [supabase/migrations/20260902_create_honey_mission_progress.sql:2](../supabase/migrations/20260902_create_honey_mission_progress.sql#L2)

| 欄位／constraint | 型別、default、限制／FK原始宣告 |
|---|---|
| patient_id | patient_id uuid primary key references public.patients(id) on delete cascade |
| round | round integer not null default 1 check (round between 1 and 5) |
| daily_stars | daily_stars jsonb not null default '{}'::jsonb |
| credited_stages | credited_stages jsonb not null default '{}'::jsonb |
| effective_training_days | effective_training_days text[] not null default '{}'::text[] |
| last_effective_training_date | last_effective_training_date date |
| milestone_completed_at | milestone_completed_at timestamptz |
| created_at | created_at timestamptz not null default now() |
| updated_at | updated_at timestamptz not null default now() |

### C.33 ADD COLUMN版本差異

| 來源 | 原始ALTER宣告 |
|---|---|
| [supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql:7](../supabase/rebuild/07_CREATE_CLINICIAN_APPLICATIONS.sql#L7) | alter table public.profiles   add constraint profiles_role_check   check (role in (     'guardian', 'parent', 'clinician', 'medical', 'doctor',     'clinician_applicant', 'admin'   )); |
| [supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql:4](../supabase/rebuild/09_CREATE_SECURITY_AUDIT_AND_ACCOUNT_LIFECYCLE.sql#L4) | alter table public.clinician_applications   add column if not exists verification_expires_at timestamptz; |
| [supabase/migrations/20260730_phase9_experiment_registry.sql:2](../supabase/migrations/20260730_phase9_experiment_registry.sql#L2) | alter table public.ml_experiments add column if not exists research_question text; |
| [supabase/migrations/20260730_phase9_experiment_registry.sql:3](../supabase/migrations/20260730_phase9_experiment_registry.sql#L3) | alter table public.ml_experiments add column if not exists result_path text; |
| [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:11](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L11) | alter table public.profiles add column if not exists full_name text; |
| [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:12](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L12) | alter table public.patients add column if not exists full_name text; |
| [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:13](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L13) | alter table public.parent_reminders add column if not exists title text; |
| [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:14](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L14) | alter table public.parent_reminders add column if not exists read_at timestamptz; |
| [supabase/migrations/20260807_schema_reconciliation_and_rag.sql:17](../supabase/migrations/20260807_schema_reconciliation_and_rag.sql#L17) | alter table public.parent_reminders   add constraint parent_reminders_status_check   check (status in ('unread', 'read', 'done')) not valid; |

以上SQL含ON DELETE CASCADE等設計語意，僅供閱讀；本次未執行重建、刪除、migration或rollback。完整policy/trigger/function body以列出的原檔為證；正式實例parity仍BLOCKED。

<a id="c93"></a>
## 93. 附錄 D：六項遊戲完整規格

主文第19–24章逐任務描述構念／故事／素材／操作，以下補充精確實作與端點差異。所有正式成績均受完整性／版本條件限制；所有訓練模式使用各自 protocol，不從 SRT 正式 pilot 改寫共享設定。

| 任務 | 正式 trial／時間精確設定 | 結束／中斷 | 重要限制 |
|---|---|---|---|
| SRT | 480000ms；本機1200顯示／1200視窗；SOA2000/3000；3normal+1rotten隨機；01葡萄02蘋果 | 剩餘不足完整1200不開新題；未完成視窗標技術無效，不當漏答 | 正式部署仍舊500ms／SOA1000/3000；不是相同 protocol |
| PM | span2..7，各2題最多12；顯示5秒、答15秒；候選 min(2m,12) | 同span連兩錯、連兩逾時或完成12題 | 合法提早停止≠傳輸缺漏；只看最終提交不等於全部點擊過程 |
| CBT | 固定九石；span2..7各2題最多12；單步800ms＋gap260ms；答15秒 | 同span兩失敗、連兩逾時或完成；技術離開另標 | 正式還有6秒無首次點擊的閒置提示，顯示約1100ms；需記錄協助 |
| DCCS | **01／02皆4張正常＋4張袋圖；實際正式 bank=4色＋4種類＋4袋內顏色=12題** | 各階段先練習連續2正確再正式；無正式作答硬秒數 | builder 上限6/8/6但素材只有4組且去重，不能宣稱正式20題；dualRule bank存在但未納入formalSets |
| ARI | 正式20題、聲音前500ms、playing後5000ms；01豬羊02牛猴；不重播 | 未開始可限定安全重試；部分播放後故障技術中斷；保存有效Trial | 聲音長度取素材實際音訊，不宣稱全部固定同秒數 |
| LB | 第一段單色1..10；第二段20候選／10目標兩色交替；無訓練15/20秒硬限制 | 完成路徑；退出／技術中斷另記 | 現在是門牌點擊，不是用滑鼠拖線連氣球；wrong不前進、可修正 |

DCCS 精確題數由 `dccsAssessmentVersions` 四種 color×type 組合、`pickDiverseDccsCards` 去重與 `formalSets=[color,type,bagColor]` 共同決定。`Math.min(6,normalCards.length)` 不能脫離素材長度讀成固定 6；02 同樣四組。此差異也提醒既有文件／設計目標與實際 bank 需要並列。

各任務前導／結尾及正式／訓練 page、練習元件、音訊、analyzer、scoring 位置逐列由下面索引提供；沒有統一所有任務都要答同一數量練習題的規則。

| 任務 | 正式／訓練頁 | protocol／副本 | 練習／計分／analyzer |
|---|---|---|---|
| SRT | [src/pages/TestPage_SRT.jsx:1](../src/pages/TestPage_SRT.jsx#L1)；[src/pages/TrainingPage_SRT.jsx:1](../src/pages/TrainingPage_SRT.jsx#L1) | [src/utils/srtProtocol.js:1](../src/utils/srtProtocol.js#L1)；正式config見E04–E09 | [src/utils/srtScoring.js:1](../src/utils/srtScoring.js#L1)；[src/ai/srtTrainingAnalyzer.js:1](../src/ai/srtTrainingAnalyzer.js#L1) |
| PM | [src/pages/TestPage_PM.jsx:1](../src/pages/TestPage_PM.jsx#L1)；[src/pages/TrainingPage_PM.jsx:1](../src/pages/TrainingPage_PM.jsx#L1) | [src/utils/pmProtocol.js:1](../src/utils/pmProtocol.js#L1)；正式config見E04–E09 | [src/utils/pmScoring.js:1](../src/utils/pmScoring.js#L1)；[src/ai/pmTrainingAnalyzer.js:1](../src/ai/pmTrainingAnalyzer.js#L1) |
| CBT | [src/pages/TestPage_CBT.jsx:1](../src/pages/TestPage_CBT.jsx#L1)；[src/pages/TrainingPage_CBT.jsx:1](../src/pages/TrainingPage_CBT.jsx#L1) | [src/utils/cbtProtocol.js:1](../src/utils/cbtProtocol.js#L1)；正式config見E04–E09 | [src/utils/cbtScoring.js:1](../src/utils/cbtScoring.js#L1)；[src/ai/cbtTrainingAnalyzer.js:1](../src/ai/cbtTrainingAnalyzer.js#L1) |
| DCCS | [src/pages/TestPage_DCCS.jsx:1](../src/pages/TestPage_DCCS.jsx#L1)；[src/pages/TrainingPage_DCCS.jsx:1](../src/pages/TrainingPage_DCCS.jsx#L1) | [src/utils/dccsTrainingProtocol.js:1](../src/utils/dccsTrainingProtocol.js#L1)；正式config見E04–E09 | [src/utils/dccsScoring.js:1](../src/utils/dccsScoring.js#L1)；[src/ai/dccsTrainingAnalyzer.js:1](../src/ai/dccsTrainingAnalyzer.js#L1) |
| ARI | [src/pages/TestPage_ARI.jsx:1](../src/pages/TestPage_ARI.jsx#L1)；[src/pages/TrainingPage_ARI.jsx:1](../src/pages/TrainingPage_ARI.jsx#L1) | [src/utils/ariProtocol.js:1](../src/utils/ariProtocol.js#L1)；正式config見E04–E09 | [src/utils/ariScoring.js:1](../src/utils/ariScoring.js#L1)；[src/ai/ariTrainingAnalyzer.js:1](../src/ai/ariTrainingAnalyzer.js#L1) |
| LB | [src/pages/TestPage_LB.jsx:1](../src/pages/TestPage_LB.jsx#L1)；[src/pages/TrainingPage_LB.jsx:1](../src/pages/TrainingPage_LB.jsx#L1) | [src/utils/lbProtocol.js:1](../src/utils/lbProtocol.js#L1)；正式config見E04–E09 | [src/utils/lbScoring.js:1](../src/utils/lbScoring.js#L1)；[src/ai/lbTrainingAnalyzer.js:1](../src/ai/lbTrainingAnalyzer.js#L1) |

### D.1 六任務實際計分與星級

來源：六Scoring模組；Implemented／靜態。這些分數是專題工程量尺，不是標準化T分數／百分等級。analyzer升降級、UI星星、UCB reward三者公式不同。

| 任務 | 分數主體 | 星級／重要guard |
|---|---|---|
| SRT | accuracy35、speed25、stability15、attention10、inhibition10、reward-search5；可用項重新正規化；正式無gold獨立加分 | 基本80→3、60→2、否則1；另看資料量／正確／漏答／抑制／協助上限 |
| PM | accuracy50＋memory35（difficulty12/span13/high-load10）＋process15；RT與SD不進主分 | 有題且completion≥.3才給星；80/60為3/2；逾時率≥.3/.5/.8有分數扣除與上限 |
| CBT | span30＋weighted accuracy25＋sequence15＋independence15＋stability10＋speed5，再扣逾時／重播／救援／提示／疲勞 | training 3/2分數82/55；test85/60，另加weighted accuracy、獨立span、救援與提示等guard |
| DCCS | 正式無dualRule時switch40%、accuracy25%、inhibition20%、basic10%、RT5%；缺項重正規化；訓練依級別weights | 正式3星需switch資料、switch及overall≥.75、perseverative≤1、score≥80；2星門檻見函式；訓練依starRule |
| ARI | accuracy40＋speed20＋inhibition15＋timeout10＋stability10＋attention5，行為扣分及completion reliability | 正式3星score≥82/acc≥80/timeout≤20；2星60/55/45。training3星78/75/25；2星55/50/50；零題0星 |
| LB | rule35%＋switch25%＋speed15%＋stability15%＋interference10%，再選擇性age adjustment | 3星score≥80/accuracy≥75/switch≥65；2星score≥55/accuracy≥50；無題另回空資料 |

LB的applyAgeAdjustment在caller提供有效年齡時≤3歲+5、≥5歲−2、夾限0–100；此規則在程式存在，未取得常模校準證據，不能稱統計年齡標準化。ARI舊cat/dog欄位保留相容，新動物副本不能因此被說成仍只用貓狗音。CBT正式6秒idle hint亦影響clean／independence，需同條件比較。

以下保留各分數與星級核心函式作精確補充；normalize與metric上游需連同原檔查核。

### D.1 src/utils/srtScoring.js

來源：[SCORE_WEIGHTS：33](../src/utils/srtScoring.js#L33)。

```javascript
SCORE_WEIGHTS = {
  accuracy: 35,
  speed: 25,
  stability: 15,
  attention: 10,
  inhibition: 10,
  rewardSearch: 5,
}
```

來源：[getAccuracyScore：694](../src/utils/srtScoring.js#L694)。

```javascript
function getAccuracyScore(
  accuracyPercent
) {
  if (
    !Number.isFinite(
      accuracyPercent
    )
  ) {
    return null;
  }

  return roundNumber(
    clamp(
      accuracyPercent / 100,
      0,
      1
    ) * SCORE_WEIGHTS.accuracy,
    0
  );
}
```

來源：[getSpeedScore：715](../src/utils/srtScoring.js#L715)。

```javascript
function getSpeedScore(
  avgReactionTime
) {
  if (
    avgReactionTime === null ||
    !Number.isFinite(
      avgReactionTime
    )
  ) {
    return null;
  }

  if (avgReactionTime <= 500) {
    return 25;
  }

  if (avgReactionTime <= 650) {
    return 22;
  }

  if (avgReactionTime <= 850) {
    return 18;
  }

  if (avgReactionTime <= 1100) {
    return 13;
  }

  if (avgReactionTime <= 1400) {
    return 8;
  }

  return 4;
}
```

來源：[getStabilityScore：750](../src/utils/srtScoring.js#L750)。

```javascript
function getStabilityScore(rtStd) {
  if (
    rtStd === null ||
    !Number.isFinite(rtStd)
  ) {
    return null;
  }

  if (rtStd <= 120) {
    return 15;
  }

  if (rtStd <= 180) {
    return 13;
  }

  if (rtStd <= 260) {
    return 10;
  }

  if (rtStd <= 400) {
    return 7;
  }

  if (rtStd <= 600) {
    return 4;
  }

  return 2;
}
```

來源：[getAttentionScore：781](../src/utils/srtScoring.js#L781)。

```javascript
function getAttentionScore(
  attentionRtSlowingMs,
  attentionDataSufficient
) {
  if (
    !attentionDataSufficient ||
    attentionRtSlowingMs === null ||
    !Number.isFinite(
      attentionRtSlowingMs
    )
  ) {
    return null;
  }

  if (
    attentionRtSlowingMs <= 50
  ) {
    return 10;
  }

  if (
    attentionRtSlowingMs <= 120
  ) {
    return 8;
  }

  if (
    attentionRtSlowingMs <= 220
  ) {
    return 6;
  }

  if (
    attentionRtSlowingMs <= 350
  ) {
    return 4;
  }

  return 2;
}
```

來源：[getInhibitionScore：822](../src/utils/srtScoring.js#L822)。

```javascript
function getInhibitionScore({
  rottenClickRate,
  rottenTotal,
}) {
  if (
    rottenTotal <
    MIN_SPECIAL_TRIALS
  ) {
    return null;
  }

  if (
    !Number.isFinite(
      rottenClickRate
    )
  ) {
    return null;
  }

  if (rottenClickRate <= 5) {
    return 10;
  }

  if (rottenClickRate <= 15) {
    return 8;
  }

  if (rottenClickRate <= 30) {
    return 6;
  }

  if (rottenClickRate <= 45) {
    return 3;
  }

  return 1;
}
```

來源：[getRewardSearchScore：860](../src/utils/srtScoring.js#L860)。

```javascript
function getRewardSearchScore({
  goldenHitRate,
  goldenTotal,
}) {
  if (
    goldenTotal <
    MIN_SPECIAL_TRIALS
  ) {
    return null;
  }

  if (
    !Number.isFinite(
      goldenHitRate
    )
  ) {
    return null;
  }

  if (goldenHitRate >= 85) {
    return 5;
  }

  if (goldenHitRate >= 65) {
    return 4;
  }

  if (goldenHitRate >= 45) {
    return 3;
  }

  if (goldenHitRate >= 25) {
    return 2;
  }

  return 1;
}
```

來源：[getBaseStarRating：999](../src/utils/srtScoring.js#L999)。

```javascript
function getBaseStarRating(
  totalScore
) {
  if (totalScore >= 80) {
    return 3;
  }

  if (totalScore >= 60) {
    return 2;
  }

  return 1;
}
```

來源：[getStarGuards：1013](../src/utils/srtScoring.js#L1013)。

```javascript
function getStarGuards({
  accuracyPercent,
  missRate,
  rottenClickRate,
  rottenTotal,
  assistedRate,
  scoringDataSufficient,
}) {
  let maxStars = 3;
  const reasons = [];

  if (!scoringDataSufficient) {
    maxStars = Math.min(
      maxStars,
      2
    );

    reasons.push(
      "scoring_data_insufficient"
    );
  }

  if (
    Number.isFinite(
      accuracyPercent
    ) &&
    accuracyPercent < 60
  ) {
    maxStars = Math.min(
      maxStars,
      1
    );

    reasons.push(
      "accuracy_below_60"
    );
  }

  if (
    Number.isFinite(missRate) &&
    missRate > 35
  ) {
    maxStars = Math.min(
      maxStars,
      1
    );

    reasons.push(
      "miss_rate_above_35"
    );
  }

  if (
    rottenTotal >=
      MIN_SPECIAL_TRIALS &&
    Number.isFinite(
      rottenClickRate
    ) &&
    rottenClickRate > 40
  ) {
    maxStars = Math.min(
      maxStars,
      2
    );

    reasons.push(
      "rotten_click_rate_above_40"
    );
  }

  if (
    Number.isFinite(
      assistedRate
    ) &&
    assistedRate > 40
  ) {
    maxStars = Math.min(
      maxStars,
      2
    );

    reasons.push(
      "assisted_rate_above_40"
    );
  }

  return {
    maxStars,
    reasons,
  };
}
```

來源：[getStarRating：1105](../src/utils/srtScoring.js#L1105)。

```javascript
function getStarRating(
  totalScore,
  guards
) {
  const baseStars =
    getBaseStarRating(
      totalScore
    );

  return Math.max(
    1,
    Math.min(
      baseStars,
      guards?.maxStars ?? 3
    )
  );
}
```

### D.1 src/utils/pmScoring.js

來源：[getAccuracyScore：145](../src/utils/pmScoring.js#L145)。

```javascript
function getAccuracyScore(accuracyRate) {
  if (typeof accuracyRate !== "number" || Number.isNaN(accuracyRate)) return 0;
  return roundNumber(clamp(accuracyRate, 0, 1) * 50, 0);
}
```

來源：[getMemoryScore：150](../src/utils/pmScoring.js#L150)。

```javascript
function getMemoryScore({
  highestPassedLevel,
  highestSuccessfulDifficulty,
  memorySpan,
  highLoadAccuracyRate,
}) {
  const safeDifficulty =
    typeof highestSuccessfulDifficulty === "number" &&
    highestSuccessfulDifficulty > 0
      ? highestSuccessfulDifficulty
      : highestPassedLevel;

  const difficultyPart = clamp(
    (safeDifficulty / MAX_PM_DIFFICULTY_LEVEL) * 12,
    0,
    12
  );
  const spanPart = clamp((memorySpan / MAX_PM_MEMORY_SPAN) * 13, 0, 13);
  const highLoadPart = clamp(highLoadAccuracyRate, 0, 1) * 10;

  return roundNumber(difficultyPart + spanPart + highLoadPart, 0);
}
```

來源：[getAttentionScore：186](../src/utils/pmScoring.js#L186)。

```javascript
function getAttentionScore({
  accuracyRate,
  timeoutRate,
  wrongTapRate,
  deselectRate,
}) {
  let score = 15;

  score += accuracyRate * 2;
  score -= timeoutRate * 9;
  score -= wrongTapRate * 4;
  // A correction remains in the click history; it does not reduce the main score.

  if (timeoutRate >= 0.8) score -= 6;
  else if (timeoutRate >= 0.5) score -= 3;

  return roundNumber(clamp(score, 0, 15), 0);
}
```

來源：[getStarRating：215](../src/utils/pmScoring.js#L215)。

```javascript
function getStarRating(totalScore, { totalLevels = 0, completionRate = 1 } = {}) {
  if (totalLevels <= 0) return 0;
  if (completionRate < MIN_COMPLETION_RATE_FOR_STARS) return 0;

  if (totalScore >= 80) return 3;
  if (totalScore >= 60) return 2;
  return 1;
}
```

### D.1 src/utils/cbtScoring.js

來源：[getWeightedCorrectValue：274](../src/utils/cbtScoring.js#L274)。

```javascript
function getWeightedCorrectValue(record = {}) {
  if (!record.isCorrect) return 0;
  if (record.cleanCorrect) return 1;
  if (record.rescueCorrect) return 0.55;
  if (record.attemptType === "replay") return 0.7;
  if (record.attemptType === "rescue") return 0.5;

  if (
    record.usedReplay ||
    record.usedHint ||
    record.idleHintShown ||
    record.wasRescued ||
    record.supportWasUsed
  ) {
    return 0.75;
  }

  return 1;
}
```

來源：[getSpanScore：1016](../src/utils/cbtScoring.js#L1016)。

```javascript
function getSpanScore({
  effectiveSpan,
  independentSpan,
  assistedSpan,
  averageMicroDifficultyOrder,
}) {
  const spanValue = safeNumber(effectiveSpan, 0);

  let baseScore = 0;

  if (spanValue >= 7) baseScore = 30;
  else if (spanValue >= 6.5) baseScore = 28;
  else if (spanValue >= 6) baseScore = 26;
  else if (spanValue >= 5.5) baseScore = 24;
  else if (spanValue >= 5) baseScore = 22;
  else if (spanValue >= 4.5) baseScore = 19;
  else if (spanValue >= 4) baseScore = 17;
  else if (spanValue >= 3.5) baseScore = 14;
  else if (spanValue >= 3) baseScore = 12;
  else if (spanValue >= 2.5) baseScore = 9;
  else if (spanValue >= 2) baseScore = 7;
  else if (spanValue >= 1) baseScore = 4;

  const independentBonus =
    independentSpan >= 6 ? 2 : independentSpan >= 5 ? 1 : 0;

  const assistedPenalty = assistedSpan > independentSpan ? 1 : 0;

  const difficultyBonus =
    averageMicroDifficultyOrder >= 4
      ? 2
      : averageMicroDifficultyOrder >= 3
      ? 1
      : 0;

  return clamp(
    baseScore + independentBonus + difficultyBonus - assistedPenalty,
    0,
    30
  );
}
```

來源：[getWeightedAccuracyScore：1058](../src/utils/cbtScoring.js#L1058)。

```javascript
function getWeightedAccuracyScore(weightedAccuracyRate) {
  return roundNumber(clamp01(weightedAccuracyRate) * 25, 0);
}
```

來源：[getSequenceScore：1062](../src/utils/cbtScoring.js#L1062)。

```javascript
function getSequenceScore(sequenceMatchPercent) {
  const score = safeNumber(sequenceMatchPercent, 0);

  if (score >= 90) return 15;
  if (score >= 75) return 12;
  if (score >= 60) return 9;
  if (score >= 40) return 6;
  if (score >= 20) return 3;

  return 0;
}
```

來源：[getIndependenceScore：1120](../src/utils/cbtScoring.js#L1120)。

```javascript
function getIndependenceScore({
  totalTrials,
  totalReplayCount,
  replayTrialCount,
  usedHintCount,
  idleHintShownCount,
  rescueTrialCount,
  firstTryAccuracyRate,
}) {
  if (!totalTrials || totalTrials <= 0) return 0;

  const replayRate = replayTrialCount / totalTrials;
  const averageReplayCount = totalReplayCount / totalTrials;
  const hintRate = usedHintCount / totalTrials;
  const idleHintRate = idleHintShownCount / totalTrials;
  const rescueRate = rescueTrialCount / totalTrials;

  let score = 15;

  if (averageReplayCount >= 1.5) score -= 5;
  else if (averageReplayCount >= 1) score -= 4;
  else if (averageReplayCount >= 0.5) score -= 2;
  else if (averageReplayCount > 0) score -= 1;

  if (replayRate >= 0.6) score -= 3;
  else if (replayRate >= 0.35) score -= 2;
  else if (replayRate >= 0.15) score -= 1;

  if (hintRate >= 0.6) score -= 3;
  else if (hintRate >= 0.3) score -= 2;
  else if (hintRate > 0) score -= 1;

  if (idleHintRate >= 0.6) score -= 3;
  else if (idleHintRate >= 0.35) score -= 2;
  else if (idleHintRate > 0) score -= 1;

  if (rescueRate >= 0.5) score -= 4;
  else if (rescueRate >= 0.3) score -= 3;
  else if (rescueRate >= 0.15) score -= 1;

  if (firstTryAccuracyRate >= 0.85) score += 1;
  else if (firstTryAccuracyRate < 0.4) score -= 2;

  return clamp(score, 0, 15);
}
```

來源：[getStarRating：1175](../src/utils/cbtScoring.js#L1175)。

```javascript
function getStarRating({
  mode,
  totalTrials,
  totalScore,
  weightedAccuracyRate,
  accuracyPercent,
  independentSpan,
  rawSpan,
  timeoutRate,
  totalReplayCount,
  replayTrialCount,
  rescueTrialCount,
  dominantMicroDifficultyKey,
  averageMicroDifficultyOrder,
  idleHintRate,
}) {
  if (!totalTrials || totalTrials <= 0) return 0;

  const averageKey = getMicroDifficultyByOrder(averageMicroDifficultyOrder);
  const dominantKey = normalizeMicroDifficultyKey(dominantMicroDifficultyKey);
  const expectedSpan = getExpectedSpanByMicroDifficulty(averageKey);

  const replayRate = totalTrials > 0 ? replayTrialCount / totalTrials : 0;
  const averageReplayCount = totalTrials > 0 ? totalReplayCount / totalTrials : 0;
  const rescueRate = totalTrials > 0 ? rescueTrialCount / totalTrials : 0;

  const isTraining = mode !== "test";

  let stars = 1;

  const threeStarScore = isTraining ? 82 : 85;
  const twoStarScore = isTraining ? 55 : 60;
  const twoStarAccuracy = isTraining ? 50 : 55;

  if (
    totalScore >= threeStarScore &&
    weightedAccuracyRate >= 0.8 &&
    accuracyPercent >= 80 &&
    independentSpan >= expectedSpan &&
    timeoutRate < 0.2 &&
    replayRate <= 0.35 &&
    averageReplayCount <= 0.4 &&
    rescueRate <= 0.25 &&
    idleHintRate <= 0.35
  ) {
    stars = 3;
  } else if (
    totalScore >= twoStarScore &&
    weightedAccuracyRate >= 0.55 &&
    accuracyPercent >= twoStarAccuracy &&
    rawSpan >= Math.max(2, expectedSpan - 1)
  ) {
    stars = 2;
  }

  if (stars === 3 && independentSpan < expectedSpan) stars = 2;
  if (stars === 3 && rescueRate > 0.25) stars = 2;
  if (stars === 3 && averageReplayCount > 0.6) stars = 2;
  if (stars === 3 && idleHintRate > 0.4) stars = 2;
  if (stars === 2 && weightedAccuracyRate < 0.5) stars = 1;

  return Math.min(
    stars,
    getDifficultyStarCapByMicroDifficulty(dominantKey, mode)
  );
}
```

### D.1 src/utils/dccsScoring.js

來源：[calculateTrainingLevelScore：1397](../src/utils/dccsScoring.js#L1397)。

```javascript
function calculateTrainingLevelScore(metrics, difficulty) {
  const {
    difficulty: normalizedDifficulty,
    config,
  } = getDifficultyConfig(difficulty);

  const scoreSource = {
    ...metrics,
    responseStabilityScore: clamp(
      metrics.responseStabilityScore,
      0,
      100
    ),
  };

  const totalScore = calculateWeightedScore(
    config.weights,
    scoreSource
  );

  const primaryRuleAccuracy =
    getPrimaryRuleAccuracy(config, scoreSource);

  const hasSwitchTrials =
    scoreSource.postSwitchTrials > 0;

  const hasInterferenceTrials =
    scoreSource.interferenceTrials > 0;

  const interferenceControl =
    scoreSource.interferenceControl;

  const perseverativeErrors =
    safeInteger(scoreSource.perseverativeErrors, 0);

  let stars = 1;

  if (config.starRule === "singleRule") {
    if (
      totalScore >= 85 &&
      primaryRuleAccuracy >= 0.8 &&
      scoreSource.firstTryAccuracy >= 0.7
    ) {
      stars = 3;
    } else if (
      totalScore >= 60 &&
      primaryRuleAccuracy >= 0.55
    ) {
      stars = 2;
    }
  }

  if (config.starRule === "clearSwitch") {
    if (
      hasSwitchTrials &&
      scoreSource.postSwitchAccuracy >= 0.7 &&
      totalScore >= 80
    ) {
      stars = 3;
    } else if (
      hasSwitchTrials &&
      scoreSource.postSwitchAccuracy >= 0.5 &&
      totalScore >= 55
    ) {
      stars = 2;
    }
  }

  if (config.starRule === "switchMaintain") {
    if (
      hasSwitchTrials &&
      scoreSource.postSwitchAccuracy >= 0.7 &&
      totalScore >= 80 &&
      perseverativeErrors <= 1
    ) {
      stars = 3;
    } else if (
      hasSwitchTrials &&
      scoreSource.postSwitchAccuracy >= 0.5 &&
      totalScore >= 55
    ) {
      stars = 2;
    }
  }

  if (config.starRule === "interference") {
    if (
      hasSwitchTrials &&
      hasInterferenceTrials &&
      scoreSource.postSwitchAccuracy >= 0.7 &&
      scoreSource.interferenceAccuracy >= 0.65 &&
      interferenceControl !== null &&
      interferenceControl >= 0.75 &&
      perseverativeErrors <= 1 &&
      totalScore >= 80
    ) {
      stars = 3;
    } else if (
      hasSwitchTrials &&
      hasInterferenceTrials &&
      scoreSource.postSwitchAccuracy >= 0.5 &&
      scoreSource.interferenceAccuracy >= 0.5 &&
      interferenceControl !== null &&
      interferenceControl >= 0.55 &&
      totalScore >= 55
    ) {
      stars = 2;
    }
  }

  if (config.starRule === "testLike") {
    if (
      hasSwitchTrials &&
      scoreSource.postSwitchAccuracy >= 0.75 &&
      scoreSource.accuracy >= 0.75 &&
      perseverativeErrors <= 1 &&
      totalScore >= 80
    ) {
      stars = 3;
    } else if (
      hasSwitchTrials &&
      scoreSource.postSwitchAccuracy >= 0.5 &&
      scoreSource.accuracy >= 0.55 &&
      totalScore >= 55
    ) {
      stars = 2;
    }
  }

  return {
    totalScore,
    stars,

    difficulty: normalizedDifficulty,
    difficultyLevel: config.level,
    difficultyLabel: config.label,
    difficultyTitle: config.title,
    difficultyCategory: config.category,

    abilityFocus: config.abilityFocus,
    scoringMode: "training",
    scoringWeights: config.weights,
    starRule: config.starRule,
    minimumReliableTrials: config.minimumTrials,
  };
}
```

來源：[calculateFormalTestScore：1548](../src/utils/dccsScoring.js#L1548)。

```javascript
function calculateFormalTestScore(metrics) {
  const hasSwitchData =
    metrics.postSwitchTrials > 0;

  const hasDualRuleData =
    metrics.dualRuleTrials > 0;

  const hasInhibitionData =
    metrics.hasInhibitionData === true;

  const basicRuleAccuracy = (() => {
    if (
      metrics.colorTrials > 0 &&
      metrics.typeTrials > 0
    ) {
      return (
        metrics.colorAccuracy +
        metrics.typeAccuracy
      ) / 2;
    }

    if (metrics.colorTrials > 0) {
      return metrics.colorAccuracy;
    }

    if (metrics.typeTrials > 0) {
      return metrics.typeAccuracy;
    }

    return metrics.accuracy;
  })();

  /*
   * 正式測驗基礎權重：
   * 規則切換 40%
   * 整體正確率 25%
   * 抑制舊規則 20%
   * 基本規則理解 10%
   * 反應時間 5%
   *
   * 缺少某類資料時，會重新正規化剩餘權重，
   * 避免缺少干擾題卻直接獲得滿分。
   */
  const components = [
    {
      key: "dualRuleScore",
      available: hasDualRuleData,
      weight: 0.35,
      score: metrics.dualRuleAccuracy * 100,
    },
    {
      key: "switchScore",
      available: hasSwitchData,
      weight: hasDualRuleData ? 0.25 : 0.4,
      score: metrics.postSwitchAccuracy * 100,
    },
    {
      key: "accuracyScore",
      available: metrics.totalTrials > 0,
      weight: hasDualRuleData ? 0 : 0.25,
      score: metrics.accuracy * 100,
    },
    {
      key: "perseverativeScore",
      available: hasInhibitionData,
      weight: 0.2,
      score:
        metrics.interferenceControl === null
          ? 0
          : metrics.interferenceControl * 100,
    },
    {
      key: "ruleScore",
      available: metrics.totalTrials > 0,
      weight: 0.1,
      score: basicRuleAccuracy * 100,
    },
    {
      key: "reactionTimeScore",
      available: metrics.avgReactionTime > 0,
      weight: hasDualRuleData ? 0.1 : 0.05,
      score: getReactionTimeScore(
        metrics.avgReactionTime
      ),
    },
  ];

  const availableComponents =
    components.filter((component) => component.available);

  const activeWeight =
    availableComponents.reduce(
      (sum, component) => sum + component.weight,
      0
    );

  const totalScore =
    activeWeight > 0
      ? Math.round(
          clamp(
            availableComponents.reduce(
              (sum, component) =>
                sum +
                component.score * component.weight,
              0
            ) / activeWeight,
            0,
            100
          )
        )
      : 0;

  const componentScores = {};

  components.forEach((component) => {
    componentScores[component.key] =
      component.available
        ? Math.round(component.score)
        : null;
  });

  let stars = 1;

  if (
    hasSwitchData &&
    (!hasDualRuleData || metrics.dualRuleAccuracy >= 0.75) &&
    metrics.postSwitchAccuracy >= 0.75 &&
    metrics.accuracy >= 0.75 &&
    metrics.perseverativeErrors <= 1 &&
    totalScore >= 80
  ) {
    stars = 3;
  } else if (
    hasSwitchData &&
    (!hasDualRuleData || metrics.dualRuleAccuracy >= 0.5) &&
    metrics.postSwitchAccuracy >= 0.5 &&
    metrics.accuracy >= 0.55 &&
    totalScore >= 55
  ) {
    stars = 2;
  }

  return {
    totalScore,
    stars,
    scoringMode: "test",
    minimumReliableTrials: 4,

    ...componentScores,

    colorScore: componentScores.ruleScore,
  };
}
```

### D.1 src/utils/ariScoring.js

來源：[getAccuracyScore：444](../src/utils/ariScoring.js#L444)。

```javascript
function getAccuracyScore(accuracyPercent) {
  return (
    roundNumber(
      clamp(accuracyPercent, 0, 100) * 0.4,
      1
    ) ?? 0
  );
}
```

來源：[getSpeedScore：579](../src/utils/ariScoring.js#L579)。

```javascript
function getSpeedScore(speedAbility) {
  return (
    roundNumber(
      clamp(speedAbility, 0, 100) * 0.2,
      1
    ) ?? 0
  );
}
```

來源：[getInhibitionScore：603](../src/utils/ariScoring.js#L603)。

```javascript
function getInhibitionScore(inhibitionAbility) {
  return (
    roundNumber(
      clamp(inhibitionAbility, 0, 100) * 0.15,
      1
    ) ?? 0
  );
}
```

來源：[getTimeoutScore：620](../src/utils/ariScoring.js#L620)。

```javascript
function getTimeoutScore(timeoutAbility) {
  return (
    roundNumber(
      clamp(timeoutAbility, 0, 100) * 0.1,
      1
    ) ?? 0
  );
}
```

來源：[getStabilityScore：691](../src/utils/ariScoring.js#L691)。

```javascript
function getStabilityScore(stabilityAbility) {
  return (
    roundNumber(
      clamp(stabilityAbility, 0, 100) * 0.1,
      1
    ) ?? 0
  );
}
```

來源：[getAttentionScore：752](../src/utils/ariScoring.js#L752)。

```javascript
function getAttentionScore(attentionAbility) {
  return (
    roundNumber(
      clamp(attentionAbility, 0, 100) * 0.05,
      1
    ) ?? 0
  );
}
```

來源：[getBehaviorPenalty：765](../src/utils/ariScoring.js#L765)。

```javascript
function getBehaviorPenalty({
  randomClickCount,
  prematureClickCount,
  repeatedClickCount,
  totalTrials,
}) {
  if (totalTrials <= 0) {
    return 0;
  }

  const normalizedFactor = Math.min(
    1,
    12 / Math.max(totalTrials, 1)
  );

  /*
    過早反應已影響正確率與抑制控制，
    不再額外以 anticipationCount 重複扣分。
  */
  const rawPenalty =
    randomClickCount * 0.35 +
    prematureClickCount * 0.45 +
    repeatedClickCount * 0.25;

  return (
    roundNumber(
      clamp(
        rawPenalty * normalizedFactor,
        0,
        8
      ),
      1
    ) ?? 0
  );
}
```

來源：[applyDataReliabilityAdjustment：818](../src/utils/ariScoring.js#L818)。

```javascript
function applyDataReliabilityAdjustment({
  score,
  totalTrials,
  expectedTrials,
}) {
  if (totalTrials <= 0) {
    return 0;
  }

  const minimumReliableTrials = Math.max(
    4,
    Math.ceil(expectedTrials * 0.5)
  );

  if (totalTrials >= minimumReliableTrials) {
    return score;
  }

  const reliability = clamp(
    totalTrials /
      minimumReliableTrials,
    0,
    1
  );

  return score * (
    0.55 +
    reliability * 0.45
  );
}
```

來源：[getStarRating：853](../src/utils/ariScoring.js#L853)。

```javascript
function getStarRating({
  mode,
  totalScore,
  accuracyPercent,
  timeoutRate,
  totalTrials,
}) {
  if (totalTrials <= 0) {
    return 0;
  }

  if (mode === "training") {
    if (
      totalScore >= 78 &&
      accuracyPercent >= 75 &&
      timeoutRate <= 25
    ) {
      return 3;
    }

    if (
      totalScore >= 55 &&
      accuracyPercent >= 50 &&
      timeoutRate <= 50
    ) {
      return 2;
    }

    return 1;
  }

  if (
    totalScore >= 82 &&
    accuracyPercent >= 80 &&
    timeoutRate <= 20
  ) {
    return 3;
  }

  if (
    totalScore >= 60 &&
    accuracyPercent >= 55 &&
    timeoutRate <= 45
  ) {
    return 2;
  }

  return 1;
}
```

### D.1 src/utils/lbScoring.js

來源：[DEFAULT_OPTIONS：14](../src/utils/lbScoring.js#L14)。

```javascript
DEFAULT_OPTIONS = {
  mode: "test",
  difficulty: "normal",
  childAge: null,

  // LB 類型屬於規則判斷 + 規則切換任務
  // 幼兒作答不應只看速度，因此速度只佔 15%
  maxReactionTime: 5000,
  idealReactionTime: 900,

  // 全錯、全逾時或正確 RT 不足時，用於阻斷 NaN 的安全保底值
  fallbackReactionTime: 2500,
}
```

來源：[calculateProcessingSpeedScore：285](../src/utils/lbScoring.js#L285)。

```javascript
function calculateProcessingSpeedScore(avgReactionTime, options, correctRtCount) {
  if (!Number.isFinite(avgReactionTime) || avgReactionTime <= 0) return 0;

  // 全錯或全逾時時，不用保底 RT 人為灌高速度分數
  if (correctRtCount <= 0) return 0;

  const ideal = toNumber(
    options.idealReactionTime,
    DEFAULT_OPTIONS.idealReactionTime
  );
  const max = toNumber(
    options.maxReactionTime,
    DEFAULT_OPTIONS.maxReactionTime
  );

  if (max <= ideal) return 0;
  if (avgReactionTime <= ideal) return 100;

  const score = 100 - ((avgReactionTime - ideal) / (max - ideal)) * 100;
  return Math.round(clamp(score));
}
```

來源：[calculateStabilityScore：307](../src/utils/lbScoring.js#L307)。

```javascript
function calculateStabilityScore(rtStd, avgReactionTime, correctRtCount) {
  if (!Number.isFinite(avgReactionTime) || avgReactionTime <= 0) return 0;

  // 沒有任何正確 RT 時，代表穩定度沒有可解釋的正確作答基礎
  if (correctRtCount <= 0) return 0;

  // 只有一筆正確 RT 無法估計變異，給保守中間分，避免單題猜對被高估
  if (correctRtCount === 1) return 60;

  const cv = rtStd / avgReactionTime;

  if (!Number.isFinite(cv)) return 0;

  if (cv <= 0.2) return 100;
  if (cv <= 0.35) return 85;
  if (cv <= 0.5) return 70;
  if (cv <= 0.7) return 55;

  return 40;
}
```

來源：[applyAgeAdjustment：339](../src/utils/lbScoring.js#L339)。

```javascript
function applyAgeAdjustment(score, childAge) {
  const safeScore = clamp(score);
  const age = toNumber(childAge, null);

  // 未設定身分、null、undefined、空字串、NaN、非合理年齡時，不做校正
  if (!Number.isFinite(age) || age <= 0) {
    return safeScore;
  }

  // 2~3 歲幼兒速度與穩定度發展差異較大，因此略微放寬
  if (age <= 3) return clamp(safeScore + 5);

  // 5 歲以上可稍微提高規則切換標準
  if (age >= 5) return clamp(safeScore - 2);

  return safeScore;
}
```

來源：[getStars：357](../src/utils/lbScoring.js#L357)。

```javascript
function getStars(finalScore, accuracy, switchAccuracy) {
  if (finalScore >= 80 && accuracy >= 75 && switchAccuracy >= 65) {
    return 3;
  }

  if (finalScore >= 55 && accuracy >= 50) {
    return 2;
  }

  return 1;
}
```

<a id="c94"></a>
## 94. 附錄 E：所有難度及升降級條件

共 **6×5=30 個目前訓練級別**；正式每任務固定 protocol／副本不另當「訓練難度」。各級參數詳第19–25章，以下保留 protocol 與 analyzer 中實際條件的原始片段，避免摘要遺漏優先序、null guard 或邊界。程式片段是證據，未執行／修改；部分函式的上游指標建構仍需配合原檔。

### E.1 [src/utils/srtProtocol.js:1](../src/utils/srtProtocol.js#L1) 原始設定

```javascript
// Intervals are stimulus onset-to-onset times, independent of response speed.
export const SRT_PROTOCOL_VERSION = "2.0.0";
export const SRT_TEST_PROTOCOL_VERSION = "3.0.0-pilot.1";
export const SRT_ITEM_SIZE = 118;
export const SRT_TEST_INTERVALS = [2000, 3000];
export const SRT_TEST_VISIBLE_TIME = 1200;
export const SRT_TEST_RESPONSE_WINDOW = 1200;
export const SRT_TEST_TYPE_BLOCK = ["normal", "normal", "normal", "rotten"];
export const SRT_VARIABLE_INTERVALS = [1000, 1500, 2000, 2500, 3000];
export const SRT_DIFFICULTY_ORDER = ["beginner", "easy", "medium", "hard", "expert"];

const makeConfig = (key, step, label, totalTime, goldenRate, rottenRate, extra = {}) => ({
  key, step, displayKey: key, label, storyLabel: label,
  totalTime,
  // A safety cap must not truncate the planned session at the fastest interval.
  maxTrials: Math.ceil(totalTime / 1000) + 1,
  itemSize: SRT_ITEM_SIZE,
  visibleTime: 1000,
  intervals: [1000],
  normalRate: Number((1 - goldenRate - rottenRate).toFixed(2)),
  goldenRate,
  rottenRate,
  waitForResponse: false,
  ...extra,
});

export const SRT_TRAINING_SETTINGS = {
  beginner: makeConfig("beginner", 1, "入門", 180000, 0, 0, {
    waitForResponse: true,
    visibleTime: null,
    promptDelay: 3000,
    subtitle: "點擊後才出現下一顆；等待 3 秒會顯示滑鼠提示。",
  }),
  easy: makeConfig("easy", 2, "簡單", 210000, 0, 0, {
    subtitle: "每秒一顆普通橡實，沒有金色或壞橡實。",
  }),
  medium: makeConfig("medium", 3, "中等", 300000, 0.05, 0.3, {
    subtitle: "每秒一顆，壞橡實 30%，金色獎勵橡實 5%。",
  }),
  hard: makeConfig("hard", 4, "難", 390000, 0.1, 0.2, {
    intervals: SRT_VARIABLE_INTERVALS,
    subtitle: "間隔 1～3 秒隨機變化，壞橡實 20%，金色獎勵橡實 10%。",
  }),
  expert: makeConfig("expert", 5, "專業", 480000, 0.15, 0.1, {
    intervals: SRT_VARIABLE_INTERVALS,
    visibleTime: 800,
    subtitle: "間隔 1～3 秒隨機變化，停留 0.8 秒；壞橡實 10%，金色獎勵橡實 15%。",
  }),
};

// Existing saved plans and links continue to resolve to one of the five levels.
const LEGACY_DIFFICULTIES = {
  "easy-1": "beginner", "easy-2": "easy", "easy-3": "easy",
  "medium-1": "medium", "medium-2": "medium", "medium-3": "medium",
  "hard-1": "hard", "hard-2": "hard", "hard-3": "expert",
  normal: "medium",
  入門: "beginner", 簡單: "easy", 中等: "medium", 難: "hard", 專業: "expert",
};
```

### E.2 [src/utils/pmProtocol.js:1](../src/utils/pmProtocol.js#L1) 原始設定

```javascript
export const PM_PROTOCOL_VERSION = "2.0.0";
export const PM_ANSWER_TIME_SECONDS = 15;
export const PM_MAX_MEMORY_COUNT = 7;
export const PM_TEST_SHOW_TIME = 5;
export const PM_DIFFICULTY_ORDER = ["beginner", "easy", "medium", "hard", "expert"];

export const PM_TRAINING_CONFIG = {
  beginner: { key: "beginner", label: "入門", step: 1, minMemory: 2, maxMemory: 2, answerTime: 15, hintLevel: 1, idleHintDelay: 3000 },
  easy: { key: "easy", label: "簡單", step: 2, minMemory: 3, maxMemory: 4, answerTime: 15, hintLevel: 0, idleHintDelay: null },
  medium: { key: "medium", label: "中等", step: 3, minMemory: 4, maxMemory: 5, answerTime: 15, hintLevel: 0, idleHintDelay: null },
  hard: { key: "hard", label: "難", step: 4, minMemory: 5, maxMemory: 6, answerTime: 15, hintLevel: 0, idleHintDelay: null },
  expert: { key: "expert", label: "專業", step: 5, minMemory: 6, maxMemory: 7, answerTime: 15, hintLevel: 0, idleHintDelay: null },
};
```

### E.3 [src/utils/cbtProtocol.js:1](../src/utils/cbtProtocol.js#L1) 原始設定

```javascript
export const CBT_PROTOCOL_VERSION = "2.1.0";
export const CBT_ANSWER_TIME_SECONDS = 15;
export const CBT_MAX_SEQUENCE_LENGTH = 7;
export const CBT_MAX_STONES = 9;
// Leave room to move training stones while keeping every click target separate.
export const CBT_TRAINING_STONE_SIZE = 220;
export const CBT_DIFFICULTY_ORDER = ["beginner", "easy", "medium", "hard", "expert"];

const settings = (key, label, minLevel, maxLevel, extra = {}) => ({
  key, label, macro: key, storyTitle: label,
  minLevel, maxLevel, blockCount: Math.min(CBT_MAX_STONES, maxLevel + 2),
  answerTime: CBT_ANSWER_TIME_SECONDS,
  showSpeed: 800,
  hintLevel: 0,
  idleHintDelay: null,
  allowActiveReplay: false,
  replayLimit: 0,
  spatialSimilarity: "low",
  pathComplexity: "simple",
  backwardRecall: false,
  reverseMode: false,
  randomizePositions: true,
  environment: true,
  ...extra,
});

export const CBT_TRAINING_CONFIG = {
  beginner: settings("beginner", "入門", 2, 3, {
    showSpeed: 1000, hintLevel: 1, idleHintDelay: 3000,
    randomizePositions: false, environment: false,
    storyText: "最多記住 3 步；看完再點，需要時會有滑鼠提示。",
  }),
  easy: settings("easy", "簡單", 3, 4, {
    randomizePositions: false, environment: false,
    storyText: "最多記住 4 步，石頭位置固定。",
  }),
  medium: settings("medium", "中等", 4, 5, {
    storyText: "最多記住 5 步；每題換位置，觀察時會有環境干擾。",
  }),
  hard: settings("hard", "難", 5, 6, {
    storyText: "最多記住 6 步；每題換位置，觀察時會有環境干擾。",
  }),
  expert: settings("expert", "專業", 6, 7, {
    storyText: "最多記住 7 步；每題換位置，觀察時會有環境干擾。",
  }),
};
```

### E.4 [src/utils/dccsTrainingProtocol.js:1](../src/utils/dccsTrainingProtocol.js#L1) 原始設定

```javascript
export const DCCS_TRAINING_PROTOCOL_VERSION = "dccs-training-5-levels-v2";
export const DCCS_DIFFICULTY_ORDER = Object.freeze(["beginner", "easy", "medium", "hard", "expert"]);

const level = (id, label, ruleSequence, totalTrials, hints, extra = {}) => Object.freeze({
  id, label, title: label, ruleSequence: Object.freeze(ruleSequence), totalTrials,
  hintPolicy: hints ? "idle" : "none", hintDelayMs: hints ? 3000 : null,
  answerTimeLimitMs: hints ? 15000 : 10000,
  showSwitchGuide: ruleSequence.includes("type"),
  showBagGuide: ruleSequence.includes("bagColor") || ruleSequence.includes("dualRule"),
  feedbackMode: hints ? "guided" : "resultOnly", interferenceRate: 0.5, bagInterferenceRate: 0.5,
  category: id === "beginner" ? "singleRule" : id === "expert" ? "interference" : "switch",
  focus: id === "beginner" ? "colorRule" : id === "expert" ? "inhibition" : "ruleSwitch",
  minimumTrials: id === "beginner" ? 3 : 4,
  ...extra,
});

export const DCCS_TRAINING_CONFIG = Object.freeze({
  beginner: level("beginner", "入門", ["color"], 6, true, {
    description: "先按照衣服顏色分類。", childGoal: "練習看顏色", parentGoal: "建立顏色分類規則",
  }),
  easy: level("easy", "簡單", ["color", "type"], 8, true, {
    switchPoint: 4, description: "先按照衣服顏色，再按照衣服種類分類。",
    childGoal: "練習顏色與種類切換", parentGoal: "觀察顏色轉換至種類的表現",
  }),
  medium: level("medium", "中等", ["color", "type", "bagColor"], 12, true, {
    firstSwitchPoint: 4, secondSwitchPoint: 8,
    description: "先看顏色，再看種類，最後只看透明袋裡衣服的顏色分類。",
    childGoal: "練習裝袋規則", parentGoal: "觀察多階段規則切換與提示需求",
  }),
  hard: level("hard", "難", ["color", "type", "bagColor"], 12, false, {
    firstSwitchPoint: 4, secondSwitchPoint: 8,
    description: "先看顏色，再看種類，最後只看透明袋裡衣服的顏色分類，每題 10 秒。",
    childGoal: "獨立完成分類", parentGoal: "觀察無提示下的規則切換",
  }),
  expert: level("expert", "專業", ["color", "type", "bagColor"], 15, false, {
    firstSwitchPoint: 5, secondSwitchPoint: 10, windEnabled: true,
    windCalmMs: 6000, windEndPolicy: "trial_end",
    description: "最後階段只出裝袋題；風來時當題選相反分類箱，該題結束就停風，每題 10 秒。",
    childGoal: "跟著風切換正反規則", parentGoal: "觀察反向規則的切換與恢復",
  }),
});

// Old saved difficulty names remain readable; new sessions use only five IDs.
const LEGACY_DIFFICULTIES = {
  colorIntro: "beginner", colorStable: "beginner", color_intro: "beginner", color_stable: "beginner",
  typeIntro: "easy", typeStable: "easy", type_intro: "easy", type_stable: "easy",
  switchClear: "easy", switchEarly: "easy", switchMaintain: "easy",
  switch_clear: "easy", switch_early: "easy", switch_maintain: "easy",
  lowInterference: "medium", low_interference: "medium", highInterference: "hard", high_interference: "hard",
  testLike: "expert", test_like: "expert", normal: "medium", interference: "hard",
  easyIntro: "beginner", easyPlus: "beginner", switchIntro: "easy", switchPlus: "easy",
  入門: "beginner", 簡單: "easy", 中等: "medium", 普通: "medium", 難: "hard", 困難: "hard", 專業: "expert",
};
```

### E.5 [src/utils/ariProtocol.js:1](../src/utils/ariProtocol.js#L1) 原始設定

```javascript
export const ARI_PROTOCOL_VERSION = "3.0.0";
export const ARI_DIFFICULTY_ORDER = ["beginner", "easy", "medium", "hard", "expert"];

export const ARI_TRAINING_CONFIG = Object.fromEntries(ARI_DIFFICULTY_ORDER.map((difficulty, index) => {
  const label = ["入門", "簡單", "中等", "難", "專業"][index];
  return [difficulty, {
    difficulty, difficultyLevel: index + 1, label, difficultyLabel: label,
    totalTrials: 12, answerTimeLimit: [10000, 10000, 5000, 5000, 3000][index],
    preSoundDelay: 500, maxSameRun: 2,
    hintDelayMs: index === 0 ? 3000 : null,
    hintAfterConsecutiveErrors: index === 0 ? 3 : null,
    hintLevel: index === 0 ? "direct" : "none",
    allowReplay: index <= 1, interference: index >= 3, interferenceVolume: 0.25,
  }];
}));

export const ARI_ASSESSMENT_CONFIG = {
  totalTrials: 20, preSoundDelay: 500, answerTimeLimit: 5000, allowReplay: false,
};
```

### E.6 [src/utils/lbProtocol.js:1](../src/utils/lbProtocol.js#L1) 原始設定

```javascript
export const LB_PROTOCOL_VERSION = "2.0.0";
export const LB_DIFFICULTY_ORDER = ["beginner", "easy", "medium", "hard", "expert"];

const createLevel = (key, label, index, { backward = false, colorSwitch = false, hints = false, answerTimeLimit = 15 } = {}) => {
  const numbers = Array.from({ length: 10 }, (_, number) => number + 1);
  if (backward) numbers.reverse();
  const explicitSequence = numbers.map((number) => ({
    // Preserve existing keys; the first-color artwork is the original yellow sign.
    number, color: colorSwitch ? (number % 2 ? "red" : "blue") : "cream",
  }));
  const iconHint = explicitSequence.slice(0, 4).map(({ number, color }) =>
    `${colorSwitch ? (color === "red" ? "黃" : "藍") : ""}${number}`).join(" → ") + " → …";
  return {
    id: String(index), difficulty: key, difficultyLevel: index, difficultyLabel: label,
    chapter: label, title: `${backward ? "倒序" : "正序"}${colorSwitch ? "與顏色交替" : "門牌"}`,
    ruleType: colorSwitch ? "redBlue" : backward ? "backward" : "forward",
    taskType: colorSwitch ? "ruleSwitch" : "findSequence",
    maxNumber: 10, sequenceLength: 10, explicitSequence, iconHint,
    ability: colorSwitch ? "數字排序與顏色規則切換" : "數字排序",
    enableBackwardRule: backward, enableColorSwitchRule: colorSwitch,
    enableMemoryTask: false, enableMixedMission: false, enablePositionShuffle: false,
    hintMode: hints ? "delay" : "none", hintDelayMs: hints ? 3000 : null,
    hintOnRuleError: key === "easy", answerTimeLimit,
    feedbackDelayCorrectMs: 420, feedbackDelayWrongMs: 680, reviewStepMs: 520,
  };
};

export const LB_TRAINING_CONFIG = {
  beginner: createLevel("beginner", "入門", 1, { hints: true, answerTimeLimit: 20 }),
  easy: createLevel("easy", "簡單", 2, { colorSwitch: true, hints: true }),
  medium: createLevel("medium", "中等", 3, { colorSwitch: true }),
  hard: createLevel("hard", "難", 4, { backward: true }),
  expert: createLevel("expert", "專業", 5, { backward: true, colorSwitch: true }),
};
```

### E.7 recommendNextSrtDifficulty — [src/ai/srtTrainingAnalyzer.js:668](../src/ai/srtTrainingAnalyzer.js#L668)

```javascript
recommendNextSrtDifficulty = ({
  difficulty = "beginner",
  accuracy = 0,
  unassistedAccuracy = 0,
  missRate = 0,
  clickedRottenRate = null,
  backgroundClickRate = 0,
  assistedRate = 0,
  rtCV = null,
  fatigueLevel = "low",
  totalTrials = 0,
  validRTCount = 0,
  inhibitionDataSufficient = false,
  segmentDataSufficient = false,
}) => {
  difficulty = normalizeSrtDifficulty(difficulty) || "beginner";
  const currentStep =
    getDifficultyStep(difficulty);

  const dataSufficient =
    totalTrials >=
      MIN_TOTAL_TRIALS_FOR_RECOMMENDATION &&
    validRTCount >=
      MIN_VALID_RT_FOR_RECOMMENDATION;

  if (!dataSufficient) {
    return {
      action: "maintain",
      nextDifficulty:
        getDifficultyFromStep(
          currentStep
        ),
      reason:
        "本次有效題數或有效反應時間不足，建議先維持目前難度再觀察一次。",
      dataSufficient: false,
    };
  }

  const inhibitionPassed =
    !inhibitionDataSufficient ||
    clickedRottenRate === null ||
    clickedRottenRate <= 15;

  const inhibitionFailed =
    inhibitionDataSufficient &&
    clickedRottenRate !== null &&
    clickedRottenRate > 30;

  const rtStable =
    rtCV === null ||
    rtCV <= 0.35;

  const rtUnstable =
    rtCV !== null &&
    rtCV > 0.5;

  const shouldUpgrade =
    accuracy >= 85 &&
    unassistedAccuracy >= 80 &&
    missRate <= 10 &&
    inhibitionPassed &&
    backgroundClickRate <= 10 &&
    assistedRate <= 20 &&
    rtStable &&
    fatigueLevel !== "high";

  const shouldDowngrade =
    accuracy < 65 ||
    missRate > 25 ||
    inhibitionFailed ||
    backgroundClickRate > 25 ||
    assistedRate > 40 ||
    rtUnstable ||
    fatigueLevel === "high";

  if (shouldUpgrade) {
    return {
      action: "upgrade",
      nextDifficulty:
        getDifficultyFromStep(
          currentStep + 1
        ),
      reason:
        "表現穩定、未提示正確率良好，可以提高一階難度。",
      dataSufficient: true,
    };
  }

  if (shouldDowngrade) {
    return {
      action: "downgrade",
      nextDifficulty:
        getDifficultyFromStep(
          currentStep - 1
        ),
      reason:
        "漏答、錯點、提示需求、反應波動或疲勞偏高，建議降低一階難度。",
      dataSufficient: true,
    };
  }

  return {
    action: "maintain",
    nextDifficulty:
      getDifficultyFromStep(
        currentStep
      ),
    reason:
      segmentDataSufficient &&
      fatigueLevel === "medium"
        ? "整體能力可維持目前難度，但後段略有疲勞，建議縮短訓練時間或安排短暫休息。"
        : "目前難度大致符合本次表現，建議先維持並搭配後續紀錄觀察。",
    dataSufficient: true,
  };
}
```

### E.8 getDifficultyDecision — [src/ai/pmTrainingAnalyzer.js:82](../src/ai/pmTrainingAnalyzer.js#L82)

```javascript
function getDifficultyDecision({ accuracy, timeoutRate, supportRate, totalTrials, memorySpan, difficultyLevel, earlyStopReason }) {
  if (totalTrials <= 0) return "maintain";
  if (earlyStopReason === "span_two_timeouts" || timeoutRate >= 0.5 || accuracy < 0.5 ||
      (earlyStopReason === "span_two_failed" && accuracy < 0.65)) return "decrease";
  if (totalTrials >= SPAN_TRIAL_TOTAL && accuracy >= 0.85 && timeoutRate <= 0.15 &&
      supportRate <= 0.1 && memorySpan >= PM_TRAINING_CONFIG[getBroadDifficulty(difficultyLevel)].maxMemory &&
      memorySpan < PM_MAX_MEMORY_COUNT && !earlyStopReason) return "increase";
  return "maintain";
}
```

### E.9 recommendCBTNextDifficulty — [src/ai/cbtTrainingAnalyzer.js:675](../src/ai/cbtTrainingAnalyzer.js#L675)

```javascript
function recommendCBTNextDifficulty(
  metrics = {},
  score = 0,
  currentDifficulty = "medium",
  difficultyOrder = CBT_DIFFICULTY_ORDER
) {
  const order =
    Array.isArray(difficultyOrder) && difficultyOrder.length
      ? [...new Set(difficultyOrder.map(normalizeDifficulty))]
      : CBT_DIFFICULTY_ORDER;

  const safeCurrentDifficulty = normalizeDifficulty(currentDifficulty);
  const currentIndex = Math.max(0, order.indexOf(safeCurrentDifficulty));
  const upgradeThreshold = getCBTUpgradeThreshold(safeCurrentDifficulty);

  let action = CBT_RECOMMENDED_ACTION.MAINTAIN;
  let reason = "目前表現接近練習區，建議維持相同難度再練習。";
  let indexDelta = 0;

  if (metrics.totalRounds === 0) {
    reason = "目前沒有完成的題目，先保留目前難度並確認孩子理解看完再點的規則。";
  } else if ((metrics.fatigueDrop ?? 0) >= 0.3) {
    action = CBT_RECOMMENDED_ACTION.REDUCE_FATIGUE_LOAD;
    reason = "後半段表現下降，可能有疲勞或注意維持下降，下一輪不建議升級。";
    indexDelta = 0;
  } else if (
    (metrics.accuracy ?? 0) < 0.55 &&
    (metrics.earlyErrorRate ?? 0) >= 0.4
  ) {
    action = CBT_RECOMMENDED_ACTION.DECREASE_SEQUENCE_LENGTH;
    reason = "孩子常在前半段就出錯，代表目前記憶長度可能過高，建議降低序列長度。";
    indexDelta = -1;
  } else if ((metrics.locationErrorRate ?? 0) >= 0.45) {
    action = CBT_RECOMMENDED_ACTION.REDUCE_SPATIAL_LOAD;
    reason = "位置錯誤比例較高，建議減少方塊數或拉開方塊距離。";
    indexDelta = -1;
  } else if ((metrics.orderErrorRate ?? 0) >= 0.45) {
    action = CBT_RECOMMENDED_ACTION.REDUCE_PATH_COMPLEXITY;
    reason = "孩子大致記得位置，但順序較容易混淆，建議維持長度並降低路徑複雜度。";
    indexDelta = 0;
  } else if (
    (metrics.timeoutRate ?? 0) >= 0.3 &&
    (metrics.accuracy ?? 0) >= 0.5
  ) {
    action = CBT_RECOMMENDED_ACTION.DECREASE_SEQUENCE_LENGTH;
    reason = "孩子可能記得內容，但回想或作答啟動較慢；作答上限維持 15 秒，建議先縮短序列並練習看完再點。";
    indexDelta = -1;
  } else if ((metrics.rescueCorrectRate ?? 0) >= 0.4) {
    action = CBT_RECOMMENDED_ACTION.MAINTAIN_WITH_REPLAY;
    reason = "孩子在提示或重看後可以完成，代表目前難度接近能力邊界，建議維持難度並保留支持。";
    indexDelta = 0;
  } else if ((metrics.idleHintRate ?? 0) >= 0.35) {
    action = CBT_RECOMMENDED_ACTION.INCREASE_NONVERBAL_SUPPORT;
    reason = "孩子需要較多非文字提示才能開始作答，建議保留提示支持。";
    indexDelta = 0;
  } else if (score >= upgradeThreshold) {
    action = CBT_RECOMMENDED_ACTION.INCREASE_ONE_LEVEL;
    reason = "孩子已穩定完成目前難度，可以提升一級。";
    indexDelta = 1;
  } else if (score >= 55) {
    action = CBT_RECOMMENDED_ACTION.MAINTAIN;
    reason = "目前難度落在適合練習的範圍，建議維持。";
    indexDelta = 0;
  } else if (score >= 40) {
    action = CBT_RECOMMENDED_ACTION.DECREASE_ONE_LEVEL;
    reason = "目前難度稍高，建議降低一級或增加提示支持。";
    indexDelta = -1;
  } else {
    action = CBT_RECOMMENDED_ACTION.DECREASE_TWO_LEVELS;
    reason = "目前難度明顯過高，建議降低兩級，先建立成功經驗。";
    indexDelta = -2;
  }

  const recommendedIndex = clamp(currentIndex + indexDelta, 0, order.length - 1);
  const recommendedDifficulty = order[recommendedIndex];

  return {
    currentDifficulty: safeCurrentDifficulty,
    recommendedDifficulty,
    action,
    reason,
    indexDelta,
    upgradeThreshold,
  };
}
```

### E.10 getCBTUpgradeThreshold — [src/ai/cbtTrainingAnalyzer.js:656](../src/ai/cbtTrainingAnalyzer.js#L656)

```javascript
function getCBTUpgradeThreshold(currentDifficulty = "medium") {
  const stage = getCBTStageFromDifficulty(currentDifficulty);

  switch (stage) {
    case "beginner":
      return 65;
    case "easy":
      return 70;
    case "medium":
      return 75;
    case "hard":
      return 85;
    case "expert":
      return 90;
    default:
      return 75;
  }
}
```

### E.11 determineAdjustment — [src/ai/dccsTrainingAnalyzer.js:1844](../src/ai/dccsTrainingAnalyzer.js#L1844)

```javascript
function determineAdjustment({
  metrics,
  abilityScores,
  difficulty,
  dataQuality,
}) {
  const currentIndex =
    getDifficultyIndex(difficulty);

  const currentDifficulty =
    DCCS_DIFFICULTY_ORDER[currentIndex];

  const info =
    getDifficultyInfo(currentDifficulty);

  const requiresSwitch =
    info.category !== "singleRule";

  const requiresInterference =
    info.category === "interference" ||
    info.category === "testLike";

  const fatigueLevel =
    metrics.fatigue?.fatigueLevel ||
    "low";

  const reasons = [];

  if (!dataQuality.hasEnoughTrials) {
    return {
      adjustment: "maintain",
      levelChange: 0,

      currentDifficulty,
      currentDifficultyIndex:
        currentIndex,

      recommendedDifficulty:
        currentDifficulty,

      recommendedDifficultyIndex:
        currentIndex,

      currentDifficultyInfo:
        info,

      recommendedDifficultyInfo:
        info,

      reasons: [
        "本次有效題數不足，先維持目前難度並累積更多資料",
      ],
    };
  }

  const lowOverall =
    abilityScores.overallScore < 52;

  const strongOverall =
    abilityScores.overallScore >= 83;

  const lowAccuracy =
    metrics.accuracy < 0.55;

  const strongAccuracy =
    metrics.accuracy >= 0.8;

  const missingSwitchData =
    requiresSwitch &&
    metrics.switchTrials === 0;

  const switchWeak =
    requiresSwitch &&
    metrics.switchTrials > 0 &&
    metrics.switchAccuracy < 0.5;

  const switchReady =
    !requiresSwitch ||
    (
      metrics.switchTrials > 0 &&
      metrics.switchAccuracy >= 0.7
    );

  const missingInterferenceData =
    requiresInterference &&
    metrics.interferenceTrials === 0;

  const inhibitionWeak =
    requiresInterference &&
    metrics.hasInhibitionData &&
    metrics.interferenceControl !== null &&
    metrics.interferenceControl < 0.5;

  const inhibitionReady =
    !requiresInterference ||
    (
      metrics.interferenceTrials > 0 &&
      metrics.interferenceControl !== null &&
      metrics.interferenceControl >= 0.75 &&
      metrics.interferenceAccuracy >= 0.65
    );

  const tooManyOldRuleErrors =
    metrics.perseverativeErrors >= 3 ||
    (
      metrics.hasInhibitionData &&
      metrics.perseverativeErrorRate >= 0.5
    );

  const poorStability =
    metrics.responseStabilityScore < 50;

  const highFatigue =
    fatigueLevel === "high";

  const mediumFatigue =
    fatigueLevel === "medium";

  let adjustment = "maintain";
  let levelChange = 0;

  if (highFatigue) {
    adjustment = "decrease";
    levelChange = -1;

    reasons.push(
      "後半段表現明顯下降，可能已經疲勞"
    );
  } else if (
    lowOverall ||
    lowAccuracy ||
    switchWeak ||
    inhibitionWeak ||
    tooManyOldRuleErrors
  ) {
    adjustment = "decrease";
    levelChange = -1;

    if (lowOverall) {
      reasons.push(
        "目前綜合能力分數低於此難度的穩定標準"
      );
    }

    if (lowAccuracy) {
      reasons.push(
        "整體正確率低於目前難度需求"
      );
    }

    if (switchWeak) {
      reasons.push(
        "玩法改變後的正確率偏低"
      );
    }

    if (inhibitionWeak) {
      reasons.push(
        "容易受到前一個玩法干擾"
      );
    }

    if (tooManyOldRuleErrors) {
      reasons.push(
        "舊規則固著錯誤比例偏高"
      );
    }
  } else if (
    strongOverall &&
    strongAccuracy &&
    switchReady &&
    inhibitionReady &&
    fatigueLevel === "low" &&
    !poorStability &&
    !missingSwitchData &&
    !missingInterferenceData
  ) {
    adjustment = "increase";
    levelChange = 1;

    reasons.push(
      "目前難度下的正確率與核心能力皆表現穩定"
    );
  } else {
    adjustment = "maintain";
    levelChange = 0;

    if (missingSwitchData) {
      reasons.push(
        "目前難度需要切換題，但本次沒有足夠切換資料"
      );
    } else if (missingInterferenceData) {
      reasons.push(
        "目前難度需要干擾題，但本次沒有足夠干擾資料"
      );
    } else if (mediumFatigue) {
      reasons.push(
        "表現尚可，但後半段已有輕微疲勞訊號"
      );
    } else if (poorStability) {
      reasons.push(
        "正確率尚可，但作答反應波動較大"
      );
    } else {
      reasons.push(
        "目前表現適合維持相同難度繼續鞏固"
      );
    }
  }

  const nextIndex = clamp(
    currentIndex + levelChange,
    0,
    DCCS_DIFFICULTY_ORDER.length - 1
  );

  const nextDifficulty =
    DCCS_DIFFICULTY_ORDER[nextIndex];

  return {
    adjustment,

    levelChange:
      nextIndex - currentIndex,

    currentDifficulty,
    currentDifficultyIndex:
      currentIndex,

    recommendedDifficulty:
      nextDifficulty,

    recommendedDifficultyIndex:
      nextIndex,

    currentDifficultyInfo:
      getDifficultyInfo(
        currentDifficulty
      ),

    recommendedDifficultyInfo:
      getDifficultyInfo(
        nextDifficulty
      ),

    reasons,
  };
}
```

### E.12 getDifficultyDirection — [src/ai/ariTrainingAnalyzer.js:1122](../src/ai/ariTrainingAnalyzer.js#L1122)

```javascript
function getDifficultyDirection({
  aiScore,
  accuracy,
  timeoutRate,
  sameAnimalErrorRate,
  anticipationRate,
  attentionDrop,
  hasReliableHalfComparison,
  stabilityScore,
  totalTrials,
  expectedTrials,
  config,
}) {
  const minimumReliableTrials =
    Math.max(
      4,
      Math.ceil(
        expectedTrials * 0.5
      )
    );

  if (
    totalTrials <
    minimumReliableTrials
  ) {
    if (
      accuracy < 45 ||
      timeoutRate >= 45 ||
      sameAnimalErrorRate >=
        45
    ) {
      return "easier";
    }

    return "same";
  }

  const noAttentionDecline =
    !hasReliableHalfComparison ||
    !isFiniteNumber(
      attentionDrop
    ) ||
    attentionDrop < 20;

  const canUpgrade =
    aiScore >= 82 &&
    accuracy >=
      config.upgradeAccuracy &&
    timeoutRate <=
      config.upgradeTimeoutRate &&
    sameAnimalErrorRate <=
      config.upgradeSameAnimalErrorRate &&
    anticipationRate <=
      config.upgradeAnticipationRate &&
    stabilityScore >=
      config.upgradeStabilityScore &&
    noAttentionDecline;

  if (canUpgrade) {
    return "harder";
  }

  const shouldDowngrade =
    aiScore < 55 ||
    accuracy <
      config.downgradeAccuracy ||
    timeoutRate >=
      config.downgradeTimeoutRate ||
    sameAnimalErrorRate >=
      config.downgradeSameAnimalErrorRate;

  if (shouldDowngrade) {
    return "easier";
  }

  return "same";
}
```

### E.13 stabilizeDifficultyDirection — [src/ai/ariTrainingAnalyzer.js:1206](../src/ai/ariTrainingAnalyzer.js#L1206)

```javascript
function stabilizeDifficultyDirection({
  rawDirection,
  currentDifficulty,
  previousAnalysis,
  requireRepeatedUpgrade = true,
  requireRepeatedDowngrade = false,
}) {
  if (!previousAnalysis) {
    return rawDirection;
  }

  const previousDirection =
    previousAnalysis?.difficultyDirection ||
    previousAnalysis?.rawDifficultyDirection ||
    "same";

  const previousRecommended =
    normalizeDifficulty(
      previousAnalysis
        ?.recommendedDifficulty ||
        currentDifficulty
    );

  const normalizedCurrent =
    normalizeDifficulty(
      currentDifficulty
    );

  if (
    rawDirection === "harder" &&
    requireRepeatedUpgrade
  ) {
    const previousAlsoSuggestedUpgrade =
      previousDirection ===
        "harder" ||
      getDifficultyIndex(
        previousRecommended
      ) >
        getDifficultyIndex(
          normalizedCurrent
        );

    return previousAlsoSuggestedUpgrade
      ? "harder"
      : "same";
  }

  if (
    rawDirection === "easier" &&
    requireRepeatedDowngrade
  ) {
    const previousAlsoSuggestedDowngrade =
      previousDirection ===
        "easier" ||
      getDifficultyIndex(
        previousRecommended
      ) <
        getDifficultyIndex(
          normalizedCurrent
        );

    return previousAlsoSuggestedDowngrade
      ? "easier"
      : "same";
  }

  return rawDirection;
}
```

### E.14 determineAdjustment — [src/ai/lbTrainingAnalyzer.js:845](../src/ai/lbTrainingAnalyzer.js#L845)

```javascript
function determineAdjustment(metrics, overallScore, options) {
  const insufficientData =
    metrics.totalTrials < options.minimumTrialsForIncrease;

  const severeDifficulty =
    metrics.accuracy < 35 ||
    metrics.switchAccuracy < 30 ||
    metrics.timeoutRate >= 45 ||
    metrics.maximumConsecutiveErrors >= 5;

  const needsSupport =
    metrics.accuracy < 58 ||
    metrics.switchAccuracy < 52 ||
    metrics.timeoutRate >= 30 ||
    metrics.hintRate >= 55 ||
    metrics.maximumConsecutiveErrors >= 3;

  const excellentPerformance =
    metrics.accuracy >= 92 &&
    metrics.switchAccuracy >= 85 &&
    metrics.timeoutRate <= 5 &&
    metrics.hintRate <= 10 &&
    metrics.maximumConsecutiveErrors <= 1;

  const readyToIncrease =
    metrics.accuracy >= 82 &&
    metrics.switchAccuracy >= 72 &&
    metrics.timeoutRate <= 15 &&
    metrics.hintRate <= 30 &&
    metrics.maximumConsecutiveErrors <= 2;

  if (
    severeDifficulty ||
    overallScore < options.strongDecreaseScoreThreshold
  ) {
    return {
      adjustment: -1,
      decision: "decrease",
      reasonCode: "performance_far_below_target",
      reason: "目前規則理解或作答穩定度較不足，下一次降低難度。",
    };
  }

  if (
    needsSupport ||
    overallScore < options.decreaseScoreThreshold
  ) {
    return {
      adjustment: -1,
      decision: "decrease",
      reasonCode: "needs_more_support",
      reason: "目前仍需要較多提示或出現連續錯誤，下一次稍微降低難度。",
    };
  }

  if (
    !insufficientData &&
    excellentPerformance &&
    overallScore >= options.strongIncreaseScoreThreshold
  ) {
    return {
      adjustment: 1,
      decision: "increase",
      reasonCode: "excellent_performance",
      reason: "正確率、規則切換與作答穩定度都很好，下一次提高難度。",
    };
  }

  if (
    !insufficientData &&
    readyToIncrease &&
    overallScore >= options.increaseScoreThreshold
  ) {
    return {
      adjustment: 1,
      decision: "increase",
      reasonCode: "ready_for_next_difficulty",
      reason: "目前表現已達穩定標準，下一次可稍微提高難度。",
    };
  }

  return {
    adjustment: 0,
    decision: "maintain",
    reasonCode: insufficientData
      ? "insufficient_trials"
      : "appropriate_difficulty",
    reason: insufficientData
      ? "目前有效資料較少，先維持難度繼續觀察。"
      : "目前難度適合，下一次維持相同難度。",
  };
}
```

ARI config門檻與DCCS dataQuality minimum仍由上游config產生；本報告第27章列出其解析值。CBT多分支以程式先後為準；suggestions不直接修改protocol。

<a id="c95"></a>
## 95. 附錄 F：所有成就及解鎖條件

表中「成就」以唯一 ID 計數，共 26 種：6 種 current growth、20 種 frozen legacy。新版各五階是30個 tier states，舊版各五階是100個歷史 tier states，兩者不等同130項獨立解鎖演算法。圖示層級與功能定義分開計數。

| ID | 名稱 | 分類 | 解鎖條件／說明 | 五階門檻 | 進度來源 | 獎勵 | 狀態 |
|---|---|---|---|---|---|---|---|
| growth_srt | 橡實守護者 | SRT | 有效assignment訓練＋完整＋accuracy≥80%；同台北日同任務一次 | 1／3／6／10／15 | credits依gameId計數；awards保留earnedAt／result／difficulty | 徽章階；無自動金幣／貼紙派發 | Implemented |
| growth_pm | 圖片記憶家 | PM | 有效assignment訓練＋完整＋accuracy≥80%；同台北日同任務一次 | 1／3／6／10／15 | credits依gameId計數；awards保留earnedAt／result／difficulty | 徽章階；無自動金幣／貼紙派發 | Implemented |
| growth_cbt | 石頭路記憶家 | CBT | 有效assignment訓練＋完整＋accuracy≥80%；同台北日同任務一次 | 1／3／6／10／15 | credits依gameId計數；awards保留earnedAt／result／difficulty | 徽章階；無自動金幣／貼紙派發 | Implemented |
| growth_dccs | 規則切換家 | DCCS | 有效assignment訓練＋完整＋accuracy≥80%；同台北日同任務一次 | 1／3／6／10／15 | credits依gameId計數；awards保留earnedAt／result／difficulty | 徽章階；無自動金幣／貼紙派發 | Implemented |
| growth_ari | 聲音反轉家 | ARI | 有效assignment訓練＋完整＋accuracy≥80%；同台北日同任務一次 | 1／3／6／10／15 | credits依gameId計數；awards保留earnedAt／result／difficulty | 徽章階；無自動金幣／貼紙派發 | Implemented |
| growth_lb | 門牌導航員 | LB | 有效assignment訓練＋完整＋accuracy≥80%；同台北日同任務一次 | 1／3／6／10／15 | credits依gameId計數；awards保留earnedAt／result／difficulty | 徽章階；無自動金幣／貼紙派發 | Implemented |
| training_journey | 森林第一步 | 綜合訓練 | 累積完成訓練次數 | 1／5／20／50／100 次 | 舊metric trainingSessions；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| game_explorer | 六項任務探索家 | 綜合訓練 | 至少完成過幾種不同遊戲 | 1／2／3／4／6 種 | 舊metric exploredGames；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| star_collector | 星星收藏家 | 綜合訓練 | 累積獲得星星數 | 5／20／50／100／200 顆 | 舊metric totalStars；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| three_star_master | 三星榮耀 | 綜合訓練 | 累積獲得三星的訓練次數 | 1／5／15／30／60 次 | 舊metric threeStarSessions；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| correct_answer_total | 精準累積者 | 綜合訓練 | 六種遊戲累積答對題數 | 20／100／300／700／1500 題 | 舊metric totalCorrectAnswers；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| perfect_session | 完美任務 | 綜合訓練 | 完成正確率 100% 的訓練 | 1／3／8／15／30 次 | 舊metric perfectSessions；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| no_timeout_session | 從容完成者 | 綜合訓練 | 完成整場零逾時的訓練 | 1／5／15／30／60 次 | 舊metric noTimeoutSessions；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| training_days | 森林足跡 | 綜合訓練 | 累積在不同日期完成訓練 | 1／3／7／14／30 天 | 舊metric trainingDays；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| srt_acorn_guardian | 橡實守護者 | SRT 橡實注意力 | 累積正確點擊目標橡實次數 | 20／60／150／300／600 次 | 舊metric srtAcornHits；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| srt_rotten_resistance | 壞橡實辨識家 | SRT 橡實注意力 | 完成沒有點到壞橡實且正確率達 80% 的訓練 | 1／3／8／15／30 次 | 舊metric srtRottenResistanceSessions；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| pm_memory_span | 圖片記憶家 | PM 圖片記憶 | 單題成功記住的最高圖片數量 | 2／3／4／5／6 張 | 舊metric pmHighestMemorySpan；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| pm_careful_selector | 細心選圖家 | PM 圖片記憶 | 累積完成答對且沒有誤點或取消的題目 | 5／15／40／80／150 題 | 舊metric pmCarefulSelections；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| cbt_memory_span | 石頭路記憶家 | CBT 石頭路空間記憶 | 無提示正確完成的最高序列長度 | 3／4／5／6／7 格 | 舊metric cbtHighestCleanSpan；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| cbt_clean_path | 一次走對 | CBT 石頭路空間記憶 | 累積無重播、無提示、無救援且答對的題目 | 5／15／40／80／150 題 | 舊metric cbtCleanPaths；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| ari_opposite_master | 聲音反轉家 | ARI ARI | 累積依照聲音正確選擇相反動物 | 10／30／80／160／320 題 | 舊metric ariCorrectOpposites；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| ari_inhibition_master | 抑制小高手 | ARI ARI | 完成零搶答、零同動物錯誤且正確率達 80% 的訓練 | 1／3／8／15／30 次 | 舊metric ariInhibitionSessions；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| dccs_rule_switcher | 規則切換家 | DCCS 衣物分類 | 累積答對規則切換後的題目 | 5／15／40／80／150 題 | 舊metric dccsCorrectSwitchTrials；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| dccs_bag_color_master | 袋中顏色家 | DCCS 衣物分類 | 累積答對裝袋後依顏色分類的題目 | 3／10／25／50／100 題 | 舊metric dccsCorrectBagColorTrials；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| lb_doorplate_navigator | 門牌導航員 | 幫助迷路的綿羊奶奶 | 累積依正確順序點擊門牌 | 20／60／150／300／600 次 | 舊metric lbCorrectSteps；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |
| lb_forest_mission | 森林任務王 | 幫助迷路的綿羊奶奶 | 以至少二星完成指定最高關卡 | 1／2／3／4／5 關 | 舊metric lbHighestTwoStarLevel；legacy快照 | 保留已獲階；無新派發 | Deprecated：新訓練不更新 |

新版每日credit／assignment精確資格見achievementProtocol.evaluateAchievementResult／recordAchievementResult（E13）。成就頁progressPercent在每階(previousThreshold,nextThreshold)內計算，最高階固定100%；不是「目前count/15」一律顯示。通知事件achievementResultsUpdated供UI刷新，未見另設領取／已讀狀態交易表。

<a id="c96"></a>
## 96. 附錄 G：猜帽子及獎勵規格

帽子五回合為不同數量與速度，所有帽子同 cap.webp；貼紙 23 種見下表。猜中機率若完全隨機選帽為 1/N，但實際幼兒會追蹤移動，不能將 1/N 當實測成功率。每貼紙抽中機率1/23；五回合可能重複，沒有五種保證新品。

<a id="f61"></a>
**F61 帽子與貼紙獎勵全清單。** 來源：HatStickerGamePage及Achievement catalog；Implemented／靜態。帽子同一種外觀，下面是貼紙種類，非23種帽子。

| 貼紙ID | 名稱 | 抽取機率／重複處理 |
|---|---|---|
| R1 | 蜂蜜小熊 | 1/23；重複增加count，無稀有度權重 |
| R2 | 森林狐狸 | 1/23；重複增加count，無稀有度權重 |
| R3 | 快樂小雞 | 1/23；重複增加count，無稀有度權重 |
| R4 | 森林小兔 | 1/23；重複增加count，無稀有度權重 |
| R5 | 花角小鹿 | 1/23；重複增加count，無稀有度權重 |
| R6 | 藍羽小鳥 | 1/23；重複增加count，無稀有度權重 |
| R7 | 點心狐狸 | 1/23；重複增加count，無稀有度權重 |
| R8 | 蜂蜜刺蝟 | 1/23；重複增加count，無稀有度權重 |
| R9 | 勤勞蜜蜂 | 1/23；重複增加count，無稀有度權重 |
| R10 | 森林花朵 | 1/23；重複增加count，無稀有度權重 |
| R11 | 森林木屋 | 1/23；重複增加count，無稀有度權重 |
| R12 | 蜂蜜小屋 | 1/23；重複增加count，無稀有度權重 |
| R13 | 蜂蜜罐 | 1/23；重複增加count，無稀有度權重 |
| R14 | 花朵提籃 | 1/23；重複增加count，無稀有度權重 |
| R15 | 森林樹樁 | 1/23；重複增加count，無稀有度權重 |
| R16 | 溫暖提燈 | 1/23；重複增加count，無稀有度權重 |
| R17 | 森林松鼠 | 1/23；重複增加count，無稀有度權重 |
| R18 | 花朵刺蝟 | 1/23；重複增加count，無稀有度權重 |
| R19 | 智慧貓頭鷹 | 1/23；重複增加count，無稀有度權重 |
| R20 | 池塘青蛙 | 1/23；重複增加count，無稀有度權重 |
| R21 | 紅色蘑菇 | 1/23；重複增加count，無稀有度權重 |
| R22 | 向日葵花束 | 1/23；重複增加count，無稀有度權重 |
| R23 | 森林寶箱 | 1/23；重複增加count，無稀有度權重 |

| 保存項 | 結構／判定 | 侷限 |
|---|---|---|
| collection | sticker id→count、first/lastObtainedAt、source | 本機／owner-child範圍，無獨立雲端collection表證據 |
| claim | sessionId:round-n→已領 | 與collection分開寫，無跨裝置唯一領獎交易 |
| active session | sessionStorage保存rewardSessionId | tab/session被清／直接入口可新建，不是安全票券 |
| scheduler | 有效Stage去重、5–8間隔、pending邀請狀態 | 正式呼叫未串接；counted IDs上限300、history100 |
| stars→coins | 10/20/30×難度1/1.5/2取整 | 資格由caller；不可把函式本身視為所有結果可領 |
| 成就→貼紙／帽子 | 無實際直接派發連線 | Not Applicable，不能畫實線自動派發 |

<a id="c97"></a>
## 97. 附錄 H：數學公式

本報告公式均配合對應程式層：一般 accuracy／RT統計見57章，UCB與reward見30–31章，cosine見48章，backoff見71章。以下補充跨任務與研究常用但**不任意當作既有分數**的式子。

$$
SwitchCost=\overline{RT}_{switch}-\overline{RT}_{repeat},\qquad
ErrorRate=\frac{N_{incorrect}}{N_{known\ correctness}}.
$$

$$
Slope=\frac{\sum_j(j-\bar j)(x_j-\bar x)}{\sum_j(j-\bar j)^2},\qquad
RelativeChange=\frac{x_{latest}-x_{baseline}}{|x_{baseline}|}\ (x_{baseline}\ne0).
$$

$$
Regret(T)=T\mu^*-\sum_{t=1}^{T}\mathbb E[r_t],\qquad
P(sticker=k)=\frac1{23}.
$$

Regret 為理論定義，repo 沒有可觀測的「最佳認知訓練真實效益」供計算臨床 regret；SwitchCost 缺 switch/repeat 時為不可估；relative change baseline0時null。任何無資料的量都不能填0造成假精確。

<a id="c98"></a>
## 98. 附錄 I：測試證據

| 證據檔 | 記錄時間／版本 | 關鍵內容 | 重驗程度 |
|---|---|---|---|
| artifacts/p0-integrity/verification.json | 2026-12-09台北；0.1.2 | 134/1145；native contexts1–20；293/7032；部署紀錄 | 本次讀取；300個boundaries sourceHashes有296仍匹配，4受本機SRT改動 |
| artifacts/srt-pilot/verification.json | 2026-12-09台北；0.2.0未部署 | 136/1159；4Result/765Trial；blocked實體與效度 | 本次讀取；browser-database所記302個sourceHashes此次302/302吻合，仍非重跑 |
| artifacts/srt-pilot/browser-database.json | 該次SRT pilot | UI synthetic clock／mock narration；native loopback DB | 需搭配sourceHashes與測試方式，非實體 |
| docs/srt-protocol.md vs docs/srt-pilot-protocol.md | 舊2.2.0 vs 新3.0.0-pilot.1 | 500ms/SOA1000或3000 vs1200ms/SOA2000或3000 | 並列差異，不覆寫既有文件 |
| docs/ef-core-evidence/browser-concurrency.json | 較早歷史fixture | 含模擬API | 不得當真DB併發證據 |

P0的完整sourceHashes與boundaries.sourceHashes不同集合；本表的300/296專指boundaries集合，不能稱目前整個repo只有4個檔案變更。SRT歷史build main.7be91232.js（sha f8635fea11aaf78a12e400eea4019f85af875ecb219daf0a6dadc5e78f4a17bc）與目前公開main.63141bce.js是不同輸出。

**人工 iPad 驗證（BLOCKED，未執行）**：準備四台已記錄iPadOS/Safari版本的裝置、四組隔離測試帳號及同版隔離DB；每輪清楚標冷／暖cache但不得清未同步資料；同時進ARI，記錄gesture unlock、load/decode、playing onset、音訊錯誤與有效Trial；各完成20題並查關聯與idempotence；交換裝置／帳號三輪；另做背景前景、Wi-Fi斷線／恢復與同時提交；醫療端刷新確認完整／技術中斷。SRT新舊／01/02依protocol另外測，量測實際刺激與RT，不用合成clock替代實機時間。沒有這些紀錄前，不能勾選實體並行PASS。

| 檢查 | 本次結果 | 證據與範圍 |
|---|---|---|
| 文件結構 | PASS | 十篇／100章，編號連續；可點擊目錄與章節錨點 |
| 圖表需求覆蓋 | PASS | F01–F108全部有對應圖／表／分析，重複資訊合併 |
| Mermaid | PASS | Mermaid 10.9.3＋Edge headless／Playwright CLI，60個圖均parse及SVG render成功；全在記憶體，不用CUA |
| 內部與來源連結 | PASS | 完稿驗證無失效內部錨點／不存在的本機引用；書目外部URL按本次核對來源 |
| 純函式數值 | PASS | 實際UCBPolicy與calculateReward載入計算；不保存simulation或呼叫DB |
| RAG實際收錄 | PASS（限metadata） | 239文件、11194段落／非空向量；逐份計數總和一致；作者／年／期刊／URL與審核缺口明列 |
| 既有2348檔SHA-256 | PASS | 啟始捕捉的ASCII路徑原檔全部雜湊一致，無刪除 |
| 中文路徑素材256檔 | PASS（Git證據） | 初始／結束status均未修改；結束逐筆Git blob與index一致。它們未納入初始SHA-256集合，不能稱已有完整雙時點SHA-256 |
| Git工作區差異 | PASS | 與初始porcelain狀態比較，只新增本報告，既有修改／untracked均保留 |
| 密鑰格式掃描 | PASS（有限檢查） | 報告無JWT／sk-key樣式，未複製env或個案；此掃描不是完整DLP證明 |
| 正式資料庫寫入 | PASS：0次 | 只讀知識庫GET／HEAD，無匯入／reset／mutation／生成／寄信 |
| 遊戲測試及正式build | 未重跑（本次文件任務不適用） | 第78章如實列既有PASS／FAIL baseline／BLOCKED，沒有新測試宣稱 |
| 實體iPad／正式平台parity／臨床驗證 | BLOCKED | 缺設備與正式log／catalog／研究實驗；不能由文件或synthetic context取代 |

計數及完整性檢查是本次工作；歷史功能測試仍保留原時間與版本。Mermaid parser通過不等於所有Markdown閱讀器內建相同版本，也不等於圖中機制已臨床驗證。

<a id="c99"></a>
## 99. 附錄 J：功能狀態稽核

以下 PFxx 是功能計數的唯一主鍵；一列只給一個主要狀態，驗證證據另列。已部署／已有單元測試／可在本機執行不是同一件事。某功能的部分驗證受限不會把整個功能重複列成另一個功能。

| 唯一功能ID | 功能 | 角色 | 說明 | 技術 | 程式證據 | 實作狀態 | 驗證程度 | 已知限制 |
|---|---|---|---|---|---|---|---|---|
| PF01 | 登入與帳號 | 家長／專業 | Auth、角色入口 | Supabase＋route guard | E01/E24 | Implemented | 靜態＋歷史整合 | 正式Auth事件未重測 |
| PF02 | 幼兒資料管理 | 家長／授權醫療 | 建立／選擇／關係授權 | patients／RPC | E24 | Implemented | 靜態＋歷史整合 | 不代表可任意跨家庭存取 |
| PF03 | 雙模式入口 | 家長／幼兒 | 正式與訓練分流 | React routes | E01 | Implemented | 靜態 | 規格版本要獨立 |
| PF04 | 森林故事首頁 | 幼兒 | 故事與任務入口 | 素材／React | E01/E50 | Implemented | 靜態＋正式首頁GET | 未驗證幼兒理解 |
| PF05 | 正式關卡解鎖 | 幼兒 | 固定六任務與本機進度 | TestMap | E02 | Implemented | 靜態 | 完成投影不等醫療有效 |
| PF06 | 訓練Stage地圖 | 幼兒／家長 | 設定任務Stage與日規劃 | GameMenu | E03 | Implemented | 靜態＋歷史 | 非全部任務共用每日硬停止 |
| PF07 | 熊掌進度 | 幼兒 | 灰鎖／黃開／綠完成 | CSS＋Stage state | E03 | Implemented | 靜態 | 非品質標籤 |
| PF08 | SRT正式評測 | 幼兒 | SRT固定副本與評測 | test page＋protocol | E04 | Implemented | 靜態＋歷史單元／整合 | pilot未部署、實體Blocked |
| PF09 | SRT日常訓練 | 幼兒 | SRT五級訓練 | training page＋protocol | E04 | Implemented | 靜態＋歷史單元 | 條件與正式不同 |
| PF10 | PM正式評測 | 幼兒 | PM固定副本與評測 | test page＋protocol | E05 | Implemented | 靜態＋歷史單元／整合 | 非臨床效度證明 |
| PF11 | PM日常訓練 | 幼兒 | PM五級訓練 | training page＋protocol | E05 | Implemented | 靜態＋歷史單元 | 條件與正式不同 |
| PF12 | CBT正式評測 | 幼兒 | CBT固定副本與評測 | test page＋protocol | E06 | Implemented | 靜態＋歷史單元／整合 | 非臨床效度證明 |
| PF13 | CBT日常訓練 | 幼兒 | CBT五級訓練 | training page＋protocol | E06 | Implemented | 靜態＋歷史單元 | 條件與正式不同 |
| PF14 | DCCS正式評測 | 幼兒 | DCCS固定副本與評測 | test page＋protocol | E07 | Implemented | 靜態＋歷史單元／整合 | 非臨床效度證明 |
| PF15 | DCCS日常訓練 | 幼兒 | DCCS五級訓練 | training page＋protocol | E07 | Implemented | 靜態＋歷史單元 | 條件與正式不同 |
| PF16 | ARI正式評測 | 幼兒 | ARI固定副本與評測 | test page＋protocol | E08 | Implemented | 靜態＋歷史單元／整合 | 原iPad事故根因Blocked |
| PF17 | ARI日常訓練 | 幼兒 | ARI五級訓練 | training page＋protocol | E08 | Implemented | 靜態＋歷史單元 | 條件與正式不同 |
| PF18 | LB正式評測 | 幼兒 | LB固定副本與評測 | test page＋protocol | E09 | Implemented | 靜態＋歷史單元／整合 | 非臨床效度證明 |
| PF19 | LB日常訓練 | 幼兒 | LB五級訓練 | training page＋protocol | E09 | Implemented | 靜態＋歷史單元 | 條件與正式不同 |
| PF20 | 六任務難度規則 | 系統 | 專用analyzer決定下級 | 規則式JS | E40–E45 | Implemented | 靜態＋歷史單元 | 無心理計量校準 |
| PF21 | 跨次難度繼承 | 系統 | 最新完成訓練nextDifficulty | Stage progress／catalog | E31/E32 | Implemented | 靜態＋歷史單元 | 跨裝置競爭仍有限制 |
| PF22 | UCB1線上推薦 | 家長／系統 | task arm選擇與decision | UCBPolicy／DB | E17/E18 | Implemented | 靜態＋歷史整合 | 非補弱目標函式 |
| PF23 | Reward版本函式 | 系統 | balanced／accuracy／efficiency | 純函式 | E19 | Implemented | 本次純函式數值 | 缺RT/SD有樂觀偏差 |
| PF24 | 推薦與原始ACK分離 | 系統 | metadata job獨立重試 | IDB＋sync worker | E11/E12/E18 | Implemented | 靜態＋歷史故障注入 | 正式平台parity未驗 |
| PF25 | 帽子五回合頁 | 幼兒 | 追蹤帽子答對取貼紙 | React state／CSS | E15 | Implemented | 靜態＋歷史測試 | 不是第七認知量尺 |
| PF26 | 帽子邀請排程串接 | 幼兒／系統 | 5–8 Stage邀請模組 | scheduler | E16 | Partial | 靜態引用查核 | 正式入口無import／呼叫 |
| PF27 | 帽子雲端一致領獎 | 系統 | 收藏／claim去重 | 本機storage | E15 | Partial | 靜態 | 非原子，無跨裝置唯一交易 |
| PF28 | 新版六類成長徽章 | 幼兒 | assignment與有效任務日 | achievementProtocol | E13 | Implemented | 靜態＋歷史單元 | 不含正式評測credit |
| PF29 | 成就跨裝置一致性 | 系統 | 本機credit／awards合併 | child-scoped storage | E13 | Partial | 靜態 | 未有雲端credit交易 |
| PF30 | 舊20類成就 | 幼兒 | 舊獎快照展示 | Achievement | E14 | Deprecated | 靜態 | 不再新增舊制進度 |
| PF31 | 星星金幣 | 幼兒 | 星級與難度倍率 | economyManager | E33 | Implemented | 靜態＋歷史去重測試 | 不輸入UCB reward |
| PF32 | 角色房間／家具入口 | 幼兒 | 既有模組隱藏／redirect | SHOW_AVATAR_ROOM=false | E01/E33 | Deprecated | 靜態旗標 | 不能說目前可購買裝潢 |
| PF33 | canonical Trial階層 | 系統／研究 | raw→session/task/trial/derived | mapper／SQL | E24/E25 | Implemented | 靜態＋歷史native整合 | raw與derivation不可混 |
| PF34 | IndexedDB持久化 | 系統 | commit後完成與owner隔離 | 10 stores | E11 | Implemented | 靜態＋歷史故障注入 | eviction仍是平台風險 |
| PF35 | 可靠自動補傳 | 家長／系統 | 冪等／查回／退避 | resultSync | E12 | Implemented | 靜態＋歷史native整合 | 不保證永久離線不遺失 |
| PF36 | 本機失敗安全恢復 | 家長／系統 | 暫停、重試、recovery | runtime／boundary | E11/E12 | Implemented | 靜態＋歷史測試 | 不可代替已清資料恢復 |
| PF37 | 匿名可靠性診斷 | 維護者 | alias／code／timing／retry | diagnostics | E37/E38 | Implemented | 靜態＋歷史單元 | 尚無完整實體故障log |
| PF38 | 家長歷史與設定 | 家長 | 結果／訓練設定／同步重試 | ParentResults／Settings | E35 | Implemented | 靜態＋歷史整合 | pending只限目前裝置 |
| PF39 | 醫療品質與刷新 | 醫療 | 完整性／來源／條件／refresh | ClinicianDashboard | E34 | Implemented | 靜態＋歷史隔離前後案例 | 正式個案UI未重驗 |
| PF40 | 研究feature管線 | 研究 | canonical有效特徵 | features_v1 | E25/E46 | Implemented | 靜態＋歷史單元 | 中斷資料分析資格另設 |
| PF41 | 統計分析 | 研究 | 描述／相關／群組／FDR | statistics_v1 | E26 | Implemented | 靜態＋歷史單元 | 小樣本／觀察資料非因果 |
| PF42 | ML研究管線 | 研究 | 分組防洩漏／預測行為 | ml_pipeline_v1 | E27 | Implemented | 靜態＋歷史合成測試 | 無臨床ground truth |
| PF43 | 縱向描述工具 | 研究 | baseline／rolling／slope | longitudinal_v1 | E28 | Implemented | 靜態＋歷史單元 | 未做因果效果估計 |
| PF44 | mixed-effects fitting | 研究 | readiness及介面規劃 | model_fitted=false | E28 | Planned | 靜態 | 未fit模型 |
| PF45 | 可解釋性工具 | 研究 | 模型選擇／貢獻／穩定度 | explainability_v1 | E29 | Implemented | 靜態＋歷史合成測試 | demo非實證研究結果 |
| PF46 | 研究匯出與可重現 | 研究 | CSV／manifest／匿名ID | exports／registry | E36/E46 | Implemented | 靜態＋歷史單元 | 假名化不等不可識別 |
| PF47 | PDF知識匯入 | 管理 | hash去重／chunk／embedding | importer | E21 | Implemented | 靜態；239文件metadata確認 | 本次未重建PDF corpus |
| PF48 | RAG向量檢索 | 專業 | cosine／filter／Top-K | pgvector RPC | E20/E22 | Implemented | 靜態；11194向量非空 | 未做gold retrieval評估 |
| PF49 | 模型provider | 專業／家長 | Ollama／OpenAI／retrieval | model-provider | E48 | Implemented | 靜態＋歷史API測試 | 本次未生成／檢查quota |
| PF50 | KB書目審核 | 管理／研究 | 作者／年／DOI／證據分級 | documents metadata | E21/E22 | Partial | 本次唯讀全239筆 | 全部requires_review=true |
| PF51 | 引用主張逐句驗證 | 專業 | sources與局部編號已回傳 | citation metadata | E20 | Partial | 靜態 | 尚無全主張自動／專家驗證 |
| PF52 | 正式AI API可用性 | 專業／家長 | 公開常駐／模型／TLS | 外部API部署 | E23/E49 | Not Verified | 尚未驗證 | Pages不部署API |
| PF53 | RLS與所有權設計 | 全部 | JWT／relation／policy | SQL＋middleware | E24/E47 | Implemented | 靜態＋歷史隔離整合 | 正式policy/catalog parity Blocked |
| PF54 | 多人Session防串寫 | 全部 | UUID／stable trial／owner scope | attempt／sync／RLS | E10–E12/E24 | Implemented | 歷史native contexts1–20 | 非實體Safari驗證 |
| PF55 | 實體iPad並行驗收 | 維護／研究 | 四台三輪真實操作 | 人工設備測試 | E39 | Blocked | 未執行 | 無實體裝置與現場log |
| PF56 | 本系統臨床效度驗證 | 研究／醫療 | 信效度／常模／效標 | 受試者研究 | R01–R19 | Blocked | 無可核對臨床實驗 | 不得臨床診斷宣稱 |
| PF57 | 遊戲化效果對照研究 | 研究 | 動機／留存／參與因果 | 研究設計 | R07–R09/R13/R22 | Planned | 未執行 | 理論不等於實證 |
| PF58 | Service Worker全站離線 | 全部 | 初次離線app／asset cache | 未見正式註冊 | E01/E30 | Planned | 靜態未找到註冊 | IDB保存≠完整離線app |
| PF59 | Assistant email | 專業／家長 | 摘要寄送API與控制 | email handler | E23/E47 | Implemented | 靜態＋歷史API | 此次未寄信／未確認正式郵件服務 |
| PF60 | IRB核准狀態 | 研究 | 倫理核准與同意程序 | 研究治理 | E24 | Not Verified | 未提供可核對編號 | consent模組不能代替IRB |
| PF61 | 進階ML比較模型 | 研究 | XGBoost/SVM/KNN/MLP | v1明確skipped | E27 | Planned | 靜態 | 樣本／依賴／調參設計未備 |
| PF62 | AI endpoint確認 | 家長／專業 | suggestion與已確認目的地分離 | clinicalApi | E49 | Implemented | 靜態＋歷史API安全測試 | 信任外部endpoint仍需治理 |

<a id="c100"></a>
## 100. 附錄 K：圖表索引

F01–F108 為需求中的圖表／分析追蹤碼。重複資訊允許合併為同圖或精確表格；未實作機制以缺口圖說明，不捏造資料流。Mermaid 為概念／程式流程；數值歷程明標synthetic；KB計數為唯讀metadata快照；效能為既有隔離測試紀錄。所有圖表的來源與狀態以各圖說為準。

| 圖表ID | 所在章節 | 圖說／來源／狀態 |
|---|---|---|
| [F01](#f01) | [63](#c63) | F01 整體工程架構。:  來源：App／Supabase／Express／RAG；E01、E20–E24。狀態：Implemented／靜態；前端正式GET確認。後端與模型部署位置是服務責任，不代表本次確認有公開常駐服務。 |
| [F02](#f02) | [7](#c07) | F02 研究架構；F03 構念與任務關係。:  來源：Diamond／Miyake等文獻及六任務操作；概念分析。箭頭是設計欲觀察的行為，不代表已完成因素分析或六個純粹EF分量表。 |
| [F03](#f03) | [7](#c07) | F02 研究架構；F03 構念與任務關係。:  來源：Diamond／Miyake等文獻及六任務操作；概念分析。箭頭是設計欲觀察的行為，不代表已完成因素分析或六個純粹EF分量表。 |
| [F04](#f04) | [69](#c69) | F04／F05／F06 角色Use Case與資料契約Class。:  來源：ProtectedRoute、App、result shape；E01、E10、E24。狀態：Implemented／概念UML。class為資料責任抽象，不是宣稱React全部使用class元件。 |
| [F05](#f05) | [69](#c69) | F04／F05／F06 角色Use Case與資料契約Class。:  來源：ProtectedRoute、App、result shape；E01、E10、E24。狀態：Implemented／概念UML。class為資料責任抽象，不是宣稱React全部使用class元件。 |
| [F06](#f06) | [69](#c69) | F04／F05／F06 角色Use Case與資料契約Class。:  來源：ProtectedRoute、App、result shape；E01、E10、E24。狀態：Implemented／概念UML。class為資料責任抽象，不是宣稱React全部使用class元件。 |
| [F07](#f07) | [64](#c64) | F07／F10 Component與Repository責任。:  來源：src模組與路由引用；E01、E10、E18、E20。狀態：Implemented／靜態。資料與控制責任分區；不表示每個檔案都被首頁bundle載入。 |
| [F08](#f08) | [66](#c66) | F08 前後端資料分流。:  來源：database／behavioralSync與AI呼叫；E20、E24、E49。狀態：Implemented／靜態。作答同步不需等待AI回答；JWT不由分享URL自動改目的地。 |
| [F09](#f09) | [76](#c76) | F09 部署責任分布。:  來源：deploy-pages workflow與API設定；E23、E30。狀態：Implemented／Partial部署確認。Pages前端已GET確認；API／模型常駐與正式RLS parity未驗證。 |
| [F10](#f10) | [64](#c64) | F07／F10 Component與Repository責任。:  來源：src模組與路由引用；E01、E10、E18、E20。狀態：Implemented／靜態。資料與控制責任分區；不表示每個檔案都被首頁bundle載入。 |
| [F11](#f11) | [10](#c10) | F11 森林故事世界觀。:  來源：HomePage、TestMapPage、GameMenuPage；E01–E03。狀態：Implemented／靜態。這是場景與目的的關係，不是臨床構念因果模型。 |
| [F12](#f12) | [13](#c13) | F12 六項場景與任務代碼。:  來源：TestMapPage與task display config；E02、E50。狀態：Implemented／靜態。連線表示同一森林入口，沒有表示六個分數為同一心理量尺。 |
| [F13](#f13) | [12](#c12) | F13／F21 遊戲生命週期與中斷恢復。:  來源：useTestAttempt、resultManager、resultSync；E10–E12。狀態：Implemented／靜態＋歷史整合。雲端暫時失敗不走遊戲中斷分支；本機失敗則安全暫停。 |
| [F14](#f14) | [12](#c12) | F14／F15 首次與重複使用旅程。:  來源：登入／ChildSelect／ModeSelect／TestMap／GameMenu；E01–E03。狀態：Implemented／靜態。journey 的1–5值只用於圖形排列，非真實滿意度評分。 |
| [F15](#f15) | [12](#c12) | F14／F15 首次與重複使用旅程。:  來源：登入／ChildSelect／ModeSelect／TestMap／GameMenu；E01–E03。狀態：Implemented／靜態。journey 的1–5值只用於圖形排列，非真實滿意度評分。 |
| [F16](#f16) | [17](#c17) | F16 正式評測固定流程。:  來源：TestMap與六test頁；E02、E04–E09。狀態：Implemented／靜態。UCB1不改正式順序與規格。 |
| [F17](#f17) | [18](#c18) | F17 訓練與下一次決策。:  來源：GameMenu、trainingStageProgress、onlineRecommendation；E03、E18、E31。狀態：Implemented／靜態。analyzer與UCB為兩個輸出；帽子邀請缺口另見F56。 |
| [F18](#f18) | [14](#c14) | F18 正式與訓練解鎖。:  來源：TestMapPage gamesWithStatus；GameMenu stageStateMap；E02、E03。狀態：Implemented／靜態。正式的本機完成投影不等於醫療有效評測；測試解鎖旗標是例外。 |
| [F19](#f19) | [15](#c15) | F19 熊掌狀態表: 。來源：`GameMenuPage.stageStateMap` 與 pawAsset 選擇；Implemented／靜態確認。此表適用訓練地圖，不擴張成所有頁面共同的狀態機。 |
| [F20](#f20) | [16](#c16) | F20 前導與結尾媒體流程。:  來源：六test／training頁；E04–E09。狀態：Implemented／靜態。各任務可略過／播放的階段不同；不將所有正式流程假定均有結尾影片。 |
| [F21](#f21) | [12](#c12) | F13／F21 遊戲生命週期與中斷恢復。:  來源：useTestAttempt、resultManager、resultSync；E10–E12。狀態：Implemented／靜態＋歷史整合。雲端暫時失敗不走遊戲中斷分支；本機失敗則安全暫停。 |
| [F22](#f22) | [19](#c19) | F22／F28 SRT流程與新正式時間。:  來源：srtProtocol、srtAssessmentPresentation、TestPage_SRT；E04、E38。狀態：Implemented（本機pilot未部署）／靜態＋歷史測試。示例SOA從刺激起始到下一起始；隱藏期不是另加2或3秒。 |
| [F23](#f23) | [20](#c20) | F23／F29 PM記憶與選圖流程。:  來源：TestPage_PM、TrainingPage_PM、pmProtocol；E05。狀態：Implemented／靜態。正式顯示5秒；訓練依span 3或5秒；候選保留所有目標。 |
| [F24](#f24) | [21](#c21) | F24／F30 CBT序列呈現與作答。:  來源：CBT protocol／formal／training page；E06。狀態：Implemented／靜態。正式800ms亮＋260ms gap；回憶必須同序，不是倒背。 |
| [F25](#f25) | [22](#c22) | F25／F31 DCCS正式三階段。:  來源：buildDccsTrialSets、formalSets、DCCS_RULES；E07。狀態：Implemented／靜態。兩副本皆4+4+4題；dualRule未納入formalSets。 |
| [F26](#f26) | [23](#c23) | F26／F32 ARI聲音呈現與技術失敗。:  來源：ariAudioRuntime、ariProtocol、TestPage_ARI；E08、E37。狀態：Implemented／靜態＋歷史音訊測試。playing以前不開始RT；部分播放後不當正常題重播。 |
| [F27](#f27) | [24](#c24) | F27／F33 LB步驟與錯誤判斷。:  來源：LB pages／lbProtocol／lbScoring；E09、E45。狀態：Implemented／靜態。名稱沿用Linking Balloons，畫面實為門牌點擊。 |
| [F28](#f28) | [19](#c19) | F22／F28 SRT流程與新正式時間。:  來源：srtProtocol、srtAssessmentPresentation、TestPage_SRT；E04、E38。狀態：Implemented（本機pilot未部署）／靜態＋歷史測試。示例SOA從刺激起始到下一起始；隱藏期不是另加2或3秒。 |
| [F29](#f29) | [20](#c20) | F23／F29 PM記憶與選圖流程。:  來源：TestPage_PM、TrainingPage_PM、pmProtocol；E05。狀態：Implemented／靜態。正式顯示5秒；訓練依span 3或5秒；候選保留所有目標。 |
| [F30](#f30) | [21](#c21) | F24／F30 CBT序列呈現與作答。:  來源：CBT protocol／formal／training page；E06。狀態：Implemented／靜態。正式800ms亮＋260ms gap；回憶必須同序，不是倒背。 |
| [F31](#f31) | [22](#c22) | F25／F31 DCCS正式三階段。:  來源：buildDccsTrialSets、formalSets、DCCS_RULES；E07。狀態：Implemented／靜態。兩副本皆4+4+4題；dualRule未納入formalSets。 |
| [F32](#f32) | [23](#c23) | F26／F32 ARI聲音呈現與技術失敗。:  來源：ariAudioRuntime、ariProtocol、TestPage_ARI；E08、E37。狀態：Implemented／靜態＋歷史音訊測試。playing以前不開始RT；部分播放後不當正常題重播。 |
| [F33](#f33) | [24](#c24) | F27／F33 LB步驟與錯誤判斷。:  來源：LB pages／lbProtocol／lbScoring；E09、E45。狀態：Implemented／靜態。名稱沿用Linking Balloons，畫面實為門牌點擊。 |
| [F34](#f34) | [25](#c25) | F34 六任務難度總表: 。來源：六 protocol 與訓練頁，Implemented／靜態確認；共有 6×5＝30 個現行訓練設定，不把題本或正式內部跨度再算為訓練級別。 |
| [F35](#f35) | [27](#c27) | F35 六任務升降級條件。:  來源：六個 training analyzer；狀態 Implemented／靜態確認。此為工程規則，尚無研究支持這組門檻是幼兒常模或最佳學習區。 |
| [F36](#f36) | [26](#c26) | F36／F37／F38／F39／F40／F41／F44 六任務適性決策狀態。:  來源：六training analyzer；E40–E45；精確條件第27/94章。狀態：Implemented／靜態。合併表示共同輸出形狀；並非六任務共用同一門檻。CBT可降兩級。 |
| [F37](#f37) | [26](#c26) | F36／F37／F38／F39／F40／F41／F44 六任務適性決策狀態。:  來源：六training analyzer；E40–E45；精確條件第27/94章。狀態：Implemented／靜態。合併表示共同輸出形狀；並非六任務共用同一門檻。CBT可降兩級。 |
| [F38](#f38) | [26](#c26) | F36／F37／F38／F39／F40／F41／F44 六任務適性決策狀態。:  來源：六training analyzer；E40–E45；精確條件第27/94章。狀態：Implemented／靜態。合併表示共同輸出形狀；並非六任務共用同一門檻。CBT可降兩級。 |
| [F39](#f39) | [26](#c26) | F36／F37／F38／F39／F40／F41／F44 六任務適性決策狀態。:  來源：六training analyzer；E40–E45；精確條件第27/94章。狀態：Implemented／靜態。合併表示共同輸出形狀；並非六任務共用同一門檻。CBT可降兩級。 |
| [F40](#f40) | [26](#c26) | F36／F37／F38／F39／F40／F41／F44 六任務適性決策狀態。:  來源：六training analyzer；E40–E45；精確條件第27/94章。狀態：Implemented／靜態。合併表示共同輸出形狀；並非六任務共用同一門檻。CBT可降兩級。 |
| [F41](#f41) | [26](#c26) | F36／F37／F38／F39／F40／F41／F44 六任務適性決策狀態。:  來源：六training analyzer；E40–E45；精確條件第27/94章。狀態：Implemented／靜態。合併表示共同輸出形狀；並非六任務共用同一門檻。CBT可降兩級。 |
| [F42](#f42) | [28](#c28) | F42 跨次訓練難度繼承。:  來源：trainingStageProgress、trainingDifficulty；E31、E32。狀態：Implemented／靜態。同幼兒與任務最近完成訓練；中斷不當完成進度。 |
| [F43](#f43) | [34](#c34) | F43 合成表現歷程；F52 選擇／歷史更新。:  來源：實際純函式執行；Implemented／數值確認；非訓練成效資料。 |
| [F44](#f44) | [26](#c26) | F36／F37／F38／F39／F40／F41／F44 六任務適性決策狀態。:  來源：六training analyzer；E40–E45；精確條件第27/94章。狀態：Implemented／靜態。合併表示共同輸出形狀；並非六任務共用同一門檻。CBT可降兩級。 |
| [F45](#f45) | [29](#c29) | F45／F48 MAB探索與利用。:  來源：UCBPolicy與Auer等；E17、R12。狀態：Implemented／概念示意。選擇次數少使探索項高；高平均reward使利用項高。 |
| [F46](#f46) | [30](#c30) | F46 UCB1線上呼叫與紀錄。:  來源：GameMenu→onlineRecommendation→engine→decisionLog；E17、E18。狀態：Implemented／靜態＋歷史整合。推薦先保存；只匹配完成訓練更新一次outcome。 |
| [F47](#f47) | [31](#c31) | F47 balanced reward計算。:  來源：calculateReward；E19。狀態：Implemented／純函式數值確認。不含徽章／帽子／RAG；缺值處理限制見31章。 |
| [F48](#f48) | [29](#c29) | F45／F48 MAB探索與利用。:  來源：UCBPolicy與Auer等；E17、R12。狀態：Implemented／概念示意。選擇次數少使探索項高；高平均reward使利用項高。 |
| [F49](#f49) | [32](#c32) | F49 冷啟動與資料不足。:  來源：UCBPolicy／allowedActionBoundary／onlineRecommendation；E17、E18。狀態：Implemented／靜態。API失敗不是合法空歷史；不假造已探索次數。 |
| [F50](#f50) | [30](#c30) | F50 UCB 數值表；F51 排名。:  來源：本次以實際 UCBPolicy 公式重算的合成例；狀態 Implemented／純函式數值確認。各歷史 reward 只為示例，非兒童資料；`t=13`。 |
| [F51](#f51) | [30](#c30) | F50 UCB 數值表；F51 排名。:  來源：本次以實際 UCBPolicy 公式重算的合成例；狀態 Implemented／純函式數值確認。各歷史 reward 只為示例，非兒童資料；`t=13`。 |
| [F52](#f52) | [34](#c34) | F43 合成表現歷程；F52 選擇／歷史更新。:  來源：實際純函式執行；Implemented／數值確認；非訓練成效資料。 |
| [F53](#f53) | [33](#c33) | F53／F54 雙層適性閉環。:  來源：trainingStageProgress／analyzers／onlineRecommendation；E18、E31、E40–E45。狀態：Implemented／靜態。資料回圈只針對訓練，不將正式評測插入UCB更新。 |
| [F54](#f54) | [33](#c33) | F53／F54 雙層適性閉環。:  來源：trainingStageProgress／analyzers／onlineRecommendation；E18、E31、E40–E45。狀態：Implemented／靜態。資料回圈只針對訓練，不將正式評測插入UCB更新。 |
| [F55](#f55) | [35](#c35) | F55／F57／F58 帽子答案與回合狀態。:  來源：HatStickerGamePage；E15。狀態：Implemented／靜態＋歷史測試。貼紙均勻抽23種；答案ID跟帽子移動，錯後重試重新抽。 |
| [F56](#f56) | [36](#c36) | F56 帽子入口現況與缺口。:  來源：App route、GameTestingMenu、hatRewardScheduler；E01、E16。狀態：Partial／靜態引用查核。虛線表示模組存在但沒有正式呼叫鏈，不能作已上線資格保證。 |
| [F57](#f57) | [35](#c35) | F55／F57／F58 帽子答案與回合狀態。:  來源：HatStickerGamePage；E15。狀態：Implemented／靜態＋歷史測試。貼紙均勻抽23種；答案ID跟帽子移動，錯後重試重新抽。 |
| [F58](#f58) | [35](#c35) | F55／F57／F58 帽子答案與回合狀態。:  來源：HatStickerGamePage；E15。狀態：Implemented／靜態＋歷史測試。貼紙均勻抽23種；答案ID跟帽子移動，錯後重試重新抽。 |
| [F59](#f59) | [37](#c37) | F59／F60 帽子領取與保存順序。:  來源：HatStickerGamePage awardSticker；E15。狀態：Implemented但非原子／靜態。中間失敗可造成collection與claim不一致，未證跨裝置冪等。 |
| [F60](#f60) | [37](#c37) | F59／F60 帽子領取與保存順序。:  來源：HatStickerGamePage awardSticker；E15。狀態：Implemented但非原子／靜態。中間失敗可造成collection與claim不一致，未證跨裝置冪等。 |
| [F61](#f61) | [96](#c96) | F61 帽子與貼紙獎勵全清單。:  來源：HatStickerGamePage及Achievement catalog；Implemented／靜態。帽子同一種外觀，下面是貼紙種類，非23種帽子。 |
| [F62](#f62) | [38](#c38) | F62 新版與舊版成就分類。:  來源：achievementProtocol與Achievement；E13、E14。狀態：Implemented／Deprecated並列。26種定義；不是130個獨立新成就。 |
| [F63](#f63) | [39](#c39) | F63 完整成就條件總表入口。:  來源：achievementProtocol、Achievement；Implemented／Deprecated 並列。全 **26 種** ID、名稱、metric、五階門檻與狀態逐列放在[附錄 F](#c95)，本節列目前開放的六種。 |
| [F64](#f64) | [39](#c39) | F64／F65／F66 成就資格、去重與升階。:  來源：recordAchievementResult；E13。狀態：Implemented／靜態＋歷史單元。未達條件不增加credit；已得階不回收。 |
| [F65](#f65) | [39](#c39) | F64／F65／F66 成就資格、去重與升階。:  來源：recordAchievementResult；E13。狀態：Implemented／靜態＋歷史單元。未達條件不增加credit；已得階不回收。 |
| [F66](#f66) | [39](#c39) | F64／F65／F66 成就資格、去重與升階。:  來源：recordAchievementResult；E13。狀態：Implemented／靜態＋歷史單元。未達條件不增加credit；已得階不回收。 |
| [F67](#f67) | [40](#c40) | F67 訓練進度與成就不同步驟。:  來源：saveUnifiedResult與trainingStageProgress；E10、E13、E31。狀態：Implemented／靜態。Stage完成、成長credit與雲端ACK不能互相推定。 |
| [F68](#f68) | [41](#c41) | F68／F69／F70／F90 遊戲化與適性資料邊界。:  來源：遊戲、progress、achievement、hat與recommendation；E10、E13–E19。狀態：Implemented／Partial並列。實線是現有資料依賴；帽子邀請缺口為虛線。 |
| [F69](#f69) | [41](#c41) | F68／F69／F70／F90 遊戲化與適性資料邊界。:  來源：遊戲、progress、achievement、hat與recommendation；E10、E13–E19。狀態：Implemented／Partial並列。實線是現有資料依賴；帽子邀請缺口為虛線。 |
| [F70](#f70) | [41](#c41) | F68／F69／F70／F90 遊戲化與適性資料邊界。:  來源：遊戲、progress、achievement、hat與recommendation；E10、E13–E19。狀態：Implemented／Partial並列。實線是現有資料依賴；帽子邀請缺口為虛線。 |
| [F71](#f71) | [43](#c43) | F71 RAG整體管線。:  來源：clinical-assistant、importer、RAG SQL；E20–E22。狀態：Implemented／靜態；corpus唯讀確認。檢索與生成分離；人工審核尚未完成。 |
| [F72](#f72) | [45](#c45) | F72 知識庫建置與失敗回滾。:  來源：import-knowledge-base；E21。狀態：Implemented／靜態。本次未執行匯入；每文件rollback不等於整批交易。 |
| [F73](#f73) | [46](#c46) | F73 字元切段與重疊。:  來源：importer chunkText；E21。狀態：Implemented／靜態。示意位置非真實論文內容；不是token數。 |
| [F74](#f74) | [47](#c47) | F74 向量產生與模型快取。:  來源：importer／clinical-assistant embedding；E20、E21。狀態：Implemented／靜態。同模型同維度的query/passage，非直接把整PDF當一向量。 |
| [F75](#f75) | [48](#c48) | F75／F76 向量資料庫與cosine。:  來源：RAG SQL；E22。狀態：Implemented／靜態與非空計數。HNSW近鄰候選與相似度不是文獻證據等級。 |
| [F76](#f76) | [48](#c48) | F75／F76 向量資料庫與cosine。:  來源：RAG SQL；E22。狀態：Implemented／靜態與非空計數。HNSW近鄰候選與相似度不是文獻證據等級。 |
| [F77](#f77) | [49](#c49) | F77／F78 Top-K與context組裝。:  來源：clinical-assistant retrieval；E20。狀態：Implemented／靜態。12候選→去重最多6來源；不保證6篇不同研究。 |
| [F78](#f78) | [49](#c49) | F77／F78 Top-K與context組裝。:  來源：clinical-assistant retrieval；E20。狀態：Implemented／靜態。12候選→去重最多6來源；不保證6篇不同研究。 |
| [F79](#f79) | [50](#c50) | F79 Prompt分區。:  來源：SYSTEM_INSTRUCTIONS／buildInputMessages；E20。狀態：Implemented／靜態。prompt稱已審核與實際metadata待審的不一致另列為風險。 |
| [F80](#f80) | [52](#c52) | F80 RAG API時序。:  來源：server、api-security、clinical-assistant、model-provider；E20、E23、E47、E48。狀態：Implemented／靜態。本次未觸發生成、付費或email。 |
| [F81](#f81) | [51](#c51) | F81 檢索來源與引用追蹤。:  來源：buildResponseSources；E20。狀態：Implemented／靜態。來源metadata缺值必須保留未知，不能由模型補APA。 |
| [F82](#f82) | [53](#c53) | F82 AI錯誤與降級。:  來源：clinical-assistant與model-provider；E20、E48。狀態：Implemented／靜態。錯誤不可轉為幼兒儲存失敗，也不保證所有情況可fallback。 |
| [F83](#f83) | [55](#c55) | F83 RAG、UCB與任務規則邊界。:  來源：實際跨模組引用；E18–E23。狀態：Implemented／靜態。沒有RAG→正式計分或RAG→UCB reward的箭頭。 |
| [F84](#f84) | [44](#c44) | F84 知識庫分類。:  來源：本次唯讀雲端 metadata；Implemented／正式知識庫讀取確認。分類是匯入目錄分類，非經專家評定的證據分級。 |
| [F85](#f85) | [67](#c67) | F85 資料庫ERD（核心階層）。:  來源：rebuild／migrations；E22、E24；附錄C。狀態：Implemented設計／正式catalog未全量核對。圖分核心與其他關聯，避免把本機成就誤畫為已存在雲端表。auth.users為FK身分來源；profiles是其一對一公開延伸。 |
| [F86](#f86) | [58](#c58) | F86／F88／F89 兩模式的保存與父子關係。:  來源：behavioral hierarchy／resultSync；E10–E12、E24。狀態：Implemented／靜態＋歷史整合。兩模式共用可靠保存；訓練才有推薦job與成長資格。 |
| [F87](#f87) | [56](#c56) | F87 Trial資料生命週期。:  來源：useTestAttempt／behavioralSync／features；E10、E24、E25。狀態：Implemented／靜態。raw保存與分析可用性分離；中斷資料不刪但不當完整正式分析。 |
| [F88](#f88) | [58](#c58) | F86／F88／F89 兩模式的保存與父子關係。:  來源：behavioral hierarchy／resultSync；E10–E12、E24。狀態：Implemented／靜態＋歷史整合。兩模式共用可靠保存；訓練才有推薦job與成長資格。 |
| [F89](#f89) | [58](#c58) | F86／F88／F89 兩模式的保存與父子關係。:  來源：behavioral hierarchy／resultSync；E10–E12、E24。狀態：Implemented／靜態＋歷史整合。兩模式共用可靠保存；訓練才有推薦job與成長資格。 |
| [F90](#f90) | [41](#c41) | F68／F69／F70／F90 遊戲化與適性資料邊界。:  來源：遊戲、progress、achievement、hat與recommendation；E10、E13–E19。狀態：Implemented／Partial並列。實線是現有資料依賴；帽子邀請缺口為虛線。 |
| [F91](#f91) | [59](#c59) | F91 家長資料流。:  來源：ParentResults、Settings、ResultSyncStatus；E35。狀態：Implemented／靜態。pending只反映目前裝置owner佇列，非全裝置總量。 |
| [F92](#f92) | [60](#c60) | F92 醫療端完整性與品質。:  來源：ClinicianDashboard、clinicalRecordIntegrity、professionalMetrics；E34。狀態：Implemented／靜態＋歷史隔離情境。不把待確認直接當待同步；無法得知他台尚未上傳筆數。 |
| [F93](#f93) | [61](#c61) | F93 研究端分析管線。:  來源：analytics features/statistics/ml/longitudinal/explainability；E25–E29。狀態：Implemented／Planned分離。mixed-effects尚未fit；demo不能當受試者成果。 |
| [F94](#f94) | [62](#c62) | F94／F95 匯出與假名化。:  來源：researchDashboard exports／dataset builders；E36、E46。狀態：Implemented／靜態。不是不可逆匿名保證；自由文字與稀有組合需再審。 |
| [F95](#f95) | [62](#c62) | F94／F95 匯出與假名化。:  來源：researchDashboard exports／dataset builders；E36、E46。狀態：Implemented／靜態。不是不可逆匿名保證；自由文字與稀有組合需再審。 |
| [F96](#f96) | [68](#c68) | F96 權限矩陣。:  來源：rebuild、migrations、accessVerification 與 API middleware；Implemented／靜態與既有隔離測試，正式 policy parity 尚未驗證。 |
| [F97](#f97) | [72](#c72) | F97 不同裝置並行與隔離。:  來源：owner-scoped queues／RLS；E11、E12、E24。狀態：Implemented／歷史本機整合；實體Blocked。兩裝置獨立儲存，伺服器以JWT與關聯約束授權，不共用前端鎖。 |
| [F98](#f98) | [70](#c70) | F98 離線保存與恢復。:  來源：resultStore／runtime／sync；E11、E12。狀態：Implemented／靜態＋歷史整合。本機真正失敗不得繼續假保存；網路失敗不阻止已持久化完成。 |
| [F99](#f99) | [71](#c71) | F99／F100 同步狀態與API錯誤分類。:  來源：syncRetryPolicy／resultSync；E12。狀態：Implemented／靜態＋歷史故障注入。INTERRUPTED屬遊戲生命週期，不能以網路重試直接觸發。 |
| [F100](#f100) | [71](#c71) | F99／F100 同步狀態與API錯誤分類。:  來源：syncRetryPolicy／resultSync；E12。狀態：Implemented／靜態＋歷史故障注入。INTERRUPTED屬遊戲生命週期，不能以網路重試直接觸發。 |
| [F101](#f101) | [73](#c73) | F101 瓶頸／監測點。:  來源：現有程式及歷史測試；靜態風險分析，非本次新 benchmark。 |
| [F102](#f102) | [84](#c84) | F102 風險矩陣。:  來源：本次程式／metadata 與歷史證據；嚴重度為工程評估，不是量化發生機率。 |
| [F103](#f103) | [77](#c77) | F103 功能稽核。:  去重單位採附錄 J 的 PFxx；相同功能出現在多個章節、route 或圖表不重複加數。Implemented 表示已有連接的實作，驗證程度另外列；Partial 是部分或未串接；Planned 是只有設計／尚未落實；Blocked 是所需驗證受環境阻擋；Not Verified 是無足夠證據；Deprecated、Not Applicable 不加入「已實作」總數。 |
| [F104](#f104) | [78](#c78) | F104 測試結果矩陣。:  以下整理既有 artifacts，並未在本次重跑遊戲測試／建置。時間、SHA／source hash、fixture 必須與結果一起讀。只讀文件結構、Mermaid parser 與純函式計算是本次新增的驗證。 |
| [F105](#f105) | [88](#c88) | F105 文獻與遊戲參數差異；F106 研究主張矩陣。:  來源：已核對原始文獻與本機 protocol；概念／設計稽核，不是效度驗證。 |
| [F106](#f106) | [88](#c88) | F105 文獻與遊戲參數差異；F106 研究主張矩陣。:  來源：已核對原始文獻與本機 protocol；概念／設計稽核，不是效度驗證。 |
| [F107](#f107) | [42](#c42) | F107 遊戲化設計與文獻關係。:  概念分析；非本系統介入試驗。隨機貼紙機率只是工程規則，未有實測證明好奇心、動機或留存提升。 |
| [F108](#f108) | [86](#c86) | F108 研究限制與下一步。:  來源：上述證據缺口；Planned／研究建議。先處理資料與操作可信度，再評估行為與臨床效果。 |

文件計數採整個Markdown原檔（含程式片段、表格、索引與URL），不是僅主文。中文不以空格分詞，因此同時列非空白字元、漢字與拉丁詞；無法把這些相加稱為學術中文「詞數」。表格數以Markdown分隔列計，公式數以獨立$$區塊計，一區可含多個等式；圖表需求碼108與Mermaid60是不同計數。

| 完稿項目 | 數量／結果 |
|---|---|
| Git branch／HEAD | main／b6c4a41b1d743716c9d4f5c7928cea99d92cf1e4 |
| 篇／章 | 10／100 |
| Mermaid／需求圖表碼 | 60／108 |
| Markdown表格／獨立公式區塊 | 96／12 |
| 非空白字元／漢字／拉丁詞 | 329079／50483／29197 |
| 全檔Unicode字元／UTF-8 bytes | 370889／492531 |
| 外部核對研究書目 | 22（APA7；R17/R22未取得完整全文，限制明列） |
| RAG documents／chunks／非空向量 | 239／11194／11194；239份皆待審，不能算239篇已核實書目 |
| 現行訓練難度 | 30＝六任務各五級；副本／正式span不重複算 |
| 成就定義 | 26＝6個現行growth＋20個Deprecated；tier不另當功能 |
| 帽子／貼紙種類 | 1個帽子外觀／23種貼紙；5回合不是5種收藏帽 |
| PF功能去重總數 | 62 |
| Implemented／Partial／Planned | 47／5／4 |
| Blocked／Not Verified／Deprecated | 2／2／2 |
| 尚未實作／無法驗證口徑 | Planned4／Blocked＋Not Verified共4；Deprecated另列 |
| 檔案保全 | 原2604檔（2348雙時點SHA-256＋256Git狀態及blob）未變更；只新增本報告 |
| 正式DB寫入／部署／寄信 | 0／0／0 |

重大技術風險與未解決項目見第84–85章；包括原始iPad事故、正式平台parity、RAG未審metadata、帽子邀請未串接與跨裝置獎勵一致性、UCB缺值偏差、以及尚未完成的心理計量／動機驗證。本文件是可追溯的工程與研究盤點，不是臨床驗證證書。
