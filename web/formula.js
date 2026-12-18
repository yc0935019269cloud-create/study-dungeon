// Only the explicitly delimited math is passed to KaTeX, never to an HTML parser.
window.Formula=(()=>{
 const delimiter=/\$\$([^\n$]+)\$\$|\$([^\n$]+)\$|\\\((.+?)\\\)|\\\[(.+?)\\\]/g
 const html=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
 function render(value){
  const s=String(value??'')
  let start=0,result=''
  for(const m of s.matchAll(delimiter)){
    result+=html(s.slice(start,m.index))
    const tex=m[1]||m[2]||m[3]||m[4]
    try{
      if(tex.length>360)throw Error()
      result+=katex.renderToString(tex,{output:'mathml',throwOnError:true,trust:false,strict:'error',maxSize:10,maxExpand:100,displayMode:!!(m[1]||m[4])})
    }catch{result+=html(m[0])}
    start=m.index+m[0].length
  }
  return result+html(s.slice(start))
 }
 return {render}
})()
