'use strict'
// 蘇白 · 原創功能示範。只在暫存試玩時建立，不放入個人教材，也沒有任何課程資料。
// examples/study-tools.json 是同一份內容的繁中版，由 tools/bundle.py 產生。
function studySample(lang){
  const text=(zh,en,ja)=>[zh,en,ja][lang]
  const opposite=text('對邊 ÷ 斜邊','opposite ÷ hypotenuse','対辺 ÷ 斜辺')
  const adjacent=text('鄰邊 ÷ 斜邊','adjacent ÷ hypotenuse','隣辺 ÷ 斜辺')
  const slope=text('對邊 ÷ 鄰邊','opposite ÷ adjacent','対辺 ÷ 隣辺')
  return {
    version:3,id:'study-tools',subject:'math',title:text('功能示範：三角比','Feature tour: trig ratios','機能紹介：三角比'),
    books:[
      {name:text('考前衝刺','Final sprint','直前対策'),qids:['q1','q2','q3','q6']},
      {name:text('給分規則示範','Scoring rules','採点ルール'),qids:['q3','q4']}
    ],
    lessons:[
      {
        goal:text('分清三種三角比','Tell the three ratios apart','三つの三角比を区別する'),
        intuition:text('站在角 $\\theta$ 往外看，面前是對邊，腳邊是鄰邊，最長的是斜邊。','Stand at angle $\\theta$. The side across from you is opposite, the one beside you is adjacent, and the longest is the hypotenuse.','角 $\\theta$ に立つと、向かいが対辺、足元が隣辺、一番長いのが斜辺です。'),
        principle:text('直角三角形的大小改變時，只要角度相同，三邊的比值就不變。','In right triangles with the same angle, the side ratios stay the same at any size.','直角三角形の大きさが変わっても、角度が同じなら辺の比は変わりません。'),
        example:[
          text('對邊 3、鄰邊 4、斜邊 5，求 $\\tan\\theta$。','Opposite 3, adjacent 4, hypotenuse 5. Find $\\tan\\theta$.','対辺 3、隣辺 4、斜辺 5 のとき $\\tan\\theta$ を求める。'),
          text('正切是對邊除以鄰邊，$\\tan\\theta=\\frac{3}{4}$。','Tangent is opposite over adjacent, so $\\tan\\theta=\\frac{3}{4}$.','正接は対辺÷隣辺なので $\\tan\\theta=\\frac{3}{4}$。'),
          text('驗算：$\\frac{\\sin\\theta}{\\cos\\theta}=\\frac{3}{5}\\div\\frac{4}{5}=\\frac{3}{4}$。','Check: $\\frac{\\sin\\theta}{\\cos\\theta}=\\frac{3}{5}\\div\\frac{4}{5}=\\frac{3}{4}$.','検算：$\\frac{\\sin\\theta}{\\cos\\theta}=\\frac{3}{5}\\div\\frac{4}{5}=\\frac{3}{4}$。')
        ],
        trap:text('換一個銳角，對邊和鄰邊就會對調。先標角，再認邊。','Switch to the other acute angle and opposite and adjacent swap. Mark the angle first.','もう一方の鋭角では対辺と隣辺が入れ替わります。先に角を決めましょう。'),
        check:'q1',
        pages:[
          {
            type:'match',title:text('配對卡：比值看哪兩邊','Pair card: which two sides?','ペアカード：どの二辺の比？'),
            pairs:[['$\\sin\\theta$',opposite],['$\\cos\\theta$',adjacent],['$\\tan\\theta$',slope]],
            memory:text('正弦看對面，餘弦看旁邊，正切不用斜邊。','Sine looks across, cosine looks beside, tangent skips the hypotenuse.','正弦は向かい、余弦は隣、正接は斜辺を使わない。'),
            trap:text('$\\cos\\theta$ 用鄰邊，不是對邊。','$\\cos\\theta$ uses the adjacent side, not the opposite.','$\\cos\\theta$ に使うのは対辺ではなく隣辺。'),
            body:text('這段說明預設收合。三個比值的分母不同：$\\sin\\theta$ 與 $\\cos\\theta$ 都除以斜邊，所以銳角時小於 1；$\\tan\\theta=\\frac{\\sin\\theta}{\\cos\\theta}$，斜邊會約掉，因此可以大於 1。','This note starts folded. $\\sin\\theta$ and $\\cos\\theta$ both divide by the hypotenuse, so they stay below 1 for acute angles. In $\\tan\\theta=\\frac{\\sin\\theta}{\\cos\\theta}$ the hypotenuse cancels, so it can exceed 1.','この説明は最初は閉じています。$\\sin\\theta$ と $\\cos\\theta$ は斜辺で割るので鋭角では 1 未満。$\\tan\\theta=\\frac{\\sin\\theta}{\\cos\\theta}$ では斜辺が約分され、1 を超えることもあります。')
          },
          {
            type:'recall',title:text('遮答速記：先說答案再翻開','Recall: answer, then reveal','暗記シート：答えてから確認'),
            body:text('每頁六組。先在心裡說出右邊，再點一下對照。','Six pairs per page. Say the answer to yourself, then tap to check.','1ページ6組。右側を思い出してからタップして確認。'),
            pairs:[
              ['$\\sin\\theta$',opposite],['$\\cos\\theta$',adjacent],['$\\tan\\theta$',slope],
              ['$\\sin 30^\\circ$','$\\frac{1}{2}$'],['$\\cos 30^\\circ$','$\\frac{\\sqrt{3}}{2}$'],['$\\tan 45^\\circ$','$1$'],
              ['$\\sin^2\\theta+\\cos^2\\theta$','$1$'],['$\\frac{\\sin\\theta}{\\cos\\theta}$','$\\tan\\theta$']
            ]
          },
          {type:'trial',title:text('馬上試一題','Quick check','すぐに確認'),body:text('用剛才的對應判斷。','Use the pairs you just learned.','今の対応を使って答えましょう。'),qids:['q5']}
        ]
      },
      {
        goal:text('把重力拆到斜面上','Split gravity along a slope','重力を斜面方向に分ける'),
        intuition:text('斜面越陡，物體越容易往下滑，因為沿斜面的那一份重力變大。','A steeper slope makes sliding easier because more of the weight acts along it.','斜面が急なほど滑りやすいのは、斜面に沿う重力の成分が大きくなるからです。'),
        principle:text('斜面與水平面夾角為 $\\theta$ 時，重力沿斜面的分量是 $mg\\sin\\theta$，垂直斜面的分量是 $mg\\cos\\theta$。','For a slope at angle $\\theta$ to the horizontal, gravity has component $mg\\sin\\theta$ along it and $mg\\cos\\theta$ perpendicular to it.','水平面との角が $\\theta$ の斜面では、重力の斜面方向の成分は $mg\\sin\\theta$、垂直方向は $mg\\cos\\theta$。'),
        example:[
          text('重 20 N 的箱子放在 $30^\\circ$ 斜面上，沿斜面的重力分量是多少？','A 20 N box rests on a $30^\\circ$ slope. Find the weight component along it.','重さ 20 N の箱が $30^\\circ$ の斜面にある。斜面方向の成分は？'),
          '$20\\times\\sin 30^\\circ=20\\times\\frac{1}{2}=10$ N',
          text('驗算：角度是 $0^\\circ$ 時分量為 0，平地不會自己滑，合理。','Check: at $0^\\circ$ the component is 0, as expected on level ground.','検算：$0^\\circ$ なら成分は 0。平地では滑らないので妥当。')
        ],
        trap:text('這裡的 $\\theta$ 是斜面與水平面的夾角。若給的是與鉛直線的夾角，正弦和餘弦要對調。','Here $\\theta$ is measured from the horizontal. If it is given from the vertical, swap sine and cosine.','ここでの $\\theta$ は水平面との角。鉛直線との角なら正弦と余弦が入れ替わります。'),
        check:'q6',
        pages:[{
          type:'match',title:text('配對卡：斜面分量','Pair card: slope components','ペアカード：斜面の成分'),
          pairs:[['$mg\\sin\\theta$',text('沿斜面向下','down along the slope','斜面に沿って下向き')],['$mg\\cos\\theta$',text('垂直壓向斜面','pressing into the slope','斜面を垂直に押す向き')]],
          memory:text('讓角度變成 0：會消失的那一份就是沿斜面的。','Set the angle to 0. The part that vanishes acts along the slope.','角度を 0 にして消えるほうが斜面方向。'),
          body:text('$\\theta=0^\\circ$ 時是平地，$\\sin 0^\\circ=0$，沒有往下滑的分量；$\\cos 0^\\circ=1$，整個重力都壓在地面上。','At $\\theta=0^\\circ$ the ground is level. $\\sin 0^\\circ=0$ leaves nothing pulling along it, and $\\cos 0^\\circ=1$ means the full weight presses down.','$\\theta=0^\\circ$ は平地。$\\sin 0^\\circ=0$ で滑る成分はなく、$\\cos 0^\\circ=1$ なので重力はすべて地面を押します。')
        }]
      }
    ],
    questions:[
      {
        id:'q1',type:'single',answer:'B',ref:'$\\sin\\theta$ = '+opposite,
        stem:text('直角三角形中，角 $\\theta$ 的對邊是 3、斜邊是 5，$\\sin\\theta$ 是多少？','In a right triangle, the side opposite $\\theta$ is 3 and the hypotenuse is 5. What is $\\sin\\theta$?','直角三角形で角 $\\theta$ の対辺が 3、斜辺が 5 のとき、$\\sin\\theta$ は？'),
        options:['$\\frac{4}{5}$','$\\frac{3}{5}$','$\\frac{3}{4}$','$\\frac{5}{3}$'],
        steps:[text('正弦取對邊與斜邊。','Sine uses opposite and hypotenuse.','正弦は対辺と斜辺を使う。'),'$\\sin\\theta=\\frac{3}{5}$',text('銳角的正弦小於 1，合理。','Sine of an acute angle is below 1, as expected.','鋭角の正弦は 1 未満なので妥当。')],
        feedback:[text('這是餘弦。','This is cosine.','これは余弦。'),text('對邊除以斜邊，正確。','Opposite over hypotenuse. Correct.','対辺÷斜辺で正しい。'),text('這是正切。','This is tangent.','これは正接。'),text('分子和分母顛倒了。','The fraction is upside down.','分子と分母が逆。')]
      },
      {
        id:'q2',type:'multi',answer:'AB',ref:'$\\sin 30^\\circ=\\cos 60^\\circ=\\frac{1}{2}$',
        stem:text('哪些值等於 $\\frac{1}{2}$？','Which values equal $\\frac{1}{2}$?','$\\frac{1}{2}$ に等しいものは？'),
        options:['$\\sin 30^\\circ$','$\\cos 60^\\circ$','$\\tan 45^\\circ$','$\\cos 30^\\circ$'],
        steps:[text('用 30–60–90 三角形，三邊比是 $1:\\sqrt{3}:2$。','Use a 30–60–90 triangle with sides $1:\\sqrt{3}:2$.','30–60–90 の三角形、辺の比は $1:\\sqrt{3}:2$。'),text('30° 的對邊也是 60° 的鄰邊，兩者都是 $\\frac{1}{2}$。','The side opposite 30° is adjacent to 60°, so both are $\\frac{1}{2}$.','30° の対辺は 60° の隣辺なので、どちらも $\\frac{1}{2}$。'),text('只選其中一個算部分正確。','Picking only one is partly correct.','片方だけなら部分正解。')],
        feedback:['$\\frac{1}{2}$','$\\frac{1}{2}$','$1$','$\\frac{\\sqrt{3}}{2}$']
      },
      {
        id:'q3',type:'multi',answer:'ABC',acceptedKeys:['A','B','C','AB','AC','BC','ABC'],ref:text('任一種可行方法或其組合均給分。','Any workable method, or any mix of them, earns credit.','使える方法なら一つでも組み合わせでも正解。'),
        stem:text('已知直角三角形的三邊長，想求銳角 $\\theta$。選出一種或多種可行做法。','You know all three sides of a right triangle and want the acute angle $\\theta$. Choose one or more methods that work.','直角三角形の三辺が分かっている。鋭角 $\\theta$ を求める方法を一つ以上選びましょう。'),
        options:[text('用 $\\sin\\theta$ 反求','Work back from $\\sin\\theta$','$\\sin\\theta$ から逆算'),text('用 $\\cos\\theta$ 反求','Work back from $\\cos\\theta$','$\\cos\\theta$ から逆算'),text('用 $\\tan\\theta$ 反求','Work back from $\\tan\\theta$','$\\tan\\theta$ から逆算'),text('只看周長','Use the perimeter alone','周の長さだけを見る')],
        steps:[text('三邊都知道，任兩邊的比值都能算。','With all sides known, any ratio can be found.','三辺が分かれば、どの比も求められる。'),text('銳角範圍內，每個比值只對應一個角。','For acute angles, each ratio matches exactly one angle.','鋭角では、比の値ごとに角が一つ決まる。'),text('所以選一種或多種可行做法都給分，選到 D 就不給分。','So any mix of workable methods is credited. Including D is not.','使える方法ならいくつ選んでも正解。D を含むと不正解。')],
        feedback:[text('可行。','Works.','使える。'),text('可行。','Works.','使える。'),text('可行。','Works.','使える。'),text('周長相同的直角三角形可以有不同角度。','Right triangles with equal perimeters can have different angles.','周が同じでも角度の違う直角三角形がある。')]
      },
      {
        id:'q4',type:'single',answer:'D',fullCredit:true,ref:text('題目漏了條件，全體給分。','A condition is missing, so everyone gets credit.','条件が抜けているため、全員正解。'),
        stem:text('【瑕疵題示範】直角三角形的斜邊是 10，角 $\\theta$ 的對邊是多少？','[Flawed item demo] The hypotenuse of a right triangle is 10. How long is the side opposite $\\theta$?','【不備のある問題の例】直角三角形の斜辺は 10。角 $\\theta$ の対辺の長さは？'),
        options:['5','6','8',text('條件不足','Not enough information','条件が足りない')],
        steps:[text('對邊等於 $10\\sin\\theta$。','The opposite side is $10\\sin\\theta$.','対辺は $10\\sin\\theta$。'),text('題目沒有給 $\\theta$，無法算出唯一答案。','No value of $\\theta$ is given, so there is no single answer.','$\\theta$ の値がなく、答えは一つに決まらない。'),text('發現題目有瑕疵時，可以保留原題並設定一律給分。','You can keep a flawed item and give everyone credit.','不備のある問題は、残したまま全員正解にできます。')],
        feedback:[text('只有 $\\theta=30^\\circ$ 時成立。','Only true when $\\theta=30^\\circ$.','$\\theta=30^\\circ$ の場合だけ。'),text('需要 $\\sin\\theta=0.6$。','Needs $\\sin\\theta=0.6$.','$\\sin\\theta=0.6$ が必要。'),text('需要 $\\sin\\theta=0.8$。','Needs $\\sin\\theta=0.8$.','$\\sin\\theta=0.8$ が必要。'),text('這才是嚴謹的判斷。','This is the rigorous answer.','厳密にはこれが正しい。')]
      },
      {
        id:'q5',type:'tf',answer:'B',ref:'$\\tan\\theta=\\frac{\\sin\\theta}{\\cos\\theta}$',
        stem:text('銳角的 $\\tan\\theta$ 一定小於 1。','For acute angles, $\\tan\\theta$ is always below 1.','鋭角の $\\tan\\theta$ は必ず 1 より小さい。'),
        options:[text('是','True','正しい'),text('否','False','誤り')],
        steps:[text('正切是對邊除以鄰邊。','Tangent is opposite over adjacent.','正接は対辺÷隣辺。'),text('角度超過 45° 時，對邊比鄰邊長。','Past 45°, the opposite side is longer.','45° を超えると対辺のほうが長い。'),'$\\tan 60^\\circ=\\sqrt{3}>1$'],
        feedback:[text('$60^\\circ$ 就是反例。','$60^\\circ$ is a counterexample.','$60^\\circ$ が反例。'),text('正確，超過 45° 就大於 1。','Correct. It exceeds 1 past 45°.','正解。45° を超えると 1 より大きい。')]
      },
      {
        id:'q6',type:'fill',subject:'physics',answer:'5',accept:['5','5N','5 N','5牛頓'],ref:'$F=mg\\sin\\theta$',
        stem:text('重 10 N 的物體放在與水平面夾 $30^\\circ$ 的斜面上，沿斜面的重力分量是幾 N？','A 10 N object is on a slope at $30^\\circ$ to the horizontal. How many newtons of its weight act along the slope?','重さ 10 N の物体が水平面と $30^\\circ$ の斜面にある。斜面方向の重力の成分は何 N？'),
        options:[],feedback:[],
        steps:[text('沿斜面用正弦。','Use sine along the slope.','斜面方向は正弦を使う。'),'$10\\times\\sin 30^\\circ=10\\times\\frac{1}{2}=5$ N',text('分量小於原本的重力，合理。','The component is smaller than the weight, as expected.','成分は元の重力より小さいので妥当。')]
      }
    ]
  }
}
if(typeof module!=='undefined')module.exports=studySample
