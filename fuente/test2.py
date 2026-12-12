import asyncio
from playwright.async_api import async_playwright
L='/tmp/package/dist/'
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h,tag in ((1300,860,'desk'),(390,844,'mob')):
      pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]
      pg.on('pageerror',lambda e: errs.append(str(e)))
      async def route(r):
        u=r.request.url
        if u.endswith('leaflet.min.js'): await r.fulfill(path=L+'leaflet.js',content_type='application/javascript')
        elif u.endswith('leaflet.min.css'): await r.fulfill(path=L+'leaflet.css',content_type='text/css')
        elif u.startswith('file:'): await r.continue_()
        else: await r.abort()
      await pg.route('**/*',route)
      await pg.goto('file:///home/claude/proto/Mapa%20Comercial%20Avellaneda.html'); await pg.wait_for_timeout(600)
      await pg.fill('#pDir','Av. Avellaneda 3050'); await pg.click('#pGo'); await pg.wait_for_timeout(700)
      print(tag,'msg',await pg.text_content('#pMsg')); print(tag,'info',await pg.text_content('#info'))
      print(tag,'zoom',await pg.evaluate("document.querySelector('.leaflet-container') && Object.values(window).length"))
      await pg.screenshot(path=f'{tag}_addr.png')
      await pg.select_option('#pRad','0'); await pg.wait_for_timeout(500); await pg.screenshot(path=f'{tag}_sinlim.png')
      await pg.select_option('#pRad','300'); await pg.wait_for_timeout(400)
      await pg.click('nav button[data-t=pro]'); await pg.wait_for_timeout(300)
      for q in ('jeans','pizza','remera','empanadas'):
        await pg.fill('#fProd',q); await pg.wait_for_timeout(300)
        print(tag,q,await pg.text_content('#info'),'|',((await (await pg.query_selector('.sum')).text_content()) if await pg.query_selector('.sum') else '-').split())
      await pg.fill('#fProd','jeans'); await pg.wait_for_timeout(300)
      await pg.screenshot(path=f'{tag}_pro.png', full_page=(tag=='mob'))
      await pg.click('#pClr'); await pg.wait_for_timeout(300); print(tag,'sinpunto',await pg.text_content('#info'))
      await pg.click('#list .it'); await pg.wait_for_timeout(400); print(tag,'popup',(await pg.text_content('.leaflet-popup-content'))[:160])
      await pg.click('nav button[data-t=bus]'); await pg.fill('#pDir','nazca 800'); await pg.press('#pDir','Enter'); await pg.wait_for_timeout(500)
      print(tag,'bus',await pg.text_content('#info'))
      await pg.fill('#pDir','Corrientes 1500'); await pg.press('#pDir','Enter'); await pg.wait_for_timeout(500); print(tag,'mal',await pg.text_content('#pMsg'))
      print(tag,'errs',errs)
    await b.close()
asyncio.run(main())
