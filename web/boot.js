// 在遊戲套件下載前啟動，載入失敗時也能重試。
;(() => {
  const boot = document.querySelector('#boot')
  let lang = 0
  try { lang = Number(localStorage.getItem('dng2.lang')) } catch {}
  const messages = [
    ['地牢準備中…','網路較慢，仍在載入','重新載入'],
    ['Preparing the dungeon…','Slow connection. Still loading…','Reload'],
    ['ダンジョンを準備中…','通信に時間がかかっています','再読み込み']
  ]
  const [title, slow, retry] = messages[lang] || messages[0]
  boot.querySelector('strong').textContent = title
  boot.querySelector('p').textContent = slow
  const button = boot.querySelector('button')
  button.textContent = retry
  button.onclick = () => location.reload()
  const timer = setTimeout(() => { boot.lastElementChild.hidden = false }, Math.max(0,15000-performance.now()))
  window.finishBoot = () => { clearTimeout(timer); boot.remove() }
})()
