"""刷框架離線驗證器。需 Python 3.10+ 與 jsonschema 4.18+。"""
from pathlib import Path
import argparse,json,re,unicodedata
from jsonschema import Draft202012Validator
schema=json.loads(Path(__file__).with_name('unit.schema.json').read_text('utf8'))
Draft202012Validator.check_schema(schema)
validator=Draft202012Validator(schema)
rich_validator=Draft202012Validator(json.loads(Path(__file__).with_name('unit-v3.schema.json').read_bytes()))
def rich_checks(x,errors):
    import base64,binascii
    files={}
    for m in x.get('media',[]):
        name=m['id'];mime=m['mime']
        if name in files:errors.append('重複的媒體代碼 '+name)
        files[name]=mime
        try:b=base64.b64decode(m['base64'],validate=True)
        except (ValueError,binascii.Error):errors.append('無法讀取媒體 '+name);continue
        def dim(i):return int.from_bytes(b[i:i+2],'big')
        ok=False
        if mime=='image/png':
            ok=b.startswith(b'\x89PNG\r\n\x1a\n') and b[12:16]==b'IHDR' and b[-8:-4]==b'IEND' and all(0<int.from_bytes(b[i:i+4],'big')<=4096 for i in (16,20))
        elif mime=='image/jpeg' and b.startswith(b'\xff\xd8') and b.endswith(b'\xff\xd9'):
            j=2
            while j<len(b)-8 and b[j]==255:
                n=dim(j+2)
                if n<2 or j+n+2>len(b):break
                if b[j+1] in (192,193,194):
                    ok=0<dim(j+5)<=4096 and 0<dim(j+7)<=4096;break
                j+=2+n
        elif mime=='audio/wav':ok=len(b)>44 and b.startswith(b'RIFF') and b[8:12]==b'WAVE' and b'fmt ' in b and b'data' in b
        elif mime=='audio/mpeg':ok=len(b)>=128 and (b.startswith(b'ID3') or b[0]==255 and b[1]&224==224)
        if not ok:errors.append('媒體格式不符 '+name)
    ids={q['id'] for q in x['questions']}
    def refs(v):
        if isinstance(v,list):
            for i in v:refs(i)
        if isinstance(v,dict):
            for k,i in v.items():
                if k=='img' and not files.get(i,'').startswith('image/'):errors.append('找不到圖片 '+i)
                if k=='qids' and not set(i)<=ids:errors.append('無效的題號')
                refs(i)
    refs(x['lessons']);refs(x.get('books',[]))
    if len({norm(b['name']) for b in x.get('books',[])})!=len(x.get('books',[])):errors.append('虛擬題本名稱重複。')
    for q in x['questions']:
        n=len(q['options']);a=q['answer'];t=q['type']
        ok=len(q['feedback'])==n
        if t in ('single','tf','multi'):
            ok=ok and 2<=n<=8 and (t!='tf' or n==2) and (len(a)>=2 if t=='multi' else len(a)==1) and set(a)<=set('ABCDEFGH'[:n]) and ''.join(sorted(set(a)))==a
        else:ok=ok and n==0
        if 'acceptedKeys' in q:
            keys=q['acceptedKeys']
            ok=ok and t=='multi' and 'fullCredit' not in q and a in keys and all(set(k)<=set(a) and ''.join(sorted(set(k)))==k for k in keys)
        if 'fullCredit' in q:ok=ok and t in ('single','tf','multi')
        if 'accept' in q:ok=ok and t=='fill' and a in q['accept']
        if not ok:errors.append(q['id']+' 的答案、選項或回饋不符題型。')
        if 'audio' in q and not files.get(q['audio'],'').startswith('audio/'):errors.append('找不到音訊')
        if any(not files.get(i,'').startswith('image/') for i in q.get('images',[])):errors.append('找不到圖片')
def unique(pairs):
    obj={}
    for k,v in pairs:
        if k in obj: raise ValueError('同一欄位出現兩次，請刪掉重複的鍵。')
        obj[k]=v
    return obj
def badnum(n): raise ValueError('數值格式不合法。')
def norm(s):return ''.join(unicodedata.normalize('NFKC',s).casefold().split())
def path(nodes):
    return ' → '.join(('第 %d 筆'%(x+1)) if isinstance(x,int) else x for x in nodes) or '最外層'
def check(data,src=None,task=None,original=None,expected=None):
    if len(data)>1048576:return ['檔案超過 1 MiB，請分批匯入。']
    try:
        x=json.loads(data.decode('utf-8-sig'),object_pairs_hook=unique,parse_constant=badnum)
    except UnicodeError:return ['請另存為 UTF-8。']
    except json.JSONDecodeError as e:return [f'第 {e.lineno} 行第 {e.colno} 字附近無法讀取 JSON，請確認只有一個物件且沒有前言、圍欄或多餘逗號。']
    except RecursionError:return ['資料層數過深，請使用單元包範本。']
    except ValueError as e:return [str(e) if str(e)[:1] in '同數' else '數值過長。']
    if isinstance(x,dict) and set(x)=={'error'}:return ['模型指出素材疑點，請核對原文，這份回覆不能匯入。']
    errors=[]
    rich=isinstance(x,dict) and x.get('version')==3
    for e in (rich_validator if rich else validator).iter_errors(x):
        msg={'type':'資料類型不對，請比對範本','additionalProperties':'多了未定義的欄位，請移除','enum':'答案只能填 A、B、C 或 D','const':'只接受版本 2','minItems':f'至少需要 {e.validator_value} 筆','maxItems':f'最多容許 {e.validator_value} 筆','maxLength':f'不能超過 {e.validator_value} 字','minLength':'不可空白','pattern':'請檢查空白或代碼格式','uniqueItems':'選項不可重複'}.get(e.validator,'請檢查格式')
        if rich and e.validator in ('enum','const','oneOf'):msg='請核對版本 3 的欄位與題型。'
        if e.validator=='required':msg='缺少 '+e.message.split("'")[1]
        errors.append(path(e.path)+'，'+msg)
        if len(errors)>=12:break
    if errors:return errors
    def walk(v,p=()):
        if isinstance(v,str):
            if rich and len(p)==5 and p[::2]==('lessons','pages','html'):
                if re.search(r'[\ud800-\udfff\x00-\x08\x0b-\x1f]',v):errors.append(path(p)+'，含控制字元。')
                return
            if re.search(r'[\ud800-\udfff\x00-\x08\x0b-\x1f]|<(?:[!\/]|(?:script|iframe|img|svg|object|style|link|form|embed|meta)\b|[a-z][a-z0-9:-]*(?:\s+[^<>]*=([^<>]*))?\s*\/?>)|https?://|javascript:|data:|www\.',v,re.I):
                errors.append(path(p)+'，請去掉控制字元、標籤或連結，改用純文字。')
        elif isinstance(v,dict):
            for k,w in v.items():walk(w,p+(k,))
        elif isinstance(v,list):
            for i,w in enumerate(v):walk(w,p+(i,))
    walk(x)
    if rich:rich_checks(x,errors)
    qs=x['questions'];ls=x['lessons'];ids=set();stems=set()
    if expected and expected!=x['id']:errors.append('單元代碼與輸入不符。')
    for i,q in enumerate(qs,1):
        label=f'第 {i} 題'
        if q['id'] in ids:errors.append(label+'代碼重複。')
        if norm(q['stem']) in stems:errors.append(label+'與前面題目重複。')
        if len(set(map(norm,q['options'])))!=len(q['options']):errors.append(label+'有相同選項，請檢查空白與全半形。')
        if src is not None and q['ref'] not in src:errors.append(label+'引文不在依據中，請逐字核對。')
        ids.add(q['id']);stems.add(norm(q['stem']))
    for i,l in enumerate(ls,1):
        if l['check'] not in ids:errors.append(f'第 {i} 課找不到對應檢核題，請核對 check。')
    if task:
        n=2 if task in ('bank','source') else 1
        if len(ls)!=int(task=='lesson') or [q['id'] for q in qs]!=['q'+str(i+1) for i in range(n)]:errors.append('課數、題數或 q1、q2 順序不符任務。')
        if task=='source' and len(set(q['ref'] for q in qs))!=2:errors.append('兩題請各引不同原句。')
        if task in ('bank','source') and len(set(q['answer'] for q in qs))!=2:errors.append('兩題正解位置相同。')
        if task=='explain' and (not original or any(qs[0][k]!=original.get(k) for k in ('stem','options','answer'))):errors.append('缺原題或題幹、選項、答案曾被更動。')
    return errors[:12]
def evaluate(file,prompt=None):
    with file.open('rb') as h:data=h.read(1048577)
    if not prompt:return check(data)
    fields=dict(line.split(' = ',1) for line in prompt.read_text('utf-8-sig').split('【資料區】\n')[-1].splitlines() if ' = ' in line)
    src=next((fields[k] for k in ['依據','Source','根拠'] if k in fields),None)
    if not src:raise ValueError()
    task=next((k for k in ('explain','source','lesson','bank') if k in prompt.stem.split('-')),None)
    if not task:raise ValueError()
    original=next((fields[k] for k in ['原題','Question','原問'] if k in fields),'null')
    return check(data,src,task,json.loads(original),fields['id'])
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('file',type=Path);p.add_argument('--prompt',type=Path)
    a=p.parse_args()
    try: errors=evaluate(a.file,a.prompt)
    except (OSError,ValueError,KeyError):errors=['無法讀取檔案或測試輸入格式有誤。']
    print('\n'.join(errors) or '格式通過，請再人工核對答案與詳解。')
    raise SystemExit(bool(errors))
