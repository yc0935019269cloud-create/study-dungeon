# 共用核心 3.8.0

## 邊界

首頁直接建立滿版遊戲。#library 直達遊戲內教材浮窗，備份在設定與存檔，#quick 保留舊版快速練習。遊戲內的選單在 core/game/toolmenu.js，設定與音樂在 screens.js。learn.js 使用原版的課程、作答、戰鬥、複習和筆記，web/realm.js 將個人的 v2 或 v3 單元轉為講解、範例、實戰與複習步驟。tutor.js 提供遊戲內浮窗，模型只由 web/local-ai.js 載入。使用者的雲端資料庫與原站登入服務不在發布包。


- core/game/ 為由 v241 拆出的原版玩法模組。與原站本機共用 content、run、battle、pad 和 ink-fx，升級前以 SHA-256 核對這五份來源。Run 與 C 是遊戲規則和數值。Screens、RunUI、App 負責操作。英雄圖集與動效、裝飾、寵物、音效各由獨立模組處理。遊戲包按 core/game.lock.json 比對每檔 SHA-256。
- web/frame.js 依原載入順序建立本機畫面。web/realm.js 以 QB 介面注入已驗證的題目、接入存檔與筆畫。web/adventure.js 只傳當次單元與地牢狀態，web/store.js 管理 IndexedDB。主遊戲與快速練習各自保留角色。core/engine.js 是 v2 匯入、複習與快速練習核心，版本鎖為 core/release.json。不要用快速練習的測試取代原版 Run 及 Edge 的驗收。
- 助教互動卡由 core/game/cards.js、cards-ask.js 與按需載入的 a2ui.js、a2ui.css 組成，見 [助教互動卡](互動卡.md)。web/version.js 記錄發布版本並檢查更新，版本需與 core/game.lock.json 一致。
- web/links.js 只將最近一個來源的 FileSystemHandle 與顯示名稱存於獨立的本機資料庫。檔案內容只在開啟時讀取。指紋取單元 JSON SHA-256 前 128 位，存檔記錄指紋與題號以掛接進度。忘記來源不刪原始檔或歷史答題紀錄。雙擊檔案與網站儲存區不同。請參閱 [選取資料夾](https://developer.mozilla.org/en-US/docs/Web/API/Window/showDirectoryPicker)、[讀取授權](https://developer.mozilla.org/en-US/docs/Web/API/FileSystemHandle/requestPermission)。
- 存檔格式 study-save-2 向後相容。副本單元最多 150 個，共 16 MiB，保留最多另 8 MiB 給進度與索引。寫入以 rev 檢查過期分頁，前版與新版在同一交易保存。若讀到無法驗證的版本，改用上一份可讀快照，凍結覆寫，提供原始存檔救援與明確還原。救援下載可能含損壞或超限資料，需另存後排除問題，不應當作已修復備份。

- 還原前檢查完整遠征的題目參照、階段、角色、地圖及相關物件。成功還原時，preRestore 在同一筆交易留存還原前狀態，下次還原才更換。正常存檔的 previous 獨立更新。無法使用資料庫時，還原前副本只保留到關閉或重新整理。存檔異常時暫停寫入，保留讀取還原前副本的連線。可直接從上方警示下載副本，不必重整。若資料庫連線也已中斷，請先在營地另存原始資料，再重開遊戲。
- 完整遊戲的 web/game-text.js 為繁中對應英文與日文的詞表，web/locale.js 更新可見文字和提示。使用者的題幹、選項和詳解不走詞表。切換時不重建戰鬥頁。遊戲詞條改動時，請同步補兩種語言並重跑 languages.py。
- [原站接入計畫](原站接入計畫.md) 尚未執行。

落筆演出共用 core/game/ink-fx.js。只在戰鬥與含角色的學習場景處理畫筆放開事件，橡皮擦、打字、取消筆跡不發動。每筆立即重啟職業起手、武器效果與敵人反應，重用動畫節點。只有長特效與音效至少間隔 720 毫秒，前一招未結束不排隊。戰鬥傷害和經驗由原有規則獨立處理。素材庫的筆擊存檔最多合併 120 毫秒，離開畫面或主動要求 flush 時立即送出。

## 由原站提取更新

~~~powershell
python -B tools/sync.py audit "來源專案路徑"
python -B tools/rehearse.py "來源專案路徑"
python -B tools/sync.py pack
python -B tools/sync.py verify dist/adventure.zip
python -B tools/sync.py verify dist/core.zip
~~~

1. 第一次人工核對後用 baseline 取代 audit 建立本地 local/upstream.json。之後以 audit 掃原站 index.html 與 js、css、shared/game 底下的腳本、版面和子目錄，專案限定服務除外。回傳 2 表示有差異，不能直接發行。純教材更新略過，混合變更抽出功能，禁止整站鏡像或共用 Git 歷史。
2. 在乾淨分支移植差異，跑兩端相同測例。若來源和目標同改一段，先凍結版本，拆開教材依賴，分別重現兩端需求後再合。測試與人工稽核通過才更新鎖檔。依據變更調整版本，重新 baseline，禁止自動以來源覆蓋鎖。
3. pack 建立 dist/adventure.zip（原版玩法模組與鎖、授權）與 dist/core.zip（匯入與快速練習、鎖及授權）。verify 比對重建包，不能代替數位簽章。下游只掛所需模組和轉接器。完整網頁與素材用 tools/site.py --zip。
4. rehearse.py 只在兩個暫存 Git 工作目錄複製原站的 content.js 與 run.js，先與新端測八職業基準。兩端載入同份鎖定模組，再於原站副本分支增加 xpPercent()。只對審過的一個路徑執行 git apply --check、套用、驗證雙端輸出與檔案雜湊一致、還原再驗。原站本體不寫入，未啟用正式雙向自動更新。實際下游升級需獨立批准與全站回歸。
