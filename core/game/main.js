/* 進入點與畫面切換 */
const App = (() => {
  const TITLES = { hub: APP_TITLE, map: '冒險地圖', free: '自由遠征', abyss: '深淵遠征', classes: '職業殿堂', bank: '題庫', wrong: '題庫・錯題本', pets: '寵物小屋', decor: '背景商店', upg: '永久強化', relics: '遺物圖鑑', bestiary: '怪物圖鑑', ach: '成就與收藏', pomo: '番茄鐘', learn: '學習模式', import: '導入素材', prompts: 'AI 提示詞', char: '統計', settings: '設定與存檔', run: '遠征中' };
  const MUSIC = { hub: 'title', run: null };
  function refreshTop() {
    U.$('#resGem').textContent = Store.profile.gems;
    U.$('#resLv').textContent = Store.profile.accLv;
    U.$('#btnSound').textContent = VOL.get('muted') ? '🔇' : (AMB.active().length ? '♪' + AMB.active().map(k => AMB.TYPES[k].icon).join('') : '♪');
  }
  // 上一頁：記錄離開的畫面，按「↩」回去；'run'（遠征中）不記錄，避免回到已結束/過期的場次物件
  let hist = [], curEntry = null;
  function go(name, arg, opts) {
    if(parent.Adventure.trial&&curEntry?.name==='run')return Realm.exit(name==='settings'?'settings':'demo');
    if(name==='library')return Realm.exit('library');
    if(name==='import'||name==='prompts'||(!QB.questions.length&&['bank','learn','free'].includes(name)))return Realm.exit('import');
    const fromBack = !!(opts && opts.fromBack);
    if (!fromBack && curEntry && curEntry.name !== 'run' && (curEntry.name !== name || curEntry.arg !== arg)) hist.push(curEntry);
    curEntry = { name, arg };
    const btnBack = U.$('#btnBack'); if (btnBack) btnBack.disabled = !hist.length;
    Realm.releasePaper();
    AI.toggle(false);
    RunUI.stopTimer && RunUI.stopTimer();
    typeof LEARN_UI !== 'undefined' && LEARN_UI.leave();
    U.clearModals();
    closeVol();
    U.$('#topTitle').textContent = TITLES[name] || APP_TITLE;
    window.scrollTo(0, 0);
    refreshTop();
    if (name !== 'run') BGM.play(MUSIC[name] || 'select');
    switch (name) {


      case 'run': return RunUI.start(arg);
      case 'map': return Screens.map();
      case 'free': return Screens.free();
      case 'abyss': return Screens.abyss();
      case 'classes': return Screens.classes();
      case 'bank': return Screens.bank(arg);
      case 'wrong': return Screens.wrongbook();
      case 'pets': return Screens.pets();
      case 'decor': return DECOR.screen(arg);
      case 'upg': return Screens.upg();
      case 'relics': return Screens.relics();
      case 'bestiary': return Screens.bestiary();
      case 'ach': return Screens.ach();
      case 'pomo': return POMO.screen(arg);
      case 'learn': return LEARN_UI.screen(arg);
      case 'import': return IMP.screen();
      case 'prompts': return PROMPTS_UI.screen();
      case 'char': return Screens.char();
      case 'settings': return Screens.settings();
      default: return Screens.hub();
    }
  }
  function back() {
    if (!hist.length) return;
    const prev = hist.pop();
    go(prev.name, prev.arg, { fromBack: true });
  }
  /* 頂部音量彈窗 */
  function closeVol() { const v = U.$('#volPop'); if (v) v.remove(); }
  function toggleVol() {
    if (U.$('#volPop')) return closeVol();
    const pop = U.h('<div id="volPop" class="panel"><h3>音量 <button class="px-btn small" id="ytMini" style="float:right">YouTube</button></h3></div>');
    pop.querySelector('#ytMini').onclick=()=>{closeVol();Realm.exit('music')}
    pop.appendChild(Screens.volumeControls());
    document.body.appendChild(pop);
    setTimeout(() => document.addEventListener('pointerdown', function out(e) {
      if (!pop.contains(e.target) && e.target.id !== 'btnSound') { closeVol(); document.removeEventListener('pointerdown', out); }
      else if (!document.body.contains(pop)) document.removeEventListener('pointerdown', out);
    }), 0);
  }
  async function init() {
    try { await IMP.load(); } catch (e) { console.warn('導入素材載入失敗', e); }

    Store.onTop(refreshTop);
    document.documentElement.style.setProperty('--pin-base', (Store.settings.pinSize || 18) + 'px'); // 圖解標記大小（設定頁可調），知識筆記等也套用
    U.$('#btnHome').onclick = () => { if (window.CUR) window.CUR.save(); window.CUR = null; go('hub'); };
    U.$('#btnBack').onclick = () => { if (window.CUR) window.CUR.save(); back(); };
    const tb = U.$('#topbar'), setTbH = () => document.documentElement.style.setProperty('--topbar-h', tb.offsetHeight + 'px');
    setTbH(); if (window.ResizeObserver) new ResizeObserver(setTbH).observe(tb);
    U.$('#btnSound').onclick = toggleVol;
    U.$('#btnSound').title = '音量設定';
    document.title = APP_TITLE;
    go('hub');
  }
  document.addEventListener('DOMContentLoaded', init);
  return { go, back, refreshTop };
})();
