"""Chạy "Kiểm tra" + "Chạy cả tháng" của trang Công việc LAMI trên một bản sao thư mục DỮ LIỆU LAMI.

python3 run_lami.py <thư mục site> <thư mục DỮ LIỆU LAMI> <thư mục ra> [--only 01,03,04,05,06] [--check-only] [--month 2026-12]
- Trang site lấy từ git clone https://github.com/lamiyennhi2004/CongviecLami
- Thư viện xlsx/exceljs: lấy ở <site>/tools/libs (có sẵn trong repo) (trang gọi cdnjs, script này trả file cục bộ)
- Kết quả: <ra>/kiem_tra.txt, <ra>/nhat_ky.txt và mọi file mới/đổi trong thư mục KET_QUA hay thư mục bước, giữ nguyên đường dẫn tương đối.
"""
import asyncio, http.server, threading, os, sys, base64, json, functools
from playwright.async_api import async_playwright

site, data, out = map(os.path.abspath, sys.argv[1:4])
args = sys.argv[4:]
only = args[args.index('--only') + 1].split(',') if '--only' in args else ['01', '03', '04', '05', '06']
check_only = '--check-only' in args
month = args[args.index('--month') + 1] if '--month' in args else None  # tháng làm việc YYYY-MM (dữ liệu = tháng trước)
libs = os.path.join(site, 'tools', 'libs') if os.path.isdir(os.path.join(site, 'tools', 'libs')) else os.path.join(os.path.dirname(site), 'libs')
root = os.path.dirname(site)
os.makedirs(out, exist_ok=True)

class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory='/'))
threading.Thread(target=srv.serve_forever, daemon=True).start()
base = f'http://127.0.0.1:{srv.server_address[1]}'
files = []
for dp, _, fs in os.walk(data):
    rel = os.path.relpath(dp, data)
    if rel.split(os.sep)[0] in ('Lưu trữ',): continue
    for f in fs:
        if f.lower().endswith('.xlsx') and not f.startswith('~$'): files.append(os.path.normpath(os.path.join(rel, f)))

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await b.new_context(viewport={'width': 1366, 'height': 900}, accept_downloads=True)
        await ctx.route('**/cdnjs.cloudflare.com/ajax/libs/xlsx/**', lambda r: r.fulfill(path=os.path.join(libs, 'xlsx.js'), content_type='application/javascript'))
        await ctx.route('**/cdnjs.cloudflare.com/ajax/libs/exceljs/**', lambda r: r.fulfill(path=os.path.join(libs, 'exceljs.js'), content_type='application/javascript'))
        errs = []
        pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(base + site + '/index.html'); await pg.wait_for_timeout(800)
        if month: await pg.evaluate("m => LAMI.setSetting && LAMI.setSetting('month', m)", month)
        before = await pg.evaluate("""async ({files, data}) => {
          const o = await navigator.storage.getDirectory();
          for await (const [n] of o.entries()) await o.removeEntry(n, { recursive: true });
          const top = await o.getDirectoryHandle(data.split('/').pop(), { create: true });
          for (const path of files) { let d = top; const ps = path.split('/');
            for (const q of ps.slice(0, -1)) d = await d.getDirectoryHandle(q, { create: true });
            const buf = await (await fetch(data.split('/').map(encodeURIComponent).join('/') + '/' + ps.map(encodeURIComponent).join('/'))).arrayBuffer();
            const w = await (await d.getFileHandle(ps.at(-1), { create: true })).createWritable(); await w.write(buf); await w.close(); }
          await LAMI.saveDir(top); return true; }""", {'files': files, 'data': data})
        await pg.goto(base + site + '/index.html#chay-thang'); await pg.wait_for_timeout(800)
        await pg.click('#ctCheck')
        await pg.wait_for_function("!document.getElementById('ctCheck').disabled && document.getElementById('ctTb').innerText.includes('Bước')", timeout=300000)
        check = await pg.inner_text('#ctTb'); open(os.path.join(out, 'kiem_tra.txt'), 'w').write(check); print(check, flush=True)
        if not check_only:
            await pg.check('#ctForce'); await pg.wait_for_timeout(200)
            for el in await pg.query_selector_all('.ctPick'):
                c = await el.get_attribute('data-c')
                if await el.is_disabled(): continue
                await (el.check() if c in only else el.uncheck())
            await pg.click('#ctRun')
            await pg.wait_for_function("document.getElementById('ctLog').textContent.includes('Xong.')", timeout=3600000, polling=2000)
            log = await pg.inner_text('#ctLog'); open(os.path.join(out, 'nhat_ky.txt'), 'w').write(log); print(log, flush=True)
            # lấy ra các file mới hoặc đã đổi (so với bản chép vào)
            got = await pg.evaluate("""async (orig) => { const r = await LAMI.getDir(); const res = []; const set = new Set(orig);
              async function w(d, p) { for await (const [n, e] of d.entries()) { const q = p ? p + '/' + n : n;
                if (e.kind === 'directory') await w(e, q);
                else if (!set.has(q)) { const f = await e.getFile(); const b = new Uint8Array(await f.arrayBuffer()); let s = ''; for (let i = 0; i < b.length; i += 32768) s += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); res.push([q, btoa(s)]); } } }
              await w(r, ''); return res; }""", [f.replace(os.sep, '/') for f in files])
            for q, b64 in got:
                dst = os.path.join(out, 'files', q); os.makedirs(os.path.dirname(dst), exist_ok=True)
                open(dst, 'wb').write(base64.b64decode(b64)); print('ra:', q)
        print('lỗi trang:', errs)
        await b.close()
asyncio.run(main())
