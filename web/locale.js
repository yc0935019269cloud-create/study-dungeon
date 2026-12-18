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
  const attrs=['title','aria-label','placeholder','alt']
  const skip='script,style,textarea,math,.qtext,.md,.opt span,.thumb.txt,.st-name,.chip[data-v^="s-"],.chip[data-v^="e-"],.qmeta>.tag:first-child,.qrow .tag:first-child,[translate=no]'
  const titles=new Set([...QB.exams.map(e=>e.name),...LEARN.packs.flatMap(p=>p.lessons.map(l=>l.title))])
  const han=/[\u3400-\u9fff]/
  let language=parent.document.documentElement.lang
  function translate(value){
    if(language==='zh-Hant'||!han.test(value)||(!Object.hasOwn(GameText,value.trim())&&titles.has(value.trim())))return value
    const column=language==='ja'?1:0
    // Keep numbers in their grammatical position in common status lines.
    const numbered=value.match(/^第 (\d+) (章|題|層)$/)
    if(numbered&&column===0)return ({章:'Chapter',題:'Question',層:'Floor'})[numbered[2]]+' '+numbered[1]
    const level=value.match(/^帳號升 (\d+) 級！$/)
    if(level)return column===0?'Account +'+level[1]+' Lv.':'アカウントが'+level[1]+'レベルアップ！'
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
    const prior=record[key]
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
    watch.disconnect()
    scan(document.documentElement)
    if(language!=='zh-Hant')watch.observe(document.documentElement,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs})
  }
  change()
  return {change,translate}
})()
