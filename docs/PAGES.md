# GitHub Pages 子路徑與獨立播放器

準備兩個由維護者控制的 HTTPS 來源，遊戲與播放器使用不同主機名。兩個同主機的專案路徑共用來源，無法隔離。主站也應避免與其他不受信任的應用程式共用主機。以下是保留的測試網址，沒有實際網站。

~~~powershell
python -B -X utf8 tools/pages.py --app https://school.example.invalid/learn/ --player https://music.example.invalid/embed/
python -B -X utf8 tests/pages.py
~~~

- 這兩條命令只建檔或在本機模擬頁面。正式建置時把兩個網址換成最終 HTTPS 專案根路徑，均以 / 結尾。不要使用重新導向前的網址。網站尚未指定時請使用離線 ZIP。
- dist/pages-app.zip 解壓根目錄對應 /learn/，包含 index.html、web/hosting.js 和遊戲資產。dist/pages-player.zip 解壓根目錄對應 /embed/，播放器入口是 youtube.html。保留 .nojekyll 與授權檔。不要把兩包混放，也不要部署整個工作目錄。
- 產生器將固定遊戲來源與完整播放器路徑寫入兩包，主頁 iframe 限制收斂到本站及播放器來源。播放器只接受預期父頁來源與視窗傳來的媒體識別碼及控制，回覆也指定來源。官方腳本在選擇 YouTube 並按播放後才載入。參閱 [音訊說明](MUSIC.md)。
- 模擬測試以 Edge 攔接兩個虛擬 HTTPS 網站，只供應 ZIP 內、指定路徑下的檔案。官方播放器使用替身。檢查進營地、單曲、歌單、隨機與下一首、跨來源隔離。正式部署仍須另行授權，再驗證真實來源、重整、音訊時間前進、自動播放限制、切換助教時移除影片和無網路時的內建播放。
- 更換主機要重建兩包。改網域前先下載學習備份，並保留教材原檔。回退時兩包一起還原，未設定播放器的預設版本會使用內建音樂。
