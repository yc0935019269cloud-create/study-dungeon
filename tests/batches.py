"""Direct import, batch transport and the 15 shipped prompt examples. No network."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from navigation import action, manager

root = Path(__file__).resolve().parents[1]
templates = {f.stem: f.read_text('utf8') for f in (root/'prompts').glob('*.txt')}
assert len(templates) == 15


def sample(key):
    return json.loads(next(line for line in templates[key].splitlines() if line.startswith('{"version":')))


def batch(i):
    unit = sample('rich')
    unit['batch'] = dict(index=i, total=3)
    for question in unit['questions']:
        question['stem'] += ' ' + str(i)
    return unit


def upload(i, text):
    return dict(name=str(i)+'.json', mimeType='application/json', buffer=text.encode())


with sync_playwright() as pl:
    browser = pl.chromium.launch(channel='msedge', headless=True, args=['--mute-audio'])
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    page.set_default_timeout(5000)
    page.goto(manager((root/'index.html').as_uri()))
    action(page, 'prompt')
    for i, code in enumerate(['zh','en','ja']):
        page.evaluate('n=>{lang=n}',i)
        page.select_option('#mode','reviewMode')
        assert page.input_value('#promptText') == (root/'prompts/review'/(code+'.txt')).read_text('utf8')
        page.select_option('#mode','lesson')
    page.evaluate('lang=0')
    action(page, 'import')
    assert page.evaluate('Prompts') == templates
    for key, template in templates.items():
        assert '"batch":{"index":1,"total":3}' in template
        assert page.evaluate('p=>D.validate(p).version', sample(key)) == 3
    pick = page.locator('#file')
    error = page.locator('#error')
    commit = page.locator('[data-action=commit]')
    assert pick.evaluate('x=>x.multiple')
    a, b, c = [json.dumps(batch(i), ensure_ascii=False) for i in (1, 2, 3)]

    def paste(text):
        page.fill('#raw', text)
        action(page, 'preview')

    def refused():
        expect(error).not_to_have_text('')
        expect(commit).to_have_count(0)
        assert page.evaluate('state.units.length') == 0

    one = dict(batch(1), facts={'單價':'8 元','A':'左側'})
    two = dict(batch(2), facts={'單價':'9 元','A':'右側'})
    two['questions'][1]['stem'] = '答案是 5，請填？'
    paste(c+json.dumps(two)+json.dumps(one))
    expect(commit).to_be_visible()
    assert all(x in page.inner_text('#preview') for x in ['同名資料','8 元','9 元','左側','右側','透露答案','#2 / q2'])
    paste(c+json.dumps(two)+json.dumps(dict(one,facts={'A':'<img>'})))
    refused()
    assert 'facts' in error.inner_text()
    fence = chr(96)*3
    intro, end = '這是第一批教材，請查收：', '以上是回覆。'
    raw = json.dumps(sample('rich'), ensure_ascii=False)
    for text in [raw, fence+'json\n'+raw+'\n'+fence, intro+raw, raw+end,
                 intro+fence+'json\n'+raw+'\n'+fence+end, intro+a+end+b+c,
                 raw[:-1]+',}', raw.replace('"id"', '＂id＂')]:
        paste(text)
        expect(commit).to_be_visible()
    for text, reason in [(templates['rich'], '提示詞本身'), ('只有大綱', '沒看到'),
                         (intro+raw[:-2], '沒貼完整'), ('{"error":"請提供文字"}', '請提供文字'),
                         (intro+a+b+c+'{', '沒貼完整'), ('['+raw+']', '行列')]:
        paste(text)
        refused()
        assert reason in error.inner_text(), error.inner_text()
    paste(c+b.replace('"B"', '"E"', 1).replace('"feedback": []', '"feedback": ["x"]')+a)
    refused()
    assert all(x in error.inner_text() for x in ['第 2 批','第 1 題','answer','E','4','第 2 題','feedback']), error.inner_text()
    paste(c+b.replace('"answer": "B"', '"answer": ?', 1)+a)
    refused()
    assert all(x in error.inner_text() for x in ['第 2 批','第 1 題','answer','L1']), error.inner_text()
    paste(c+b.replace('"qids": ["q1", "q2"]', '"qids": ["q1", "q7"]')+a)
    refused()
    assert '第 2 批 第 1 課 pages[1].qids' in error.inner_text()
    pick.set_input_files([upload(3, c), upload(1, a)])
    refused()
    assert '2' in error.inner_text() and '缺少' in error.inner_text()
    page.locator('#preview button').click()
    expect(commit).to_be_visible()
    assert '缺少' in page.inner_text('#preview')
    paste(c+a)
    refused()
    paste(c+b+a)
    expect(commit).to_be_visible()
    paste(c+b+a.replace('裝球', '不同標題', 1))
    refused()
    for bad in [a+a.replace('"B"', '"C"', 1), a.replace('"index": 1', '"index": 0'),
                a.replace('"index": 1', '"index": "1"'), a.replace('"total": 3', '"total": 2'),
                a.replace('"total": 3', '"total": 3, "x": 1'), json.dumps(sample('rich')),
                a.replace('"B"', '"Z"', 1), a.replace('"check": "q2"', '"check": "q9"'),
                a.replace('"qids": ["q1", "q2"]', '"qids": ["q1", "q7"]'),
                a.replace('"version": 3', '"version": 3,"version": 3'), a[:-1]]:
        paste(b+c+bad)
        refused()
    paste(a+a.replace('"B"', '"C"', 1)+b+c)
    assert '同批號' in error.inner_text()
    pick.set_input_files([upload(1, a), upload(2, ''), upload(3, b+c)])
    refused()
    assert 'L2' in error.inner_text()
    pick.set_input_files([upload(1, a[:-1]), upload(2, '}'+b+c)])
    refused()
    assert 'L1' in error.inner_text()
    repaired = a.replace('"version": 3,', '“version”： 3，')[:-1]+',}'
    pick.set_input_files([upload(3, c), upload(1, repaired), upload(2, b), upload(4, a)])
    expect(commit).to_be_visible()
    preview = page.inner_text('#preview')
    assert all(x in preview for x in ['重編','重複','標點','引號','尾逗號','L2'])
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    commit.click()
    expect(pick).to_have_count(0)
    assert page.evaluate('state.units.length') == 1
    expect(page.locator('#notice')).to_contain_text('第二遍核對')
    result = page.evaluate('state.units[0]')
    assert 'batch' not in result
    assert [q['stem'][-1] for q in result['questions']] == list('112233')
    assert [l['check'] for l in result['lessons']] == ['q2', 'q4', 'q6']
    assert result['lessons'][2]['pages'][0]['qids'] == ['q5', 'q6']
    action(page, 'camp')
    action(page, 'restore')
    assert not pick.evaluate('x=>x.multiple')
    browser.close()
    print('15 templates, multi-file and paste, strict validation, recovery, partial import, ordering and links OK')
