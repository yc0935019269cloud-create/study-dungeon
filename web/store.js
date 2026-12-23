const Vault=(()=>{
  const {assert,shape,validate,size}=Dungeon,limit=24*1024*1024,libraryLimit=16*1024*1024
  let restoring=false,rescueData=null,db=null,reader=null,rev=0,chain=Promise.resolve(),stale=false
  const firstSessions=new WeakSet()
  const fresh=()=>({format:'study-save-2',units:[],records:{},run:null,xp:0,gems:0,hero:'knight_m1',
    owned:['knight_m1','knight_m2'],pet:'assets/pets/rabbit/socks',scene:'assets/decor/scenes/scene_mill.png',item:Art.items[0]})
  const job=id=>id.split('_')[0]
  function numeric(v,max=1e9){assert(Number.isSafeInteger(v)&&v>=0&&v<=max,'invalid')}
  function validateRun(r,keys,ids){
    const ok=v=>assert(v,'backupErr')
    const object=v=>v!==null && typeof v==='object'&&!Array.isArray(v)
    const integer=v=>Number.isSafeInteger(v)&&v>=0
    const num=v=>Number.isFinite(v)&&v>=0&&v<=1e9
    const refs=v=>Array.isArray(v)&&v.every(k=>typeof k==='string'&&(!keys||keys.has(k)))
    const belongs=(v,prefix)=>typeof v==='string'&&v.startsWith(prefix)&&(!ids||ids.has(v.slice(2)))
    ok(object(r)&&r.v===2&&['short','abyss'].includes(r.mode)&&Object.hasOwn(Dungeon.jobs,r.cls))
    ok(typeof r.title==='string'&&integer(r.diff)&&r.diff<=10&&integer(r.floor)&&integer(r.act)&&r.act>=1&&r.act<=3)
    ok(object(r.cfg)&&['free','abyss','map','list'].includes(r.cfg.mode)&&((r.mode==='abyss')===(r.cfg.mode==='abyss')))
    ok(Array.isArray(r.cfg.types)&&r.cfg.types.length&&r.cfg.types.every(t=>['single','multi','open','fill','tf'].includes(t)))
    for(const [field,prefix] of [['subjects','s-'],['exams','e-']]){
      const a=r.cfg[field]
      if(a!==undefined)ok(Array.isArray(a)&&a.every(x=>belongs(x,prefix)))
    }
    // Virtual books are a filter only. Unknown names simply match nothing.
    ok(r.cfg.books===undefined||Array.isArray(r.cfg.books)&&r.cfg.books.length<=200&&r.cfg.books.every(x=>typeof x==='string'&&x.length<=80))
    ok(refs(r.queue)&&integer(r.qi)&&integer(r.total)&&r.total===r.queue.length&&r.qi<=r.total)
    ok(refs(r.used)&&Object.hasOwn(r,'curQ')&&(r.curQ===null||refs([r.curQ])))
    if(r.mode==='short')ok(r.total>0&&(!r.curQ||r.curQ===r.queue[r.qi]))
    if(r.cfg.mode==='list')ok(refs(r.cfg.ids)&&r.cfg.ids.length)
    if(r.cfg.examId)ok(belongs(r.cfg.examId,'e-'))
    ok(integer(r.id)&&integer(r.started)&&integer(r.combo)&&num(r.shield)&&integer(r.nextChoice))
    if(r.curQ!==null)ok(['battle','dead','retreat'].includes(r.phase))
    ok(object(r.p)&&object(r.bf)&&object(r.stats)&&object(r.cd)&&object(r.items)&&object(r.talents)&&Array.isArray(r.relics)&&r.relics.every(x=>typeof x==='string'))
    // Every Run.create base stat is required, even when the initial value is zero.
    // Extra stats from classes and relics are optional, but must also be numeric.
    const base=['hp','maxHp','atk','def','crit','critDmg','gold','xp','lv','atkMul',
      'hurtMul','goldMul','xpMul','regen','comboCap','killHeal','dodge','revive']
    const p=r.p
    assert(base.every(k=>Object.hasOwn(p,k))&&Object.values(p).every(num)&&
      ['lv','comboCap','revive','xp','gold'].every(k=>integer(p[k]))&&
      p.lv>0&&p.maxHp>0&&p.hp<=p.maxHp&&integer(r.clsLv)&&r.clsLv>0,'runNumbers')
    assert(['answered','correct','kills','elites','gold','xp','bosses','floorsCleared'].every(k=>integer(r.stats[k]))&&
      [r.cd,r.items,r.talents].every(map=>Object.values(map).every(integer))&&
      Object.values(r.bf).every(v=>typeof v==='boolean'||num(v)),'runNumbers')
    ok(refs(r.stats.wrongIds)&&refs(r.stats.rightIds))
    ok(['start','battle','after','map','doors','choice','bossreward','rift','event','camp','shop','treasure','dead','out','win','retreat'].includes(r.phase))
    if(r.mode==='abyss'){
      ok(object(r.map)&&object(r.map.nodes)&&object(r.map.nodes.boss?.boss)&&r.cfg.subjects?.length>0)
      ok(r.map.rows===8&&r.map.cols===5&&r.phase!=='doors'&&r.queue.length===0)
      const boss=r.map.nodes.boss.boss
      ok(r.cfg.subjects.includes(boss.subj)&&Array.isArray(boss.mechs)&&integer(boss.idx))
      ok(Object.values(r.map.nodes).some(n=>n?.r===0))
      ok(r.map.cur===null||Object.hasOwn(r.map.nodes,r.map.cur))
      for(const [id,n] of Object.entries(r.map.nodes)){
        ok(object(n)&&n.id===id&&integer(n.r)&&integer(n.c)&&Array.isArray(n.next))
        ok(['battle','elite','event','camp','treasure','shop','boss'].includes(n.type))
        ok(n.next.every(x=>Object.hasOwn(r.map.nodes,x)&&r.map.nodes[x].r===n.r+1))
        if(n.type!=='boss')ok(n.next.length>0)
      }
    }else ok(!['map','bossreward','rift'].includes(r.phase))
    if(r.phase==='battle')ok(object(r.mon)&&num(r.mon.hp)&&num(r.mon.maxHp)&&num(r.mon.atk)&&r.mon.maxHp>0&&typeof r.mon.name==='string'&&(!r.mon.mechs||Array.isArray(r.mon.mechs))&&(!r.mon.traits||Array.isArray(r.mon.traits)))
    if(r.phase==='event')ok(object(r.event)&&typeof r.event.id==='string')
    for(const [phase,field] of [['choice','choice'],['doors','doors'],['bossreward','bossChoice'],['shop','shop']]){
      if(r.phase===phase)ok(Array.isArray(r[field])&&r[field].every(x=>phase==='doors'||phase==='bossreward'?typeof x==='string':object(x)))
    }
    if(r.phase==='choice'||r.phase==='doors')ok(r[r.phase].length>0)
    if(r.phase==='choice'||r.phase==='shop')ok(r[r.phase].every(x=>typeof x.kind==='string'&&typeof x.id==='string'))
    if(r.phase==='shop')assert(r.shop.every(x=>integer(x.price)),'runNumbers')
    if(r.ink)ok(integer(r.ink.n)&&num(r.ink.debt)&&refs([r.ink.id]))
  }
  function validateRealm(obj,keys,ids){
    assert(obj&&typeof obj==='object'&&!Array.isArray(obj),'backupErr')
    function walk(x,stars=false){
      if(typeof x==='string')assert(!/<[/!a-z][^>]*>|javascript:|https?:\/\/|data:text|<[^>]+\son[a-z]+\s*=/i.test(x),'backupErr')
      if(x&&typeof x==='object')for(const [k,v] of Object.entries(x)){
        assert(!['__proto__','constructor','prototype'].includes(k)&&!/[<>]/.test(k),'backupErr')
        if(/["']/.test(k)){
          assert(stars&&k.startsWith('[')&&Array.isArray(JSON.parse(k)),'backupErr')
        }
        walk(v,k==='starred')
      }
    }
    for(const [k,v] of Object.entries(obj)){
      assert(/^(qg_realm_(profile|qstats|wrong|run|settings|favorites|pomo|audio|learn)|bankFilters|calc|haptic|winsize|readLight)$/.test(k)&&typeof v==='string','backupErr')
      const data=Dungeon.parse(v,limit)
      walk(data)
      if(k==='qg_realm_learn'){
        const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
        assert(record(data)&&['les','rev','stat','cfg'].every(f=>record(data[f])),'backupErr')
      }
      if(k==='qg_realm_profile')assert(data?.stats&&data?.pets&&Object.hasOwn(Dungeon.jobs,data.activeClass),'backupErr')
      if(k==='qg_realm_run'){
        assert(Object.hasOwn(obj,'qg_realm_profile'),'backupErr')
        validateRun(data,keys,ids)
      }
    }
  }
  function inspect(s){
    shape(s,Object.keys(fresh()),'backup',['realm','linked'])
    assert(size(JSON.stringify(s.units))<=libraryLimit,'large')
    assert(s.format==='study-save-2'&&Array.isArray(s.units)&&s.units.length<=150,'backupErr')
    assert(Array.isArray(s.owned)&&s.owned.includes(s.hero)&&s.owned.every(k=>typeof k==='string'&&Object.hasOwn(Art.heroes,k)),'backupErr')
    assert(Art.pets.includes(s.pet)&&Art.scenes.includes(s.scene)&&Art.items.includes(s.item),'backupErr')
    numeric(s.gems);numeric(s.xp)
    const ids=new Set(),keys=new Set()
    for(const p of s.units){
      validate(p);assert(!ids.has(p.id)&&size(JSON.stringify(p))<=1048576,'duplicate')
      ids.add(p.id);p.questions.forEach(q=>keys.add(p.id+'/'+q.id))
    }
    if(s.linked!==undefined){
      assert(Array.isArray(s.linked)&&s.linked.length<=5000,'backupErr')
      for(const entry of s.linked){
        shape(entry,['id','ids'])
        assert(typeof entry.id==='string'&&/^l-[a-f0-9]{32}$/.test(entry.id)&&!ids.has(entry.id),'backupErr')
        ids.add(entry.id)
        assert(Array.isArray(entry.ids)&&entry.ids.length>0&&entry.ids.length<=100&&new Set(entry.ids).size===entry.ids.length,'backupErr')
        for(const id of entry.ids){
          assert(typeof id==='string'&&/^[a-z][a-z0-9-]{0,47}$/.test(id),'backupErr')
          keys.add(entry.id+'/'+id)
        }
      }
    }
    if(Object.hasOwn(s,'realm'))validateRealm(s.realm,keys,ids)
    assert(s.records&&typeof s.records==='object'&&!Array.isArray(s.records),'backupErr')
    for(const [key,x] of Object.entries(s.records)){
      assert(keys.has(key),'backupErr')
      shape(x,['streak','miss','due']);numeric(x.miss);numeric(x.streak);numeric(x.due,9e15)
    }
    if(s.run!==null){
      const r=s.run
      shape(r,[...Object.keys(Dungeon.encounter(Dungeon.quest(),false)),'unit','queue','index','kind'])
      const p=s.units.find(u=>u.id===r.unit)||s.linked?.find(u=>u.id===r.unit)
      assert(p&&p.version!==3&&Array.isArray(r.queue)&&r.queue.length>0&&r.queue.length<=100&&new Set(r.queue).size===r.queue.length&&r.queue.every(id=>keys.has(r.unit+'/'+id)),'backupErr')
      assert(['all','review','check'].includes(r.kind)&&r.job===job(s.hero)&&typeof r.mode==='boolean'&&typeof r.choice==='string'&&/^[A-D]?$/.test(r.choice),'backupErr')
      for(const k of Object.keys(r))if(!['queue','unit','kind','job','mode','choice'].includes(k))numeric(r[k])
      assert(r.index<r.queue.length&&r.level>=1&&r.level<=100&&r.hp<=r.max&&r.enemy<=r.maxEnemy&&r.maxEnemy>0&&r.atk>0&&r.max>0&&r.seq>=r.strokes,'backupErr')
    }
    assert(size(JSON.stringify(s))<=limit,'large')
    return s
  }
  const fallback=()=>{db=null;document.documentElement.dataset.storage='memory'}
  function read(){
    return new Promise((resolve,reject)=>{
      const req=indexedDB.open('study-dungeon-local-v2',1)
      req.onupgradeneeded=()=>req.result.createObjectStore('state')
      req.onblocked=req.onerror=reject
      req.onsuccess=()=>{
        // A failed write disables db. Keep the same connection for read-only
        // checkpoint downloads without re-enabling writes or changing rev.
        reader?.close()
        const connection=req.result
        db=reader=connection
        connection.onversionchange=connection.onclose=()=>{
          connection.close()
          if(reader===connection){reader=null;fallback()}
        }
        const tx=db.transaction('state','readwrite'),os=tx.objectStore('state')
        const get=os.get('local');let state
        get.onsuccess=()=>{state=get.result;os.put(1,'probe');os.delete('probe')}
        tx.oncomplete=()=>resolve(state);tx.onabort=reject
      }
    })
  }
  async function open(){
    try{
      const row=await read()
      if(row){
        rev=row.rev
        try{return inspect(row.state)}catch{
          rescueData=row.state
          const old=await new Promise((resolve,reject)=>{
            const req=db.transaction('state').objectStore('state').get('previous')
            req.onsuccess=()=>resolve(req.result);req.onerror=reject
          })
          fallback()
          if(old)return inspect(old.state)
        }
      }
    }catch{fallback()}
    const initial=fresh()
    // Track the unsaved player's object only. Restoring a save replaces it.
    if(!rescueData)firstSessions.add(initial)
    return initial
  }
  let restoringTask=null
  async function applyRestore(state,notify,before){
    inspect(state)
    await chain
    if(rescueData&&!db){
      const row=await read()
      rev=row?.rev||0
      restoring=true;stale=false
    }
    if(db&&!stale){
      await save(state,notify,before||fresh())
      assert(db&&!stale,'backupErr')
    }else if(stale)assert(false,'stale')
    else if(before)memoryBackup=structuredClone(before)
    if(restoring&&db){rescueData=null;restoring=false;delete document.documentElement.dataset.storage;notify('')}
  }
  let memoryBackup=null
  function restore(data,notify,before){
    if(restoringTask)throw Error('busy')
    restoringTask=applyRestore(data,notify,before).finally(()=>{restoringTask=null})
    return restoringTask
  }
  async function checkpoint(){
    await (restoringTask||chain)
    if(memoryBackup)return memoryBackup
    if(!reader)throw Error('checkpointUnavailable')
    return new Promise((resolve,reject)=>{
      const tx=reader.transaction('state','readonly')
      const request=tx.objectStore('state').get('preRestore')
      tx.oncomplete=()=>resolve(request.result?.state||null)
      tx.onabort=reject
    })
  }
  function save(state,notify,backup=null){
    if(!db||stale)return
    if(size(JSON.stringify(state))>limit){rescueData=state;fallback();notify('large');return}
    try{
      if(state.realm)validateRealm(state.realm)
    }catch{rescueData=state;fallback();notify('backupErr');return}
    const data=structuredClone(state)
    chain=chain.then(()=>new Promise(resolve=>{
      if(!db||stale)return resolve()
      const tx=db.transaction('state','readwrite'),os=tx.objectStore('state')
      const get=os.get('local')
      get.onsuccess=()=>{
        if((get.result?.rev||0)!==rev){stale=true;tx.abort();return}
        if(backup){
          if(restoring&&get.result)os.put(get.result,'damaged')
          os.put(!restoring&&get.result?get.result:{rev,state:backup},'preRestore')
        }
        if(get.result&&!restoring)os.put(get.result,'previous')
        os.put({rev:rev+1,state:data},'local')
      }
      tx.oncomplete=()=>{rev++;resolve()}
      tx.onabort=()=>{fallback();notify(stale?'stale':'memory');resolve()}
    })).catch(()=>{fallback();notify('memory')})
    return chain
  }
  return {firstSession:s=>firstSessions.has(s),restore,checkpoint,get pending(){return !!restoringTask},rescue:()=>rescueData,open,inspect,save,fresh,job,limit,flush:()=>{window.Adventure?.flushInk?.();return restoringTask||chain}}
})()
