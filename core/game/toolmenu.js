


(() => {
  const ITEMS = [
    ['aiMini', 'AI 助教'],
    ['libraryMini','素材與存檔'],

    ['calcMini', '科學計算機'],
    ['padMini', '計算紙'],
    ['btnSound', '音樂與音量'],
    ['setMini', '設定與存檔']
  ];
  let btn, menu;
  const PANELS = { calcMini: 'calcPanel', padMini: 'padPanel', btnSound: 'volPop', aiMini: 'aiPanel' };
  /* 把浮動視窗放在 ☰ 正下方、右緣對齊按鈕（超出畫面就往內收）；使用者拖曳過的視窗保持原位 */
  function anchor(el) {
    if (!el || !btn) return;
    if (el.dataset.anchor && el.style.left && el.style.left !== el.dataset.anchor) return;
    const r = btn.getBoundingClientRect(), w = el.offsetWidth;
    const left = Math.round(Math.max(8, Math.min(r.right - w, innerWidth - w - 8)));
    el.style.left = left + 'px'; el.style.right = 'auto'; el.style.top = Math.round(r.bottom + 6) + 'px';
    el.dataset.anchor = el.style.left;
  }
  /* 選單掛在頂部列裡（頂部列是 sticky），用相對位置對齊 ☰ 的右緣：捲動、iPhone 網址列收合時都跟著頂部列走，不會跑掉 */
  function place() {
    const bar = document.getElementById('topbar'); if (!bar || !btn) return;
    const br = bar.getBoundingClientRect(), r = btn.getBoundingClientRect();
    // 手機（寬 ≤ 640）：選單貼齊畫面右邊；電腦：對齊 ☰ 右緣
    const right = innerWidth <= 640 ? 8 : Math.max(4, Math.min(br.right - r.right, br.width - menu.offsetWidth - 4));
    Object.assign(menu.style, { left: 'auto', right: Math.round(right) + 'px', top: 'calc(100% + 2px)' });
  }
  function close() { if (menu) menu.hidden = true; if (btn) btn.classList.remove('on'); }
  function toggle() {
    const show = menu.hidden;
    menu.hidden = !show; btn.classList.toggle('on', show);
    if (show) place();
    if (show) setTimeout(() => document.addEventListener('pointerdown', function out(e) {
      if (!menu.contains(e.target) && !btn.contains(e.target)) close();
      if (menu.hidden || !menu.contains(e.target)) document.removeEventListener('pointerdown', out);
    }), 0);
  }
  function mount() {
    const res = document.getElementById('topRes'); if (!res || document.getElementById('toolBtn')) return;
    // 計算紙按鈕
    if (!document.getElementById('padMini')) {
      const p = document.createElement('button'); p.className = 'px-btn small'; p.id = 'padMini'; p.textContent = '📝'; p.title = '計算紙';
      p.onclick = () => PAD.toggle(); res.appendChild(p);
    }
    // 設定按鈕：和頂部 ⌂ 一樣先保存進行中的遠征（之後可在營地「繼續遠征」接著打）
    if (!document.getElementById('setMini')) {
      const g = document.createElement('button'); g.className = 'px-btn small'; g.id = 'setMini'; g.textContent = '⚙'; g.title = '設定與存檔';
      g.onclick = () => { if (window.CUR) window.CUR.save(); window.CUR = null; App.go('settings'); }; res.appendChild(g);
    }
    const manage=U.h('<button class="px-btn small" id="libraryMini" title="素材與存檔">📚</button>')
    manage.onclick=()=>Realm.exit('camp')
    res.appendChild(manage)
    btn = U.h('<button class="px-btn small" id="toolBtn" aria-label="多功能">☰</button>');
    menu = U.h('<div id="toolMenu" class="panel" hidden></div>');
    ITEMS.forEach(([id, label]) => {
      const b = document.getElementById(id); if (!b) return;
      const row = U.h(`<div class="tm-row"><span class="tm-label">${label}</span></div>`);
      row.insertBefore(b, row.firstChild);
      row.addEventListener('click', e => {
        if (!b.contains(e.target)) b.click();
        if (id !== 'btnSound') close(); else menu.hidden = true;   // 音量面板自己會開，選單收起
        const pn = document.getElementById(PANELS[id]);
        if (pn && !pn.hidden && innerWidth > 640) anchor(pn);   // 手機版維持原本的全寬排版
      });
      menu.appendChild(row);
    });
    const locale=U.h('<label class="tm-row">🌐 <span class="tm-label">語言</span><select id="language" translate="no" aria-label="Language"><option value="0">繁中</option><option value="1">English</option><option value="2">日本語</option></select></label>')
    const lang=locale.querySelector('select')
    lang.value=parent.Adventure.language
    lang.onchange=()=>{Realm.exit('language',lang.value);close()}
    menu.appendChild(locale)
    const pomo = document.getElementById('pomoMini');
    res.insertBefore(btn, pomo ? pomo.nextSibling : res.querySelector('.res'));
    (document.getElementById('topbar') || document.body).appendChild(menu);
    btn.onclick = toggle;
    // 快速靜音：放在 ☰ 旁邊，一鍵切換全部聲音（背景音樂、音效、環境音）
    const mute = U.h('<button class="px-btn small" id="muteBtn"></button>');
    const paint = () => { const m = VOL.get('muted'); mute.textContent = m ? '🔇' : '🔊'; mute.classList.toggle('muted', m); mute.setAttribute('aria-label', m ? '解除靜音' : '靜音'); };
    mute.onclick = () => {
      VOL.set('muted', !VOL.get('muted')); App.refreshTop();
      const cb = document.querySelector('#volPop [data-mute]'); if (cb) cb.checked = VOL.get('muted');
    };
    VOL.on(paint); paint();
    res.insertBefore(mute, btn.nextSibling);
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) close(); });
    addEventListener('resize', () => { if (!menu.hidden) place(); });
  }
  document.addEventListener('DOMContentLoaded', () => setTimeout(mount, 0));
})();
