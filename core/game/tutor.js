const AI = (() => {
  const MAX_CTX = 5200, PER_DOC = 700, TOP = 6, HISTORY = 6;
  const S = { msgs: [], q: null, busy: false, st: null, stErr: '' };
  let panel = null, list, inp, sendBtn, stEl, ctxEl, pageEl;
  let KB = null;
  const plain = s => String(s || '').replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/<[^>]+>/g, '').replace(/\*\*|__|`/g, '').replace(/[ \t]+/g, ' ').trim();
  // 問句裡常見、對檢索沒幫助的雙字詞
  const STOP = new Set('什麼 為什 麼是 答案 選項 其他 哪裡 在哪 錯在 這題 這個 請問 解釋 可以 一下 下列 何者 正確 錯誤 敘述 如何 怎麼 為何 是否 還是 請你 告訴 說明 以及 因為 所以 如果 的是 是什 有什 一個 不是 沒有'.split(' '));
  const qterms = s => terms(s).filter(t => !STOP.has(t));
  function terms(s) {
    s = String(s || '').normalize('NFKC').toLowerCase();
    const out = [];
    (s.match(/[㐀-鿿]+/g) || []).forEach(run => { if (run.length === 1) out.push(run); for (let i = 0; i < run.length - 1; i++) out.push(run.slice(i, i + 2)); });
    (s.match(/[a-z0-9α-ω]{2,}/g) || []).forEach(w => out.push(w));
    return out;
  }
  function buildKB() {
    const docs = [];
    (window.QB.questions || []).forEach(q => {
      const ex = Store.EX[q.exam]; if (!ex) return;
      const ch = (q.choices || []).map((c, i) => `${QV.labelOf(q, i)}. ${plain(c)}`).join('\n');
      docs.push({ k: 'q', id: q.id, subj: ex.subj, title: `${QV.exLabel(ex).replace(/^【[^】]*】\s*/, '')}・第 ${q.n} 題`,
        text: [plain(q.stem), ch, `答案：${q.ans}`, q.ex ? '詳解：' + plain(q.ex) : '', q.tag ? '考點：' + q.tag : ''].filter(Boolean).join('\n') });
    });
    const packs = typeof LEARN_UI !== 'undefined' ? LEARN_UI.packs : [];
    packs.forEach(p => p.lessons.forEach(l => l.steps.forEach((s, si) => {
      if (s.type !== 'card' && s.type !== 'recap' && s.type !== 'diagram') return;
      const pts = (s.points || []).map(x => typeof x === 'string' ? x : `${x.name}${x.desc ? '：' + x.desc : ''}`);
      docs.push({ k: 'card', pack: p.id, sid: `${p.id}/${l.id}/${si}`, subj: p.subject, title: `${p.title}・${l.title}${s.title ? '・' + s.title : s.type === 'recap' ? '・本課重點' : ''}`,
        text: [s.title, plain(s.body), ...(s.keys || []).map(plain), ...pts.map(plain)].filter(Boolean).join('\n') });
    })));
    const post = new Map(), len = [];
    docs.forEach((d, i) => {
      const tf = new Map(); const ts = terms(d.title + '\n' + d.text);
      ts.forEach(t => tf.set(t, (tf.get(t) || 0) + 1));
      tf.forEach((n, t) => { let a = post.get(t); if (!a) post.set(t, a = []); a.push(i, n); });
      len.push(ts.length);
    });
    KB = { docs, post, len, avg: len.reduce((a, b) => a + b, 0) / Math.max(1, len.length), packN: packs.length };
  }
  function search(query, subj, skip) {
    if (!(skip instanceof Set)) skip = new Set(skip ? [skip] : []);
    // 學習單元可能稍後才載入（導入素材在 IndexedDB），數量變了就重建
    if (!KB || KB.packN !== (typeof LEARN_UI !== 'undefined' ? LEARN_UI.packs.length : 0)) buildKB();
    const qt = [...new Set(qterms(query))], N = KB.docs.length, sc = new Float64Array(N);
    qt.forEach(t => {
      const a = KB.post.get(t); if (!a) return;
      const df = a.length / 2, idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      for (let i = 0; i < a.length; i += 2) { const d = a[i], f = a[i + 1]; sc[d] += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * KB.len[d] / KB.avg)); }
    });
    const idx = [];
    for (let i = 0; i < N; i++) if (sc[i] > 0 && !skip.has(KB.docs[i].id) && !skip.has(KB.docs[i].sid)) idx.push(i);
    if (subj) idx.forEach(i => { if (KB.docs[i].subj === subj) sc[i] *= 1.3; });
    idx.sort((a, b) => sc[b] - sc[a]);
    // 教材卡最多 3 筆排前面（講觀念），其餘給題庫題（講考法）
    const best = idx.length ? sc[idx[0]] : 0;
    const cards = idx.filter(i => KB.docs[i].k === 'card' && sc[i] >= best * 0.4).slice(0, 3), qs = idx.filter(i => KB.docs[i].k === 'q');
    const pick = cards.concat(qs).slice(0, TOP * 2);
    const out = []; let used = 0;
    for (const i of pick) {
      const d = KB.docs[i], txt = d.text.length > PER_DOC ? d.text.slice(0, PER_DOC) + '…' : d.text;
      if (used + txt.length > MAX_CTX || out.length >= TOP) break;
      used += txt.length; out.push({ ...d, text: txt });
    }
    return out;
  }
  const page = () => (typeof LEARN_UI !== 'undefined' && LEARN_UI.pageCtx && LEARN_UI.pageCtx()) || null;
  const EASY = '請把這一頁講得更好懂：先用一句話說重點、舉一個生活比喻，再一步一步慢慢解釋，最後提醒我容易搞錯的地方。';
  const EASY_Q = '這題我還沒作答，請把這題要用到的觀念講得更好懂，告訴我該怎麼想，但先不要告訴我答案。';
  function askPage() {
    const pg = page(); if (!pg) { U.toast('請先打開學習模式的課程'); return; }
    send(pg.todo ? EASY_Q : EASY, { page: pg, show: '✨ 把這頁講得更好懂' });
  }

  const tr=(zh,en,ja)=>[zh,en,ja][parent.Adventure.language]
  let ctrl
  function refreshStatus(){
    if(!stEl)return
    stEl.setAttribute('translate','no')
    stEl.textContent=parent.Tutor.proxy?
      tr('自備代理 · 送出前會確認內容','Personal proxy · Review before sending','個人プロキシ・送信前に確認'):
      tr('本機 AI · 免登入，首次下載約 429 MB','Local AI · First request downloads a 429 MB model. Questions remain on this device.','端末内 AI・初回のみ約429 MBをダウンロード。質問は端末内で処理します。')
    const setup=U.h('<button class="px-btn small blue">'+tr('設定','Settings','設定')+'</button>')
    setup.onclick=()=>{App.go('settings');U.$('#aiOptions').scrollIntoView({block:'center'})}
    stEl.appendChild(setup)
  }
  function settings(host){
    host.innerHTML=`<select class="px-in" id="provider"><option value="local">${tr('本機 AI（預設）','Local AI (default)','端末内 AI（標準）')}</option><option value="proxy">${tr('自備代理與 API','Personal API proxy','個人 API プロキシ')}</option></select>
      <p class="small-t dim" data-note></p>
      <div id="proxyFields"><label>HTTPS <input class="px-in" type="url" autocomplete="off" id="endpoint" placeholder="https://…/chat/completions"></label>
      <label>${tr('模型','Model','モデル')} <input class="px-in" id="model" autocomplete="off"></label>
      <label>API Key <input class="px-in" id="key" type="password" autocomplete="off"></label></div>
      <button class="px-btn small gold" id="saveAI">${tr('套用','Apply','適用')}</button>
      <button class="px-btn small" id="clearAI">${tr('清除金鑰','Clear key','キーを消去')}</button>`
    host.setAttribute('translate','no')
    const el=id=>host.querySelector('#'+id)
    const conf=parent.Tutor.config()
    el('provider').value=parent.Tutor.proxy?'proxy':'local'
    el('endpoint').value=conf.url;el('model').value=conf.model
    function show(){
      const local=el('provider').value==='local'
      el('proxyFields').hidden=local
      host.querySelector('[data-note]').textContent=local?
        tr('Qwen 模型初次從 Hugging Face 下載，約 429 MB。推論在本機執行，回答可能有誤。','Qwen runs locally. First download from Hugging Face is 429 MB. Check answers.','Hugging Face から初回約429 MBを取得。回答は端末内で生成します。内容をご確認ください。'):
        tr('代理可看到金鑰與確認送出的內容，可能收費。金鑰僅留本頁，變更網址須重填。','Your proxy receives your key and approved messages. Fees may apply. Keys stay in page memory only.','送信先にキーと確認した内容が渡ります。課金の可能性があります。キーはこのページ内のみ保持します。')
    }
    el('provider').onchange=show;show()
    el('endpoint').oninput=()=>{el('key').value='';parent.Tutor.clear()}
    el('saveAI').onclick=()=>{
      try{
        parent.Tutor.set(el('provider').value,el('endpoint').value,el('model').value,el('key').value)
        el('key').value='';refreshStatus();U.toast(tr('設定已套用','Applied','適用しました'))
      }catch{U.toast(tr('請輸入完整 HTTPS 網址、模型和金鑰','Enter HTTPS endpoint, model and key','HTTPS URL、モデル、キーを入力してください'))}
    }
    el('clearAI').onclick=()=>{parent.Tutor.clear();settings(host);refreshStatus()}
  }
  async function send(text,opt={}){
    if(S.busy||!text.trim())return
    const pg=opt.page||page(),q=Store.Q[S.q||pg?.qid]
    const refs=search(q?.stem||pg?.query||text,pg?.subj,pg?.skip).slice(0,2)
    const context=q?[q.stem,...(q.choices||[]),q.ans,q.ex].join('\n'):pg?.text
    const prompt=[context?.slice(0,680),...refs.map((v,i)=>'['+(i+1)+'] '+v.text.slice(0,180)),text].filter(Boolean).join('\n')
    const bot={role:'assistant',ask:text,refs,text:'…'}
    const previous=S.msgs.slice(-2).filter(m=>!m.err).map(m=>m.text.slice(0,155)).join('\n')
    S.msgs.push({role:'user',text},bot)
    ctrl=new AbortController()
    S.busy=true;draw()
    const paint=t=>{bot.text=t;draw()}
    try{
      const msg=[previous,prompt].filter(Boolean).join('\n')
      if(parent.Tutor.proxy){
        if(!await U.confirm(tr('將以下內容送給你的代理，可能收費。','Send this to your proxy? Fees may apply.','以下を送信しますか？料金がかかる場合があります。'),U.esc(parent.Tutor.config().url+'\n\n'+msg).replaceAll('\n','<br>'))){S.msgs.splice(-2);inp.value=text;return}
        paint(await parent.Tutor.send(msg,ctrl.signal))
      }else{
        const output=await parent.LocalTutor.ask(msg,parent.Adventure.language,
          (value,done)=>{if(!ctrl.signal.aborted)paint(parent.LocalTutor.status(parent.Adventure.language,value,done))},paint,ctrl.signal)
        ctrl.signal.throwIfAborted()
        if(!output?.trim())throw Error('empty')
        paint(output)
      }
    }catch(e){
      bot.err=true
      paint(ctrl.signal.aborted?tr('已取消','Canceled','キャンセルしました'):e.message==='large'?tr('請縮短問題或開啟新對話。','Shorten your question or start a new chat.','質問を短くしてください。'):tr('未完成。請檢查網路、儲存空間及裝置記憶體，或在設定改用自備代理。','Check network, storage and memory, or configure your own proxy.','通信・空き容量・メモリを確認するか、設定でプロキシを選択してください。'))
    }finally{S.busy=false;draw()}
  }
  function msgHTML(m,i){
    if(m.role==='user')return `<div class="ai-msg me"><div class="ai-bub" translate="no">${U.esc(m.text)}</div></div>`
    return `<div class="ai-msg bot" data-i="${i}"><div class="ai-bub"><div translate="no" class="ai-plain">${U.esc(m.text)}</div></div>
      <div class="ai-foot">${m.refs.map((r,k)=>`<button class="px-btn small" translate="no" data-ref="${k+1}">[${k+1}] ${U.esc(r.title)}</button>`).join('')}
      ${m.err&&!S.busy?'<button class="px-btn small" data-act="retry">'+tr('重試','Retry','再試行')+'</button>':''}
      ${S.busy&&m===S.msgs.at(-1)?'<button class="px-btn small" data-act="cancel">'+tr('取消','Cancel','キャンセル')+'</button>':''}
      ${m.err||S.busy?'':'<button class="px-btn small" data-act="star">☆ 收藏</button><button class="px-btn small" data-act="copy">複製</button>'}</div></div>`
  }
  function draw() {
    if (!panel) return;
    list.innerHTML = S.msgs.length ? S.msgs.map(msgHTML).join('') : `<div class="ai-empty dim small-t">
      <p>可以問觀念、問題目為什麼選這個答案、請它出類似題或整理重點。</p>
      <p>回答會先參考這個遊戲裡的題庫與教材，並標出處 [1]；點出處可以直接打開那一題或那一課。</p>
      <p>AI 也會出錯，請對照講義核對重要內容。</p></div>`;
    if (typeof GLOSS !== 'undefined') list.querySelectorAll('.ai-msg.bot[data-i] .ai-bub').forEach(el => GLOSS.scan(el));
    list.scrollTop = list.scrollHeight;
    sendBtn.disabled = S.busy;
    const q = S.q && Store.Q[S.q];
    ctxEl.hidden = !q;
    if (q) { const ex = Store.EX[q.exam]; ctxEl.innerHTML = `<span>📎 一起附上：${U.esc(ex ? QV.exLabel(ex).replace(/^【[^】]*】\s*/, '') : '')}・第 ${U.esc(q.n)} 題</span><button class="ai-x" data-act="unq" title="不附這題">✕</button>`; }
    drawPage();
  }
  /* 「把這頁講得更好懂」：只在學習模式的課程裡出現，換頁時跟著更新 */
  function drawPage() {
    if (!panel) return;
    const pg = page();
    pageEl.hidden = !pg;
    if (!pg) return;
    pageEl.innerHTML = `<button class="px-btn small blue" data-act="page" ${S.busy ? 'disabled' : ''}>✨ 把這頁講得更好懂</button><span class="dim" title="${U.esc(pg.label)}">📖 ${U.esc(pg.label)}・提問會附本頁文字${pg.images?.length ? `與 ${pg.images.length} 張圖` : ''}</span>`
      + (pg.quick?.length ? `<div class="aip-quick">${pg.quick.map(q => `<button class="px-btn small" data-act="quick" data-q="${U.esc(q)}" ${S.busy ? 'disabled' : ''}>${U.esc(q)}</button>`).join('')}</div>` : '');
  }
  document.addEventListener('learnpage', () => { if (panel && !panel.hidden) drawPage(); });
  function openRef(m, k) {
    const r = (m.refs || [])[k - 1]; if (!r) return;
    if (r.k === 'q') { const q = Store.Q[r.id]; if (q) QV.practiceModal(q); }
    else { App.go('learn', { pack: r.pack }); }
  }
  async function bookmark(m, i) {
    if (typeof LEARN_UI === 'undefined') return;
    const q = m.ask || S.msgs[i - 1]?.show || '', found = LEARN_UI.aiFind(q, m.text);
    if (found) { panel.style.zIndex = '49'; try { if (await U.confirm('取消收藏', '確定要移除這則 AI 問答？')) { LEARN_UI.aiUnstar(found[0]); draw(); } } finally { panel.style.zIndex = ''; } return; }
    const packs = LEARN_UI.lessonPacks.filter(p => C.SUBJECTS[p.subject] && p.lessons?.length);
    if (!packs.length) { U.toast('目前沒有可收藏的課程'); return; }
    const preferred = LEARN_UI.curPage() || S.msgs[i - 1]?.lessonCtx || LEARN_UI.lastInfo();
    const initial = packs.find(p => p.id === preferred?.p && p.lessons.some(l => l.id === preferred.l)) || packs[0];
    const body = U.h('<div class="ai-star-form col"><label>科目 <select class="px-in" data-field="subject"></select></label><label>單元 <select class="px-in" data-field="pack"></select></label><label>課 <select class="px-in" data-field="lesson"></select></label></div>');
    const sub = body.querySelector('[data-field=subject]'), pack = body.querySelector('[data-field=pack]'), lesson = body.querySelector('[data-field=lesson]');
    const opts = (select, items, selected) => { select.innerHTML = items.map(([v, t]) => `<option value="${U.esc(v)}">${U.esc(t)}</option>`).join(''); if (selected) select.value = selected; };
    const setLessons = selected => { const p = packs.find(x => x.id === pack.value); opts(lesson, p.lessons.map(l => [l.id, l.title]), selected); };
    const setPacks = (selected, lid) => { opts(pack, packs.filter(p => p.subject === sub.value).map(p => [p.id, p.title]), selected); setLessons(lid); };
    opts(sub, [...new Set(packs.map(p => p.subject))].map(id => [id, C.SUBJECTS[id].name]), initial.subject);
    setPacks(initial.id, preferred?.p === initial.id ? preferred.l : null);
    sub.onchange = () => setPacks(); pack.onchange = () => setLessons();
    const dialog = U.modal({ title: '收藏 AI 問答', body, narrow: true, buttons: [{ label: '取消' }, { label: '收藏', cls: 'gold', onClick: () => { if (LEARN_UI.aiStar({ p: pack.value, l: lesson.value, q, a: m.text })) { U.toast('已收藏到知識筆記'); draw(); } } }] });
    dialog.el.parentElement.style.zIndex = '100';
  }
  function build() {
    panel = U.h(`<div id="aiPanel" class="aip" hidden tabindex="-1">
      <div class="aip-head"><span>💬 AI 助教</span><span class="grow"></span><button class="aip-btn" data-act="new" title="新對話">🗑</button><button class="aip-btn" data-act="close" title="關閉（Esc）">✕</button></div>
      <div class="aip-st small-t"></div>
      <div class="aip-list"></div>
      <div class="aip-ctx small-t" hidden></div>
      <div class="aip-page small-t" hidden></div>
      <form class="ai-table-form" hidden><label>要比較的東西</label><div class="ai-table-items"><input class="px-in" placeholder="項目 1" required><input class="px-in" placeholder="項目 2" required></div><button type="button" class="px-btn small" data-act="table-add">＋ 新增項目</button><label>比較哪些面向（可留空，讓 AI 決定）<input class="px-in" name="aspects"></label><button class="px-btn small gold" type="submit">做表格 ▶</button></form>
      <form class="ai-flow-form" hidden><label>要畫什麼的途徑／流程<input class="px-in" name="topic" placeholder="例如：水循環" required></label><label>起點（可留空）<input class="px-in" name="start"></label><label>終點（可留空）<input class="px-in" name="end"></label><button class="px-btn small gold" type="submit">畫流程圖 ▶</button></form>
      <div class="aip-in"><textarea rows="2" placeholder="輸入問題（Enter 送出，Shift+Enter 換行）"></textarea><button class="px-btn small" data-act="table">📊 比較表</button><button class="px-btn small" data-act="flow">➜ 流程圖</button><button class="px-btn gold" data-act="send">送出</button></div>
    </div>`);
    document.body.appendChild(panel);
    list = U.$('.aip-list', panel); inp = U.$('textarea', panel); sendBtn = U.$('[data-act="send"]', panel); stEl = U.$('.aip-st', panel); ctxEl = U.$('.aip-ctx', panel); pageEl = U.$('.aip-page', panel);
    const tableForm = U.$('.ai-table-form', panel), tableItems = U.$('.ai-table-items', panel);
    const flowForm = U.$('.ai-flow-form', panel);
    flowForm.onsubmit = e => { e.preventDefault(); if (S.busy) return; const topic = flowForm.elements.topic.value.trim(); if (!topic) return; const start = flowForm.elements.start.value.trim(), end = flowForm.elements.end.value.trim(); flowForm.hidden = true; send(`請畫出${topic}的途徑／流程${start ? `，起點：${start}` : ''}${end ? `，終點：${end}` : ''}`, { flow: true }); };
    tableForm.onsubmit = e => { e.preventDefault(); if (S.busy) return; const items = [...tableItems.querySelectorAll('input')].map(x => x.value.trim()).filter(Boolean); if (items.length < 2) { U.toast('請輸入至少兩個比較項目'); return; } const aspects = tableForm.elements.aspects.value.trim(); tableForm.hidden = true; send(`請用表格比較：${items.join('、')}${aspects ? `（面向：${aspects}）` : ''}`, { table: true }); };
    panel.addEventListener('click', e => {
      const a = e.target.closest('[data-act],[data-ai],[data-ref]'); if (!a) return;
      const mEl = a.closest('[data-i]'), m = mEl && S.msgs[+mEl.dataset.i];
      if (a.dataset.ref && m) return openRef(m, +a.dataset.ref);
      switch (a.dataset.act) {
        case 'cancel':ctrl?.abort();return
        case 'retry':if(m?.err&&!S.busy)return send(m.ask);return
        case 'send': return go();
        case 'flow': flowForm.hidden = !flowForm.hidden; if (!flowForm.hidden) { tableForm.hidden = true; flowForm.elements.topic.focus(); } return;
        case 'table': tableForm.hidden = !tableForm.hidden; if (!tableForm.hidden) { flowForm.hidden = true; tableItems.querySelector('input').focus(); } return;
        case 'table-add': { const n = tableItems.children.length; if (n >= 6) return; const input = document.createElement('input'); input.className = 'px-in'; input.placeholder = `項目 ${n + 1}`; tableItems.appendChild(input); if (n + 1 === 6) a.disabled = true; input.focus(); return; }
        case 'page': return askPage();
        case 'quick': return send(a.dataset.q);
        case 'close': return toggle(false);
        case 'new': ctrl?.abort(); S.msgs = []; S.q = null; draw(); return;
        case 'unq': S.q = null; draw(); return;
        case 'star': return m && bookmark(m, +mEl.dataset.i);
        case 'copy': if (m) navigator.clipboard && navigator.clipboard.writeText(m.text).then(() => U.toast('已複製'), () => U.toast('無法複製')); return;
      }
    });
    const go = () => { const t = inp.value; if (!t.trim() || S.busy) return; inp.value = ''; send(t); };
    // 視窗內的按鍵不要觸發作答快捷鍵
    panel.addEventListener('keydown', e => {
      e.stopPropagation();
      if (e.key === 'Escape') toggle(false);
      else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && e.target === inp) { e.preventDefault(); go(); }
    });
    U.grip(panel, { key: 'ai', minW: 300, minH: 320, mobileH: true, apply: (w, h) => { panel.style.width = w + 'px'; panel.style.height = h + 'px'; }, reset: () => { panel.style.width = panel.style.height = ''; } });
    const head = U.$('.aip-head', panel);
    // 拖曳標題列移動（手機也可以：拖過之後就不再貼底，雙擊標題列回到原位）
    head.onpointerdown = e => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      const r = panel.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      try { head.setPointerCapture(e.pointerId); } catch (err) {}
      head.onpointermove = ev => {
        if (!panel.classList.contains('free')) { panel.classList.add('free'); if (innerWidth <= 640) panel.style.setProperty('--mh', Math.min(r.height, innerHeight - 60) + 'px'); }
        const w = panel.getBoundingClientRect().width;
        panel.style.left = U.clamp(ev.clientX - dx, 0, Math.max(0, innerWidth - w)) + 'px';
        panel.style.top = U.clamp(ev.clientY - dy, 0, innerHeight - 40) + 'px';
        panel.style.right = 'auto'; panel.style.bottom = 'auto';
      };
      head.onpointerup = head.onpointercancel = () => { head.onpointermove = head.onpointerup = head.onpointercancel = null; };
    };
    head.ondblclick = e => { if (e.target.closest('button')) return; panel.classList.remove('free'); panel.style.left = panel.style.top = panel.style.right = panel.style.bottom = ''; };
    draw();
  }
  function toggle(show) {
    if(show===false||(show===undefined&&panel&&!panel.hidden))ctrl?.abort()
    if(!panel&&show===false)return
    if(!panel)build()
    if (show === undefined) show = panel.hidden;
    panel.hidden = !show;
    const b = document.getElementById('aiMini'); if (b) b.classList.toggle('on', show);
    if (show) { parent.Tutor.opened();refreshStatus(); draw(); if (!matchMedia('(pointer:coarse)').matches) inp.focus(); }
  }
  /* 從題目詳解開啟：附上這題，並預填一個常見問法 */
  function askAbout(qid) {
    const q = Store.Q[qid]; if (!q) return toggle(true);
    toggle(true); S.q = q.id; draw();
    if (!inp.value.trim()) { inp.value = q.choices && q.choices.length ? `這題為什麼答案是 ${q.ans}？其他選項錯在哪？` : '請解釋這題的觀念與解法。'; inp.select(); }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-askai]'); if (b) { e.preventDefault(); e.stopPropagation(); askAbout(b.dataset.askai); } });

  /* 頂部按鈕（toolmenu.js 會把它收進 ☰ 選單） */
  function mountMini() {
    const res = document.getElementById('topRes'); if (!res || document.getElementById('aiMini')) return;
    const b = document.createElement('button');
    b.className = 'px-btn small'; b.id = 'aiMini'; b.title = 'AI 助教'; b.textContent = '💬';
    b.onclick = () => toggle();
    res.appendChild(b);
  }
  mountMini();
  return { open:()=>toggle(true),toggle,askAbout,askPage,search,settings }
})()
