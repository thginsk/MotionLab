"""Exercise desktop shortcuts using real browser key events and a simulated clock."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    p=b.new_page(viewport=dict(width=1366,height=650))
    press=p.keyboard.press
    ev=p.evaluate
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    for page,state in [('ride','!scene.animationsPaused()'),('pelican','run'),('compare','playing')]:
        p.goto((root/'demo'/(page+'.html')).as_uri())
        press('Space')
        assert not ev(state)
        press('Space')
        assert ev(state)
        if page=='compare':
            press('ArrowUp')
            assert ev('speed')==1.05
            press('ArrowDown')
            assert ev('speed')==1
            press('Home')
    p.add_init_script("""let now=0,raf;performance.now=()=>now;
    window.requestAnimationFrame=f=>raf=f;
    window.advance=n=>{while(n--)raf(now+=1000/60)}""")
    for i in range(1,8):
        p.goto((root/'experiments'/f'0{i}.html').as_uri())
        press('Space')
        ev('advance(126)')
        for j in range(ev('total')):
            assert ev('phase')=='ready'
            press('Space')
            ev('advance(65)')
            assert ev('phase')=='running'
            press('a')
            press('b')
            assert not ev('pick')
            if i<=2:
                assert ev('document.activeElement===lanes[0].b')
                press('Space')
                press('Backspace')
                assert not ev('pick')
                for key in ['Space','ArrowDown','Space','ArrowDown','Space','Enter']:press(key)
                assert ev('phase')=='running' and ev('pick')=='ABC'
                ev('advance(249)')
                press('Enter')
            else:
                press('ArrowUp')
                assert ev('pick')=='A'
                press('ArrowDown')
                assert ev('pick')=='B' and ev('changes')==1
                ev('advance(300)')
            assert ev('rows.length')==j+1
        assert ev('phase')=='done'
        print(i,ev('rows.length'),'OK',flush=True)
    assert not errors,errors
    b.close()
