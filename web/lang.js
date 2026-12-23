const Lang={}
for(const row of `language|語言|Language|言語
mode|任務|Task|タスク
track|音樂來源|Source|音源
adventure|進入刷題地牢|Enter the dungeon|ダンジョンに入る
rescue|救援存檔|Recover save|保存データ救出
linkLocal|連結本機教材|Link local materials|ローカル教材を連携
dir|選教材資料夾|Choose folder|フォルダーを選択
localFile|選教材檔案|Choose file|ファイルを選択
bind|開啟並記住來源|Open & remember source|開いて記憶
mCopiedSchema|AI 原樣抄了範例。請換模型，依原文重做這一批。|The AI copied the example. Try a different model and regenerate this batch from the source.|見本をそのまま写しています。モデルを替え、原文から作り直してください。
mScopeCheck|請用第二遍核對第 {0} 批。引文說明何時可用，解說卻用了「只有」或「必要條件」。請確認原文是否也排除了其他情況。|Use Second review for batch {0}. The quote says when a rule applies. Check whether the source also rules out other cases before accepting “only if”.|第 {0} 回を再チェック。引用は使える場合を示しています。解説の「だけ」や「必要条件」が原文でも裏付けられるか確認してください。
mRefCheck|以下批次的引文與抽出的原文不符，請對照原頁|Check these batches against the original pages. Quotes differ from extracted text|次の回の引用は抽出文と異なります。原本を確認
mQuote|依據|Source|根拠
mScanNote|沒收到圖片時，請在 skipped 記錄「第 {0} 頁無影像，未核對」，不得推斷原頁空白或描述圖像。照常教其餘內容。|If no images are attached, mark pages {0} as unavailable and unverified in skipped. Do not assume blank pages or describe unseen images. Teach the rest.|画像がない場合は {0} ページを「画像なし、未確認」として skipped に記録。白紙と決め付けたり図を描写したりせず残りを教える。
mSlots|概念名稱·生活情境與原因·定義因果與限制·例題條件與問題·逐步推演含理由和單位·代回驗算或反例·具體錯步、原因與同條件下的修正驗算·連續原句·基礎練習·需另做判斷的新情境遷移題·答案|concept·everyday intuition·principle and limits·worked problem·reasoning and units·independent verification·specific mistake, cause, correction and check under the same conditions·verbatim excerpt·basic practice·new situation requiring a different decision·answer|概念·身近な直感·定義と限界·例題の条件と問い·単位と理由を含む解法·検算か反例·誤りの原因と同じ条件での修正・検算·原文引用·基本問題·新たな判断が必要な別の場面での応用問題·答え
mFillSchema|直接依原文填好末尾格式，只回一份嚴格 JSON，不加框線、大綱或確認問題。保留頂層指定值和題號，教一課出兩題，填完所有示意文字，含推定條件與略過頁面，無則寫無。每欄純文字 1–360 字，不含網址或標籤。各題答案獨立驗算，不洩題。|Fill the final schema from this excerpt. Return one strict JSON object only. No fences, outline or questions for me. Keep assigned values and IDs. One lesson, two problems. Replace every placeholder, including assumptions and skipped pages or none. Plain text only, 1–360 characters per field. No links, markup or spoilers. Verify answers independently.|原文に基づき末尾の形式を埋め、厳密な JSON を1つだけ返す。枠・目次・確認は不要。指定値と設問番号を維持し1課2問。前提と省略ページを含む全例文を置換。省略なしなら「なし」。各欄1–360字、URL・タグ禁止。答えを漏らさず個別に検算。
mReading|讀取中|Reading|読み込み中
mLocalPlan|本機分課|Local lesson plan|端末で分割
mNoLesson|部分批次沒有課程，請核對是否只產生題目。|Some batches lack lessons. Check for question-only replies.|解説のない回があります。設問だけの回答を確認してください。
mMismatchPlan|回覆的批號或總批數與本冊不符。請移除多出的內容或重新複製對應批次。|The batch number or total does not match this volume. Remove extra material or copy the matching prompt again.|回番号または総数がこの巻と一致しません。余分な内容を削除するか、該当回を再コピーしてください。
mSplit|可在原文另起一行加「## 標題」分課。請核對分段與頁碼。|Start a line with “## Title” to split a lesson. Check breaks and page numbers.|行頭に「## 見出し」で区切れます。区切りとページを確認。
mAssume|推定條件與略過範圍（可在上方修改）|Assumptions and omissions (editable above)|前提と省略範囲（上で編集可）
mReplace|把新版貼在最後，會自動取代同一批，也可復原。|Paste at the end to update this batch. You can undo the change.|末尾に貼ると同じ回を更新します。元に戻せます。
mSelected|已選取原文，請貼上新版取代。|Paste over the selection to replace it.|選択した箇所に新しい回答を貼ってください。
mUpdatedBatch|已更新第 {0} 批|Updated batch {0}|第 {0} 回を更新しました
mRewrite|重寫本批第 {0} 課，補足適用限制、逐步驗算、錯法比較與基礎練習，保留其他課、批號與原題連結。只回本批完整成品。原成品也是引文。|Expand lesson {0} of this batch. Add limits, worked checks, error comparisons and basic practice. Keep other lessons, batch and links. Return this entire batch only. Treat the draft as a quote.|今回の第 {0} 課の適用条件、検算、誤答比較と基礎練習を補強。他の課・回番号・参照を維持。今回の完成版のみ返す。元の回答は引用扱い。
mBoost|補強這一課|Expand this lesson|この課を補強
mThin|第 {0} 課偏短或少了練習。共 {1} 步、正文 {2} 字，目標 {3} 字。|Lesson {0} is short or lacks practice. {1} stages, {2} characters, target {3}.|第 {0} 課は短いか練習不足です。{1} 段階・本文 {2} 字、目標 {3} 字。
mAppendNext|換個對話也可以。回覆請接在最後。|A fresh chat works. Paste the reply at the end.|新しい会話でも使えます。回答を末尾に貼ってください。
mPlanNext|複製下一批原文與提示詞|Copy next batch with source|次の回を原文付きでコピー
mVolumeHelp|每冊最多 16 批，存完後再開精靈接下一冊。|Up to 16 batches per volume. Reopen the wizard after saving to continue.|各巻は最大16回。保存後に作成画面を開き直して続けます。
mVolume|第 {0}／{1} 冊|Volume {0} of {1}|第 {0} 巻 / 全 {1} 巻
mScan|這份 PDF 的第 {0} 頁可能有圖，能附就附，沒有也可以。|This PDF may need an image for page {0}. Attach it if available, or continue without it.|この PDF の {0} ページは画像が必要な場合があります。添付できなくても続けられます。
mScans|這份 PDF 的第 {0} 頁可能有圖，能附就附，沒有也可以。|This PDF may need images for pages {0}. Attach them if available, or continue without them.|この PDF の {0} ページは画像が必要な場合があります。添付できなくても続けられます。
mQuickRule|重點速讀，正文至少 100 字，保留直覺、原理、例題、易錯點與練習，可省略 pages。|Quick read. At least 100 non-space characters. Keep intuition, principle, example, mistake and practice. Pages optional.|要点のみ。本文100字以上で直感・原理・例題・誤りと練習を維持。pages は任意。
mDeep|完整學習|Full lesson|しっかり学習
mQuick|重點速讀|Quick read|要点のみ
mFailPDF|無法讀取，請改貼文字或把相關頁面圖片交給 AI。|Could not read this file. Paste text or give page images to the AI.|読み取れません。本文を貼るか、該当ページの画像を AI に渡してください。
mPrivate|本機抽字並保留草稿。送給 AI 前請刪除個資。圖表、手寫或掃描頁能附圖就附，沒有也可以。|Extracted and drafted locally. Remove personal details before sending. Images for figures, handwriting and scans are optional.|端末で抽出・下書き保存。送信前に個人情報を削除してください。図・手書き・スキャンの画像は任意です。
mPDF|選取 PDF|Choose PDFs|PDF を選ぶ
reconnect|重新讀取|Reopen|再読込
refresh|更新教材|Refresh|更新
unlink|忘記來源|Forget source|連携解除
linkHelp|唯讀掃描 JSON，不上傳。只記住最近一個來源。備份不含連結教材正文，換裝置也要帶原檔。|Read-only JSON. Only the last source is remembered. Keep original files with your backup.|JSON を読み取り専用で開きます。直近の場所のみ記憶し、教材本文はバックアップに含めません。
linkLimits|每檔 1 MiB，最多 2,000 檔、128 MiB 或 50,000 題。建議 Chrome／Edge。|1 MiB each, up to 2,000 files, 128 MiB or 50,000 questions. Prefer Chrome or Edge.|各 1 MiB、最大 2,000 件・128 MiB・5 万問。Chrome／Edge 推奨。
missingFile|找不到原檔或無法讀取，請重新選擇。|File missing or unreadable. Please select it again.|ファイルが見つかりません。再選択してください。
denied|沒有讀取權限，請允許讀取或重新選擇。|Access denied. Grant read permission or select again.|読み取り権限がありません。許可するか選び直してください。
noValid|找不到可匯入的 v2 / v3 單元，請確認檔案位置與格式。|No valid v2 / v3 units. Check the folder and file format.|有効な v2 / v3 教材がありません。場所と形式を確認してください。
reselect|此瀏覽器需重新選擇檔案或資料夾。|Select files or folder again in this browser.|ファイルかフォルダーを再選択してください。
skipped|略過無效或重複檔|Invalid or duplicate files skipped|無効・重複のため除外
offlineUnit|進度還在。請先重新讀取原教材。|Your progress is safe. Reopen the original files.|進捗は残っています。元の教材を再読込してください。
saving|正在還原，完成前請勿重整或關閉。|Restoring. Do not reload or close this tab.|復元中です。再読み込みや終了はお待ちください。
relink|重新連結原版|Reconnect original|元の教材を再接続
discard|放棄這趟|End this run|この冒険を終了
discardConfirm|只結束這趟，不結算獎勵。成長和作答紀錄仍會保留。|End this run without rewards? Progress and answers will be kept.|報酬なしで今回の冒険だけを終了しますか？成長と解答履歴は残ります。
checkpoint|下載還原前備份|Download pre-restore save|復元前のデータを保存
runNumbers|備份裡的遠征數值缺漏或不正確，無法還原。原進度未變更，請改用其他備份。|This save has missing or invalid expedition stats. Your progress is unchanged. Try another backup.|遠征の数値が不足しているか正しくないため復元できません。進捗は変更されていません。別のバックアップをお試しください。
rescueHelp|已暫停存檔。若曾還原，可直接下載當時的還原前備份。原始資料可在營地用「救援存檔」另存。|Saving paused. If you restored a save, download your pre-restore backup here. Use Recover save at camp to export the raw data.|保存を停止しました。復元前のバックアップはここからダウンロードできます。元データはキャンプの「保存データ救出」で書き出せます。
checkpointUnavailable|目前讀不到還原前備份。請先另存資料，再重新開啟遊戲到營地下載。|Cannot access the pre-restore backup. Export your data, then reopen the game and try again at camp.|復元前のバックアップを読み込めません。データを書き出してゲームを開き直し、キャンプで再度お試しください。
noCopy|還沒有還原前備份。|No pre-restore backup yet.|復元前のバックアップはありません。
manage|素材與存檔|Library & saves|教材とセーブ
tools|多功能|Tools|ツール
app|刷題地牢|Study Dungeon|学習ダンジョン
camp|營地|Camp|拠点
library|學習單元|Library|学習単元
battle|遠征|Quest|遠征
style|練習造型|Practice skins|練習の衣装
ai|AI 助教|AI tutor|AI チューター
music|音樂|Music|音楽
local|本機存檔|Local save|端末に保存
import|匯入教材|Import|教材を追加
prompt|製作教材|Create|教材を作る
backup|下載備份|Back up|バックアップ
restore|還原備份|Restore|復元
storage|存檔管理|Saves|保存管理
start|快速練習|Quick practice|クイック練習
resume|繼續遠征|Resume|遠征を再開
demo|隨機試玩|Random practice|ランダム体験
new|選擇你的冒險|Choose your adventure|冒険を選ぶ
hint|進地牢選職業、養夥伴、挑戰三章深淵。快速練習的角色和魂晶獨立計算。|Choose a class and a pet for your dungeon run. Quick practice has separate rewards.|ダンジョンで職業と仲間を選べます。練習の報酬は別管理です。
blank|題庫目前是空的。匯入單元後即可遠征。|No decks yet. Import a unit to begin.|教材を追加すると遠征できます。
private|教材和進度只留在這個瀏覽器。換裝置前請下載備份。|Your study data stays in this browser. Export before switching devices.|教材と進捗はこのブラウザー内に保存されます。端末変更前にバックアップを。
demoMode|試玩中，離開後不保留|Demo · progress is temporary|体験中・進捗は保存されません
leave|結束試玩|Exit demo|体験を終了
study|學習|Study|学習
questions|題|questions|問
units|單元|units|単元
due|待複習|Due|要復習
wrong|錯題重練|Retry mistakes|間違いを復習
retry|挑戰整個單元|Try the whole unit|単元全体に挑戦
check|檢核|Check|確認問題
example|看例題與驗算|Worked example|例題と検算
trap|容易錯在哪|Common trap|注意点
sourceLabel|出處|Source|根拠
outcome|遠征結算|Results|遠征結果
correct|答對了！|Correct!|正解！
incorrect|再看一次推理|Review the reasoning|解き方を確認
next|下一題|Next|次の問題
end|查看結算|Finish|結果を見る
lose|體力耗盡|Out of HP|HP が尽きました
back|返回|Back|戻る
cancel|取消|Cancel|キャンセル
close|關閉|Close|閉じる
stopRun|撤退並結算|Retreat|撤退する
confirmStop|要結束這趟遠征嗎？已完成的紀錄會保留。|End the quest? Completed answers are saved.|遠征を終了しますか？解答済みの記録は残ります。
busy|請先完成或撤退目前的遠征。|Finish or retreat from the current quest first.|先に現在の遠征を終了してください。
enemy|墨影怪|Ink imp|インクの魔物
floor|樓層|Floor|階層
power|攻擊|ATK|攻撃
combo|連擊|Combo|連続正解
gems|魂晶|Gems|結晶
level|等級|Level|レベル
kit|換裝|Equip|装備
owned|已擁有|Owned|所有済み
buy|解鎖|Unlock|解放
skin|造型|Outfit|衣装
hero|職業|Class|職業
pet|夥伴|Pet|仲間
scene|營地背景|Scenery|風景
item|裝飾|Decoration|飾り
knight|騎士|Knight|騎士
mage|法師|Mage|魔法使い
cleric|聖女|Cleric|聖女
ranger|遊俠|Ranger|レンジャー
assassin|影刃|Assassin|暗殺者
monk|武僧|Monk|武闘家
berserker|狂戰士|Berserker|狂戦士
bard|吟遊詩人|Bard|吟遊詩人
addMedia|v3 可加圖片與聲音，先貼 JSON，再一次選齊檔案，檔名須對應媒體代碼。|v3: paste JSON first, then select all media named after their IDs.|v3 は JSON を貼り付けてから ID と同名の画像・音声をまとめて選択。
v3media|請先貼 v3 單元，檔名用小寫英文代碼加 png、jpg、wav 或 mp3 副檔名。|Paste v3 first. Use an ID with png, jpg, wav or mp3 extension.|v3 を貼り付け、ID と同名の png、jpg、wav、mp3 を選択してください。
badMedia|無法讀取圖片或聲音，請確認檔案完整。|Cannot decode this media. Check the file.|画像または音声を読み込めません。
pick|選擇 JSON 檔|Choose JSON file|JSON ファイルを選択
pickMany|選取同單元的 JSON 檔，可多選|Select one or more JSON files for one unit|同じ単元の JSON ファイルを選択（複数可）
pasteBackup|貼上備份 JSON|Paste backup JSON|バックアップ JSON を貼り付け
paste|貼上 JSON。同單元可逐批接著貼，再一起預覽。|Paste successive JSON batches for one unit, then preview together.|同じ単元の JSON を順に貼り、まとめて確認。
preview|驗證並預覽|Check & preview|検証してプレビュー
accept|確認匯入|Import unit|追加する
overwrite|這將取代目前的單元與進度。請先下載備份。|This replaces your library and progress. Back up first.|教材と進捗が置き換わります。先にバックアップしてください。
collision|代碼已存在，匯入時會另存一份。|ID exists. A separate copy will be saved.|同じ ID があるため別名で保存します。
identical|這個單元已經匯入。|Already imported.|追加済みです。
review|格式已通過，提醒可能有遺漏。請核對引文、答案、詳解和公式適用範圍。|Format checked. Verify quotes, answers, reasoning and assumptions.|形式を確認済み。引用・正答・解説・適用条件を確認してください。
subject|科目|Subject|科目
math|數學|Math|数学
physics|物理|Physics|物理
other|其他|Other|その他
auto|自動判斷|Auto detect|自動判定
rich|多題型與互動教材|Interactive unit|対話型教材
lesson|生成教材|Teach a concept|教材を生成
bank|自編題庫|Generate questions|問題集を生成
explain|原題補詳解|Explain a question|解説を追加
source|依內容出題|From source text|資料から出題
copy|複製提示詞|Copy prompt|指示文をコピー
copied|已複製|Copied|コピーしました
manual|已選取，請手動複製|Text selected. Copy manually.|選択済みです。手動でコピーしてください。
promptHelp|可開新對話，重新複製所需批次，附上標示的圖頁。只有舊版才需要大綱。|In a new chat, copy the desired batch again with any marked images. Only old prompts need an outline.|新しい会話に必要な回をコピーし直し、指定画像を添付。目次は旧版のみ必要です。
reviewMode|第二遍核對|Second review|再チェック
reviewHint|需要複查？到「新增教材」第 3 步選「第二遍核對」。|For a second review, open Add materials → Step 3.|再チェックは「教材を追加」の手順 3 から。
mReviewCopy|複製第二遍核對|Copy second review|再チェックをコピー
mReviewHelp|把核對提示詞、去識別的原文、原圖和一批教材一起交給 AI。|Give your AI this prompt, the source without personal details, images and one batch.|この指示文と個人情報を除いた原文、画像、教材 1 回分を AI に渡します。
mResume|對話中斷時|If the chat stops|会話が途切れたら
mCheck|建議核對|Check these details|要確認
badFacts|請在有批號的教材用 facts 列出名稱和文字值，每批最多 64 項。|Use up to 64 named text values in facts with a numbered batch.|番号付きの回で facts に名前と文字列を64件以内で指定してください。
factConflict|不同批次的同名資料有差異，請對照原文。|Values or definitions differ across batches. Check the source.|同じ項目の値や定義が回によって異なります。原文を確認してください。
priceConflict|這個折後金額可能算不出來，請從數量、單價和折扣重算。|This discounted price may be impossible. Recheck quantity, price and discount.|割引後の金額に疑問があります。数量・単価・割引から再計算してください。
answerOverlap|題幹、例題或同圖題可能透露答案，請核對批號與題號。|A stem, example or same-image question may reveal the answer. Check the batch and question.|設問・例題・同じ図の問題が答えを示している可能性があります。回と問題を確認してください。
pad|計算紙|Scratchpad|計算用紙
pen|筆|Pen|ペン
erase|橡皮擦|Eraser|消しゴム
undo|復原|Undo|元に戻す
clear|清空|Clear|消去
stroke|筆|strokes|画
counter|再幾筆反擊|Until counter|反撃まで
refund|答對可回復|Restorable HP|正解で回復
padHelp|每筆攻擊 2%，每 50 筆反擊一次。答對攻擊 100% 並補回本題筆傷。|2% ATK per stroke. Every 50 strokes trigger a counter. Correct answers deal 100% ATK and restore stroke damage.|1画で攻撃力の2%。50画で反撃。正解で100%攻撃し、筆記によるダメージを回復。
healed|回復|Restored|回復
hurt|受傷|HP lost|被害
memory|暫時無法存檔，關閉前請下載備份。|Temporary session. Back up before closing.|一時保存中です。閉じる前にバックアップしてください。
stale|另一分頁已存檔。請備份目前變更再重開。|Another tab saved changes. Back up and reload.|別タブで保存済みです。バックアップ後に再読込してください。
backupErr|備份不相容或已損壞。|Invalid or incompatible backup.|バックアップが無効です。
large|檔案太大。單元上限 1 MiB，教材合計 16 MiB，含進度 24 MiB。|File too large. Unit limit 1 MiB, units total 16 MiB, backup 24 MiB.|容量超過。教材 1 MiB、教材合計 16 MiB、保存 24 MiB まで。
depth|資料層數過多。|Too deeply nested.|階層が深すぎます。
emptyImport|請先貼上 AI 回覆或選檔。|Paste a reply or choose a file.|回答を貼るかファイルを選択してください。
promptImport|這是提示詞本身，請貼上 AI 產生的教材。|This is the prompt. Paste the generated material.|指示文です。生成した教材を貼ってください。
noUnit|沒看到教材內容，請 AI 只回完整 JSON。|No material found. Ask for the complete JSON only.|教材がありません。完全な JSON のみを依頼してください。
cutImport|回覆好像沒貼完整，請補齊結尾或重做這一批。|Incomplete reply. Paste the rest or regenerate this batch.|回答が途中です。続きを貼るか、この回を作り直してください。
fixProse|已略過前後說明文字|Skipped surrounding text|前後の説明文を除外
batchAt|第 % 批|Batch %|第 % 回
questionAt|第 % 題|Question %|第 % 問
lessonAt|第 % 課|Lesson %|第 % 課
answerAt|答案為 %a，共 %n 個選項，請核對題型和答案代號。|Answer %a with %n choices. Check the type and letters.|解答は %a、選択肢は %n 個です。形式と記号を確認してください。
fixFence|已移除程式碼框|Removed code fence|コード枠を削除
fixComma|已移除尾逗號|Removed trailing comma|末尾カンマを削除
shortTitle|標題超過 40 字，請縮短後重新預覽。原字數|Shorten the title to 40 characters and preview again. Current length|題名を40字以内に短縮し再確認してください。現在の文字数
useTitle|套用標題並預覽|Apply title and preview|題名を適用して確認
trimTitle|已移除標題首尾空白|Trimmed title whitespace|題名の前後の空白を削除
fixQuote|已修正引號|Normalized quotes|引用符を修正
fixPunctuation|已修正全形標點|Normalized full-width punctuation|全角の区切り記号を修正
batchNumber|各批都要有相同的總批數，批號從 1 到總批數。|Use the same total in all batches and number them from 1 to that total.|全ての回で総数を統一し、1 から総数までの番号を付けてください。
batchConflict|同批號內容不一致，請只保留正確的一份。|Different contents for the same batch. Keep only the correct copy.|同じ番号の内容が異なります。正しい方だけ残してください。
batchDuplicate|已略過完全重複的批次數|Identical batches skipped|重複を除いた件数
batchMissing|缺少第 % 批，請補齊或確認只匯入部分。|Missing batches (%). Add them or confirm a partial import.|第 % 回がありません。不足分を追加するか、一部のみの読み込みを確認してください。
batchPartial|只預覽現有部分（存入後無法追加）|Preview available parts only (cannot append after saving)|手元の分だけ確認（保存後の追加入力不可）
merged|已合併並重編題號，批數|Merged and renumbered batches|統合・再採番した件数
batchMismatch|請統一各批版本、id、標題和科目。|Match version, id, title and subject across batches.|各回の版・id・題名・科目を統一。
batchMedia|分批只留標準欄位，媒體請最後一起選。|Use standard fields only. Attach media after pasting all batches.|分割時は標準項目のみ。添付は最後にまとめて選択。
json|檢查行列、引號、逗號及結尾是否完整。|Check line and column, quotes, commas and closing brackets.|行・列、引用符、カンマ、末尾の括弧を確認。
invalid|格式不符，請比對範本。|Check the template and field types.|形式と項目を確認してください。
duplicate|欄位、代碼或題幹重複。|Duplicate key, ID or question.|キー、ID、設問が重複しています。
extra|請移除範本外的欄位。|Remove unknown fields.|不要な項目を削除してください。
missing|缺少必要欄位。|Missing field.|必須項目がありません。
count|請檢查項目數量。|Check item count.|項目数を確認してください。
text|文字不可空白、含標籤或網址。單元標題限 40 字，其餘限 360 字。|Plain nonblank text only, no links. Unit title ≤40, other text ≤360.|空白・タグ・URL 不可。単元名40字、他360字以内。
ver|請使用版本 2 或 3。|Use version 2 or 3.|バージョン 2 または 3 に対応。
id|代碼限小寫英數與減號，英字開頭，最多 48 字。|ID must start with a lowercase letter. Use a-z, 0-9 and hyphens, up to 48 characters.|ID は英小文字始まりの英小文字・数字・ハイフン、48 字以内。
answer|請核對答案與題型，多選請依序填代號。|Check the answer and type. Sort multiple letters.|正解と形式を確認してください。複数回答は記号順です。
same|選項重複，請檢查大小寫與空白。|Duplicate options. Check case and spaces.|選択肢が重複しています。
link|找不到對應的題號或媒體，請核對代碼和格式。|Check question ID not found.|確認問題の ID が見つかりません。
doubt|AI 指出素材有疑點，請先補充資料。|Your AI needs more information.|資料が不足しています。
endpoint|代理完整網址|Proxy endpoint|プロキシ URL
model|模型名稱|Model|モデル
key|個人金鑰，僅本次開啟保留|Personal key · memory only|個人キー・今回のみ
ask|你的提問|Your question|質問
attach|附上目前的題目與選項|Include current question and options|現在の問題と選択肢を添付
approve|確認傳送|Confirm send|送信を確認
off|清除金鑰與對話|Forget key and chat|キーと会話を消去
localAsk|本機提問|Ask on device|端末で質問
localHelp|免帳號與金鑰，初次提問會從 Hugging Face 下載約 429 MB，問題留在瀏覽器。|No login or key. First use downloads 429 MB from Hugging Face. Questions stay on your device.|初回は Hugging Face から約429 MBをダウンロード。アカウントやキーは不要で、質問は端末内で処理します。
localError|未完成。請檢查連線及裝置空間，或縮短問題再試。|Check network, storage and memory, or shorten your question.|通信・空き容量を確認するか、質問を短くしてください。
proxySettings|自備代理與 API（選用）|Personal API proxy (optional)|個人 API プロキシ（任意）
aiHelp|預設關閉。只在確認後將預覽內容與個人金鑰傳給你指定的 HTTPS 代理，第三方可能留存或收費。請用限額代理金鑰。|Off by default. Confirmation sends the preview and your key to your HTTPS proxy. It may log or charge. Use a restricted token.|初期状態は無効。確認後、表示した内容とキーを指定の HTTPS プロキシに送信します。保存や課金の可能性があります。
badAI|請填入可信任的 HTTPS 完整網址、模型、金鑰與問題。|Enter a trusted HTTPS URL, model, key and question.|信頼できる HTTPS URL、モデル、キー、質問を入力してください。
aiFail|無法取得回應，請檢查金鑰、額度、網路及代理 CORS。未自動重送。|Check key, quota, network and proxy CORS. No automatic retry.|キー、上限、通信、CORS を確認してください。自動再送はしません。
sound|戰鬥音效|Battle sounds|戦闘効果音
bgm|音樂音量|Music volume|音楽音量
synth|8-bit 合成|8-bit synth|8ビット音源
play|播放|Play|再生
pause|暫停|Pause|一時停止
skip|跳過|Skip|次へ
loop|循環|Loop|ループ
shuffle|隨機|Shuffle|シャッフル
ytHelp|貼上影片或播放清單。按播放後使用 YouTube 官方嵌入播放器，第三方可取得連線資料。離開分頁會暫停。|Paste a video or playlist. Play loads the official YouTube player and shares connection data with YouTube. Leaving the tab pauses video.|動画かリストを貼り付けます。再生時は公式プレーヤーが通信情報を YouTube に送ります。別タブでは一時停止します。
ytURL|YouTube 影片或播放清單網址|YouTube video or playlist link|YouTube 動画・再生リストの URL
badURL|請貼上完整的 YouTube 影片或播放清單網址。|Paste a valid YouTube video or playlist link.|有効な YouTube リンクを入力してください。
offline|無法連線，已改用內建音樂。|Offline. Switched to built-in music.|オフラインのため内蔵音楽に変更しました。
blocked|影片不可嵌入或播放失敗，已切回內建音樂。|Embedding or playback failed. Using built-in music.|埋め込み再生できないため内蔵音楽に変更しました。
origin|目前網址沒有可用的獨立 YouTube 播放來源，已改用內建音樂。請從網站或本機伺服器播放。|YouTube requires a web origin. Using built-in music. Open via a local server or website.|YouTube には Web サイトからのアクセスが必要です。内蔵音楽に変更しました。
gesture|請按播放器的播放鍵。|Press play in the player.|プレーヤーの再生を押してください。
forget|清除連結|Forget link|リンクを消去
terms|使用播放器即同意 YouTube 服務條款|Using the player means accepting YouTube’s terms|利用時は YouTube の規約に同意してください
privacy|Google 隱私權政策|Google privacy policy|Google プライバシー
wait|處理中…|Working…|処理中…`.split('\n')){const [key,...values]=row.split('|');Lang[key]=values}

for(const row of `books|教材|Materials|教材
newBook|新增教材|Add materials|教材を追加
pickTask|選要做什麼|Choose a task|やることを選ぶ
giveAI|交給 AI|Ask AI|AI に渡す
bringBack|貼回結果|Paste reply|回答を貼る
shortPick|選|Choose|選ぶ
shortPaste|貼回|Paste|貼る
mLesson|學一個觀念|Learn a concept|概念を学ぶ
mSource|用筆記出題|Quiz from notes|ノートから出題
mBank|出類似題|Make similar questions|類題を作る
mExplain|幫題目寫詳解|Explain answers|解説を作る
dLesson|筆記 → 講解＋兩題練習|A lesson and two questions|解説と練習問題２問
dSource|只出題，附詳解|Questions with explanations|問題と解説のみ
dBank|給一題，變出新題|Start from one example|例題から新しい問題へ
dExplain|貼題目和答案|Paste questions and answers|問題と答えを貼る
mNotes|把課本段落、筆記或題目貼在這裡（可留空，之後直接貼給 AI）|Paste a passage, notes or questions here, or send them to the AI later.|本文・ノート・問題を貼る（後で AI に渡しても可）
mMore|更多設定|More options|詳細設定
mLevel|程度|Level|レベル
mLang|解說語言|Language|解説の言語
mType|題型|Question type|出題形式
mTitle|標題|Title|題名
mCode|教材代碼|Material code|教材コード
mRich|加圖解與互動|Add interactive diagrams|図解と操作を追加
mDirect|已經有 AI 回覆？直接貼上 →|Have a reply? Paste it →|回答がある？貼り付ける →
mNext|下一步|Next|次へ
mPrev|上一步|Back|前へ
mReady|我拿到回覆了 →|I have the reply →|回答を貼る →
mCopied|已複製，筆記已一起放進去了|Copied with your notes|ノートも含めてコピーしました
mEmpty|已複製，記得把筆記一起貼給 AI|Copied. Send your notes too.|コピーしました。ノートも一緒に渡してください
mWait|直接貼給 AI。若收到舊版大綱才回「下一批」。|Send it directly. Reply “Next batch” only to an older outline.|そのまま送信。旧版の目次が届いた場合だけ「次のバッチ」と返信。
mBring|把教材整段複製回來，可以一批一批貼。|Paste each batch here in full.|教材は 1 回分ずつ丸ごと貼れます。
mPlan|收到大綱了|Outline received|目次を受け取りました
mPlanHelp|回 AI「下一批」，再把它給的教材貼回來。|Reply “Next batch” to the AI. Paste the materials here.|AI に「次のバッチ」と返信し、届いた教材を貼ってください。
mProgress|已收到第 {0} 批，共 {1} 批|Received batch {0} of {1}|全 {1} 回のうち第 {0} 回まで受け取りました
mProgressHelp|回 AI「下一批」，接著貼在最後。|Reply “Next batch” and paste the reply after the last one.|AI に「次のバッチ」と返信し、回答を末尾に貼り足してください。
mNextBatch|下一批|Next batch|次のバッチ
mCopyNext|複製「下一批」|Copy “Next batch”|「次のバッチ」をコピー
mSavePart|先存現有部分|Keep only these batches|今ある分だけ保存
mPartNote|存好後不能再補後面的批。|You can’t add more batches after saving.|保存後は続きを追加できません。
mChangeSubject|改科目|Change subject|科目を変更
mLimits|免費版可能要登入，有次數或讀圖限制。|Free access may require sign-in and limit requests or image reading.|無料版ではログインが必要な場合や、回数・画像の読み取りに制限がある場合があります。
mSafe|別貼姓名、學號等個資。|Leave out names, student numbers and other personal details.|氏名や学籍番号などの個人情報は除いてください。
mFull|看完整提示詞|View full prompt|指示文を表示
mBatch|原文第 {0}／{1} 段|Source {0} of {1}|原文 {0}／{1}
mSourcePart|本批獨立完成，照抄頂層欄位 {0}。範圍 {1}|Finish this batch now. Copy top-level fields exactly {0}. Scope {1}|今回だけを完成。最上位の値を厳守 {0}。範囲 {1}
mParts|一次複製一批，換對話也可以。依序貼回，收齊這一冊再儲存。|Copy one batch per chat. Paste replies in order and save each complete volume.|1回ずつ別の会話でも使えます。順に貼り、この巻がそろったら保存。
mCombined|已合併 {0} 批|Combined {0} batches|{0} 回分を統合しました
mFillGap|請 AI 補回這一批。|Ask for the missing batches.|抜けている回を AI に依頼してください。
mPaste|貼上 AI 的整段回覆|Paste the entire AI reply|AI の回答を丸ごと貼る
mFile|或選擇檔案|Or choose files|ファイルを選ぶ
mNeed|需要 {0} 個檔案|Files needed ({0})|必要なファイル（{0} 件）
mRead|讀到了|Ready|読み取り完了
mStats|{0} 課・{1} 題|{0} lessons · {1} questions|{0} 課・{1} 問
mPeek|看內容|Preview|内容を見る
mSkipped|已自動略過前後說明文字。|Skipped surrounding text. |前後の説明を省きました。
mReview|AI 可能教錯，重要內容請對照課本，也可用「第二遍核對」。|AI can err, so check key points against your textbook and try Second review.|AI も間違えるので、大切な点は教科書と照らし合わせ、「再チェック」も活用してください。
mGo|開始學習 ▶|Start lesson ▶|学習開始 ▶
mFight|直接刷題|Start quiz|すぐに解く
mAppend|再貼一批到同一單元|Paste another batch|続きを貼る
mPrompt|這是提示詞本身|You pasted the prompt|指示文が貼られています
mReply|請貼上 AI 的回覆。|Paste the AI reply instead.|AI の回答を貼ってください。
mNo|沒看到教材內容|No materials found|教材が見つかりません
mOnly|請 AI 只回教材，別加說明。|Ask for the materials alone.|教材だけを返すよう依頼してください。
mAskOnly|請只回完整教材 JSON，不要加說明。|Return only the complete material JSON.|教材の JSON だけを返してください。
mCut|回覆好像沒貼完整|The reply looks incomplete|回答が途中で切れています
mContinue|請 AI 繼續，再把後半段接著貼過來。|Ask the AI to continue and append the rest.|AI に続きを頼み、残りを貼り足してください。
mAskContinue|請從斷掉的地方繼續，不要重複前文。|Continue where you stopped, without repeating text.|重複せずに続きを出力してください。
mDoubt|AI 說資料不夠|The AI needs more information|AI が追加情報を求めています
mBack1|回第 1 步|Back to step 1|手順 1 に戻る
mBack2|回第 2 步|Back to step 2|手順 2 に戻る
mCopyOnly|複製「只回教材」|Copy request|依頼をコピー
mCopyMore|複製「請繼續」|Copy “Continue”|「続けて」をコピー
mBad|有 {0} 處需要修正|Issues to fix ({0})|修正が必要です（{0} 件）
mFix|複製「請修正這些問題」|Copy repair request|修正依頼をコピー
mAskFix|請修正以下問題，重回整份教材 JSON。|Fix these issues and return the full JSON.|以下を直し、教材全体の JSON を返してください。
mBig|這份太大了|Too much at once|教材が大きすぎます
mLimit|一次最多 20 課、100 題。請 AI 分批產生。|Split into batches of up to 20 lessons and 100 questions.|20 課・100 問以内に分けてください。
mTech|給工程師看|Technical details|技術情報
mAt|第 {0} 行第 {1} 字|Line {0}, character {1}|{0} 行目の {1} 文字目
mSyntax|有符號放錯位置，請 AI 重新檢查。|Ask the AI to check the punctuation.|AI に記号の確認を頼んでください。
mConflict|已經有同名教材。要更新它，還是另存一份？|Already in your library. Update or save a copy?|同じ教材があります。更新しますか？別に保存しますか？
mUpdate|更新|Update|更新
mSaveAs|另存|Save a copy|別に保存
mDone|學過 {0} 課|{0} completed|{0} 課完了
mQuiz|刷題|Quiz|演習
mExport|匯出這份|Export|書き出す
mDelete|刪除|Delete|削除
mRemove|確定刪除這份教材與作答紀錄？|Delete these materials and their answers?|教材と解答履歴を削除しますか？
mBusy|請先結束這份教材的遠征或練習。|Finish the current run or practice first.|先に遠征や練習を終えてください。
mFolder|連結電腦裡的教材資料夾|Link a local folder|教材フォルダーを連携
mNone|還沒有教材。|No materials yet.|教材はまだありません。
mShowcase|看功能示範|Feature tour|機能を試す
fullCredit|一律給分|everyone gets credit|全員正解
acceptedKeys|均給分|each earns credit|いずれも正解
mTry|試玩範例|Try a sample|お試し
mSkip|略過|Skip|スキップ
mFirst|先做第一份教材|Make your first lesson|最初の教材を作ろう
mOne|做教材|Create|作る
mTwo|學一課|Study|学ぶ
mThree|去地牢刷題|Battle|挑戦
mConnect|教材資料夾需要重新連結|Reconnect your materials folder|教材フォルダーの再連携が必要です
mLater|先不用|Later|後で
mRestore|還原備份|Restore backup|バックアップを復元
mLocal|無法保留草稿，請先複製內容。|Draft could not be saved. Copy your text.|下書きを保存できません。内容をコピーしてください。
mAdvanced|進階|Advanced|詳細
mPractice|舊版快速練習|Classic practice|旧クイック練習`.split('\n')){const [key,...values]=row.split('|');Lang[key]=values}
for(const row of `mFill|答案「%」不在可接受的填答內。|“%” is missing from the accepted answers.|「%」が正解の候補にありません。
mMismatch|各批的教材代碼、標題、科目和版本要一致。|Use the same code, title, subject and version throughout.|各回の教材コード、題名、科目、版をそろえてください。
mDup|有重複的題目或欄位。|A question or field is repeated.|問題や項目が重複しています。
mCodeErr|教材或題目代碼格式有誤。|Check the material or question code.|教材や問題のコードを確認してください。
mLinkErr|請核對題號與附檔名稱。|Check question numbers and file names.|問題番号とファイル名を確認してください。
mMissing|缺少批次|Missing batches|不足している回
mRelink|重新連結|Reconnect|再連携`.split('\n')){const [key,...values]=row.split('|');Lang[key]=values}
