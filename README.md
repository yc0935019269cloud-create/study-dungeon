# 刷框架 · Study Dungeon · 学習ダンジョン

## 作者與原創

**蘇白**於 2026-09-27 首次提交自行構想、設計與開發的[刷題地牢（Study Dungeon）](https://github.com/yc0935019269cloud-create/xuece-quiz-framework-test-1)。[刷框架](https://github.com/yc0935019269cloud-create/study-dungeon)是其開源空白框架版本，於 2026-12-18 首次提交。

自 2026-12-19 本次變更起，原創程式採 [Apache-2.0](LICENSE)。先前以 MIT 發布的版本仍適用 MIT。素材與第三方授權見 [NOTICE](NOTICE)。引用資訊見 [CITATION.cff](CITATION.cff)。

**Author and origin** · 蘇白 conceived, designed and developed Study Dungeon (first commit on 2026-09-27). This open-source starter framework followed on 2026-12-18. The original code is licensed under Apache-2.0 from this change onward. Earlier MIT releases remain under MIT. See [NOTICE](NOTICE) for assets and third-party terms.

**作者と来歴** · 蘇白が「学習ダンジョン」を発案・設計・開発し、2026-09-27 に初めてコミットしました。本リポジトリはその教材を含まないオープンソース版です（初回コミットは 2026-12-18）。今回の変更以降、独自のコードには Apache-2.0 が適用されます。以前の MIT 版には引き続き MIT が適用されます。素材や第三者の著作物については [NOTICE](NOTICE) をご覧ください。

---

**把自己的練習題帶進地牢。選職業、養夥伴，用答題和技能挑戰三章深淵。**

![遊戲內營地，顯示玩家角色、夥伴、篝火、池塘與功能選單](docs/camp.png)

**3.3.0**　到「素材與存檔 → 製作教材」複製繁中、英文或日文提示詞，可生成多題型教材與詳解。長文可分批產生，再一起貼上匯入。[分批與媒體說明](docs/多媒體單元.md)

**生成內容請人工核對**，尤其是來源、答案、推理和公式適用條件。匯入器只檢查格式。

### 開始使用

1. 直接開啟網站或解壓後雙擊 **index.html**。第一次先挑選夥伴。預設題庫為空，可在「設定與存檔」選「隨機試玩」。試玩只在當次執行，不更動個人庫。
2. 在營地選「AI 提示詞」，選教材、題庫、詳解或依原文出題。複製給慣用的 AI，填入欄位，請它只回 JSON。交給第三方前先移除個資並確認使用權。回到「導入素材」貼回或選檔，確認內容再匯入。格式通過仍需人工核對答案和來源。
3. 從 ☰ 開啟「素材與存檔」。題量大時選 **連結本機教材**。選資料夾或檔案、核對清單，再按「開啟並記住來源」。下次按「重新讀取」，必要時重新授權。這個模式只讀，保留來源權限、內容識別碼與進度，題文只在當次記憶體。建議 Chrome／Edge，無法保存權限時可重選資料夾。原檔改名或搬移後選回相同內容即可，修改內容會視為新版本。請另行保留原檔。
4. 匯入後按 ⌂ 回營地。營地選自由遠征、冒險地圖或深淵遠征。職業技能從 2 級起每兩級開一招。右上角 ☰ 可切換繁中、英文、日文，地牢內同步切換，題幹、選項和詳解保留原文。部分英日文字為機器翻譯初稿，尚待逐句校對。快速練習保留獨立的角色與魂晶。
5. 數學、物理自動開紙，也能手動開啟。每一筆都會重啟職業攻擊姿勢與武器效果，快速連寫時合併長特效與聲音。筆擊模式下每筆造成攻擊力 2% 傷害，50 筆反擊一次。本題有筆擊時正解主擊為 100% 並補回本題筆傷，其他技能和夥伴效果另計。回營地可續打。若要換瀏覽器、網站或清除資料，先下載備份。還原前會驗證進度，並自動留存上一次還原前的資料，可按「下載還原前備份」。遠征數值缺損時會拒絕還原，原進度保留。若遊戲暫停存檔，可從上方警示直接下載還原前備份。連結式教材仍須重選原檔。教材改版時可重新連結原版，或只放棄該趟，保留養成和答題紀錄。
6. 支援 v2 純文字四選一及 [v3 多題型、互動教材與媒體](docs/多媒體單元.md)，每包最多 20 課、100 題與 1 MiB。公式可用美元符號包住 LaTeX，JSON 內反斜線需跳脫。單題 subject 優先於單元，可用 math、physics、other 或 auto。自動猜測可能誤判。連結來源限最近一個，最多 2,000 個 JSON、128 MiB、50,000 題。副本模式教材總計 16 MiB，包含遊戲進度的整份備份上限 24 MiB。

### English

Unzip and open **index.html**. Choose EN and a companion. Use **AI Prompts** at camp to create material, then **Import materials**. For larger collections, open ☰ → **Materials & saves** → **Link local materials**. Keep linked files separately. Chrome or Edge is recommended.

Use **Free expedition** for a short run or **Abyss expedition** for three chapters. Switch languages in ☰. Questions stay in their original language. Some translations are drafts. Back up before switching devices. The local tutor downloads a 429 MB model on first use. Personal API proxies and YouTube are optional.

### 日本語

解凍後に **index.html** を開き、JA と仲間を選びます。キャンプの「AI プロンプト」で教材を準備し、「教材を追加」で読み込みます。大きな教材は ☰ の「教材とセーブ」からフォルダーを連携してください。原本は別に保管してください。

自由遠征で短い冒険、深淵遠征で全3章を楽しめます。☰ から言語を変更できます。問題と解説は原文のままです。一部の翻訳は校正中です。端末変更前にバックアップしてください。端末内 AI は初回のみ約429 MBをダウンロードします。

### 隱私與音訊

- ☰ 可開啟 AI 助教、素材與存檔、計算機、計算紙、音樂、設定及語言。預設助教免登入與金鑰，首次送出需連線下載約 429 MB。模型在本機運算，輸出請核對。另可在設定改用自己的 HTTPS 代理，送出前確認內容與費用。詳見 [助教選擇、授權及隱私](docs/AI.md)。
- 內建 8-bit 音效、四種實錄環境聲、14 首 CC0 配樂。若需 YouTube 官方嵌入，使用 Python 3.10+ 執行 `python tools/site.py`，開啟 http://127.0.0.1:8765/ 。不要直接架設整個工作目錄。雙擊檔案、未設定隔離播放器的網站、離線或嵌入失敗時改用內建音樂。請見 [播放條款與來源](docs/MUSIC.md)。
- 公開網站見儲存庫的 About 連結，離線版見 Releases。從原始碼執行 `python tools/site.py --zip` 可產生 dist/study-dungeon.zip。參與開發請先看 [同步](docs/ENGINE.md) 與 [測試](docs/TESTING.md)。架站另見 [Pages 雙站設定](docs/PAGES.md)。提交修正須附合成重現資料和測試。安全問題請以私密管道聯絡維護者，不公開私人資料。
- [玩法與 40 技能](docs/玩法對照表.md) · [格式](docs/unit.schema.json) · [授權](LICENSE) · [聲明](NOTICE) · [美術](docs/ART_PROVENANCE.md) · [清冊](docs/ASSETS.tsv)
