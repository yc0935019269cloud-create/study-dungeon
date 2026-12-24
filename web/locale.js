'use strict'
// Keep canonical labels in the rules and saved game. Only localize presentation.
// Source text is remembered per node so switching languages never restarts a turn.
window.gameLocale=(()=>{
  const phrases=new Map()
  for(const [key,pair] of Object.entries(GameText)){
    const list=phrases.get(key[0])||[]
    list.push([key,pair])
    phrases.set(key[0],list)
  }
  for(const list of phrases.values())list.sort((a,b)=>b[0].length-a[0].length)
  const source=new WeakMap()
  const attrs=['title','aria-label','placeholder','alt','data-tip']
  const skip='script,style,textarea,math,.qtext,.md,.opt span,.thumb.txt,.st-name,.chip[data-v^="s-"],.chip[data-v^="e-"],.qmeta>.tag:first-child,.qrow .tag:first-child,[translate=no]'
  const titles=new Set([...QB.exams.map(e=>e.name),...LEARN.packs.flatMap(p=>p.lessons.map(l=>l.title))])
  const han=/[\u3400-\u9fff]/
  let language=parent.document.documentElement.lang
  function translate(value){
    if(value==='OVERKILL！ 魂晶 +1')return language==='zh-Hant'?'超額擊殺！魂晶 +1':language==='ja'?'オーバーキル！魂晶 +1':'Overkill! Gems +1'
    if(value==='中文或 English'&&language==='zh-Hant')return '中文或英文'
    if(language==='zh-Hant'||!han.test(value)||(!Object.hasOwn(GameText,value.trim())&&titles.has(value.trim())))return value
    const column=language==='ja'?1:0
    const count=value.match(/^(⚔ 擊敗怪物|已擊敗) (\d+) 隻(・最高 ?)?$/)
    if(count)return (column===0?'Enemies defeated: ':'撃破数：')+count[2]+(count[3]?(column===0?' · Best ':'・最大 '):'')
    const cards=value.match(/^會念了 (\d+) 張、還不會 (\d+) 張$/)
    if(cards)return column===0?'Known: '+cards[1]+' · Practice: '+cards[2]:'読めた：'+cards[1]+'枚・まだ：'+cards[2]+'枚'
    const retry=value.match(/^只練還不會的 (\d+) 張$/)
    if(retry)return column===0?'Practice missed cards ('+retry[1]+')':'まだ読めない'+retry[1]+'枚を練習'
    const voice=value.match(/^播放 (.+) 發音$/)
    if(voice)return column===0?'Listen to '+voice[1]:voice[1]+'の発音を聞く'
    const step=value.match(/^💡 看第 (\d+) 步$/)
    if(step)return column===0?'💡 Show step '+step[1]:'💡 手順'+step[1]+'を見る'
    // Keep numbers in their grammatical position in common status lines.
    const numbered=value.match(/^第 (\d+) (章|題|層)$/)
    if(numbered&&column===0)return ({章:'Chapter',題:'Question',層:'Floor'})[numbered[2]]+' '+numbered[1]
    const level=value.match(/^帳號升 (\d+) 級！$/)
    if(level)return column===0?'Account +'+level[1]+' Lv.':'アカウントが'+level[1]+'レベルアップ！'
    const stat=value.match(/・(倒下|受傷|寶箱) (\d+) [次個]/)
    if(stat){
      const label=({倒下:['Knockouts','戦闘不能'],受傷:['Hits taken','被弾'],寶箱:['Chests','宝箱']})[stat[1]][column]
      return translate(value.slice(0,stat.index))+'・'+label+' '+stat[2]+translate(value.slice(stat.index+stat[0].length))
    }
    let out=''
    for(let i=0;i<value.length;){
      const hit=phrases.get(value[i])?.find(([s])=>value.startsWith(s,i))
      if(hit){
        if(column===0&&/[A-Za-z0-9]$/.test(out))out+=' '
        out+=hit[1][column]
        i+=hit[0].length
        if(column===0&&/[A-Za-z0-9]/.test(value[i]||''))out+=' '
      }else{
        const c=value[i++]
        out+=column===0?({'，':', ','。':'.','、':', ','！':'!','？':'?','：':': ','（':' (','）':')','「':'“','」':'”','；':'; '}[c]||c):c
      }
    }
    if(column===0)return out.replace(/\b1 (units|questions|days|sets)\b/g,(_,s)=>'1 '+s.slice(0,-1))
    return out
  }
  function apply(node,key){
    const value=key?node.getAttribute(key):node.data
    if(!value)return
    const record=source.get(node)||{}
    // The tooltip helper moves title into data-tip after the first hover.
    const prior=record[key]||(key==='data-tip'?record.title:null)
    const original=prior?.shown===value?prior.original:value
    if(!han.test(original))return
    const shown=translate(original)
    record[key]={original,shown}
    source.set(node,record)
    if(shown!==value){
      if(key)node.setAttribute(key,shown)
      else node.data=shown
    }
  }
  function scan(node){
    if(node.nodeType===3){if(!node.parentElement?.closest(skip))apply(node,'');return}
    if(node.nodeType!==1)return
    // The preview label belongs to the UI. Its children are the user's answers.
    if(node.matches('select#language,select#starterLang')){
      node.setAttribute('aria-label',language==='ja'?'言語':language==='en'?'Language':'語言')
      return
    }
    if(node.matches('.qpreview-choices')){apply(node,'aria-label');return}
    if(node.closest(skip))return
    for(const key of attrs)if(node.hasAttribute(key))apply(node,key)
    for(const child of node.childNodes)scan(child)
  }
  const watch=new MutationObserver(records=>{
    for(const r of records){
      if(!r.target.isConnected)continue
      if(r.type==='childList'){
        for(const added of r.addedNodes)if(added.isConnected)scan(added)
      }else if(r.type==='attributes'){
        if(!r.target.closest(skip)||(r.attributeName==='aria-label'&&r.target.matches('.qpreview-choices')))apply(r.target,r.attributeName)
      }
      else scan(r.target)
    }
  })
  function change(){
    language=parent.document.documentElement.lang
    document.documentElement.lang=language
    const gameLang=document.getElementById('language')
    if(gameLang)gameLang.value=parent.Adventure.language
    if(typeof CARDS!=='undefined')CARDS.relang()
    if(typeof AI!=='undefined')AI.relang()
    parent.Version?.relang()
    watch.disconnect()
    scan(document.documentElement)
    watch.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs})
  }
  change()
  return {change,translate}
})()
