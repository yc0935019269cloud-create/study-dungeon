/* 學習模式：知識卡 × 即時檢核 × 題庫實戰 交錯進行（資料：data/learn.js 的 window.LEARN，原始檔 content/learn/） */
const LEARN_UI = (() => {
  const KEY = SKEY('learn');
  const STEP = {
    intro: { ic: '🚪', name: '導入' }, card: { ic: '📘', name: '概念' }, check: { ic: '❓', name: '檢核' },
    example: { ic: '🧩', name: '範例' }, practice: { ic: '⚔', name: '實戰' }, recap: { ic: '⭐', name: '回顧' }, recall: { ic: '🙈', name: '速記' },
    diagram: { ic: '🔍', name: '圖解' }, interactive: { ic: '🎮', name: '互動' }, letters: { ic: '🔤', name: '字母' }, flashcards: { ic: '🃏', name: '單字卡' }, trial: { ic: '🏁', name: '試煉關' }, termlist: { ic: '📋', name: '構造清單' }, sheet: { ic: '🗂', name: '考點整理' }
  };
  const LEVEL = ['', '基礎', '標準', '進階'];
  const BOX_DAYS = [0, 1, 2, 4, 7, 15, 30]; // 複習盒：答對升一盒，答錯回第 1 盒
  const DAY = 864e5;
  const packs = (window.LEARN && window.LEARN.packs) || [];
  const PK = {};

  /* ---------- 存檔 xd_learn ---------- */
  const blank = () => ({ les: {}, rev: {}, cfg: { battle: true, open: {} }, last: null, stat: { lessons: 0, checks: 0, right: 0, reviews: 0, kills: 0, bosses: 0 } });
  let D = load();
  D.cfg.open = {};   // 每次開啟遊戲，課程與筆記的樹狀清單一律從全部收合開始（本次使用中的展開狀態仍會保留）
  function load() {
    try { const d = JSON.parse(Realm.storage.getItem(KEY) || '{}'); const b = blank(); return oldLaunchSeen(Object.assign(b, d, { stat: Object.assign(b.stat, d.stat || {}), cfg: Object.assign(b.cfg, d.cfg || {}) })); } catch (e) { return blank(); }
  }
  function oldLaunchSeen(d){return d}
  function save() { try { Realm.storage.setItem(KEY, JSON.stringify(D)); } catch (e) { console.warn('learn save failed', e); } }
  const lkey = (p, l) => p.id + '/' + l.id;

  /* ---------- 複習項目索引：check 與 flash 的 id → 內容 ---------- */
  /* 要接著前一步才看得懂的檢核題（承上例、上題、剛才的任務…）只在課程裡原本的位置出現，不進複習盒、不給課末魔王抽 */
  const CTX_RE = /^\s*(【[^】]*】\s*)?(承上|承前|續上|接上|同上|延續上)|(^|[^以])上一?[題例]|前一?例|前一題|剛才的任務|剛剛的任務/;
  const ctxDep = c => CTX_RE.test(String(c.q || ''));
  const ITEMS = {};
  const NOLAUNCH = new WeakMap();
  const CHECK_REF = new WeakMap();
  /* 建立索引（啟動時與「導入素材」合併後都會呼叫） */
  function reindex() {
    packs.forEach(p => { PK[p.id] = p; });
    packs.forEach(p => p.lessons.forEach(l => l.steps.forEach(s => {
      const where = { p: p.id, l: l.id };
      if (s.type === 'check') CHECK_REF.set(s, { kind: 'check', ...where, id: s.id });
      if (s.type === 'practice') (s.checks || []).forEach(c => CHECK_REF.set(c, { kind: 'check', ...where, id: c.id }));
      if (s.type === 'check' && !ctxDep(s)) ITEMS[s.id] = Object.assign({ k: 'check', c: s }, where);
      if (s.type === 'practice') (s.checks || []).forEach(c => { if (!ctxDep(c)) ITEMS[c.id] = Object.assign({ k: 'check', c }, where); });
      if (s.type === 'card' && s.flash) ITEMS[s.flash.id] = Object.assign({ k: 'flash', c: s.flash }, where);
      if (s.type === 'recap') (s.flash || []).forEach(f => { ITEMS[f.id] = Object.assign({ k: 'flash', c: f }, where); });
    })));
  }
  reindex();

  /* 星號存在學習存檔內，沿用備份與雲端同步；只存內容參照，不複製教材或圖片。 */
  const starKey = r => JSON.stringify(r.kind === 'term' ? [r.kind, r.p, r.l, r.img, r.name] : r.kind === 'page' ? [r.kind, r.p, r.l, r.i] : r.kind === 'ai' ? [r.kind, r.id] : [r.kind, r.p, r.id]);
  const isStarred = r => Object.hasOwn(D.starred || {}, starKey(r));
  function aiFind(q, a) { return Object.entries(D.starred || {}).find(([, r]) => r.kind === 'ai' && r.q === q && r.a === a); }
  function aiStar(entry) {
    if(!parent.Tutor.canSave(entry.q+' '+entry.a)){U.toast('這則內容含連結或標記，請改用複製。');return false}
    const p = PK[entry.p], l = p?.lessons.find(x => x.id === entry.l);
    if (!l || !entry.q || !entry.a || aiFind(entry.q, entry.a)) return false;
    const r = { kind: 'ai', p: p.id, l: l.id, q: entry.q, a: entry.a, id: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2), at: Date.now() };
    D.starred = D.starred || {}; D.starred[starKey(r)] = r; save(); return true;
  }
  function aiUnstar(key) { if (D.starred?.[key]?.kind !== 'ai') return false; delete D.starred[key]; save(); return true; }
  function starButton(r) {
    if (!r) return '';
    const on = isStarred(r), term = r.kind === 'term';
    if (r.kind === 'ai') return `<button type="button" class="px-btn small knowledge-star gold" data-knowledge-star="${U.esc(JSON.stringify(r))}" aria-label="取消收藏 AI 問答">★</button>`;
    if (r.kind === 'page') return `<button type="button" class="px-btn small knowledge-star page-star ${on ? 'gold' : ''}" data-knowledge-star="${U.esc(JSON.stringify(r))}" aria-pressed="${on}" title="${on ? '已收進知識筆記；再按一次取消' : '把這一頁收進知識筆記的星號收藏'}">${on ? '★ 已收藏此頁' : '☆ 收藏此頁'}</button>`;
    if (term) return `<button type="button" class="knowledge-star knowledge-star-icon ${on ? 'gold' : ''}" data-knowledge-star="${U.esc(JSON.stringify(r))}" aria-pressed="${on}" aria-label="${on ? '取消星號' : '加星號'}：${U.esc(r.name)}" title="${on ? '取消星號' : '加星號，收進知識筆記'}">${on ? '★' : '☆'}</button>`;
    return `<button type="button" class="px-btn small knowledge-star ${on ? 'gold' : ''}" data-knowledge-star="${U.esc(JSON.stringify(r))}" aria-pressed="${on}">${on ? (term ? '★ 已加星號' : '★ 已加入知識比較') : (term ? '☆ 加星號' : '☆ 加入知識比較')}</button>`;
  }
  const termRef = (p, l, s, pt) => ({ kind: 'term', p: p.id, l: l.id, img: s.img, name: pt.name });
  // 總複習清單（termlist）的一列：收藏指向它第一張原圖的那一點；同一構造已在別張圖加過星號就顯示 ★、按了取消那一筆
  function termStar(x) {
    const refs = (x.views || []).filter(v => v.p && v.l && v.name).map(v => ({ kind: 'term', p: v.p, l: v.l, img: v.img, name: v.name }));
    return refs.length ? starButton(refs.find(isStarred) || refs[0]) : '';
  }
  function glossStar(entry, el) {
    const norm = s => String(s || '').normalize('NFKC').toLowerCase().replace(/[\s\-‐–—'’·・.,，、()（）]/g, '');
    const names = new Set([entry.zh, entry.en, ...(entry.match || [])].map(norm).filter(Boolean));
    const matches = pt => { const parts = String(pt.name).match(/^([^A-Za-z]*)(.*)$/); return parts && (names.has(norm(parts[1])) || names.has(norm(parts[2]))); };
    const host = el.closest('[data-diagram-context]');
    let candidates = [];
    if (host) {
      const [pid, lid, si] = JSON.parse(host.dataset.diagramContext), p = PK[pid], l = p?.lessons.find(l => l.id === lid), s = l?.steps[si];
      if (s?.type === 'diagram') candidates.push({ p, l, s });
    } else if (cur && document.body.contains(cur.el)) {
      candidates = cur.p.lessons.flatMap(l => l.steps.filter(s => s.type === 'diagram').map(s => ({ p: cur.p, l, s }))).sort((a, b) => Number(b.l === cur.l) - Number(a.l === cur.l));
      const s = cur.l.steps[cur.st.i];
      if (s?.type === 'diagram') candidates.unshift({ p: cur.p, l: cur.l, s });
    }
    for (const { p, l, s } of candidates) {
      const pt = s.points.find(matches);
      if (pt) return starButton(termRef(p, l, s, pt));
    }
    return '';
  }
  function questionStar(box, q, p, l) {
    if (!box.querySelector('.knowledge-answer-action')) box.insertAdjacentHTML('beforeend', `<div class="knowledge-answer-action mt">${starButton({ kind: 'question', p: p.id, l: l.id, id: q.id })}</div>`);
  }
  /* 遠征「只出星號部位相關題」：加星號的題目本身＋加星號的圖解名稱對應到的題庫題
     （答案／可接受答案的中文或英文和名稱相同，或題目標籤剛好是這個中文名稱；只找同一科目）。 */
  function starredQids(mode) {   // mode 'exact'：只要答案就是這個部位的題；其他：連標籤相同的相關題也算
    const out = new Set(), norm = x => String(x || '').normalize('NFKC').toLowerCase().replace(/[\s\-‐–—'’·・.,，、()（）]/g, '');
    const want = {};   // subject → Set(名稱)
    Object.values(D.starred || {}).forEach(r => {
      if (r.kind === 'question' && Store.Q[r.id]) out.add(r.id);
      if (r.kind !== 'term') return;
      const p = PK[r.p]; if (!p) return;
      const m = String(r.name).match(/^([^A-Za-z]*)(.*)$/) || [];
      const set = want[p.subject] || (want[p.subject] = new Set());
      [m[1], m[2]].map(norm).filter(Boolean).forEach(x => set.add(x));
    });
    // A v2 question has no anatomical tags. Its own set supplies related practice.
    for(const id of Object.keys(Store.favorites.items))if(Store.Q[id])out.add(id)
    if(mode!=='exact'){
      const decks=new Set([...out].map(id=>Store.Q[id].exam))
      for(const q of window.QB.questions)if(decks.has(q.exam))out.add(q.id)
    }
    const subs = Object.keys(want); if (!subs.length) return out;
    window.QB.questions.forEach(q => {
      const set = want[(Store.EX[q.exam] || {}).subj]; if (!set) return;
      const names = [q.ans, ...(q.accept || [])].flatMap(a => String(a || '').split('/')).concat(mode === 'exact' ? [] : String(q.tag || '').split('、')).map(norm);
      if (names.some(x => x && set.has(x))) out.add(q.id);
    });
    return out;
  }
  /* 收藏整頁（課程任何一頁的「☆ 收藏此頁」）：存單元／課／第幾頁＋頁面標題；教材改版頁序變了就用標題找回 */
  const stepTitle = (s, l) => s.title || (s.type === 'intro' ? l.title : STEP[s.type].name);
  function pageStep(l, r) {
    let i = r.i;
    if (!l.steps[i] || (r.t && stepTitle(l.steps[i], l) !== r.t)) { const j = l.steps.findIndex(s => stepTitle(s, l) === r.t); if (j >= 0) i = j; }
    return l.steps[i] ? { s: l.steps[i], i } : null;
  }
  function pageText(s) {
    const out = [], skip = new Set(['html', 'img', 'img_source', 'id', 'type', 'x', 'y', 'qids', 'pick', 'height']);
    const walk = v => { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.entries(v).forEach(([k, x]) => { if (!skip.has(k)) walk(x); }); };
    walk(s); return out.join(' ').slice(0, 6000);
  }
  const starredTermCount = () => starredQids('exact').size;
  // 期中總複習的補充圖沒有對應的圖解步驟，收藏卡直接用構造清單裡的那張圖
  function extraStarItem(r, p) {
    for (const l of p.lessons) for (const st of l.steps) if (st.type === 'termlist') for (const g of st.groups) for (const x of g.items) for (const v of x.views || []) {
      if (v.l === 'extra' && v.img === r.img && v.name === r.name) return { r, p, l, s: { type: 'diagram', title: v.title, img: v.img, source: v.from, points: [{ name: v.name, x: v.x, y: v.y }] }, i: 0, title: v.name, text: '' };
    }
    return null;
  }
  function starredItems() {
    return Object.values(D.starred || {}).map(r => {
      if (r.kind === 'term' && r.l === 'extra' && PK[r.p] && C.SUBJECTS[PK[r.p].subject]) return extraStarItem(r, PK[r.p]);
      const p = PK[r.p], l = p?.lessons.find(x => x.id === r.l);
      if (!p || !l || !C.SUBJECTS[p.subject]) return null;
      if (r.kind === 'ai') return { r, p, l, title: r.q || '', text: r.a || '' };
      if (r.kind === 'term') {
        const s = l.steps.find(x => x.type === 'diagram' && x.img === r.img && x.points.some(pt => pt.name === r.name));
        const i = s?.points.findIndex(pt => pt.name === r.name), pt = s?.points[i];
        return pt ? { r, p, l, s, i, title: pt.name, text: pt.desc || '' } : null;
      }
      if (r.kind === 'question') {
        const q = Store.Q[r.id];
        return q ? { r, p, l, q, title: q.stem || '圖片題', text: [q.ans, q.ex, q.tag].join(' ') } : null;
      }
      if (r.kind === 'page') {
        const x = pageStep(l, r);
        return x ? { r, p, l, pg: x.s, pi: x.i, title: stepTitle(x.s, l), text: pageText(x.s) } : null;
      }
      if (r.kind === 'check') {
        const c = l.steps.flatMap(s => s.type === 'check' ? [s] : s.type === 'practice' ? (s.checks || []) : []).find(c => c.id === r.id);
        return c ? { r, p, l, c, title: c.q, text: [checkText(c), c.explain].join(' ') } : null;
      }
      return null;
    }).filter(Boolean);
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-knowledge-star]');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const r = JSON.parse(b.dataset.knowledgeStar), key = starKey(r), on = !isStarred(r);
    D.starred = D.starred || {};
    if (on) D.starred[key] = { ...r, at: Date.now() }; else delete D.starred[key];
    save(); SFX.play('click');
    document.querySelectorAll('[data-knowledge-star]').forEach(el => {
      const ref = JSON.parse(el.dataset.knowledgeStar);
      if (starKey(ref) !== key) return;
      const replacement = U.h(starButton(ref));
      el.className = replacement.className; el.setAttribute('aria-pressed', String(on)); el.innerHTML = replacement.innerHTML;
      if (replacement.hasAttribute('aria-label')) el.setAttribute('aria-label', replacement.getAttribute('aria-label'));
      if (replacement.title) { el.title = replacement.title; el.dataset.tip = replacement.title; }
    });
    if (b.closest('.knowledge-collection')) notes();
    else if (b.closest('.gl-pop') && tab === 'notes' && U.$('#learnBody')) { GLOSS.close(); notes(); }
  });
  function addRev(id, dueNow) {
    if (!ITEMS[id]) return;
    const r = D.rev[id];
    if (r && !dueNow) return;
    D.rev[id] = { box: 1, due: dueNow ? Date.now() : Date.now() + DAY, n: r ? r.n : 0, w: (r ? r.w : 0) + (dueNow ? 1 : 0) };
  }
  function dueList() { const t = Date.now(); return Object.keys(D.rev).filter(id => ITEMS[id] && D.rev[id].due <= t); }
  function gradeRev(id, ok) {
    const r = D.rev[id]; if (!r) return;
    r.n++; if (!ok) r.w++;
    r.box = ok ? Math.min(r.box + 1, BOX_DAYS.length - 1) : 1;
    r.due = Date.now() + BOX_DAYS[r.box] * DAY;
  }

  /* ---------- 小工具 ---------- */
  const scr = () => U.$('#screen');
  // [[卡片標題|顯示文字]]：課程內跳頁連結（例：考點地圖點一行直接到那張卡）；播放器在 step() 綁定點擊，其他地方只顯示文字
  const md=s=>U.md(s||'')
  const sameAns = U.sameAns;
  const inl = s => U.md(s || '').replace(/^<div class="md"><p>([\s\S]*)<\/p><\/div>$/, '$1'); // 單行文字不要段落間距
  function packProgress(p) {
    let done = 0, total = 0; p.lessons.forEach(l => { if (l.launch) return; total++; if ((D.les[lkey(p, l)] || {}).done) done++; });   // launch 課（直接開網頁）不算進度
    return { done, total };
  }
  function stars(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }
  function petBox() {
    const id = Store.profile.activePet;
    return id ? `<div class="lp-pet">${Store.petHTML(id, 48)}<div class="lp-say" id="lpSay"></div></div>` : '<div class="lp-pet"><div class="lp-say" id="lpSay"></div></div>';
  }
  function say(t) { const b = U.$('#lpSay'); if (!b) return; b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
  const LINES = {
    intro: ['新的一課開始囉！', '先看看這課要學什麼～'], card: ['慢慢讀，重點框起來了！', '看懂了再往下喔。', '這張很重要！'],
    recall: ['先在心裡說出答案，再點開對照。', '說得出來才算記住喔！'],
    trial: ['聽一聽，再拆開看看！', '答錯也沒關係，最後會再試一次。'],
    check: ['換你試試看！', '剛剛學的，馬上用用看。'], example: ['先自己想一下，再看下一步。', '一步一步拆開來看～'],
    practice: ['上戰場！這是題庫裡的題目。', '實戰時間到！'], recap: ['快完成了，最後整理一下重點！'],
    ok: ['答對了！好厲害！', '完全正確✨', '就是這樣！'], ng: ['沒關係，看提示再試一次。', '差一點點！'], reveal: ['這題放進複習盒了，之後再挑戰。'],
    diagram: ['先點點看每個標記，認識一下～', '看圖認位置，最後要考喔！'], interactive: ['動手玩玩看，觀察會發生什麼！', '拉拉看、按按看～'], letters: ['點一個字母聽聽看！', '慢慢點，聽發音、看由來～'], flashcards: ['先自己念，再翻面聽聽看！', '左滑會念了，右滑還不會～'], termlist: ['點位置查看各個角度。'], sheet: ['先背每個考點的判斷口訣，再做例題！', '題號點開可以直接練習～']
  };
  const imgList = v => (Array.isArray(v) ? v : v ? [v] : []);
  const imgsHTML = (v, src) => { const L = imgList(v), h = L.map(x => `<img class="lp-img" src="${U.esc(U.img(x))}" alt="" title="點圖放大">`).join(''); return (L.length > 1 ? `<div class="lp-imgs">${h}</div>` : h) + (src ? `<div class="lp-src">圖片來源：${inl(src)}</div>` : ''); };
  // 點教材圖片放大（手機上標籤太小時可以放大、左右拖動、雙指縮放）；點 ✕、背景或按 Esc 關閉
  document.addEventListener('click', e => {
    const im = e.target.closest && e.target.closest('img.lp-img');
    if (!im) return;
    const box = U.h(`<div class="img-zoom" role="dialog" aria-label="放大圖片"><button class="px-btn small img-zoom-x" aria-label="關閉">✕</button><div class="img-zoom-in"><img src="${U.esc(im.dataset.zoomSrc || im.getAttribute('src'))}" alt=""></div></div>`);
    const close = () => { box.remove(); document.removeEventListener('keydown', key, true); };
    const key = ev => { if (ev.key === 'Escape') { ev.stopPropagation(); close(); } };
    box.addEventListener('click', ev => { if (ev.target === box || ev.target.closest('.img-zoom-x') || ev.target.classList.contains('img-zoom-in')) close(); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(box);
  });

  const KIND = { single: '單選', multi: '多選（可選多個）', tf: '是非', fill: '填答', order: '排序', self: '自評', name: '寫出中文＋英文名稱' };

  /* ---------- 給 AI 助教的「目前學習頁面」（js/ai.js 的「把這頁講得更好懂」讀取） ----------
   * cur 是課程播放器的即時狀態；換頁、作答後發出 learnpage 事件，讓 AI 視窗更新按鈕。 */
  let openPage = null;   // 知識筆記「到這一頁」：{ key, i }，play() 開課後跳到那一頁（只能跳到看過的範圍）
  let cur = null;   // { p, l, st, el, boss: { c, k, n } | { end: true } | null, done, shown }
  const pageMoved = patch => { if (cur && patch) Object.assign(cur, patch); document.dispatchEvent(new Event('learnpage')); };
  // 作答後焦點移到「繼續」但不讓瀏覽器自動捲動（以前會把題目推到戰鬥條底下）；
  // 只在詳解超出畫面時才往下捲，而且題目開頭不會被頂部列和戰鬥條蓋住。
  function focusNext() {
    const nb = document.getElementById('lpNext'); if (!nb) return;
    nb.focus({ preventScroll: true });
    const body = document.getElementById('lpBody'); if (!body) return;
    const foot = document.querySelector('.lp-foot'), pin = document.getElementById('lpBattlePin'), tb = document.getElementById('topbar');
    const over = body.getBoundingClientRect().bottom - (innerHeight - (foot ? foot.offsetHeight : 0) - 8);
    if (over <= 0) return;
    const top = (tb ? tb.offsetHeight : 0) + (pin && !pin.hidden ? pin.offsetHeight : 0) + 8;
    const q = body.querySelector('.lc-q, .qbox, .qtext') || body;
    const dy = Math.min(over, q.getBoundingClientRect().top - top);
    if (dy > 4) scrollBy({ top: dy, behavior: 'smooth' });
  }
  // 閱讀模式（正文米色紙張底）：個人偏好，存在這台裝置
  const readLight = () => { try { return Realm.storage.getItem('readLight') === '1'; } catch (e) { return false; } };
  const applyRead = () => document.documentElement.classList.toggle('read-light', readLight());
  applyRead();
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-read-toggle]'); if (!b) return;
    try { Realm.storage.setItem('readLight', readLight() ? '0' : '1'); } catch (err) {}
    applyRead();
    document.querySelectorAll('[data-read-toggle]').forEach(x => { x.textContent = readLight() ? '🌙 深色' : '📖 閱讀模式'; });
  });
  const ABC = i => String.fromCharCode(65 + i);
  function checkText(c) {
    const key = c.kind === 'single' ? `${ABC(c.answer)}. ${c.choices[c.answer]}` : c.kind === 'multi' ? [].concat(c.answer).map(i => `${ABC(i)}. ${c.choices[i]}`).join('；')
      : c.kind === 'tf' ? (c.answer ? '對' : '錯') : c.kind === 'fill' ? [].concat(c.answer).join(' ／ ') : c.kind === 'order' ? c.items.join(' → ') : c.kind === 'name' ? `${c.zh[0]} ／ ${c.en[0]}` : c.answer;
    return [`題型：${KIND[c.kind]}`, `題目：${c.q}`, ...(c.kind === 'single' || c.kind === 'multi' ? c.choices.map((t, i) => `${ABC(i)}. ${t}`) : []),
      `${c.kind === 'order' ? '正確順序' : c.kind === 'self' ? '參考答案' : '正確答案'}：${key}`, c.hint ? '提示：' + c.hint : '', c.explain ? '解說：' + c.explain : ''].filter(Boolean).join('\n');
  }
  const cut = (s, n) => (s = String(s || '')).length > n ? s.slice(0, n) + '…' : s;
  const pairText = pairs => pairs.map(([a, b]) => `- ${a} → ${b}`).join('\n');
  function stepText(s, shown) {
    const L = [];
    const pt = x => typeof x === 'string' ? x : `${x.name}${x.desc ? '：' + x.desc : ''}`;
    if (s.type === 'intro') L.push(`標題：${s.title || ''}`, [].concat(s.body || '').join('\n').replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1'));
    else if (s.type === 'card') {
      L.push(`標題：${s.title}`, s.body || '');
      if ((s.keys || []).length) L.push('重點：\n' + s.keys.map(k => '- ' + k).join('\n'));
      if (s.tip) L.push('小提醒：' + s.tip);
      if (s.focus) L.push('配對：\n' + pairText(s.focus.pairs), s.focus.memory ? '記法：' + s.focus.memory : '', s.focus.trap ? '別搞混：' + s.focus.trap : '');
    } else if (s.type === 'recall') {
      L.push(`標題：${s.title}`, s.body, '遮答配對：\n' + pairText(s.pairs));
    } else if (s.type === 'example') {
      L.push(`標題：${s.title || '範例'}`, '題目：' + s.problem, ...s.steps.map((x, i) => `第 ${i + 1} 步：${x}`));
      if (s.answer) L.push('結論：' + s.answer);
      if (shown < s.steps.length) L.push(`（學生目前展開到第 ${shown} / ${s.steps.length} 步）`);
    } else if (s.type === 'interactive') {
      L.push(`標題：${s.title || '動手玩'}`, s.body || '', s.task ? '任務：' + s.task : '');
      const words = String(s.html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
      if (words) L.push('互動畫面上的文字：' + cut(words, 600));
      L.push('（這是互動動畫，AI 看不到畫面）');
    } else if (s.type === 'trial') {
      L.push(s.title,s.body,'答錯會重出，不計入存檔分數。');
    } else if (s.type === 'flashcards') {
      L.push(`標題：${s.title || '單字卡'}`, s.body || '', ...(s.cards || []).map(x => `${x.ch}｜${x.tag}｜${x.zy}｜${x.how}`));
    } else if (s.type === 'letters') {
      L.push(`標題：${s.title || '字母'}`, s.body || '', ...(s.groups || []).map(g => `【${g.name}】\n` + g.items.map(x => `${x.ch}（${[x.name, x.roman].filter(Boolean).join('，')}）：${x.desc || ''}${x.init ? '【字首和詞中念法不同】' + x.init.txt : ''}`).join('\n')));
    } else if (s.type === 'termlist') {
      L.push(`標題：${s.title || '構造清單'}`, s.body || '', ...(s.groups || []).map(g => `【${g.name}】\n` + g.items.map(x => `${x.zh}｜${x.en}${x.count != null ? `（提及 ${x.count} 次）` : ''}`).join('\n')));
    } else if (s.type === 'diagram') {
      L.push(`標題：${s.title || '看圖認識'}`, s.body || '', '圖上的標記：\n' + (s.points || []).map((x, i) => `${i + 1}. ${pt(x)}`).join('\n'));
    } else if (s.type === 'sheet') {
      L.push(`標題：${s.title || '考點整理'}`, '（整頁考點整理：考點依出題次數排，每個考點有判斷口訣、代表例題與題號；學生目前看到的部分在【畫面上目前顯示的文字】）');
    } else if (s.type === 'recap') {
      L.push('本課重點：\n' + s.points.map((x, i) => `${i + 1}. ${x}`).join('\n'));
      if ((s.flash || []).length) L.push('記憶卡：\n' + s.flash.map(f => `- ${f.front} → ${f.back}`).join('\n'));
    } else if (s.type === 'check') L.push(checkText(s));
    return L.filter(Boolean).join('\n');
  }
  /* 考點整理頁（sheet）：取畫面上看得到的考點文字（還沒作答的題目沒有答案，收起來的詳解也不算） */
  function sheetVisible(sh) {
    const top = (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 0) + ((sh.querySelector('.stick') || {}).offsetHeight || 0), bot = innerHeight;
    const parts = [...sh.querySelectorAll('.sec > h2, .hero, .tp, .sec > .lead, .mu, .misc > li')].filter(x => { const r = x.getBoundingClientRect(); return r.bottom > top && r.top < bot && r.height; });
    return parts.map(x => x.innerText.trim()).filter(Boolean).join('\n\n');
  }
  function sheetModalQ() {
    const bg = [...document.querySelectorAll('#modalRoot > .modal-bg.psheet-mdl')].pop(); if (!bg) return null;
    const rb = bg.querySelector('.result-box'); return { id: bg.dataset.sheetQ, done: !!(rb && rb.textContent.trim()) || ![...bg.querySelectorAll('button')].some(x => x.textContent.includes('只看詳解')) };
  }
  function pageImages(el) {
    return [...el.querySelectorAll('img')].filter(im => !im.closest('details:not([open]), [hidden]') && im.getClientRects().length && (im.currentSrc || im.getAttribute('src'))).map(im => ({
      src: im.currentSrc || im.src,
      label: im.alt || im.closest('.lnote-card')?.querySelector('h4')?.innerText || '本頁圖片',
      pins: [...im.parentElement.querySelectorAll(':scope > .dg-pin, :scope > .qmark')].filter(pin => pin.getClientRects().length).map(pin => ({ x: parseFloat(pin.style.left), y: parseFloat(pin.style.top), label: pin.textContent.trim() })).filter(pin => Number.isFinite(pin.x) && Number.isFinite(pin.y))
    }));
  }
  /* 回傳 { label, text, images, qid, todo, query, subj, skip }；不在課程／知識筆記裡回傳 null。
   * qid：實戰的題庫題（題目由 ai.js 附上）；todo：這題學生還沒作答；skip：檢索參考資料時略過的教材卡（頁面本身已經附上） */
  function pageCtx() {
    if (launchClose && labCtx) return labCtx;   // 正在看 3D 動畫頁（launch 課）
    if (!cur || !document.body.contains(cur.el)) {
      const el = tab === 'notes' && U.$('#learnBody');
      if (!el) return null;
      const text = cut(el.innerText, 14000);
      return { label: '知識筆記（目前篩選與展開內容）', text: '【目前的學習頁面】\n知識筆記\n' + text, images: pageImages(el), qid: null, todo: false, subj: noteSubj === 'all' ? null : noteSubj, skip: [], query: noteQ || text.slice(0, 1600) };
    }
    const { p, l, st } = cur, R = st.run || {}, n = l.steps.length;
    const sid = i => `${p.id}/${l.id}/${i}`;
    const head = [`單元：${p.title}`, `課程：${l.title}（第 ${p.lessons.indexOf(l) + 1} / ${p.lessons.length} 課）`];
    if ((l.goals || []).length) head.push('本課目標：' + l.goals.join('；'));
    const out = { qid: null, todo: false, subj: p.subject, skip: [] };
    let what, body, bg = null;
    if (cur.boss && cur.boss.c) {
      out.label = `${l.title}・課末魔王 第 ${cur.boss.k + 1} / ${cur.boss.n} 題`;
      what = '課末魔王總複習題（不給提示）'; body = checkText(cur.boss.c); out.todo = !cur.done; out.query = cur.boss.c.q;
    } else if (cur.boss || st.i >= n) {
      out.label = `${l.title}・課末`;
      const rc = l.steps.find(x => x.type === 'recap');
      what = '課程結尾'; body = rc ? stepText(rc) : ''; out.query = l.title + '\n' + (l.goals || []).join('\n');
    } else {
      const s = l.steps[st.i];
      const title = s.type === 'practice' ? s.title : s.type === 'check' ? '' : s.title;
      out.label = `${l.title}・第 ${st.i + 1} / ${n} 步 ${STEP[s.type].name}${title ? `「${title}」` : ''}`;
      what = `第 ${st.i + 1} / ${n} 步：${STEP[s.type].name}`;
      if (s.type === 'practice') {
        const pk = (R.pk || {})[st.i] || { items: [] }, it = pk.items[R.sub || 0];
        what += `「${s.title || '實戰'}」第 ${(R.sub || 0) + 1} / ${pk.items.length} 題`;
        if (it && it.q) { out.qid = it.q; body = '（題庫題，題目附在【目前在看的題目】）'; }
        else if (it) body = checkText(s.checks[it.c]);
        out.todo = !!it && !cur.done;
      } else {
        body = stepText(s, cur.shown || 0);
        if (s.type === 'check') out.todo = !cur.done;
        if (s.type === 'card' || s.type === 'recap' || s.type === 'diagram') out.skip.push(sid(st.i));
      }
      out.query = [s.title, s.q, s.problem, ...(s.keys || []), ...(s.points || []).map(x => typeof x === 'string' ? x : x.name)].filter(Boolean).join('\n') || l.title;
      // 題目頁附上前面最近的一張概念卡或範例，AI 才知道這題在考剛剛學的哪個觀念
      if (s.type === 'check' || s.type === 'practice') {
        for (let i = st.i - 1; i >= 0; i--) {
          const x = l.steps[i];
          if (x.type === 'card' || x.type === 'example') { bg = `【這題前面的${STEP[x.type].name}】\n${cut(stepText(x, Infinity), 1500)}`; out.skip.push(sid(i)); out.query += '\n' + (x.title || ''); break; }
        }
      }
    }
    out.text = `【目前的學習頁面】\n${head.join('\n')}\n目前位置：${what}\n${cut(body, 3500)}${bg ? '\n\n' + bg : ''}`;
    const sh = cur.el.querySelector('.psheet');
    if (sh) {   // 考點整理頁很長：只附目前捲到的考點；練習視窗開著時附那一題
      const vis = sheetVisible(sh); out.query = cut(vis, 1600) || out.query;
      const mq = sheetModalQ(); if (mq) { out.qid = mq.id; out.todo = !mq.done; out.label += `・題目練習 ${mq.id}`; }
      out.text += '\n\n【畫面上目前顯示的文字】\n' + cut(vis, 9000);
    } else out.text += '\n\n【畫面上目前顯示的文字】\n' + cut(cur.el.innerText, 9000);
    out.images = pageImages(cur.el);
    return out;
  }

  /* ---------- 通用檢核題（課程、實戰自編題、複習共用） ----------
   * opts: { onDone(firstOk), allowHint=true }
   */
  function renderCheck(box, c, opts = {}) {
    const allowHint = opts.allowHint !== false;
    let tries = 0, locked = false;
    box.innerHTML = `<div class="lc-q">${md(c.q)}</div>${imgList(c.img).length ? `<div class="lc-img">${imgsHTML(c.img, c.img_source)}</div>` : ''}<div class="lc-ans"></div><div class="lc-fb"></div>`;
    const ans = box.querySelector('.lc-ans'), fb = box.querySelector('.lc-fb');
    box.insertAdjacentHTML('afterbegin', `<div class="lc-kind">${KIND[c.kind]}</div>`);

    function wrong(show) {
      tries++;
      SFX.play('wrong');
      opts.onWrong && opts.onWrong();
      if (tries === 1 && c.hint && allowHint && c.kind !== 'self') {
        fb.innerHTML = `<div class="lc-hint">💡 提示：${inl(c.hint)}</div>`;
        say(U.pick(LINES.ng));
        reset && reset();
        return;
      }
      finish(false, show);
    }
    function finish(ok, show) {
      locked = true;
      show && show();
      const firstOk = ok && tries === 0;
      if (ok) SFX.play('correct');
      say(ok ? U.pick(LINES.ok) : U.pick(LINES.reveal));
      fb.innerHTML = `<div class="verdict ${ok ? 'green-t' : 'red-t'}">${ok ? (tries ? '✔ 這次答對了' : '✔ 答對了！') : '✘ 答案揭曉'}</div>` +
        (c.explain ? `<div class="lc-ex">${md(c.explain)}</div>` : '');
      revealStar();
      opts.onDone && opts.onDone(firstOk, ok);
    }
    function revealStar() {
      const ref = CHECK_REF.get(c);
      if (ref && !box.querySelector('.knowledge-answer-action')) box.insertAdjacentHTML('beforeend', `<div class="knowledge-answer-action mt">${starButton(ref)}</div>`);
    }
    let reset = null;

    if (c.kind === 'single' || c.kind === 'multi' || c.kind === 'tf') {
      const choices = c.kind === 'tf' ? ['⭕ 對', '❌ 錯'] : c.choices;
      const key = c.kind === 'tf' ? [c.answer ? 0 : 1] : c.kind === 'single' ? [c.answer] : c.answer.slice().sort();
      const picked = new Set();
      ans.innerHTML = choices.map((t, i) => `<button class="px-btn lc-opt ${c.kind === 'tf' ? 'tf' : ''}" data-i="${i}">${c.kind === 'tf' ? '' : `<b>${String.fromCharCode(65 + i)}</b>`}<span>${inl(t)}</span></button>`).join('') +
        (c.kind === 'multi' ? '<button class="px-btn gold lc-confirm">確認作答 ⏎</button>' : '');
      const btns = U.$$('.lc-opt', ans);
      const show = () => btns.forEach((b, i) => { b.disabled = true; if (key.includes(i)) b.classList.add('correct'); else if (picked.has(i)) b.classList.add('wrong'); });
      const grade = () => {
        const p = [...picked].sort((a, b) => a - b);
        if (p.length === key.length && p.every((x, i) => x === key[i])) finish(true, show);
        else wrong(show);
      };
      reset = () => { btns.forEach((b, i) => { b.classList.remove('picked'); if (picked.has(i)) b.classList.add('tried'); }); picked.clear(); };
      btns.forEach((b, i) => b.onclick = () => {
        if (locked) return;
        SFX.play('click');
        if (c.kind === 'multi') { picked.has(i) ? picked.delete(i) : picked.add(i); b.classList.toggle('picked'); return; }
        picked.clear(); picked.add(i); grade();
      });
      const cf = ans.querySelector('.lc-confirm');
      if (cf) cf.onclick = () => { if (locked) return; if (!picked.size) { U.toast('請先選擇選項'); return; } grade(); };
      box._key = e => {
        if (locked) return false;
        const k = e.key.toUpperCase();
        let i = /^[1-9]$/.test(k) ? Number(k) - 1 : /^[A-H]$/.test(k) && c.kind !== 'tf' ? k.charCodeAt(0) - 65 : -1;
        if (c.kind === 'tf' && (k === 'O' || k === 'T')) i = 0;
        if (c.kind === 'tf' && (k === 'X' || k === 'F')) i = 1;
        if (i >= 0 && btns[i]) { btns[i].click(); return true; }
        if (e.key === 'Enter' && cf) { cf.click(); return true; }
        return false;
      };
    } else if (c.kind === 'fill') {
      ans.innerHTML = `<div class="row" style="justify-content:center"><input class="px-in lc-in" placeholder="在這裡輸入答案" autocomplete="off"><button class="px-btn gold">送出 ⏎</button></div>`;
      const inp = ans.querySelector('input'), btn = ans.querySelector('button');
      const show = () => { inp.disabled = true; btn.disabled = true; fb.insertAdjacentHTML('afterbegin', `<div class="lc-key">正確答案：<b class="gold-t">${U.esc(c.answer[0])}</b></div>`); };
      const go = () => {
        if (locked) return;
        const v = inp.value;
        if (!v.trim()) { U.toast('請先輸入答案'); return; }
        if (c.answer.some(a => sameAns(v, a))) { inp.classList.add('ok'); finish(true, () => { inp.disabled = true; btn.disabled = true; }); }
        else { inp.classList.add('ng'); setTimeout(() => inp.classList.remove('ng'), 400); wrong(show); }
      };
      reset = () => { inp.select(); };
      btn.onclick = go;
      inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); go(); } };
      setTimeout(() => inp.focus(), 50);
    } else if (c.kind === 'order') {
      const order = [];
      let mix = U.shuffle(c.items.map((t, i) => i));
      if (mix.every((x, i) => x === i)) mix = mix.reverse();
      ans.innerHTML = `<div class="lc-seq"></div><div class="lc-pool">${mix.map(i => `<button class="px-btn lc-item" data-i="${i}">${inl(c.items[i])}</button>`).join('')}</div>
        <div class="row" style="justify-content:center"><button class="px-btn small lc-undo">↶ 重排</button></div>`;
      const seq = ans.querySelector('.lc-seq');
      const draw = () => { seq.innerHTML = order.length ? order.map((i, n) => `<div class="lc-seqi"><b>${n + 1}</b>${inl(c.items[i])}</div>`).join('') : '<div class="dim small-t">依序點選下面的項目</div>'; };
      const items = U.$$('.lc-item', ans);
      const show = () => { seq.innerHTML = c.items.map((t, n) => `<div class="lc-seqi ${order[n] === n ? 'good' : 'bad'}"><b>${n + 1}</b>${inl(t)}</div>`).join(''); ans.querySelector('.lc-pool').remove(); ans.querySelector('.lc-undo').remove(); };
      reset = () => { order.length = 0; items.forEach(b => { b.disabled = false; }); draw(); };
      items.forEach(b => b.onclick = () => {
        if (locked) return; SFX.play('click');
        order.push(Number(b.dataset.i)); b.disabled = true; draw();
        if (order.length === c.items.length) setTimeout(() => { if (locked || order.length !== c.items.length) return; order.every((x, i) => x === i) ? finish(true, () => { seq.querySelectorAll('.lc-seqi').forEach(x => x.classList.add('good')); ans.querySelector('.lc-pool').remove(); ans.querySelector('.lc-undo').remove(); }) : wrong(show); }, 150);
      });
      ans.querySelector('.lc-undo').onclick = () => { if (!locked) reset(); };
      draw();
    } else if (c.kind === 'name') {
      // 看圖寫名稱：中文、英文各一格；大小寫、空白、連字號、撇號不計較，c.zh／c.en 是所有可接受的寫法
      const norm = v => String(v || '').toLowerCase().normalize('NFKC').replace(/[\s\-‐–—'’`·・.,，、()（）]/g, '').replace(/^the/, '');
      const okOf = (v, list) => list.some(a => norm(a) === norm(v) || U.sameAns(v, a));
      ans.innerHTML = `<div class="lc-name"><label><span>中文</span><input class="px-in lc-in" data-k="zh" autocomplete="off" placeholder="中文名稱"></label>
        <label><span>English</span><input class="px-in lc-in" data-k="en" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="English name"></label>
        <div class="row" style="justify-content:center"><button class="px-btn small lc-giveup">看答案</button><button class="px-btn gold lc-send">送出 ⏎</button></div></div>`;
      const zi = ans.querySelector('[data-k="zh"]'), ei = ans.querySelector('[data-k="en"]'), sb = ans.querySelector('.lc-send'), gb = ans.querySelector('.lc-giveup');
      const show = () => { [zi, ei, sb, gb].forEach(x => x.disabled = true);
        ans.insertAdjacentHTML('beforeend', `<div class="lc-key">正確答案：<b class="gold-t">${U.esc(c.zh[0])}</b>　<b class="gold-t" lang="en">${U.esc(c.en[0])}</b>${c.zh.length > 1 || c.en.length > 1 ? `<div class="dim small-t">也可以寫：${U.esc([...c.zh.slice(1), ...c.en.slice(1)].join('、'))}</div>` : ''}</div>`); };
      const go = () => {
        if (locked) return;
        if (!zi.value.trim() && !ei.value.trim()) { U.toast('請先寫名稱'); return; }
        const okZ = okOf(zi.value, c.zh), okE = okOf(ei.value, c.en);
        zi.classList.toggle('ok', okZ); zi.classList.toggle('ng', !okZ); ei.classList.toggle('ok', okE); ei.classList.toggle('ng', !okE);
        if (okZ && okE) finish(true, () => { [zi, ei, sb, gb].forEach(x => x.disabled = true); });
        else { tries = Math.max(tries, c.hint ? 0 : 1); wrong(show); }
      };
      reset = () => { (zi.classList.contains('ng') ? zi : ei).select(); };
      sb.onclick = go;
      gb.onclick = () => { if (locked) return; tries = 1; finish(false, show); };
      [zi, ei].forEach(x => x.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (x === zi && !ei.value.trim()) ei.focus(); else go(); } });
      setTimeout(() => zi.focus(), 50);
    } else { // self
      ans.innerHTML = `<div class="col" style="align-items:center"><textarea class="px-in lc-ta" rows="3" placeholder="（選填）先寫下你的想法"></textarea><button class="px-btn gold">揭曉參考答案</button></div>`;
      ans.querySelector('button').onclick = () => {
        const mine = ans.querySelector('textarea').value.trim();
        ans.innerHTML = `<div class="lc-ex"><b class="gold-t">參考答案</b>${md(c.answer)}${mine ? `<p class="dim small-t">你的答案：${U.esc(mine)}</p>` : ''}</div>
          <div class="row" style="justify-content:center"><button class="px-btn green">我答對了</button><button class="px-btn red">我沒答好</button></div>`;
        const [y, n] = ans.querySelectorAll('.row button');
        revealStar();
        y.onclick = () => { ans.querySelector('.row').remove(); finish(true); };
        n.onclick = () => { ans.querySelector('.row').remove(); tries = 1; finish(false); };
      };
    }
  }
  /* ---------- 主畫面 ---------- */
  let tab = 'courses', subjF = 'all';
  const lastLesson = () => { const pk = D.last && PK[D.last.p], l = pk && pk.lessons.find(x => x.id === D.last.l); return l ? { pk, l } : null; };
  function lastInfo() { const x = lastLesson(); return x ? { pack: x.pk.title, lesson: x.l.title, p: x.pk.id, l: x.l.id } : null; }
  function screen(arg) {
    if (arg?.first && PK[arg.first]) return play(PK[arg.first],PK[arg.first].lessons[0]);
    if (arg && arg.resume && lastLesson()) { const x = lastLesson(); return play(x.pk, x.l); }
    if (arg && arg.pack && PK[arg.pack]) return packView(PK[arg.pack]);
    if (arg && arg.tab) tab = arg.tab;
    const due = dueList().length;
    scr().innerHTML = `<div class="panel learn">
      <div class="row tabs">${[['courses', '📚 課程'], ['review', `🔁 複習${due ? `（${due}）` : ''}`], ['notes', '📒 知識筆記'], ['guide', '🧭 學習節奏']].map(([k, l]) => `<button class="px-btn small ${tab === k ? 'sel' : ''}" data-tab="${k}">${l}</button>`).join('')}</div>
      <div id="learnBody" class="mt"></div></div>`;
    U.$$('[data-tab]').forEach(b => b.onclick = () => { SFX.play('click'); tab = b.dataset.tab; screen(); });
    ({ courses, review: reviewHome, notes, guide })[tab]();
  }

  const pathOf=p=>p.path||[p.title]
  const sortLabBranches=()=>{}
  let searchQ = '';
  function courses() {
    const body = U.$('#learnBody');
    if (!packs.length) {
      body.innerHTML = '<p>還沒有教材。</p><div class="row"><button class="px-btn gold" id="addPack">＋ 新增教材</button><button class="px-btn" id="tryPack">試玩範例</button></div>';
      U.$('#addPack').onclick=()=>Realm.exit('import');
      U.$('#tryPack').onclick=()=>Realm.exit('sample');
      return;
    }
    const subs = [...new Set(packs.map(p => p.subject))].filter(x => C.SUBJECTS[x]);
    if (subjF !== 'all' && !subs.includes(subjF)) subjF = 'all';
    const kw = searchQ.trim().toLowerCase();
    const list = packs.filter(p => C.SUBJECTS[p.subject] && (subjF === 'all' || p.subject === subjF) &&
      (!kw || [p.title, p.desc, p.unit, ...pathOf(p), ...p.lessons.map(l => l.title)].join(' ').toLowerCase().includes(kw)));
    // 建立樹：科目 → path 各層 → 單元
    const tree = [];
    list.forEach(p => {
      let sNode = tree.find(n => n.s === p.subject); if (!sNode) tree.push(sNode = { s: p.subject, kids: [], packs: [] });
      const pth = pathOf(p), nm = C.SUBJECTS[p.subject].name;
      let node = sNode; (pth[0] === nm || pth[0] === p.subject ? pth.slice(1) : pth).forEach(name => { let k = node.kids.find(x => x.name === name); if (!k) node.kids.push(k = { name, kids: [], packs: [] }); node = k; });
      node.packs.push(p);
    });
    sortLabBranches(tree);
    const stat = node => { let d = 0, t = 0; const walk = n => { n.packs.forEach(p => { const pr = packProgress(p); d += pr.done; t += pr.total; }); n.kids.forEach(walk); }; walk(node); return { d, t }; };
    const packCard = p => {
      const pr = packProgress(p), best = p.lessons.reduce((a, l) => a + ((D.les[lkey(p, l)] || {}).best || 0), 0);
      return `<button class="px-btn lpack" data-pack="${p.id}" style="--sc:${C.SUBJECTS[p.subject].color}">
        <b>${U.esc(p.title)}</b><small>${U.esc(p.desc || '')}</small>
        <span class="row small-t"><span class="tag">${LEVEL[p.level || 2]}</span><span class="tag">${p.lessons.length} 課・約 ${p.minutes || p.lessons.length * 12} 分</span>${p.imported ? '<span class="tag">導入</span>' : ''}<span class="grow"></span><span class="gold-t">★ ${best}/${p.lessons.length * 3}</span></span>
        <div class="bar" style="height:10px"><i style="width:${U.pct(pr.done, pr.total)}%;background:var(--green)"></i></div></button>`;
    };
    const renderNode = (n, key, depth) => {
      const st = stat(n), k = key + '/' + n.name, open = kw || (D.cfg.open[k] ?? false);
      return `<details class="ltree d${depth}" data-k="${U.esc(k)}" ${open ? 'open' : ''}><summary><span class="ltree-n">${U.esc(n.name)}</span><span class="grow"></span><span class="dim small-t">${st.d}/${st.t} 課</span><span class="ltree-bar"><i style="width:${U.pct(st.d, st.t)}%"></i></span></summary>
        <div class="ltree-in">${n.kids.map(c => renderNode(c, k, depth + 1)).join('')}${n.packs.length ? `<div class="grid g2">${n.packs.map(packCard).join('')}</div>` : ''}</div></details>`;
    };
    const last = D.last && PK[D.last.p] && PK[D.last.p].lessons.find(l => l.id === D.last.l);
    body.innerHTML = `${last ? `<div class="lcont row"><span>上次學到：<b>${U.esc(PK[D.last.p].title)}</b>・${U.esc(last.title)}</span><span class="grow"></span><button class="px-btn gold" id="lCont">繼續學習 ▶</button></div>` : ''}
      <div class="row mt">${[['all', '全部']].concat(subs.map(x => [x, C.SUBJECTS[x].name])).map(([v, l]) => `<span class="chip ${subjF === v ? 'on' : ''}" data-sf="${v}">${l}</span>`).join('')}
        <span class="grow"></span><input class="px-in" id="lSearch" placeholder="搜尋單元／課名" value="${U.esc(searchQ)}" style="width:180px"></div>
      <div class="dim small-t">${packs.length} 個單元・${packs.reduce((a, p) => a + p.lessons.length, 0)} 課</div>
      ${tree.map(sn => { const S = C.SUBJECTS[sn.s], st = stat(sn); return `<h3 class="mt ltree-subj" style="color:${S.color}">${U.esc(S.name)} <span class="dim small-t">${st.d}/${st.t} 課</span></h3>
        ${sn.kids.map(c => renderNode(c, sn.s, 0)).join('')}${sn.packs.length ? `<div class="grid g2">${sn.packs.map(packCard).join('')}</div>` : ''}`; }).join('') || '<p class="dim">找不到符合的單元。</p>'}`;
    U.$$('[data-sf]', body).forEach(c => c.onclick = () => { subjF = c.dataset.sf; SFX.play('click'); courses(); });
    U.$$('[data-pack]', body).forEach(b => b.onclick = () => { SFX.play('click'); packView(PK[b.dataset.pack]); });
    U.$$('details.ltree', body).forEach(d => d.addEventListener('toggle', e => { if (e.target !== d) return; D.cfg.open[d.dataset.k] = d.open; save(); }));
    let tmr; U.$('#lSearch').oninput = e => { clearTimeout(tmr); tmr = setTimeout(() => { searchQ = e.target.value; courses(); const i = U.$('#lSearch'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 300); };
    const lc = U.$('#lCont'); if (lc) lc.onclick = () => play(PK[D.last.p], last);
  }

  function packQids(p) {
    const ids = new Set();
    p.lessons.forEach(l => l.steps.forEach(s => { if (s.type === 'practice') { (s.qids || []).forEach(q => Store.Q[q] && ids.add(q)); if (s.pick) pickQ(s.pick, 99, p.subject).forEach(q => ids.add(q)); } }));
    return [...ids];
  }
  function packView(p) {
    const S = C.SUBJECTS[p.subject];
    const qids = packQids(p);
    scr().innerHTML = `<div class="panel learn">
      <div class="row"><button class="px-btn small" id="lBack">← 課程列表</button><span class="grow"></span><span class="tag" style="border-color:${S.color}">${U.esc(S.name)}・${pathOf(p).map(U.esc).join(' › ')}</span><span class="tag">${LEVEL[p.level || 2]}</span></div>
      <h2 class="mt">${U.esc(p.title)}</h2>
      ${p.desc ? `<p>${U.esc(p.desc)}</p>` : ''}
      ${p.source ? `<p class="dim small-t">資料來源：${U.esc(p.source)}</p>` : ''}
      <div class="col mt">${p.lessons.map((l, i) => {
        const st = D.les[lkey(p, l)] || {};
        if (l.launch) return `<div class="lles lles-launch ${st.done ? 'done' : ''}">
          <div class="lles-n">⚡</div>
          <div class="grow"><b>${U.esc(l.title)}</b>
            <div class="dim small-t">${(l.goals || []).length ? '🎯 ' + l.goals.map(U.esc).join('；') : '點一下直接打開' + (l.launchTag ? '這一頁' : '互動動畫頁')}</div></div>
          <div class="col" style="align-items:flex-end;gap:6px">${st.done ? '<span class="gold-t">已看過</span>' : `<span class="tag">${U.esc(l.launchTag || '3D 動畫')}</span>`}
            <div class="row"><button class="px-btn gold" data-play="${i}">打開 ▶</button></div></div></div>`;
        const inProg = st.i > 0 && st.i < l.steps.length;
        const state = inProg ? `<span class="tag">進行中 ${st.i}/${l.steps.length}</span>` : st.done ? `<span class="gold-t">${st.rank ? `<i class="lrank r-${st.rank}">${st.rank}</i>` : ''}${stars(st.best || 0)}</span>` : '<span class="tag">未開始</span>';
        return `<div class="lles ${st.done ? 'done' : ''}">
          <div class="lles-n">${i + 1 - p.lessons.slice(0, i).filter(x => x.launch).length}</div>
          <div class="grow"><b>${U.esc(l.title)}</b>
            <div class="lpips small">${l.steps.map(s => `<i class="t-${s.type}" title="${STEP[s.type].name}"></i>`).join('')}</div>
            ${(l.goals || []).length ? `<div class="dim small-t">🎯 ${l.goals.map(U.esc).join('；')}</div>` : ''}</div>
          <div class="col" style="align-items:flex-end;gap:6px">${state}
            <div class="row">${inProg ? `<button class="px-btn small" data-restart="${i}">從頭</button>` : ''}<button class="px-btn ${st.done ? '' : 'gold'}" data-play="${i}">${inProg ? '繼續 ▶' : st.done ? '重溫' : '開始 ▶'}</button></div></div></div>`;
      }).join('')}</div>
      ${qids.length ? `<hr class="px"><div class="row"><span>⚔ 這個單元連結了 <b class="gold-t">${qids.length}</b> 題題庫題目</span><span class="grow"></span><button class="px-btn purple" id="lRun">帶著這些題目去遠征</button></div>` : ''}
    </div>`;
    U.$('#lBack').onclick = () => { SFX.play('click'); tab = 'courses'; screen(); };
    U.$$('[data-play]').forEach(b => b.onclick = () => { SFX.play('click'); play(p, p.lessons[+b.dataset.play]); });
    U.$$('[data-restart]').forEach(b => b.onclick = () => { SFX.play('click'); play(p, p.lessons[+b.dataset.restart], true); });
    const rb = U.$('#lRun');
    if (rb) rb.onclick = () => Screens.startRun({ mode: 'list', title: `學以致用：${p.title}`, ids: qids, types: ['single', 'multi', 'fill', 'open'], count: qids.length });
  }

  /* 依關鍵字從題庫抽題：比對考點 tag 與詳解，優先沒做過的 */
  /* 「承上題／同上題」要接著前一題才看得懂，學習模式是單題抽出來的，所以不出這種題（遠征照常） */
  const FOLLOW_RE = /^\s*(【[^】]*】\s*)?(承上|承前|續上|接上|同上|延續上)/;
  const followUp = id => { const q = Store.Q[id]; return !!q && FOLLOW_RE.test(q.stem || ''); };
  function pickQ(pick, n, subj) {
    const words = (pick.match || []).map(w => w.toLowerCase());
    let pool = Store.filter({ subjects: pick.subjects || (subj ? [subj] : []), exams: pick.exams, ids: pick.ids, types: pick.types || ['single', 'multi', 'fill'] })
      .filter(q => q.type !== 'open' && !followUp(q.id) && words.some(w => (q.tag || '').toLowerCase().includes(w) || (pick.inEx !== false && (q.ex || '').toLowerCase().includes(w))));
    const fresh = pool.filter(q => !Store.qs[q.id]?.a), old = pool.filter(q => Store.qs[q.id]?.a);
    return U.shuffle(fresh).concat(U.shuffle(old)).slice(0, n).map(q => q.id);
  }

  function practiceItems(step, subject) {
    const ids = (step.qids || []).filter(q => Store.Q[q] && !followUp(q));
    if (step.pick) ids.push(...pickQ(step.pick, step.pick.n || 2, subject).filter(q => !ids.includes(q)));
    return ids.map(q => ({ q })).concat((step.checks || []).map((_, c) => ({ c })));
  }

  function drawLessonPractice(pack, lesson, run, limit) {
    const pools = new Map(), seen = new Set();
    lesson.steps.forEach((step, i) => {
      if (step.type !== 'practice') return;
      const items = practiceItems(step, pack.subject).filter(item => {
        if (!item.q) return true;
        if (seen.has(item.q)) return false;
        seen.add(item.q);
        return true;
      });
      pools.set(i, items);
    });
    const selected = new Set(U.pickN([...pools.values()].flat(), limit));
    for (const [i, items] of pools) run.pk[i] = { items: items.filter(item => selected.has(item)) };
    run.practiceDrawn = true;
  }

  /* ---------- 課程播放器 ---------- */
  let ctl = null, keyH = null, unpinBattle = null, refreshBattlePin = null;
  function cleanupQ() { if (ctl) { ctl.destroy(); ctl = null; } } // 只拆題目（QV 的鍵盤監聽）
  function cleanup() {
    cleanupQ();
    if (launchClose && !launchParked) launchClose();   // 從外框按「設定」暫時離開時保留外框（回來還在原位置）
    if (unpinBattle) { unpinBattle(); unpinBattle = null; refreshBattlePin = null; }
    if (keyH) { document.removeEventListener('keydown', keyH); keyH = null; }
    if (cur) { cur = null; pageMoved(); }
  }
  function pinBattle() {
    const wrap = U.$('#lpBattlePin'), anchor = U.$('#lpBattleAnchor'), spacer = U.$('#lpBattleSpacer'), stage = U.$('#lbStage'), topbar = U.$('#topbar');
    // 手機／平板捲動時不能每一格都改動 sticky 元素（以前每格都先拿掉 compact 量高度再加回去，
    // iOS／Android 的慣性捲動會因此抽搐）。現在只在「狀態真的改變」或「寬度改變」時才寫入 DOM。
    let frame = 0, fullH = 0, width = innerWidth, curTop = -1, needMeasure = true;
    const measure = () => {
      const on = wrap.classList.contains('compact');
      if (on) wrap.classList.remove('compact');
      fullH = wrap.offsetHeight;
      if (on) { wrap.classList.add('compact'); spacer.style.height = `${fullH - wrap.offsetHeight}px`; }
      needMeasure = false;
    };
    const update = () => {
      frame = 0;
      if (!wrap.isConnected) return;
      const visible = stage.style.display !== 'none';
      if (wrap.hidden === visible) { wrap.hidden = !visible; needMeasure = true; }
      if (!visible) { if (wrap.classList.contains('compact')) wrap.classList.remove('compact'); spacer.style.height = '0px'; return; }
      const top = topbar ? Math.round(topbar.getBoundingClientRect().height) : 0;
      if (top !== curTop) { curTop = top; wrap.style.top = `${top}px`; }
      if (needMeasure) measure();
      const on = wrap.classList.contains('compact');
      const start = anchor.getBoundingClientRect().top + scrollY;
      // 進入／離開用不同門檻（相差 60px），慣性回彈時不會來回切換
      const onAt = Math.max(40, start - top + 30), offAt = Math.max(8, onAt - 60);
      const compact = on ? scrollY > offAt : scrollY > onAt;
      if (compact === on) return;
      wrap.classList.toggle('compact', compact);
      spacer.style.height = compact ? `${fullH - wrap.offsetHeight}px` : '0px';
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    // 手機網址列收合只改變高度；寬度改變才需要重新量戰鬥條高度
    const onResize = () => { if (innerWidth !== width) { width = innerWidth; needMeasure = true; } schedule(); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', onResize);
    const ro = window.ResizeObserver && topbar ? new ResizeObserver(schedule) : null;
    if (ro) ro.observe(topbar);
    refreshBattlePin = schedule; // 戰鬥條高度由 CSS 固定，出招重畫不必重量
    unpinBattle = () => {
      window.removeEventListener('scroll', schedule); window.removeEventListener('resize', onResize);
      if (ro) ro.disconnect(); if (frame) cancelAnimationFrame(frame);
    };
    update();
  }
  const launchClose=null,labCtx=null,launchParked=false
  function play(p, l, restart) {
    if (l.launch) return;
    if (launchClose) launchClose();   // 外框暫時藏著（去設定）時改上別的課：外框一起關掉
    cleanup();
    const key = lkey(p, l);
    const sheetOnly = l.steps.length > 0 && l.steps.every(s => s.type === 'sheet');
    const calm = p.calm || sheetOnly;   // calm 單元（例如韓文字母）、只有考點整理頁的課不顯示戰鬥條
    const BON = () => D.cfg.battle && !calm;
    const st = D.les[key] || (D.les[key] = { i: 0, done: 0, best: 0 });
    if (restart || !st.run || st.i >= l.steps.length) { st.i = 0; st.run = { ok: 0, n: 0, sub: 0, pk: {}, t0: Date.now() }; }
    D.last = { p: p.id, l: l.id };
    save();
    const S = C.SUBJECTS[p.subject];
    scr().innerHTML = `<div class="panel learn lp" data-pack="${U.esc(p.id)}" data-lesson="${U.esc(l.id)}"${p.style === 'novel' ? ' data-style="novel"' : ''} style="--sc:${S.color}">
      <div class="row lp-head"><button class="px-btn small" id="lpExit" title="進度會自動保存">✕ 離開</button>
        <div class="grow lp-title"><small>${U.esc(p.title)}</small><b>${U.esc(l.title)}</b></div>
        <button class="px-btn small" id="lpBattle"${calm ? ' hidden' : ''} title="戰鬥模式：答對攻擊、答錯被反擊（不影響學習進度）">${BON() ? '⚔ 戰鬥中' : '🕊 平靜模式'}</button><button class="px-btn small" data-read-toggle title="閱讀模式：正文改成米色紙張底，長時間閱讀比較舒服">${readLight() ? '🌙 深色' : '📖 閱讀模式'}</button><span class="lp-cnt" id="lpCnt"></span></div>
      <div id="lpBattleAnchor" aria-hidden="true"></div>
      <div class="lp-battle-pin" id="lpBattlePin"><div class="lb" id="lbStage" style="--sc:${S.color}"></div></div>
      <div id="lpBattleSpacer" aria-hidden="true"></div>
      <div class="lpips" id="lpPips">${l.steps.map((s, i) => `<i class="t-${s.type}" data-i="${i}" data-tip="${i + 1}. ${STEP[s.type].name}"></i>`).join('')}</div>
      <div class="lp-body" id="lpBody"></div>
      <div class="lp-foot">${petBox()}<span class="grow"></span><button class="px-btn lp-prev" id="lpPrev" hidden title="回上一頁（看過的頁面可以點上方色條直接跳）" aria-label="上一頁"><span class="lp-prev-ic">‹</span><span class="lp-prev-tx">上一頁</span></button><span class="lp-keyhint">Enter ↵ 繼續</span><button class="px-btn gold big" id="lpNext" disabled>繼續 ▶</button></div></div>`;
    U.$('#lpExit').onclick = () => { SFX.play('click'); cleanup(); save(); packView(p); };
    cur = { p, l, st, el: U.$('#lpBody'), boss: null, done: false, shown: 0 };
    cur.el.dataset.glossary=JSON.stringify([p.id,l.id]);
    const next = U.$('#lpNext');
    keyH = e => {
      if (document.querySelector('.modal-bg') || !document.body.contains(next)) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target.closest('[data-knowledge-star]')) return;
      if (sheetOnly || e.target.closest('.psheet')) return;   // 考點整理課整課不攔快捷鍵（空白鍵照常捲動；焦點在按鈕上才照原生行為按下）
      const body = U.$('#lpBody');
      if (body && body._key && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA' && body._key(e)) { e.preventDefault(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && !next.disabled && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); next.click(); }
    };
    document.addEventListener('keydown', keyH);
    const R = st.run;
    const practiceLimit = l.practiceLimit ?? p.practiceLimit;
    const cappedPractice = Number.isInteger(practiceLimit) && practiceLimit > 0;
    /* 回上一頁／跳頁：R.far＝目前做到的最遠一步。回到看過的頁面是「回顧」：可以重看、重答，但不計分、不打怪、不進複習盒；
     * 回到最遠那一步時，實戰會接著原本做到的那一題（R.farSub）。 */
    R.far = Math.max(R.far || 0, st.i);
    let inBoss = false;
    const prev = U.$('#lpPrev');
    function goTo(i) {
      if (inBoss || i < 0 || (!st.done && i > R.far) || i === st.i || i >= l.steps.length) return;
      if (st.i === R.far) R.farSub = R.sub;
      if (st.done) R.jumpReview = true;
      st.i = i; R.sub = i === R.far ? (R.farSub || 0) : 0; save(); SFX.play('click'); step();
    }
    function advance() {
      if (st.i === R.far) R.farSub = 0;
      st.i++;
      if (st.i > R.far) { R.far = st.i; R.farSub = 0; }
      R.sub = st.i === R.far ? (R.farSub || 0) : 0;
      save(); if (st.i >= l.steps.length) bossOrFinish(); else step();
    }
    prev.onclick = () => goTo(st.i - 1);
    U.$$('#lpPips i').forEach(x => x.onclick = () => goTo(+x.dataset.i));
    // 手機／平板：在正文上左滑＝繼續、右滑＝上一頁。圖、互動、表格、輸入框等本身可拖曳或可橫向捲動的地方不觸發。
    {
      const bodyEl = U.$('#lpBody'); let sx = 0, sy = 0, st0 = 0, ok = false;
      const NOSWIPE = '.img-zoom, .dg, .lp-diagram, iframe, canvas, svg, table, pre, input, textarea, select, .lc-seq, .lc-pool, .lp-imgs, [data-noswipe]';
      const scrollsX = el => { for (let n = el; n && n !== bodyEl; n = n.parentElement) if (n.scrollWidth > n.clientWidth + 2 && /(auto|scroll)/.test(getComputedStyle(n).overflowX)) return true; return false; };
      bodyEl.addEventListener('touchstart', e => {
        const t = e.touches[0]; ok = e.touches.length === 1 && !e.target.closest(NOSWIPE) && !scrollsX(e.target);
        sx = t.clientX; sy = t.clientY; st0 = Date.now();
      }, { passive: true });
      bodyEl.addEventListener('touchend', e => {
        if (!ok) return; ok = false;
        const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
        if (Date.now() - st0 > 700 || Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.5) return;
        if (window.getSelection && String(window.getSelection())) return;
        if (dx < 0 && !next.disabled) next.click();
        else if (dx > 0 && !prev.hidden) prev.click();
      }, { passive: true });
    }
    const ready = (label) => { next.disabled = false; if (label) next.textContent = label; };
    const tally = (firstOk) => { R.n++; if (firstOk) R.ok++; D.stat.checks++; if (firstOk) D.stat.right++; battleItem(firstOk); save(); };

    /* ===== 學習戰鬥：每段（概念卡＋它的檢核題）一隻怪物；課末魔王 =====
     * 回饋設計：答對用和遠征相同的職業招式特效；第一次就答對累積連擊（傷害加成、音高上升、每 4 連擊夥伴追擊、每 5 連擊 +⚡）；
     * 讀概念卡／玩互動累積 ⚡，集滿 3 點由玩家決定何時放「必殺技」；怪物有特性與意圖（蓄力／硬殼／寶藏怪會逃跑）；
     * 連擊打得快會提早打倒怪物 → 本段還有題目就出現增援，整段零失誤清場掉寶箱；魔王半血進入第二階段；課末給 S／A／B／C 評等。
     * 倒下不影響學習進度（夥伴扶起、連擊歸零、評等最高 B）。 */
    const BOUND = ['intro', 'card', 'example', 'interactive', 'practice', 'recap'];
    const segOf = [], segItems = [];
    l.steps.forEach((x, i) => {
      if (i === 0 || BOUND.includes(x.type)) segItems.push(0);
      segOf[i] = segItems.length - 1;
      const k = segItems.length - 1;
      if (x.type === 'check') segItems[k] += 1;
      if (x.type === 'diagram' && x.mode !== 'explore') segItems[k] += Math.min(5, (x.points || []).length);
      if (x.type === 'practice') segItems[k] += (x.qids || []).length + (x.checks || []).length + (x.pick ? (x.pick.n || 2) : 0);
    });
    R.bt = Object.assign({ hp: 5, max: 5, en: 0, seg: -1, mon: null, kills: 0, falls: 0, gems: 0, seen: [], combo: 0, maxCombo: 0, segUsed: 0, segWrong: 0, chests: 0, ults: 0, shield: 0 }, R.bt || {});
    const B = R.bt;
    const lb = U.$('#lbStage');
    const lvIdx = p.lessons.indexOf(l);
    const clsId = Store.profile.activeClass || 'knight';
    const ULT = {
      knight: { name: '聖劍・守護', dmg: () => 35, desc: '造成 35 傷害，並擋下下一次反擊' },
      mage: { name: '隕星術', dmg: () => 45, desc: '造成 45 傷害' },
      ranger: { name: '流星三連', dmg: () => 36, desc: '造成 36 傷害，連擊 +2' },
      cleric: { name: '聖光審判', dmg: () => 30, desc: '造成 30 傷害，回復 2 ❤' },
      berserker: { name: '血怒斬', dmg: () => 25 + (B.max - B.hp) * 8, desc: '造成 25＋每失去 1 ❤ 再 +8 的傷害' },
      assassin: { name: '千影斷空', dmg: () => 38 + (B.combo >= 3 ? 12 : 0), desc: '造成 38 傷害，達到 3 連擊時提高至 50' },
      monk: { name: '真氣・破山', dmg: () => 32, desc: '造成 32 傷害，回復 1 ❤ 並擋下下一次反擊' },
      bard: { name: '星海安可曲', dmg: () => 32, desc: '造成 32 傷害，回復 1 ❤ 並保留 1 點能量' }
    }[clsId] || { name: '必殺技', dmg: () => 35, desc: '造成 35 傷害' };
    const classBattleHint = {
      assassin: '伏擊：第一次答對攻擊滿血敵人，傷害 +35%；答錯時有 5% 機率閃避。',
      monk: '調息：每 3 連擊獲得一次格擋，不累積；必殺技回復 1 ❤ 並格擋一次。',
      bard: '和弦：對目前敵人每第一次答對 4 題，該題傷害 +30% 並回復 1 ❤。'
    }[clsId] || '';
    const TRAIT = {
      charge: { name: '蓄力', desc: '每答 2 題蓄力一次：蓄力時答錯受 2 點傷害；答對則「破防」傷害 ×1.5' },
      shell: { name: '硬殼', desc: '硬殼在時普通攻擊只有 6 成傷害；暴擊或必殺技可以打碎硬殼' },
      treasure: { name: '寶藏怪', desc: '幾題後就會逃走！趕快打倒牠拿 3 魂晶' }
    };
    const monAt = () => { const m = B.boss || B.mon; return m && m.hp > 0 ? m : null; };

    function newMon(elite, items) {
      const tier = U.clamp((p.level || 2) - 1 + Math.floor(lvIdx / 2) + (elite ? 1 : 0), 0, 4);
      const pool = C.MONSTERS.filter(m => !m.secret && m.tier <= tier && m.tier >= tier - 1);
      const m = U.pick(pool.length ? pool : C.MONSTERS.filter(x => !x.secret));
      const hp = Math.max(10, items * 10);
      const treasure = !elite && items >= 2 && Math.random() < 0.12;
      const trait = treasure ? 'treasure' : elite ? U.pick(['charge', 'shell']) : U.pick([null, null, 'charge', 'shell']);
      return {
        id: m.id, name: treasure ? '✨寶藏' + m.name : (elite ? '【精英】' : '') + U.pick(C.monPrefix(p.subject)) + m.name,
        tile: m.tile, filter: treasure ? 'sepia(1) saturate(4) hue-rotate(5deg) brightness(1.15)' : (m.filter || U.pick(C.VARIANT)), fx: m.fx,
        hp, max: hp, elite: !!elite, trait, shell: trait === 'shell', charged: false, cnt: 0, left: treasure ? Math.max(2, Math.min(4, items)) : 0
      };
    }

    /* ---------- 畫面：場景只在換主題時重畫；勇者只建一次（出招動畫才不會被打斷）；怪物區與 HUD 分開更新 ---------- */
    function drawBattle() {
      lb.style.display = BON() ? '' : 'none';
      if (refreshBattlePin) refreshBattlePin();
      U.$('#lpBattle').textContent = BON() ? '⚔ 戰鬥中' : '🕊 平靜模式';
      if (!BON()) return;
      const th = B.boss ? FX.THEMES[lvIdx % 2 ? 5 : 4] : FX.THEMES[[2, 1, 3, 0][Math.max(0, lvIdx) % 4]];
      let sc = lb.querySelector('.lb-scene');
      if (!sc || sc.dataset.th !== th.id) {
        if (sc) sc.remove();
        sc = U.h(`<div class="lb-scene theme-${th.id}" data-th="${th.id}">${FX.stageBG(null, th, false)}</div>`);
        lb.insertBefore(sc, lb.firstChild);
      }
      if (!lb.querySelector('.lb-fg')) {
        const pet = Store.profile.activePet;
        lb.appendChild(U.h(`<div class="lb-fg">
          <div class="lb-hud"><span class="lb-hp" id="lbHp"></span><span class="lb-en" id="lbEn" title="知識能量：讀概念卡、玩互動、每 5 連擊各 +1；集滿 3 點可以放必殺技"></span></div>
          <button class="lb-ult" id="lbUlt" title="${U.esc(ULT.name)}：${U.esc(ULT.desc)}">⚡ 必殺技</button>
          <div class="lb-combo" id="lbCombo"></div>
          <div class="lb-hero" id="lbHero" title="${U.esc(classBattleHint)}"><span class="lb-hbody" id="lbHeroBody"><i class="shadow"></i>${SP.tile(Store.heroTile(), 150, 'anim-bob')}</span>${pet ? `<span class="lb-pet" id="lbPet">${Store.petHTML(pet, 54)}</span>` : ''}</div>
          <div id="lbMonWrap"></div></div>`));
        U.$('#lbUlt').onclick = ult;
      }
      hud(); drawMon();
    }
    function hud() {
      const hp = U.$('#lbHp'); if (!hp) return;
      hp.innerHTML = `${'❤'.repeat(Math.max(0, B.hp))}<i>${'❤'.repeat(Math.max(0, B.max - B.hp))}</i>${B.shield ? ' 🛡' : ''}`;
      U.$('#lbEn').innerHTML = `${'⚡'.repeat(B.en)}<i>${'⚡'.repeat(3 - B.en)}</i>`;
      const u = U.$('#lbUlt'); u.classList.toggle('ready', B.en >= 3 && !!monAt()); u.disabled = !(B.en >= 3 && monAt());
      const cb = U.$('#lbCombo');
      [['on', B.combo >= 2], ['t1', B.combo >= 3 && B.combo < 6], ['t2', B.combo >= 6 && B.combo < 10], ['t3', B.combo >= 10]].forEach(([c, v]) => cb.classList.toggle(c, v));
      cb.innerHTML = B.combo >= 2 ? `<b>${B.combo}</b><small>連擊</small><em>×${(1 + 0.15 * Math.min(B.combo - 1, 8)).toFixed(2)}</em>` : '';
    }
    function intentOf(m) {
      if (B.boss && m.enraged) return '<span class="lb-int red">🔥 暴怒：每題都在蓄力</span>';
      if (m.charged) return '<span class="lb-int red">⚡ 蓄力中！答對可破防</span>';
      if (m.trait === 'shell' && m.shell) return '<span class="lb-int">🛡 硬殼</span>';
      if (m.trait === 'treasure') return `<span class="lb-int gold">💰 ${m.left} 題後逃走</span>`;
      if (m.trait === 'charge') return `<span class="lb-int">⏳ 再 ${2 - (m.cnt % 2)} 題蓄力</span>`;
      return '';
    }
    function drawMon() {
      const w = U.$('#lbMonWrap'); if (!w) return;
      const m = monAt();
      if (m) {
        const key = m.name + '|' + m.max;
        if (w.dataset.k !== key || !U.$('#lbMon')) {
          w.dataset.k = key;
          w.innerHTML = `<div class="lb-mon ${B.boss ? 'boss' : ''} ${m.trait ? 'tr-' + m.trait : ''}" id="lbMon" ${m.trait ? `title="${U.esc(TRAIT[m.trait].name)}：${U.esc(TRAIT[m.trait].desc)}"` : ''}>
            <div class="lb-intent" id="lbInt"></div><div class="lb-mname">${U.esc(m.name)}</div><div class="bar lb-mbar"><i id="lbMbar"></i></div>
            <span class="lb-mbody" id="lbMonBody"><i class="shadow"></i>${SP.icon(m.tile, B.boss ? 136 : m.elite ? 112 : 96, 'anim-bob', `filter:${m.filter};transform:scaleX(-1)`)}</span></div>`;
          const el = U.$('#lbMon'); el.classList.add('anim-pop');
        }
        U.$('#lbMbar').style.width = U.pct(m.hp, m.max) + '%';
        U.$('#lbInt').innerHTML = intentOf(m);
        U.$('#lbMon').classList.toggle('charged', !!(m.charged || m.enraged));
      } else if (B.chest) {
        if (w.dataset.k !== 'chest') {
          w.dataset.k = 'chest';
          w.innerHTML = `<button class="lb-chest" id="lbChest" title="完美清場的寶箱，點開它！"><span class="lb-mname gold-t">完美清場！</span>${SP.icon(C.NODES.treasure.icon, 64, 'anim-bob')}</button>`;
          U.$('#lbChest').onclick = openChest;
        }
      } else {
        w.dataset.k = 'empty';
        w.innerHTML = `<div class="lb-mon empty small-t dim">${B.kills ? `已擊敗 ${B.kills} 隻` : '四周很安靜…'}</div>`;
      }
      hud();
    }
    function fxText(where, text, cls) {
      const el = U.$(where === 'mon' ? '#lbMonBody' : where === 'pet' ? '#lbPet' : '#lbHeroBody'); if (!el) return;
      const a = lb.getBoundingClientRect(), b = el.getBoundingClientRect();
      const d = U.h(`<div class="dmg ${cls || ''}" style="left:${b.left - a.left + b.width / 2 - 24}px;top:${Math.max(4, b.top - a.top + 4)}px">${text}</div>`);
      lb.appendChild(d); setTimeout(() => d.remove(), 1000);
    }
    function banner(text, cls) {
      const d = U.h(`<div class="lb-banner ${cls || ''}">${text}</div>`);
      lb.appendChild(d); setTimeout(() => d.remove(), 1300);
    }
    const anim = (sel, c) => { const el = U.$(sel); if (el) { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); } };
    function gemFly(n) {
      const from = U.$('#lbMonBody') || U.$('#lbChest'); if (!from) return;
      const a = lb.getBoundingClientRect(), b = from.getBoundingClientRect();
      const x = b.left - a.left + b.width / 2, y = b.top - a.top + b.height / 2;   // 從怪物身上噴出，飛向左上角的 HUD
      for (let i = 0; i < Math.min(n, 6); i++) {
        const g = U.h(`<i class="lb-gem" style="left:${x}px;top:${y}px;--dx:${U.rnd(-40, 40)}px;--tx:${30 - x}px;--ty:${14 - y}px;animation-delay:${i * 90}ms"></i>`);
        lb.appendChild(g); setTimeout(() => g.remove(), 1100 + i * 90);
      }
      setTimeout(() => SFX.play('coin'), 350);
    }

    function enterSeg() {
      if (!BON()) return;
      const k = segOf[st.i];
      if (B.seg === k) return drawBattle();
      if (B.chest) collectChest(true);
      const m = B.mon;
      if (m && m.hp > 0) say(m.trait === 'treasure' ? `${m.name} 帶著寶藏溜走了…` : `${m.name} 趁機溜走了…`);
      B.seg = k; B.mon = null; B.segUsed = 0; B.segWrong = 0;
      const t = l.steps[st.i].type;
      if (segItems[k] > 0 && t !== 'practice') {
        B.mon = newMon(false, segItems[k]);
        const mm = B.mon;
        setTimeout(() => say(mm.trait === 'treasure' ? `是寶藏怪 ${mm.name}！${mm.left} 題內打倒牠！` : mm.trait ? `前方出現了 ${mm.name}（${TRAIT[mm.trait].name}）！` : `前方出現了 ${mm.name}！讀懂觀念再迎戰！`), 400);
      }
      save(); drawBattle();
    }
    function addEnergy(n, why) {
      if (B.en >= 3) return;
      B.en = Math.min(3, B.en + n); anim('#lbHeroBody', 'anim-cast'); fxText('hero', `⚡+${n}${why ? ' ' + why : ''}`, 'heal');
      if (B.en >= 3) { SFX.play('skill'); setTimeout(() => say(`⚡ 能量滿了！可以放「${ULT.name}」！`), 300); }
      hud();
    }
    function gainEnergy() {
      if (!BON() || B.seen.includes(st.i)) return;
      B.seen.push(st.i); addEnergy(1); save();
    }
    /* 每一題結束（第一次作答的結果確定後）：記錄本段用掉的題數，怪物意圖前進一格 */
    function battleItem(firstOk) {
      if (!BON()) return;
      B.segUsed++; if (!firstOk) B.segWrong++;
      setTimeout(tickMon, 0);   // 等這一題的攻擊／反擊結算完再前進
    }
    function tickMon() {
      const m = monAt(); if (!m) return;
      if (B.boss) { if (m.enraged && !m.charged) { m.charged = true; } drawMon(); return save(); }
      m.cnt++;
      if (m.trait === 'charge' && !m.charged && m.cnt % 2 === 0) { m.charged = true; setTimeout(() => { SFX.play('skill'); fxText('mon', '⚡蓄力', 'crit'); }, 900); }
      if (m.trait === 'treasure' && --m.left <= 0) {
        setTimeout(() => { if (m.hp <= 0 || B.mon !== m) return; anim('#lbMon', 'anim-flee'); say(`${m.name} 帶著寶藏逃走了！下次要打快一點！`); SFX.play('miss'); m.hp = 0; m.fled = true; save(); setTimeout(() => afterKill(m), 600); }, 900);
      }
      setTimeout(drawMon, 950); save();
    }

    /* ---------- 攻擊 ---------- */
    function onRightHit(firstOk) {
      const m = monAt(); if (!BON() || !m) return;
      if (firstOk) { B.combo++; B.maxCombo = Math.max(B.maxCombo, B.combo); }
      if (firstOk && B.combo % 5 === 0) window.PFX?.play('spark', {at:'hero', zoom:1.5});
      const mult = firstOk ? 1 + 0.15 * Math.min(B.combo - 1, 8) : 1;
      const crit = firstOk && Math.random() < 0.08 + 0.03 * Math.min(B.combo, 8) + (clsId === 'ranger' ? 0.1 : clsId === 'assassin' ? 0.08 : 0);
      let dmg = (firstOk ? 10 : 5) * mult * (crit ? 1.6 : 1), tags = [];
      if (firstOk && clsId === 'assassin' && m.hp === m.max) { dmg *= 1.35; tags.push('伏擊！'); }
      if (firstOk && clsId === 'monk' && B.combo % 3 === 0 && !B.shield) { B.shield = 1; tags.push('調息・護體'); }
      if (firstOk && clsId === 'bard') {
        m.songN = (m.songN || 0) + 1;
        if (m.songN % 4 === 0) { dmg *= 1.3; const healed = B.hp < B.max; B.hp = Math.min(B.max, B.hp + 1); tags.push(healed ? '和弦・+1❤' : '和弦！'); }
      }
      if (m.charged && firstOk) { dmg *= 1.5; m.charged = false; tags.push('破防！'); }
      if (m.shell) { if (crit) { m.shell = false; tags.push('殼碎了！'); } else dmg *= 0.6; }
      dmg = Math.max(1, Math.round(dmg));
      const before = m.hp;
      m.hp = Math.max(0, m.hp - dmg);
      const afterMain = m.hp;
      const petHit = firstOk && B.combo >= 4 && B.combo % 4 === 0 && m.hp > 0 && !!U.$('#lbPet');
      if (petHit) m.hp = Math.max(0, m.hp - 6);
      const rage = enrage(m);
      const killed = m.hp <= 0, overkill = killed && (crit || dmg - before >= 8);
      if (firstOk && B.combo % 5 === 0) setTimeout(() => addEnergy(1, `${B.combo}連擊`), 700);
      save();
      // 震動在作答當下就送出（iPhone／iPad 的觸覺要在點擊當下觸發才有效）；強弱：普通 < 連擊 < 破防／打倒 < 暴擊
      HAPTIC.buzz(crit ? [70, 30, 70, 30, 140] : killed ? [40, 40, 100] : tags.length ? [60, 30, 60] : B.combo >= 5 ? [35, 30, 35] : B.combo >= 2 ? 30 : 18);
      FX.impact(crit ? 'crit' : killed || tags.length ? 'kill' : B.combo >= 2 ? 'combo' : 'hit', { buzz: false });   // 點下去的瞬間就有打擊感（定格＋閃光＋低頻）
      // 演出（狀態已經算好，下面只負責畫面）
      hud();
      if (firstOk && B.combo >= 2) { SFX.combo(B.combo); anim('#lbCombo', 'pop'); }
      (async () => {
        await FX.attack(clsId, { crit: false });
        if (crit) { lb.classList.add('hitstop'); await FX.critical(clsId); lb.classList.remove('hitstop'); }
        anim('#lbMonBody', 'anim-hurt'); anim('#lbMon', 'flash-w');
        fxText('mon', (crit ? '暴擊 ' : '') + '-' + dmg, crit ? 'crit' : '');
        tags.forEach((t, i) => setTimeout(() => banner(t, 'gold'), i * 250));
        if (U.$('#lbMbar')) U.$('#lbMbar').style.width = U.pct(afterMain, m.max) + '%';
        if (petHit) {
          await U.sleep(260); anim('#lbPet', 'anim-lunge'); SFX.play('pet');
          await U.sleep(180); anim('#lbMonBody', 'anim-hurt'); fxText('mon', '夥伴追擊 -6', 'heal');
        }
        if (rage) rageFx();
        if (killed) kill(m, overkill); else drawMon();
      })();
    }
    function onWrongHit() {
      const m = monAt(); if (!BON() || !m) return;
      const lost = B.combo;
      B.combo = 0;
      let dmg = m.charged ? 2 : 1; const wasCharged = m.charged; m.charged = false;
      const dodged = clsId === 'assassin' && Math.random() < 0.05;
      const blocked = B.shield > 0 || dodged; if (blocked) { if (!dodged) B.shield = 0; dmg = 0; }
      B.hp -= dmg; if (dmg) B.hurt = (B.hurt || 0) + 1;
      let fell = false;
      if (B.hp <= 0) { B.falls++; B.hp = B.max; fell = true; }
      save();
      HAPTIC.buzz(blocked ? 10 : fell ? [120, 50, 120, 50, 160] : wasCharged ? [90, 40, 90] : [55, 40, 25]);   // 被打：格擋最輕、蓄力一擊與倒下最重
      if (!blocked) FX.impact(fell || wasCharged ? 'heavy' : 'hurt', { buzz: false });
      hud();
      if (lost >= 3) banner(`${lost} 連擊中斷`, 'dim');
      (async () => {
        await FX.monStrike(m.fx);
        if (blocked) { fxText('hero', dodged ? '遁影・閃避！' : '🛡 格擋！', 'miss'); SFX.play('miss'); return drawMon(); }
        anim('#lbHeroBody', 'anim-hurt'); lb.classList.remove('shake', 'hurtflash'); void lb.offsetWidth; lb.classList.add('shake', 'hurtflash');
        SFX.play('hurt'); fxText('hero', `-${dmg}❤` + (wasCharged ? ' 蓄力一擊！' : ''), '');
        if (fell) setTimeout(() => { say('你倒下了……夥伴把你扶起來：「沒關係，再來一次！」'); SFX.play('heal'); }, 450);
        drawMon();
      })();
    }
    function ult() {
      const m = monAt(); if (!m || B.en < 3) return;
      B.en = 0; B.ults++;
      let dmg = ULT.dmg();
      const tags = [];
      if (m.shell) { m.shell = false; tags.push('殼碎了！'); }
      if (m.charged) { m.charged = false; tags.push('打斷蓄力！'); }
      const before = m.hp; m.hp = Math.max(0, m.hp - dmg);
      HAPTIC.buzz([50, 30, 50, 30, 50, 30, 180]);   // 必殺技：最長最重
      FX.impact('ult', { buzz: false });
      if (clsId === 'knight') B.shield = 1;
      if (clsId === 'cleric') B.hp = Math.min(B.max, B.hp + 2);
      if (clsId === 'ranger') { B.combo += 2; B.maxCombo = Math.max(B.maxCombo, B.combo); }
      if (clsId === 'monk') { B.shield = 1; B.hp = Math.min(B.max, B.hp + 1); }
      if (clsId === 'bard') { B.en = 1; B.hp = Math.min(B.max, B.hp + 1); }
      const killed = m.hp <= 0, rage = enrage(m);
      save(); hud();
      banner(`⚡ ${ULT.name}`, 'ult'); say(`「${ULT.name}」！`);
      (async () => {
        lb.classList.add('hitstop'); await FX.critical(clsId); lb.classList.remove('hitstop');
        anim('#lbMonBody', 'anim-hurt'); fxText('mon', '必殺 -' + dmg, 'crit');
        tags.forEach((t, i) => setTimeout(() => banner(t, 'gold'), 300 + i * 250));
        if (clsId === 'cleric') fxText('hero', '+2❤', 'heal');
        if (clsId === 'knight') fxText('hero', '🛡 守護', 'heal');
        if (clsId === 'monk') fxText('hero', '+1❤ 🛡 護體', 'heal');
        if (clsId === 'bard') fxText('hero', '+1❤ ⚡+1', 'heal');
        if (rage) rageFx();
        if (killed) kill(m, dmg - before >= 8); else drawMon();
      })();
    }
    /* 魔王半血以下進入第二階段：之後每題都在蓄力 */
    function enrage(m) {
      if (!B.boss || m.enraged || m.hp <= 0 || m.hp > m.max / 2) return false;
      m.enraged = true; m.charged = true; save(); return true;
    }
    function rageFx() { banner('👑 魔王暴怒！第二階段', 'red'); SFX.play('boss'); say('魔王暴怒了！之後答錯會受 2 點傷害，答對可以破防！'); lb.classList.add('rage'); }
    function kill(m, overkill) {
      if (m.dead) return; m.dead = true;
      anim('#lbMon', 'anim-die'); SFX.play('kill');
      if (B.boss) return setTimeout(drawMon, 700);   // 魔王的獎勵在 endBoss 結算
      let g = m.trait === 'treasure' ? 3 : m.elite ? 2 : 1;
      if (overkill) { g++; setTimeout(() => banner('OVERKILL！ 魂晶 +1', 'gold'), 200); }
      B.gems += g; B.kills++; D.stat.kills++;
      const bs = Store.profile.bestiary; bs[m.id] = (bs[m.id] || 0) + 1; Store.saveProfile();
      gemFly(g);
      say(`擊敗了 ${m.name}！（魂晶 +${g}）`);
      save();
      setTimeout(() => afterKill(m), 750);
    }
    /* 怪物倒下或逃走後：本段還有題目 → 增援；整段零失誤清場 → 寶箱 */
    function afterKill(m) {
      if (B.boss || !BON() || B.mon !== m) return drawMon();   // 已經換段（玩家先按了繼續）就不再補怪
      const k = B.seg, left = (segItems[k] || 0) - B.segUsed;
      if (left > 0) {
        B.mon = newMon(l.steps[st.i] && l.steps[st.i].type === 'practice', left);
        if (B.mon.trait === 'treasure') B.mon.left = Math.max(2, Math.min(left, 3));
        banner('增援出現！', 'red'); say(`${B.mon.name} 衝了過來！`);
      } else if (!B.segWrong && B.segUsed > 0 && !m.fled) {
        B.chest = true; B.mon = null; SFX.play('open');
      }
      save(); drawMon();
    }
    function openChest() {
      if (!B.chest) return;
      window.PFX?.play('chest', {host:lb, at:'mon', speed:6});
      const g = 1 + (Math.random() < 0.35 ? 1 : 0);
      gemFly(g); B.gems += g; B.chests++; B.chest = false;
      anim('#lbChest', 'anim-pop'); SFX.play('open'); banner(`寶箱：魂晶 +${g}`, 'gold');
      save(); setTimeout(drawMon, 500);
    }
    function collectChest(silent) { if (!B.chest) return; B.gems += 1; B.chests++; B.chest = false; if (!silent) drawMon(); else U.toast('自動收下寶箱：魂晶 +1'); }
    U.$('#lpBattle').onclick = () => { D.cfg.battle = !D.cfg.battle; save(); SFX.play('click'); if (BON()) { B.seg = -1; enterSeg(); } else drawBattle(); };

    function step() {
      cleanupQ();
      const s = l.steps[st.i];
      U.$('#lpCnt').textContent = `${st.i + 1} / ${l.steps.length}`;
      const review = !!R.jumpReview || st.i < R.far;
      U.$$('#lpPips i').forEach((x, i) => { x.classList.toggle('on', i < st.i); x.classList.toggle('cur', i === st.i); x.classList.toggle('seen', (st.done || i <= R.far) && i !== st.i); });
      prev.hidden = st.i === 0;
      const body = U.$('#lpBody');
      body._key = null;
      body.className = 'lp-body t-' + s.type;
      next.disabled = true; next.textContent = st.i === l.steps.length - 1 ? '完成本課 ✔' : '繼續 ▶';
      next.onclick = () => { SFX.play('click'); advance(); };
      if (s.type !== 'practice') say(review ? '回顧一下～看完按「繼續」往下。' : U.pick(LINES[s.type]));
      const pageRef = { kind: 'page', p: p.id, l: l.id, i: st.i, t: stepTitle(s, l) };
      const head = `<div class="lp-type-row"><div class="lp-type">${STEP[s.type].ic} ${STEP[s.type].name}</div>${review ? '<span class="tag lp-rv">🔁 回顧中・作答不計分</span>' : ''}<span class="grow"></span>${starButton(pageRef)}</div>`;
      window.scrollTo(0, 0);
      if (!review) enterSeg();
      if (!review && (s.type === 'card' || s.type === 'interactive')) gainEnergy();
      pageMoved({ boss: null, done: false, shown: 0 });

      if (s.type === 'intro') {
        body.innerHTML = head + `<h3>${U.esc(s.title || l.title)}</h3>${s.img ? cardBody(s) : md(s.body)}` +
          ((l.goals || []).length ? `<div class="lp-goals"><b>🎯 這課學完你會：</b><ul>${l.goals.map(g => `<li>${inl(g)}</li>`).join('')}</ul></div>` : '');
        const bare = t => String(t || '').replace(/⭐/g, '').trim();
        U.$$('#lpBody .lp-goto').forEach(el => {
          const j = l.steps.findIndex(x => x.title && bare(x.title) === bare(el.dataset.gotoTitle));
          if (j < 0) { el.classList.add('off'); return; }
          // 地圖連結可以直接跳到還沒讀到的頁（中間的檢核題之後回頭看算回顧、不計分）
          const go = e => { e.preventDefault(); if (j > R.far) { if (st.i === R.far) R.farSub = R.sub; R.far = j; R.farSub = 0; } goTo(j); };
          el.onclick = go; el.onkeydown = e => { if (e.key === 'Enter') go(e); };
        });
        ready('開始 ▶');
      } else if (s.type === 'card') {
        body.innerHTML = head + `<h3>${U.esc(s.title)}</h3>${cardBody(s)}` +
          ((s.keys || []).length ? `<div class="lp-keys"><b>📌 重點</b><ul>${s.keys.map(k => `<li>${inl(k)}</li>`).join('')}</ul></div>` : '') +
          examDemoHTML(s) +
          (s.tip ? `<div class="lp-tip">🐾 ${inl(s.tip)}</div>` : '');
        if (s.focus) body.querySelector('.focus-card').onkeydown = focusKeys;
        ready();
      } else if (s.type === 'recall') {
        renderRecall(body, head, s); ready();
      } else if (s.type === 'check') {
        body.innerHTML = head + '<div class="lc"></div>';
        const box = body.querySelector('.lc');
        renderCheck(box, s, review ? { onDone: () => { ready(); pageMoved({ done: true }); } }
          : { onWrong: onWrongHit, onDone: (firstOk, ok) => { tally(firstOk); if (ok) onRightHit(firstOk); if (!firstOk) addRev(s.id, true); save(); ready(); focusNext(); pageMoved({ done: true }); } });
        body._key = e => box._key ? box._key(e) : false;
      } else if (s.type === 'diagram') {
        renderDiagram(body, head, s, `${p.id}/${l.id}/${st.i}`, review ? { onItem: () => {}, onWrong: () => {}, onDone: () => ready() } : {
          onItem: (firstOk, ok) => { tally(firstOk); if (ok) onRightHit(firstOk); },
          onWrong: onWrongHit, onDone: () => { save(); ready(); focusNext(); }
        });
      } else if (s.type === 'termlist') {
        renderTermlist(body, head, s); ready();
      } else if (s.type === 'interactive') {
        renderInteractive(body, head, s);
        ready();
      } else if (s.type === 'trial') {
        renderTrial(body, head, s, `${p.id}/${l.id}/${st.i}`); ready();
      } else if (s.type === 'flashcards') {
        renderFlashcards(body, head, s, `${p.id}/${l.id}/${st.i}`);
        ready();
      } else if (s.type === 'letters') {
        renderLetters(body, head, s);
        ready();
      } else if (s.type === 'sheet') {
        renderSheet(body, head, s);
        ready();
      } else if (s.type === 'example') {
        let shown = 0;
        body.innerHTML = head + `<h3>${U.esc(s.title || '範例')}</h3><div class="lp-prob">${md(s.problem)}</div><div class="lp-steps"></div>
          <div class="row" style="justify-content:center"><button class="px-btn blue" id="exNext">💡 看第 1 步</button><button class="px-btn small" id="exAll">全部展開</button></div>`;
        const box = body.querySelector('.lp-steps'), nb = U.$('#exNext'), ab = U.$('#exAll');
        const reveal = () => {
          if (shown < s.steps.length) { box.insertAdjacentHTML('beforeend', `<div class="lp-step"><b>${shown + 1}</b><div>${md(s.steps[shown])}</div></div>`); shown++; cur && (cur.shown = shown); SFX.play('click'); }
          if (shown < s.steps.length) nb.textContent = `💡 看第 ${shown + 1} 步`;
          else { nb.parentElement.remove(); if (s.answer) box.insertAdjacentHTML('beforeend', `<div class="lp-exans">✅ ${md(s.answer)}</div>`); ready(); focusNext(); }
        };
        nb.onclick = reveal; ab.onclick = () => { while (shown < s.steps.length) reveal(); };
        body._key = e => { if (e.key === 'Enter' && document.body.contains(nb)) { reveal(); return true; } return false; };
      } else if (s.type === 'practice') {
        // 已開始的舊實戰保留原抽題，避免跳題或重算已記錄的作答。
        if (cappedPractice && !R.practiceDrawn && !Object.values(R.pk).some(pk => pk.items.length)) {
          drawLessonPractice(p, l, R, practiceLimit);
          save();
        }
        const pk = R.pk[st.i] || (R.pk[st.i] = { items: [] });
        // 舊進度裡還沒做到的承上題拿掉
        if (pk.items.length) pk.items = pk.items.filter((x, i) => i <= (R.sub || 0) || !x.q || !followUp(x.q));
        if (!pk.items.length && !R.practiceDrawn) {
          pk.items = practiceItems(s, p.subject);
          save();
        }
        if (cappedPractice) segItems[segOf[st.i]] = pk.items.length;
        if (!pk.items.length) { body.innerHTML = head + '<p class="dim">（這個實戰找不到可用的題目，先跳過）</p>'; ready(); return; }
        if (BON() && !B.mon && !pk.fought) { B.mon = newMon(true, pk.items.length); pk.fought = true; save(); drawBattle(); const eliteName = B.mon.name; setTimeout(() => say(`精英怪 ${eliteName} 擋住了去路！`), 300); }
        sub();
        function sub() {
          cleanupQ();
          const it = pk.items[R.sub], last = R.sub >= pk.items.length - 1;
          body.innerHTML = head + `<div class="row"><b>${U.esc(s.title || '實戰')}</b><span class="grow"></span><span class="tag">第 ${R.sub + 1} / ${pk.items.length} 題</span>${it.q ? '<span class="tag gold-t">題庫題</span>' : ''}</div><div class="lp-q mt"></div>`;
          const box = body.querySelector('.lp-q');
          say(it.q ? U.pick(LINES.practice) : '這題是自編的練習題！');
          pageMoved({ done: false });
          next.disabled = !review;
          next.textContent = last ? (st.i === l.steps.length - 1 ? '完成本課 ✔' : '繼續 ▶') : '下一題 ▶';
          next.onclick = () => { SFX.play('click'); if (!last) { R.sub++; save(); sub(); } else advance(); };
          if (it.q) {
            const q = Store.Q[it.q];
            ctl = QV.render(box, q, {mode:'learn', onReveal: () => questionStar(box, q, p, l), onAnswer: res => { questionStar(box, q, p, l); if (review) { SFX.play(res.ok ? 'correct' : 'wrong'); ready(); return; } Store.record(q.id, res.ok); SFX.play(res.ok ? 'correct' : 'wrong'); say(res.ok ? U.pick(LINES.ok) : '這題已經收進錯題本，之後可以重刷。'); tally(res.ok); if (res.ok) onRightHit(true); else onWrongHit(); ready(); pageMoved({ done: true }); } });
            body._key = null;
          } else {
            const c = s.checks[it.c];
            renderCheck(box, c, review ? { onDone: () => ready() } : { onWrong: onWrongHit, onDone: (firstOk, ok) => { tally(firstOk); if (ok) onRightHit(firstOk); if (!firstOk) addRev(c.id, true); save(); ready(); focusNext(); pageMoved({ done: true }); } });
            body._key = e => box._key ? box._key(e) : false;
          }
        }
      } else if (s.type === 'recap') {
        body.innerHTML = head + `<h3>本課重點</h3><ol class="lp-recap">${s.points.map(x => `<li>${inl(x)}</li>`).join('')}</ol>` +
          ((s.flash || []).length ? `<div class="lp-flashes">${s.flash.map(f => `<div class="flash" tabindex="0"><div class="f-front">${inl(f.front)}</div><div class="f-back">${inl(f.back)}</div></div>`).join('')}</div><p class="dim small-t center">點卡片翻面。本課的記憶卡會放進「複習」，明天開始提醒你。</p>` : '') +
          (s.next ? `<p class="lp-next">➡ ${inl(s.next)}</p>` : '');
        U.$$('.flash', body).forEach(f => f.onclick = () => { f.classList.toggle('flip'); SFX.play('click'); });
        ready('完成本課 ✔');
      }
      if (review) next.disabled = false;   // 回顧的頁面隨時可以往下
    }

    /* 課末魔王：從本課的檢核題抽 3～5 題，不給提示 */
    function bossOrFinish() {
      const pool = [];
      l.steps.forEach(x => { if (x.type === 'check') pool.push(x); if (x.type === 'practice') (x.checks || []).forEach(c => pool.push(c)); });
      for (let i = pool.length - 1; i >= 0; i--) if (ctxDep(pool[i])) pool.splice(i, 1);
      inBoss = true; prev.hidden = true;
      if (!BON() || pool.length < 2 || B.bossDone) return finish();
      const qs = U.shuffle(pool).slice(0, Math.min(5, Math.max(3, Math.ceil(pool.length / 2))));
      const th = C.bossTheme(p.subject), bd = U.pick(C.BOSS_DEFS[th]);
      if (B.chest) collectChest(true);
      B.mon = null; B.boss = { name: bd.name, tile: bd.tile, filter: bd.filter, fx: bd.fx, hp: qs.length * 12, max: qs.length * 12, line: bd.line };
      drawBattle(); SFX.play('boss'); banner(`👑 課末魔王 ${U.esc(bd.name)}`, 'red');
      U.$$('#lpPips i').forEach(x => x.classList.add('on'));
      const body = U.$('#lpBody'); let k = 0, right = 0;
      body.className = 'lp-body t-boss';
      const one = () => {
        if (k >= qs.length || B.boss.hp <= 0) return endBoss();
        cleanupQ();
        U.$('#lpCnt').textContent = `魔王戰 ${k + 1} / ${qs.length}`;
        body.innerHTML = `<div class="lp-type">👑 課末魔王</div>${k === 0 ? `<p class="lb-line">「${U.esc(B.boss.line)}」</p>` : ''}<div class="dim small-t">總複習：不給提示，答對就攻擊魔王！</div><div class="lc mt"></div>`;
        const box = body.querySelector('.lc'), c = qs[k];
        pageMoved({ boss: { c, k, n: qs.length }, done: false });
        next.disabled = true; next.textContent = '下一擊 ▶';
        next.onclick = () => { SFX.play('click'); k++; one(); };
        renderCheck(box, c, { allowHint: false, onWrong: onWrongHit, onDone: (firstOk, ok) => { if (ok) { right++; onRightHit(firstOk); } else addRev(c.id, true); setTimeout(tickMon, 0); save(); ready(k >= qs.length - 1 || B.boss.hp <= 0 ? '結算 ▶' : '下一擊 ▶'); focusNext(); pageMoved({ done: true }); } });
        body._key = e => box._key ? box._key(e) : false;
      };
      const endBoss = () => {
        cleanupQ();
        const win = B.boss.hp <= 0; B.bossDone = true; B.bossWin = win; lb.classList.remove('rage');
        pageMoved({ boss: { end: true } });
        if (win) { B.gems += 4; D.stat.bosses++; const bs = Store.profile.bestiary; bs['boss:' + B.boss.name] = (bs['boss:' + B.boss.name] || 0) + 1; Store.saveProfile(); }
        save();
        body.innerHTML = `<div class="center"><h3>${win ? `👑 擊敗魔王「${U.esc(B.boss.name)}」！` : `魔王「${U.esc(B.boss.name)}」撤退了…`}</h3><p>${win ? '這課的觀念你已經掌握了！魂晶 +4' : '答錯的題目已放進複習盒，下次再來挑戰。'}</p></div>`;
        say(win ? '太帥了！魔王被打倒了！' : '差一點！下次一定可以！');
        if (win) { SFX.play('win'); banner('👑 討伐成功！', 'gold'); }
        next.disabled = false; next.textContent = '完成本課 ✔'; next.onclick = () => { SFX.play('click'); finish(); };
      };
      say(`課末魔王「${bd.name}」出現了！`);
      one();
    }

    function finish() {
      cleanup();
      const acc = R.n ? R.ok / R.n : 1;
      const star = acc >= 0.9 ? 3 : acc >= 0.7 ? 2 : 1;
      const first = !st.done;
      const bt = R.bt || {};
      // 戰鬥評等：S＝90% 以上第一次答對＋沒倒下＋（有魔王就要討伐成功）＋連擊夠長；倒下最高 B
      const RK = ['C', 'B', 'A', 'S'];
      const rank = bt.seg === undefined || !BON() ? '' :
        acc >= 0.9 && !bt.falls && (!bt.bossDone || bt.bossWin) && (bt.maxCombo || 0) >= Math.min(5, R.n) ? 'S' :
        acc >= 0.75 && !bt.falls ? 'A' : acc >= 0.5 ? 'B' : 'C';
      const GL = C.GEMS.learn, rep = first ? 1 : GL.repeatMul;
      const rankGem = Math.round((rank === 'S' ? GL.rankS : rank === 'A' ? GL.rankA : 0) * rep), rightGem = Math.round(R.ok * GL.right * rep);
      const newBestRank = rank && RK.indexOf(rank) > RK.indexOf(st.rank || '');
      if (newBestRank) st.rank = rank;
      const gain = (first ? GL.first + star * GL.star : (star > (st.best || 0) ? (star - (st.best || 0)) * GL.star : 0)) + rightGem + (bt.gems || 0) + rankGem;
      st.done = (st.done || 0) + 1; st.best = Math.max(st.best || 0, star); st.last = Date.now(); st.run = null; st.i = 0;
      D.stat.lessons++; parent.Adventure.mark(2);
      l.steps.forEach(s => { if (s.type === 'card' && s.flash) addRev(s.flash.id); if (s.type === 'recap') (s.flash || []).forEach(f => addRev(f.id)); });
      save();
      if (gain) Store.addGems(gain);
      const ups = Store.addAccXp(first ? 25 : 8);
      Store.petXp && Store.petXp(first ? 12 : 4);
      SFX.play('win');
      const idx = p.lessons.indexOf(l), nl = p.lessons[idx + 1];
      const mins = Math.max(1, Math.round((Date.now() - (R.t0 || Date.now())) / 60000));
      scr().innerHTML = `<div class="panel learn lp-done center">
        <h2>🎉 完成「${U.esc(l.title)}」</h2>
        ${rank ? `<div class="lp-rank r-${rank}"><b>${rank}</b><small>${newBestRank ? '新紀錄！' : '戰鬥評等'}</small></div>` : ''}
        <div class="lp-stars">${stars(star).split('').map((c, i) => `<span style="animation-delay:${i * .25}s" class="${c === '★' ? 'on' : ''}">${c}</span>`).join('')}</div>
        ${p.style === 'novel' ? `<p>讀完本章・用時約 ${mins} 分鐘</p>` : `<p>第一次就答對 <b class="gold-t">${R.ok}</b> / ${R.n} 題（${U.pct(R.ok, R.n)}%）・用時約 ${mins} 分鐘</p>`}
        ${bt.seg !== undefined && (bt.kills || bt.bossDone) ? `<p>⚔ 擊敗怪物 ${bt.kills || 0} 隻${bt.maxCombo >= 2 ? `・最高 <b class="gold-t">${bt.maxCombo}</b> 連擊` : ''}${bt.chests ? `・寶箱 ${bt.chests} 個` : ''}${bt.bossDone ? `・課末魔王 ${bt.bossWin ? '<b class="gold-t">討伐成功</b>' : '撤退'}` : ''}${bt.falls ? `・倒下 ${bt.falls} 次` : bt.hurt ? `・受傷 ${bt.hurt} 次` : '・<b class="green-t">無傷通關</b>'}</p>` : ''}
        <p>${gain ? `獲得 <b class="purple-t">${gain}</b> 魂晶${rightGem || rankGem ? `（${rightGem ? `答對 +${rightGem}` : ''}${rightGem && rankGem ? '、' : ''}${rankGem ? `評等 ${rank} +${rankGem}` : ''}${first ? '' : '，重上的課減量'}）` : ''}・` : ''}帳號經驗 +${first ? 25 : 8}${ups ? '・<b class="gold-t">帳號升級！</b>' : ''}</p>
        ${p.style === 'novel' ? '' : '<p class="dim small-t">答錯的檢核題與本課記憶卡已放進「🔁 複習」。</p>'}
        <div class="row mt" style="justify-content:center">
          <button class="px-btn" id="dBack">回單元</button>
          ${nl ? `<button class="px-btn gold big" id="dNext">${p.style === 'novel' ? '下一章' : '下一課'}：${U.esc(nl.title)} ▶</button>` : p.style === 'novel' ? '' : `<button class="px-btn gold" id="dRev">去複習</button>`}
        </div></div>`;
      U.$('#dBack').onclick = () => packView(p);
      if (nl) U.$('#dNext').onclick = () => play(p, nl);
      else if (U.$('#dRev')) U.$('#dRev').onclick = () => { tab = 'review'; screen(); };
    }
    drawBattle();
    const jump = openPage && openPage.key === key ? openPage.i : null; openPage = null;
    if (jump != null && st.done && jump >= 0 && jump < l.steps.length && jump !== st.i) R.jumpReview = true;
    if (jump != null && st.done && jump > R.far && jump < l.steps.length) R.far = jump;   // 已經上完的課：收藏頁可以直接打開
    if (jump != null && jump !== st.i && jump <= R.far && jump < l.steps.length) { if (st.i === R.far) R.farSub = R.sub; st.i = jump; R.sub = jump === R.far ? (R.farSub || 0) : 0; save(); }
    else if (jump != null && jump > R.far) setTimeout(() => U.toast('這一頁還沒讀到，先從目前的進度開始'), 200);
    step();
    pinBattle();
  }
  function renderTermlist(body, head, s) {
    const groups = s.groups || [];
    body.innerHTML = head + `<h3>${U.esc(s.title || '構造清單')}</h3>${md(s.body || '')}<div class="term-tools"><label>搜尋 <input class="px-in term-search" type="search" placeholder="中文或 English"></label><button type="button" class="px-btn small term-open">全部展開</button><button type="button" class="px-btn small term-close">全部收起</button></div>` + groups.map((g, gi) => `<section class="term-group"><h4>${U.esc(g.name)}</h4>${g.note ? `<p>${U.esc(g.note)}</p>` : ''}${g.items.map((x, ii) => `<div class="term-item" data-gi="${gi}" data-ii="${ii}"><div class="term-row"><span>${x.star ? '⭐ ' : ''}${U.esc(x.zh)}${termStar(x)}${x.tag ? `<small>${U.esc(x.tag)}</small>` : ''}${x.count != null ? `<small>提及 ${x.count} 次</small>` : ''}</span><span>${U.esc(x.en)}</span><button type="button" class="px-btn small term-speak" aria-label="播放 ${U.esc(x.en)} 發音">🔊</button><button type="button" class="px-btn small term-toggle" aria-expanded="false">📍 位置</button></div><div class="term-views" hidden></div></div>`).join('')}</section>`).join('');
    const setOpen = (row, open) => {
      const panel = row.querySelector('.term-views'), button = row.querySelector('.term-toggle');
      if (open && !panel.dataset.loaded) {
        const item = groups[+row.dataset.gi].items[+row.dataset.ii];
        panel.innerHTML = item.views.length ? item.views.map(v => `<figure><div class="dg-wrap"><img class="lp-img" src="${U.esc(U.img(v.img))}" alt="${U.esc(v.title)}">${U.termMark(v)}</div><figcaption>${U.esc(v.title)}<br><small>${U.esc(v.from)}</small></figcaption></figure>`).join('') : '<p>暫無圖（之後補）</p>';
        panel.dataset.loaded = '1';
      }
      panel.hidden = !open; button.setAttribute('aria-expanded', String(open));
    };
    body.querySelectorAll('.term-item').forEach(row => {
      const item = groups[+row.dataset.gi].items[+row.dataset.ii];
      row.querySelector('.term-speak').onclick = () => { speakLocal(item.en,'en'); };
      row.querySelector('.term-toggle').onclick = () => setOpen(row, row.querySelector('.term-views').hidden);
    });
    body.querySelector('.term-open').onclick = () => body.querySelectorAll('.term-item:not([hidden])').forEach(row => setOpen(row, true));
    body.querySelector('.term-close').onclick = () => body.querySelectorAll('.term-item').forEach(row => setOpen(row, false));
    body.querySelector('.term-search').oninput = e => {
      const q = e.target.value.trim().toLowerCase();
      body.querySelectorAll('.term-item').forEach(row => { const x = groups[+row.dataset.gi].items[+row.dataset.ii]; row.hidden = !(`${x.zh} ${x.en} ${(x.abbreviations || []).join(" ")}`.toLowerCase().includes(q)); });
      body.querySelectorAll('.term-group').forEach(g => { g.hidden = !g.querySelector('.term-item:not([hidden])'); });
    };
  }

  const lessonText=text=>U.md(text||'',{lesson:true})
  function renderDiagram(body, head, s, pinKey, cb) {
    D.pins = D.pins || {};
    const ov = D.pins[pinKey] || {};
    const pts = s.points.map((pt, i) => Object.assign({}, pt, ov[i] ? { x: ov[i][0], y: ov[i][1] } : {}));
    const [packId, lessonId] = pinKey.split('/'), p = PK[packId], l = p?.lessons.find(x => x.id === lessonId);
    const pointStar = pt => p && l ? starButton(termRef(p, l, s, pt)) : '';
    const mode = s.mode || 'both';
    const unplaced = pts.map((pt, i) => (pt.x == null || pt.y == null || isNaN(pt.x) || isNaN(pt.y)) ? i : -1).filter(i => i >= 0);
    body.innerHTML = head + `<h3>${U.esc(s.title || '看圖認識')}</h3>${s.body ? lessonText(s.body) : ''}
      <div class="dg"><div class="dg-wrap" id="dgWrap"><img src="${U.esc(U.img(s.img))}" alt="">${pts.map((pt, i) => `<button class="dg-pin" data-i="${i}" style="left:${pt.x}%;top:${pt.y}%">${i + 1}</button>`).join('')}</div>
      <div class="dg-side" id="dgSide"></div></div>${s.source ? `<div class="lp-src">圖片來源：${lessonText(s.source).replace(/^<div class="md"><p>([\s\S]*)<\/p><\/div>$/, '$1')}</div>` : ''}`;
    const side = U.$('#dgSide', body), pins = U.$$('.dg-pin', body), wrap = U.$('#dgWrap', body);
    /* 標記點太靠近時（手機版圖片只有 300px 寬）：縮小圓點並把重疊的點稍微推開，只改畫面位置、不改資料 */
    const spread = () => {
      const img = wrap.querySelector('img'), r = img && img.getBoundingClientRect();
      if (!r || !r.width) return;
      const base = Store.settings.pinSize || 18, pin = r.width < 420 ? Math.max(8, Math.round(base * .83)) : base, P = []; // 大小可在「設定」調整；點擊範圍另由 ::before 放大
      wrap.style.setProperty('--pin', pin + 'px');
      pins.forEach((b, i) => { if (pts[i].x != null && !isNaN(pts[i].x)) P.push({ b, ox: pts[i].x / 100 * r.width, oy: pts[i].y / 100 * r.height, x: pts[i].x / 100 * r.width, y: pts[i].y / 100 * r.height }); });
      for (let it = 0; it < 40; it++) {
        let moved = false;
        for (let a = 0; a < P.length; a++) for (let c = a + 1; c < P.length; c++) {
          let dx = P[c].x - P[a].x, dy = P[c].y - P[a].y, d = Math.hypot(dx, dy);
          if (d >= pin - 2) continue;
          if (d < 0.01) { dx = 1; dy = 0; d = 1; }
          const k = (pin - 2 - d) / 2 / d;
          P[a].x -= dx * k; P[a].y -= dy * k; P[c].x += dx * k; P[c].y += dy * k; moved = true;
        }
        P.forEach(p => { // 最多離原位 14px，且留在圖內
          const ddx = p.x - p.ox, ddy = p.y - p.oy, dd = Math.hypot(ddx, ddy);
          if (dd > 14) { p.x = p.ox + ddx / dd * 14; p.y = p.oy + ddy / dd * 14; }
          p.x = Math.min(Math.max(p.x, pin / 2), r.width - pin / 2); p.y = Math.min(Math.max(p.y, pin / 2), r.height - pin / 2);
        });
        if (!moved) break;
      }
      P.forEach(p => { p.b.style.left = (p.x / r.width * 100) + '%'; p.b.style.top = (p.y / r.height * 100) + '%'; });
    };
    const place = () => { pins.forEach((b, i) => { const ok = pts[i].x != null && !isNaN(pts[i].x); b.style.display = ok ? '' : 'none'; if (ok) { b.style.left = pts[i].x + '%'; b.style.top = pts[i].y + '%'; } }); spread(); };
    place();
    { const im = wrap.querySelector('img'); if (im) { im.addEventListener('load', spread); if (window.ResizeObserver) new ResizeObserver(spread).observe(wrap); } }
    /* 標記位置設定：AI 沒給座標、或位置不準時，依序點圖上的正確位置（存在這台電腦） */
    const setup = (list, then) => {
      let k = 0;
      const askPin = () => {
        if (k >= list.length) { wrap.onclick = null; wrap.classList.remove('setting'); D.pins[pinKey] = Object.fromEntries(pts.map((pt, i) => [i, [pt.x, pt.y]]).filter(([, v]) => v[0] != null)); save(); SFX.play('correct'); then(); return; }
        const i = list[k];
        side.innerHTML = `<div class="dg-info"><b class="gold-t">📍 設定標記位置（${k + 1}/${list.length}）</b><p>請在圖上點出「<b>${U.esc(pts[i].name)}</b>」的位置${pts[i].x != null ? '（目前位置已標示，點新的位置修正）' : ''}。</p>
          <div class="row"><button class="px-btn small" id="dgSkip">${pts[i].x != null ? '位置正確，下一個' : '跳過'}</button><button class="px-btn small" id="dgStop">完成</button></div><p class="dim small-t">設定只存在這台電腦的瀏覽器。</p></div>`;
        pins.forEach((b, j) => b.classList.toggle('on', j === i));
        U.$('#dgSkip', body).onclick = e => { e.stopPropagation(); k++; askPin(); };
        U.$('#dgStop', body).onclick = e => { e.stopPropagation(); k = list.length; askPin(); };
      };
      wrap.classList.add('setting');
      wrap.onclick = e => {
        if (k >= list.length) return;
        const r = wrap.querySelector('img').getBoundingClientRect();
        const i = list[k]; pts[i].x = Math.round((e.clientX - r.left) / r.width * 1000) / 10; pts[i].y = Math.round((e.clientY - r.top) / r.height * 1000) / 10;
        place(); SFX.play('click'); k++; askPin();
      };
      askPin();
    };
    let hide = false;
    const explore = () => {
      side.innerHTML = `<div class="dg-info" id="dgInfo"><span class="dim">點圖上的數字（或下面的名稱）看說明</span></div>
        <ol class="dg-list">${pts.map((pt, i) => `<li data-i="${i}"><span class="dg-name ${hide ? 'hid' : ''}">${U.esc(pt.name)}</span></li>`).join('')}</ol>
        <div class="row"><button class="px-btn small" id="dgHide">${hide ? '顯示名稱' : '遮住名稱（自我測驗）'}</button><button class="px-btn small" id="dgFix" title="標記位置不準時，可以自己修正">📍 調整標記</button>${mode !== 'explore' ? '<button class="px-btn gold" id="dgQuiz">🎯 開始辨識測驗</button>' : ''}</div>`;
      const show = i => {
        pins.forEach((b, j) => b.classList.toggle('on', j === i)); U.$$('.dg-list li', side).forEach((li, j) => li.classList.toggle('on', j === i));
        const english = pts[i].name.match(/[A-Za-z].*$/)?.[0];
        U.$('#dgInfo', body).innerHTML = `<div class="knowledge-term-heading"><b class="gold-t">${i + 1}. ${U.esc(pts[i].name)}</b>${pointStar(pts[i])}${english ? `<button type="button" class="dg-pronounce" aria-label="播放 ${U.esc(english)} 發音" title="播放英文發音">🔊</button>` : ''}</div>${pts[i].desc ? md(pts[i].desc) : ''}`;
        const voice = side.querySelector('.dg-pronounce');
        if (voice) voice.onclick = () => { if (typeof GLOSS !== 'undefined') GLOSS.speak(english); };
        SFX.play('click');
      };
      pins.forEach(b => b.onclick = () => show(+b.dataset.i));
      U.$$('.dg-list li', side).forEach(li => li.onclick = e => { if (!e.target.closest('[data-knowledge-star]')) show(+li.dataset.i); });
      U.$('#dgHide', body).onclick = () => { hide = !hide; explore(); };
      U.$('#dgFix', body).onclick = () => setup(pts.map((pt, i) => i), explore);
      const qb = U.$('#dgQuiz', body); if (qb) qb.onclick = quiz;
      if (mode === 'explore') cb.onDone();
    };
    const quiz = () => {
      const qs = U.shuffle(pts.map((pt, i) => i).filter(i => pts[i].x != null && !isNaN(pts[i].x))).slice(0, Math.min(5, pts.length));
      let k = 0, tries = 0;
      pins.forEach(b => b.classList.remove('on', 'good', 'bad'));
      const ask = () => {
        if (k >= qs.length) { side.innerHTML = `<div class="dg-info"><b class="green-t">辨識測驗完成！</b><p class="small-t">可以再點圖上的數字複習。</p></div>`; pins.forEach(b => { b.onclick = () => { const i = +b.dataset.i; side.innerHTML = `<div class="dg-info"><b class="gold-t">${i + 1}. ${U.esc(pts[i].name)}</b>${pts[i].desc ? md(pts[i].desc) : ''}</div>`; }; }); cb.onDone(); return; }
        tries = 0;
        side.innerHTML = `<div class="dg-info"><span class="dim small-t">第 ${k + 1} / ${qs.length} 題</span><p class="dg-ask">哪一個是「<b class="gold-t">${U.esc(pts[qs[k]].name)}</b>」？</p><div id="dgFb" class="small-t"></div></div>`;
        pins.forEach(b => b.onclick = () => {
          const i = +b.dataset.i, want = qs[k];
          if (i === want) {
            b.classList.add('good'); SFX.play('correct'); cb.onItem(tries === 0, true);
            U.$('#dgFb', body).innerHTML = `<b class="green-t">✔ 正確！</b>${pts[want].desc ? md(pts[want].desc) : ''}`;
            pins.forEach(x => x.onclick = null); k++; setTimeout(() => { pins.forEach(x => x.classList.remove('good', 'bad')); ask(); }, 1300);
          } else {
            tries++; b.classList.add('bad'); SFX.play('wrong'); cb.onWrong();
            if (tries === 1) noteTermMiss(pinKey, pts[want].name);
            setTimeout(() => b.classList.remove('bad'), 500);
            U.$('#dgFb', body).innerHTML = `<span class="red-t">那是「${U.esc(pts[i].name)}」。</span>${tries >= 2 ? '' : '再找找看！'}`;
            if (tries >= 2) {
              pins[want].classList.add('good'); cb.onItem(false, false); addRevDiagram();
              pins.forEach(x => x.onclick = null); k++; setTimeout(() => { pins.forEach(x => x.classList.remove('good', 'bad')); ask(); }, 1800);
            }
          }
        });
      };
      ask();
    };
    const addRevDiagram = () => {};
    const start = () => (mode === 'quiz' ? quiz() : explore());
    if (unplaced.length) { side.innerHTML = ''; setup(unplaced, start); } else start();
  }
  function renderLetters(body, head, s) {
    const all = [];
    (s.groups || []).forEach((g, gi) => g.items.forEach((x, ii) => all.push({ g, gi, x })));
    const seen = new Set();
    body.innerHTML = head + `<h3>${U.esc(s.title || '字母')}</h3>${s.body ? md(s.body) : ''}` +
      (s.groups || []).map((g, gi) => `<section class="kl-g"><h4>${U.esc(g.name)}</h4>${g.desc ? `<div class="kl-gd">${md(g.desc)}</div>` : ''}<div class="kl-grid">${g.items.map(x => {
        const k = all.findIndex(a => a.x === x);
        return `<button class="kl-t${x.init ? ' kl-init' : ''}" data-k="${k}"${x.init ? ' aria-label="' + U.esc(x.ch) + '，字首和詞中念法不同"' : ''}>${x.init ? '<i class="kl-mark">字首</i>' : ''}<b lang="${U.esc(s.lang || '')}">${U.esc(x.ch)}</b><small>${U.esc(x.roman || '')}</small></button>`;
      }).join('')}</div></section>`).join('');
    const say = (t, auto) => { if (t) speakLocal(t,s.lang,auto); else if (!auto) U.toast('這台裝置沒辦法播放聲音'); };
    const open = k => {
      let m = null;
      const draw = () => {
        const { g, x } = all[k];
        seen.add(k); const tile = body.querySelector(`.kl-t[data-k="${k}"]`); if (tile) tile.classList.add('seen');
        m.body.innerHTML = `<div class="kl-d"><div class="kl-dh"><b class="kl-big" lang="${U.esc(s.lang || '')}">${U.esc(x.ch)}</b><div><div class="kl-nm">${U.esc(x.name || '')}</div>${x.roman ? `<div class="kl-zy">近似音 <b>${U.esc(x.roman)}</b></div>` : ''}<div class="dim small-t">${U.esc(g.name)}</div></div></div>
          <div class="kl-say">${(x.say || []).map((v, i) => `<button class="px-btn small blue" data-say="${i}">🔊 ${U.esc(v.label)}<span lang="${U.esc(s.lang || '')}">${U.esc(v.t)}</span>${v.roman ? `<small>${U.esc(v.roman)}</small>` : ''}</button>`).join('')}</div>
          ${x.init ? `<div class="kl-initbox"><b>⚑ 字首和詞中念法不同</b>${md(x.init.txt || '')}${x.init.ex ? `<div class="kl-ex"><button class="px-btn small" data-init-ex>🔊 <span lang="${U.esc(s.lang || '')}">${U.esc(x.init.ex.w)}</span></button> <span class="dim">${U.esc(x.init.ex.roman || '')}</span> ${U.esc(x.init.ex.zh || '')}${x.init.ex.hint ? `<small class="kl-hint">${U.esc(x.init.ex.hint)}</small>` : ''}</div>` : ''}</div>` : ''}
          ${x.img ? `<img class="kl-img" src="${U.esc(U.img(x.img))}" alt="${U.esc(x.ch + ' 的字形由來')}">` : ''}
          <div class="kl-desc">${md(x.desc || '')}</div>
          ${x.ex ? `<div class="kl-ex"><b>例字</b> <button class="px-btn small" data-ex>🔊 <span lang="${U.esc(s.lang || '')}">${U.esc(x.ex.w)}</span></button> <span class="dim">${U.esc(x.ex.roman || '')}</span> ${U.esc(x.ex.zh || '')}</div>` : ''}
          <div class="row kl-nav"><button class="px-btn small" data-nav="-1"${k ? '' : ' disabled'}>◀ 上一個</button><span class="dim small-t">${k + 1} / ${all.length}</span><button class="px-btn small" data-nav="1"${k < all.length - 1 ? '' : ' disabled'}>下一個 ▶</button></div></div>`;
        m.body.querySelectorAll('[data-say]').forEach(b => { b.onclick = () => say(x.say[+b.dataset.say].t); });
        const ex = m.body.querySelector('[data-ex]'); if (ex) ex.onclick = () => say(x.ex.w);
        const iex = m.body.querySelector('[data-init-ex]'); if (iex) iex.onclick = () => say(x.init.ex.w);
        m.body.querySelectorAll('[data-nav]').forEach(b => { b.onclick = () => go(+b.dataset.nav); });
        if ((x.say || []).length) say(x.say[0].t, true);
      };
      const go = d => { const n = k + d; if (n < 0 || n >= all.length) return; k = n; draw(); };
      const onKey = e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { go(e.key === 'ArrowRight' ? 1 : -1); e.preventDefault(); e.stopPropagation(); } };
      m = U.modal({ title: U.esc(s.title || '字母'), body: '', onClose: () => document.removeEventListener('keydown', onKey, true) });
      m.el.classList.add('kl-modal');
      document.addEventListener('keydown', onKey, true);
      draw();
    };
    body.querySelectorAll('.kl-t').forEach(b => { b.onclick = () => open(+b.dataset.k); });
  }
  function renderFlashcards(body, head, s, context) {
    const cards = s.cards || [], key = `kfc/${context}`;
    let known = new Set();
    try { const a = D.known?.[key]; if (Array.isArray(a)) known = new Set(a.filter(i => Number.isInteger(i) && i >= 0 && i < cards.length)); } catch (_) {}
    const persist = () => { try { (D.known ||= {})[key]=[...known]; save(); } catch (_) {} };
    let filter = '全部', shuffle = false, deck = [], history = [], pos = 0, back = false, busy = false;
    body.innerHTML = head + `<h3>${U.esc(s.title || '單字卡')}</h3>${md(s.body || '')}<div class="kfc-root" tabindex="0" aria-label="單字卡自我檢查"></div>`;
    const root = body.querySelector('.kfc-root');
    const matches = i => filter === '全部' || cards[i].tag === filter;
    const speak = () => { const c = cards[deck[pos]]; if(c)speakLocal(c.ch,s.lang); };
    const start = ids => {
      deck = ids || cards.map((_, i) => i).filter(i => matches(i) && !known.has(i));
      if (shuffle) for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
      history = []; pos = 0; back = busy = false; draw();
    };
    const flip = () => {
      if (busy || pos >= deck.length) return;
      back = !back;
      const c = root.querySelector('.kfc-card'); c.classList.toggle('kfc-flipped', back);
      c.setAttribute('aria-label', back ? '單字卡背面，按空白鍵翻面' : '單字卡正面，按空白鍵翻面');
      root.querySelector('.kfc-front').setAttribute('aria-hidden', String(back));
      root.querySelector('.kfc-back').setAttribute('aria-hidden', String(!back));
      root.querySelector('[data-kfc-speak]').tabIndex = back ? 0 : -1;
      if (back) speak();
    };
    const grade = yes => {
      if (busy || pos >= deck.length) return;
      busy = true;
      const i = deck[pos], was = known.has(i);
      history.push({ i, yes, was });
      if (yes) known.add(i); else known.delete(i);
      persist();
      const mover = root.querySelector('.kfc-mover');
      mover.classList.add('kfc-flying'); mover.style.transform = `translateX(${yes ? -140 : 140}%) rotate(${yes ? -20 : 20}deg)`; mover.style.opacity = '0';
      setTimeout(() => { if (!root.isConnected) return; pos++; back = busy = false; draw(); }, 230);
    };
    const undo = () => {
      if (busy || !history.length) return;
      const h = history.pop(); if (h.was) known.add(h.i); else known.delete(h.i);
      persist(); pos--; back = false; draw();
    };
    const reset = () => { if (busy) return; known.clear(); persist(); start(); };
    const keydown = e => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || e.target.closest('input,textarea,select') || document.querySelector('.modal-bg')) return false;
      if (e.key === ' ') { flip(); return true; }
      if (e.key === 'ArrowLeft') { grade(true); return true; }
      if (e.key === 'ArrowRight') { grade(false); return true; }
      return false;
    };
    root.onkeydown = e => { if (keydown(e)) { e.preventDefault(); e.stopPropagation(); } };
    body._key = keydown;
    function draw() {
      const focused = root.contains(document.activeElement);
      const yes = history.filter(h => h.yes).length, no = history.length - yes, c = cards[deck[pos]];
      root.innerHTML = `<div class="kfc-filters">${[...new Set(['全部',...cards.map(c=>c.tag)])].map(t => `<button class="px-btn small" data-kfc-filter="${U.esc(t)}" aria-pressed="${filter === t}">${U.esc(t)}</button>`).join('')}</div>
        <div class="kfc-toolbar"><span class="kfc-progress">第 ${deck.length ? Math.min(pos + 1, deck.length) : 0} / ${deck.length}</span><button class="px-btn small" data-kfc-shuffle aria-pressed="${shuffle}">🔀 打亂：${shuffle ? '開' : '關'}</button></div>
        <div class="kfc-counts" aria-live="polite">會念了 <b data-kfc-yes>${yes}</b>　還不會 <b data-kfc-no>${no}</b></div>
        ${c ? `<div class="kfc-viewport"><div class="kfc-mover"><div class="kfc-hint kfc-yes">會念了</div><div class="kfc-hint kfc-no">還不會</div><div class="kfc-card" role="button" tabindex="0" aria-label="單字卡正面，按空白鍵翻面">
          <div class="kfc-face kfc-front" aria-hidden="false"><span class="kfc-tag kfc-tag-${c.tag === '子音' ? 'c' : c.tag === '母音' ? 'v' : 'f'}">${U.esc(c.tag)}</span>${c.init ? '<span class="kfc-mark">字首變音</span>' : ''}<b lang="${U.esc(s.lang)}">${U.esc(c.ch)}</b><small>點一下翻面</small></div>
          <div class="kfc-face kfc-back" aria-hidden="true"><b class="kfc-zy">${U.esc(c.zy)}</b><p>${U.esc(c.how)}</p>${c.init ? `<div class="kfc-init">⚑ ${U.esc(c.init)}</div>` : ''}<div><button class="px-btn" data-kfc-speak tabindex="-1" aria-label="播放發音">🔊</button> <small>${U.esc(c.say?.roman || '')}</small></div></div>
        </div></div></div><div class="kfc-actions"><button class="px-btn" data-kfc-grade="yes">← 會念了</button><button class="px-btn" data-kfc-grade="no">還不會 →</button></div>` : `<div class="kfc-summary" aria-live="polite"><h4>${no ? '這輪練習結束' : '完成！這些字母都會念了'}</h4><p>會念了 ${yes} 張、還不會 ${no} 張</p>${no ? `<button class="px-btn blue" data-kfc-retry>只練還不會的 ${no} 張</button>` : '<p>可以切換分類，或全部重來再檢查一次。</p>'}</div>`}
        <div class="kfc-actions"><button class="px-btn small" data-kfc-undo ${!history.length || busy ? 'disabled' : ''}>↶ 上一張</button><button class="px-btn small" data-kfc-reset>全部重來</button></div>`;
      root.querySelectorAll('[data-kfc-filter]').forEach(b => b.onclick = () => { if (busy) return; filter = b.dataset.kfcFilter; start(); });
      if (focused) root.focus({ preventScroll: true });
      root.querySelector('[data-kfc-shuffle]').onclick = () => {
        if (busy) return; shuffle = !shuffle;
        const rest = deck.slice(pos);
        if (shuffle) for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
        else rest.sort((a, b) => a - b);
        deck = deck.slice(0, pos).concat(rest); back = false; draw();
      };
      root.querySelectorAll('[data-kfc-grade]').forEach(b => b.onclick = () => grade(b.dataset.kfcGrade === 'yes'));
      root.querySelector('[data-kfc-undo]').onclick = undo;
      root.querySelector('[data-kfc-reset]').onclick = reset;
      const retry = root.querySelector('[data-kfc-retry]'); if (retry) retry.onclick = () => start(history.filter(h => !h.yes).map(h => h.i));
      if (!c) return;
      root.querySelector('[data-kfc-speak]').onclick = e => { e.stopPropagation(); speak(); };
      const card = root.querySelector('.kfc-card'), mover = root.querySelector('.kfc-mover');
      let drag = null;
      card.onpointerdown = e => {
        if (busy || !e.isPrimary || e.button !== 0 || e.target.closest('[data-kfc-speak]')) return;
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, at: performance.now(), moved: 0 };
        card.setPointerCapture(e.pointerId); card.focus({ preventScroll: true }); mover.classList.add('kfc-dragging');
      };
      card.onpointermove = e => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.moved = Math.max(drag.moved, Math.hypot(dx, dy));
        mover.style.transform = `translate(${dx}px,${dy * .18}px) rotate(${dx / 22}deg)`;
        root.querySelector('.kfc-yes').style.opacity = Math.min(1, Math.max(0, -dx / 70));
        root.querySelector('.kfc-no').style.opacity = Math.min(1, Math.max(0, dx / 70));
      };
      const release = (e, cancel) => {
        if (!drag || e.pointerId !== drag.id) return;
        const d = drag; drag = null; mover.classList.remove('kfc-dragging');
        const dx = e.clientX - d.x, velocity = Math.abs(dx) / Math.max(1, performance.now() - d.at);
        if (!cancel && (Math.abs(dx) > card.offsetWidth * .3 || (Math.abs(dx) > 35 && velocity > .65))) grade(dx < 0);
        else { mover.style.transform = ''; root.querySelectorAll('.kfc-hint').forEach(x => x.style.opacity = 0); if (!cancel && d.moved < 10 && Math.hypot(dx, e.clientY - d.y) < 10) flip(); }
      };
      card.onpointerup = e => release(e, false);
      card.onpointercancel = e => release(e, true);
      card.onlostpointercapture = e => { if (drag) release(e, true); };
    }
    start();
  }

  function speakLocal(text,lang='en',auto=false){
    const synth=window.speechSynthesis;
    const voice=synth?.getVoices().find(v=>v.localService&&v.lang.split('-')[0]===lang.split('-')[0]);
    if(!voice){if(!auto)U.toast('請先安裝這個語言的本機語音');return}
    const u=new SpeechSynthesisUtterance(text);u.voice=voice;u.lang=voice.lang;
    synth.cancel();synth.speak(u)
  }
  // 只有主程式建立的示範或本機核准的同一頁可自動載入沙盒。
  function renderInteractive(body,head,s){
    if(typeof s.html==='string'){
      body.innerHTML=head+'<h3>'+U.esc(s.title)+'</h3>'+lessonText(s.body)+
        '<div class="lp-keys"><b>🎯 任務</b>'+lessonText(s.task)+'</div>'+
        '<div class="lp-iwrap"></div><div class="row" data-controls hidden style="justify-content:flex-end">'+
        '<button class="px-btn small" data-enlarge>⛶ 放大</button><button class="px-btn small" data-reset>↻ 重新開始</button></div>'
      function mount(target,big=false){
        const frame=document.createElement('iframe')
        frame.className='lp-iframe'+(big?' big':'')
        frame.title=s.title
        frame.sandbox='allow-scripts'
        frame.referrerPolicy='no-referrer'
        frame.allow="camera 'none'; microphone 'none'; geolocation 'none'; clipboard-read 'none'; clipboard-write 'none'; display-capture 'none'"
        if(!big)frame.style.height=U.clamp(Number(s.height)||440,200,900)+'px'
        frame.src=/\bTHREE\b/.test(s.html)?'core/game/interactive-3d.html':'core/game/interactive.html'
        frame.addEventListener('load',()=>frame.contentWindow?.postMessage(s.html,'*'),{once:true})
        target.replaceChildren(frame)
      }
      const slot=body.querySelector('.lp-iwrap'), controls=body.querySelector('[data-controls]')
      let started=false
      function run(){
        if(!slot.isConnected||started)return
        started=true
        controls.hidden=false
        mount(slot)
      }
      body.querySelector('[data-reset]').onclick=()=>{if(started)mount(slot)}
      body.querySelector('[data-enlarge]').onclick=()=>{
        if(!started)return
        const m=U.modal({title:U.esc(s.title)})
        m.el.classList.add('wide')
        mount(m.body,true)
      }
      if(Realm.official){run();return}
      const three=/\bTHREE\b/.test(s.html)
      slot.innerHTML='<div class="lp-preview" data-noswipe><div class="lp-preview-icon" aria-hidden="true">'+
        (three?'◇':'▶')+'</div><div class="lp-preview-copy"><b>'+(three?'3D 互動':'互動網頁')+
        '</b><p>按執行，在沙盒中開啟。</p></div><button class="px-btn gold" data-run-page>執行</button>'+
        '<label><input type="checkbox" data-remember-page> 下次在這台裝置自動執行這頁</label></div>'
      const remember=slot.querySelector('[data-remember-page]')
      const key=Realm.pageKey(s)
      key.then(id=>{
        if(!slot.isConnected||started)return
        if(!id){remember.parentElement.hidden=true;return}
        const saved=Realm.execution()
        if(saved.enabled&&saved.pages.includes(id))run()
        else remember.checked=saved.enabled
      })
      slot.querySelector('[data-run-page]').onclick=async()=>{
        const consent=remember.checked, id=await key
        if(!slot.isConnected||started)return
        if(consent&&(!id||!Realm.setExecution(true,id)))U.toast('這次執行，不記住設定。')
        run()
      }
      return
    }
    body.innerHTML=head+'<h3>'+U.esc(s.title)+'</h3>'+md(s.body)+md(s.task)+
      '<div class="row">'+s.states.map(x=>'<button class="px-btn" data-state>'+U.esc(x.label)+'</button>').join('')+'</div><output aria-live="polite"></output>'
    const buttons=U.$$('[data-state]',body)
    buttons.forEach((b,i)=>b.onclick=()=>{
      buttons.forEach(x=>x.setAttribute('aria-pressed',String(x===b)))
      body.querySelector('output').innerHTML=md(s.states[i].result)
    })
  }
  function renderSheet(body,head,s){
    body.innerHTML=head+'<h3>'+U.esc(s.title)+'</h3>'+md(s.body)+s.points.map(x=>'<div class="lp-step">'+md(x)+'</div>').join('')
    for(const id of s.qids){
      const q=Store.Q[id],b=U.h('<button class="px-btn small" data-example>'+U.esc(q.stem)+'</button>')
      b.onclick=()=>QV.practiceModal(q);body.append(b)
    }
  }
  function renderTrial(body,head,s){
    const queue=[...s.qids]
    body.innerHTML=head+'<h3>'+U.esc(s.title)+'</h3>'+md(s.body)+'<div class="trial-question"></div>'
    const box=body.querySelector('.trial-question')
    function next(){
      if(!body.isConnected)return
      if(!queue.length){box.textContent='全部答對！';return}
      const id=queue.shift()
      const ctl=QV.render(box,Store.Q[id],{mode:'practice',onAnswer:r=>{if(!r.ok)queue.push(id)},onNext:()=>{ctl.destroy();next()}})
    }
    next()
  }
  /* ---------- 複習（間隔重複） ---------- */
  /* 範圍：科目 → path 各層 → 單元 → 課；cfg.rv = { s 科目, r 範圍（g:科目␁層…／p:單元 id）, l 課 id, mode due|all, n 張數 } */
  const RSEP = '\u0001';
  const relPath = p => { const pth = pathOf(p), nm = C.SUBJECTS[p.subject] ? C.SUBJECTS[p.subject].name : ''; return pth[0] === nm || pth[0] === p.subject ? pth.slice(1) : pth; };
  /* ---------- 弱點知識點：把學習時答錯的東西，對回它所屬的教材重點 ----------
   * 檢核題（D.rev 的 w＝答錯次數）→ 題目前面最近的那張概念卡；實戰裡的自編題 → 那一課；
   * 圖解辨識第一次點錯（D.miss）→ 那個構造名稱；題庫錯題本的題目 → 題目標籤對到「有教這個標籤」的課（teaches）。
   * 「我懂了」記下當時的答錯次數（D.cfg.known），之後再錯、次數變多就會重新出現。 */
  function noteTermMiss(pinKey, name) {
    const [p, l, si] = String(pinKey).split('/'); if (!PK[p] || si == null) return;
    D.miss = D.miss || {};
    const k = `term|${pinKey}|${name}`, m = D.miss[k] || (D.miss[k] = { p, l, si: +si, name, n: 0 });
    m.n++; m.at = Date.now(); save();
  }
  let tagLes = null;
  function tagLessons() {
    if (tagLes) return tagLes;
    tagLes = {};
    packs.forEach(p => p.lessons.forEach(l => (l.teaches || []).forEach(t => (tagLes[t] = tagLes[t] || []).push({ p, l }))));
    return tagLes;
  }
  function weakPoints() {
    const out = new Map(), known = D.cfg.known || {};
    const add = (key, base, f) => { let x = out.get(key); if (!x) out.set(key, x = Object.assign({ key, n: 0, checks: [], qids: [], terms: 0 }, base)); f(x); };
    Object.entries(D.rev).forEach(([id, r]) => {
      const it = ITEMS[id]; if (!it || it.k !== 'check' || !(r.w > 0)) return;
      const p = PK[it.p], l = p?.lessons.find(x => x.id === it.l); if (!l || !C.SUBJECTS[p.subject]) return;
      const si = l.steps.findIndex(st => st === it.c || (st.type === 'practice' && (st.checks || []).includes(it.c)));
      let ci = -1;
      if (si >= 0 && l.steps[si].type !== 'practice') for (let j = si; j >= 0; j--) if (l.steps[j].type === 'card') { ci = j; break; }
      const key = ci >= 0 ? `card|${p.id}|${l.id}|${ci}` : `les|${p.id}|${l.id}`;
      add(key, { kind: ci >= 0 ? 'card' : 'lesson', p, l, si: ci >= 0 ? ci : Math.max(0, si), title: ci >= 0 ? l.steps[ci].title : l.title }, x => { x.n += r.w; x.checks.push(id); });
    });
    Object.values(D.miss || {}).forEach(m => {
      const p = PK[m.p], l = p?.lessons.find(x => x.id === m.l), st = l?.steps[m.si];
      if (!st || st.type !== 'diagram' || !C.SUBJECTS[p.subject]) return;
      const i = st.points.findIndex(pt => pt.name === m.name); if (i < 0) return;
      add(`term|${m.p}|${m.l}|${m.si}|${m.name}`, { kind: 'term', p, l, s: st, i, si: m.si, title: m.name }, x => { x.n += m.n; x.terms += m.n; });
    });
    const TL = tagLessons();
    Object.entries(Store.wrong).forEach(([qid, w]) => {
      const q = Store.Q[qid]; if (!q || w.done) return;
      const subj = (Store.EX[q.exam] || {}).subj;
      const tags = String(q.tag || '').split('、').map(t => t.trim()).filter(Boolean);
      const tg = tags.find(t => (TL[t] || []).some(x => x.p.subject === subj)); if (!tg) return;
      const ls = TL[tg].filter(x => x.p.subject === subj && C.SUBJECTS[x.p.subject]); if (!ls.length) return;
      add(`tag|${subj}|${tg}`, { kind: 'tag', p: ls[0].p, l: ls[0].l, lessons: ls, si: 0, title: tg }, x => { x.n += Math.max(1, w.n || 0); x.qids.push(qid); });
    });
    return [...out.values()].filter(x => !(known[x.key] >= x.n)).sort((a, b) => b.n - a.n || a.title.localeCompare(b.title));
  }
  const WK_KIND = { card: '概念', lesson: '整課', term: '構造名稱', tag: '題庫考點' };
  function weakBody(x) {
    const missed = x.checks.map(id => ITEMS[id]?.c).filter(Boolean);
    const missedHTML = missed.length ? `<h5>你答錯的題目</h5>${missed.map(c => `<div class="knowledge-page-check">${checkAnswerHTML(c)}</div>`).join('')}` : '';
    const qHTML = x.qids.length ? `<h5>錯題本裡的題目</h5>${x.qids.map(id => { const q = Store.Q[id], ex = Store.EX[q.exam]; return `<button type="button" class="cram-question-link" data-related-q="${U.esc(id)}"><span><b class="tag">題庫題</b> ${U.esc(QV.exLabel(ex))}・第 ${U.esc(q.n)} 題</span><span class="dim small-t">${U.esc(String(q.stem || '圖片題').replace(/【[^】]*】\s*/, '').replace(/\s+/g, ' ').slice(0, 100))}</span></button>`; }).join('')}` : '';
    if (x.kind === 'card') return noteCard(x.p, x.l, x.l.steps[x.si]) + missedHTML;
    if (x.kind === 'term') return knowledgeCard({ r: termRef(x.p, x.l, x.s, x.s.points[x.i]), p: x.p, l: x.l, s: x.s, i: x.i });
    if (x.kind === 'tag') {
      const kw = x.title.toLowerCase();
      const cards = x.lessons.flatMap(({ p, l }) => l.steps.filter(st => st.type === 'card' && noteText(st).includes(kw)).slice(0, 2).map(st => noteCard(p, l, st)));
      return `<p class="small-t">有教這個考點的課：${x.lessons.map(({ p, l }) => `<button type="button" class="px-btn small" data-wk-go="${U.esc(JSON.stringify([p.id, l.id]))}">${U.esc(p.title)} › ${U.esc(l.title)}</button>`).join(' ')}</p>${cards.join('')}${qHTML}`;
    }
    return `<p class="small-t">這幾題出現在「${U.esc(x.l.title)}」的實戰，建議回到那一課再看一次。</p>${missedHTML}`;
  }
  function weakSection(cf) {
    const all = weakPoints(), list = all.filter(x => cf.s === 'all' || x.p.subject === cf.s);
    const shown = list.slice(0, cf.wk || 12);
    const row = x => `<article class="weak-pt" data-wk="${U.esc(x.key)}">
        <div class="row"><span class="tag">${WK_KIND[x.kind]}</span><b class="weak-t">${inl(x.title)}</b><span class="grow"></span><span class="red-t small-t">錯 ${x.n} 次</span></div>
        <div class="dim small-t">${U.esc(C.SUBJECTS[x.p.subject].name)}・${U.esc(x.p.title)}${x.kind === 'tag' ? '' : ` › ${U.esc(x.l.title)}`}${x.checks.length ? `・檢核題 ${x.checks.length}` : ''}${x.qids.length ? `・題庫題 ${x.qids.length}` : ''}${x.terms ? `・圖解點錯 ${x.terms} 次` : ''}</div>
        <div class="row weak-act"><button type="button" class="px-btn small blue" data-wk-show aria-expanded="false">📘 看重點</button>
          ${x.checks.length ? `<button type="button" class="px-btn small" data-wk-run>🔁 再練（${x.checks.length} 題）</button>` : ''}
          ${x.qids.length ? `<button type="button" class="px-btn small" data-wk-bank>📚 練題庫題（${x.qids.length}）</button>` : ''}
          ${x.kind === 'tag' ? '' : `<button type="button" class="px-btn small" data-wk-page>${x.kind === 'term' ? '🔍 回圖解再認一次' : '回到這一頁 ▶'}</button>`}
          <span class="grow"></span><button type="button" class="px-btn small green" data-wk-ok>✓ 我懂了</button></div>
        <div class="weak-body" hidden></div></article>`;
    return { all, list, html: `<section class="weak-sec panel dark mt"><h3>🎯 弱點知識點 <span class="dim small-t">${list.length} 個</span></h3>
      <p class="dim small-t">從你在學習模式答錯的檢核題、圖解辨識點錯的構造，以及題庫錯題本對得到課程的題目整理出來。先「看重點」回到原本的教材，再「練」一次；懂了按「我懂了」，之後再錯會重新出現。</p>
      ${shown.length ? `<div class="weak-list">${shown.map(row).join('')}</div>` : `<p class="dim">${all.length ? '這個科目目前沒有弱點，太好了！' : '目前沒有弱點紀錄。在學習模式答錯的題目、圖解點錯的構造，會自動整理到這裡。'}</p>`}
      ${list.length > shown.length ? `<div class="row mt"><button type="button" class="px-btn small" id="wkMore">再顯示 ${Math.min(12, list.length - shown.length)} 個</button></div>` : ''}</section>` };
  }
  function bindWeak(body, cf, list, re) {
    const find = el => list.find(x => x.key === el.closest('[data-wk]').dataset.wk);
    body.onclick = e => {
      const t = e.target.closest('[data-wk-show],[data-wk-run],[data-wk-bank],[data-wk-page],[data-wk-ok],[data-wk-go],[data-related-q],#wkMore');
      if (!t || !body.contains(t)) return;
      if (t.id === 'wkMore') { cf.wk = (cf.wk || 12) + 12; re(); return; }
      if (t.hasAttribute('data-related-q')) { const q = Store.Q[t.dataset.relatedQ]; if (q) QV.previewModal(q); return; }
      if (t.hasAttribute('data-wk-go')) { const [pid, lid] = JSON.parse(t.dataset.wkGo), p = PK[pid], l = p?.lessons.find(y => y.id === lid); if (l) { SFX.play('click'); play(p, l); } return; }
      const x = find(t); if (!x) return;
      SFX.play('click');
      if (t.hasAttribute('data-wk-show')) {
        const box = t.closest('[data-wk]').querySelector('.weak-body'), open = box.hidden;
        if (open && !box.childElementCount) { box.innerHTML = weakBody(x); if (typeof GLOSS !== 'undefined') GLOSS.scan(box); }
        box.hidden = !open; t.setAttribute('aria-expanded', String(open)); t.textContent = open ? '📘 收起' : '📘 看重點';
      } else if (t.hasAttribute('data-wk-run')) reviewRun(U.shuffle(x.checks.slice()));
      else if (t.hasAttribute('data-wk-bank')) Screens.startRun({ mode: 'list', title: `弱點練習：${x.title}`, ids: x.qids.slice(), types: ['single', 'multi', 'fill', 'open'], count: x.qids.length });
      else if (t.hasAttribute('data-wk-page')) { openPage = { key: lkey(x.p, x.l), i: x.si }; play(x.p, x.l); }
      else if (t.hasAttribute('data-wk-ok')) { D.cfg.known = D.cfg.known || {}; D.cfg.known[x.key] = x.n; re(); U.toast('好，之後再錯才會重新出現'); }
    };
  }
  function reviewHome() {
    const body = U.$('#learnBody');
    const cf = D.cfg.rv = Object.assign({ s: 'all', r: '', l: '', mode: 'due', n: 20 }, D.cfg.rv || {});
    const now = Date.now();
    const all = Object.keys(D.rev).filter(id => ITEMS[id] && PK[ITEMS[id].p]);
    const isDue = id => D.rev[id].due <= now;
    const totalDue = all.filter(isDue).length;
    const weakAll = weakPoints();
    const subs = [...new Set(all.map(id => PK[ITEMS[id].p].subject).concat(weakAll.map(x => x.p.subject)))].filter(s => C.SUBJECTS[s]);
    if (cf.s !== 'all' && !subs.includes(cf.s)) Object.assign(cf, { s: 'all', r: '', l: '' });
    const inS = cf.s === 'all' ? all : all.filter(id => PK[ITEMS[id].p].subject === cf.s);
    const inR = (id, r) => {
      if (!r) return true;
      const p = PK[ITEMS[id].p];
      if (r.startsWith('p:')) return p.id === r.slice(2);
      const [s, ...g] = r.slice(2).split(RSEP), rp = relPath(p);
      return p.subject === s && g.every((x, i) => rp[i] === x);
    };
    // 範圍選單：依單元原本順序列出 path 各層與單元（只列有複習卡的）
    const ropts = [];
    if (cf.s !== 'all') {
      const seen = new Set(), has = new Set(inS.map(id => ITEMS[id].p));
      packs.forEach(p => {
        if (p.subject !== cf.s || !has.has(p.id)) return;
        const rp = relPath(p);
        rp.forEach((name, k) => { const v = 'g:' + [cf.s, ...rp.slice(0, k + 1)].join(RSEP); if (!seen.has(v)) { seen.add(v); ropts.push({ v, label: name, d: k, g: 1 }); } });
        ropts.push({ v: 'p:' + p.id, label: p.title, d: rp.length });
      });
    }
    if (cf.r && !ropts.some(o => o.v === cf.r)) Object.assign(cf, { r: '', l: '' });
    const inRange = inS.filter(id => inR(id, cf.r));
    const lpack = cf.r.startsWith('p:') ? PK[cf.r.slice(2)] : null;
    const lopts = lpack ? lpack.lessons.filter(l => inRange.some(id => ITEMS[id].l === l.id)) : [];
    if (cf.l && !lopts.some(l => l.id === cf.l)) cf.l = '';
    const scope = cf.l ? inRange.filter(id => ITEMS[id].l === cf.l) : inRange;
    const sDue = scope.filter(isDue);
    const pool = cf.mode === 'due' ? sDue : U.shuffle(sDue).concat(U.shuffle(scope.filter(id => !isDue(id))).sort((a, b) => D.rev[a].box - D.rev[b].box));
    const take = cf.n ? Math.min(cf.n, pool.length) : pool.length;
    const cnt = ids => `到期 ${ids.filter(isDue).length}／共 ${ids.length}`;
    const boxes = BOX_DAYS.slice(1).map((d, i) => scope.filter(id => D.rev[id].box === i + 1).length);
    const soon = scope.filter(id => D.rev[id].due > now && D.rev[id].due < now + DAY).length;
    const narrowed = cf.s !== 'all' || cf.r || cf.l;
    const weak = weakSection(cf);
    body.innerHTML = `<div class="row rv-subj">${[['all', '全部科目']].concat(subs.map(x => [x, C.SUBJECTS[x].name])).map(([v, l]) => `<span class="chip ${cf.s === v ? 'on' : ''}" data-rvs="${v}">${l}</span>`).join('')}</div>
      ${weak.html}
      <section class="rv-sec panel dark mt"><div class="row"><div><h3 style="margin:0">🗓 記憶卡複習：今天到期 <span class="gold-t">${totalDue}</span> 張${narrowed ? `<span class="dim small-t">（此範圍到期 ${sDue.length} 張）</span>` : ''}</h3>
        <div class="dim small-t">把學過的重點和答錯過的檢核題，照遺忘曲線排時間再考你一次：答錯的題當天就排進來；上完一課，那課的記憶卡隔天開始出現。答對了下次隔久一點（1、2、4、7、15、30 天），答錯就從明天重新開始。</div></div>
        <span class="grow"></span><button class="px-btn gold big" id="rvGo" ${take ? '' : 'disabled'}>開始複習${take ? `（${take} 張）` : ''} ▶</button></div>
      <div class="rv-scope mt">
        <div class="row">
          <label class="small-t">範圍 <select class="px-in" id="rvR" ${cf.s === 'all' ? 'disabled' : ''}><option value="">${cf.s === 'all' ? '先選科目再縮小範圍' : `整個科目（${cnt(inS)}）`}</option>${ropts.map(o => `<option value="${U.esc(o.v)}" ${cf.r === o.v ? 'selected' : ''}>${'　'.repeat(o.d)}${o.g ? '📁 ' : '📘 '}${U.esc(o.label)}（${cnt(inS.filter(id => inR(id, o.v)))}）</option>`).join('')}</select></label>
          ${lopts.length ? `<label class="small-t">課 <select class="px-in" id="rvL"><option value="">整個單元（${cnt(inRange)}）</option>${lopts.map(l => `<option value="${U.esc(l.id)}" ${cf.l === l.id ? 'selected' : ''}>${U.esc(l.title)}（${cnt(inRange.filter(id => ITEMS[id].l === l.id))}）</option>`).join('')}</select></label>` : ''}
        </div>
        <div class="row mt"><span class="small-t">卡片</span>${[['due', '只複習到期的'], ['all', '全部（提前複習）']].map(([v, l]) => `<span class="chip ${cf.mode === v ? 'on' : ''}" data-rvm="${v}">${l}</span>`).join('')}
          <span class="small-t" style="margin-left:12px">一次</span>${[10, 20, 50, 0].map(v => `<span class="chip ${cf.n === v ? 'on' : ''}" data-rvn="${v}">${v || '不限'}</span>`).join('')}</div>
        ${cf.mode === 'all' ? '<div class="dim small-t">提前複習：到期的先出；還沒到期的卡答對不會升盒（不打亂排程），答錯照樣回第 1 盒。</div>' : ''}
      </div>
      <div class="rv-boxes mt" title="每一格是「下次多久後再考」：越右邊代表越熟">${boxes.map((n, i) => `<div class="rv-box"><b>${n}</b><small>${BOX_DAYS[i + 1]} 天後<br>再考</small></div>`).join('')}</div>
      <p class="dim small-t">${narrowed ? '此範圍' : '全部'}共 ${scope.length} 張・24 小時內還會到期 ${soon} 張・累計複習 ${D.stat.reviews} 次</p></section>`;
    bindWeak(body, cf, weak.list, () => { save(); reviewHome(); });
    const re = () => { save(); reviewHome(); };
    U.$$('[data-rvs]', body).forEach(c => c.onclick = () => { SFX.play('click'); Object.assign(cf, { s: c.dataset.rvs, r: '', l: '' }); re(); });
    U.$$('[data-rvm]', body).forEach(c => c.onclick = () => { SFX.play('click'); cf.mode = c.dataset.rvm; re(); });
    U.$$('[data-rvn]', body).forEach(c => c.onclick = () => { SFX.play('click'); cf.n = +c.dataset.rvn; re(); });
    U.$('#rvR').onchange = e => { cf.r = e.target.value; cf.l = ''; re(); };
    const ls = U.$('#rvL'); if (ls) ls.onchange = e => { cf.l = e.target.value; re(); };
    U.$('#rvGo').onclick = () => reviewRun(U.shuffle(pool.slice(0, take)));
  }
  function reviewRun(ids) {
    cleanup();
    let i = 0, right = 0;
    scr().innerHTML = `<div class="panel learn lp">
      <div class="row lp-head"><button class="px-btn small" id="lpExit">✕ 結束</button><div class="grow lp-title"><b>複習</b></div><button class="px-btn small" data-read-toggle title="閱讀模式：正文改成米色紙張底，長時間閱讀比較舒服">${readLight() ? '🌙 深色' : '📖 閱讀模式'}</button><span class="lp-cnt" id="lpCnt"></span></div>
      <div class="bar" style="height:10px"><i id="rvBar" style="width:0;background:var(--green)"></i></div>
      <div class="lp-body" id="lpBody"></div>
      <div class="lp-foot">${petBox()}<span class="grow"></span><button class="px-btn gold big" id="lpNext" disabled>下一張 ▶</button></div></div>`;
    const next = U.$('#lpNext');
    U.$('#lpExit').onclick = () => { cleanup(); save(); tab = 'review'; screen(); };
    keyH = e => {
      if (document.querySelector('.modal-bg') || !document.body.contains(next)) return;
      if (e.target.closest('[data-knowledge-star]')) return;
      if (e.target.closest('.psheet')) return;   // 考點整理頁：按鈕與輸入框照原生行為，不觸發「繼續」
      const body = U.$('#lpBody');
      if (body && body._key && e.target.tagName !== 'INPUT' && e.target.tagName !== 'TEXTAREA' && body._key(e)) { e.preventDefault(); return; }
      if ((e.key === 'Enter' || e.key === ' ') && !next.disabled && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); next.click(); }
    };
    document.addEventListener('keydown', keyH);
    say('來複習吧！記得的就升級～');
    function show() {
      if (i >= ids.length) return done();
      const id = ids[i], it = ITEMS[id], p = PK[it.p], l = p.lessons.find(x => x.id === it.l);
      U.$('#lpCnt').textContent = `${i + 1} / ${ids.length}`;
      U.$('#rvBar').style.width = U.pct(i, ids.length) + '%';
      const body = U.$('#lpBody'); body._key = null;
      body.dataset.glossary=JSON.stringify([p.id,l?.id]);
      next.disabled = true;
      const from = `<div class="dim small-t">${C.SUBJECTS[p.subject].name}・${U.esc(p.title)}・${U.esc(l ? l.title : '')}　<span class="tag">第 ${D.rev[id].box} 盒</span></div>`;
      const early = D.rev[id].due > Date.now(); // 提前複習：答對不升盒，答錯照樣回第 1 盒
      const after = ok => { if (early && ok) D.rev[id].n++; else gradeRev(id, ok); D.stat.reviews++; if (ok) right++; save(); next.disabled = false; focusNext(); };
      next.onclick = () => { SFX.play('click'); i++; show(); };
      if (it.k === 'flash') {
        body.className = 'lp-body t-card';
        body.innerHTML = from + `<div class="flash big mt" id="fc"><div class="f-front">${inl(it.c.front)}</div><div class="f-back">${inl(it.c.back)}</div></div>
          <div class="row mt" style="justify-content:center" id="fcRow"><button class="px-btn blue" id="fcFlip">翻面 ⏎</button></div>`;
        const fc = U.$('#fc'), row = U.$('#fcRow');
        const flip = () => {
          fc.classList.add('flip'); SFX.play('click');
          row.innerHTML = '<button class="px-btn red" id="fcNo">✘ 忘了（1）</button><button class="px-btn green" id="fcYes">✔ 記得（2）</button>';
          const fin = ok => { row.innerHTML = `<span class="${ok ? 'green-t' : 'red-t'}">${ok ? (early ? '記得！（提前複習，排程不變）' : '升一盒！') : '回到第 1 盒，明天再見。'}</span>`; SFX.play(ok ? 'correct' : 'wrong'); after(ok); body._key = null; };
          U.$('#fcYes').onclick = () => fin(true); U.$('#fcNo').onclick = () => fin(false);
          body._key = e => { if (e.key === '1') { fin(false); return true; } if (e.key === '2') { fin(true); return true; } return false; };
        };
        U.$('#fcFlip').onclick = flip; fc.onclick = () => { if (!fc.classList.contains('flip')) flip(); };
        body._key = e => { if (e.key === 'Enter' || e.key === ' ') { flip(); return true; } return false; };
      } else {
        body.className = 'lp-body t-check';
        body.innerHTML = from + '<div class="lc mt"></div>';
        const box = body.querySelector('.lc');
        renderCheck(box, it.c, { onDone: firstOk => after(firstOk) });
        body._key = e => box._key ? box._key(e) : false;
      }
    }
    function done() {
      cleanup();
      const g = Math.floor(right / 5);
      if (g) Store.addGems(g);
      SFX.play('win');
      scr().innerHTML = `<div class="panel learn center"><h2>複習完成！</h2><p>記得 <b class="green-t">${right}</b> / ${ids.length} 張${g ? `・獲得 <b class="purple-t">${g}</b> 魂晶` : ''}</p>
        <div class="row mt" style="justify-content:center"><button class="px-btn gold" id="rvBack">回學習模式</button></div></div>`;
      U.$('#rvBack').onclick = () => { tab = 'review'; screen(); };
    }
    show();
  }

  /* ---------- 知識筆記：讀過的概念卡 ----------
   * 科目 → path 各層 → 單元 → 課 → 卡片，和課程列表同一套樹；可篩科目、搜尋卡片內容（只列出命中的卡）。
   * 課的卡片在展開時才產生，避免一次畫上百課。展開狀態記在 D.cfg.open（"n:" 開頭）。 */
  let noteSubj = 'all', noteQ = '';
  const noteText = s => [s.title, s.body, ...(s.focus ? [...s.focus.pairs.flat(), s.focus.memory, s.focus.trap] : []), ...(s.keys || []), ...(s.exam || []), s.demo, ...(s.points || []).map(x => typeof x === 'string' ? x : [x.name, x.desc].join(' '))].join(' ').toLowerCase();
  const formulaText = n => [n.title, n.intro, n.conventions, n.recap, n.source, n.reminders, ...(n.items || []).flatMap(f => [f.name, ...(f.equations || []), f.use, f.tip]), ...(n.formulas || []).flatMap(f => [f.name, ...(f.equations || []), f.symbols, f.intuition, f.warmup, f.derivation, f.memory, f.example, f.pitfall])].join(' ').toLowerCase();
  const relatedIds = item => [...new Set(Array.isArray(item.qids) ? item.qids : Array.isArray(item.evidence?.questionIds) ? item.evidence.questionIds : [])].filter(id => typeof id === 'string' && Store.Q[id]);
  const relatedSource=()=> 'practice';
  function relatedLinks(item, type = 'cram') {
    const ids = relatedIds(item);
    if (!ids.length) return '';
    const teachers = ids.filter(id => relatedSource(Store.Q[id]) === 'teacher').length;
    return `<details class="note-related ${type}-related" data-related-ids="${U.esc(JSON.stringify(ids))}"><summary>相關題（${ids.length}${teachers ? `；老師講義 ${teachers}` : ''}）— 點此展開</summary>${item.relatedHint ? `<p class="dim small-t">${U.esc(item.relatedHint)}</p>` : ''}<div class="cram-related-list"></div></details>`;
  }
  function examCramNote(p, n, key, isOpen) {
    const k = key + '/@' + n.id;
    return `<details class="ltree lnote-cram" data-k="${U.esc(k)}" data-cram-pack="${U.esc(p.id)}" ${isOpen(k, false) ? 'open' : ''}>
      <summary><span class="ltree-n">${U.esc(n.title)}</span><span class="grow"></span><span class="dim small-t">${n.items.length} 個重點</span></summary>
      <div class="ltree-in exam-cram">${md(n.intro)}${n.items.map((item, i) => `<article class="cram-item"><div class="cram-head"><h4>${i + 1}. ${U.esc(item.name)}</h4>${item.evidence?.count ? `<span class="dim small-t">相關題 ${U.esc(item.evidence.count)}</span>` : ''}</div>
        <div class="formula-equations">${item.equations.map(eq => `<code>${U.esc(eq)}</code>`).join('')}</div><p><b>用在：</b>${U.esc(item.use)}</p><p><b>別錯：</b>${U.esc(item.tip)}</p>${relatedLinks(item)}</article>`).join('')}
        ${n.reminders ? `<div class="cram-reminders">${md(n.reminders)}</div>` : ''}${n.source ? `<p class="dim small-t">${U.esc(n.source)}</p>` : ''}
        ${(n.references || []).length ? `<p class="dim small-t">${n.references.filter(r => /^https:\/\//.test(r.url)).map(r => `<a href="${U.esc(r.url)}" target="_blank" rel="noopener noreferrer">${U.esc(r.title)}</a>`).join('、')}</p>` : ''}</div></details>`;
  }
  function formulaNote(p, n, key, isOpen) {
    const k = key + '/@' + n.id;
    return `<details class="ltree lnote-summary" data-k="${U.esc(k)}" data-formula-pack="${U.esc(p.id)}" ${isOpen(k, false) ? 'open' : ''}>
      <summary><span class="ltree-n">${U.esc(n.title)}</span><span class="grow"></span><span class="dim small-t">${n.formulas.length} 組公式</span></summary>
      <div class="ltree-in formula-note">${md(n.intro)}<h4>先看有哪些公式</h4>
        <ol class="formula-index">${n.formulas.map(f => `<li><a href="#${U.esc(p.id + '-' + n.id + '-' + f.id)}" data-formula-jump><span>${U.esc(f.name)}</span><span class="formula-equations">${f.equations.map(eq => `<code>${U.esc(eq)}</code>`).join('')}</span></a></li>`).join('')}</ol>
        <div class="formula-conventions"><h4>代公式前先統一符號</h4>${md(n.conventions)}</div><h4>逐條理解與記憶</h4><p class="dim small-t">點公式列表可跳到對應講解；點下方標題可展開或收合。</p>
        ${n.formulas.map(f => `<details class="formula-explanation" id="${U.esc(p.id + '-' + n.id + '-' + f.id)}"><summary>${U.esc(f.name)}<span class="formula-equations">${f.equations.map(eq => `<code>${U.esc(eq)}</code>`).join('')}</span></summary>
          <div class="formula-body"><h5>先用生活畫面理解</h5>${md(f.intuition)}<h5>公式裡的字母是誰</h5>${md(f.symbols)}${f.warmup ? `<h5>先用簡單數字練一次</h5>${md(f.warmup)}` : ''}<h5>套到這個單元的例子</h5>${md(f.example)}${f.derivation ? `<details class="formula-logic"><summary>想再懂多一點：公式怎麼來的</summary>${md(f.derivation)}</details>` : ''}<h5>一行記法</h5>${md(f.memory)}<h5>最容易弄錯的地方</h5>${md(f.pitfall)}${relatedLinks(f, 'formula')}</div></details>`).join('')}
        <div class="formula-conventions"><h4>整個單元怎麼串起來</h4>${md(n.recap)}</div>
        ${(n.references || []).length ? `<p class="dim small-t">核對來源：${n.references.filter(r => /^https:\/\//.test(r.url)).map(r => `<a href="${U.esc(r.url)}" target="_blank" rel="noopener noreferrer">${U.esc(r.title)}</a>`).join('、')}。符號沿用本課程。</p>` : ''}</div></details>`;
  }
  /* 概念卡的「考試重點」與「示範」：兩者都是選填，寫在同一張卡裡，學習時與筆記頁都會顯示 */
  // 卡片內文：body 裡單獨一行 [[img]] 時，圖片放在那個位置（先讀一句話再看圖）；沒有就照舊放最上面
  /* 配對卡：先看左右對應，記法、易混淆處與完整解釋依序在下，解釋預設收合 */
  const pairHTML = (a, b) => `<span translate="no">${inl(a)}</span><i aria-hidden="true">→</i><b translate="no">${b}</b>`;
  function focusCard(s) {
    const f = s.focus;
    return `<section class="focus-card">${imgsHTML(s.img)}${f.pairs.map(([a, b]) => `<div class="focus-pair">${pairHTML(a, inl(b))}</div>`).join('')}${
      f.memory ? `<div class="focus-memory">🧠 <span translate="no">${inl(f.memory)}</span></div>` : ''}${
      f.trap ? `<div class="focus-trap"><b>別搞混</b>　<span translate="no">${inl(f.trap)}</span></div>` : ''}<details><summary>為什麼／完整說明</summary>${md(s.body)}</details></section>`;
  }
  // 焦點在卡片內的按鈕或收合標題時，Enter 和空白鍵只操作那個元件，不觸發全域的「繼續」。
  const focusKeys = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest?.('.focus-card')) e.stopPropagation(); };
  /* 遮答速記：每頁 6 組，答案揭開前不放進畫面，避免先看到或被朗讀 */
  function renderRecall(body, head, s) {
    const PER = 6, pages = Math.ceil(s.pairs.length / PER);
    const draw = page => {
      const items = s.pairs.slice(page * PER, page * PER + PER);
      body.innerHTML = head + `<h3>${U.esc(s.title)}</h3>${md(s.body)}<section class="focus-card">${items.map(([a]) => `<button type="button" class="focus-pair" aria-expanded="false"></button>`).join('')}
        <div class="row focus-tools"><button class="px-btn small" data-all></button>${pages > 1 ? `<span class="grow"></span><button class="px-btn small" data-prev ${page ? '' : 'disabled'}>上一頁</button><span>${page + 1} / ${pages}</span><button class="px-btn small" data-more ${page + 1 < pages ? '' : 'disabled'}>下一頁</button>` : ''}</div></section>`;
      body.querySelector('.focus-card').onkeydown = focusKeys;
      const cards = U.$$('.focus-pair', body), all = body.querySelector('[data-all]');
      const shown = c => c.getAttribute('aria-expanded') === 'true';
      const set = (c, i, on) => {
        c.setAttribute('aria-expanded', String(on));
        c.innerHTML = on ? pairHTML(items[i][0], inl(items[i][1])) : `<span translate="no">${inl(items[i][0])}</span><i aria-hidden="true">→</i><b>點我看答案</b>`;
        all.textContent = cards.every(shown) ? '全部遮住' : '全部顯示';
      };
      cards.forEach((c, i) => { set(c, i, false); c.onclick = () => { SFX.play('click'); set(c, i, !shown(c)); }; });
      all.onclick = () => { const on = !cards.every(shown); cards.forEach((c, i) => set(c, i, on)); };
      if (pages > 1) {
        body.querySelector('[data-prev]').onclick = () => draw(page - 1);
        body.querySelector('[data-more]').onclick = () => draw(page + 1);
      }
    };
    draw(0);
  }
  function cardBody(s) {
    if (s.focus) return focusCard(s);
    const pics = imgsHTML(s.img, s.img_source || s.source), parts = String(s.body || '').split(/^[ \t]*\[\[img\]\][ \t]*$/m);
    return parts.length > 1 ? md(parts[0]) + pics + md(parts.slice(1).join('\n')) : pics + md(s.body);
  }
  // 框的標題已經寫了「考試重點／示範」，內文開頭重複的「**考法**：」「**示範**：」不再顯示
  const dropLead = (t, w) => String(t).replace(new RegExp(`^(\\*\\*)?${w}(\\*\\*)?[:：]\\s*`, 'gm'), '');
  function examDemoHTML(s) {
    return ((s.exam || []).length ? `<div class="lp-exam"><b>🎯 考試重點</b><ul>${s.exam.map(k => `<li>${inl(dropLead(k, '考法'))}</li>`).join('')}</ul></div>` : '') +
      (s.demo ? `<div class="lp-demo"><b>✏️ 示範</b>${md(dropLead(s.demo, '示範'))}</div>` : '');
  }
  function noteCard(p,l,s){
    return noteContent(p,l,s).replace('<div class="lnote-card"', '<div class="lnote-card" data-glossary="'+U.esc(JSON.stringify([p.id,l.id]))+'"')
  }
  function noteContent(p, l, s) {
    return s.type === 'card' ? `<div class="lnote-card"><h4>📘 ${U.esc(s.title)}</h4>${cardBody(s)}${(s.keys || []).length ? `<div class="lp-keys"><ul>${s.keys.map(k => `<li>${inl(k)}</li>`).join('')}</ul></div>` : ''}${examDemoHTML(s)}</div>`
      : s.type === 'diagram' ? `<div class="lnote-card" data-diagram-context="${U.esc(JSON.stringify([p.id, l.id, l.steps.indexOf(s)]))}"><h4>🔍 ${U.esc(s.title || '圖解')}</h4><div class="dg-wrap small"><img src="${U.esc(U.img(s.img))}" alt="">${s.points.map((pt, i) => { const o = ((D.pins || {})[`${p.id}/${l.id}/${l.steps.indexOf(s)}`] || {})[i] || [pt.x, pt.y]; return o[0] == null ? '' : `<span class="dg-pin" style="left:${o[0]}%;top:${o[1]}%">${i + 1}</span>`; }).join('')}</div><ol class="small-t">${s.points.map(pt => `<li><b>${U.esc(pt.name)}</b>${pt.desc ? '：' + inl(pt.desc) : ''}</li>`).join('')}</ol></div>`
      : `<div class="lnote-card"><h4>⭐ 本課重點</h4><ol>${s.points.map(x => `<li>${inl(x)}</li>`).join('')}</ol></div>`;
  }
  let knowledgeUnit = '', knowledgeType = 'all', knowledgePage = 0;
  function checkAnswerHTML(c) {
    const answer = c.kind === 'name' ? `${c.zh[0]} ／ ${c.en[0]}` : c.kind === 'single' ? c.choices[c.answer] : c.kind === 'multi' ? c.answer.map(i => c.choices[i]).join(' ／ ') : c.kind === 'tf' ? (c.answer ? '對' : '錯') : c.kind === 'order' ? c.items.join(' → ') : [].concat(c.answer).join(' ／ ');
    return `<h4>${inl(c.q)}</h4>${imgsHTML(c.img, c.img_source)}${c.choices ? `<ol>${c.choices.map(t => `<li>${inl(t)}</li>`).join('')}</ol>` : ''}<div class="knowledge-answer"><b class="gold-t">正確答案</b>${md(answer)}${c.explain ? md(c.explain) : ''}</div>`;
  }
  /* 收藏的整頁：照原頁內容顯示（範例步驟全部展開、檢核題附答案；圖解、互動、字母卡在畫面放好後再接上） */
  function pageCard(x) {
    const { r, p, l, pg: s, pi } = x, ttl = stepTitle(s, l);
    const qlink = id => { const q = Store.Q[id], ex = q && Store.EX[q.exam]; return q && ex ? `<button type="button" class="cram-question-link" data-related-q="${U.esc(id)}"><span><b class="tag">題庫題</b> ${U.esc(QV.exLabel(ex))}・第 ${U.esc(q.n)} 題</span><span class="dim small-t">${U.esc(String(q.stem || '圖片題').replace(/【[^】]*】\s*/, '').replace(/\s+/g, ' ').slice(0, 100))}</span></button>` : ''; };
    let content;
    if (s.type === 'card' || s.type === 'recap') content = noteCard(p, l, s);
    else if (s.type === 'intro') content = `<div class="lnote-card"><h4>${U.esc(ttl)}</h4>${s.img ? cardBody(s) : md(s.body)}${(l.goals || []).length ? `<div class="lp-goals"><b>🎯 這課學完你會：</b><ul>${l.goals.map(g => `<li>${inl(g)}</li>`).join('')}</ul></div>` : ''}</div>`;
    else if (s.type === 'example') content = `<div class="lnote-card"><h4>🧩 ${U.esc(ttl)}</h4><div class="lp-prob">${md(s.problem)}</div><div class="lp-steps">${(s.steps || []).map((t, k) => `<div class="lp-step"><b>${k + 1}</b><div>${md(t)}</div></div>`).join('')}${s.answer ? `<div class="lp-exans">✅ ${md(s.answer)}</div>` : ''}</div></div>`;
    else if (s.type === 'check') content = `<div class="lnote-card">${checkAnswerHTML(s)}</div>`;
    else if (s.type === 'practice') content = `<div class="lnote-card"><h4>⚔ ${U.esc(ttl)}</h4>${(s.qids || []).map(qlink).join('')}${(s.checks || []).map(c => `<div class="knowledge-page-check">${checkAnswerHTML(c)}</div>`).join('')}${!(s.qids || []).length && !(s.checks || []).length ? '<p class="dim small-t">這一頁的題目是從題庫隨機抽的，到課程裡練習。</p>' : ''}</div>`;
    else content = `<div class="knowledge-page-live" data-page-live="${U.esc(JSON.stringify([p.id, l.id, pi]))}"></div>`;
    return `<article class="knowledge-card knowledge-page" data-glossary="${U.esc(JSON.stringify([p.id,l.id]))}"><div class="row"><span class="tag">${STEP[s.type].ic} ${STEP[s.type].name}頁</span><span class="grow"></span><button type="button" class="px-btn small" data-open-page="${U.esc(JSON.stringify([p.id, l.id, pi]))}">到這一頁 ▶</button>${starButton(r)}</div><p class="dim small-t">${U.esc(p.title)} › ${U.esc(l.title)}・第 ${pi + 1} 頁</p>${content}</article>`;
  }
  function knowledgeCard(x) {
    if (x.pg) return pageCard(x);
    if (x.r.kind === 'ai') { const { r, p, l } = x; return `<article class="lnote-card knowledge-card knowledge-ai"><div class="row"><span class="tag">AI 問答</span><span class="grow"></span><button type="button" class="px-btn small" data-open-page="${U.esc(JSON.stringify([p.id, l.id, 0]))}">到這一課 ▶</button>${starButton(r)}</div><p class="dim small-t">${U.esc(C.SUBJECTS[p.subject].name)} › ${U.esc(p.title)} › ${U.esc(l.title)}</p><p><b>${U.esc(r.q)}</b></p>${CARDS.html(r.a, t => U.md(t, { scrollTables: true }))}<p class="dim small-t">${r.at ? U.esc(new Date(r.at).toLocaleDateString()) : ''}</p></article>`; }
    const { r, p, l, s, i, q, c } = x;
    let content;
    if (s) {
      const pt = s.points[i], pos = ((D.pins || {})[`${p.id}/${l.id}/${l.steps.indexOf(s)}`] || {})[i] || [pt.x, pt.y];
      const placed = pos[0] != null && pos[1] != null && pos.every(v => Number.isFinite(+v));
      content = `<h4>${U.esc(pt.name)}</h4>${pt.desc ? md(pt.desc) : ''}<p class="dim small-t">${U.esc(s.title || '對應圖解')}・標記 ${i + 1}${placed ? '' : '（尚未設定位置）'}</p><div class="dg-wrap knowledge-image"><img loading="lazy" src="${U.esc(U.img(s.img))}" alt="${U.esc(s.title || pt.name)}">${placed ? `<span class="dg-pin knowledge-pin" style="left:${pos[0]}%;top:${pos[1]}%">${i + 1}</span>` : ''}</div>${s.source ? `<div class="lp-src">圖片來源：${lessonText(s.source).replace(/^<div class="md"><p>([\s\S]*)<\/p><\/div>$/, '$1')}</div>` : ''}`;
    } else if (q) content = QV.previewHTML(q) + QV.explainHTML(q);
    else content = checkAnswerHTML(c);
    return `<article class="lnote-card knowledge-card" data-glossary="${U.esc(JSON.stringify([p.id,l.id]))}" ${s ? `data-diagram-context="${U.esc(JSON.stringify([p.id, l.id, l.steps.indexOf(s)]))}"` : ''}><div class="row"><span class="tag">${r.kind === 'term' ? '解剖名稱' : '題目答案'}</span><span class="grow"></span>${starButton(r)}</div><p class="dim small-t">${U.esc(p.title)} › ${U.esc(l.title)}</p>${content}</article>`;
  }
  function knowledgeSection(all, kw) {
    const scoped = all.filter(x => noteSubj === 'all' || x.p.subject === noteSubj);
    const units = [...new Map(scoped.map(x => [x.p.id, x.p])).values()];
    if (knowledgeUnit && !units.some(p => p.id === knowledgeUnit)) knowledgeUnit = '';
    const list = scoped.filter(x => (!knowledgeUnit || x.p.id === knowledgeUnit) && (knowledgeType === 'all' || (knowledgeType === 'answer' ? (x.r.kind === 'question' || x.r.kind === 'check') : x.r.kind === knowledgeType)) && (!kw || [x.title, x.text, x.p.title, x.l.title].join(' ').toLowerCase().includes(kw))).sort((a, b) => (b.r.at || 0) - (a.r.at || 0));
    const pages = Math.max(1, Math.ceil(list.length / 20));
    knowledgePage = Math.min(knowledgePage, pages - 1);
    const terms = scoped.filter(x => x.r.kind === 'term').length, pagesN = scoped.filter(x => x.r.kind === 'page').length, aiN = scoped.filter(x => x.r.kind === 'ai').length;
    return `<section class="knowledge-collection panel dark mt" aria-label="星號收藏與知識比較"><h3>★ 星號收藏・知識比較</h3><p class="dim small-t">${pagesN} 頁・${terms} 個名稱・${scoped.length - terms - pagesN - aiN} 題答案・${aiN} 則 AI 問答。課程每一頁右上角可以「☆ 收藏此頁」；點開名稱後按小星星收藏；練習題看過答案後可加入比較。</p><div class="row knowledge-filters"><label>單元 <select class="px-in" id="knowledgeUnit"><option value="">全部已加星號的單元</option>${units.map(p => `<option value="${U.esc(p.id)}" ${knowledgeUnit === p.id ? 'selected' : ''}>${U.esc(C.SUBJECTS[p.subject].name + ' › ' + p.title)}</option>`).join('')}</select></label><label>內容 <select class="px-in" id="knowledgeType">${[['all', '全部'], ['page', '收藏的頁面'], ['term', '解剖名稱與原圖'], ['answer', '題目答案'], ['ai', 'AI 問答']].map(([v, t]) => `<option value="${v}" ${knowledgeType === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div><p class="dim small-t" aria-live="polite">符合 ${list.length} 筆${list.length > 20 ? `・第 ${knowledgePage + 1} / ${pages} 頁` : ''}</p><div class="knowledge-grid">${list.slice(knowledgePage * 20, (knowledgePage + 1) * 20).map(knowledgeCard).join('') || `<p class="dim">${scoped.length ? '這個篩選下沒有星號項目。' : '還沒有星號收藏。覺得重要的課程頁面，按頁面右上角的「☆ 收藏此頁」就會整頁收在這裡；遇到不熟的名稱，點開名詞後按「☆」，就會連同原圖收在這裡；練習題可在看答案後按「☆ 加入知識比較」。'}</p>`}</div>${pages > 1 ? `<div class="row mt"><button class="px-btn small" id="knowledgePrev" ${knowledgePage ? '' : 'disabled'}>上一頁</button><span>${knowledgePage + 1} / ${pages}</span><button class="px-btn small" id="knowledgeNext" ${knowledgePage < pages - 1 ? '' : 'disabled'}>下一頁</button></div>` : ''}</section>`;
  }
  function notes() {
    const body = U.$('#learnBody');
    const all = [];
    packs.forEach(p => { if (!C.SUBJECTS[p.subject]) return; p.lessons.forEach(l => {
      const st = D.les[lkey(p, l)] || {};
      const reach = st.done ? l.steps.length : (st.i || 0);
      const cards = l.steps.filter((s, i) => i < reach && (s.type === 'card' || s.type === 'recap' || s.type === 'diagram'));
      if (cards.length) all.push({ p, l, cards });
    }); });
    const summaries = packs.filter(p => C.SUBJECTS[p.subject]).flatMap(p => (p.notes || []).filter(n => (n.kind === 'formula-note' && n.formulas?.length) || (n.kind === 'exam-cram' && n.items?.length)).map(n => ({ p, n })));
    const saved = starredItems();
    const subs = [...new Set([...all, ...summaries, ...saved].map(x => x.p.subject))];
    if (noteSubj !== 'all' && !subs.includes(noteSubj)) noteSubj = 'all';
    const kw = noteQ.trim().toLowerCase();
    const list = all.filter(x => noteSubj === 'all' || x.p.subject === noteSubj)
      .map(x => kw ? { ...x, cards: x.cards.filter(s => noteText(s).includes(kw) || x.l.title.toLowerCase().includes(kw) || x.p.title.toLowerCase().includes(kw)) } : x)
      .filter(x => x.cards.length);
    const nCards = list.reduce((a, x) => a + x.cards.length, 0);
    const noteList = summaries.filter(x => (noteSubj === 'all' || x.p.subject === noteSubj) && (!kw || formulaText(x.n).includes(kw) || x.p.title.toLowerCase().includes(kw)));
    const nFormulas = noteList.filter(x => x.n.kind === 'formula-note').length, nCrams = noteList.length - nFormulas;
    // 樹：科目 → path → 單元(pack) → 課
    const tree = [];
    function addPack(p) {
      let sNode = tree.find(n => n.s === p.subject); if (!sNode) tree.push(sNode = { s: p.subject, kids: [], packs: [] });
      const pth = pathOf(p), nm = C.SUBJECTS[p.subject].name;
      let node = sNode; pth.filter(x => x !== nm && x !== p.subject).forEach(name => { let k = node.kids.find(y => y.name === name); if (!k) node.kids.push(k = { name, kids: [], packs: [] }); node = k; });
      let pk = node.packs.find(y => y.p === p); if (!pk) node.packs.push(pk = { p, les: [], notes: [] }); return pk;
    }
    noteList.forEach(x => addPack(x.p).notes.push(x.n));
    list.forEach(x => addPack(x.p).les.push(x));
    sortLabBranches(tree);
    const count = n => n.packs.reduce((a, pk) => a + pk.notes.length + pk.les.reduce((b, x) => b + x.cards.length, 0), 0) + n.kids.reduce((a, c) => a + count(c), 0);
    const LES = {}; let li = 0;
    const isOpen = (k, dflt) => kw ? true : (D.cfg.open[k] ?? dflt);
    const lesNode = (x, k) => { const id = 'n' + (li++); LES[id] = x; const kk = k + '/' + x.l.id, op = isOpen(kk, false);
      return `<details class="ltree lnote-les" data-k="${U.esc(kk)}" data-les="${id}" ${op ? 'open' : ''}><summary><span class="ltree-n">${U.esc(x.l.title)}</span><span class="grow"></span><span class="dim small-t">${x.cards.length} 張</span></summary><div class="ltree-in">${op ? x.cards.map(s => noteCard(x.p, x.l, s)).join('') : ''}</div></details>`; };
    const packContents = (pk, k) => pk.notes.filter(n => n.kind === 'exam-cram').map(n => examCramNote(pk.p, n, k, isOpen)).join('') + pk.notes.filter(n => n.kind === 'formula-note').map(n => formulaNote(pk.p, n, k, isOpen)).join('') + pk.les.map(x => lesNode(x, k)).join('');
    const packNode = (pk, k) => { const kk = k + '/#' + pk.p.id, n = pk.les.reduce((a, x) => a + x.cards.length, 0);
      return `<details class="ltree lnote-pack" data-k="${U.esc(kk)}" ${isOpen(kk, false) ? 'open' : ''}><summary><span class="ltree-n">📗 ${U.esc(pk.p.title)}</span><span class="grow"></span><span class="dim small-t">${pk.les.length} 課・${n} 張${pk.notes.length ? `・${pk.notes.length} 份統整` : ''}</span></summary><div class="ltree-in">${packContents(pk, kk)}</div></details>`; };
    const dirNode = (n, key, depth) => { let k = key + '/' + n.name;
      while (n.kids.length === 1 && !n.packs.length) { const c = n.kids[0]; k += '/' + c.name; n = { name: n.name + ' › ' + c.name, kids: c.kids, packs: c.packs }; }   // 只有一個子層就併成「A › B」
      return `<details class="ltree d${depth}" data-k="${U.esc(k)}" ${isOpen(k, false) ? 'open' : ''}><summary><span class="ltree-n">${U.esc(n.name)}</span><span class="grow"></span><span class="dim small-t">${count(n)} 張</span></summary>
        <div class="ltree-in">${n.kids.map(c => dirNode(c, k, depth + 1)).join('')}${!n.kids.length && n.packs.length === 1 ? packContents(n.packs[0], k + '/#' + n.packs[0].p.id) : n.packs.map(pk => packNode(pk, k)).join('')}</div></details>`; };   // 這層只有一個單元時直接列課，少一層
    body.innerHTML = `<div class="row">${[['all', '全部']].concat(subs.map(x => [x, C.SUBJECTS[x].name])).map(([v, l]) => `<span class="chip ${noteSubj === v ? 'on' : ''}" data-nf="${v}">${l}</span>`).join('')}
        <span class="grow"></span><input class="px-in" id="nSearch" placeholder="搜尋筆記內容（例：Horner、頂點距離）" value="${U.esc(noteQ)}" style="width:min(260px,100%)"></div>
      <div class="row small-t mt"><span class="dim">${kw ? `找到 <b class="gold-t">${nCards}</b> 張卡（${list.length} 課）` : `${list.length} 課・${nCards} 張卡`}${nCrams ? `・${nCrams} 份考前必看` : ''}${nFormulas ? `・${nFormulas} 份公式統整` : ''}</span><span class="grow"></span>${kw ? '' : '<button class="px-btn small" id="nOpenAll">全部展開</button><button class="px-btn small" id="nCloseAll">全部收合</button>'}</div>
      ${knowledgeSection(saved, kw)}
      ${noteList.length ? '<p class="dim small-t">考前必看與公式統整可隨時查閱；課程概念卡仍依學習進度收錄。</p>' : ''}
      ${tree.map(sn => { const S = C.SUBJECTS[sn.s]; return `<h3 class="mt ltree-subj" style="color:${S.color}">${U.esc(S.name)} <span class="dim small-t">${count(sn)} 則筆記</span></h3>
        ${sn.kids.map(c => dirNode(c, 'n:' + sn.s, 0)).join('')}${sn.packs.map(pk => packNode(pk, 'n:' + sn.s)).join('')}`; }).join('') || '<p class="dim">找不到符合的筆記。</p>'}`;
    const fill = d => { const x = LES[d.dataset.les]; const inn = d.querySelector('.ltree-in'); if (x && !inn.childElementCount) inn.innerHTML = x.cards.map(s => noteCard(x.p, x.l, s)).join(''); };
    U.$$('.note-related', body).forEach(d => d.addEventListener('toggle', () => {
      const list = d.querySelector('.cram-related-list');
      if (!d.open || list.childElementCount) return;
      list.innerHTML = JSON.parse(d.dataset.relatedIds).map(id => {
        const q = Store.Q[id], ex = q && Store.EX[q.exam];
        if (!q || !ex) return '<p class="dim small-t">此題尚未載入，請先導入對應題本。</p>';
        const title = QV.exLabel(ex) + '・第 ' + q.n + ' 題';
        const snippet = String(q.stem || '圖片題').replace(/【[^】]*】\s*/, '').replace(/\s+/g, ' ').slice(0, 100);
        const source = relatedSource(q), label = { teacher: '老師講義', exam: '考試題', practice: '單元練習' }[source];
        return `<button type="button" class="cram-question-link" data-related-q="${U.esc(id)}" data-related-source="${source}"><span><b class="tag">${label}</b> ${U.esc(title)}</span><span class="dim small-t">${U.esc(snippet)}</span></button>`;
      }).join('');
    }));
    body.onclick = e => {
      const link = e.target.closest('[data-related-q]'); if (link && body.contains(link)) { const q = Store.Q[link.dataset.relatedQ]; if (q) QV.previewModal(q); return; }
      const op = e.target.closest('[data-open-page]'); if (!op || !body.contains(op)) return;
      const [pid, lid, si] = JSON.parse(op.dataset.openPage), p = PK[pid], l = p?.lessons.find(x => x.id === lid);
      if (l) { SFX.play('click'); openPage = { key: lkey(p, l), i: si }; play(p, l); }
    };
    CARDS.mount(body);
    U.$$('[data-page-live]', body).forEach(el => {
      const [pid, lid, si] = JSON.parse(el.dataset.pageLive), p = PK[pid], l = p?.lessons.find(x => x.id === lid), s = l?.steps[si];
      if (!s) return;
      if (s.type === 'diagram') {
        el.dataset.diagramContext = JSON.stringify([pid, lid, si]);
        renderDiagram(el, `<h4>🔍 ${U.esc(s.title || '圖解')}</h4>`, { ...s, mode: 'explore' }, `${pid}/${lid}/${si}`, { onItem() {}, onWrong() {}, onDone() {} });
        if (typeof GLOSS !== 'undefined') GLOSS.scan(el);
      } else if (s.type === 'recall') renderRecall(el, '', s);
      else if (s.type === 'termlist') renderTermlist(el, '', s);
      else if (s.type === 'interactive') renderInteractive(el, '', s);
      else if (s.type === 'letters') renderLetters(el, '', s);
      else if (s.type === 'flashcards') renderFlashcards(el, '', s, `${pid}/${lid}/${si}`);
      else if (s.type === 'trial') el.innerHTML = '<p>試煉關請在課程中進行。</p>';
      else if (s.type === 'sheet') el.innerHTML = `<h4>${U.esc(stepTitle(s, l))}</h4><p>整頁考點整理請按「到這一頁」在課程中閱讀。</p>`;
      else el.innerHTML = `<h4>${U.esc(stepTitle(s, l))}</h4>${pageText(s) ? md(pageText(s).slice(0, 600)) : ''}`;
    });
    U.$$('[data-formula-jump]', body).forEach(a => a.onclick = e => { e.preventDefault(); const target = document.getElementById(a.getAttribute('href').slice(1)); if (target) { target.open = true; target.scrollIntoView({ block: 'start' }); target.querySelector('summary').focus({ preventScroll: true }); } });
    U.$$('details.ltree', body).forEach(d => d.addEventListener('toggle', e => { if (e.target !== d) return; if (d.open && d.dataset.les) fill(d); if (!kw) { D.cfg.open[d.dataset.k] = d.open; save(); } }));
    U.$$('[data-nf]', body).forEach(c => c.onclick = () => { noteSubj = c.dataset.nf; knowledgePage = 0; SFX.play('click'); notes(); });
    U.$('#knowledgeUnit').onchange = e => { knowledgeUnit = e.target.value; knowledgePage = 0; notes(); };
    U.$('#knowledgeType').onchange = e => { knowledgeType = e.target.value; knowledgePage = 0; notes(); };
    const kp = U.$('#knowledgePrev'), kn = U.$('#knowledgeNext');
    if (kp) kp.onclick = () => { knowledgePage--; notes(); };
    if (kn) kn.onclick = () => { knowledgePage++; notes(); };
    const setAll = on => { U.$$('details.ltree', body).forEach(d => { if (!(on && d.dataset.les)) D.cfg.open[d.dataset.k] = on; }); save(); notes(); };   // 全部展開只展到「課」這層，卡片點開才顯示
    const oa = U.$('#nOpenAll'); if (oa) oa.onclick = () => { SFX.play('click'); setAll(true); };
    const ca = U.$('#nCloseAll'); if (ca) ca.onclick = () => { SFX.play('click'); setAll(false); };
    let tmr; U.$('#nSearch').oninput = e => { clearTimeout(tmr); tmr = setTimeout(() => { if (!e.target.isConnected) return; noteQ = e.target.value; knowledgePage = 0; notes(); const i = U.$('#nSearch'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 300); };
  }

  /* ---------- 學習節奏說明 ---------- */
  function guide() {
    U.$('#learnBody').innerHTML = `<h3>每一課都是同一個節奏</h3>
      <div class="lguide">${[['intro', '先知道這課要學什麼、為什麼要學。'], ['card', '一次只學一個觀念，重點幫你框好。'], ['check', '學完馬上練 1～2 題。答錯先給提示，再錯就揭曉並收進複習。'],
        ['example', '一題範例拆成幾步，一次看一步，先自己想再看下一步。'], ['practice', '題庫裡的題目（會記錄到作答統計與錯題本）＋自編練習題。'], ['recap', '整理重點和記憶卡，之後由「複習」定期提醒。'],
        ['diagram', '（需要時）看圖認構造：點標記看說明，再做「點出○○在哪」的辨識測驗。'], ['interactive', '（需要時）互動模擬或動畫：拉滑桿、按按鈕，親手看到原理。']]
        .map(([t, d], i) => `<div class="lg-row"><i class="lg-ic t-${t}">${STEP[t].ic}</i><div><b>${STEP[t].name}</b>${t === 'card' ? '<span class="tag">重複 2～4 次</span>' : t === 'check' ? '<span class="tag">緊跟在每張概念卡後</span>' : ''}<br><span class="dim small-t">${d}</span></div></div>${i === 0 ? '' : ''}`).join('')}</div>
      <div class="lpips big mt">${['intro', 'card', 'check', 'card', 'check', 'check', 'card', 'check', 'example', 'practice', 'recap'].map(t => `<i class="t-${t}"></i>`).join('')}</div>
      <p class="dim small-t">▲ 一課的樣子：導入 → (概念 → 檢核) × N → 範例 → 實戰 → 回顧。每課約 10～20 分鐘，中途離開會自動存進度。</p>
      <h3 class="mt">⚔ 學習戰鬥</h3><p class="small-t">每一段（概念卡＋它後面的檢核題）會出現怪物。<b>答對</b>就用職業招式攻擊；<b>第一次就答對</b>會累積連擊，連擊越高傷害越高、越容易暴擊，每 4 連擊夥伴會追擊、每 5 連擊 +⚡。<b>讀概念卡、玩互動內容</b>也會累積 ⚡，集滿 3 點就能按「⚡ 必殺技」放職業大招。怪物可能有特性：<b>蓄力</b>（答錯受 2 點傷害、答對可破防）、<b>硬殼</b>（暴擊或必殺技才打得碎）、<b>寶藏怪</b>（幾題後逃走，快打倒牠）。打得快會有增援，整段零失誤會掉寶箱。整課最後有<b>課末魔王</b>（半血後暴怒），課末依正確率、連擊與是否倒下給 S／A／B／C 評等。倒下也沒關係，夥伴會扶你起來，學習進度不受影響。不想戰鬥可以按右上角切換成「🕊 平靜模式」。</p>
      <h3 class="mt">星星怎麼算？</h3><p class="small-t">看「第一次就答對」的比例：90% 以上 ★★★、70% 以上 ★★、其他 ★。第一次完成一課給魂晶，之後拿到更高星數會補差額；每題第一次就答對也有魂晶（完成這課時一起結算）。已完成的課再上一次，答對與評等的魂晶會減量。</p>`;
  }

  function tileDesc() {
    if (!packs.length) return '還沒有教材。';
    const isLaunch = k => { const i = k.indexOf('/'), p = PK[k.slice(0, i)], l = p && p.lessons.find(x => x.id === k.slice(i + 1)); return !!(l && l.launch); };
    const due = dueList().length, done = Object.entries(D.les).filter(([k, x]) => x.done && !isLaunch(k)).length;
    return `${packs.length} 個單元・已完成 ${done} 課${due ? `・🔁 待複習 ${due}` : ''}`;
  }
  function exportData() { return D; }
  function pageStar(packId, lessonId, stepIndex) {
    const p = packs.find(x => x.id === packId), l = p && p.lessons.find(x => x.id === lessonId), step = l && l.steps[stepIndex];
    return step ? starButton({ kind: 'page', p: p.id, l: l.id, i: stepIndex, t: stepTitle(step, l) }) : '';
  }
  const curPage = () => cur && cur.st && document.body.contains(cur.el) ? { p: cur.p.id, l: cur.l.id, i: cur.st.i, style: cur.p.style || '' } : null;   // 連載小說朗讀（js/novel-audio.js）用
  return { curPage, aiStar, aiUnstar, aiFind, pageStar, starredQids, starredTermCount, reindex, screen, tileDesc, lastInfo, exportData, leave: cleanup, renderCheck, sameAns, pageCtx, glossStar, speakLocal, get packs() { return packs; },
    get lessonPacks() { return packs.map(p => { if (!p.lessons.some(l => l.launch)) return p; let c = NOLAUNCH.get(p); if (!c) NOLAUNCH.set(p, c = Object.assign({}, p, { lessons: p.lessons.filter(l => !l.launch) })); return c; }); } };
})();
