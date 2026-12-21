/* Lõi bước 10: đối chiếu sổ công nợ 131 (MISA, mẫu "Chi tiết công nợ phải thu chi tiết theo các khoản giảm trừ")
   với file Tổng hợp Shopee (kết quả bước 05a). Không phụ thuộc giao diện. */
(function (G) {
  'use strict';
  const num = v => { if (v == null || v === '') return 0; if (typeof v === 'number') return v; const s = String(v).replace(/[^\d,.\-]/g, '').replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.'); const n = parseFloat(s); return isNaN(n) ? 0 : n; };
  const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const ymOfLabel = s => { const m = String(s || '').match(/(\d{1,2})\s*\/\s*(\d{4})/); return m ? (+m[2]) * 100 + (+m[1]) : null; };
  const ymLabel = ym => 'Tháng ' + (ym % 100) + '/' + Math.floor(ym / 100);
  const ymOfDate = d => d.getFullYear() * 100 + d.getMonth() + 1;
  const prevYm = ym => (ym % 100 === 1 ? ym - 100 + 11 : ym - 1);
  const endOfYm = ym => new Date(Math.floor(ym / 100), ym % 100, 0, 23, 59, 59);
  const toDate = v => {
    if (v instanceof Date) return v;
    if (typeof v === 'number') return new Date(Math.round((v - 25569) * 864e5) + new Date().getTimezoneOffset() * 6e4);
    const m = String(v || '').match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/); if (m) return new Date(+m[3], +m[2] - 1, +m[1]);
    const k = String(v || '').match(/(\d{4})-(\d{2})-(\d{2})/); if (k) return new Date(+k[1], +k[2] - 1, +k[3]);
    return null;
  };
  const rowsOf = (XLSX, ws) => XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: null });

  /* ---------- file Tổng hợp Shopee (bước 05a) ---------- */
  function isTH(wb) { return wb.SheetNames.includes('DL_DoanhThu') && wb.SheetNames.includes('Tổng hợp'); }
  function parseTH(XLSX, wb) {
    const T = { shops: new Set(), month: {}, orders: {}, months: new Set() };
    const A = rowsOf(XLSX, wb.Sheets['Tổng hợp']);
    const hi = A.findIndex(r => r && r.includes('Shop') && r.includes('Tháng'));
    const H = (A[hi] || []).map(x => String(x || '').trim());
    const col = (pre, exact) => H.findIndex(h => exact ? h === pre : h.startsWith(pre));
    const C = { shop: col('Shop', 1), th: col('Tháng', 1), dt: col('Doanh thu', 1), cd: col('Phí cố định'), dv: col('Phí dịch vụ', 1), xl: col('Phí xử lý giao dịch'), hh: col('Phí hoa hồng TTLK'),
      psI: col('Phí Piship trên income'), psV: col('Phí Piship trên ví'), giao: col('Phí giao hàng không xuất hóa đơn'), qc: col('Phí khác - quảng cáo'), sbs: col('Phí khác - SBS'),
      trD: col('Trả hàng - sao kê doanh thu'), trC: col('Trả hàng - sao kê điều chỉnh'), dtk: col('Doanh thu khác'), btx: col('Sàn xuất đơn bồi thường'), r1: col('Rút tiền của tháng'), r2: col('Rút quét số dư') };
    const g = (r, k) => C[k] >= 0 ? num(r[C[k]]) : 0;
    for (let i = hi + 1; i < A.length; i++) {
      const r = A[i]; if (!r) continue; const shop = String(r[C.shop] || '').trim(); const ym = ymOfLabel(r[C.th]);
      if (!shop || !ym || /^(cộng|tổng)/i.test(shop)) continue;
      T.shops.add(shop); T.months.add(ym);
      (T.month[shop] = T.month[shop] || {})[ym] = { dt: g(r, 'dt'), tra: g(r, 'trD') + g(r, 'trC'), btx: g(r, 'btx'), dtk: g(r, 'dtk'),
        phiHD: g(r, 'cd') + g(r, 'dv') + g(r, 'xl') + g(r, 'hh') + g(r, 'psI') + g(r, 'psV'), phiKhac: g(r, 'giao') + g(r, 'qc') + g(r, 'sbs'), rut: g(r, 'r1') + g(r, 'r2') };
    }
    const O = (shop, id) => { const m = (T.orders[shop] = T.orders[shop] || {}); return m[id] = m[id] || { id, inc: 0, adj: 0, adjYm: null, comp: 0, compKind: '', fee: 0, ps: 0, pay: 0, incYm: null, hoan: 0 }; };
    { const D = rowsOf(XLSX, wb.Sheets['DL_DoanhThu']); const h = D.findIndex(r => r && r.includes('Mã đơn hàng')); const K = (D[h] || []).map(x => String(x || '').trim()); const k = n => K.indexOf(n);
      const c = { shop: k('Shop'), th: k('Tháng'), id: k('Mã đơn hàng'), pay: k('Tổng tiền đã thanh toán'), gia: k('Giá sản phẩm'), uu: k('Mã ưu đãi do Người Bán chịu'), hoan: k('Số tiền hoàn lại'), cd: k('Phí cố định'), dv: k('Phí Dịch Vụ'), xl: k('Phí xử lý giao dịch'), hh: k('Phí hoa hồng TTLK'), ps: k('Phí dịch vụ PiShip') };
      for (let i = h + 1; i < D.length; i++) { const r = D[i]; if (!r || !r[c.id] || !r[c.shop]) continue; const o = O(String(r[c.shop]).trim(), String(r[c.id]).trim());
        o.inc += num(r[c.gia]) + num(r[c.uu]) + num(r[c.hoan]); o.hoan += num(r[c.hoan]); o.fee += num(r[c.cd]) + num(r[c.dv]) + num(r[c.xl]) + num(r[c.hh]); o.ps += num(r[c.ps]); o.pay += num(r[c.pay]); o.incYm = ymOfLabel(r[c.th]); } }
    if (wb.Sheets['Đơn trả hàng']) { const D = rowsOf(XLSX, wb.Sheets['Đơn trả hàng']); const h = D.findIndex(r => r && r.includes('Mã đơn hàng') && r.includes('Nguồn')); const K = (D[h] || []).map(x => String(x || '').trim()); const k = n => K.indexOf(n);
      for (let i = h + 1; i < D.length; i++) { const r = D[i]; if (!r || r[k('Nguồn')] !== 'Sao kê điều chỉnh' || !r[k('Mã đơn hàng')]) continue; const o = O(String(r[k('Shop')]).trim(), String(r[k('Mã đơn hàng')]).trim()); o.adj += num(r[k('Số tiền hoàn lại')]); o.adjYm = ymOfLabel(r[k('Tháng')]); } }
    if (wb.Sheets['Đơn bồi thường']) { const D = rowsOf(XLSX, wb.Sheets['Đơn bồi thường']); const h = D.findIndex(r => r && r.includes('Mã đơn hàng') && r.includes('Số tiền bồi thường')); const K = (D[h] || []).map(x => String(x || '').trim()); const k = n => K.indexOf(n);
      for (let i = h + 1; i < D.length; i++) { const r = D[i]; if (!r || !r[k('Mã đơn hàng')] || !r[k('Shop')]) continue; const o = O(String(r[k('Shop')]).trim(), String(r[k('Mã đơn hàng')]).trim()); o.comp += num(r[k('Số tiền bồi thường')]); o.compKind = String(r[k('Phân loại')] || ''); o.compYm = ymOfLabel(r[k('Tháng')]); } }
    T.lastYm = Math.max(...T.months); T.firstYm = Math.min(...T.months);
    return T;
  }

  /* ---------- sổ công nợ 131 MISA ---------- */
  function isLedger(XLSX, wb) { const A = rowsOf(XLSX, wb.Sheets[wb.SheetNames[0]]); return A.slice(0, 6).some(r => r && /CHI TIẾT CÔNG NỢ PHẢI THU/i.test(String(r[0] || ''))); }
  function parseLedger(XLSX, wb, fname) {
    const A = rowsOf(XLSX, wb.Sheets[wb.SheetNames[0]]);
    const branch = (A.slice(0, 4).map(r => String((r && r[0]) || '')).find(s => /Chi nhánh/i.test(s)) || '').replace(/,.*$/, '').replace(/^Chi nhánh:\s*/i, '');
    const hi = A.findIndex(r => r && r.includes('Ngày hạch toán') && r.includes('Số chứng từ'));
    const H = (A[hi] || []).map(x => String(x || '').trim()); const k = n => H.indexOf(n);
    const c = { d: k('Ngày hạch toán'), ct: k('Số chứng từ'), dg: k('Diễn giải'), pt: k('Số phải thu'), tl: k('Trả lại/Giảm giá'), ck: k('CK thanh toán/Giảm trừ khác'), dt: k('Số đã thu'), du: k('Số dư') };
    const cust = []; let cur = null;
    for (let i = hi + 1; i < A.length; i++) {
      const r = A[i]; if (!r) continue; const a0 = String(r[0] == null ? '' : r[0]);
      const mm = a0.normalize('NFC').match(/^Tên khách hàng:\s*(.+)$/i); if (mm) { cur = { name: mm[1].trim(), branch, file: fname, rows: [], open: 0 }; cust.push(cur); continue; }
      if (!cur) continue;
      const dg = String(r[c.dg] || '');
      if (/so du dau/.test(plain(dg)) || /so du dau/.test(plain(a0))) { cur.open = num(r[c.du]) || (num(r[c.pt]) - num(r[c.dt])); continue; }
      const d = toDate(r[c.d]); if (!d || !r[c.ct]) continue;
      cur.rows.push({ d, ct: String(r[c.ct]).trim(), dg, no: num(r[c.pt]), tl: num(r[c.tl]), ck: num(r[c.ck]), thu: num(r[c.dt]), amt: num(r[c.pt]) - num(r[c.tl]) - num(r[c.ck]) - num(r[c.dt]) });
    }
    return cust;
  }
  const SHOP_STOP = new Set(['nvu', 'nvhcm', 'nvcn1', 'nvcn2', 'nvsg', 'shopee', 'nguyen', 'vu']);
  function guessShop(custName, shops) {
    const p = plain(custName).replace(/[^a-z0-9 ]/g, ' ');
    let best = null, bs = 0, tie = false;
    for (const s of shops) {
      const toks = plain(s).split(/[_\s]+/).filter(t => t && !SHOP_STOP.has(t)); if (!toks.length) continue;
      const hit = toks.filter(t => new RegExp('(^| )' + t + '( |$)').test(p)).length; const sc = hit / toks.length + hit * 0.01;
      if (hit && sc > bs) { best = s; bs = sc; tie = false; } else if (hit && sc === bs) tie = true;
    }
    return bs >= 0.99 && !tie ? best : (bs > 0 && !tie ? best : '');
  }

  /* ---------- đối chiếu một khách hàng (shop) ---------- */
  const ID_RE = /[0-9A-Z]{14,16}/g;
  function findIds(text, known) {
    const out = []; const t = String(text || '').toUpperCase(); let m;
    ID_RE.lastIndex = 0;
    while ((m = ID_RE.exec(t))) { const tok = m[0]; for (let o = 0; o + 14 <= tok.length; o++) { const c = tok.substr(o, 14); if (/^\d{6}[0-9A-Z]{8}$/.test(c) && (known.has(c) || (tok.length === 14))) { if (!out.includes(c)) out.push(c); break; } } }
    return out;
  }
  function classify(r, known) {
    const ct = r.ct.toUpperCase(), dg = r.dg, pd = plain(dg);
    if (/^BTL/.test(ct)) return { t: 'BTL', ids: findIds(dg, known) };
    if (/^BH/.test(ct)) { const own = ct.slice(2); const ids = (/^\d{6}[0-9A-Z]{8}$/.test(own)) ? [own] : findIds(dg, known); return { t: 'BH', ids }; }
    if (/^(NTTK|NTTM|PT|NT|BC)/.test(ct)) { const ids = findIds(dg, known).filter(x => known.has(x)); return { t: ids.length ? 'THU_DON' : 'THU', ids }; }
    if (/bu tru/.test(pd)) return { t: 'BUTRU', ids: [] };
    if (/chuyen cong no/.test(pd)) return { t: 'CHUYEN', ids: findIds(dg, known) };
    if (/boi thuong|doanh thu khac/.test(pd) && r.amt > 0) return { t: 'BT711', ids: findIds(dg, known) };
    if (r.amt < 0 && /\bphi\b/.test(pd)) return { t: 'PHI_KHAC', ids: [] };
    return { t: 'KHAC', ids: findIds(dg, known).filter(x => known.has(x)) };
  }
  function feeYm(r) { const m = plain(r.dg).match(/thang\s*(\d{1,2})\s*\/\s*(\d{4})/); return m ? (+m[2]) * 100 + (+m[1]) : prevYm(ymOfDate(r.d)); }

  function reconcile(cust, shop, T) {
    const last = T.lastYm, lastEnd = endOfYm(last), months = [...T.months].sort((a, b) => a - b);
    const TO = T.orders[shop] || {}; const TM = T.month[shop] || {};
    const known = new Set(Object.keys(TO));
    for (const r of cust.rows) { const ct = r.ct.toUpperCase(); if (/^BH\d{6}[0-9A-Z]{8}$/.test(ct)) known.add(ct.slice(2)); }
    const L = cust.rows.map(r => Object.assign({}, r, classify(r, known)));
    // --- theo đơn ---
    const O = {}; const ord = id => O[id] = O[id] || { id, bh: 0, bhD: null, btl: 0, btlCt: [], chuyen: 0, bt: 0, thu: 0, cts: [], late: false };
    const unBTL = [];
    for (const r of L) {
      if (r.t === 'BH' && r.ids.length) { const o = ord(r.ids[0]); o.bh += r.amt; o.bhD = r.d; o.cts.push(r.ct); if (r.d > lastEnd) o.late = true; }
      else if (r.t === 'BTL') { if (r.ids.length) { const o = ord(r.ids[0]); o.btl += r.amt; o.btlCt.push(r.ct); o.cts.push(r.ct); if (r.d > lastEnd) o.late = true; } else unBTL.push(r); }
      else if (r.t === 'BT711' && r.ids.length) { const o = ord(r.ids[0]); o.bt += r.amt; o.cts.push(r.ct); }
      else if (r.t === 'THU_DON') { const o = ord(r.ids[0]); o.thu += r.amt; o.cts.push(r.ct); }
      else if (r.t === 'CHUYEN' && r.ids.length) {
        const ids = r.ids; const want = ids.map(id => TO[id] ? TO[id].inc + TO[id].adj + TO[id].comp : 0); const sw = want.reduce((a, b) => a + b, 0);
        ids.forEach((id, j) => { const o = ord(id); o.chuyen += (Math.abs(sw - r.amt) <= 1 || sw) ? (sw ? r.amt * want[j] / sw : r.amt / ids.length) : r.amt / ids.length; o.cts.push(r.ct); });
      }
    }
    // 711 ghi gộp theo tháng (không có mã đơn): ghép cho các đơn bồi thường một phần của tháng đó
    { const pool = {}; for (const r of L) if (r.t === 'BT711' && !r.ids.length) { const ym = ymOfDate(r.d); (pool[ym] = pool[ym] || { amt: 0, cts: [] }).amt += r.amt; pool[ym].cts.push(r.ct); }
      for (const id in TO) { const t = TO[id]; if (!t.comp || /100/.test(t.compKind) || !t.compYm) continue; const p = pool[t.compYm]; if (!p || p.amt < t.comp - 1) continue; const o = ord(id); if (o.bt) continue; o.bt += t.comp; p.amt -= t.comp; o.cts.push(p.cts.join('+') + ' (711 gộp tháng)'); } }
    const thNet = id => { const t = TO[id]; return t ? t.inc + t.adj + t.comp : 0; };
    const ret = id => { const t = TO[id]; return !!t && (t.adj !== 0 || t.hoan !== 0); };
    // ghép BTL chưa có mã đơn
    const leftBTL = [];
    for (const b of unBTL) {
      const cand = Object.values(O).filter(o => o.bh > 0 && !o.btl && ret(o.id));
      let hit = cand.filter(o => Math.abs(o.bh + b.amt) <= 1);
      if (hit.length !== 1) hit = cand.filter(o => Math.abs(o.bh - thNet(o.id) + b.amt) <= 1);
      if (hit.length !== 1) hit = cand.filter(o => TO[o.id].adj && -b.amt <= o.bh + 1 && -b.amt >= -TO[o.id].adj * 0.9);
      if (hit.length === 1) { const o = hit[0]; o.btl += b.amt; o.btlCt.push(b.ct + ' (ghép theo số tiền)'); o.cts.push(b.ct); if (b.d > lastEnd) o.late = true; }
      else leftBTL.push(b);
    }
    const ids = new Set([...Object.keys(TO), ...Object.keys(O)]);
    const rows = [];
    for (const id of ids) {
      const t = TO[id] || null, o = O[id] || { bh: 0, btl: 0, chuyen: 0, bt: 0, thu: 0, cts: [], btlCt: [] };
      const fht = thNet(id), so = o.bh + o.btl + o.chuyen + o.bt + o.thu, d = so - fht;
      if (Math.abs(d) <= 1) continue;
      let cat, fix;
      const orderYm = 200000 + (+id.slice(0, 2)) * 100 + (+id.slice(2, 4));
      if (t && ret(id) && Math.abs(so) <= 1 && t.fee && Math.abs(d - t.fee) <= 1) { cat = '0. Đúng – chênh là phí của đơn trả (Shopee không xuất hóa đơn phí)'; fix = 'Không cần sửa'; }
      else if (t && t.adj && o.bh && o.btl && Math.abs(d) <= Math.abs(t.fee) + 1) { cat = '0. Đúng – trả 1 phần, chênh nằm ở phí'; fix = 'Không cần sửa (phần phí được hoàn của đơn trả 1 phần)'; }
      else if (!t || (!t.inc && !t.adj && !t.comp)) {
        if (orderYm > last || (o.bhD && o.bhD > lastEnd && orderYm >= last)) { cat = '1. Sau kỳ – income chưa có (tháng chưa chốt)'; fix = 'Lệch thời điểm, không cần sửa'; }
        else if (orderYm === last || (o.bhD && ymOfDate(o.bhD) === last)) { cat = '1. Hóa đơn cuối tháng, đơn chưa có trên income tháng này'; fix = 'Lệch thời điểm: kiểm tra lại khi có income tháng sau'; }
        else { cat = '4. Có trên sổ, không có trên income'; fix = 'Kiểm tra đơn thuộc shop nào / có xuất nhầm đối tượng không'; }
      }
      else if (Math.abs(so) <= 1 && !o.cts.length) { cat = '2. Có trên income, sổ chưa có hóa đơn'; fix = 'Xuất hóa đơn hoặc chuyển công nợ về đúng đối tượng'; }
      else if (ret(id) && o.bh > 0 && !o.btl && t.adj) { cat = '3. Shopee đã hoàn (sao kê điều chỉnh), sổ chưa lập BTL'; fix = 'Lập BTL cho đơn trả (trả toàn bộ: bằng hóa đơn)'; }
      else if (t.comp && Math.abs(d + t.comp) <= 1) { cat = '5. Bồi thường chưa ghi'; fix = /100/.test(t.compKind) ? 'Lập phiếu bán hàng bồi thường (sàn xuất đơn)' : 'Ghi 711 bồi thường một phần'; }
      else { cat = '6. Lệch số tiền'; fix = 'Kiểm tra hóa đơn / BTL của đơn'; }
      rows.push({ cat, id, incYm: t && t.incYm ? ymLabel(t.incYm) : '', inc: t ? t.inc : 0, adj: t ? t.adj : 0, comp: t ? t.comp : 0, fee: t ? t.fee : 0, fht, bh: o.bh, bhD: o.bhD, btl: o.btl, btlCt: o.btlCt.join(', '), chuyen: o.chuyen, bt: o.bt, thu: o.thu, so, d, cts: Array.from(new Set(o.cts)).join(', '), late: !!o.late, fix });
    }
    rows.sort((a, b) => a.cat.localeCompare(b.cat) || a.id.localeCompare(b.id));
    // --- theo tháng ---
    const refundFee = {};
    for (const id in TO) { const t = TO[id]; if (!t.adj || !t.fee || !t.adjYm) continue; const share = t.pay ? Math.min(1, Math.abs(t.adj) / Math.abs(t.pay)) : 1; refundFee[t.adjYm] = (refundFee[t.adjYm] || 0) - Math.round(t.fee * (share > 0.98 ? 1 : share)); }
    const S = {}; const sm = ym => S[ym] = S[ym] || { dt: 0, butru: 0, phiKhac: 0, bt: 0, thu: 0, khac: 0, cts: { butru: [], khac: [] } };
    const after = []; let before = 0;
    for (const r of L) {
      const ymD = ymOfDate(r.d);
      if (r.t === 'BUTRU') { const fy = feeYm(r); if (fy <= last) { const s = sm(fy); s.butru += r.amt; s.cts.butru.push(r.ct); if (fy < T.firstYm) before += r.amt; } else after.push(r); continue; }
      if (ymD > last) { after.push(r); continue; }
      if (ymD < T.firstYm) before += r.amt;
      const s = sm(ymD);
      if (r.t === 'BH' || r.t === 'BTL' || r.t === 'CHUYEN') s.dt += r.amt;
      else if (r.t === 'THU' || r.t === 'THU_DON') s.thu += r.amt;
      else if (r.t === 'BT711') s.bt += r.amt;
      else if (r.t === 'PHI_KHAC') s.phiKhac += r.amt;
      else { s.khac += r.amt; s.cts.khac.push(r.ct + ' ' + Math.round(r.amt).toLocaleString('vi-VN')); }
    }
    const mrows = []; let cum = cust.open || 0, cumF = 0;
    for (const ym of months) {
      const f = TM[ym] || { dt: 0, tra: 0, btx: 0, dtk: 0, phiHD: 0, phiKhac: 0, rut: 0 }; const s = S[ym] || sm(ym);
      const hoan = refundFee[ym] || 0;
      const row = { ym, fDt: f.dt + f.tra + f.btx, sDt: s.dt, fPhi: f.phiHD, hoan, sPhi: s.butru, butruCt: s.cts.butru.join(', '), fPk: f.phiKhac, sPk: s.phiKhac, fDtk: f.dtk, sBt: s.bt, fRut: f.rut, sThu: s.thu, sKhac: s.khac, khacCt: s.cts.khac.join('; ') };
      row.fTot = row.fDt + row.fPhi + row.fPk + row.fDtk + row.fRut; row.sTot = row.sDt + row.sPhi + row.sPk + row.sBt + row.sThu + row.sKhac;
      cum += row.sTot; cumF += row.fTot; row.cumS = cum; row.cumF = cumF; mrows.push(row);
    }
    const afterSum = after.reduce((a, r) => a + r.amt, 0);
    const inPer = id => !!TO[id] || !!(O[id] && O[id].bhD && O[id].bhD <= lastEnd);
    const fixAfter = after.filter(r => r.t !== 'BUTRU' && r.ids && r.ids.length && inPer(r.ids[0]));
    const fixAfterSum = fixAfter.reduce((a, r) => a + r.amt, 0);
    mrows.splice(0, mrows.length, ...mrows.filter(m => [m.fDt, m.sDt, m.fPhi, m.sPhi, m.fPk, m.sPk, m.fDtk, m.sBt, m.fRut, m.sThu, m.sKhac].some(v => Math.abs(v) > 0.5)));
    const catSum = {}; rows.forEach(r => { const c = catSum[r.cat] = catSum[r.cat] || { n: 0, d: 0 }; c.n++; c.d += r.d; });
    const endS = mrows.length ? mrows[mrows.length - 1].cumS : 0, endF = mrows.length ? mrows[mrows.length - 1].cumF : 0;
    return { cust, shop, last, rows, mrows, leftBTL, after, afterSum, fixAfter, fixAfterSum, catSum, endS, endF, before, open: cust.open || 0 };
  }

  G.CN131 = { parseTH, parseLedger, isTH, isLedger, guessShop, reconcile, ymLabel, num };
})(typeof window !== 'undefined' ? window : globalThis);
