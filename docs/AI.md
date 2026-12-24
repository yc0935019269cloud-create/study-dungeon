# AI 助教選擇與隱私

2026-12-18。預設使用 [Qwen2.5-0.5B-Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) 的 Q4_0，透過 [wllama](https://github.com/ngxson/wllama) 在瀏覽器執行。提問不需要註冊、付費、填 API Key 或登入任何作者帳號。

## 哪些方式符合需求

|候選|帳號及費用|穩定性與取捨|
|---|---|---|
|[Puter.js](https://docs.puter.com/user-pays-model/)|不需要開發者金鑰，但官方的標準模式由玩家登入並使用各自的額度。|[條款](https://puter.com/terms) 提到服務可能中斷。需要登入或用完配額時無法保證直接使用。|
|[Pollinations](https://gen.pollinations.ai/docs)|可匿名列出部分模型資訊，現行生成端點要求金鑰。不能把發布者的金鑰放在靜態網頁。|[使用條款](https://github.com/pollinations/pollinations/blob/main/pollinations.ai/public/legal/TERMS_OF_SERVICE.md) 與 [額度說明](https://enter.pollinations.ai/help) 涉及額度及第三方供應者。舊版匿名範例不能代表穩定可用的授權。|
|[瀏覽器內建 Prompt API](https://developer.chrome.com/docs/ai/prompt-api)|相容裝置可本機運算。|受瀏覽器版本、硬體和可用語言限制，不適合當所有人唯一的入口。|
|本版選用的本機推論|模型公開下載，不呼叫託管推論 API。執行時沒有共用額度。|下載後可重複使用，缺點是第一次下載較大、低記憶體環境可能無法啟動，推論品質也不等同大型模型。|

本次查核沒有找到同時滿足免帳號、免金鑰、免代付、可合法嵌入第三方網頁且可持續使用的託管聊天服務。預設方案改把運算留在裝置，只有下載權重需要連線。

## 第一次使用

1. 到營地或 ☰ 開啟 AI 助教，輸入問題後按送出。也可從題目詳解附上當題，或在學習中要求解釋當頁。比較表、流程圖、步驟卡與互動圖按鈕會協助組成問題。互動圖由網頁計算，不必下載模型，見 [助教互動卡](互動卡.md)。
2. 初次下載約 429 MB，建議使用 Wi-Fi，預留足夠記憶體和儲存空間。下載拆成 52 段，可用 IndexedDB 時能接續。經 SHA-256 驗證後才載入。瀏覽器隱私模式、清除網站資料或空間不足可能導致下次重抓。頁面和執行引擎也要能載入，離線建議先解壓 ZIP 並在該版本下載過模型。
3. 模型較小，適合短問題。回答可能錯誤，請檢查題目、出處與計算。參考項目來自本機關鍵字比對，不代表模型已核實。重要問題須另行查證。

## 資料流

- 模型檔案由 [Hugging Face](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/tree/9217f5db79a29953eb74d5343926648285ec7e67) 及其下載節點提供。第一次下載時對方可見 IP、瀏覽器資訊和模型名稱。請參閱 [隱私政策](https://huggingface.co/privacy) 和 [服務條款](https://huggingface.co/terms-of-service)。不保證下載端永遠可用。
- 本機模式只向固定網址要求相同模型的檔案片段，不上傳問題、題本或使用者金鑰。對話留在頁面記憶體。若按收藏，收藏內容會隨個人進度備份，可能含教材文字。分享前請先檢查。
- 網站版會向放遊戲的同一個網站讀取 web/version.js 檢查新版，不帶問題、題本或進度。雙擊檔案開啟時不檢查。
- 設定 → AI 助教可切換成自備代理。輸入 HTTPS 聊天端點完整網址、模型及自己的金鑰，套用後每次送出前都要確認目的地與內容。代理及下游模型可能記錄內容或收費。金鑰只留本頁，不放進進度或分享包。清除、重載或啟用 YouTube 時清除金鑰。模型下載失敗不會自動改用付費服務。
- wllama 2.3.7 和內含的 llama.cpp 採 MIT，授權在 vendor/wllama。Qwen 權重依模型卡標示採 [Apache 2.0](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/blob/main/LICENSE)。發布包不包含權重。下載版本的 SHA-256 為 7671c0c304e6ce5a7fc577bcb12aba01e2c155cc2efd29b2213c95b18edaf6ed。

點送出會依序顯示引擎準備、模型讀取量（含快取）、啟動與生成階段。按「取消」停止提問，待本機運算釋放後按「重試」可重新送出，關閉面板仍可回到原詳解。自備代理重試仍需確認。
