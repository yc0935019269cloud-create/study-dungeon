from pathlib import Path
import json,subprocess
def build_three(root):
    # file:// 的不透明來源無法讀檔。只把核准的本機程式庫內嵌到 3D 外框。
    code=(root/'vendor/three/three.min.js').read_text('utf8')
    runner=(root/'core/game/interactive.html').read_text('utf8')
    assert runner.count("const three=''")==1 and '</script' not in code.lower()
    script=json.dumps('<script>'+code+'</script>',ensure_ascii=False).replace('<',r'\u003c')
    (root/'core/game/interactive-3d.html').write_bytes(runner.replace("const three=''","const three="+script).encode())

d=Path(__file__).resolve().parents[1]
build_three(d)
templates={p.stem:p.read_text('utf8') for p in sorted((d/'prompts').glob('*.txt'))}
reviews=[(d/'prompts/review'/(lang+'.txt')).read_text('utf8') for lang in ('zh','en','ja')]
(d/'web/content.js').write_bytes(('const Prompts='+json.dumps(templates,ensure_ascii=False)+';\nconst ReviewPrompts='+json.dumps(reviews,ensure_ascii=False)+';\n').encode())
# 可匯入的範本與遊戲內的功能示範共用同一份內容，避免兩邊走樣。
sample=subprocess.check_output(['node','-e',"process.stdout.write(JSON.stringify(require('./web/sample.js')(0),null,2))"],cwd=d)
(d/'examples').mkdir(exist_ok=True)
(d/'examples/study-tools.json').write_bytes(sample+b'\n')
