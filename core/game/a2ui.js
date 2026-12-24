/* A2UI v1.0 精簡顯示程式（用到時才由 cards.js 載入）
 * 規格：https://a2ui.org/specification/v1.0-a2ui/ 。只支援一部分，不是完整相容；支援範圍見 docs/互動卡.md。
 * - 模型只送資料：訊息封套照官方格式，元件只認自己的目錄。
 * - 圖上的數字全部由這裡的固定公式算，模型只能選圖的種類和起始值。
 * - 任何一處不合格就丟出錯誤，由 cards.js 保留文字版。畫面一律用 createElement／textContent，不吃 HTML。 */
const A2UI = (() => {
  const VERSION = '1.0', CATALOG = 'study-dungeon:tutor-cards:1';
  const LIMIT = { raw: 12000, messages: 20, components: 12, depth: 4, steps: 12, text: 400 };
  /* 繁中、英文、日文；每次畫的時候才決定語言 */
  const L = (...a) => a[(typeof parent !== 'undefined' && parent.Adventure?.language) || globalThis.cardLang || 0];
  const tx = x => Array.isArray(x) ? L(...x) : x;
  const bad = why => { throw new Error(why); };
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);

  /* ---------- 公式（說明見 docs/互動卡.md） ---------- */
  const EPS = 1e-9, RAD = Math.PI / 180;
  const calc = {
    // 空氣中薄透鏡：u 用 cm、實物為負。U = 100/u，V = P + U，v = 100/V，m = U/V
    thinLens(P, u) {
      if (Math.abs(u) < EPS) return { atLens: true };
      const U = 100 / u, V = P + U;
      if (Math.abs(V) < EPS) return { U, V: 0, v: Infinity, m: null, infinite: true };
      return { U, V, v: 100 / V, m: U / V, real: V > 0, upright: U / V > 0 };
    },
    // 眼鏡 → 隱形眼鏡：Fc = Fs / (1 − d·Fs)，d 由 mm 換成 m
    vertex(Fs, mm) {
      const Fc = Fs / (1 - mm / 1000 * Fs);
      return { Fc: Fc || 0, diff: (Fc - Fs) || 0, fromLens: Fs ? 1000 / Fs : Infinity, fromCornea: Fs ? 1000 / Fs - mm : Infinity };
    },
    // 司乃耳定律：n₁ sinθ₁ = n₂ sinθ₂；n₁ > n₂ 且 θ₁ ≥ θc 時全反射
    refract(n1, n2, deg) {
      const s = n1 * Math.sin(deg * RAD) / n2, critical = n1 > n2 ? Math.asin(n2 / n1) / RAD : null;
      const total = n1 > n2 && s >= 1 - EPS;
      return { critical, total, angle: total ? null : Math.asin(Math.min(1, s)) / RAD };
    },
  };

  /* ---------- 小工具 ---------- */
  function el(tag, cls, ...kids) { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; }
  function svg(tag, attrs, text) { const e = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; return e; }
  const btn = (label, cls, fn) => { const b = el('button', 'px-btn small ' + cls, label); b.type = 'button'; b.onclick = fn; return b; };
  const neg = s => String(s).replace('-', '−');
  const fix = (x, d) => { const s = x.toFixed(d); return neg(+s === 0 ? (0).toFixed(d) : s); };
  const sgn = (x, d) => (+x.toFixed(d) > 0 ? '+' : '') + fix(x, d);
  let uid = 0;
  /* 文字只認 **粗體** 與 [出處]，其他照原樣顯示 */
  function rich(text, refs) {
    const f = document.createDocumentFragment();
    text.split(/(\*\*[^*]+\*\*|\[\d{1,2}\])/).forEach(p => {
      const c = p.match(/^\[(\d{1,2})\]$/);
      if (/^\*\*[^*]+\*\*$/.test(p)) f.append(el('strong', '', p.slice(2, -2)));
      else if (c && refs != null) {
        const good = +c[1] >= 1 && +c[1] <= refs, a = el(good ? 'a' : 'span', good ? 'ai-cite' : 'ai-badcite', good ? p : `[${c[1]}${L('？無此出處', '? no such source', '？出典なし')}]`);
        if (good) a.dataset.ref = c[1]; else a.title = L('AI 標了不存在的出處，這句請自行查證', 'The AI cited a source that does not exist. Check this claim yourself.', 'AI が存在しない出典を示しています。ご自身で確認してください。');
        f.append(a);
      } else if (p) f.append(p);
    });
    return f;
  }

  /* ---------- 讀訊息：官方封套，JSON 陣列、單一物件或一行一則 ---------- */
  function parse(raw) {
    if (typeof raw !== 'string' || raw.length > LIMIT.raw) bad('資料太長');
    let list; const t = raw.trim();
    try { list = JSON.parse(t); } catch (e) { list = t.split('\n').filter(x => x.trim()).map(x => JSON.parse(x)); }
    if (!Array.isArray(list)) list = [list];
    if (!list.length || list.length > LIMIT.messages) bad('訊息數量不對');
    return list;
  }
  /* JSON Pointer；不走原型鏈 */
  const keysOf = path => {
    if (typeof path !== 'string') bad('路徑不對');
    if (path === '' || path === '/') return [];
    const ks = path.replace(/^\//, '').split('/').map(k => k.replace(/~1/g, '/').replace(/~0/g, '~'));
    if (ks.some(k => k === '__proto__' || k === 'constructor' || k === 'prototype')) bad('路徑不對');
    return ks;
  };
  const getAt = (model, path) => keysOf(path).reduce((o, k) => o != null && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined, model);
  function setAt(s, path, value) {
    const ks = keysOf(path);
    if (!ks.length) { if (!isObj(value)) bad('資料模型不對'); s.model = value; return; }
    let o = s.model;
    ks.slice(0, -1).forEach(k => { if (!Object.hasOwn(o, k) || o[k] === null || typeof o[k] !== 'object') o[k] = {}; o = o[k]; });
    const k = ks[ks.length - 1];
    if (value === null) delete o[k]; else o[k] = value;
  }
  function build(messages) {
    const surfaces = new Map();
    const live = id => surfaces.get(id) || bad('找不到畫面 ' + id);
    const put = (s, comps) => {
      if (!Array.isArray(comps) || !comps.length) bad('沒有元件');
      comps.forEach(c => {
        if (!isObj(c) || typeof c.id !== 'string' || !/^[\p{XID_Start}_][\p{XID_Continue}]*$/u.test(c.id)) bad('元件 id 不對');
        if ((c['@catalogId'] ?? s.catalogId) !== CATALOG) bad('不認識的目錄');
        if (typeof c.component !== 'string' || !Object.hasOwn(COMPONENTS, c.component)) bad('不認識的元件');
        s.comps.set(c.id, c);
      });
      if (s.comps.size > LIMIT.components) bad('元件太多');
    };
    for (const msg of messages) {
      if (!isObj(msg) || msg.version !== VERSION) bad('版本不是 ' + VERSION);
      const kinds = Object.keys(msg).filter(k => k !== 'version');
      if (kinds.length !== 1) bad('一則訊息只能有一種動作');
      const b = msg[kinds[0]]; if (!isObj(b) || typeof b.surfaceId !== 'string') bad('缺 surfaceId');
      switch (kinds[0]) {
        case 'createSurface': {
          if (surfaces.has(b.surfaceId)) bad('畫面重複建立');
          const s = { catalogId: b.catalogId, comps: new Map(), model: {} };
          if (b.dataModel !== undefined) { if (!isObj(b.dataModel)) bad('資料模型不對'); s.model = b.dataModel; }
          surfaces.set(b.surfaceId, s);
          if (b.components !== undefined) put(s, b.components);
          break;
        }
        case 'updateComponents': put(live(b.surfaceId), b.components); break;
        case 'updateDataModel': if (!('value' in b)) bad('缺 value'); setAt(live(b.surfaceId), b.path ?? '/', b.value); break;
        case 'deleteSurface': surfaces.delete(b.surfaceId); break;
        default: bad('不支援的訊息 ' + kinds[0]);
      }
    }
    if (!surfaces.size) bad('沒有畫面');
    return [...surfaces.values()];
  }

  /* 取值：直接寫的值，或 {"@path": "/x"} 綁到資料模型 */
  const read = (ctx, x) => {
    if (!isObj(x)) return x;
    if ('@call' in x) bad('不支援函式呼叫');
    if ('@path' in x) return getAt(ctx.s.model, x['@path']);
    return x;
  };
  const str = (ctx, x, name, need) => {
    x = read(ctx, x);
    if (x === undefined && !need) return '';
    if (typeof x !== 'string' || (need && !x.trim())) bad('缺文字 ' + name);
    x = x.replace(/\s+/g, ' ').trim();
    return x.length > LIMIT.text ? bad('文字太長 ' + name) : x;
  };

  /* ---------- 步驟卡 ---------- */
  function stepCard(ctx, c) {
    const title = str(ctx, c.title, 'title', true), note = str(ctx, c.note, 'note'), list = read(ctx, c.steps);
    if (!Array.isArray(list) || list.length < 2 || list.length > LIMIT.steps) bad('步驟數量不對');
    const steps = list.map(s => isObj(s) ? { text: str(ctx, s.text, 'text', true), why: str(ctx, s.why, 'why') } : bad('步驟格式不對'));
    const st = ctx.state(c.id), n = steps.length, id = 'a2c' + (++uid);
    st.open = Math.min(n, Math.max(1, st.open | 0 || 1)); st.why ||= {};
    const h = el('div', 'a2c-title', rich(title, ctx.refs)); h.id = id;
    const ol = el('ol', 'a2c-steps');
    const items = steps.map((s, i) => {
      const li = el('li', 'a2c-step', el('div', 'a2c-text', rich(s.text, ctx.refs)));
      if (s.why) {
        const box = el('div', 'a2c-why', rich(s.why, ctx.refs)); box.id = `${id}w${i}`;
        const b = btn(L('為什麼', 'Why', 'なぜ'), 'a2c-whybtn', () => { st.why[i] = !st.why[i]; sync(); });
        b.setAttribute('aria-controls', box.id); b.setAttribute('aria-label', L(`第 ${i + 1} 步，為什麼`, `Step ${i + 1}, why`, `手順 ${i + 1}、なぜ`));
        const sync = () => { box.hidden = !st.why[i]; b.setAttribute('aria-expanded', String(!!st.why[i])); };
        sync(); li.append(b, box);
      }
      ol.append(li); return li;
    });
    const prog = el('span', 'a2c-prog'), say = el('span', 'a2c-sr'); say.setAttribute('aria-live', 'polite');
    const end = note ? el('div', 'a2c-note', rich(note, ctx.refs)) : null;
    const count = k => L(`第 ${k} 步，共 ${n} 步。`, `Step ${k} of ${n}. `, `全 ${n} 手順中の ${k}。`);
    // 用 aria-disabled 而不是 disabled：按到最後一步時鍵盤焦點不會跑掉
    const off = (b, x) => { b.setAttribute('aria-disabled', String(x)); };
    const go = k => { k = Math.min(n, Math.max(1, k)); if (k === st.open) return; st.open = k; show(); say.textContent = `${count(k)}${steps[k - 1].text}`; bar.scrollIntoView({ block: 'nearest' }); };
    const prev = btn(L('◀ 上一步', '◀ Back', '◀ 戻る'), '', () => go(st.open - 1)), next = btn(L('下一步 ▶', 'Next ▶', '次へ ▶'), 'gold', () => go(st.open + 1));
    const all = btn('', '', () => go(st.open === n ? 1 : n)), bar = el('div', 'a2c-bar', prev, next, all);
    function show() {
      items.forEach((li, i) => { li.hidden = i >= st.open; li.classList.toggle('on', i === st.open - 1); if (i === st.open - 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
      prog.textContent = `${st.open}/${n}`; prog.setAttribute('aria-label', count(st.open).trim()); prog.setAttribute('role', 'img');
      off(prev, st.open === 1); off(next, st.open === n); all.textContent = st.open === n ? L('從頭看', 'Start over', '最初から') : L('全部顯示', 'Show all', 'すべて表示');
      if (end) end.hidden = st.open < n;
    }
    show();
    const card = el('section', 'a2c', el('div', 'a2c-head', h, prog), ol, end, bar, say);
    card.setAttribute('aria-labelledby', id);
    return card;
  }

  const SPECS = {};
  /* ---------- 可調圖：拉桿＋數字框，改了就重算、重畫 ---------- */
  function diagram(name, spec) {
    SPECS[name] = spec;
    const make = (ctx, c) => {
      const title = str(ctx, c.title, 'title') || tx(spec.title), st = ctx.state(c.id), id = 'a2c' + (++uid);
      const start = {};
      spec.params.forEach(p => {
        const v = read(ctx, c[p.key]);
        if (typeof v !== 'number' || !Number.isFinite(v) || v < p.min || v > p.max || (p.nonzero && Math.abs(v) < EPS)) bad(`${p.key} 缺少或超出範圍`);
        start[p.key] = v;
      });
      const val = st.values ||= { ...start };
      const h = el('div', 'a2c-title', rich(title, ctx.refs)); h.id = id;
      const pic = svg('svg', { viewBox: '0 0 360 200', role: 'img', class: 'a2c-svg' }), rows = el('dl', 'a2c-out'), say = el('p', 'a2c-say'); say.setAttribute('aria-live', 'polite');
      const ui = spec.params.map(p => {
        const unit = p.unit || '', name = `${tx(p.label)}${unit ? L(`（${unit}）`, ` (${unit})`, `（${unit}）`) : ''}`;
        const range = el('input', 'a2c-range'), num = el('input', 'px-in a2c-num'), msg = el('span', 'a2c-err'); msg.id = `${id}${p.key}`; msg.hidden = true;
        range.type = 'range'; num.type = 'number';
        for (const e of [range, num]) { e.min = p.min; e.max = p.max; }
        range.step = p.step; num.step = 'any'; range.setAttribute('aria-label', name); num.setAttribute('aria-label', name + L(' 數值', ' value', ' の値')); num.setAttribute('aria-describedby', msg.id);
        msg.textContent = L(`請填 ${neg(p.min)} 到 ${neg(p.max)} 的數字`, `Enter a number from ${neg(p.min)} to ${neg(p.max)}`, `${neg(p.min)} から ${neg(p.max)} の数値を入力`);
        const set = (v, from) => {
          const ok = Number.isFinite(v) && v >= p.min && v <= p.max; msg.hidden = ok; num.setAttribute('aria-invalid', String(!ok)); if (!ok) return;
          val[p.key] = v; const b = c[p.key]; if (isObj(b)) setAt(ctx.s, b['@path'], v);   // 雙向綁定：寫回本機資料模型
          paint(from);
        };
        range.oninput = () => set(+range.value, range); num.oninput = () => set(num.value.trim() === '' ? NaN : +num.value, num);
        num.onblur = () => { if (!msg.hidden) { msg.hidden = true; num.setAttribute('aria-invalid', 'false'); num.value = val[p.key]; } };
        const row = el('div', 'a2c-param', el('span', 'a2c-label', name), range, num, msg);
        return { p, range, num, row, unit };
      });
      function paint(from) {
        const r = spec.solve(val);
        ui.forEach(x => { const v = val[x.p.key]; if (x.range !== from) x.range.value = v; if (x.num !== from) x.num.value = v; x.range.setAttribute('aria-valuetext', `${neg(v)}${x.unit}`); });
        rows.replaceChildren(...r.rows.map(([k, v]) => el('div', '', el('dt', '', k), el('dd', '', v))));
        say.textContent = r.say; pic.setAttribute('aria-label', `${title}${L('。', '. ', '。')}${r.say}`); pic.replaceChildren(...spec.draw(val, r));
      }
      paint();
      const reset = btn(L('回到起始值', 'Reset values', '初期値に戻す'), '', () => { Object.assign(val, start); spec.params.forEach(p => { if (isObj(c[p.key])) setAt(ctx.s, c[p.key]['@path'], start[p.key]); }); ui.forEach(x => x.num.onblur()); paint(); });
      const card = el('section', 'a2c a2c-dia', el('div', 'a2c-head', h), pic, ...ui.map(x => x.row), rows, say, el('div', 'a2c-bar', reset), el('p', 'a2c-foot', tx(spec.foot)));
      card.setAttribute('aria-labelledby', id);
      return card;
    };
    return make;
  }
  const line = (x1, y1, x2, y2, cls) => svg('line', { x1, y1, x2, y2, class: cls });
  const label = (x, y, t, cls, anchor) => svg('text', { x, y, class: cls || 'a2c-t', 'text-anchor': anchor || 'middle' }, t);
  const arrow = (x, y0, y1, cls) => { const d = y1 < y0 ? 1 : -1, a = Math.min(6, Math.abs(y1 - y0)); return svg('path', { d: `M${x} ${y0}V${y1}M${x - 4} ${y1 + d * a}L${x} ${y1}L${x + 4} ${y1 + d * a}`, class: cls }); };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  const thinLens = diagram('ThinLensDiagram', {
    title: ['薄透鏡成像', 'Thin lens image', '薄レンズの結像'], foot: ['空氣中的薄透鏡，光由左往右；透鏡左邊的距離為負。綠線過透鏡中心，紅線先平行光軸；虛線是反向延長線。圖會自動縮放。', 'Thin lens in air, light travels left to right. Distances left of the lens are negative. The green ray passes through the center, the red ray starts parallel to the axis, and dashed lines extend rays backward. The drawing rescales automatically.', '空気中の薄レンズ。光は左から右へ進み、レンズの左側の距離は負です。緑は中心を通る光線、赤は光軸に平行な光線、破線は逆向きの延長線です。縮尺は自動で変わります。'],
    params: [{ key: 'power', label: ['屈光力 P', 'Power P', '屈折力 P'], unit: 'D', min: -20, max: 20, step: 0.25 }, { key: 'objectDistance', label: ['物距 u', 'Object distance u', '物体距離 u'], unit: 'cm', min: -200, max: 60, step: 1, nonzero: true }],
    solve(a) {
      const P = a.power, u = a.objectDistance, r = calc.thinLens(P, u);
      if (r.atLens) return { ...r, rows: [['U = 1/u', '—'], ['V = P + U', '—'], ['v = 1/V', '—'], ['m = U/V', '—']], say: L('物體在透鏡上，請把物距移開 0。', 'The object is at the lens. Move the object distance away from 0.', '物体がレンズ上にあります。物体距離を 0 以外にしてください。') };
      const rows = [['U = 1/u', sgn(r.U, 2) + ' D'], ['V = P + U', sgn(r.V, 2) + ' D'], ['v = 1/V', r.infinite ? '∞' : sgn(r.v, 1) + ' cm'], ['m = U/V', r.infinite ? '—' : sgn(r.m, 2)]];
      if (r.infinite) return { ...r, rows, say: L('V = 0：出射光平行，像在無限遠。', 'V = 0: outgoing rays are parallel, image at infinity.', 'V = 0：出る光は平行で、像は無限遠にあります。') };
      const am = Math.abs(r.m), size = Math.abs(am - 1) < 0.005 ? L('等大', 'same size', '等倍') : am > 1 ? L('放大', 'enlarged', '拡大') : L('縮小', 'reduced', '縮小');
      return { ...r, rows, say: L(`${r.real ? '實像' : '虛像'}、${r.upright ? '正立' : '倒立'}、${size}${u > 0 ? '（相對虛物）' : ''}，像在透鏡${r.v > 0 ? '後方' : '前方'} ${fix(Math.abs(r.v), 1)} cm。`,
        `${r.real ? 'Real' : 'Virtual'}, ${r.upright ? 'upright' : 'inverted'}, ${size}${u > 0 ? ' (relative to the virtual object)' : ''}. Image ${fix(Math.abs(r.v), 1)} cm ${r.v > 0 ? 'behind' : 'in front of'} the lens.`,
        `${r.real ? '実像' : '虚像'}・${r.upright ? '正立' : '倒立'}・${size}${u > 0 ? '（虚物体に対して）' : ''}。像はレンズの${r.v > 0 ? '後方' : '前方'} ${fix(Math.abs(r.v), 1)} cm。`) };
    },
    draw(a, r) {
      const X0 = 180, Y0 = 100, W = 168, P = a.power, u = a.objectDistance, f = P ? 100 / P : Infinity, out = [line(6, Y0, 354, Y0, 'a2c-axis'), line(X0, 14, X0, 186, 'a2c-lens')];
      const tip = P >= 0 ? 7 : -7; if (P) [14, 186].forEach((y, i) => out.push(svg('path', { d: `M${X0 - 7} ${y + (i ? -tip : tip)}L${X0} ${y}L${X0 + 7} ${y + (i ? -tip : tip)}`, class: 'a2c-lens' })));
      if (r.atLens) return out;
      // 比例尺：物、像、焦點都盡量放進畫面；像太遠時只畫光線方向
      const far = r.infinite || Math.abs(r.v) > 400, span = Math.max(Math.abs(u), far ? 0 : Math.abs(r.v), Math.abs(f) <= 400 ? Math.abs(f) : 0, 5) * 1.12, kx = W / span;
      const h = 42 / Math.max(1, far ? 1 : Math.abs(r.m) * 42 / 78), x = d => X0 + d * kx, xo = x(u);
      if (Math.abs(f) <= span) [[-f, 'F₁'], [f, 'F₂']].forEach(([d, t]) => out.push(svg('circle', { cx: x(d), cy: Y0, r: 3, class: 'a2c-dot' }), label(x(d), Y0 + 15, t)));
      const x0 = X0 - 174, x1 = X0 + 174, sObj = h / (X0 - xo);   // 螢幕上 y 往下為正；sObj：由物頂到透鏡中心的斜率
      const rays = [{ y: Y0 - h, k: 0, cls: 'a2c-r1' }, { y: Y0, k: sObj, cls: 'a2c-r2' }];
      rays.forEach(q => {
        const from = u < 0 ? xo : x0; out.push(line(from, q.y - q.k * (X0 - from), X0, q.y, q.cls));
        if (u > 0) out.push(line(X0, q.y, xo, q.y + q.k * (xo - X0), q.cls + ' a2c-dash'));
        const k2 = q.k + (Y0 - q.y) * 1 / (Number.isFinite(f) ? f * kx : Infinity);   // 透鏡改變斜率：高度 / 焦距
        out.push(line(X0, q.y, x1, q.y + k2 * (x1 - X0), q.cls));
        if (!far && r.v < 0) out.push(line(X0, q.y, x(r.v), q.y + k2 * (x(r.v) - X0), q.cls + ' a2c-dash'));
      });
      out.push(arrow(xo, Y0, Y0 - h, 'a2c-obj' + (u > 0 ? ' a2c-dash' : '')), label(clamp(xo, 16, 344), Y0 - h - 6, u > 0 ? L('虛物', 'Virtual', '虚物体') : L('物', 'Object', '物体')));
      if (!far) { const yi = Y0 - h * r.m; out.push(arrow(x(r.v), Y0, yi, 'a2c-img' + (r.real ? '' : ' a2c-dash')), label(clamp(x(r.v), 18, 342), r.m > 0 ? yi - 6 : yi + 14, r.real ? L('實像', 'Real', '実像') : L('虛像', 'Virtual', '虚像'), 'a2c-t a2c-timg')); }
      else out.push(label(300, 24, r.infinite ? L('像在無限遠', 'At infinity', '像は無限遠') : L('像在畫面外', 'Off screen', '像は画面外')));
      return out;
    },
  });

  const vertex = diagram('VertexDistanceDiagram', {
    title: ['眼鏡換成隱形眼鏡', 'Glasses to contact lenses', '眼鏡からコンタクトへ'], foot: ['示意圖，距離沒有照比例。眼鏡和隱形眼鏡的焦點要落在同一點（眼睛的遠點），只是改從角膜量。', 'Not to scale. Glasses and contact lenses must focus at the same point, the far point of the eye. Only the reference changes to the cornea.', '縮尺は正確ではありません。眼鏡もコンタクトも焦点は同じ点（眼の遠点）に合わせ、測る基準だけが角膜に変わります。'],
    params: [{ key: 'spectaclePower', label: ['眼鏡度數 Fs', 'Glasses power Fs', '眼鏡度数 Fs'], unit: 'D', min: -20, max: 20, step: 0.25 }, { key: 'vertexDistance', label: ['頂點距離 d', 'Vertex distance d', '頂点間距離 d'], unit: 'mm', min: 0, max: 20, step: 1 }],
    solve(a) {
      const F = a.spectaclePower, d = a.vertexDistance, r = calc.vertex(F, d);
      if (!F) return { ...r, rows: [[L('隱形眼鏡 Fc', 'Contact lens Fc', 'コンタクト Fc'), '0.00 D']], say: L('0 D 不需要換算。', '0 D needs no conversion.', '0 D は換算不要です。') };
      return { ...r, rows: [[L('焦點，從眼鏡量', 'Focus from glasses', '焦点（眼鏡から）'), sgn(r.fromLens, 1) + ' mm'], [L('焦點，從角膜量', 'Focus from cornea', '焦点（角膜から）'), sgn(r.fromCornea, 1) + ' mm'], ['Fc = Fs/(1 − d·Fs)', sgn(r.Fc, 2) + ' D'], [L('差別', 'Difference', '差'), sgn(r.diff, 2) + ' D']],
        say: L('隱形眼鏡 ', 'Contact lens ', 'コンタクト ') + sgn(r.Fc, 2) + L(' D。', ' D. ', ' D。') + (!d ? L('距離是 0，度數不變。', 'Distance is 0, so the power stays the same.', '距離が 0 なので度数は変わりません。') : F < 0 ? L('近視：從角膜量，焦點比較遠，度數變弱。', 'Myopia: the focus is farther from the cornea, so the power gets weaker.', '近視：角膜から測ると焦点が遠く、度数は弱くなります。') : L('遠視：從角膜量，焦點比較近，度數變強。', 'Hyperopia: the focus is closer to the cornea, so the power gets stronger.', '遠視：角膜から測ると焦点が近く、度数は強くなります。')) };
    },
    draw(a, r) {
      const Y0 = 96, xc = 210, xs = xc - a.vertexDistance * 2.6, F = a.spectaclePower, h = 34, out = [line(6, Y0, 354, Y0, 'a2c-axis')];
      out.push(svg('path', { d: `M${xc} ${Y0 - 62}Q${xc + 34} ${Y0} ${xc} ${Y0 + 62}`, class: 'a2c-eye' }), label(xc + 6, Y0 - 68, L('角膜', 'Cornea', '角膜'), 'a2c-t', 'start'), line(xs, Y0 - 52, xs, Y0 + 52, 'a2c-lens'), label(xs - 4, Y0 + 68, L('眼鏡', 'Glasses', '眼鏡'), 'a2c-t', 'end'));
      if (a.vertexDistance >= 6) out.push(label((xs + xc) / 2, Y0 + 48, 'd'));
      if (!F) return out.concat(line(6, Y0 - h, 354, Y0 - h, 'a2c-r1'), line(6, Y0 + h, 354, Y0 + h, 'a2c-r1'));
      // 焦點位置：度數越高越近（示意），但一定落在角膜的正確一側
      const xf = F < 0 ? xs - clamp(1000 / -F * 0.9, 45, 130) : xc + clamp(r.fromCornea * 0.9, 40, 125);
      [-1, 1].forEach(s => {
        const y = Y0 + s * h, k = (Y0 - y) / (xf - xs), xe = F < 0 ? 330 : 354;
        out.push(line(6, y, xs, y, 'a2c-r1')); const ye = y + k * (xe - xs), xe2 = Math.abs(ye - Y0) > 90 ? xs + (s * 90 - s * h) / k : xe;
        out.push(line(xs, y, xe2, y + k * (xe2 - xs), 'a2c-r1')); if (F < 0) out.push(line(xs, y, xf, Y0, 'a2c-r1 a2c-dash'));
      });
      out.push(svg('circle', { cx: xf, cy: Y0, r: 4, class: 'a2c-dot' }), line(xf, Y0 + 7, xf, 176, 'a2c-axis a2c-dash'), label(clamp(xf, 62, 298), 190, L('遠點（同一個焦點）', 'Far point (same focus)', '遠点（同じ焦点）')));
      return out;
    },
  });

  const refraction = diagram('RefractionDiagram', {
    title: ['光線折射與全反射', 'Refraction and total reflection', '光の屈折と全反射'], foot: ['角度一律從法線（直的虛線）量。上面是入射側，下面是折射側；反射光的強弱沒有畫出來。', 'Angles are measured from the normal, the vertical dashed line. Light enters from above. Reflected intensity is not shown.', '角度は法線（縦の破線）から測ります。上が入射側、下が屈折側です。反射光の強さは示していません。'],
    params: [{ key: 'n1', label: ['入射側折射率 n₁', 'Index n₁ (incident side)', '入射側の屈折率 n₁'], min: 1, max: 2.5, step: 0.01 }, { key: 'n2', label: ['折射側折射率 n₂', 'Index n₂ (far side)', '屈折側の屈折率 n₂'], min: 1, max: 2.5, step: 0.01 }, { key: 'incidenceAngle', label: ['入射角 θ₁', 'Angle of incidence θ₁', '入射角 θ₁'], unit: '°', min: 0, max: 89, step: 1 }],
    solve(a) {
      const r = calc.refract(a.n1, a.n2, a.incidenceAngle), rows = [[L('折射角 θ₂', 'Angle of refraction θ₂', '屈折角 θ₂'), r.total ? L('沒有折射光', 'No refracted ray', '屈折光なし') : fix(r.angle, 1) + '°'], [L('臨界角 θc', 'Critical angle θc', '臨界角 θc'), r.critical == null ? L('沒有（n₁ 沒有大於 n₂）', 'None (n₁ is not greater than n₂)', 'なし（n₁ が n₂ より大きくない）') : fix(r.critical, 1) + '°']];
      const same = Math.abs(a.n1 - a.n2) < EPS;
      return { ...r, rows, say: r.total ? L('入射角已達到臨界角：全反射，沒有折射光。', 'At or beyond the critical angle: total internal reflection, no refracted ray.', '臨界角以上：全反射し、屈折光はありません。') : !a.incidenceAngle ? L('沿法線射入，方向不變。', 'Along the normal: direction unchanged.', '法線に沿って入射：向きは変わりません。') : same ? L('兩邊折射率相同，方向不變。', 'Equal indices: direction unchanged.', '屈折率が同じなので向きは変わりません。') : a.n2 > a.n1 ? L(`折射角 ${fix(r.angle, 1)}°，偏向法線。`, `Refracted at ${fix(r.angle, 1)}°, toward the normal.`, `屈折角 ${fix(r.angle, 1)}°、法線に近づきます。`) : L(`折射角 ${fix(r.angle, 1)}°，偏離法線。`, `Refracted at ${fix(r.angle, 1)}°, away from the normal.`, `屈折角 ${fix(r.angle, 1)}°、法線から遠ざかります。`) };
    },
    draw(a, r) {
      const X = 180, Y = 100, len = 88, t1 = a.incidenceAngle * RAD, p = (ang, up, side) => [X + side * len * Math.sin(ang), Y + (up ? -1 : 1) * len * Math.cos(ang)];
      const out = [svg('rect', { x: 6, y: Y, width: 348, height: 94, class: 'a2c-med' }), line(6, Y, 354, Y, 'a2c-lens'), line(X, 8, X, 192, 'a2c-axis a2c-dash'), label(14, 22, `n₁ = ${a.n1}`, 'a2c-t', 'start'), label(14, 188, `n₂ = ${a.n2}`, 'a2c-t', 'start')];
      const arc = (ang, up, side, R) => svg('path', { d: `M${X} ${Y + (up ? -R : R)}A${R} ${R} 0 0 ${(side > 0) === up ? 1 : 0} ${X + side * R * Math.sin(ang)} ${Y + (up ? -1 : 1) * R * Math.cos(ang)}`, class: 'a2c-arc' });
      const ray = (x1, y1, x2, y2, cls) => { const g = Math.atan2(y2 - y1, x2 - x1), mx = (x1 + x2) / 2, my = (y1 + y2) / 2, w = d => `${mx - 7 * Math.cos(g + d)} ${my - 7 * Math.sin(g + d)}`; return [line(x1, y1, x2, y2, cls), svg('path', { d: `M${w(.5)}L${mx} ${my}L${w(-.5)}`, class: cls })]; };
      const [ix, iy] = p(t1, true, -1); out.push(...ray(ix, iy, X, Y, 'a2c-r1'));
      if (a.incidenceAngle >= 8) out.push(arc(t1, true, -1, 26), label(X - 42 * Math.sin(t1 / 2) - 3, Y - 42 * Math.cos(t1 / 2) + 2, 'θ₁'));
      if (r.total) { const [x, y] = p(t1, true, 1); out.push(...ray(X, Y, x, y, 'a2c-r2'), label(270, 150, L('全反射', 'Total reflection', '全反射'))); }
      else { const t2 = r.angle * RAD, [x, y] = p(t2, false, 1); out.push(...ray(X, Y, x, y, 'a2c-r2')); if (r.angle >= 8) out.push(arc(t2, false, 1, 26), label(X + 42 * Math.sin(t2 / 2) + 3, Y + 42 * Math.cos(t2 / 2) + 6, 'θ₂')); }
      return out;
    },
  });

  /* ---------- 目錄 ---------- */
  const COMPONENTS = {
    Column(ctx, c, depth) {
      if (!Array.isArray(c.children) || !c.children.length) bad('Column 沒有內容');
      return el('div', 'a2c-col', ...c.children.map(id => node(ctx, id, depth + 1)));
    },
    Text: (ctx, c) => el('p', 'a2c-p', rich(str(ctx, c.text, 'text', true), ctx.refs)),
    StepCard: stepCard, ThinLensDiagram: thinLens, VertexDistanceDiagram: vertex, RefractionDiagram: refraction,
  };
  function node(ctx, id, depth) {
    if (depth > LIMIT.depth) bad('層數太多或互相包含');
    if (ctx.used.has(id)) bad('元件重複使用'); ctx.used.add(id);
    const c = ctx.s.comps.get(id) || bad('缺少元件 ' + id);
    return COMPONENTS[c.component](ctx, c, depth);
  }
  const WHERE = { '正好在 F': ['exactly at F', 'ちょうど F'], '正好在 2F': ['exactly at 2F', 'ちょうど 2F'], 'F 以內': ['inside F', 'F の内側'], 'F 與 2F 之間': ['between F and 2F', 'F と 2F の間'], '2F 以外': ['beyond 2F', '2F の外側'] };
  /* 算好的結果，給 AI 當固定事實、也用來核對 AI 的文字 */
  function facts(component, values) {
    const spec = Object.hasOwn(SPECS, component) ? SPECS[component] : bad('不認識的圖'), r = spec.solve(values), given = spec.params.map(p => `${tx(p.label)} = ${neg(values[p.key])}${p.unit ? ' ' + p.unit : ''}`).join(L('、', ', ', '、'));
    const P = values.power, u = values.objectDistance, f = P > 0 ? 100 / P : 0, d = -u;
    const region = component === 'ThinLensDiagram' && f && d > 0 ? Math.abs(d - f) < EPS ? '正好在 F' : Math.abs(d - 2 * f) < EPS ? '正好在 2F' : d < f ? 'F 以內' : d < 2 * f ? 'F 與 2F 之間' : '2F 以外' : '';
    const lines = [given, ...(component === 'ThinLensDiagram' && P ? [`${L('焦距', 'Focal length', '焦点距離')} f = 100/P = ${sgn(100 / P, 1)} cm`] : []), ...(region ? [L(`物體位置：${region}`, `Object position: ${WHERE[region]?.[0]}`, `物体の位置：${WHERE[region]?.[1]}`)] : []), ...r.rows.map(([k, v]) => `${k}${L('：', ': ', '：')}${v}`), r.say];
    const text = component === 'ThinLensDiagram' && !r.atLens && !r.infinite ? { v: sgn(r.v, 1) + ' cm', m: sgn(r.m, 2) } : component === 'VertexDistanceDiagram' ? { Fc: sgn(r.Fc, 2) + ' D' } : component === 'RefractionDiagram' ? { angle: r.total ? L('沒有折射光', 'no refracted ray', '屈折光なし') : fix(r.angle, 1) + '°', critical: r.critical == null ? L('沒有', 'none', 'なし') : fix(r.critical, 1) + '°' } : {};
    return { component, values, r, region, lines, text };
  }
  /* raw：```a2ui 區塊裡的原文。成功回傳 DOM，任何不合格都丟錯 */
  function render(raw, opt = {}) {
    const box = el('div', 'a2c-root'); box.setAttribute('translate', 'no'); const all = opt.state || {};
    build(parse(raw)).forEach((s, i) => box.append(node({ s, refs: opt.refs, used: new Set(), state: id => all[`${i}/${id}`] ||= {} }, 'root', 0)));
    // 卡片裡的方向鍵、空白鍵只給卡片用，不觸發頁面的翻頁／作答快捷鍵；Esc 照常往外傳
    box.addEventListener('keydown', e => { if (e.key !== 'Escape') e.stopPropagation(); });
    return box;
  }
  return { VERSION, CATALOG, WHERE, calc, facts, parse, build, render };
})();
if (typeof module !== 'undefined') module.exports = A2UI;
