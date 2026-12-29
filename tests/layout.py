"""Screen-size checks for the directory, demos and each test. Uses synthetic time."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
root=Path(__file__).resolve().parents[1]
sizes=[(320,568),(375,667),(390,844),(430,932),(568,320),(844,390),(768,1024),(1024,600),(1280,720),(1366,650),(1366,768),(1536,864),(1920,900),(1280,800),(1440,900),(1920,1080),(2560,1440),(3840,2160)]
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=['--disable-gpu'])
    p=b.new_page()
    p.add_init_script("""let now=0,raf;performance.now=()=>now;
    window.requestAnimationFrame=f=>raf=f;
    window.advance=n=>{while(n--)raf(now+=1000/60)}""")
    issues=[]
    def measure(label,selector=None):
        for w,h in sizes:
            p.set_viewport_size(dict(width=w,height=h))
            wide,bottom=p.evaluate("""sel=>[document.documentElement.scrollWidth,
              sel?document.querySelector(sel).getBoundingClientRect().bottom:0]
""",selector)
            if wide>w or bottom>h+1:issues.append((label,w,h,wide,round(bottom)))
            if label=='home':assert p.locator('#list a').last.is_visible()
    p.goto((root/'index.html').as_uri())
    assert p.locator('#list a').count()==7
    measure('home')
    for name in ['compare','ride','pelican']:
        p.goto((root/'demo'/(name+'.html')).as_uri())
        if name=='compare':p.evaluate("document.querySelectorAll('#tracks small').forEach(el=>el.textContent='实测更新 60.0')")
        measure(name,'#pause' if name=='compare' else 'svg')
    for i in range(1,8):
        p.goto((root/'experiments'/f'0{i}.html').as_uri())
        measure(str(i)+'intro','#go')
        p.evaluate("advance(1);$('go').click();advance(125);$('next').click();advance(64)")
        # Snapshot the rendered trial without triggering resize invalidation.
        p.evaluate("phase='layout'")
        measure(str(i)+'play','#submit' if i<3 else '#hint')
        p.evaluate("""()=>{const data=schedule.map((s,i)=>({round:i+1,answer:s.answer,pick:s.answer,
        condition:id===7?edgeGroups[s.factor]:id===6?patterns[s.factor]:s.factor||30,correct:true,
        hits:rank?3:1,firstMs:2300,finalMs:2500,retries:0,callbackFPS:60,speedPxSec:30}));report(id,data)}""")
        measure(str(i)+'report')
    b.close()
    print(len(sizes), 'viewport sizes checked')
    assert not issues
