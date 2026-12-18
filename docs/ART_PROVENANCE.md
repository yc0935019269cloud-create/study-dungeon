# 美術來源與作者聲明

2026-12-18，原作擁有者本人確認，角色、寵物、營地和裝飾圖是本人使用 AI 生成，沒有使用他人的參考圖，並同意本專案沿用和依第一階段建議授權。此處記錄本人聲明和可追溯的製作資料，未另作第三方權利鑑定。個別圖檔沒有留存逐張生成紀錄時，不補造模型、作者或產生日期。

本版納入 671 張獨立 PNG，全部沿用原始 PNG 位元組。逐檔路徑、群組、SHA-256 和授權見 [資產清冊](ASSETS.tsv)。本專案未納入其他圖庫、舊像素角色覆色、商業音樂、教材或原專案截圖。第三階段已移植原作遊戲模組與圖集座標，未帶入原始生成日誌。docs/camp.png 為使用本版合成測資截取的營地畫面。

|公開資產|數量|原作內部紀錄位置與判讀|
|---|---:|---|
|assets/heroes|128|docs/hero-art/README.md、manifest.json、generation-log.json 記載首批 40 款，expansion-old-generation.json、expansion-new-generation-log.json、expansion-root-generation-log.json、expansion-bard-generation-log.json、expansion-monk-female-generation-log.json 與 expansion-qa-summary.json 追溯擴充。八職業，每張八個姿勢。web/art.js 只保留圖框、基準點與遮罩數值|
|assets/pets|384|64 套，每套 6 格。docs/pet-skins/progress.md、tools/pet-skins/make.py 記載首批 45 套由 image_gen 產生與切圖。其餘依 assets/pets/manifest.json、docs/寵物造型.md、docs/pet-skins/rabbit-qa.json 核對，含兔子和額外夥伴。後兩者是設計與驗收線索，後續套組缺少逐張生成紀錄，依本人聲明|
|assets/camp|5|docs/decor/progress.md 的 Camp base art 與 tools/decor-qa/make-camp-art.py。原作使用本人的裝飾接觸表生成物件，再切片、量化、製作動畫條，火焰曾補透明列|
|assets/decor/items|74|docs/decor/progress.md 記載首批 66 件由 7 張系列圖生成、切割與縮放，assets/decor/manifest.json 及 docs/decor/asset-check.json 作製品索引。追加品項依本人聲明|
|assets/decor/scenes|80|16 組場景含時段檔。docs/decor/progress.md、time-of-day.md、tod-generation.json、tools/decor_scene_assets.py 記載首批及使用本人原圖衍生時段的工序。追加場景與未逐檔記錄部分依本人聲明|

PNG 依 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) 授權，適用範圍以提供者擁有並可授權的權利為限。建議標示「刷框架美術／刷題地牢原作者，CC BY 4.0」，並保留來源、授權連結和修改註記。原作像素程式、補充圖塊及快速練習 SVG 由程式繪製，依程式 MIT 條款。使用者匯入的內容及第三方影音不在此授權範圍。

## 原版介面與圖塊

上述授權範圍指 assets 下的獨立 PNG。core/game/tiles.js 另含 213 個圖塊及尺寸、配色變體，來源為 [Kenney Tiny Dungeon](https://kenney.nl/assets/tiny-dungeon)，原站隨附 CC0 聲明見 core/game/Kenney-LICENSE。core/game/font.css 內嵌的 [Cubic 11](https://github.com/ACh-K/Cubic-11) 與原站字型檔逐位元組一致，保留 core/game/Cubic11-LICENSE 的完整授權。
