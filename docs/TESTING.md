# 驗證方式

以下指令在已納入 Git 的完整原始碼執行，需 Python 3.10+、jsonschema 4.18+、Node.js 24、Playwright Python 和 Edge。遊戲本身無須安裝。瀏覽器測試統一使用 tests/silent_edge.py，強制靜音及停用音訊輸出。開啟網頁與子框架前注入朗讀替身，記錄文字，Web Audio 只在接往裝置前歸零，保留真實音效節點供測試。

~~~powershell
python -B -X utf8 tools/bundle.py
python -B -X utf8 tests/audit.py
node --test tests/planner.test.cjs
# 長教材測試另需 PyMuPDF，內容為自製練習單，不呼叫外部 AI。
python -B -X utf8 tests/long_materials.py
# 長單行、雙欄、同頁跨段、批次越界及三語貼回更新與復原。
python -B -X utf8 tests/material_edges.py
python -B -X utf8 tests/browser.py
python -B -X utf8 tests/realm.py
python -B -X utf8 tests/boundary.py
python -B -X utf8 tests/links.py
python -B -X utf8 tests/revision.py
python -B -X utf8 tests/languages.py
python -B -X utf8 tests/camp.py
node --test tests/try_three.test.cjs
python -B -X utf8 tests/try_three.py
python -B -X utf8 tests/wizard.py
python -B -X utf8 tests/material_journey.py
node --test tests/outline.test.cjs
node --test tests/recheck.test.cjs
python -B -X utf8 tests/materials.py
python -B -X utf8 tests/batches.py
python -B -X utf8 tests/review.py
python -B -X utf8 tests/lesson_languages.py
python -B -X utf8 tests/impact.py
python -B -X utf8 tests/loading.py
python -B -X utf8 tests/silence.py
python -B -X utf8 tests/sandbox_isolation.py
python -B -X utf8 tests/interactive.py
python -B -X utf8 tests/interactive_gate.py
python -B -X utf8 tests/rich.py
python -B -X utf8 tests/validation3.py
python -B -X utf8 tests/study_tools.py
node --test tests/cards.test.cjs
python -B -X utf8 tests/cards.py
python -B -X utf8 tests/pen.py
python -B -X utf8 tests/pen.py --window
python -B -X utf8 tests/pen.py --guard
node --test tests/xp.test.cjs
python -B -X utf8 tests/pages.py
python -B -X utf8 tests/long.py 0
python -B -X utf8 tools/site.py --zip
~~~

- audit.py 核對執行清單、敏感樣式、相對連結、JS 語法、671 PNG、14 MP3、鎖檔、Python 18 項和 Node 5 組。測資在測試當下產生。來源掃描不能取代授權與個資人工確認。
- browser.py 涵蓋空庫、隨機試玩隔離、備份、壞檔、匯入、題目重複、八職業、49／50 筆、分頁衝突、390／1280 及三語。子路徑測試要求根路徑 404。助教與 YouTube 自動測試使用替身，不連付費 API。額外人工操作使用真實 YouTube API，靜音下確認播放時間前進、歌單切換和音量，未測音色或完整循環。
- realm.py 在手機尺寸逐頁開啟原版遊戲，驗證混科、不等式、LaTeX、原版計算紙、備份還原、逐職等級與冷卻及正解主擊。另有完整遊戲瀏覽器實玩與截圖，隨機地圖不保證所有事件皆出現。
- boundary.py 以精確 16 MiB 舊備份還原、開局、答題、重開和再匯入，拒絕副本容量溢出，另模擬損壞資料、讀前版與下載原始資料再復原。
- links.py 在網站子路徑以真實瀏覽器私有檔案 handle 代替原生選擇對話框，檢查跨重整、單檔與目錄、模擬拒絕授權、刪除來源、重新選取與大型題庫。另以實體暫存檔案走 file: 資料夾回退路徑。原生 OS 授權視窗、Firefox、Safari、觸控筆與真實 Pages 尚待實機驗證。
- [隔離升級與回退測試](ENGINE.md) 另需原站讀取權限。公開前另做獨立稽核，勿直接部署工作目錄。

## 第三階段複驗補測

- revision.py 以實體檔重選及瀏覽器私有檔案控制代碼測教材失效、替換、忘記來源、復原和分開放棄。使用 Conservation = 1 開深淵、答題、備份與跨隔離環境還原。移除 queue 或破壞階段資料必須拒收。另以 24 題自由遠征檢查 18 個角色數值，逐一測漏欄、空值與超出有限範圍。經驗倍率、連擊上限、金幣倍率還會逐項經介面測試，核對拒收前後的舊局、進度及還原前副本。模擬當下停寫與啟動救援後皆須能立即下載副本，合法還原後須能繼續擊殺並正確計算經驗與金幣。落筆後主擊固定 10，蓄力斬在無特殊防禦時另造成 15，冷卻剩 3。
- boundary.py 必須等還原完成、回到營地後才重開。建議連跑兩次，確認損壞列與還原前進度分開保存。
- languages.py 以手機尺寸測營地、初次選寵、14 個頁面和戰鬥中切換，保留存檔及中文教材。另測題庫預覽選項的無障礙標籤隨語系切換，以及麻痺取消暴擊的英日提示。long.py 參數 0、1、2 依序為繁中、英文、日文。以 100 題合成資料實玩遠征、深淵，截圖放在 local 下。路線與答題數隨機。
- pages.py 在本機讀取兩份臨時 ZIP，模擬兩個 HTTPS 子路徑，使用播放器替身。設定詳見 [Pages](PAGES.md)。

try_three.test.cjs 用末速、頂點位置差分和定力作功各自驗算。try_three.py 驗證三語桌機與手機新玩家的兩次點擊、重試、切語言、進入精靈，以及試玩前後與舊有存檔逐欄相同。

camp.py 從真正的預設入口驗證 390px 與 1280px 的完整遊戲、空白題庫、原版學習通關、設定頁匯出與還原、音量和自備代理。wizard.py 使用 1366×768 與 390×844 的三語獨立環境，從營地操作精靈。#library 開啟遊戲內教材浮窗。material_journey.py 另外實際複製「下一批」，在重整前後貼上並合併兩批，驗證進度、預覽、第一課與異常缺批。舊版快速練習及救援測試使用 #quick，或由設定的進階選單進入。助教代理測試只使用本機替身。首次測試本機模型請在空白的隔離環境從工具列開啟助教，輸入簡短算術，確認沒有任何帶題目的網路請求。下載完成後重開，再斷網提問以檢查快取。

- pen.py 可帶原站根目錄，依序測刷框架新玩家、原站新玩家和原版選擇。50 筆必須有 50 次職業起手，另驗橡皮擦、首兩次完整出招、快速落筆、收招、旋轉、關閉及筆傷。impact.py 另測八職業同畫格連續起手。
- study_tools.py 在 390×844 與 1280×800 各跑繁中、英文、日文，從「看功能示範」實際操作配對卡、收合說明、遮答速記、虛擬題本與給分規則，並核對個人存檔不變、匯入與重整、鍵盤操作、水平溢出、JS 錯誤和 HTTP 4xx／5xx。
- cards.test.cjs 核對互動圖公式、三語問句、AI 文字比對與壞資料。cards.py 在 375×667 與 1280×900 各跑三語，涵蓋沒有模型時出圖、算錯提示、失敗重試、表單、切換語言、收藏重開與備份、代理取消，並用本機伺服器和真實 HTTP 快取測版本更新。AI 一律用替身。第一個參數可指定截圖資料夾，後面可只跑幾段，例如 `375/0 saved updates`。
- rich.py 用自製色塊與音訊，驗兩種匯入、七類頁面、各種問答及還原。validation3.py 比對兩套驗證器。loading.py 可帶原站根目錄，在隔離瀏覽器驗模型故障與角色重試、戰鬥偏好及公告獎勵。
