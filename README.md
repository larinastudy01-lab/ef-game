# 蒐秘蜜 EF Forest

> 以遊戲理解孩子的認知歷程，讓每一次探索都成為可被理解的成長紀錄。

**網頁化幼兒執行功能評測與適性訓練系統**  
國立臺南大學｜數位學習科技學系｜畢業專題

[系統展示](https://larinastudy01-lab.github.io/ef-game/) · [專題技術文件](https://hackmd.io/@larina20040412/HJDApahpzg)

![React](https://img.shields.io/badge/React-18-61DAFB) ![Node.js](https://img.shields.io/badge/Backend-Node.js-339933) ![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1) ![AI](https://img.shields.io/badge/AI-UCB1%20%7C%20RAG-7957D5)

## 01｜專案背景

學齡前幼兒正處於認知與自我調節能力快速發展的階段。記住指令、等待適當時機再行動，以及在規則改變後調整原有行為，都是執行功能（Executive Function, EF）在日常生活中的具體表現。

然而，單次評測往往難以呈現幼兒長期的行為變化，而固定難度的數位遊戲也不一定能回應不同幼兒的能力差異。蒐秘蜜以故事化森林為情境，整合認知任務、試次層級資料紀錄、適性訓練及專業端資訊呈現，探索數位科技如何支持幼兒認知發展的觀察與追蹤。

本系統為研究與教育用途的原型，並非經臨床驗證的診斷工具，不能取代專業評估。

## 02｜核心設計目標

- **適齡互動**：以故事角色、圖像與語音引導降低文字閱讀負擔。
- **評測與訓練分離**：正式評測維持一致規則，日常訓練則允許個別化調整。
- **細粒度資料蒐集**：保留每個試次的行為資訊，而非僅記錄總分。
- **個人化推薦**：結合任務內難度調整與跨任務推薦策略。
- **跨角色資訊整合**：支援幼兒操作、家長觀察及醫療與研究端的資料檢視。
- **知識輔助**：透過檢索增強生成提供有來源依據的資訊輔助。

## 03｜執行功能與六項認知任務

| 認知構面 | 說明 |
| --- | --- |
| 工作記憶（Working Memory） | 暫時保留並運用資訊的能力 |
| 抑制控制（Inhibitory Control） | 抑制不適當或過早反應的能力 |
| 認知彈性（Cognitive Flexibility） | 因應情境與規則變化調整行為的能力 |

| 任務 | 主要觀察面向 | 操作概念 |
| --- | --- | --- |
| Picture Memory（PM） | 視覺工作記憶 | 記住圖像並辨識先前呈現的物件 |
| Corsi Block Tapping（CBT） | 視空間工作記憶 | 依照呈現順序重現位置序列 |
| Simple Reaction Task（SRT） | 反應速度、注意表現 | 在目標刺激出現後做出反應 |
| Silly Sound Stroop Task（ART／ARI） | 抑制控制 | 依指定規則回應聲音或圖像刺激，抑制干擾 |
| Linking Balloons（LB） | 注意、序列處理與規則維持 | 依任務規則連接目標 |
| Dimensional Change Card Sort（DCCS） | 認知彈性 | 依不同分類規則進行卡片分類 |

各任務可能同時涉及多種認知歷程，不宜將單一遊戲分數直接視為特定能力的臨床量測結果。

### 正式評測規格摘要

- SRT：以八分鐘為設計規格。
- PM：記憶負荷由 2 至 7，每個負荷安排兩次試次。
- CBT：採 3 × 3 空間配置，序列長度由 2 至 7，每個長度安排兩次試次。
- DCCS：採三階段規則設計，觀察規則維持與轉換表現。

以上為專題設計摘要，實際施測流程及終止條件以正式版本程式與研究文件為準。

## 04｜系統操作流程

```mermaid
flowchart TD
    A[登入與角色辨識] --> B[幼兒遊戲入口]
    B --> C[正式評測]
    B --> D[日常訓練]
    C --> E[標準化任務流程]
    D --> F[適性任務推薦與難度調整]
    E --> G[Trial 行為資料]
    F --> G
    G --> H[資料儲存與分析]
    H --> I[家長端成長紀錄]
    H --> J[醫療與研究端資訊檢視]
    H --> F
```

| 項目 | 正式評測 | 日常訓練 |
| --- | --- | --- |
| 目的 | 建立可比較的行為紀錄 | 支持反覆練習與個別化學習 |
| 任務規則 | 依固定施測規格 | 依訓練策略調整 |
| 難度 | 依正式流程安排 | 依表現調整 |
| 回饋 | 避免干擾評測結果 | 提供適齡互動與鼓勵 |
| 資料用途 | 表現觀察與跨次比較 | 訓練歷程與推薦依據 |

## 05｜適性推薦：UCB1

系統採兩個層次的個人化設計：任務內難度調整處理單一遊戲的挑戰程度；跨任務推薦則運用 Upper Confidence Bound（UCB1）平衡探索與利用。

$$
UCB_i=\\bar{r}_i+\\sqrt{\\frac{2\\ln N}{n_i}}
$$

- $\\bar{r}_i$：任務 i 的歷史平均獎勵。
- $N$：所有候選任務的累計選擇次數。
- $n_i$：任務 i 的選擇次數。

第一項反映既有回饋，第二項提高較少被選擇任務的探索機會。標準 UCB1 通常先初始化尚未選擇的候選項目，以避免除以零。

```mermaid
flowchart LR
    A[歷史訓練紀錄] --> B[計算候選任務分數]
    B --> C[選擇推薦任務]
    C --> D[幼兒進行訓練]
    D --> E[更新表現與獎勵]
    E --> B
```

此公式為標準 UCB1 原理說明；專案實際獎勵定義、候選任務限制與權重應以程式版本為準。推薦分數並不等同於臨床風險分數。

## 06｜Trial-level 行為資料

相較於只保留遊戲總分，試次層級資料能支持更細緻的錯誤與反應歷程分析。例如，兩名幼兒可能有相同正確率，卻呈現不同反應時間分布或錯誤型態。

| 概念欄位 | 用途 |
| --- | --- |
| Participant / Session | 區分個別幼兒與操作場次 |
| Task / Trial | 識別任務與試次 |
| Difficulty / Phase | 保留難度或規則階段資訊 |
| Accuracy | 紀錄反應正確性 |
| Reaction Time | 觀察反應速度與變異 |
| Error Type | 區分可辨識的錯誤類型 |

上述為概念資料模型，並非資料庫實際欄位名稱。分析時應考慮年齡、裝置、操作環境、缺失資料及重複練習效應。

## 07｜RAG 知識輔助

Retrieval-Augmented Generation（RAG）將外部知識檢索與生成式模型結合，使系統能先取得相關資料，再生成具脈絡的說明。

```mermaid
flowchart LR
    A[知識文件] --> B[切分與向量化]
    B --> C[(pgvector)]
    D[使用者問題] --> E[查詢向量化]
    E --> F[相似度檢索]
    C --> F
    F --> G[相關知識片段]
    G --> H[OpenAI API]
    D --> H
    H --> I[資訊輔助回覆]
```

系統採多語向量檢索與 PostgreSQL pgvector 作為知識檢索基礎。RAG 有助於降低無依據生成的風險，但無法保證所有回答正確，也不能取代專業醫療判斷。

## 08｜系統架構與技術選型

```mermaid
flowchart TD
    A[React 網頁前端] --> B[Node.js / Express API]
    B --> C[(Supabase / PostgreSQL)]
    B --> D[適性推薦與資料分析]
    B --> E[RAG 知識輔助]
    E --> F[(pgvector)]
    E --> G[OpenAI API]
```

| 技術 | 用途 |
| --- | --- |
| React 18 | 遊戲互動與多角色介面 |
| Node.js / Express | 後端服務與 API |
| Supabase / PostgreSQL | 帳號與行為資料管理 |
| Row Level Security（RLS） | 資料存取隔離 |
| pgvector | 向量儲存與檢索 |
| OpenAI API | 知識輔助回覆生成 |
| GitHub Pages | 網頁展示部署 |

架構圖為邏輯分層示意，不代表所有網路請求均經過同一後端路徑。

## 09｜使用者體驗與遊戲化

森林故事、角色引導、語音提示、成就與猜帽子等互動設計，讓幼兒能在較具親和力的情境中進行任務。設計重點不只是提高趣味，也包括減少不必要的認知負擔、維持規則一致性，以及避免正式評測中的提示與動畫影響行為量測。

## 10｜醫療資訊與研究應用

蒐秘蜜嘗試將數位認知任務轉化為可追蹤、可檢視的行為資料。醫療與研究端可透過歷程紀錄觀察表現變化，家長則可藉由較易理解的資訊認識幼兒的操作情形。

此專題涉及醫療資訊領域中的人機互動、數位評測、資料治理、個人化演算法及可解釋資訊呈現。未來若要進入實際臨床應用，仍須完成信效度驗證、適齡常模建立、研究倫理審查與專業人員評估。

## 11｜資料安全與系統可靠性

- 透過角色權限與 RLS 限制資料存取範圍。
- 不應將幼兒個人資料、測試帳密、API 金鑰或正式資料庫憑證放入公開儲存庫。
- 多裝置操作、網路中斷與暫存同步為重要的可靠性測試情境。
- 評測與訓練紀錄應保留清楚的模式識別，避免混用。
- 涉及幼兒資料的實際研究須依適用法規、知情同意與倫理要求辦理。

## 12｜研究限制與未來展望

目前系統仍應視為研究開發原型。後續可優先驗證跨裝置反應時間一致性、同步可靠性、不同年齡幼兒的可用性、認知任務的心理計量特性，以及適性推薦是否帶來可量化的訓練效益。RAG 亦須持續檢驗知識來源品質、回答正確性及不確定性呈現。

## 13｜參考文獻

以下為相關理論與方法的基礎文獻，並非完整專題引用清單。

1. Diamond, A. (2013). Executive functions. *Annual Review of Psychology, 64*, 135–168. https://doi.org/10.1146/annurev-psych-113011-143750
2. Zelazo, P. D. (2006). The Dimensional Change Card Sort (DCCS): A method of assessing executive function in children. *Nature Protocols, 1*, 297–301. https://doi.org/10.1038/nprot.2006.46
3. Auer, P., Cesa-Bianchi, N., & Fischer, P. (2002). Finite-time analysis of the multiarmed bandit problem. *Machine Learning, 47*, 235–256. https://doi.org/10.1023/A:1013689704352
4. Lewis, P., et al. (2020). Retrieval-augmented generation for knowledge-intensive NLP tasks. *Advances in Neural Information Processing Systems, 33*, 9459–9474. https://arxiv.org/abs/2005.11401

---

**EF Forest｜蒐秘蜜**  
讓科技不只記錄孩子答對了多少，也試著理解孩子是如何完成每一次探索的。
