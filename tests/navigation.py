"""Operate the real toolbar and its dedicated material-management route."""
def manager(url):
 return url+'#library'

def action(page,name):
 if name=='camp' and page.locator('#adventure').count():
  game=page.frame_locator('#adventure')
  game.locator('#toolBtn').click()
  game.locator('#libraryMini').click()
  page.wait_for_selector('[data-action=camp]')
  return
 target=page.locator('[data-action="'+name+'"]').first
 if name in ('import','prompt','music','library','style','ai'):
  page.wait_for_selector('#tools',state='attached')
  if not target.is_visible():page.locator('#tools summary').click()
 target.click()

def language(frame,value):
 if frame.locator('#starterLang:visible').count():
  frame.select_option('#starterLang',value)
 else:
  frame.click('#toolBtn')
  frame.select_option('#language',value)
