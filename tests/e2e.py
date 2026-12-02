"""End-to-end run of the survey in demo mode on 3 viewports. Usage: python3 tests/e2e.py"""
import sys, http.server, threading, functools, os
from playwright.sync_api import sync_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8765), functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
VIEWS = {'fold-cover': (344, 882), 'phone': (390, 844), 'fold-open': (884, 1104)}
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for name, (w, h) in VIEWS.items():
        pg = b.new_page(viewport={'width': w, 'height': h})
        pg.on('pageerror', lambda e: errors.append(f'{name}: {e}'))
        pg.goto('http://127.0.0.1:8765/index.html'); pg.evaluate('localStorage.clear()'); pg.reload()
        pg.click('[data-act=start]'); pg.wait_for_selector('#who')
        pg.fill('#who', 'דנה'); pg.click('[data-act=pickme]'); pg.fill('#mail', 'dana@x.com'); pg.click('[data-act=next]')
        os.makedirs('tests/shots', exist_ok=True)
        for step in ['me', 'coaches', 'pools', 'team']:
            pg.click('[data-act=next]'); assert pg.locator('.q.missing').count() > 0, 'required not enforced'
            for k in pg.eval_on_selector_all('.scale button[data-v="4"]', 'e=>e.map(x=>x.dataset.k)'):
                pg.click(f'[data-act=rate][data-k={k}][data-v="4"]')
            if step == 'coaches': pg.click('[data-act=rate][data-k=coach_evgeny][data-v="9"]')
            if step == 'pools': pg.click('[data-act=camp][data-k=camp_nirdavid]')
            if step == 'team': pg.click('[data-act=social] >> nth=0'); pg.click('[data-act=vol] >> nth=0')
            pg.screenshot(path=f'tests/shots/{name}-{step}.png')
            pg.click('[data-act=next]')
        pg.click('[data-act=next]')  # awards intro
        for i in range(12):
            pg.click('[data-act=nominate] >> nth=%d' % (i % 5))
            if i == 0: pg.screenshot(path=f'tests/shots/{name}-award.png')
            pg.click('[data-act=next]')
        pg.click('[data-act=submit]'); pg.wait_for_selector('.check')
        pg.screenshot(path=f'tests/shots/{name}-done.png')
        a = pg.evaluate('window.GN.S.answers')
        assert a['coach_evgeny'] == 9 and a['camp_nirdavid'] is True and a['aw_golden'], a
        scroll = pg.evaluate('document.documentElement.scrollHeight') / h
        print(f'{name}: OK · done-screen height ×{scroll:.2f}')
        pg.click('[data-act=go-merch]'); pg.click('[data-act=cut] >> nth=0'); pg.click('[data-act=size][data-v=M]'); pg.click('[data-act=order]')
        pg.wait_for_selector('text=G-031'); pg.screenshot(path=f'tests/shots/{name}-merch.png')
    b.close()
srv.shutdown()
print('page errors:', errors or 'none'); sys.exit(1 if errors else 0)
