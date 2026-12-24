/* 互動卡：公式、問句判讀（三語）、數字核對、編號轉步驟、壞資料。node --test tests/cards.test.cjs */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm')
const game=path.resolve(__dirname,'../core/game'),A=require(game+'/cards-ask.js'),UI=require(game+'/a2ui.js')
let n=0
const ok=(name,v,info)=>{n++;assert.ok(v,name+(info===undefined?'':' '+JSON.stringify(info)))}
test('公式',()=>{
const near = (a, b, tol, msg) => { n++; assert.ok(Math.abs(a - b) <= tol, `${msg}：${a} ≠ ${b}`); }, eq = (a, b, m) => { n++; assert.deepEqual(a, b, m); };
const { thinLens: T, vertex: X, refract: R } = UI.calc;
// 薄透鏡：手算例
for (const [P, u, U, V, v, m] of [[5, -100, -1, 4, 25, -.25], [7, -10, -10, -3, -33.3, 3.33], [-4, -50, -2, -6, -16.7, .333], [20, -10, -10, 10, 10, -1], [-5, 10, 10, 5, 20, 2]]) {
  const r = T(P, u); near(r.U, U, .001, 'U'); near(r.V, V, .001, 'V'); near(r.v, v, .05, 'v'); near(r.m, m, .005, 'm'); eq(r.real, V > 0); eq(r.upright, m > 0);
}
eq(T(5, -20).infinite, true, '物在 F₁'); eq(T(5, 0).atLens, true); near(T(0, -50).m, 1, 1e-9, 'P=0');
// 頂點距離：手算例
near(X(-10, 12).Fc, -8.93, .005, 'Fc−'); near(X(10, 12).Fc, 11.36, .005, 'Fc+'); near(X(-10, 12).fromCornea, -112, 1e-9, '112'); near(X(10, 12).fromCornea, 88, 1e-9, '88');
eq(X(0, 12).Fc, 0); near(X(-7, 0).Fc, -7, 1e-9, 'd=0'); assert.ok(Math.abs(X(-4, 12).diff) < .25); n++;
for (let F = -20; F <= 20; F += .25) for (let d = 0; d <= 20; d++) { const r = X(F, d); assert.ok(Number.isFinite(r.Fc) && Math.sign(r.Fc) === Math.sign(F)); if (F) near(1000 / r.Fc, r.fromCornea, 1e-6, '1/Fc＝從角膜量的距離'); }
// 折射：手算例
near(R(1, 1.5, 60).angle, 35.3, .05, '35.3'); near(R(1, 1.5, 30).angle, 19.47, .01, '19.47'); near(R(1, 2, 30).angle, 14.48, .01, '14.48'); near(R(1.5, 1, 30).angle, 48.6, .05, '48.6');
near(R(1.33, 1, 0).critical, 48.8, .06, '水'); near(R(1.5, 1, 0).critical, 41.8, .05, '玻璃'); eq(R(1.33, 1, 50).total, true); eq(R(1.5, 1, 60).total, true); eq(R(2, 1, 30).total, true, '剛好臨界角'); eq(R(2, 1, 29.9).total, false);
eq(R(1, 1.5, 89).total, false); eq(R(1, 1.5, 89).critical, null); eq(R(1.4, 1.4, 89).total, false);
// 整個可調範圍不出現 NaN
for (let a = 1; a <= 2.5; a += .1) for (let b = 1; b <= 2.5; b += .1) for (let d = 0; d <= 89; d++) { const r = R(a, b, d); assert.ok(r.total || (r.angle >= 0 && r.angle <= 90)); }
for (let P = -20; P <= 20; P += .25) for (let u = -200; u <= 60; u++) { const r = T(P, u); assert.ok(r.atLens || r.infinite || (Number.isFinite(r.v) && Number.isFinite(r.m))); if (r.m) near(r.v / u, r.m, 1e-6, 'm=v/u'); }
})
test('問句、核對與步驟',()=>{
const L = 'ThinLensDiagram', V = 'VertexDistanceDiagram', R = 'RefractionDiagram';
// [問句, 種類, 值, 提示要包含（可省略）]
const yes = [
  ['給我互動圖 薄透鏡5D 物體在他前面35公分', L, [5, -35]], ['給我互動圖：薄透鏡 +5.00 D，實物在透鏡前 30 cm', L, [5, -30]], ['薄透鏡５Ｄ，物體在前面３５公分，像在哪裡？', L, [5, -35]],
  ['我要互動圖 -3.00D 透鏡 物體在左邊 50cm', L, [-3, -50]], ['畫一張圖 凸透鏡 +10D 物體在前方0.2公尺', L, [10, -20]], ['凹透鏡 4D 物體前方 50 公分 會成什麼像', L, [-4, -50], '取負'],
  ['互動圖 焦距20公分的凸透鏡，物距35公分', L, [5, -35], '焦距換算'], ['幫我畫光線圖 透鏡負5D 物距u=-25cm', L, [-5, -25]], ['薄透鏡 +7.00 D，實物位於透鏡前 10.0 cm，求像距', L, [7, -10]],
  ['給我薄透鏡的互動圖', L, [5, -30], '沒有寫的先用預設'], ['互動圖 薄透鏡 5D', L, [5, -30], '物距 −30 cm'], ['五D的薄透鏡 物體在前面三十五公分 像在哪', L, [5, -35]], ['互動圖 薄透鏡 -5D 虛物在後面10公分', L, [-5, 10], '虛物'],
  ['我想拉拉看 透鏡 8 D 東西放在它前面 15 公分', L, [8, -15]], ['互動圖 +5D 和 -5D 透鏡 物體前面 20 公分', L, [5, -20], '2 個屈光力'], ['給我互動圖 凸透鏡 -5D 物體前面 20 公分', L, [-5, -20], '請確認'], ['互動圖 5D 35公分', L, [5, -35], '當成透鏡前方'], ['薄透鏡5D 物高2公分 物體在前面35公分 像距多少', L, [5, -35]],
  ['給我互動圖：眼鏡 +8.00 D、頂點距離 14 mm，換成隱形眼鏡', V, [8, 14]], ['−6.00 D 的眼鏡換算成隱形眼鏡是多少？頂點距離 12 mm', V, [-6, 12]], ['近視1000度換隱形眼鏡要幾度', V, [-10, 12], '頂點距離 12 mm'], ['遠視 800 度，頂點距離1.2公分，隱形眼鏡度數多少', V, [8, 12]],
  ['互動圖 隱形眼鏡', V, [-10, 12], '沒有寫的'], ['眼鏡10D換隱形眼鏡 給我互動圖', V, [10, 12], '沒有寫近視或遠視'], ['一步一步算給我看：眼鏡 −10.00 D、頂點距離 12 mm，換成隱形眼鏡是幾度？', V, [-10, 12]],
  ['給我互動圖：光從水（折射率 1.33）射向空氣，入射角 40 度', R, [1.33, 1, 40]], ['光從空氣進入玻璃 入射角45度 折射角多少', R, [1, 1.5, 45]], ['互動圖 全反射 玻璃到空氣', R, [1.5, 1, 30], '入射角 30 度'], ['水到空氣的臨界角是幾度？', R, [1.33, 1, 30]],
  ['光由折射率1.6的介質射向空氣，入射角 50° 會全反射嗎', R, [1.6, 1, 50]], ['n1=1.5 n2=1.33 入射角 60 度 會怎樣', R, [1.5, 1.33, 60]], ['畫折射圖 光射入水 入射角 30 度', R, [1, 1.33, 30], '當成空氣'], ['一束光由空氣射入玻璃，和介面夾 30 度，折射角多少', R, [1, 1.5, 60], '從法線量'], ['給我互動圖 折射', R, [1.33, 1, 30], '沒有寫的'],
];
for (const [q, c, v, note] of yes) { const r = A.read(q), got = r && Object.values(r.values); ok(q, r && r.card && r.component === c && got.every((x, i) => Math.abs(x - v[i]) < 1e-6) && (!note || r.notes.join('').includes(note)), r && [r.component, got, r.notes]); if (r && r.card) { UI.build([r.card]); ok('可計算 ' + q, UI.facts(r.component, r.values).lines.length > 3); } }
// 要維持文字的問題
for (const q of ['什麼是動能？', '近視和遠視差在哪裡？', '臨界角的計算要注意什麼觀念？', '一步一步說明圖書館借書流程', '薄透鏡和厚透鏡差在哪', '為什麼 -10D 和 +10D 換隱形眼鏡一個變弱一個變強', '薄透鏡公式是什麼', '水循環的路徑', '用表格比較近視和遠視', '隱形眼鏡戴久了會怎樣？', '隱形眼鏡 −8 D 換回眼鏡是幾度', '凹面鏡焦距 20 公分 物體前面 30 公分 給我互動圖', '兩片透鏡 5D 和 3D 相距 10 公分 物體前 20 公分 像在哪', '薄透鏡 5D 像在後面 40 公分，物距多少', '大氣壓力 760 mmHg 算高嗎', '光圈直徑 3 mm 時景深多少', '葉綠體的功能是什麼', '倍率 1.0 是什麼意思', '近視 500 度算高度近視嗎？', '給我火山的圖片', '這個元件屈光力大約 43 D，為什麼？', '一步一步說明光合作用：照光時為什麼會放出氧氣？', '折射率是什麼', '螢幕距離 50 公分要用多少 D？', '調節力 5D 的人近點在幾公分？', '這題為什麼答案是 B？其他選項錯在哪？']) { const r = A.read(q); ok('維持文字：' + q, r === null, r); }
{ const r = A.read('互動圖 薄透鏡 50D 物體前面 10 公分'); ok('超出範圍有說明、不放圖', r && !r.card && /超出圖的範圍/.test(r.notes[0]), r); ok('物距 0', A.read('互動圖 薄透鏡 5D 物距 0 公分').card === null); }
{ const p = A.read('互動圖 薄透鏡5D 物體前面35公分'), r = A.read('那改成 15 公分呢', { prev: p }); ok('追問沿用', r && r.values.power === 5 && r.values.objectDistance === -15 && /沿用/.test(r.notes.join('')), r); ok('追問不亂抓', A.read('那近視呢', { prev: p }) === null && A.read('那改成 15 公分呢') === null); }
{ const r = A.read('薄透鏡', { explicit: true }); ok('按鈕視為指名', r && r.card); }
// 物體在 F 與 2F 之間
const f = UI.facts(L, { power: 5, objectDistance: -35 }); ok('5 D、35 cm', Math.abs(f.r.v - 46.667) < .01 && Math.abs(f.r.m + 1.3333) < .001 && f.r.real && !f.r.upright && f.region === 'F 與 2F 之間', f);
const reply = '**一句話結論：**\n物體在 2 倍焦距外，會在透鏡後方（對側）約 23.33 公分處，形成一個**倒立、縮小的實像** [3]。\n\n1. **計算焦距（f）**：\n   - 公式：f = 100 / P [2]\n   - f = 100/5 = 20 cm';
const got = A.check(reply, f); ok('抓到像距、大小、位置都錯的回答', got.length === 3 && /23\.33/.test(got.join()) && /縮小/.test(got.join()) && /2F 以外/.test(got.join()), got);
const fine = (t, x, name) => { const g = A.check(t, x); ok('正確文字不誤報 ' + name, !g.length, g); }, wrong = (t, x, name) => ok('抓錯 ' + name, A.check(t, x).length > 0);
fine('物體在 F 與 2F 之間（f = 20 cm，2F = 40 cm），會在透鏡後方 46.7 cm 處形成倒立、放大的實像。\nU = 1/(−0.35) = −2.86 D\nV = 5 − 2.86 = +2.14 D\nv = 1/2.14 = 0.467 m = 46.7 cm\nm = U/V = −2.86/2.14 = −1.33\n如果移到 2F 以外，像就會縮小。', f, 'lens'); fine('像距約 +46.7 公分，放大率約 −1.33 倍，是倒立放大的實像。不是虛像。', f, 'lens2');
wrong('像距約 25 公分。', f, '像距'); wrong('放大率約 −0.67 倍。', f, '倍率'); wrong('形成正立放大的虛像。', f, '虛像'); wrong('v = 100/4.29 = 23.33 cm', f, 'v=');
const f2 = UI.facts(L, { power: 5, objectDistance: -20 }); fine('物體剛好在焦點上，出射光平行，像在無限遠。', f2, '無限遠');
const g = UI.facts(V, { spectaclePower: -10, vertexDistance: 12 }); fine('隱形眼鏡約 −8.93 D，實務上取 −9.00 D。±4 D 以內差別不到 0.25 D。', g, 'vertex'); fine('Fc = −10.00 / (1 − 0.012 × (−10.00)) = −10.00 / 1.12 ≈ −8.93 D', g, 'vertex2'); wrong('換成隱形眼鏡約為 −11.36 D。', g, 'vertex'); wrong('結果是 −9.5 D。', g, 'vertex2'); wrong('隱形眼鏡約 +8.93 D。', g, '正負號');
const h = UI.facts(R, { n1: 1.33, n2: 1, incidenceAngle: 40 }); fine('臨界角約 48.8°，入射角 40° 小於臨界角，所以不會發生全反射，折射角約 58.7°。', h, 'refr'); wrong('折射角約 28.9°。', h, 'refr'); wrong('臨界角約 41.8 度，所以沒有折射。', h, 'θc'); wrong('這時會發生全反射。', h, 'TIR');
const h2 = UI.facts(R, { n1: 1.5, n2: 1, incidenceAngle: 60 }); fine('臨界角 41.8°，入射角 60° 比較大，所以發生全反射。', h2, 'TIR'); wrong('折射角約 35.3 度。', h2, 'TIR');
// 編號 → 步驟卡
const s1 = A.steps('結論先說。\n\n1. **太陽加熱海水** [1]\n   - 水變成水蒸氣\n2. 水蒸氣上升冷卻\n3. 形成雲再降雨\n\n最後提醒：這是循環。', '水循環'); const c1 = s1 && JSON.parse(s1.match(/```a2ui\n(.*)\n```/)[1]).createSurface.components[0]; ok('數字編號', c1 && c1.steps.length === 3 && c1.steps[0].why === '水變成水蒸氣' && s1.startsWith('結論先說。') && s1.endsWith('這是循環。'), s1); if (s1) UI.build(UI.parse(s1.match(/```a2ui\n(.*)\n```/)[1]));
ok('步驟一二三', /StepCard/.test(A.steps('步驟一：先看\n步驟二：再算\n步驟三：檢查') || '')); ok('粗體標題', /StepCard/.test(A.steps('**1. 換單位**\n0.012 m\n\n**2. 代入**\n−8.93 D') || '')); ok('第一步', /StepCard/.test(A.steps('第一步：看\n\n第二步：算') || ''));
ok('沒有編號不動', A.steps('只有一段話。') === null); ok('只有一項不動', A.steps('1. 一項') === null); ok('有表格不動', A.steps('1. 甲\n| a | b |\n2. 乙') === null); ok('教材沒有寫到不動', A.steps('教材沒有寫到。\n1. 甲\n2. 乙') === null); ok('小數不當編號', A.steps('1.5 倍\n2.5 倍') === null);
})
test('英文與日文',()=>{
  const L='ThinLensDiagram',V='VertexDistanceDiagram',R='RefractionDiagram'
  const yes=[
    [1,'Interactive diagram: thin lens, +5 D, object 35 cm in front of the lens',L,[5,-35]],
    [1,'A 5 D convex lens has an object 35 cm in front of it. Where is the image?',L,[5,-35]],
    [1,'Draw a ray diagram for a concave lens of 4 diopters, object 50 centimeters in front',L,[-4,-50],'negative power'],
    [1,'convex lens, focal length of 20 cm, object distance 35 cm, find the image distance',L,[5,-35],'focal length'],
    [1,'Interactive diagram of a thin lens',L,[5,-30],'Defaults used'],
    [1,'Interactive diagram: glasses to contact lenses, -10 D, vertex distance 12 mm',V,[-10,12]],
    [1,'My glasses are -6.00 D with a vertex distance of 12 mm. What contact lens power do I need?',V,[-6,12]],
    [1,'Light goes from water into air at an angle of incidence of 40 degrees. What is the angle of refraction?',R,[1.33,1,40]],
    [1,'Interactive diagram: refraction, n1 = 1.5, n2 = 1, angle of incidence 60 degrees',R,[1.5,1,60]],
    [2,'インタラクティブ図：薄レンズ、5 D、物体はレンズの前方 35 cm',L,[5,-35]],
    [2,'凸レンズ 焦点距離20cm 物体距離35cm 像はどこにできますか？',L,[5,-35],'焦点距離'],
    [2,'凹レンズ 4D の前方50センチに物体があるとき、像の位置は？',L,[-4,-50],'負の値'],
    [2,'薄レンズの図',L,[5,-30],'初期値'],
    [2,'インタラクティブ図：眼鏡からコンタクトレンズ、-10 D、頂点間距離 12 mm',V,[-10,12]],
    [2,'水から空気へ 入射角40度 屈折角は？',R,[1.33,1,40]],
    [2,'インタラクティブ図：光の屈折、n1 = 1.5、n2 = 1、入射角 60 度',R,[1.5,1,60]],
  ]
  try{
    for(const [lang,q,c,v,note] of yes){globalThis.cardLang=lang;const r=A.read(q);ok(q,r?.card&&r.component===c&&Object.values(r.values).every((x,i)=>Math.abs(x-v[i])<1e-6)&&(!note||r.notes.join(' ').includes(note)),r);if(lang===1)ok('英文提示不夾中文',!/[一-鿿]/.test(r.notes.join('')),r.notes);if(lang===1)ok('英文結果不夾中文',!/[一-鿿]/.test(UI.facts(c,r.values).lines.join('')))}
    for(const [lang,q] of [[1,'What is a thin lens?'],[1,'Why is the sky blue?'],[1,'What is the difference between a real image and a virtual image?'],[1,'Two lenses of 5 D and 3 D are 10 cm apart, object 20 cm in front. Where is the image?'],[1,'A concave mirror with focal length 20 cm, object 30 cm. Draw a diagram'],[1,'Explain step by step: how photosynthesis works'],[1,'A car goes 35 m in 5 s. What is its speed?'],[2,'光合成とは何ですか？'],[2,'薄レンズの公式は？'],[2,'凹面鏡の焦点距離20cm、物体30cm、図をください']]){globalThis.cardLang=lang;const r=A.read(q);ok('維持文字 '+q,r===null,r)}
    globalThis.cardLang=1
    const f=UI.facts(L,{power:5,objectDistance:-35})
    assert.deepEqual(A.check('The object is between F and 2F. The image is 46.7 cm behind the lens. It is real, inverted and enlarged, with a magnification of -1.33.',f),[])
    const bad=A.check('The object is beyond 2F. The image is 23.33 cm behind the lens. It is real, inverted and reduced.',f)
    ok('英文抓錯',bad.length===3&&/23\.33/.test(bad.join())&&!/[一-鿿]/.test(bad.join()),bad)
    ok('英文步驟',/StepCard/.test(A.steps('Step 1: Heat the water.\nStep 2: Stir it.\nStep 3: Let it cool.')||''))
    globalThis.cardLang=2
    assert.deepEqual(A.check('像はレンズの後方 46.7 cm にできる倒立・拡大の実像です。倍率は −1.33 です。',f),[])
    ok('日文抓錯',A.check('像はレンズの後方 23.33 cm にできる倒立・縮小の実像です。',f).length===2,A.check('像はレンズの後方 23.33 cm にできる倒立・縮小の実像です。',f))
    ok('日文步驟',/StepCard/.test(A.steps('手順1：水を温める\n手順2：混ぜる')||''))
  }finally{delete globalThis.cardLang}
})
test('文字版與壞資料',()=>{
  const context=vm.createContext({document:{},parent:{},console});vm.runInContext(fs.readFileSync(game+'/cards.js','utf8')+';this.CARDS=CARDS',context)
  const C=context.CARDS,wrap=c=>({version:'1.0',createSurface:{surfaceId:'c',catalogId:UI.CATALOG,components:c}}),fence=s=>'前文\n```a2ui\n'+s+'\n```\n後文'
  const step={id:'root',component:'StepCard',title:'標題',steps:[{text:'一'},{text:'二',why:'因為'}]}
  UI.build([wrap([step])])
  const plain=C.plain(fence(JSON.stringify(wrap([step]))));ok('文字版',/步驟 2：二/.test(plain)&&!/[{}]|surfaceId/.test(plain)&&plain.endsWith('後文'),plain)
  for(const raw of ['{','[]',JSON.stringify({...wrap([step]),version:'9'}),JSON.stringify(wrap([{id:'root',component:'Script'}])),JSON.stringify(wrap([{id:'root',component:'ThinLensDiagram',power:99,objectDistance:-30}])).slice(0,-3)]){
    let threw=false;try{for(const s of UI.build(UI.parse(raw)))if(![...s.comps.values()].every(c=>c.component==='StepCard'))throw Error()}catch{threw=true}
    ok('壞資料會被拒絕 '+raw.slice(0,60),threw);ok('仍有文字',C.toText(raw).trim()&&!/surfaceId/.test(C.toText(raw)))
  }
  const same=s=>assert.equal(C.html(s,t=>'<p>'+t+'</p>'),'<p>'+s+'</p>');same('一般文字');same('```js\nlet a=1\n```')
  ok('切成文字與卡片',/^<p>前文<\/p><div class="a2ui-slot".*<p>後文<\/p>$/s.test(C.html(fence(JSON.stringify(wrap([step]))),t=>'<p>'+t+'</p>')))
  ok('資料不會變成 HTML',!C.html(fence('"createSurface": "><script>\ud800'),t=>'').includes('<script'))
})
