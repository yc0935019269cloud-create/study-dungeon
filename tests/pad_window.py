"""Exercise the same battle fixture as pen.py using real Chromium input."""
def verify(p, f, site, width):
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
        return rect()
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
