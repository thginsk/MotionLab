"""Run with Python Playwright and Chromium. Simulate time only inside this test."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os,json,csv,io
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    p=browser.new_page(viewport={'width':390,'height':800})
    failures=[]
    p.on('pageerror',lambda error:failures.append(str(error)))
    p.goto((root/'index.html').as_uri())
    assert p.locator('#list a').count()==7
    for f in ['pelican','ride','compare']:
        p.goto((root/'demo'/f'{f}.html').as_uri())
        p.wait_for_timeout(400)
        assert p.screenshot()!= (p.wait_for_timeout(250) or p.screenshot())
        if f=='ride':
            p.locator('#pause').click()
            assert p.evaluate('scene.animationsPaused()')
        elif f=='compare':
            p.locator('#pause').click()
            assert not p.evaluate('playing')
        else:
            p.mouse.click(196,396)
            assert not p.evaluate('run')
    p.add_init_script("""let now=0,raf;
    performance.now=()=>now;
    window.requestAnimationFrame=f=>{raf=f;return 1};
    window.advance=(n,step=1000/60)=>{while(n--)raf(now+=step)};
    """)
    for i in range(1,8):
        p.goto((root/'experiments'/f'0{i}.html').as_uri())
        p.evaluate("advance(1);$('go').click();advance(64,1000/30);")
        assert p.evaluate("phase")== 'slow'
        p.evaluate("$('again').click();advance(125);$('next').click();advance(70);advance(1,200)")
        assert p.evaluate("phase==='ready'&&rows.length===0&&attempts===1")
        p.evaluate("""()=>{
          for(let j=0;j<total;j++){
            $('next').click();advance(64);
            const a=trial.answer;
            if(id===7){
              const left=trial.toLeft, bounce=trial.factor<2;
              if(bounce!==(trial.turn!==null))throw Error('turn');
              for(const lane of lanes){
                if(bounce && (lane.x<56.99||lane.x>87.01))throw Error('bounce time');
                if(!bounce && (lane.x<4||lane.x+186>trial.width))throw Error('bounds');
              }
            }
            if(rank){
              advance(255);
              for(const ch of a) lanes[letters.indexOf(ch)].b.click();
              $('submit').click();
            }else{
              if(j!==0){
                lanes[letters.indexOf(a)^1].b.click();
                advance(8);lanes[letters.indexOf(a)].b.click();
              }
              advance(304);
            }
            if(rows.length!==j+1)throw Error('trial '+j+' '+phase);
          }
        }""")
        assert p.evaluate('phase')=='done'
        for ext in ['json','csv']:
            with p.expect_download(timeout=4000) as download:
                p.evaluate(f"$('{ext}').click()")
            raw=download.value.path().read_text(encoding='utf-8-sig')
            if ext=='json':
                rows=json.loads(raw)['rows']
                if i==7:
                    assert len({r['condition'] for r in rows})==4
                    assert sum(r['turnAms'] is not None for r in rows)==20
                    assert '边缘 × 运动方式' in p.locator('body').inner_text()
                if i>2:assert rows[0]['timeout'] and rows[1]['changes']==1
                assert all(r['correct'] for r in rows[1:])
            else:
                assert len(list(csv.DictReader(io.StringIO(raw))))==len(rows)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        print(i,len(rows),'OK')
    assert not failures,failures
    browser.close()
