import sys,time
from playwright.sync_api import sync_playwright
W='/Users/augustgweon/Ships/build/staging/r402/wit/'
F={'egy2':'=1#e=2&v=sea&c=27.9,31.12&z=1200','egy':'=1#e=2&v=sea&c=34.9,26.25&z=1200','som2':'=1#e=4&v=sea&c=47.5,11.22&z=900','h40':'=1#e=4&v=sea&c=-5.55,35.99&z=25000','tan':'=1#e=2&v=sea&c=34.6,27.6&z=1000','som':'=1#e=4&v=sea&c=47.5,11.30&z=900','grn':'=1#e=5&v=sea&c=-52.0,71.3&z=1200','sum':'=1#e=4&v=sea&c=114.5,-7.9&z=900','h9':'=1#e=4&v=sea&c=-5.55,35.99&z=7900','h10':'=1#e=4&v=sea&c=-5.55,35.99&z=8200','rio':'=1#e=4&v=sea&c=-45.2,-24.0&z=900','bab':'=1#e=4&v=sea&c=43.3,12.75&z=700','sic':'=1#e=2&v=sea&c=15.4,37.3&z=1200','nor3':'=1#e=3&v=sea&c=5.2,61.0&z=1500','nor4':'=1#e=3&v=sea&c=6.2,62.75&z=1500','zh':'=1#e=4&f=zhenghe','ndh':'=1#e=4&v=sea&c=46.0,13.05&z=600','fin':'=1#e=3&v=sea&c=-68.3,-55.15&z=900','nor2':'=1#e=3&v=sea&c=5.9,62.5&z=1500','jan':'=1#e=6&v=sea&c=24.5,60.35&z=1200','sou':'=1#e=4&v=sea&c=-44.9,-23.75&z=600','mal':'=1#e=2&v=sea&c=23.15,36.50&z=700','nor':'=1#e=3&v=sea&c=6.0,61.6&z=900','aden':'=1#e=4&v=sea&c=45.1,12.6&z=500','chi':'=1#e=5&v=sea&c=-70.5,-20.2&z=700','dc2':'=1#e=4&v=sea&c=-5.55,35.99&z=2500','tf':'=1#e=4&v=sea&c=-68.5,-54.95&z=800','sal':'=1#v=action&bt=salamis&day=5&cb=60&cd=950&ch=16','myo':'=1#v=action&bt=myeongnyang&day=3&cb=45&cd=1100&ch=13','lep':'=1#v=action&bt=lepanto&day=7&cb=170&cd=1200&ch=9','coast':'=1#e=2&f=syracuse','dc':'=1#e=4&v=sea&c=-5.55,35.99&z=260','dh':'=1#e=5&v=sea&c=-3.255,50.35&z=9000','cl50':'=1#e=5&f=woolrun&fb=50&fd=38&fz=190','cl140':'=1#e=5&f=woolrun&fb=140&fd=38&fz=190','cl230':'=1#e=5&f=woolrun&fb=230&fd=38&fz=190','cl320':'=1#e=5&f=woolrun&fb=320&fd=38&fz=190','bx0':'=1#e=7&f=boxroute&fb=0&fd=32&fz=1500','bx90':'=1#e=7&f=boxroute&fb=90&fd=32&fz=1500','bx180':'=1#e=7&f=boxroute&fb=180&fd=32&fz=1500','bx270':'=1#e=7&f=boxroute&fb=270&fd=32&fz=1500','gr2':'=1#v=action&bt=armada&day=9&cb=195&cd=900&ch=40','gr3':'=1#v=action&bt=armada&day=9&cb=105&cd=900&ch=40','sh':'#e=5&t=1870&v=ship','g1':'=1#v=action&bt=armada&day=10&cb=200&cd=350&ch=12','g2':'=1#v=action&bt=armada&day=9&cb=60&cd=600&ch=14','tre':'=1#e=4&f=zhenghe&fb=200&fd=18&fz=220','g3':'=1#v=action&bt=myeongnyang&day=3&cb=45&cd=300&ch=16','d200':'=1200#e=7&f=boxroute&fb=305&fd=60&fz=1500','d400':'=1400#e=7&f=boxroute&fb=305&fd=60&fz=1500','d600':'=700#e=7&f=boxroute&fb=305&fd=60&fz=1500','plan':'=1#e=7&f=boxroute&fb=305&fd=60&fz=2600','grav':'=1#v=action&bt=armada&day=9&cb=15&cd=1500&ch=11','aboard':'=1#e=5&f=greatwestern','mv':'=1#e=7&f=evergiven&fb=347&fd=7&fz=800','dug':'=374#e=0&f=sahul&fb=160&fd=10&fz=70','quarter':'=1#e=7&f=boxroute&fb=60&fd=20&fz=900','low':'=1#e=7&f=boxroute&fb=200&fd=12&fz=600','tit':'=1#e=6&f=titanicvoy&fb=60&fd=25&fz=600','ten':'=1#e=6&f=tenichigo&fb=305&fd=50&fz=900','trir':'=1#e=2&f=syracuse&fb=320&fd=40&fz=90','clip':'=1#e=5&f=woolrun&fb=140&fd=25&fz=160'}
port=sys.argv[1]; tag=sys.argv[2]
with sync_playwright() as p:
    b=p.chromium.launch(headless=False,args=['--use-angle=metal'])
    pg=b.new_page(viewport={'width':1440,'height':900},device_scale_factor=1); pg.set_default_timeout(150000)
    er=[]; pg.on('pageerror',lambda e:er.append(str(e)[:300])); pg.on('console',lambda m:er.append(m.text[:600]) if m.type=='error' else None)
    for n in sys.argv[3:]:
        pg.goto('about:blank'); pg.goto(f'http://localhost:{port}/index.html?frozen{F[n]}')
        for i in range(240):
            time.sleep(0.5)
            if pg.evaluate('window.__FRAME_READY===true'): break
        else: print('NOT READY',n)
        time.sleep(1.5)
        pg.add_style_tag(content='* { visibility: hidden !important; } canvas { visibility: visible !important; }')
        pg.screenshot(path=f'{W}{n}-{tag}.jpg',type='jpeg',quality=92); print(n,flush=True)
    print(er[:6]); b.close()
