/* 通用工具 */
/* 存檔鍵加上專案代號（content/project.json 的 id），不同題庫的存檔互不干擾 */
const SKEY = k => 'qg_' + ((window.QB && QB.meta && QB.meta.id) || 'default') + '_' + k;
/* 圖片路徑：導入素材的圖片存在瀏覽器，這裡換成可顯示的網址 */
const IMGMAP = {};
const APP_TITLE = (window.QB && QB.meta && QB.meta.title) || '刷題地牢';
const U = (() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  function h(html) {
    const t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const chance = p => Math.random() < p;
  const pick = arr => arr[Math.floor(Math.random() * arr.length)];
  function shuffle(a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function pickN(arr, n) { return shuffle(arr).slice(0, n); }
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const pct = (a, b) => b ? Math.round(a * 100 / b) : 0;

  /* 迷你 Markdown：標題、粗體、行內碼、表格、清單、引用、段落 */
  /* 矩陣：[a b ; c d]（列用分號、元素用逗號或空白）畫成兩行的方括號矩陣 */
  function matrix(m, body) {
    const rows = body.split(';').map(r => r.trim()).map(r => r.includes(',') ? r.split(',').map(x => x.trim()) : r.split(/\s+/));
    const n = rows[0].length;
    if (rows.length < 2 || n < 2 || n > 4 || rows.some(r => r.length !== n || r.some(x => !x || x.length > 24))) return m;
    return `<span class="mtx" style="--n:${n}">${rows.map(r => r.map(x => `<span>${x}</span>`).join('')).join('')}</span>`;
  }
  function inline(s) {
    s = esc(s);
    s = s.replace(/\[([^\[\];\n]+(?:;[^\[\];\n]+)+)\]/g, matrix);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
    // ==重點== 螢光標記；{o:文字} 上色（o 橘、b 藍、g 綠、r 紅、p 紫、y 金），整段教材用同一種顏色代表同一件事
    s = s.replace(/(^|[^=])==([^=\s<](?:[^=<]*[^=\s<])?)==(?!=)/g, '$1<mark>$2</mark>');
    s = s.replace(/\{([obgrpy]):([^{}]+)\}/g, '<span class="hl hl-$1">$2</span>');
    return s;
  }
  const CALLOUT = { big: '', tip: '💡 記法', warn: '⚠️ 陷阱', why: '🤔 為什麼', exam: '🎯 考試這樣考', note: '📎 補充', key: '📌 一定要記' };
  function md(src, opt = {}) {
    // 教材只開啟已跳脫的迷你排版。公式維持原有的 KaTeX 路徑。
    const formatted=opt.lesson&&!/[$]|\\[([]/.test(src)&&/\*\*|\n|[{][obgrpy]:/.test(src)
    if(!formatted&&!opt.trusted)return '<div class="md"><p>'+parent.Formula.render(src).replace(/\n/g,'<br>')+'</p></div>';
    const lines = String(src || '').replace(/\r/g, '').split('\n');
    let out = '', i = 0;
    while (i < lines.length) {
      let l = lines[i];
      if (!l.trim()) { i++; continue; }
      let m;
      if ((m = l.match(/^(#{1,6})\s+(.*)$/))) { const lv = Math.min(4, m[1].length + 1); out += `<h${lv}>${inline(m[2])}</h${lv}>`; i++; continue; }
      if (/^\s*\|/.test(l)) {
        const rows = [];
        while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(lines[i]); i++; }
        const count = Math.max(...rows.filter(r => !r.trim().replace(/^\||\|$/g, '').split('|').every(c => /^\s*:?-+:?\s*$/.test(c))).map(r => r.trim().replace(/^\||\|$/g, '').split('|').length), 0);
        let t = opt.scrollTables ? '<div class="md-table-scroll" tabindex="0"><table>' : '<table>';
        rows.forEach((r, ri) => {
          const cells = r.trim().replace(/^\||\|$/g, '').split('|');
          if (cells.every(c => /^\s*:?-+:?\s*$/.test(c))) return;
          if (opt.scrollTables) while (cells.length < count) cells.push('');
          const tag = ri === 0 ? 'th' : 'td';
          t += '<tr>' + cells.map(c => `<${tag}>${inline(c.trim())}</${tag}>`).join('') + '</tr>';
        });
        out += t + (opt.scrollTables ? '</table></div>' : '</table>'); continue;
      }
      // ::: cols（欄位用 ||| 分開）／ ::: flow（每行一站，畫成箭頭流程）／ ::: 結尾
      if ((m = l.match(/^\s*:::\s*(cols|flow)((?:\s+[obgrpy])*)\s*$/))) {
        const kind = m[1], tint = m[2].trim().split(/\s+/).filter(Boolean), b = []; i++;
        while (i < lines.length && !/^\s*:::\s*$/.test(lines[i])) { if (kind === 'flow' && (/^\s*:::\s*flow(?:\s|$)/.test(lines[i]) || (/^\s*\*\*.+\*\*\s*$/.test(lines[i]) && /^\s*:::\s*flow(?:\s|$)/.test(lines[i + 1] || '')))) break; b.push(lines[i]); i++; }
        if (i < lines.length && /^\s*:::\s*$/.test(lines[i])) i++;
        if (kind === 'flow') out += `<div class="md-flow">${(opt.scrollTables ? b.flatMap(x => x.split(/\s*(?:→|➜|->)\s*/)) : b).filter(x => x.trim()).map(x => `<span class="md-fstep">${inline(x.trim().replace(/^[-*]\s+/, ''))}</span>`).join('<span class="md-farr">➜</span>')}</div>`;
        else { const cols = [[]]; b.forEach(x => /^\s*\|\|\|\s*$/.test(x) ? cols.push([]) : cols[cols.length - 1].push(x)); out += `<div class="md-cols" style="--n:${cols.length}">${cols.map((c, k) => `<div class="md-col${tint[k] ? ' c-' + tint[k] : ''}">${md(c.join('\n'))}</div>`).join('')}</div>`; }
        continue;
      }
      // > [!tip] 標題（可省略）：彩色提示框，框內可用清單、表格
      if ((m = l.match(/^\s*>\s*\[!(\w+)\]\s*(.*)$/)) && m[1] in CALLOUT) {
        const kind = m[1], title = m[2] || CALLOUT[kind], b = []; i++;
        while (i < lines.length && /^\s*>/.test(lines[i])) { b.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
        out += `<div class="co co-${kind}">${title ? `<div class="co-h">${inline(title)}</div>` : ''}${b.length ? md(b.join('\n')) : ''}</div>`; continue;
      }
      if (/^\s*>/.test(l)) {
        let b = [];
        while (i < lines.length && /^\s*>/.test(lines[i])) { b.push(lines[i].replace(/^\s*>\s?/, '')); i++; }
        out += `<blockquote>${inline(b.join(' '))}</blockquote>`; continue;
      }
      if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {
        const ordered = /^\s*\d+[.)]/.test(l);
        // 縮排 2 格以上的項目當成上一項的子清單（一層）
        const base = l.match(/^\s*/)[0].length, items = [];
        while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
          const ind = lines[i].match(/^\s*/)[0].length, txt = lines[i].replace(/^\s*([-*+]|\d+[.)])\s+/, '');
          if (ind >= base + 2 && items.length) (items[items.length - 1].sub ||= { ol: /^\s*\d+[.)]/.test(lines[i]), list: [] }).list.push(txt);
          else items.push({ txt });
          i++;
        }
        const tg = ordered ? 'ol' : 'ul';
        out += `<${tg}>` + items.map(x => `<li>${inline(x.txt)}${x.sub ? `<${x.sub.ol ? 'ol' : 'ul'}>${x.sub.list.map(y => `<li>${inline(y)}</li>`).join('')}</${x.sub.ol ? 'ol' : 'ul'}>` : ''}</li>`).join('') + `</${tg}>`; continue;
      }
      if (/^\s*```/.test(l)) {
        i++; let b = [];
        while (i < lines.length && !/^\s*```/.test(lines[i])) { b.push(lines[i]); i++; }
        i++; out += `<pre><code>${esc(b.join('\n'))}</code></pre>`; continue;
      }
      if (/^\s*(---|\*\*\*)\s*$/.test(l)) { out += '<hr class="px">'; i++; continue; }
      let p = [];
      while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|\s*\||\s*>|\s*([-*+]|\d+[.)])\s+|\s*```|\s*:::)/.test(lines[i])) { p.push(lines[i]); i++; }
      if(!p.length)p.push(lines[i++]); // 未成對的區塊記號也要向下讀
      out += `<p>${p.map(inline).join('<br>')}</p>`;
    }
    return `<div class="md">${out}</div>`;
  }

  function toast(msg, ms) {
    const t = h(`<div class="toast">${msg}</div>`);
    $('#toastRoot').appendChild(t);
    setTimeout(() => t.remove(), ms || 2600);
  }

  let scrollLocks = 0, scrollSnapshot;
  const containedModals = new Set();
  function lockPageScroll() {
    if (scrollLocks++ === 0) {
      const props = [[document.body, ['position', 'top', 'left', 'width', 'overflow']], [document.documentElement, ['overflow', 'scroll-behavior']]];
      scrollSnapshot = { x: scrollX, y: scrollY, styles: props.flatMap(([el, names]) => names.map(name => [el, name, el.style.getPropertyValue(name), el.style.getPropertyPriority(name)])) };
      document.documentElement.style.setProperty('scroll-behavior', 'auto');
      document.documentElement.style.setProperty('overflow', 'hidden');
      Object.assign(document.body.style, { position: 'fixed', top: -scrollSnapshot.y + 'px', left: -scrollSnapshot.x + 'px', width: '100%', overflow: 'hidden' });
    }
    let released = false;
    return () => {
      if (released) return; released = true;
      if (--scrollLocks) return;
      const snapshot = scrollSnapshot; scrollSnapshot = null;
      snapshot.styles.filter(([, name]) => name !== 'scroll-behavior').forEach(([el, name, value, priority]) => value ? el.style.setProperty(name, value, priority) : el.style.removeProperty(name));
      window.scrollTo(snapshot.x, snapshot.y);
      const [el, name, value, priority] = snapshot.styles.find(([, name]) => name === 'scroll-behavior');
      value ? el.style.setProperty(name, value, priority) : el.style.removeProperty(name);
    };
  }
  function containModal(bg, close) {
    const unlock = lockPageScroll(), viewport = window.visualViewport, root = bg.parentNode;
    const fit = () => {
      const v = viewport;
      Object.assign(bg.style, { top: (v?.offsetTop || 0) + 'px', left: (v?.offsetLeft || 0) + 'px', width: (v?.width || innerWidth) + 'px', height: (v?.height || innerHeight) + 'px' });
    };
    const observer = new MutationObserver(() => { if (!bg.isConnected) close(); });
    observer.observe(root, { childList: true });
    if (root.id === 'materials') observer.observe(document.body, { childList: true });
    containedModals.add(close);
    window.addEventListener('resize', fit); viewport?.addEventListener('resize', fit); viewport?.addEventListener('scroll', fit); fit();
    return () => {
      observer.disconnect(); containedModals.delete(close);
      window.removeEventListener('resize', fit); viewport?.removeEventListener('resize', fit); viewport?.removeEventListener('scroll', fit); unlock();
    };
  }
  function clearModals() { [...containedModals].reverse().forEach(close => close()); $('#modalRoot').replaceChildren(); }

  /* modal({title, body(html|node), buttons:[{label, cls, onClick, close}], narrow, closable, contained}) */
  let modalId = 0;
  function modal(opt) {
    const opener = document.activeElement;
    const host = $('#materials[open]') || $('#modalRoot');
    const bg = h(`<div class="modal-bg modal-contained"><div class="modal panel ${opt.narrow ? 'narrow' : ''}"></div></div>`);
    const box = bg.firstElementChild;
    const header = h('<div class="modal-header"></div>');
    box.appendChild(header);
    box.tabIndex = -1;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    if (opt.title) {
      const title = h(`<h2>${opt.title}</h2>`);
      title.id = 'modalTitle' + ++modalId;
      header.appendChild(title);
      box.setAttribute('aria-labelledby', title.id);
    } else box.setAttribute('aria-label', document.title);
    const body = document.createElement('div');
    body.className = 'modal-scroll';
    if (typeof opt.body === 'string') body.innerHTML = opt.body; else if (opt.body) body.appendChild(opt.body);
    box.appendChild(body);
    let cleanup = () => {}, closed = false;
    const close = () => {
      if (closed) return;
      closed = true;
      const active = bg === host.lastElementChild;
      cleanup(); bg.remove();
      if (active && opener?.isConnected) opener.focus({preventScroll:true});
      opt.onClose?.();
    };
    if (opt.closable !== false) {
      const x = h(`<button class="px-btn small close" aria-label="關閉視窗">✕</button>`);
      x.onclick = close; header.appendChild(x);
      bg.addEventListener('mousedown', e => { if (e.target === bg) close(); });
    }
    if (opt.buttons && opt.buttons.length) {
      const row = h(`<div class="row mt" style="justify-content:flex-end"></div>`);
      opt.buttons.forEach(b => {
        const btn = h(`<button class="px-btn ${b.cls || ''}">${b.label}</button>`);
        btn.onclick = () => { if (b.onClick) b.onClick(); if (b.close !== false) close(); };
        row.appendChild(btn);
      });
      box.appendChild(row);
    }
    host.appendChild(bg);
    const release = containModal(bg, close);
    const controls = () => [...box.querySelectorAll('button,input,textarea,select,summary,a[href],[tabindex]')]
      .filter(el => el.tabIndex >= 0 && !el.disabled && el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden');
    const key = e => {
      if (bg !== host.lastElementChild || $('.img-zoom,.gl-pop') || (host.id !== 'materials' && $('dialog[open]'))) return;
      if (e.key === 'Escape') {
        e.preventDefault(); e.stopImmediatePropagation();
        if (opt.closable !== false || opt.cancelable) close();
      } else if (e.key === 'Tab') {
        const items = controls(), i = items.indexOf(document.activeElement);
        e.preventDefault(); e.stopImmediatePropagation();
        (items[i < 0 ? 0 : (i + (e.shiftKey ? -1 : 1) + items.length) % items.length] || box).focus();
      }
    };
    window.addEventListener('keydown', key, true);
    cleanup = () => { window.removeEventListener('keydown', key, true); release(); };
    (opt.cancelable ? controls()[0] : box)?.focus({preventScroll:true});
    return { el: box, body, close };
  }
  function confirm(title, msg) {
    return new Promise(res => {
      modal({ title, body: `<p>${msg}</p>`, narrow: true, closable: false, cancelable: true, onClose: () => res(false), buttons: [
        { label: '取消', onClick: () => res(false) },
        { label: '確定', cls: 'gold', onClick: () => res(true) }] });
    });
  }
  /* 填答比對：去空白、全形轉半形、大小寫不拘、上下標轉一般數字；兩邊都是數字／分數時比數值 */
  function normAns(s) {
    const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹', SUB = '₀₁₂₃₄₅₆₇₈₉';
    return String(s).replace(/[！-～]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xfee0)).replace(/　/g, ' ')
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹₀₁₂₃₄₅₆₇₈₉]/g, ch => String((SUP.indexOf(ch) + 1 || SUB.indexOf(ch) + 1) - 1))
      .replace(/\s+/g, '').replace(/[，,。．.]$/, '').toLowerCase();
  }
  function numOf(s) {
    const m = s.match(/^(-?\d+(?:\.\d+)?)(?:\/(-?\d+(?:\.\d+)?))?$/);
    if (!m) return null;
    return m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]);
  }
  /* 中英並列答案可對調順序。
   * 只在標準答案同時含中文與英文字母時啟用，數學分數（1/2）等不受影響。 */
  const HAN = /[㐀-鿿]/, LAT = /[a-z]/i;
  const loose = s => normAns(s).replace(/[\/／,、;:()\[\]{}\-_|·・'’‘"“”`]/g, '');
  function sameAns(a, b) {
    const raw = String(b);
    a = normAns(a); b = normAns(b);
    if (a === b) return true;
    const x = numOf(a), y = numOf(b);
    if (x !== null && y !== null && Math.abs(x - y) < 1e-9) return true;
    if (HAN.test(raw) && LAT.test(raw)) {
      const la = loose(a);
      if (la === loose(raw)) return true;
      const parts = raw.split(/\s*[\/／]\s*/);
      if (parts.length === 2 && la === (loose(parts[1]) + loose(parts[0]))) return true;
    }
    return false;
  }
  const img = p => IMGMAP[p] || Realm.media(p) || p;

  /* 浮動小工具視窗（計算機、計算紙、AI 助教）右下角的調整大小把手。
   * opt：{ key, minW, minH, apply(w, h), reset() }；大小記在 Realm.storage 'winsize'（每台裝置各自記，不進存檔）。
   * 雙擊把手恢復預設大小；手機寬度（≤640px）不顯示把手、也不套用記住的大小。 */
  /* 小工具視窗的調整大小把手。opt: { key, minW, minH, apply(w,h), reset(), mobileH }
   * 手機直式（寬 ≤ 640）：mobileH 的視窗是滿版寬，只調高度（CSS 變數 --mh）；靠下的視窗（AI 助教）把手在上緣，往上拉變高。
   * 手機與電腦的大小分開記（Realm.storage winsize 的 key 與 key_m）。 */
  function grip(panel, opt) {
    const K = 'winsize', g = h('<i class="win-grip" title="拖曳調整大小（雙擊恢復）"></i>');
    const all = () => { try { return JSON.parse(Realm.storage.getItem(K) || '{}'); } catch (e) { return {}; } };
    const small = () => innerWidth <= 640;
    const k = () => opt.key + (small() ? '_m' : '');
    const put = v => { try { const a = all(); if (v) a[k()] = v; else delete a[k()]; Realm.storage.setItem(K, JSON.stringify(a)); } catch (e) {} };
    const setH = hh => panel.style.setProperty('--mh', clamp(hh, opt.minH || 200, innerHeight - 60) + 'px');
    panel.appendChild(g);
    const restore = () => {
      const saved = all()[k()];
      panel.style.removeProperty('--mh');
      if (!saved) return;
      if (small() && opt.mobileH) setH(saved.h);
      else opt.apply(clamp(saved.w, opt.minW, innerWidth - 8), clamp(saved.h, opt.minH, innerHeight - 8));   // 換到小螢幕時不超出畫面
    };
    restore();
    let wasSmall = small();
    addEventListener('resize', () => { if (small() !== wasSmall) { wasSmall = small(); restore(); } });   // 轉直／橫向時換用那個方向記住的大小
    g.addEventListener('pointerdown', e => {
      e.preventDefault(); e.stopPropagation();
      const r = panel.getBoundingClientRect(), ox = e.clientX, oy = e.clientY;
      try { g.setPointerCapture(e.pointerId); } catch (err) {}
      let last = null, move, pending = null, raf = 0;
      if (small() && opt.mobileH) {
        const fromBottom = r.bottom >= innerHeight - 2;   // 貼在底部的視窗：往上拉變高
        move = ev => { const hh = fromBottom ? r.height - (ev.clientY - oy) : r.height + (ev.clientY - oy); setH(hh); last = [r.width, clamp(hh, opt.minH || 200, innerHeight - 60)]; };
      } else {
        // 改用左上角定位，往右下拖就是往右下長（原本可能是靠右或靠下定位）
        Object.assign(panel.style, { left: r.left + 'px', top: r.top + 'px', right: 'auto', bottom: 'auto' });
        // 放大碰到螢幕邊緣時，視窗往左／往上挪（貼在右邊的視窗也能放大）
        move = ev => {
          const w = clamp(r.width + ev.clientX - ox, opt.minW, innerWidth - 8), hh = clamp(r.height + ev.clientY - oy, opt.minH, innerHeight - 8);
          panel.style.left = Math.max(4, Math.min(r.left, innerWidth - 4 - w)) + 'px';
          panel.style.top = Math.max(4, Math.min(r.top, innerHeight - 4 - hh)) + 'px';
          last = [w, hh]; opt.apply(w, hh);
          if (opt.minH === 0) {   // 等比例放大（計算機）實際高度由內容決定，可能超出畫面，往上挪
            const b = panel.getBoundingClientRect();
            if (b.bottom > innerHeight - 4) panel.style.top = Math.max(4, innerHeight - 4 - b.height) + 'px';
          }
        };
      }
      // 每個畫面更新只套用一次最新位置（pointermove 一秒可能上百次，逐次改大小會讓版面一直重排而卡頓）
      const frame = () => { raf = 0; if (pending) { const ev = pending; pending = null; move(ev); } };
      const onMove = ev => { pending = ev; if (!raf) raf = requestAnimationFrame(frame); };
      panel.classList.add('win-resizing');
      panel.dispatchEvent(new CustomEvent('winresizestart'));
      const up = () => {
        g.removeEventListener('pointermove', onMove); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up);
        if (raf) { cancelAnimationFrame(raf); raf = 0; } if (pending) { move(pending); pending = null; }
        panel.classList.remove('win-resizing');
        panel.dispatchEvent(new CustomEvent('winresizeend'));
        if (last) put({ w: Math.round(last[0]), h: Math.round(last[1]) });
      };
      g.addEventListener('pointermove', onMove); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    });
    g.addEventListener('dblclick', e => { e.preventDefault(); put(null); panel.style.removeProperty('--mh'); opt.reset(); });
  }
  function termMark(v) {
    const coord = n => Number.isFinite(+n) ? clamp(+n, 0, 100) : 50;
    const x = coord(v.x), y = coord(v.y);
    if (v.mark === 'arrow' && v.fx != null && v.fy != null) {
      const fx = coord(v.fx), fy = coord(v.fy);
      return `<svg class="term-arrow" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="位置"><line x1="${fx}" y1="${fy}" x2="${x}" y2="${y}" class="term-arrow-under"/><line x1="${fx}" y1="${fy}" x2="${x}" y2="${y}" class="term-arrow-line"/><circle cx="${x}" cy="${y}" r="1" class="term-arrow-tip"/></svg>`;
    }
    return `<span class="dg-pin term-pin${v.mark === 'dot' ? ' term-pin-dot' : ''}" style="left:${x}%;top:${y}%" aria-label="位置"></span>`;
  }
  return { img, sameAns, $, $$, esc, h, rnd, chance, pick, shuffle, pickN, clamp, sleep, pct, md, toast, modal, lockPageScroll, clearModals, confirm, grip, termMark };
})();

/* 懸停提示：有 data-tip 或 title 的元素，滑鼠移上去立即顯示像素風提示框（手機點一下顯示） */
(() => {
  let tip = null, cur = null;
  function target(el) {
    const t = el && el.closest && el.closest('[data-tip],[title]');
    if (!t) return null;
    if (t.hasAttribute('title')) { const v = t.getAttribute('title'); t.removeAttribute('title'); if (v && !t.dataset.tip) t.dataset.tip = v; }
    return t.dataset.tip ? t : null;
  }
  function show(t, x, y) {
    if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; document.body.appendChild(tip); }
    cur = t;
    const d = t.dataset;
    tip.className = 'rar-' + (d.tipRar || 0);
    tip.innerHTML = (d.tipTitle ? `<b>${U.esc(d.tipTitle)}</b>` : '') + (d.tipSub ? `<i>${U.esc(d.tipSub)}</i>` : '') + `<span>${U.esc(d.tip)}</span>`;
    tip.style.display = 'block';
    move(x, y);
  }
  function move(x, y) {
    if (!tip) return;
    const w = tip.offsetWidth, h = tip.offsetHeight;
    let L = x + 14, T = y + 16;
    if (L + w > innerWidth - 8) L = Math.max(8, x - w - 10);
    if (T + h > innerHeight - 8) T = Math.max(8, y - h - 10);
    tip.style.left = L + 'px'; tip.style.top = T + 'px';
  }
  function hide() { if (tip) tip.style.display = 'none'; cur = null; }
  document.addEventListener('mouseover', e => { const t = target(e.target); if (t) { if (t !== cur) show(t, e.clientX, e.clientY); } else if (cur) hide(); });
  document.addEventListener('mousemove', e => { if (cur) { if (!document.body.contains(cur)) hide(); else move(e.clientX, e.clientY); } });
  document.addEventListener('touchstart', e => {
    const t = target(e.target);
    if (t) { const p = e.touches[0]; show(t, p.clientX, p.clientY); clearTimeout(hide._t); hide._t = setTimeout(hide, 2500); } else hide();
  }, { passive: true });
  document.addEventListener('scroll', hide, true);
})();
