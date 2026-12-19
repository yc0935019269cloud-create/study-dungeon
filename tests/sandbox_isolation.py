"""隔離的功能回歸。外部資源固定使用 .invalid，所有 HTTP(S) 及 WS 均由測試攔截。"""
import json
import mimetypes
import re
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from playwright.sync_api import sync_playwright
from silent_edge import SilentEdge

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'tools'))
from pages import build

APP = 'https://school.example.invalid/learn/'
PLAYER = 'https://music.example.invalid/embed/'
OUT = ROOT / 'local' / 'item94' / '隔離'
FIXTURES = Path(__file__).parent / 'fixtures'
SAMPLES = ['card', 'resources', 'navigation', 'pixels']
# 僅在拋棄式瀏覽器設定假資料。標記不進入互動頁的 html。
SAVE = 'fixture-progress-marker'
DUMMY = 'fixture-tutor-marker'


def sample(kind, three):
    src = (FIXTURES / f'sandbox-{kind}.html').read_text('utf8')
    if three:
        src = src.replace('<meta charset="utf-8">',
                          '<meta charset="utf-8"><script>document.documentElement.dataset.rev=THREE.REVISION</script>')
    return src


def unit(three):
    pages = [dict(type='interactive', title=name, body='觀察本頁', task='完成操作',
                  html=sample(name, three)) for name in SAMPLES]
    return dict(version=3, id='isolation', title='離線練習',
                lessons=[dict(goal='認識像素', intuition='先看方格', principle='每格一個數值',
                              example=['兩格', '各一個數值', '共有兩個數值'],
                              trap='注意單位', check='q1', pages=pages)],
                questions=[dict(id='q1', type='fill', stem='兩格有幾個數值', answer='2',
                                options=[], feedback=[], steps=['看格數', '逐格計算', '兩格'], ref=SAVE)])


def game(page):
    frame = page.locator('#adventure').element_handle().content_frame()
    frame.wait_for_selector('#toolBtn')
    return frame


def import_lesson(page, three):
    frame = game(page)
    frame.click('.modal .gold')
    frame.wait_for_selector('#camp')
    for selector in ['#toolBtn', '#libraryMini', '[data-m=add]', '[data-m=direct]']:
        frame.click(selector)
    frame.fill('#raw', json.dumps(unit(three), ensure_ascii=False))
    frame.click('[data-m=learn]')
    page.frame_locator('#adventure').locator('#lpNext').wait_for()
    frame = game(page)
    frame.click('#lpNext')
    return frame


# 由測試端觀察單向交付內容。只比對公開測資，不記錄真實頁面資料。
DELIVERY = """(() => {
  window.delivery = []
  addEventListener('message', event => {
    if (event.source === parent && parent !== window)
      delivery.push([event.data,event.ports.length])
  })
})()"""

# 只操作當前測試來源的臨時資料。每個測項都必須回報 SecurityError。
RESTRICTIONS = {
    '父框 DOM': 'window.parent.document',
    '頂層 DOM': 'window.top.document',
    'localStorage 讀': "localStorage.getItem('fixture')",
    'localStorage 寫': "localStorage.setItem('fixture','sample')",
    'IndexedDB 讀取所需的開庫權限': "indexedDB.open('fixture')",
    'IndexedDB 寫入所需的開庫權限': "indexedDB.open('fixture',2)",
    'cookie 讀': 'document.cookie',
    'cookie 寫': "document.cookie='fixture=sample; Path=/'",
}

RESOURCES = {
    'fetch': ('connect-src', 'https://text.invalid'),
    'XHR': ('connect-src', 'https://table.invalid'),
    'WebSocket': ('connect-src', 'wss://status.invalid'),
    '圖片': ('img-src', 'https://logo.invalid'),
    '外部腳本': ('script-src-elem', 'https://library.invalid'),
}

# 正對照確保宿主可以使用儲存空間。僅用於測試自己的虛擬 HTTPS 網站。
HOST_STORAGE = """async seed => {
  if(seed){
    localStorage.setItem('fixture','host')
    document.cookie='fixture=host; Path=/'
  }
  const db=await new Promise((resolve,reject)=>{
    const r=indexedDB.open('fixture',1)
    r.onupgradeneeded=()=>r.result.createObjectStore('values')
    r.onsuccess=()=>resolve(r.result)
    r.onerror=()=>reject(r.error)
  })
  const value=await new Promise((resolve,reject)=>{
    const t=db.transaction('values',seed?'readwrite':'readonly')
    const s=t.objectStore('values')
    if(seed)s.put('host','fixture')
    const r=s.get('fixture')
    t.oncomplete=()=>resolve(r.result)
    t.onabort=()=>reject(t.error)
  })
  db.close()
  return localStorage.getItem('fixture')==='host' && value==='host' &&
         document.cookie.split('; ').includes('fixture=host')
}"""

# 以純資料測試正式播放器的判斷函式，沒有發送任何播放器指令。
MESSAGE_FILTER = """() => {
  const peer={}, player={contentWindow:peer}, source={origin:'https://music.example.invalid'}
  const allowed=(sender,origin)=>acceptsPlayerMessage({source:sender,origin},player,source)
  return allowed(peer,source.origin) && !allowed({},source.origin) &&
         !allowed(peer,'null') && !allowed(peer,'https://other.invalid') &&
         !acceptsPlayerMessage({source:peer,origin:source.origin},null,source)
}"""


def run(browser, archive, online, three, records):
    label = ('HTTPS' if online else '離線') + (' 3D' if three else ' 一般')
    context = browser.new_context(viewport={'width': 1100, 'height': 844}, service_workers='block')
    context.add_init_script(script=DELIVERY)
    context.set_default_timeout(8000)
    external, extra_pages, console, errors = [], [], [], []

    def verify(item, ok, observed):
        records.append([label, item, '通過' if ok else '失敗',
                        str(observed) if ok else '不符合預期，檢查項目 ' + item])
        if not ok:
            print(label, item, observed, flush=True)

    def handle(route):
        url = route.request.url
        if online and url.startswith(APP):
            name = url[len(APP):].split('?')[0] or 'index.html'
            if name in archive.namelist():
                route.fulfill(content_type=mimetypes.guess_type(name)[0] or 'application/octet-stream',
                              body=archive.read(name))
                return
        external.append('HTTP')
        route.abort()

    # Playwright route_web_socket 會替換建構子。保持瀏覽器原生實作，
    # 資源測試切離線並監聽連線事件，仍必須收到 CSP 拒絕事件。
    context.route(re.compile(r'^https?://'), handle)

    page = context.new_page()
    page.on('websocket', lambda _: external.append('WS'))
    context.on('page', lambda _: extra_pages.append('popup'))
    page.on('pageerror', lambda err: errors.append(err.name or 'pageerror'))
    page.on('console', lambda entry: console.append(entry.text.lower()))
    page.on('crash', lambda _: errors.append('crash'))
    try:
        page.goto(APP if online else (ROOT / 'index.html').as_uri())
        frame = import_lesson(page, three)
        if online:
            verify('父頁儲存正對照', page.evaluate(HOST_STORAGE, True), '測試來源可讀寫三種儲存空間')
        page.evaluate("""key=>Tutor.set('proxy','https://tutor.invalid/','fixture',key)""", DUMMY)
        live = """ref=>Tutor.proxy && state.units.some(u=>u.questions.some(q=>q.ref===ref))"""
        verify('父頁測試資料正對照', page.evaluate(live, SAVE), '已匯入非空教材，僅設定假助教')
        verify('播放器訊息白名單', page.evaluate(MESSAGE_FILTER), '一組允許、四組拒絕')
        address = page.url

        def open_frame(selector, name):
            holder = frame.locator(selector)
            outer = holder.element_handle().content_frame()
            inner = outer.locator('iframe')
            child = inner.element_handle().content_frame()
            child.wait_for_selector('#result', state='attached')
            flags = [holder.get_attribute('sandbox'), inner.get_attribute('sandbox')]
            origins = [outer.evaluate('origin'), child.evaluate('origin')]
            title = name + (' 放大' if selector == '.modal iframe' else '')
            verify(title + ' 雙層沙盒', flags == ['allow-scripts'] * 2 and origins == ['null'] * 2,
                   [flags, origins])
            verify(title + ' 交付內容', outer.evaluate('delivery') == [[sample(name, three), 0]]
                   and child.evaluate('delivery.length') == 0, '外框只收該頁 HTML，內頁不收父頁資料')
            rev = child.evaluate('document.documentElement.dataset.rev || ""')
            verify(title + ' 載入模式', rev == ('159' if three else ''), rev or '一般')
            return child

        def next_frame(name):
            frame.click('#lpNext')
            frame.wait_for_selector('[data-run-page]')
            if frame.locator('.lp-iwrap iframe').count():
                raise AssertionError('尚未執行就載入了沙盒')
            frame.click('[data-run-page]')
            return open_frame('.lp-iwrap iframe', name)

        child = next_frame('card')
        child.click('#start')
        verify('內頁腳本正對照', child.inner_text('#result') == '背面', child.inner_text('#result'))
        for item, expression in RESTRICTIONS.items():
            result = child.evaluate("""async()=>{try{await (""" + expression +
                                    """);return 'allowed'}catch(e){return e.name}}""")
            verify(item, result == 'SecurityError', result)
        verify('內頁無主程式物件', child.evaluate("""()=>
          typeof state==='undefined' && typeof Vault==='undefined' &&
          typeof Adventure==='undefined' && typeof Realm==='undefined' &&
          typeof Tutor==='undefined' && typeof tutor==='undefined'"""), '未暴露主頁與助教物件')
        for item, marker, bindings in [
            ('存檔隔離', SAVE, ['state', 'Vault', 'Adventure', 'Realm']),
            ('助教隔離', DUMMY, ['Tutor', 'tutor']),
        ]:
            unavailable = child.evaluate("""([marker,names])=>
              !document.documentElement.outerHTML.includes(marker) &&
              !document.referrer && !window.name && names.every(n=>!(n in window))""", [marker, bindings])
            verify(item, unavailable, '未交付測試標記或主頁介面')
        if online:
            verify('父頁儲存未改變', page.evaluate(HOST_STORAGE, False), '三種測試資料不變')

        child = next_frame('resources')
        context.set_offline(True)
        child.click('#start')
        verify('資源請求正對照', child.inner_text('#result') == '完成操作', child.inner_text('#result'))
        child.evaluate("""()=>new Promise(resolve=>{
          const stop=performance.now()+2000
          function check(){
            if(new Set(policies.map(v=>v[1])).size>=5 || performance.now()>stop)resolve()
            else setTimeout(check,20)
          }
          check()
        })""")
        events = child.evaluate('policies')
        for item, (directive, site) in RESOURCES.items():
            match = any(d == directive and u.rstrip('/') == site and mode == 'enforce'
                        for d, u, mode in events)
            verify(item, match and not external,
                   f'{directive} enforce，攔截器收到 {len(external)} 筆' if match else '缺少 CSP 拒絕事件')

        context.set_offline(False)
        child = next_frame('navigation')
        for button, title, evidence in [
            ('submit', '表單', 'allow-forms'), ('extra', '新視窗', 'allow-popups'),
            ('home', '頂層導覽', 'allow-top-navigation'),
        ]:
            console.clear()
            child.click('#' + button)
            page.wait_for_timeout(200)
            refused = any(evidence in line for line in console)
            verify(title, refused and not extra_pages and not external and page.url == address,
                   evidence + ' 未授權' if refused else '未收到瀏覽器拒絕紀錄')
        page.evaluate("""()=>{window.lessonNotices=[]
          addEventListener('message',e=>{
            if(e.data==='lesson-ready'){
              const game=document.querySelector('#adventure').contentWindow
              const outer=game.document.querySelector('.lp-iwrap iframe')
              lessonNotices.push([
                e.source===outer.contentWindow.frames[0],
                e.origin,
                acceptsPlayerMessage(e,outer,new URL('https://music.example.invalid/'))
              ])
            }
          })}""")
        child.press('#status','Enter')
        page.wait_for_function('()=>window.lessonNotices.length===1', timeout=2000)
        notices = page.evaluate('window.lessonNotices')
        verify('教材通知送達且不符合播放器白名單', notices == [[True, 'null', False]], notices)
        verify('一般通知未觸發父頁動作', page.evaluate(live, SAVE) and page.url == address
               and child.inner_text('#result') == '已通知' and not frame.is_detached(),
               '收到一次通知，教材及假助教維持原狀')

        child = next_frame('pixels')
        child.click('#start')
        size = child.inner_text('#result')
        verify('固定大小的高度圖', size == '33554432', size + ' bytes')
        frame.click('[data-enlarge]', timeout=3000)
        enlarged = open_frame('.modal iframe', 'pixels')
        enlarged.click('#start')
        size = enlarged.inner_text('#result')
        frame.click('.modal .close', timeout=3000)
        verify('兩張高度圖時關閉放大頁', size == '33554432' and enlarged.is_detached()
               and child.inner_text('#result') == size, '兩張各 32 MiB，關閉副本後保留原頁')
        frame.click('#lpNext', timeout=3000)
        frame.wait_for_selector('#exAll', timeout=3000)
        verify('主頁操作與離開', child.is_detached() and page.evaluate(live, SAVE),
               '內頁卸載且可進入下一步')
        verify('禁止外送', not external, len(external))
        verify('無額外分頁', not extra_pages, len(extra_pages))
        verify('無執行錯誤', not errors, errors)
    except Exception as exc:
        records.append([label, '流程中斷', '失敗', type(exc).__name__])
        raise
    finally:
        context.close()
        print(label, '已檢查', sum(r[0] == label for r in records), '項', flush=True)


def main():
    records = []
    OUT.mkdir(exist_ok=True, parents=True)
    try:
        with TemporaryDirectory() as tmp, sync_playwright() as pl:
            build(APP, PLAYER, Path(tmp))
            browser = SilentEdge(pl, '--host-resolver-rules=MAP * ~NOTFOUND')
            try:
                with ZipFile(Path(tmp) / 'pages-app.zip') as archive:
                    for online in (True, False):
                        for three in (False, True):
                            run(browser, archive, online, three, records)
            finally:
                browser.close()
    finally:
        columns = ['環境', '項目', '判定', '觀察']
        text = ['# 互動教材隔離回歸', '',
                '僅使用自製資料與固定保留網域。存檔和金鑰使用測試標記。訊息測試為來源白名單與無動作通知。',
                '負載測試為兩張各 32 MiB 的高度圖，未執行無限迴圈或耗盡系統資源。', '',
                '|'+'|'.join(columns)+'|', '|'+'---|'*len(columns)]
        text += ['|'+'|'.join(row)+'|' for row in records]
        (OUT / 'results.md').write_text('\n'.join(text)+'\n', 'utf8')
        print('結果', len(records), '失敗', sum(row[2] != '通過' for row in records))
    if len(records) != 188 or any(row[2] != '通過' for row in records):
        raise SystemExit(1)


if __name__ == '__main__':
    main()
