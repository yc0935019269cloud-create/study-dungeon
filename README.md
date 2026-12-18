# 刷框架 · Study Dungeon · 学習ダンジョン

**把自己的練習題帶進地牢。選職業、養夥伴，用答題和技能挑戰三章深淵。**

![遊戲內營地，顯示玩家角色、夥伴、篝火、池塘與功能選單](docs/camp.png)

### 開始使用

1. 解壓離線包，雙擊 **index.html**。原始碼版也可直接開啟。首頁有「隨機試玩」，當場產生數字練習，離開不存。個人題庫預設為空，不附原站教材。
2. 按「製作教材」，選教材、題庫、詳解或依原文出題。複製給慣用的 AI，填入欄位，請它只回 JSON。交給第三方前先移除個資並確認使用權。回到「匯入教材」貼回或選檔，確認內容再匯入。格式通過仍需人工核對答案和來源。
3. 題量大時選 **連結本機教材**。選資料夾或檔案、核對清單，再按「開啟並記住來源」。下次按「重新讀取」，必要時重新授權。這個模式只讀，保留來源權限、內容識別碼與進度，題文只在當次記憶體。建議 Chrome／Edge，無法保存權限時可重選資料夾。原檔改名或搬移後選回相同內容即可，修改內容會視為新版本。請另行保留原檔。
4. 按 **進入刷題地牢**，第一次先挑夥伴。營地選自由遠征、冒險地圖或深淵遠征。職業技能從 2 級起每兩級開一招。右上角可切換繁中、英文、日文，地牢內同步切換，題幹、選項和詳解保留原文。部分英日文字為機器翻譯初稿，尚待逐句校對。快速練習保留獨立的角色與魂晶。
5. 數學、物理自動開紙，也能手動開啟。每筆造成攻擊力 2% 傷害，50 筆反擊一次。本題有筆擊時正解主擊為 100% 並補回本題筆傷，其他技能和夥伴效果另計。回營地可續打。若要換瀏覽器、網站或清除資料，先下載備份。還原前會驗證進度，並自動留存上一次還原前的資料，可按「下載還原前備份」。遠征數值缺損時會拒絕還原，原進度保留。若遊戲暫停存檔，可從上方警示直接下載還原前備份。連結式教材仍須重選原檔。教材改版時可重新連結原版，或只放棄該趟，保留養成和答題紀錄。
6. 格式限 v2 純文字四選一，每包最多 20 課、100 題與 1 MiB。公式可用美元符號包住 LaTeX，JSON 內反斜線需跳脫。單題 subject 優先於單元，可用 math、physics、other 或 auto。自動猜測可能誤判。連結來源限最近一個，最多 2,000 個 JSON、128 MiB、50,000 題。副本模式教材總計 16 MiB，包含遊戲進度的整份備份上限 24 MiB。

### English

Unzip and open **index.html**. Choose EN. Try random practice, or use **Create** to copy one of four prompts. Add your own source in your AI tool. Check the returned JSON, then select **Import**. For larger collections, choose **Link local materials**, select a folder, review it and confirm. Use **Reopen** next time. Keep the original files, since backups exclude linked content. Chrome and Edge are recommended. Other browsers may require selecting the folder again.

Select **Enter the dungeon**. Choose a pet, then **Free expedition** for a short run or **Abyss expedition** for three chapters. Use the language selector during play. Your questions stay in their original language. Some translations are machine-assisted drafts. **Back up** before replacing browser data. Optional external AI and YouTube services receive information only when you choose to use them.

### 日本語

解凍して **index.html** を開き、日本語を選びます。「教材を作る」で指示文をコピーし、利用する AI に自分の資料を入力します。結果の JSON を確認して「教材を追加」から取り込みます。大きな教材は「ローカル教材を連携」でフォルダーを選択し、確認して開きます。次回は「再読込」を押してください。連携した教材本文はバックアップに含まれません。原本も保存してください。Chrome／Edge を推奨します。再選択が必要な場合もあります。

「ダンジョンに入る」から仲間を選び、自由遠征で短い冒険、深淵遠征で全三章を遊べます。プレイ中も言語を切り替えられます。問題と解説は原文のままです。一部の機械翻訳は校正中です。環境を変更する前にバックアップしてください。外部 AI と YouTube は任意です。

### 隱私與音訊

- 平常學習不會上傳教材。助教預設關閉，需自填 HTTPS 相容聊天代理完整網址、模型及個人金鑰。預覽後確認才送，預設只有提問，勾選才附題幹和選項。代理可見資料和金鑰，可能留存或收費。建議用個人限額可撤銷金鑰。金鑰只留當頁記憶體，不進備份。請勿將不可信代理、真實憑證或私人試卷放入問題回報。
- 內建 8-bit 音效、合成環境聲、14 首 CC0 配樂。若需 YouTube 官方嵌入，使用 Python 3.10+ 執行 `python tools/site.py`，開啟 http://127.0.0.1:8765/ 。不要直接架設整個工作目錄。雙擊檔案、未設定隔離播放器的網站、離線或嵌入失敗時改用內建音樂。請見 [播放條款與來源](docs/MUSIC.md)。
- 目前僅有本機候選，沒有公開下載站及線上試玩網址。從原始碼執行 `python tools/site.py --zip` 可產生 dist/study-dungeon.zip。參與開發請先看 [同步](docs/ENGINE.md) 與 [測試](docs/TESTING.md)。架站另見 [Pages 雙站設定](docs/PAGES.md)。提交修正須附合成重現資料和測試。安全問題請以私密管道聯絡維護者，不公開私人資料。
- [玩法與 40 技能](docs/玩法對照表.md) · [格式](docs/unit.schema.json) · [授權](LICENSE) · [聲明](NOTICE) · [美術](docs/ART_PROVENANCE.md) · [清冊](docs/ASSETS.tsv)
