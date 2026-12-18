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
paste|貼上 JSON。同單元可逐批接著貼，再一起預覽。|Paste successive JSON batches for one unit, then preview together.|同じ単元の JSON を順に貼り、まとめて確認。
preview|驗證並預覽|Check & preview|検証してプレビュー
accept|確認匯入|Import unit|追加する
overwrite|這將取代目前的單元與進度。請先下載備份。|This replaces your library and progress. Back up first.|教材と進捗が置き換わります。先にバックアップしてください。
collision|代碼已存在，匯入時會另存一份。|ID exists. A separate copy will be saved.|同じ ID があるため別名で保存します。
identical|這個單元已經匯入。|Already imported.|追加済みです。
review|只檢查格式。請核對引文、答案、詳解和公式適用範圍。|Format checked. Verify quotes, answers, reasoning and assumptions.|形式のみ確認済み。引用・正答・解説・適用条件を確認してください。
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
promptHelp|填入去識別資料，可指定程度和語言。長文分段送出，沿用同一 id、標題與科目。|Add anonymous material and optional level or language. Keep the same id, title and subject across batches.|個人情報を除き、必要なら難易度と言語を指定。分割時は id・題名・科目を統一。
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
fixFence|已移除程式碼框|Removed code fence|コード枠を削除
fixComma|已移除尾逗號|Removed trailing comma|末尾カンマを削除
shortTitle|標題超過 40 字，請縮短後重新預覽。原字數|Shorten the title to 40 characters and preview again. Current length|題名を40字以内に短縮し再確認してください。現在の文字数
useTitle|套用標題並預覽|Apply title and preview|題名を適用して確認
trimTitle|已移除標題首尾空白|Trimmed title whitespace|題名の前後の空白を削除
fixQuote|已修正引號|Normalized quotes|引用符を修正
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
