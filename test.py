"""Run after npm run build. Set LIVE=1 to test the deployed storefront."""
import os, datetime
from pathlib import Path
from playwright.sync_api import sync_playwright
pizza=False
url='https://luispazdev.github.io/'+('pizzapp/' if pizza else 'easyshoes-fe/')
live=os.getenv('LIVE')
engine=os.getenv('ENGINE','chromium')
with sync_playwright() as p:
 opts={}
 if engine=='chromium' and os.getenv('CHROMIUM_PATH'):opts['executable_path']=os.environ['CHROMIUM_PATH']
 if os.getenv('TEST_PROXY'):opts['proxy']={'server':os.environ['TEST_PROXY']}
 b=getattr(p,engine).launch(**opts)
 for w in map(int,os.getenv('WIDTHS','320 390 768 1280').split()):
  a=b.new_page(viewport={'width':w,'height':850},ignore_https_errors=bool(os.getenv('LOCAL_TEST_PROXY_CA')))
  errors=[];quotes=[]
  a.set_default_timeout(62000)
  a.on('pageerror',lambda e:errors.append(str(e)))
  a.on('requestfailed',lambda r:print('failed',r.url,r.failure,flush=True))
  a.on('response',lambda r:quotes.append(r.status) if r.url.endswith('/api/quote') and r.request.method=='POST' else None)
  def local(r):
   f=r.request.url[len(url):] or 'index.html'
   if f in ['index.html','style.css','store.js'] or f.endswith('.webp') and '/' not in f:r.fulfill(path=f)
   else:r.fulfill(status=404)
  if not live:a.route(url+'**',local)
  L=a.locator
  def click(s):L(s).first.click()
  def ready():
   a.wait_for_selector('article, [role=alert]')
   assert L('article').count(),L('body').inner_text()[:200]
  a.goto(url);ready()
  a.wait_for_function("Array.from(document.images).every(i=>i.complete)")
  assert a.evaluate('Array.from(document.images).every(i=>i.naturalWidth>0)')
  assert a.evaluate('document.documentElement.scrollWidth<=innerWidth')
  if os.getenv('SHOTS'):a.screenshot(path='/tmp/'+('pie' if pizza else 'es')+str(w)+'.jpg',full_page=True)
  click('.filters button:last-child');assert L('article').count()==(1 if pizza else 2)
  L('input[type=search]').fill('zzzzz');click('button:text("Clear filters")')
  assert L('article').count()==(5 if pizza else 6)
  if not pizza:assert L('.add').first.is_disabled()
  for size in (['12″','16″'] if pizza else ['8','9']):
   L('article select').first.select_option(size)
   click('.add');click('.close')
  a.reload();ready();click('.bag')
  assert L('.item').count()==2
  assert L('dialog h3').inner_text().endswith('$39.00' if pizza else '$196.00')
  click('[aria-label=Increase]');click('[aria-label=Decrease]')
  click('button:text("Remove")');assert L('.item').count()==1
  click('dialog .cta')
  if pizza:L('[name=name]').fill('Demo')
  elif not live:
   a.route('**/api/quote',lambda r:r.abort(),times=1)
   click('form .cta');L('[role=alert]').wait_for()
   assert L('.bag span').inner_text()=='1'
  click('form .cta');a.wait_for_selector('dialog h2:text("complete"),dialog [role=alert]')
  assert 'complete' in L('dialog h2').inner_text(),L('dialog').inner_text()
  assert ('$20.28' if pizza else '$98.00') in L('dialog h3').inner_text()
  if not pizza:assert 200 in quotes
  click('.close');click('.bag');assert L('.item').count()==0;click('.close')
  if pizza:
   click('.actions button');L('[name=name]').fill('Demo')
   L('[name=date]').fill((datetime.date.today()+datetime.timedelta(days=2)).isoformat())
   click('form .cta');assert 'reservation' in L('dialog h2').inner_text()
   click('.close')
  assert not errors,errors
  print('PASS',engine,w,url,quotes,flush=True)
  a.close()
 b.close()
