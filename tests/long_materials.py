"""蘇白 · Offline synthetic 150-page mixed PDF regression. Requires PyMuPDF and Playwright."""
import fitz
from pathlib import Path
root=Path(__file__).resolve().parents[1]
home=root/'local'/'long-materials'
home.mkdir(parents=True,exist_ok=True)
topics=[
 ('長方形面積','長方形面積等於長乘寬。','長','寬','公分','平方公分','*','將邊長直接相加算不出鋪滿地板的格數。'),
 ('三角形面積','三角形面積等於底乘對應的高再除以二。','底','高','公分','平方公分','*','高要垂直於底，斜邊不一定是高。'),
 ('路程','等速前進的路程等於速率乘時間。','速率','時間','公尺每秒','公尺','*','先統一時間單位，路程不能是負值。'),
 ('平均速率','平均速率等於總路程除以總時間。','總路程','總時間','公尺','公尺每秒','/','停留的時間也要計入總時間。'),
 ('單價','同款商品無折扣時，單價等於總價除以件數。','總價','件數','元','元','/','別把總價和每件價格混在一起。'),
 ('總價','同款商品無折扣時，總價等於單價乘件數。','單價','件數','元','元','*','別把單價和件數直接相加。')]
allpages=[]
for j,(title,rule,x,y,u,v,op,tip) in enumerate(topics):
 if j%2==0:book=fitz.open()
 for i in range(25):
  n=j*25+i+1;b=i%8+2;a=(i+4)*(b if op=='/' else 2);ans=(a*b/(2 if j==1 else 1) if op=='*' else a/b)
  rows=[f'第{j+1}章 {title}' if i==0 else f'練習 {i+1}  /  {title}',rule,f'{x}為 {a} {u}，{y}為 {b} '+('公分' if j<2 else '秒' if j<4 else '件')+'。',f'求{title}。請先畫圖，再列式並說明單位。',tip,f'自我核對   {ans:g} {v}',f'蘇白     /     基礎應用     /     {n:03}']
  src=fitz.open();p=src.new_page(width=440,height=560)
  for k,line in enumerate(rows):
   p.insert_text((30,[55,108,158,195,362,412,520][k]),line,fontsize=[22,15,14,14,13,14,10][k],fontname='china-t',color=(.09,.22,.32))
  for h in [237,276,315]:p.draw_line((30,h),(407,h),color=(.62,.76,.84))
  if i==12:
   p.draw_polyline([(179,221),(195,239),(187,227),(210,234),(202,225)],color=(.7,.72,.8))
   page=book.new_page(width=440,height=560);page.insert_image(page.rect,stream=p.get_pixmap().tobytes())
  else:book.insert_pdf(src)
  allpages.append(book[-1].get_text().strip())
 if j%2:book.save(home/f'book{j//2+1}.pdf',deflate=True,garbage=4)
assert len(allpages)==150 and allpages.count('')==6
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import json
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--mute-audio'])
 p=b.new_page(viewport={'width':390,'height':844},permissions=['clipboard-read','clipboard-write'])
 errors=[];requests=[]
 p.on('request',lambda req:requests.append(req.url) if req.url.startswith('http') else None)
 p.on('console',lambda m:print(m.text[:170],flush=True) if m.type=='error' or 'CMap' in m.text else None)
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto((root/'index.html').as_uri())
 f=p.frame_locator('#adventure')
 f.locator('.starter-dialog .gold').click()
 f.locator('[data-quick=import]').click()
 m=lambda k:f.locator('[data-m='+k+']')
 p.screenshot(path=home/'select.png')
 f.locator('#pdf').set_input_files([home/f'book{i}.pdf' for i in range(1,4)])
 expect(m('next')).to_be_enabled(timeout=60000)
 raw=f.locator('#notes').input_value()
 print('PDF',len(raw),raw[:145],f.locator('#pdfStatus').inner_text(),errors,requests[:2],flush=True)
 (home/'notes.txt').write_text(raw,'utf8')
 assert raw.count('[[PDF ')==150 and raw.count(' ?]]')==6
 m('next').click()
 p.screenshot(path=home/'copy.png')
 print(f.locator('.m-copy').inner_text()[:450],flush=True)
 assert f.locator('.m-batch').count()==6
 for i in range(6):
  prompt=f.locator('#prompt'+str(i)).input_value()
  (home/f'new{i+1}.txt').write_text(prompt,'utf8')
  assert f'"index":{i+1},"total":6' in prompt
 assert not requests and not errors
 m('direct').click()
 area=f.locator('#raw')
 unit=json.loads(next(r for r in (root/'prompts/lesson.txt').read_text('utf8').splitlines() if r.startswith('{"version"')))
 batches=[]
 for i in range(6):
  unit.update(title='學一個觀念',id='my-lesson',subject='auto',meta=dict(assumptions='繁中',skipped='圖'),batch=dict(index=i+1,total=6))
  for q in unit['questions']:q['stem']+=str(i)
  batches.append(json.dumps(unit,ensure_ascii=False))
  area.fill('\n'.join(batches))
  if i<5:
   m('nextBatch').click(timeout=2500)
   assert p.evaluate('navigator.clipboard.readText()').replace('\r\n','\n')==(home/f'new{i+2}.txt').read_text('utf8')
   if i==2:p.reload()
 m('boost3').click()
 assert area.evaluate('e=>e.value.slice(e.selectionStart,e.selectionEnd)')==batches[3]
 assert '第4章' in p.evaluate('navigator.clipboard.readText()')
 p.screenshot(path=home/'boost.png')
 m('learn').click()
 f.locator('#lpNext').wait_for(timeout=4000)
 assert p.evaluate('state.units[0].lessons.length')==6
 assert not errors and not requests
 b.close()
