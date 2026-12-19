'use strict'
// 蘇白 · 原創高中物理試玩。只在暫存試玩時建立，不放入個人教材。
function physicsTrial(lang){
  const text=(zh,en,ja)=>[zh,en,ja][lang]
  const times=n=>text(n+' 倍',n+'×',n+' 倍')
  return {
    version:2,id:'physics-sprint',subject:'physics',title:text('高中物理','Physics','高校物理'),lessons:[],
    questions:[
      {
        id:'velocity',answer:'B',
        stem:text('遙控車沿直線向前跑，3 秒內從 6 m/s 加速到 12 m/s。平均加速度大小是多少？',
          'A model car speeds up from 6 to 12 m/s in 3 s along a straight line. How large is its average acceleration?',
          '直進するラジコンカーが 3 秒間で 6 m/s から 12 m/s に加速。平均加速度の大きさは？'),
        options:[4,2,6,9].map(n=>n+' m/s²'),
        steps:[
          text('① 車子原本就有速度，先算多了多少。','① The car was already moving. Find the change in speed.','① 最初から動いているので、速さの増加分を求める。'),
          text('② 速度增加 12 − 6 = 6 m/s。','② Speed increased by 12 − 6 = 6 m/s.','② 速さの増加分は 12 − 6 = 6 m/s。'),
          text('③ 用了 3 秒，平均每秒增加 6 ÷ 3 = 2 m/s。','③ Over 3 s, that’s 6 ÷ 3 = 2 m/s gained each second.','③ 3 秒間なので、毎秒 6 ÷ 3 = 2 m/s ずつ増えた計算。')
        ],
        feedback:[
          text('12 ÷ 3 忘了扣掉初速。','12 ÷ 3 ignores the starting speed.','12 ÷ 3 では初速を引き忘れている。'),
          text('每秒增加 2 m/s，3 秒剛好增加 6 m/s。','Gaining 2 m/s each second adds 6 m/s in 3 s.','毎秒 2 m/s なら 3 秒で 6 m/s 増える。'),
          text('6 是速度增加量，還要除以秒數。','6 is the speed gain. Divide by the time.','6 は速さの増加分。さらに時間で割る。'),
          text('9 是兩個速度的平均值，單位是 m/s。','9 is the mean of the two speeds, in m/s.','9 は二つの速さの平均で、単位は m/s。')
        ],
        ref:text('平均加速度 = 速度變化量 ÷ 經過時間','Average acceleration = change in velocity ÷ time','平均加速度 = 速度の変化量 ÷ 経過時間')
      },
      {
        id:'peak',answer:'C',
        stem:text('把球以 20 m/s 鉛直上拋。忽略空氣阻力，取 g = 10 m/s²。到最高點那一刻，球的加速度是？',
          'A ball is tossed straight up at 20 m/s. Ignore drag and take g = 10 m/s². What is its acceleration at the top?',
          '球を真上に 20 m/s で投げた。空気抵抗を無視し、g = 10 m/s² とする。最高点での加速度は？'),
        options:['0 m/s²',text('向上','Up','上向き')+' 10 m/s²',text('向下','Down','下向き')+' 10 m/s²',text('向下','Down','下向き')+' 20 m/s²'],
        steps:[
          text('① 球上升時變慢，到頂點時速度剛好是零。','① The ball slows down until its velocity reaches zero at the top.','① 球は上がるほど遅くなり、最高点で速度はゼロになる。'),
          text('② 手已經放開，重力還在往下拉。','② Your hand let go, but gravity still pulls down.','② 手を離した後も、重力は下向きに働く。'),
          text('③ 只有重力作用，所以加速度仍是向下 10 m/s²。','③ Gravity acts alone, so acceleration is still 10 m/s² downward.','③ 力は重力だけ。加速度は下向きに 10 m/s² のまま。')
        ],
        feedback:[
          text('瞬間速度是零，速度仍在改變，下一刻球就往下。','Velocity is zero for an instant but still changing. The ball falls next.','速度がゼロなのは一瞬。速度は変化し続け、次の瞬間には落ちる。'),
          text('球離手後，手就沒有再向上推它。','The hand stops pushing upward at release.','手を離れた球を上向きに押す力はない。'),
          text('加速度跟合力同向，這裡合力就是重力。','Acceleration follows the net force, which is gravity here.','加速度は合力と同じ向き。ここでは重力の向き。'),
          text('20 m/s 是拋出的速度，和加速度的單位不同。','20 m/s is the launch speed. Its units are different.','20 m/s は初速で、加速度とは単位が違う。')
        ],
        ref:text('頂點的前後，重力方向都向下。','Gravity points down on both sides of the peak.','最高点の前後でも重力は下向き。')
      },
      {
        id:'energy',answer:'D',
        stem:text('同一台小車從 3 m/s 加速到 6 m/s。只看車身的平移動能，現在是原來的幾倍？',
          'The same cart speeds up from 3 to 6 m/s. By what factor does its translational kinetic energy change?',
          '同じ台車が 3 m/s から 6 m/s に加速した。並進の運動エネルギーはもとの何倍？'),
        options:[1,2,8,4].map(times),
        steps:[
          text('① 同一台車，質量沒變。','① The cart’s mass stays the same.','① 同じ台車なので質量は変わらない。'),
          text('② 速率變成原來的 6 ÷ 3 = 2 倍。','② The speed changes by a factor of 6 ÷ 3 = 2.','② 速さは 6 ÷ 3 = 2 倍。'),
          text('③ 動能裡的速率要平方，所以是 2 × 2 = 4 倍。','③ Kinetic energy uses speed squared, giving 2 × 2 = 4.','③ 運動エネルギーは速さの 2 乗に比例するので 2 × 2 = 4 倍。')
        ],
        feedback:[
          text('質量相同，但速率變大，動能也變大。','The mass stays fixed but the higher speed raises the energy.','質量が同じでも速さが増せば運動エネルギーも増える。'),
          text('速率變兩倍，還要把這個倍率平方。','Speed doubled. Square that factor for energy.','速さは 2 倍。エネルギーの倍率はそれを 2 乗する。'),
          text('8 是把 2 乘了三次，公式只要平方。','8 comes from cubing 2. The formula only squares it.','8 は 2 の 3 乗。式で使うのは 2 乗。'),
          text('直接比較速率平方，36 ÷ 9 = 4。','Compare squared speeds directly. 36 ÷ 9 = 4.','速さの 2 乗を比べても 36 ÷ 9 = 4。')
        ],
        ref:text('平移動能','Translational kinetic energy','並進の運動エネルギー')+' K = ½mv²'
      }
    ]
  }
}
