"""Both validators must agree on the import boundary."""
from pathlib import Path
import sys,json,subprocess,copy
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root/'docs'))
from validate import check
subprocess.run([sys.executable,'-B',str(root/'tests/rich.py'),'--fixture'],check=True)
good=json.loads((root/'local/a321/colors.json').read_bytes())
cases=[good]
def change(f):
 x=copy.deepcopy(good);f(x);cases.append(x)
change(lambda x:x['media'].append(x['media'][0]))
change(lambda x:x['media'][0].update(mime='image/svg+xml'))
change(lambda x:x['media'][0].update(base64=x['media'][1]['base64']))
change(lambda x:x['media'][1].update(base64='not valid'))
change(lambda x:x['questions'][0].update(images=['tone']))
change(lambda x:x['questions'][1].update(answer='AA'))
change(lambda x:x['questions'][1].update(answer='CA'))
change(lambda x:x['questions'][1].update(answer='AD'))
change(lambda x:x['questions'][1].update(feedback=[]))
change(lambda x:x['questions'][2].update(type='unknown'))
change(lambda x:x['questions'][3].update(accept=['three']))
change(lambda x:x['questions'][4].update(audio='missing'))
change(lambda x:x['lessons'][0]['pages'][0]['points'][1].update(y=110))
change(lambda x:x['lessons'][0]['pages'][1]['groups'][0]['items'][0].update(en='<b>text</b>'))
change(lambda x:x['lessons'][0]['pages'][2].update(html='<script>bad</script>'))
change(lambda x:x['lessons'][0]['pages'][3].update(lang='https://example.org'))
change(lambda x:x['lessons'][0]['pages'][4]['cards'][0].update(ch=''))
change(lambda x:x['lessons'][0]['pages'][5].update(qids=['missing']))
change(lambda x:x['lessons'][0]['pages'][6].update(qids=[]))
change(lambda x:x.update(version=2))
for i,x in enumerate(cases):
 err=check(json.dumps(x).encode())
 assert bool(err)==bool(i),(i,err)
result=subprocess.check_output(['node','-e',"""
 const engine=require('./core/engine.js')
 const values=JSON.parse(require('fs').readFileSync(0,'utf8'))
 console.log(JSON.stringify(values.map(x=>{try{engine.validate(engine.parse(JSON.stringify(x)));return true}catch{return false}})))
"""],cwd=root,input=json.dumps(cases).encode())
assert json.loads(result)==[True]+[False]*(len(cases)-1),result
print('v3 compatible and',len(cases)-1,'negative cases rejected in both validators')
