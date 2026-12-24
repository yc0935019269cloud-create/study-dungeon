/* AI 助教互動卡的入口（很小，每頁都載入）：
 * 認出回答裡的 ```a2ui 區塊、先換成看得懂的文字；頁面上真的有卡片時，才去載入 a2ui.js 與 a2ui.css。
 * 載入失敗、資料壞掉或被截斷時，畫面就停在文字版，不會空白。格式說明：docs/互動卡.md */
const CARDS = (() => {
  const L = (...a) => a[parent.Adventure?.language || 0];
  const BLOCK = /^[ \t]*```([^\n]*)\n([\s\S]*?)(?:^[ \t]*```[ \t]*$|(?![\s\S]))/gm;
  const isCard = (lang, raw) => /^\s*a2ui\b/i.test(lang) || /"(?:createSurface|updateComponents)"\s*:/.test(raw);
  const KEYS = /"(title|text|why|note|component|power|objectDistance|spectaclePower|vertexDistance|n1|n2|incidenceAngle)"\s*:\s*(?:("(?:[^"\\]|\\.)*")|(-?\d+(?:\.\d+)?)(?=\s*[,}\]]))/g;
  const NUM = { power: ['屈光力', 'Power', '屈折力', ' D'], objectDistance: ['物距', 'Object distance', '物体距離', ' cm'], spectaclePower: ['眼鏡度數', 'Glasses power', '眼鏡度数', ' D'], vertexDistance: ['頂點距離', 'Vertex distance', '頂点間距離', ' mm'], n1: ['入射側折射率', 'Incident-side index', '入射側の屈折率', ''], n2: ['折射側折射率', 'Far-side index', '屈折側の屈折率', ''], incidenceAngle: ['入射角', 'Angle of incidence', '入射角', '°'] };
  const DIAGRAM = { ThinLensDiagram: ['薄透鏡成像圖', 'Thin lens diagram', '薄レンズの図'], VertexDistanceDiagram: ['眼鏡換隱形眼鏡圖', 'Glasses to contact lens diagram', '眼鏡からコンタクトへの図'], RefractionDiagram: ['光線折射圖', 'Refraction diagram', '光の屈折の図'] };

  /* 只挑認得的欄位出來排成文字，JSON 壞掉或只剩半截也能用 */
  function toText(raw) {
    const out = [], nums = []; let n = 0, m;
    KEYS.lastIndex = 0;
    while ((m = KEYS.exec(raw))) {
      const k = m[1];
      if (m[3] != null) { if (NUM[k]) nums.push(`${L(...NUM[k])} ${m[3].replace('-', '−')}${NUM[k][3]}`); continue; }
      let s; try { s = JSON.parse(m[2]); } catch (e) { continue; }
      s = s.replace(/\s+/g, ' ').trim(); if (!s) continue;
      if (k === 'component') { if (Object.hasOwn(DIAGRAM, s)) out.push(L(...DIAGRAM[s])); }
      else if (k === 'title') out.push(s.replace(/\*/g, ''));
      else if (k === 'why') out.push(L('為什麼：', 'Why: ', 'なぜ：') + s);
      else if (k === 'text') out.push(L(`步驟 ${++n}：`, `Step ${n}: `, `手順 ${n}：`) + s);
      else if (k === 'note') out.push(s);
    }
    if (nums.length) out.push(L('起始值：', 'Starting values: ', '初期値：') + nums.join(L('、', ', ', '、')));
    return out.length ? out.join('\n\n') : L('（這張互動卡的資料不完整，請看文字說明。）', '(This card is incomplete. See the text instead.)', '（カードのデータが不完全です。文章をご覧ください。）');
  }
  /* 複製、對話紀錄、找圖用：把整段回答裡的卡片換成文字 */
  const plain = text => String(text || '').replace(BLOCK, (all, lang, raw) => isCard(lang, raw) ? toText(raw) + '\n' : all);
  const has = text => plain(text) !== String(text || '');
  /* 把回答切成文字和卡片。文字交給 text() 畫（助教用純文字、筆記用原本的排版）；沒有卡片時結果和直接呼叫 text() 一樣 */
  function html(src, text) {
    src = String(src || ''); let out = '', at = 0;
    for (const m of src.matchAll(BLOCK)) if (isCard(m[1], m[2])) { const t = src.slice(at, m.index).trim(); out += (t ? text(t) : '') + slot(m[2], text); at = m.index + m[0].length; }
    if (!at) return text(src);
    const rest = src.slice(at).trim(); return out + (rest ? text(rest) : '');
  }
  /* 資料整段編碼後才放進屬性，不會被當成 HTML，也不會被出處連結的取代動到 */
  function slot(raw, md) {
    const safe = String(raw).replace(/[\uD800-\uDFFF]/gu, '\uFFFD');
    return `<div class="a2ui-slot" data-a2ui="${encodeURIComponent(safe)}">${md(toText(safe))}</div>`;
  }

  /* 畫好的卡片；切換語言時照原本的步驟與拉桿位置重畫 */
  const live = new Map();
  function relang() { for (const [el, paint] of live) if (el.isConnected) paint(); else live.delete(el); }
  let loading = null;
  function load() {
    if (typeof A2UI !== 'undefined') return Promise.resolve();
    return loading ||= new Promise((resolve, reject) => {
      const css = document.createElement('link'), js = document.createElement('script');
      let left = 2;
      const done = () => { if (!--left) resolve(); }, fail = () => { loading = null; css.remove(); js.remove(); reject(new Error('cards')); };
      css.rel = 'stylesheet'; css.href = 'core/game/a2ui.css'; css.onload = done; css.onerror = fail;
      js.src = 'core/game/a2ui.js'; js.onload = done; js.onerror = fail;
      document.head.append(css, js);
    });
  }
  /* opt.states：物件，記住每張卡看到第幾步、拉桿在哪裡（重畫後接著看）；opt.refs：出處數量；opt.after：第一次載入完成後呼叫 */
  function mount(root, opt = {}) {
    const slots = root ? [...root.querySelectorAll('.a2ui-slot:not([data-ready])')] : [];
    if (!slots.length) return Promise.resolve(0);
    const run = () => slots.filter((el, i) => {
      if (!el.isConnected || el.dataset.ready) return false;
      el.dataset.ready = '1';
      try {
        const states = opt.states || {}, paint = () => { el.replaceChildren(A2UI.render(decodeURIComponent(el.dataset.a2ui), { state: states[i] ||= {}, refs: opt.refs })); if (typeof GLOSS !== 'undefined') GLOSS.scan(el); };
        paint(); live.set(el, paint);
        return true;
      } catch (e) { el.dataset.fallback = String(e.message || e).slice(0, 120); return false; }
    }).length;
    if (typeof A2UI !== 'undefined') return Promise.resolve(run());
    return load().then(() => { const n = run(); if (n && opt.after) opt.after(); return n; }, () => 0);
  }
  return { isCard, toText, plain, has, html, mount, relang, ready: load };
})();
