"""Exercise the same battle fixture as pen.py using real Chromium input."""
def verify(p, f, site, width, guard=False):
    cdp = p.context.new_cdp_session(p)
    panel = f.locator('#padPanel')
    def rect():
        p.wait_for_timeout(90)
        b = panel.bounding_box()
        assert b['x'] >= 0 and b['y'] >= 0, b
        assert b['x']+b['width'] <= p.viewport_size['width']+1, b
        assert b['y']+b['height'] <= p.viewport_size['height']+1, b
        return b
    def drag(selector, dx, dy, kind='touch'):
        b = f.locator(selector).bounding_box()
        x = b['x'] + (36 if selector=='.pad-head' else b['width']/2)
        y = b['y'] + b['height']/2
        if kind=='touch':
            for t,pts in [('touchStart',[dict(x=x,y=y)]),('touchMove',[dict(x=x+dx,y=y+dy)]),('touchEnd',[])]:
                cdp.send('Input.dispatchTouchEvent',dict(type=t,touchPoints=pts))
        else:
            for t in ('mousePressed','mouseMoved','mouseReleased'):
                cdp.send('Input.dispatchMouseEvent',dict(type=t,x=x if t=='mousePressed' else x+dx,
                    y=y if t=='mousePressed' else y+dy,pointerType=kind,button='left',buttons=int(t!='mouseReleased')))
        return panel.bounding_box() if guard else rect()
    if guard:
        f.evaluate("""()=>{
          window.outside=[]
          document.addEventListener('click',e=>{
            if(!e.target.closest('#padPanel')) outside.push(e.target.outerHTML.slice(0,80))
          },true)
        }""")
        stats="()=>[CUR.s.stats.answered,CUR.p.hp,CUR.s.mon.hp,outside.slice()]"
        before=f.evaluate(stats)
        assert before[0]==0
        for kind in ('touch','pen','mouse'):
            for selector in ('[data-edge=w]', '.pad-head', '[data-edge=n]', '[data-edge=se]'):
                # Align the actual input point with A. At narrow widths the far
                # corner can instead land above another option.
                f.evaluate("""sel=>{
                  const pad=document.querySelector('#padPanel'), a=document.querySelector('button[data-l=A]')
                  a.scrollIntoView({block:'nearest'})
                  const r=a.getBoundingClientRect(), w=innerWidth>640?430:300, h=312
                  const set=(k,v)=>pad.style.setProperty(k,v+'px','important')
                  set('width',w);set('height',h);set('left',0);set('top',0)
                  const b=pad.querySelector(sel).getBoundingClientRect()
                  set('left',Math.max(0,Math.min(innerWidth-w,r.left+Math.min(50,r.width/2)-b.x-(sel==='.pad-head'?36:b.width/2))))
                  set('top',Math.max(0,Math.min(innerHeight-h,r.top+r.height/2-b.y-b.height/2)))
                }""",selector)
                old=rect()
                if selector=='[data-edge=w]':
                    assert f.evaluate("""()=>{
                      const pad=document.querySelector('#padPanel'), b=pad.querySelector('[data-edge=w]').getBoundingClientRect()
                      return document.elementsFromPoint(b.x+b.width/2,b.y+b.height/2).some(e=>e.matches('button[data-l=A]'))
                    }"""),(site,width,old)
                dx,dy={'[data-edge=w]':(12,0),'.pad-head':(0,-12),'[data-edge=n]':(0,12),'[data-edge=se]':(-12,-12)}[selector]
                new=drag(selector,dx,dy,kind)
                p.wait_for_timeout(450)
                after=f.evaluate(stats)
                assert after==before,(site,width,selector,kind,before,after)
                assert old!=new,(site,width,selector,kind,old,new)
        f.locator('.pad .calc-x').tap()
        f.locator('button[data-l=A]').tap()
        p.wait_for_timeout(450)
        after=f.evaluate(stats)
        assert after[0]==1 and len(after[3])==1,after
        print('guard',site,width,'OK',flush=True)
        return
    start=rect()
    assert drag('.pad-head',0,-120)['y'] < start['y']-100
    f.evaluate("window.countInk=0;document.addEventListener('inkstroke',()=>countInk++)")
    cv=f.locator('.pad-paper canvas').bounding_box()
    p.mouse.click(cv['x']+40,cv['y']+34)
    def ink():
        assert f.evaluate("""()=>{
          const c=document.querySelector('.pad-paper canvas'), r=c.getBoundingClientRect(), d=devicePixelRatio
          return countInk===1 && c.width===Math.round(d*r.width) && c.height===Math.round(d*r.height)
            && c.getContext('2d').getImageData(40*d,34*d,1,1).data[3]>0
        }""")
    ink()
    b=drag('[data-edge=se]',-65,-65)
    assert b['width']<start['width']-50 and b['height']<start['height']-50,(start,b)
    ink()
    for side,dx,dy,kind in [('n',0,-24,'pen'),('s',0,24,'mouse'),('w',22,0,'touch'),('e',25,0,'pen')]:
        new=drag('[data-edge='+side+']',dx,dy,kind)
        assert new!=b,(side,b,new)
        b=new
        ink()
    assert drag('.pad-head',-35,-35,'pen')!=b
    saved=drag('.pad-head',-1500,-1100,'mouse')
    for w,h in [(844,390),(320,480),(width,900)]:
        p.set_viewport_size(dict(width=w,height=h))
        rect()
        ink()
    assert rect()==saved
    p.reload()
    if site=='new':
        p.wait_for_selector('#adventure')
        f=p.locator('#adventure').element_handle().content_frame()
    f.wait_for_selector('#toolBtn',state='attached')
    f.evaluate('()=>{U.clearModals();if(!PAD.open)PAD.toggle()}')
    panel=f.locator('#padPanel')
    assert rect()==saved,(rect(),saved)
    f.evaluate('U.clearModals()')
    small=drag('[data-edge=se]',-1500,-1000,'mouse')
    assert (small['width'],small['height'])==(260,180),small
    large=drag('[data-edge=se]',1500,1000,'mouse')
    assert (large['width'],large['height'])==(width,900),large
    f.locator('.pad-dock').click()
    assert rect()!=saved
    assert f.evaluate("!localStorage.getItem(SKEY('pad')+'-window-'+(innerWidth<=640?'mobile':'desktop'))")
    print('window',site,width,'OK',flush=True)
