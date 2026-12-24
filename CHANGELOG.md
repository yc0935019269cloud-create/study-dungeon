# Study Dungeon 3.8.0 · 刷題地牢 · 学習ダンジョン

[3.8.0 發布頁 · Release · リリース](https://github.com/Subaiyaya/study-dungeon/releases/tag/v3.8.0) · [離線下載 · Offline · オフライン版](https://github.com/Subaiyaya/study-dungeon/releases/download/v3.8.0/study-dungeon.zip)

## 繁體中文

- **互動圖**　問 AI 助教薄透鏡、眼鏡換隱形眼鏡或光線折射，回答裡會直接出現能拉動數值的圖。數字由網頁計算，不用等 AI，也不用先下載模型。
- **步驟卡**　請助教一步一步說明，步驟會逐一展開。
- **答案核對**　AI 的文字和圖算出來的結果不同時，會提示以圖為準。
- 助教新增 👣 步驟卡、🔭 互動圖按鈕。收藏的卡片在筆記裡也能操作，切換語言時保留拉到一半的位置。
- 助教標題與設定頁顯示版本。網站版有新版時會提示更新，進度會保留。
- 回答下方的按鈕改排在文字下面，手機上的回答更寬。英文、日文版的輸入框提示也會跟著翻譯。
- 舊教材與存檔可直接沿用。卡片的用法、公式與限制見[助教互動卡](docs/互動卡.md)。

## English

- **Interactive diagrams**　Ask the AI Tutor about a thin lens, converting glasses to contact lenses, or refraction, and get a diagram you can adjust. The page does the math, so there is no wait for the AI and no model download.
- **Step cards**　Ask for a step-by-step explanation and reveal one step at a time.
- **Answer check**　When the AI's text disagrees with the computed result, a notice tells you to trust the diagram.
- New 👣 Steps and 🔭 Diagram buttons. Saved cards stay interactive in your notes, and switching languages keeps your slider positions.
- The version now appears in the tutor and in Settings. The web version tells you when an update is available. Your progress is kept.
- Buttons now sit below each answer, leaving more room on phones. The question box hint is now translated.
- Existing materials and saves still work. See [Tutor cards](docs/互動卡.md) (in Chinese) for formulas and limits.

## 日本語

- **インタラクティブ図**　薄レンズ、眼鏡からコンタクトへの換算、光の屈折を AI チューターに質問すると、数値を動かせる図が表示されます。計算はページ側で行うため、AI の応答もモデルのダウンロードも待たずに使えます。
- **手順カード**　手順を追った説明を頼むと、1つずつ開いて読めます。
- **答えの照合**　AI の文章が計算結果と異なるときは、図を優先するよう知らせます。
- 👣 手順、🔭 図のボタンを追加しました。お気に入りに入れたカードはノートでも操作でき、言語を切り替えても動かした位置を保ちます。
- チューターと設定画面にバージョンを表示します。Web 版では新しいバージョンを知らせます。進捗は残ります。
- ボタンを回答の下に移し、スマートフォンでも回答を広く表示します。入力欄の案内も翻訳されます。
- 既存の教材とセーブはそのまま使えます。計算式と制限は[チューターカード](docs/互動卡.md)（中国語）をご覧ください。

**蘇白 · Apache-2.0**

---

# Study Dungeon 3.7.0 · 刷題地牢 · 学習ダンジョン

[3.7.0 發布頁 · Release · リリース](https://github.com/Subaiyaya/study-dungeon/releases/tag/v3.7.0) · [離線下載 · Offline · オフライン版](https://github.com/Subaiyaya/study-dungeon/releases/download/v3.7.0/study-dungeon.zip)

## 繁體中文

- **配對卡**　把容易搞混的東西左右對照，再補口訣和「別搞混」。
- **收合說明**　配對卡先只看重點，完整原因收在「為什麼／完整說明」裡，想看再點開。
- **遮答速記**　每頁最多六組，先在心裡說出答案，再逐格翻開，也能全部顯示或全部遮住。
- **虛擬題本**　跨單元挑題編成一本。你的收藏資料夾也會自動變成題本。同一題只出一次，作答紀錄仍算在原題。
- **可複選給分**　多選題可列出多組都給分的答案，題目有瑕疵時可設定一律給分。
- 新增三語原創示範，從「教材 → 看功能示範」開啟，不影響個人進度。範本檔為 examples/study-tools.json。
- 焦點在遮答卡或收合標題時，Enter 與空白鍵只操作該項，不會誤跳下一頁。
- 舊教材與存檔可直接沿用。使用新欄位的教材需要 3.7.0 以上版本才能匯入。

## English

- **Matching cards**　Compare easily confused pairs side by side, with a memory hint and a common mistake.
- **Collapsible explanations**　Matching cards show the key points first. Open **Why / full explanation** for the reasoning.
- **Reveal and mask**　Recall up to six pairs per page, then reveal them one at a time or all at once.
- **Virtual question books**　Combine questions from different units. Your favorite folders also become books. Each question appears once, and results stay with the original question.
- **Flexible scoring**　Accept several answer sets for a multi-select question, or give full credit when a question is flawed.
- Added an original feature tour in three languages. Open Materials → Feature tour. Your progress stays unchanged. The same lesson is available as examples/study-tools.json.
- Enter and Space now act only on the focused card or explanation instead of advancing the page.
- Existing materials and saves still work. Units that use the new fields require 3.7.0 or later.

## 日本語

- **対応カード**　混同しやすい組を左右に並べ、覚え方と間違えやすい点を添えます。
- **折りたたみ解説**　対応カードは要点だけを先に表示し、詳しい理由は必要なときに開けます。
- **答え隠し**　1ページ最大6組。先に思い出してから、1つずつ、またはまとめて答えを表示します。
- **仮想問題集**　単元をまたいで問題を集められます。お気に入りフォルダーも問題集になります。同じ問題は1回だけ出題され、解答記録は元の問題に残ります。
- **柔軟な採点**　複数選択では複数の正解の組み合わせを認められます。問題に不備があるときは全員正解にもできます。
- 3言語のオリジナル教材を追加しました。「教材」→「機能を試す」から開けます。進捗は変わりません。同じ内容を examples/study-tools.json に収録しています。
- 答えのカードや解説の見出しを選択中に Enter やスペースを押しても、次のページへ進まなくなりました。
- 既存の教材とセーブはそのまま使えます。新しい項目を使った教材の取り込みには 3.7.0 以降が必要です。

**蘇白 · Apache-2.0**

---

# Study Dungeon 3.6.1 · 刷題地牢 · 学習ダンジョン

[3.6.1 發布頁 · Release · リリース](https://github.com/Subaiyaya/study-dungeon/releases/tag/v3.6.1) · [離線下載 · Offline · オフライン版](https://github.com/Subaiyaya/study-dungeon/releases/download/v3.6.1/study-dungeon.zip)

## 繁體中文

- 手機計算紙縮小預設高度，保留手動調整。答題後自動顯示判定和「繼續」。
- 啟動時顯示載入狀態，等候 15 秒後可重新載入。載入中開啟教材精靈會保留輸入，不再重複開窗。
- 確認視窗預設選取取消，按 Esc 關閉最上層。改善按鈕對比、鍵盤焦點、手機音量與題本間距。
- 錯題本可清除篩選，已掌握的題目可直接移除。沿用現有進度，升級前建議先下載備份。

## English

- Answer on mobile with the scratchpad open. Results and Continue scroll into view when needed.
- The loading screen offers a retry after 15 seconds. Opening the import wizard during startup preserves your draft without opening a second window.
- Confirmations focus Cancel. Escape closes the top dialog. Improved contrast, keyboard focus, volume controls and label spacing.
- Clear filters or remove mastered questions from the mistake log. Existing progress carries over. Back up your progress before upgrading.

## 日本語

- スマートフォンで計算用紙を開いたまま解答できます。必要に応じて判定と「続ける」が見える位置まで移動します。
- 読み込みが 15 秒を超えると再読み込みできます。起動中に教材を追加しても入力内容が残り、画面が重複しません。
- 確認画面では最初にキャンセルが選択され、Esc で一番手前の画面を閉じられます。文字の見やすさ、キーボード操作、音量調整とラベルの間隔を改善しました。
- 間違えた問題の絞り込みを解除したり、習得済みの問題を削除したりできます。進捗は引き継がれます。更新前にバックアップをおすすめします。

**蘇白 · Apache-2.0**

---

# Study Dungeon 3.6.0 · 刷題地牢 · 学習ダンジョン

[3.6.0 發布頁 · Release · リリース](https://github.com/Subaiyaya/study-dungeon/releases/tag/v3.6.0) · [離線下載 · Offline · オフライン版](https://github.com/Subaiyaya/study-dungeon/releases/download/v3.6.0/study-dungeon.zip)

## 繁體中文

- **名詞小視窗**　點課文裡有虛線的詞，查看拆字、意思及相關構造。有對應圖解時還能直接看圖。
- **3D 互動**　教材可使用隨附的 Three.js r159，旋轉模型、換個角度觀察。需要支援 WebGL 的裝置。
- **由你決定何時執行**　匯入的互動網頁先顯示預覽，按「執行」才載入沙盒。可勾選讓這頁下次自動執行。在「設定與存檔」關閉自動執行，就會清除這台裝置記住的頁面。

互動網頁在沙盒中執行。惡意冒充指令與失控頁面兩項未做專門測試。請使用可信的教材，升級前先下載進度備份。

## English

- **Glossary pop-ups**　Select an underlined term for word parts, meaning and related structures. Open a matching diagram when one is available.
- **3D activities**　Lessons can use the included Three.js r159 to rotate models on a device with WebGL.
- **Run on request**　Imported web activities start with a preview. Select **Run** to load the sandbox. You can remember this page on this device. Turn off **Auto-run remembered pages** in settings to clear those choices.

Interactive pages run in a sandbox. We did not specifically test malicious command impersonation or runaway pages. Use trusted materials and back up your progress before upgrading.

## 日本語

- **用語の小窓**　点線のある用語を選ぶと、語の成り立ち、意味、関連する構造を確認できます。対応する図も開けます。
- **3D 体験**　付属の Three.js r159 を使った教材で、模型を回転できます。WebGL 対応端末が必要です。
- **実行するタイミングを選択**　取り込んだ操作ページは最初にプレビューを表示します。「実行」を押すとサンドボックスが開きます。この端末で次回から自動実行することもできます。設定で「記憶したページを自動実行」をオフにすると、記憶したページが消去されます。

操作ページはサンドボックス内で実行されます。悪意のある命令のなりすましと、ページが暴走した場合の専用テストは行っていません。信頼できる教材を使い、更新前に進捗をバックアップしてください。

**蘇白 · Apache-2.0**

---

# Study Dungeon 3.5.0 · 刷題地牢 · 学習ダンジョン

[3.5.0 發布頁 · Release · リリース](https://github.com/Subaiyaya/study-dungeon/releases/tag/v3.5.0) · [離線下載 · Offline · オフライン版](https://github.com/Subaiyaya/study-dungeon/releases/download/v3.5.0/study-dungeon.zip)

## 繁體中文

- **本機切章**　選取 PDF 或貼上文字，先核對章節與頁碼。沒有自動 OCR，掃描頁可另附圖片。
- **換對話接續**　每批提示詞附上該段原文，重新複製需要的批次即可繼續。網站不會自動把教材送給外部 AI，貼上前請先移除個資。
- **兩種深度**　選「重點速讀」或「完整學習」。網站檢查篇幅與練習結構，偏短時可按「補強這一課」，新版貼在末尾即可更新同批號，也可復原。

AI 仍可能教錯。請核對原文、公式與略過頁面，也可用「第二遍核對」。升級前建議在設定與存檔下載備份，連結的教材另存原檔。

## English

- **Local chapter splitting** extracts PDF text in your browser. Review headings and page numbers. Images for scanned pages are optional. There is no automatic OCR.
- **Resume in a new chat** by copying the batch you need. Each prompt includes its source excerpt. The site does not send materials to an external AI automatically. Remove personal details before sharing.
- **Quick read or Full lesson** lets you choose the depth. The wizard checks length and practice structure. Choose **Expand this lesson** if it is too short. Paste the revision at the end to update the matching batch, with undo.

AI can make mistakes. Check the source, formulas and skipped pages, and try **Second review**. Back up your progress before upgrading and keep linked files separately.

## 日本語

- **端末で章ごとに分割**　ブラウザー内で PDF の本文を抽出します。見出しとページ番号を確認してください。自動 OCR はなく、スキャン画像の添付は任意です。
- **新しい会話で再開**　必要な回をコピーし直すと、該当する原文も含まれます。外部 AI への自動送信はありません。貼り付ける前に個人情報を除いてください。
- **要点のみ／しっかり学習**　本文の長さと練習の構成をチェックします。短い課は「この課を補強」を選び、新しい回答を末尾に貼ると同じ回が更新されます。元に戻すこともできます。

AI は間違えることがあります。原文や数式、省略ページを確認し、「再チェック」もご利用ください。更新前に進捗をバックアップし、連携ファイルは別に保管してください。

---

**蘇白 · Apache-2.0**　玩家請解壓 `study-dungeon.zip`，開啟 `index.html`。 / Unzip `study-dungeon.zip` and open `index.html` to play. / プレイするには `study-dungeon.zip` を解凍して `index.html` を開いてください。

---

# Study Dungeon 3.4.0 · 刷題地牢 · 学習ダンジョン

[3.4.0 發布頁 · Release · リリース](https://github.com/Subaiyaya/study-dungeon/releases/tag/v3.4.0) · [離線下載 · Offline · オフライン版](https://github.com/Subaiyaya/study-dungeon/releases/download/v3.4.0/study-dungeon.zip)

## 繁體中文

- **先玩三題**　第一次選好夥伴，就能挑戰三題高中物理。答錯可立即重試，每個選項都有解釋。試玩不影響個人進度。
- **新增教材**　在營地選「用自己的題」，或開啟 ☰ → 教材 → 新增教材。選任務並貼筆記、複製提示詞給 AI、貼回教材，三步就能開始學習或直接刷題。
- **分批與核對**　保留完整大綱，每次回「下一批」。中斷時可把計畫、原文和圖片貼到新對話，指定批號嘗試接續。免費或訪客模式可能要求登入，限制次數或讀圖能力。AI 可能教錯，請對照課本，也可在第 3 步用「第二遍核對」。
- **計算紙**　拖曳標題列移動，拖曳邊緣或角落縮放，按「停靠」恢復預設位置與大小。

換裝置或升級前，請在 ☰ → 設定與存檔下載備份。還原時選「還原備份」，確認內容再套用。連結的教材須另存原檔。

## English

- **Try 3 questions** after choosing a companion. Each physics question explains all four options. Retry immediately without changing your personal progress.
- **Add materials** via ☰ → Materials. Choose a task and add notes, copy the prompt into your AI chat, then paste the reply to start a lesson or quiz.
- **Batches and review**. Save the outline and reply “Next batch”. If interrupted, try providing the plan, source and images in a new chat and asking for a specific batch. Free or guest access may require sign-in and limit requests or image reading. AI can make mistakes, so check your textbook and try Second review in step 3.
- **Scratchpad**. Drag the title bar to move, drag edges or corners to resize, and select Dock to reset.

Before upgrading or switching devices, use ☰ → Settings & saves → Download backup. Choose Restore backup and confirm the contents to restore. Keep linked files separately.

## 日本語

- **まずは3問**　仲間を選んだら高校物理に挑戦。全選択肢に解説があり、すぐに解き直せます。体験中の解答は個人の進捗に影響しません。
- **教材を追加**　☰ → 教材から、課題を選んでノートを貼り、指示文を AI に渡し、回答を貼り付けると学習や演習を始められます。
- **分割と再チェック**　計画を保存し、毎回「次のバッチ」と返信します。中断したら新しい会話で計画・原文・画像を添え、回を指定して再開を試してください。無料版ではログインが必要な場合や、利用回数・画像の読み取りに制限がある場合があります。AI も間違えるので教科書と照合し、手順 3 の「再チェック」も活用してください。
- **計算用紙**　タイトルバーをドラッグして移動し、辺や角をドラッグしてサイズを変更できます。「固定」で元の位置とサイズに戻せます。

更新・機種変更前に ☰ → 設定とセーブ → バックアップを保存。「バックアップを復元」で内容を確認してから復元してください。連携した元ファイルは別に保管してください。

---

**蘇白 · Apache-2.0**　一般玩家請下載 `study-dungeon.zip`，解壓後開啟 `index.html`。其他四包供開發與架站使用。 / Players can unzip `study-dungeon.zip` and open `index.html`. / プレイするには `study-dungeon.zip` を解凍して `index.html` を開いてください。
