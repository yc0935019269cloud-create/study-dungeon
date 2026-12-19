"""不發送有聲訊號，檢查所有測試頁面的靜音設定。"""
from pathlib import Path
from playwright.sync_api import sync_playwright
from silent_edge import SilentEdge
for f in Path(__file__).parent.glob('*.py'):
    if f.name not in ('silent_edge.py','silence.py'):
        assert '.chromium.launch(' not in f.read_text('utf8'), f
with sync_playwright() as pl:
    browser = SilentEdge(pl)
    for page in (browser.new_page(), browser.new_context().new_page()):
        page.goto('data:text/html,<iframe srcdoc="test"></iframe>')
        for frame in page.frames:
            assert frame.evaluate("""() => {
              const log = window.__silentTest
              if (!log || !Object.hasOwn(speechSynthesis, 'speak')) return false
              speechSynthesis.speak({text:'test'})
              const context = new AudioContext()
              context.createGain().connect(context.destination)
              const ok = log.speech.join() === 'test' && log.outputs.length === 1 &&
                log.outputs[0].gain.value === 0
              context.close()
              return ok
            }""")
    browser.close()
print('兩種測試開頁方式與子框架均已攔截語音，Web Audio 輸出為零。')
