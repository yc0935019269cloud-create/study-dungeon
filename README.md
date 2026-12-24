# 刷框架 · Study Dungeon · 学習ダンジョン

[3.8.0 發布頁 · Release · リリース](https://github.com/Subaiyaya/study-dungeon/releases/tag/v3.8.0) · [3.8.0 更新說明 · Release notes · 更新情報](CHANGELOG.md)

## 作者與原創

**蘇白**於 2026-09-27 首次提交自行構想、設計與開發的[刷題地牢（Study Dungeon）](https://github.com/Subaiyaya/xuece-quiz-framework-test-1)。[刷框架](https://github.com/Subaiyaya/study-dungeon)是其開源空白框架版本，於 2026-12-18 首次提交。

自 2026-12-19 本次變更起，原創程式採 [Apache-2.0](LICENSE)。先前以 MIT 發布的版本仍適用 MIT。素材與第三方授權見 [NOTICE](NOTICE)。引用資訊見 [CITATION.cff](CITATION.cff)。

**Author and origin** · 蘇白 conceived, designed and developed Study Dungeon (first commit on 2026-09-27). This open-source starter framework followed on 2026-12-18. The original code is licensed under Apache-2.0 from this change onward. Earlier MIT releases remain under MIT. See [NOTICE](NOTICE) for assets and third-party terms.

**作者と来歴** · 蘇白が「学習ダンジョン」を発案・設計・開発し、2026-09-27 に初めてコミットしました。本リポジトリはその教材を含まないオープンソース版です（初回コミットは 2026-12-18）。今回の変更以降、独自のコードには Apache-2.0 が適用されます。以前の MIT 版には引き続き MIT が適用されます。素材や第三者の著作物については [NOTICE](NOTICE) をご覧ください。

---

**把自己的練習題帶進地牢。選職業、養夥伴，用答題和技能挑戰三章深淵。**

![新玩家營地，並列「先玩三題」與「用自己的題」](docs/camp.png)

**3.8.0 · 會動的助教圖**

問 AI 助教「給我互動圖 薄透鏡 5D 物體在前面 35 公分」，馬上得到能拉動數值的圖。另有眼鏡換隱形眼鏡、光線折射與步驟卡。數字由網頁計算，不用下載 AI 模型。用法見[助教互動卡](docs/互動卡.md)。

**3.7.0 · 五種讀書工具**

- **配對卡**　把容易搞混的東西左右對照，再補口訣和「別搞混」。
- **收合說明**　配對卡先只看重點，完整原因收在「為什麼／完整說明」裡，想看再點開。
- **遮答速記**　每頁最多六組，先在心裡說出答案，再逐格翻開，也能全部顯示或全部遮住。
- **虛擬題本**　跨單元挑題編成一本。你的收藏資料夾也會自動變成題本。同一題只出一次，作答紀錄仍算在原題。
- **可複選給分**　多選題可列出多組都給分的答案，題目有瑕疵時可設定一律給分。

想先看效果，開啟 ☰ → 教材 → **看功能示範**，用原創的三角比與斜面題走一遍。示範在暫存試玩中進行，不會動到你的進度。同一份內容也能當範本，見 [examples/study-tools.json](examples/study-tools.json)，欄位說明見[多媒體單元](docs/多媒體單元.md)。

**3.6.1 · 手機作答與操作改善**

計算紙開著也能選答案。作答後會自動顯示判定和「繼續」，載入時間較長時可以重新載入。

**3.6.0 · 互動教材**

- **名詞小視窗**　點課文裡有虛線的詞，查看拆字、意思及相關構造。有對應圖解時還能直接看圖。
- **3D 互動**　教材可使用隨附的 Three.js r159，旋轉模型、換個角度觀察。需要支援 WebGL 的裝置。
- **由你決定何時執行**　匯入的互動網頁先顯示預覽，按「執行」才載入沙盒。可勾選讓這頁下次自動執行。在「設定與存檔」關閉自動執行，就會清除這台裝置記住的頁面。

互動網頁在沙盒中執行。惡意冒充指令與失控頁面兩項未做專門測試。請使用可信的教材，升級前先下載進度備份。

[名詞表與互動頁格式](docs/互動與名詞交付.md)

**用整份講義分課學習**

1. 到 ☰ → 教材 → 新增教材，選取 PDF 或貼上文字。網站在瀏覽器本機抽字、依章節切段並保留草稿。請核對頁碼與公式，可在新行加「## 標題」分課。沒有自動辨識掃描或手寫內容，能附圖就附，也可先學可讀的文字。
2. 選「完整學習」看原理、比較、例題與練習，或選「重點速讀」。每批提示詞都含該段原文，移除個資後再自行貼到 AI。中斷時重新複製所需批次，換對話也能繼續。
3. 依序貼回回覆，核對推定條件與略過頁面。網站會檢查篇幅與練習結構。偏短時按「補強這一課」，把新版貼在末尾，同批號可更新並復原。

[分批與媒體說明](docs/多媒體單元.md)

免費版可能要求登入，並限制使用次數或讀圖能力。

**AI 可能教錯**，重要內容請對照課本，也可以在第 3 步用「第二遍核對」複查。匯入器驗證格式並提示部分矛盾與洩題線索，仍可能漏判。

### 開始使用

1. 直接開啟網站或解壓後雙擊 **index.html**。首次選好夥伴，點「先玩三題」挑戰三道高中物理，或點「用自己的題」新增教材。試玩可立即重試，不寫入個人進度。
2. 材料備妥後，依上方步驟分課、預覽，選「開始學習」或「直接刷題」。每冊存好後可重新開啟精靈接續。
3. 從 ☰ 開啟「教材」。題量大時選 **連結電腦裡的教材資料夾**。選資料夾或檔案、核對清單，再按「開啟並記住來源」。下次按「重新讀取」，必要時重新授權。這個模式只讀，保留來源權限、內容識別碼與進度，題文只在當次記憶體。建議 Chrome／Edge，無法保存權限時可重選資料夾。原檔改名或搬移後選回相同內容即可，修改內容會視為新版本。請另行保留原檔。
4. 匯入後按 ⌂ 回營地。營地選自由遠征、冒險地圖或深淵遠征。職業技能從 2 級起每兩級開一招。右上角 ☰ 可切換繁中、英文、日文，地牢內同步切換，題幹、選項和詳解保留原文。部分英日文字為機器翻譯初稿，尚待逐句校對。「設定與存檔 → 進階 → 舊版快速練習」保留獨立的角色與魂晶。
5. **計算紙**　一般數學、物理戰鬥會自動開紙，也能從 ☰ 手動開啟。拖曳標題列移動，拖曳邊緣或角落縮放，按「停靠」恢復位置和大小。每一筆都會重啟職業攻擊姿勢與武器效果，快速連寫時合併長特效與聲音。筆擊模式下每筆造成攻擊力 2% 傷害，50 筆反擊一次。本題有筆擊時正解主擊為 100% 並補回本題筆傷，其他技能和夥伴效果另計。回營地可續打。
6. **備份與還原**　換瀏覽器、網站或清除資料前，到 ☰ → 設定與存檔 → 下載備份。在新裝置選「還原備份」，選取備份檔，核對後再確認。還原前會驗證進度，並自動留存上一次還原前的資料，可按「下載還原前備份」。遠征數值缺損時會拒絕還原，原進度保留。若遊戲暫停存檔，可從上方警示直接下載還原前備份。連結式教材仍須重選原檔。教材改版時可重新連結原版，或只放棄該趟，保留養成和答題紀錄。
7. 支援 v2 純文字四選一及 [v3 多題型、互動教材與媒體](docs/多媒體單元.md)，每包最多 20 課、100 題與 1 MiB。公式可用美元符號包住 LaTeX，JSON 內反斜線需跳脫。單題 subject 優先於單元，可用 math、physics、other 或 auto。自動猜測可能誤判。連結來源限最近一個，最多 2,000 個 JSON、128 MiB、50,000 題。副本模式教材總計 16 MiB，包含遊戲進度的整份備份上限 24 MiB。

### English

**3.8.0 · Interactive tutor diagrams**

Ask the AI Tutor for an “interactive diagram: thin lens 5D, object 35 cm in front of it” and adjust the values yourself. Glasses-to-contacts conversion, refraction and step cards are included. The page does the math, so diagrams need no AI model download.

**3.7.0 · Five study tools**

- **Matching cards**　Compare easily confused pairs side by side, with a memory hint and a common mistake.
- **Collapsible explanations**　Matching cards show the key points first. Open **Why / full explanation** for the reasoning.
- **Reveal and mask**　Recall up to six pairs per page, then reveal them one at a time or all at once.
- **Virtual question books**　Combine questions from different units. Your favorite folders also become books. Each question appears once, and results stay with the original question.
- **Flexible scoring**　Accept several answer sets for a multi-select question, or give full credit when a question is flawed.

To try them, open ☰ → **Materials** → **Feature tour**. The original trigonometry and inclined-plane lesson runs as a temporary trial and leaves your progress unchanged. You can also import or adapt [the sample file](examples/study-tools.json).

**3.6.1**

Choose an answer with the scratchpad open on your phone. The verdict and Continue button come into view after you answer. Slow loads now offer a retry.

**3.6.0**

- **Glossary pop-ups**　Select an underlined term for word parts, meaning and related structures. Open a matching diagram when one is available.
- **3D activities**　Lessons can use the included Three.js r159 to rotate models on a device with WebGL.
- **Run on request**　Imported web activities start with a preview. Select **Run** to load the sandbox. You can remember this page on this device. Turn off **Auto-run remembered pages** in settings to clear those choices.

Interactive pages run in a sandbox. We did not specifically test malicious command impersonation or runaway pages. Use trusted materials and back up your progress before upgrading.

Unzip and open **index.html**. Choose EN and a companion. On your first visit, select **Try 3 questions** for a physics trial or **Use my questions** to add materials. You can retry immediately. Trial answers are not saved.

Open ☰ → **Materials** → **Add materials**.

1. Select PDFs or paste notes. Your browser extracts text, splits chapters and saves a local draft. Check page breaks and formulas. Start a line with **## Title** to mark a lesson. Attach images for scans if available. There is no automatic OCR.
2. Choose **Quick read** or **Full lesson**. Every prompt includes its source excerpt. Remove personal details before sharing anything with an AI. To resume in a new chat, copy the batch you need.
3. Paste replies in order. Check assumptions and skipped pages. The wizard checks lesson length and practice structure. For a short lesson, choose **Expand this lesson**. Paste the new reply at the end to replace the matching batch. You can undo the change.

For larger collections choose **Link a local folder**. Keep linked files separately. Chrome or Edge is recommended.

Free access may require sign-in and limit requests or image reading. AI can make mistakes, so check key points against your textbook and try **Second review** in step 3.

Use **Free expedition** for a short run or **Abyss expedition** for three chapters. Switch languages in ☰. Questions stay in their original language. Some translations are drafts.

**Scratchpad** opens from ☰. Drag its title bar to move it, drag an edge or corner to resize it, and select Dock to reset.

**Backups** stay on your device. Before switching devices, choose ☰ → Settings & saves → Download backup. Select Restore backup, pick the file, review and confirm. Download pre-restore save lets you recover the previous state.

The local tutor downloads a 429 MB model on first use. Personal API proxies and YouTube are optional.

### 日本語

**3.8.0 · 動かせるチューター図**

AI チューターに「インタラクティブ図 薄レンズ 5D 物体は前方35cm」と入力すると、数値を動かせる図が表示されます。眼鏡からコンタクトへの換算、光の屈折、手順カードにも対応。計算はページ側で行うので、図だけなら AI モデルのダウンロードは不要です。

**3.7.0 · 5つの学習ツール**

- **対応カード**　混同しやすい組を左右に並べ、覚え方と間違えやすい点を添えます。
- **折りたたみ解説**　対応カードは要点だけを先に表示し、詳しい理由は必要なときに開けます。
- **答え隠し**　1ページ最大6組。先に思い出してから、1つずつ、またはまとめて答えを表示します。
- **仮想問題集**　単元をまたいで問題を集められます。お気に入りフォルダーも問題集になります。同じ問題は1回だけ出題され、解答記録は元の問題に残ります。
- **柔軟な採点**　複数選択では複数の正解の組み合わせを認められます。問題に不備があるときは全員正解にもできます。

☰ →「教材」→「機能を試す」で、オリジナルの三角比と斜面の教材を試せます。体験は一時的なもので、進捗は変わりません。[サンプルファイル](examples/study-tools.json)は取り込んだり、ひな型として使ったりできます。

**3.6.1**

スマートフォンで計算用紙を開いたまま解答できます。解答後は判定と「続ける」が表示され、読み込みが遅いときは再読み込みできます。

**3.6.0**

- **用語の小窓**　点線のある用語を選ぶと、語の成り立ち、意味、関連する構造を確認できます。対応する図も開けます。
- **3D 体験**　付属の Three.js r159 を使った教材で、模型を回転できます。WebGL 対応端末が必要です。
- **実行するタイミングを選択**　取り込んだ操作ページは最初にプレビューを表示します。「実行」を押すとサンドボックスが開きます。この端末で次回から自動実行することもできます。設定で「記憶したページを自動実行」をオフにすると、記憶したページが消去されます。

操作ページはサンドボックス内で実行されます。悪意のある命令のなりすましと、ページが暴走した場合の専用テストは行っていません。信頼できる教材を使い、更新前に進捗をバックアップしてください。

解凍後に **index.html** を開き、JA と仲間を選びます。初回は「まずは3問」で高校物理を体験するか、「自分の問題で」で教材を追加できます。体験中はすぐに解き直せます。解答は保存されません。

☰ →「教材」→「教材を追加」を開きます。

1. PDF を選ぶかノートを貼ります。ブラウザー内で本文を抽出し、章ごとに分け、下書きを端末に保存します。ページと数式を確認し、必要なら行頭の「## 見出し」で区切ります。自動 OCR はありません。スキャン画像の添付は任意です。
2. 「要点のみ」か「しっかり学習」を選びます。毎回の指示文には該当箇所の原文が入ります。個人情報を除いてから AI に貼ってください。必要な回をコピーし直せば新しい会話でも再開できます。
3. 回答を順に貼り、前提や省略ページを確認します。本文の長さと練習の構成をチェックし、短い課には「この課を補強」を使えます。新しい回答を末尾に貼ると同じ回が更新され、元に戻すこともできます。

大きな教材は「教材」からフォルダーを連携してください。原本は別に保管してください。

無料版ではログインが必要な場合や、回数・画像の読み取りに制限がある場合があります。AI も間違えるので、大切な点は教科書と照らし合わせ、手順 3 の「再チェック」も活用してください。

自由遠征で短い冒険、深淵遠征で全3章を楽しめます。☰ から言語を変更できます。問題と解説は原文のままです。一部の翻訳は校正中です。

**計算用紙** は ☰ から開けます。タイトルバーをドラッグして移動し、辺や角でサイズを調整します。「固定」で元に戻せます。

**バックアップと復元**　端末変更前に ☰ →「設定とセーブ」→「バックアップを保存」を選択。「バックアップを復元」でファイルを選び、内容を確認して復元します。「復元前のデータを保存」で直前の状態も取り出せます。連携した元ファイルは別に保管してください。

端末内 AI は初回のみ約429 MBをダウンロードします。

### 隱私與音訊

- ☰ 可開啟 AI 助教、教材、計算機、計算紙、音樂、設定及語言。預設助教免登入與金鑰，首次送出需連線下載約 429 MB。模型在本機運算，輸出請核對。另可在設定改用自己的 HTTPS 代理，送出前確認內容與費用。詳見 [助教選擇、授權及隱私](docs/AI.md)。
- 內建 8-bit 音效、四種實錄環境聲、14 首 CC0 配樂。若需 YouTube 官方嵌入，使用 Python 3.10+ 執行 `python tools/site.py`，開啟 http://127.0.0.1:8765/ 。不要直接架設整個工作目錄。雙擊檔案、未設定隔離播放器的網站、離線或嵌入失敗時改用內建音樂。請見 [播放條款與來源](docs/MUSIC.md)。
- 公開網站見儲存庫的 About 連結，離線版見 Releases。從原始碼執行 `python tools/site.py --zip` 可產生 dist/study-dungeon.zip。參與開發請先看 [同步](docs/ENGINE.md) 與 [測試](docs/TESTING.md)。架站另見 [Pages 雙站設定](docs/PAGES.md)。提交修正須附合成重現資料和測試。安全問題請以私密管道聯絡維護者，不公開私人資料。
- [玩法與 40 技能](docs/玩法對照表.md) · [格式](docs/unit.schema.json) · [授權](LICENSE) · [聲明](NOTICE) · [美術](docs/ART_PROVENANCE.md) · [清冊](docs/ASSETS.tsv)
