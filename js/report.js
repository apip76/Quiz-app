/* report.js — Laporan, grafik 3D, cetak soal, data siswa (menempel pada index.html) */
const RPT = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const cfg = () => { const c = ld('rptCfg', { school: '', head: '', headNip: '', teacher: '', teacherNip: '' }); try { const p = ACC.profile(); if (p) { c.school = p.school; c.teacher = p.teacher; c.teacherNip = p.nip; } } catch (e) { } return c; };
  const roster = () => ld('rptRoster', []);
  const PAL = ['#2563eb', '#16a34a', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
  const TYPES = [['PG', 'Pilihan Ganda', 'bar'], ['PM', 'PG Majemuk', 'funnel'], ['BS', 'Benar / Salah', 'donut'], ['MJ', 'Menjodohkan', 'rose'], ['AN', 'Isian Singkat (Anagram)', 'pie'], ['UR', 'Uraian', 'ur']];
  const sigDate = () => { const c = cfg(); return (c.place || '........................') + ', ' + (c.date ? new Date(c.date + 'T00:00:00').toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : today()); };
  const kop = sub => { const c = cfg(), im = u => u ? `<img src="${u}" style="height:76px;width:76px;object-fit:contain">` : '<div style="width:76px"></div>'; return `<div class="kop" style="display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:4px double #111;padding-bottom:8px;margin-bottom:10px">${im(c.logoL)}<div style="flex:1;text-align:center;line-height:1.35"><div style="font-size:19px;font-weight:800;letter-spacing:.5px;text-transform:uppercase">${esc(c.school) || 'NAMA SEKOLAH'}</div><div style="font-size:12px;margin-top:3px">${sub}</div></div>${im(c.logoR)}</div>`; };
  const today = () => new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });

  /* ---------- statistik ---------- */
  const qual = r => r >= 80 ? 'Sangat Mudah' : r >= 60 ? 'Baik' : r >= 40 ? 'Cukup' : r >= 20 ? 'Sulit' : 'Sangat Sulit';
  function qStats(quiz, res) {
    return (quiz.questions || []).map((q, i) => {
      let ok = 0, at = 0;
      res.forEach(r => { if (r.perQuestion && r.perQuestion[i] !== undefined) { at++; if (r.perQuestion[i]) ok++; } });
      return { i, q, ok, at, rate: at ? Math.round(ok / at * 100) : null };
    });
  }
  function panels(type, qa) {
    const L = qa.filter(x => x.q.type === type);
    const ok = L.reduce((a, x) => a + x.ok, 0), at = L.reduce((a, x) => a + x.at, 0);
    const diff = ['mudah', 'sedang', 'sulit'].map((d, k) => ({ l: d, v: L.filter(x => (x.q.difficulty || 'sedang') === d).length, c: ['#16a34a', '#f59e0b', '#ef4444'][k] }));
    const qn = ['Sangat Mudah', 'Baik', 'Cukup', 'Sulit', 'Sangat Sulit'];
    const ql = qn.map((n, k) => ({ l: n, v: L.filter(x => x.rate !== null && qual(x.rate) === n).length, c: ['#16a34a', '#2563eb', '#f59e0b', '#f97316', '#ef4444'][k] }));
    const bab = {}; L.forEach(x => { const b = x.q.bab || '-'; bab[b] = (bab[b] || 0) + x.ok; });
    const bl = Object.entries(bab).slice(0, 6).map(([l, v], k) => ({ l, v, c: PAL[k] }));
    return { n: L.length, ok, at, list: [
      ['Jawaban Benar vs Salah', [{ l: 'Benar', v: ok, c: '#16a34a' }, { l: 'Salah', v: at - ok, c: '#ef4444' }]],
      ['Sebaran Tingkat Kesulitan', diff], ['Kualitas Soal (% benar)', ql], ['Jawaban Benar per Bab', bl]] };
  }

  /* ---------- grafik 3D (SVG) ---------- */
  const shade = (h, f) => '#' + [1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(h.substr(i, 2), 16) * f))).toString(16).padStart(2, '0')).join('');
  const legend = (items, s) => items.reduce((a, it, k) => a + `<rect x="215" y="${55 + k * 19}" width="9" height="9" fill="${it.c}"/><text x="229" y="${63 + k * 19}" font-size="9" fill="#334155">${esc(it.l.length > 14 ? it.l.slice(0, 13) + '…' : it.l)}: <tspan font-weight="700">${it.v}</tspan></text>`, s);
  function rose(items, s) {
    const cx = 105, cy = 105, R = 80, k = Math.PI * 2 / items.length, mx = Math.max(...items.map(i => i.v), 1);
    const sl = items.map((it, n) => { const a0 = -Math.PI / 2 + n * k; return { it, r: R * Math.sqrt(Math.max(it.v, mx * .03) / mx), a0, a1: a0 + Math.min(k, 2 * Math.PI - .001) }; });
    const P = (r, a, dy) => `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + dy + r * .56 * Math.sin(a)).toFixed(1)}`;
    const path = (t, dy) => `M${cx},${cy + dy} L${P(t.r, t.a0, dy)} A${t.r.toFixed(1)},${(t.r * .56).toFixed(1)} 0 ${t.a1 - t.a0 > Math.PI ? 1 : 0} 1 ${P(t.r, t.a1, dy)} Z`;
    for (let d = 14; d >= 2; d -= 2) sl.forEach(t => { s += `<path d="${path(t, d)}" fill="${shade(t.it.c, .62)}"/>`; });
    sl.forEach(t => { s += `<path d="${path(t, 0)}" fill="${t.it.c}" stroke="#fff" stroke-width="1"/>`; });
    sl.filter(t => t.it.v > 0).forEach(t => { const m = (t.a0 + t.a1) / 2; s += `<text x="${(cx + t.r * .6 * Math.cos(m)).toFixed(1)}" y="${(cy + t.r * .34 * Math.sin(m) + 3).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${t.it.v}</text>`; });
    return legend(items, s) + '</svg>';
  }
  function funnel(items, s) {
    items = [...items].sort((a, b) => b.v - a.v);
    const n = items.length, mx = Math.max(...items.map(i => i.v), 1), h = Math.min(38, 150 / n), cx = 110, w = i => Math.max(16, 180 * items[i].v / mx);
    items.forEach((it, k) => {
      const w0 = w(k), w1 = k < n - 1 ? w(k + 1) : w0 * .7, y = 40 + k * (h + 3), p = dy => `${cx - w0 / 2},${y + dy} ${cx + w0 / 2},${y + dy} ${cx + w1 / 2},${y + h + dy} ${cx - w1 / 2},${y + h + dy}`;
      s += `<polygon points="${p(7)}" fill="${shade(it.c, .62)}"/><polygon points="${p(0)}" fill="${it.c}" stroke="#fff"/><text x="${cx}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${it.v}</text>`;
    });
    return legend(items, s) + '</svg>';
  }
  function chart3D(shape, items, title) {
    const W = 330, H = 210, tot = items.reduce((a, b) => a + b.v, 0);
    let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;font-family:Arial,sans-serif"><text x="${W / 2}" y="14" text-anchor="middle" font-size="11" font-weight="700" fill="#1e293b">${esc(title)}</text>`;
    if (!tot) return s + `<text x="${W / 2}" y="110" text-anchor="middle" font-size="11" fill="#94a3b8">Belum ada data</text></svg>`;
    if (shape === 'rose') return rose(items, s);
    if (shape === 'funnel') return funnel(items, s);
    if (shape === 'bar') {
      const n = items.length, gw = 290 / n, bw = Math.min(38, gw * .6), mx = Math.max(...items.map(i => i.v), 1), base = 165, dx = 8, dy = 6;
      for (let k = 0; k <= 4; k++) s += `<line x1="25" x2="${W - 10}" y1="${base - k * 28}" y2="${base - k * 28}" stroke="#e2e8f0"/>`;
      items.forEach((it, k) => {
        const h = Math.max(2, it.v / mx * 112), x = 30 + k * gw + (gw - bw) / 2, y = base - h;
        s += `<polygon points="${x + bw},${y} ${x + bw + dx},${y - dy} ${x + bw + dx},${base - dy} ${x + bw},${base}" fill="${shade(it.c, .7)}"/>` +
          `<polygon points="${x},${y} ${x + dx},${y - dy} ${x + bw + dx},${y - dy} ${x + bw},${y}" fill="${shade(it.c, 1.2)}"/>` +
          `<rect x="${x}" y="${y}" width="${bw}" height="${h}" fill="${it.c}"/>` +
          `<text x="${x + bw / 2 + 3}" y="${y - dy - 3}" text-anchor="middle" font-size="10" font-weight="700" fill="#334155">${it.v}</text>` +
          `<text x="${x + bw / 2}" y="${base + 14}" text-anchor="middle" font-size="8.5" fill="#475569">${esc(it.l.length > 11 ? it.l.slice(0, 10) + '…' : it.l)}</text>`;
      });
      return s + '</svg>';
    }
    const cx = 100, cy = 100, rx = 78, ry = 44, dep = 16, ir = shape === 'donut' ? .55 : 0;
    let a = -Math.PI / 2; const sl = [];
    items.filter(i => i.v > 0).forEach(it => { const a1 = a + Math.min(it.v / tot, .996) * 2 * Math.PI; sl.push({ ...it, a0: a, a1 }); a = a1; });
    const P = (r1, r2, an, dy) => `${(cx + r1 * Math.cos(an)).toFixed(2)},${(cy + dy + r2 * Math.sin(an)).toFixed(2)}`;
    const path = (t, dy) => {
      const big = t.a1 - t.a0 > Math.PI ? 1 : 0;
      let d = `M${P(rx * ir, ry * ir, t.a0, dy)} L${P(rx, ry, t.a0, dy)} A${rx},${ry} 0 ${big} 1 ${P(rx, ry, t.a1, dy)} `;
      d += ir ? `L${P(rx * ir, ry * ir, t.a1, dy)} A${rx * ir},${ry * ir} 0 ${big} 0 ${P(rx * ir, ry * ir, t.a0, dy)} Z` : 'Z';
      return d;
    };
    for (let d = dep; d >= 2; d -= 2) sl.forEach(t => { s += `<path d="${path(t, d)}" fill="${shade(t.c, .62)}"/>`; });
    sl.forEach(t => { s += `<path d="${path(t, 0)}" fill="${t.c}" stroke="#fff" stroke-width="1"/>`; });
    sl.forEach(t => { const m = (t.a0 + t.a1) / 2; if (t.v / tot >= .07) s += `<text x="${(cx + rx * (ir ? (1 + ir) / 2 : .6) * Math.cos(m)).toFixed(1)}" y="${(cy + ry * (ir ? (1 + ir) / 2 : .6) * Math.sin(m) + 3).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${Math.round(t.v / tot * 100)}%</text>`; });
    items.forEach((it, k) => { s += `<rect x="200" y="${55 + k * 19}" width="9" height="9" fill="${it.c}"/><text x="214" y="${63 + k * 19}" font-size="9" fill="#334155">${esc(it.l.length > 14 ? it.l.slice(0, 13) + '…' : it.l)}: <tspan font-weight="700">${it.v}</tspan></text>`; });
    return s + '</svg>';
  }
  function chartsHTML(quiz, res) {
    const qa = qStats(quiz, res); let h = '';
    TYPES.forEach(([t, name, shape]) => {
      if (shape === 'ur') { h += urSection(quiz, res); return; }
      const p = panels(t, qa); if (!p.n) return;
      h += `<section class="rp-sec"><h3>${name} — ${p.n} soal${p.at ? `, ${Math.round(p.ok / p.at * 100)}% benar` : ''}</h3><div class="rp-grid">` +
        p.list.map(([ti, it]) => `<div class="rp-card">${chart3D(shape, it, ti)}</div>`).join('') + '</div></section>';
    });
    return h;
  }
  const CSS = `.rp-sec{margin:14px 0;break-inside:avoid}.rp-sec h3{background:#166534;color:#fff;font-size:13px;padding:6px 10px;border-radius:6px;margin:0 0 8px}.rp-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}.rp-card{border:1px solid #cbd5e1;border-radius:8px;padding:6px;background:#fff}`;
  function renderCharts(quiz, res) {
    let box = $('rpt-charts');
    if (!box) { box = document.createElement('div'); box.id = 'rpt-charts'; $('an-box').appendChild(box); const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); }
    box.innerHTML = `<h4 class="text-sm font-extrabold text-slate-800 mb-2">📈 Grafik 3D per Jenis Soal</h4>` + chartsHTML(quiz, res);
  }

  /* ---------- blok tanda tangan & laporan PDF ---------- */
  function sigHTML() {
    const c = cfg();
    const b = (role, nm, nip) => `<div style="width:44%;text-align:center"><div>${role}</div><div style="height:70px"></div><div style="font-weight:700;text-decoration:underline">${esc(nm) || '(................................)'}</div><div>NIP. ${esc(nip) || '.............................'}</div></div>`;
    return `<div style="margin-top:28px;break-inside:avoid;font-size:12px"><div style="text-align:right;margin-bottom:6px">${sigDate()}</div><div style="display:flex;justify-content:space-between">${b('Mengetahui,<br>Kepala Sekolah', c.head, c.headNip)}${b('<br>Guru Mata Pelajaran', c.teacher, c.teacherNip)}</div></div>`;
  }
  function openPrint(html, title) {
    const w = window.open('', '_blank');
    if (!w) { toast('Pop-up diblokir. Izinkan pop-up lalu ulangi.', 'warn'); return; }
    w.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;font-size:12px;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}table{width:100%;border-collapse:collapse;margin:6px 0}th,td{border:1px solid #64748b;padding:4px 6px;text-align:left}th{background:#dcfce7}.kop{text-align:center;border-bottom:3px double #000;padding-bottom:6px;margin-bottom:10px}${CSS}</style></head><body>${html}<script>addEventListener('load',()=>setTimeout(()=>print(),300))<\/script></body></html>`);
    w.document.close();
  }
  function pdf() {
    const quiz = analQuizData, res = analResults; if (!quiz || !res.length) { toast('Pilih kuis yang sudah ada hasilnya!', 'warn'); return; }
    const c = cfg(), kkm = quiz.kkm || 75, sc = res.map(r => r.score || 0), n = res.length;
    const avg = Math.round(sc.reduce((a, b) => a + b, 0) / n), lulus = sc.filter(s => s >= kkm).length;
    const qa = qStats(quiz, res), sorted = [...res].sort((a, b) => (b.score || 0) - (a.score || 0));
    let h = `${kop('LAPORAN HASIL & ANALISIS PENILAIAN')}` +
      `<table><tr><td width="22%">Judul Kuis</td><td>${esc(quiz.title)}</td><td width="18%">Mata Pelajaran</td><td>${esc(quiz.subject)}</td></tr><tr><td>Kelas</td><td>${esc(quiz.target)}</td><td>KKM</td><td>${kkm}</td></tr>` +
      `<tr><td>Peserta</td><td>${n}</td><td>Jumlah Soal</td><td>${(quiz.questions || []).length}</td></tr><tr><td>Rata-rata</td><td>${avg}</td><td>Tertinggi / Terendah</td><td>${Math.max(...sc)} / ${Math.min(...sc)}</td></tr><tr><td>Tuntas</td><td>${lulus} (${Math.round(lulus / n * 100)}%)</td><td>Remedial</td><td>${n - lulus}</td></tr></table>` +
      chartsHTML(quiz, res) +
      `<h3 style="margin:14px 0 4px;page-break-before:always">Peringkat Siswa</h3><table><tr><th>No</th><th>Nama</th><th>Kelas</th><th>Benar</th><th>Salah</th><th>Nilai</th><th>Status</th><th>Pelanggaran</th></tr>${sorted.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.class)}</td><td>${+(r.correct || 0).toFixed(1)}</td><td>${+(r.wrong || 0).toFixed(1)}</td><td><b>${r.score || 0}</b></td><td>${r.score >= kkm ? 'TUNTAS' : 'REMEDIAL'}</td><td>${r.viol || 0}</td></tr>`).join('')}</table>` +
      `<h3 style="margin:14px 0 4px">Analisis Butir Soal</h3><table><tr><th>No</th><th>Jenis</th><th>Kesulitan</th><th>Soal</th><th>Benar</th><th>%</th><th>Kualitas</th></tr>${qa.map(x => `<tr><td>${x.i + 1}</td><td>${x.q.type}</td><td>${esc(x.q.difficulty)}</td><td>${esc((x.q.q || '').slice(0, 70))}</td><td>${x.ok}/${x.at}</td><td>${x.rate ?? '-'}</td><td>${x.rate === null ? '-' : qual(x.rate)}</td></tr>`).join('')}</table>` + sigHTML();
    openPrint(h, 'Laporan ' + (quiz.title || ''));
  }

  /* ---------- Excel (ExcelJS) ---------- */
  async function xlsx() {
    const quiz = analQuizData, res = analResults; if (!quiz || !res.length) { toast('Tidak ada data!', 'warn'); return; }
    if (typeof ExcelJS === 'undefined') { toast('Library ExcelJS belum termuat.', 'error'); return; }
    const c = cfg(), kkm = quiz.kkm || 75, wb = new ExcelJS.Workbook(), qa = qStats(quiz, res);
    const bd = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    const head = (ws, row) => row.eachCell(x => { x.font = { bold: true, color: { argb: 'FFFFFFFF' } }; x.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF166534' } }; x.border = bd; x.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true }; });
    const table = (ws, cols, rows, widths) => { head(ws, ws.addRow(cols)); rows.forEach(r => ws.addRow(r).eachCell(x => { x.border = bd; x.alignment = { vertical: 'top', wrapText: true }; })); widths && widths.forEach((w, i) => ws.getColumn(i + 1).width = w); };
    const title = (ws, t, span) => { const r = ws.addRow([c.school || 'NAMA SEKOLAH']); ws.mergeCells(r.number, 1, r.number, span); r.font = { bold: true, size: 14 }; r.alignment = { horizontal: 'center' }; const r2 = ws.addRow([t]); ws.mergeCells(r2.number, 1, r2.number, span); r2.font = { bold: true, size: 12 }; r2.alignment = { horizontal: 'center' }; ws.addRow([]); };
    const sig = (ws, span) => { ws.addRow([]); const d = ws.addRow([]); d.getCell(span).value = sigDate(); d.getCell(span).alignment = { horizontal: 'right' };
      const r1 = ws.addRow([]); r1.getCell(1).value = 'Mengetahui, Kepala Sekolah'; r1.getCell(span - 1).value = 'Guru Mata Pelajaran';
      ws.addRow([]); ws.addRow([]); ws.addRow([]);
      const r2 = ws.addRow([]); r2.getCell(1).value = c.head || '(......................)'; r2.getCell(span - 1).value = c.teacher || '(......................)'; r2.font = { bold: true, underline: true };
      const r3 = ws.addRow([]); r3.getCell(1).value = 'NIP. ' + (c.headNip || '.................'); r3.getCell(span - 1).value = 'NIP. ' + (c.teacherNip || '.................'); };
    // 1 Ringkasan
    let ws = wb.addWorksheet('Ringkasan'); title(ws, 'LAPORAN ANALISIS: ' + (quiz.title || ''), 6);
    const sc = res.map(r => r.score || 0), lulus = sc.filter(s => s >= kkm).length;
    [['Mata Pelajaran', quiz.subject || '-'], ['Kelas', quiz.target || '-'], ['KKM', kkm], ['Jumlah Soal', qa.length], ['Peserta', res.length], ['Rata-rata', Math.round(sc.reduce((a, b) => a + b, 0) / res.length)], ['Tertinggi', Math.max(...sc)], ['Terendah', Math.min(...sc)], ['Tuntas', `${lulus} (${Math.round(lulus / res.length * 100)}%)`]].forEach(r => { const x = ws.addRow(r); x.getCell(1).font = { bold: true }; });
    ws.addRow([]); ws.addRow(['Analisis per Jenis Soal']).font = { bold: true };
    table(ws, ['Jenis', 'Jumlah Soal', 'Dijawab', 'Benar', 'Salah', '% Benar'], TYPES.map(([t, n]) => { const p = panels(t, qa); return [n, p.n, p.at, p.ok, p.at - p.ok, p.at ? Math.round(p.ok / p.at * 100) + '%' : '-']; }));
    ws.addRow([]); ws.addRow(['Analisis per Tingkat Kesulitan']).font = { bold: true };
    table(ws, ['Kesulitan', 'Jumlah Soal', 'Dijawab', 'Benar', 'Salah', '% Benar'], ['mudah', 'sedang', 'sulit'].map(d => { const L = qa.filter(x => (x.q.difficulty || 'sedang') === d), ok = L.reduce((a, x) => a + x.ok, 0), at = L.reduce((a, x) => a + x.at, 0); return [d, L.length, at, ok, at - ok, at ? Math.round(ok / at * 100) + '%' : '-']; }));
    [28, 16, 12, 12, 12, 12].forEach((w, i) => ws.getColumn(i + 1).width = w); sig(ws, 6);
    // 2 Peringkat
    ws = wb.addWorksheet('Peringkat'); title(ws, 'DAFTAR NILAI: ' + (quiz.title || ''), 8);
    table(ws, ['No', 'Nama', 'Kelas', 'Benar', 'Salah', 'Nilai', 'Status', 'Pelanggaran'], [...res].sort((a, b) => (b.score || 0) - (a.score || 0)).map((r, i) => [i + 1, r.name || '', r.class || '', +(r.correct || 0).toFixed(1), +(r.wrong || 0).toFixed(1), r.score || 0, r.score >= kkm ? 'TUNTAS' : 'REMEDIAL', r.viol || 0]), [6, 30, 10, 10, 10, 10, 14, 12]); sig(ws, 8);
    // 3 Analisis soal
    ws = wb.addWorksheet('Analisis Soal'); title(ws, 'ANALISIS BUTIR SOAL', 8);
    table(ws, ['No', 'Jenis', 'Bab', 'Kesulitan', 'Soal', 'Dijawab', 'Benar', '% / Kualitas'], qa.map(x => [x.i + 1, x.q.type, x.q.bab || '', x.q.difficulty, x.q.q, x.at, x.ok, x.rate === null ? '-' : x.rate + '% - ' + qual(x.rate)]), [6, 8, 18, 12, 60, 10, 10, 22]); sig(ws, 8);
    const buf = await wb.xlsx.writeBuffer(), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = `Laporan_${(quiz.title || 'Kuis').replace(/[^\w]+/g, '_')}.xlsx`; a.click(); URL.revokeObjectURL(a.href); toast('Excel diunduh!', 'success');
  }

  /* ---------- cetak soal ---------- */
  const shufS = (arr, seed) => { const a = [...arr]; let s = seed || 7; for (let i = a.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor(s / 233280 * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  async function printQuiz(code) {
    try {
      const d = (await db.collection('quizzes').doc(code).get()).data(), c = cfg(), qs = d.questions || [], L = 'ABCDEFGHIJKLMNOP';
      const key = confirm('Sertakan halaman KUNCI JAWABAN untuk guru?'), by = t => qs.filter(q => q.type === t), mx = d.urMax || 10;
      const im = q => q.img ? `<div style="margin:4px 0 4px 24px"><img src="${location.origin}${q.img}" style="max-width:70%;max-height:170px;object-fit:contain"></div>` : '';
      const CSSP = `<style>.idt{width:100%;border:1.5px solid #111;border-collapse:collapse;margin:0 0 8px}.idt td{border:none;padding:4px 8px;font-size:12px}.idt .v{border-bottom:1px dotted #333}.idt .nl{width:92px;border-left:1.5px solid #111;text-align:center;vertical-align:top;font-weight:700;font-size:12px}.pet{font-size:11px;border:1px solid #94a3b8;border-radius:4px;padding:5px 8px;margin-bottom:6px;background:#f8fafc}.sec{background:#e5e7eb;border-left:6px solid #166534;padding:5px 10px;margin:14px 0 6px;font-size:12.5px;break-after:avoid}.sec span{font-weight:400;font-size:11px;margin-left:6px}.q{margin:7px 0;break-inside:avoid;line-height:1.45}.q .n{display:inline-block;min-width:22px;font-weight:700}.og{display:grid;gap:2px 18px;margin:3px 0 0 24px}.bx{display:inline-block;width:22px;height:22px;line-height:20px;text-align:center;border:1.2px solid #111;border-radius:50%;font-weight:700;margin-left:6px;font-size:11px}.ln{border-bottom:1px dotted #475569;height:23px;margin-left:24px}.mj{display:grid;grid-template-columns:1.2fr 1fr;gap:3px 30px;margin:4px 0 0 24px}.bl{display:inline-block;min-width:46px;border-bottom:1px solid #111;text-align:center}.sk{float:right;font-size:10px;border:1px solid #111;padding:1px 6px}</style>`;
      let h = CSSP + kop(`<b style="font-size:14px">LEMBAR SOAL — ${esc(d.title).toUpperCase()}</b><br>${esc(d.subject || '')}${d.target ? ' • Kelas ' + esc(d.target) : ''}`) +
        `<table class="idt"><tr><td width="15%">Nama</td><td class="v" width="38%"></td><td width="13%">Kelas</td><td class="v"></td><td class="nl" rowspan="3">NILAI</td></tr><tr><td>Hari / Tanggal</td><td class="v"></td><td>No. Absen</td><td class="v"></td></tr><tr><td>Waktu</td><td>${d.duration || 60} menit</td><td>Jumlah soal</td><td>${qs.length} butir</td></tr></table>` +
        `<div class="pet"><b>Petunjuk:</b> Berdoalah sebelum mengerjakan. Tulis nama dan kelas pada kolom yang tersedia. Kerjakan soal yang mudah terlebih dahulu.</div>`;
      const og = (q, sym) => { const short = q.options.every(o => String(o).length <= 22); return `<div class="og" style="grid-template-columns:${short ? '1fr 1fr' : '1fr'}">${q.options.map((o, k) => `<div>${sym}${L[k]}. ${esc(o)}</div>`).join('')}</div>`; };
      const sections = [
        ['PG', 'PILIHAN GANDA', 'Pilih satu jawaban yang paling tepat dengan memberi tanda silang (X).', (q, i) => `<div class="q"><span class="n">${i + 1}.</span>${qHtml(q, location.origin)}${og(q, '')}</div>`],
        ['PM', 'PILIHAN GANDA MAJEMUK', 'Centang semua jawaban yang benar. Mencentang semua pilihan dianggap salah.', (q, i) => `<div class="q"><span class="n">${i + 1}.</span>${qHtml(q, location.origin)}${og(q, '☐ ')}</div>`],
        ['BS', 'BENAR / SALAH', 'Lingkari B jika pernyataan benar atau S jika salah.', (q, i) => `<div class="q" style="display:flex;gap:8px;align-items:flex-start"><div style="flex:1"><span class="n">${i + 1}.</span>${qHtml(q, location.origin)}</div><div style="white-space:nowrap"><span class="bx">B</span><span class="bx">S</span></div></div>`],
        ['MJ', 'MENJODOHKAN', 'Tuliskan huruf pasangan yang tepat pada kurung di depan nomor.', (q, i) => { const rs = shufS((q.pairs || []).map(p => p.r), i + 5); return `<div class="q"><span class="n">${i + 1}.</span>${qHtml(q, location.origin)}<div class="mj"><div>${(q.pairs || []).map((p, k) => `<div style="margin:3px 0"><span class="bl"></span> ${k + 1}. ${esc(p.l)}</div>`).join('')}</div><div>${rs.map((r, k) => `<div style="margin:3px 0">${L[k]}. ${esc(r)}</div>`).join('')}</div></div></div>`; }],
        ['AN', 'ISIAN SINGKAT', 'Tulis jawaban yang tepat pada tempat yang disediakan.', (q, i) => `<div class="q"><span class="n">${i + 1}.</span>${qHtml(q, location.origin)}<div class="ln" style="margin-top:8px"></div></div>`],
        ['UR', 'URAIAN', 'Jawablah dengan jelas dan lengkap.', (q, i) => `<div class="q"><span class="n">${i + 1}.</span>${qHtml(q, location.origin)}<span class="sk">Skor maks ${mx}</span>${'<div class="ln"></div>'.repeat(5)}</div>`]
      ];
      let letter = 0; const used = [];
      sections.forEach(([t, name, hint, f]) => { const l = by(t); if (!l.length) return; used.push([t, name, l, String.fromCharCode(65 + letter)]); h += `<div class="sec"><b>${String.fromCharCode(65 + letter++)}. ${name}</b><span>${hint}</span></div>` + l.map(f).join(''); });
      h += '<div style="text-align:center;margin-top:18px;font-size:12px;font-weight:700;break-inside:avoid">— Selamat Mengerjakan —</div>';
      if (key) h += `<div style="page-break-before:always">${kop('<b>KUNCI JAWABAN — ' + esc(d.title).toUpperCase() + '</b>')}` + used.map(([t, name, l, ltr]) => {
        const f = (q, i) => t === 'PG' ? L[q.answer] : t === 'PM' ? (q.answer || []).map(k => L[k]).join(', ') : t === 'BS' ? (q.answer === 0 ? 'BENAR' : 'SALAH') : t === 'MJ' ? (() => { const rs = shufS((q.pairs || []).map(p => p.r), i + 5); return (q.pairs || []).map((p, k) => `${k + 1}→${L[rs.indexOf(p.r)]}`).join(' ') })() : esc(q.answer);
        return `<p style="margin:10px 0 3px"><b>${ltr}. ${name}</b></p>` + (t === 'UR' ? l.map((q, i) => `<p style="margin:3px 0"><b>${i + 1}.</b> ${f(q, i)}</p>`).join('') : `<p style="line-height:1.8">${l.map((q, i) => `<b>${i + 1}.</b> ${f(q, i)}`).join(' &nbsp;|&nbsp; ')}</p>`);
      }).join('') + '</div>';
      openPrint(h, 'Soal ' + (d.title || ''));
    } catch (e) { toast('Gagal memuat soal: ' + e.message, 'error'); }
  }

  /* ---------- data siswa (roster) ---------- */
  function joinRoster(d) {
    window.RPT_Q = d; window.RPT_ID = null; try { ACC.applyBrand(d.brand || null); } catch (e) { } const b0 = $('bgo'); if (b0._orig) b0.onclick = b0._orig;
    const r = d.roster || []; if (!r.length) return;
    let dl = $('rp-dl'); if (!dl) { dl = document.createElement('datalist'); dl.id = 'rp-dl'; document.body.appendChild(dl); }
    const inp = $('jn'), sel = $('jk'), fill = () => { dl.innerHTML = r.filter(x => !sel.value || x.class === sel.value).map(x => `<option value="${esc(x.name)}">`).join(''); };
    inp.setAttribute('list', 'rp-dl'); inp.placeholder = 'Pilih nama dari daftar...'; sel.onchange = fill; fill();
    const btn = $('bgo'); if (!btn._orig) btn._orig = btn.onclick; const orig = btn._orig;
    btn.onclick = async () => {
      const nm = inp.value.trim().toLowerCase(), m = r.find(x => x.name.toLowerCase() === nm);
      if (!m) { toast('Nama tidak ada di daftar siswa. Pilih dari daftar!', 'error'); return; }
      if (sel.value && m.class !== sel.value) { toast(`Nama ini terdaftar di kelas ${m.class}.`, 'error'); return; }
      inp.value = m.name; window.RPT_ID = { name: m.name, class: m.class }; if (!(await useAttempt())) return; orig();
    };
  }
  function setupUI() {
    // tombol PDF di panel Analisis
    const ex = $('btn-export'); ex.textContent = '📥 Export Excel'; ex.onclick = xlsx;
    const pb = ex.cloneNode(true); pb.id = 'btn-pdf'; pb.textContent = '📄 Export PDF'; pb.className = ex.className.replace('bg-emerald-600 hover:bg-emerald-700', 'bg-rose-600 hover:bg-rose-700'); pb.onclick = pdf; ex.after(pb);
    new MutationObserver(() => pb.classList.toggle('hidden', ex.classList.contains('hidden'))).observe(ex, { attributes: true, attributeFilter: ['class'] });
    // tab Sekolah & Siswa
    const tabs = document.querySelector('.gt').parentElement, host = $('tab-stat').parentElement;
    const tb = document.createElement('button'); tb.className = 'gt px-4 py-3 text-xs font-bold border-b-[3px] border-transparent text-slate-500 whitespace-nowrap transition'; tb.dataset.tab = 'rpt'; tb.textContent = '🏫 Sekolah & Siswa'; tabs.appendChild(tb);
    const c = cfg(), inp = (id, lb, v) => `<div><label class="block text-[11px] font-bold text-slate-600 mb-1">${lb}</label><input id="${id}" value="${esc(v)}" class="w-full px-3 py-2 rounded-lg border text-sm outline-none focus:ring-2 focus:ring-brand-500"></div>`;
    const pn = document.createElement('div'); pn.id = 'tab-rpt'; pn.className = 'gtc hidden space-y-5';
    pn.innerHTML = `<div class="bg-white p-4 rounded-xl border space-y-3"><h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">🏫 Identitas untuk Laporan & Cetak Soal</h4><div id="rc-prof" class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs">Memuat profil...</div><div class="grid sm:grid-cols-2 gap-3">${inp('rc-head', 'Nama Kepala Sekolah', c.head)}${inp('rc-headnip', 'NIP Kepala Sekolah', c.headNip)}${inp('rc-place', 'Tempat Tanda Tangan', c.place)}<div><label class="block text-[11px] font-bold text-slate-600 mb-1">Tanggal Tanda Tangan (kosong = hari ini)</label><input type="date" id="rc-date" value="${esc(c.date)}" class="w-full px-3 py-2 rounded-lg border text-sm"></div><div><label class="block text-[11px] font-bold text-slate-600 mb-1">Logo Kiri</label><input type="file" id="rc-logol" accept="image/*" class="text-xs"><img id="pv-L" style="height:48px;display:none;margin-top:4px"></div><div><label class="block text-[11px] font-bold text-slate-600 mb-1">Logo Kanan</label><input type="file" id="rc-logor" accept="image/*" class="text-xs"><img id="pv-R" style="height:48px;display:none;margin-top:4px"></div></div><button id="rc-save" class="px-4 py-2 bg-brand-700 text-white font-bold rounded-xl text-xs">💾 Simpan Identitas</button></div>` +
      `<div class="bg-white p-4 rounded-xl border space-y-3"><h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">👥 Data Siswa (daftar nama untuk kuis online)</h4><p class="text-[11px] text-slate-500">Unggah file Excel/CSV: kolom A = Nama, kolom B = Kelas. Saat kuis dipublikasikan, siswa hanya bisa memilih nama dari daftar ini.</p><input type="file" id="rc-file" accept=".xlsx,.xls,.csv" class="text-xs"><div id="rc-info" class="text-xs font-semibold text-emerald-700"></div><div class="flex gap-2"><button id="rc-tpl" class="px-3 py-1.5 bg-slate-100 border rounded-lg text-[11px] font-bold">⬇️ Template</button><button id="rc-clr" class="px-3 py-1.5 bg-rose-100 text-rose-800 rounded-lg text-[11px] font-bold">🗑️ Kosongkan</button></div></div>`;
    host.appendChild(pn);
    const info = () => { const r = roster(); $('rc-info').textContent = r.length ? `✅ ${r.length} siswa dimuat (${[...new Set(r.map(x => x.class))].join(', ')})` : 'Belum ada data siswa.'; }; info();
    tb.onclick = () => { document.querySelectorAll('.gt').forEach(x => { x.classList.remove('border-brand-600', 'text-brand-800', 'bg-white'); x.classList.add('border-transparent', 'text-slate-500'); }); tb.classList.add('border-brand-600', 'text-brand-800', 'bg-white'); document.querySelectorAll('.gtc').forEach(x => x.classList.add('hidden')); pn.classList.remove('hidden'); };
    const logos = { L: c.logoL || '', R: c.logoR || '' }, pv = k => { const i = $('pv-' + k); i.src = logos[k]; i.style.display = logos[k] ? 'block' : 'none'; };
    ['L', 'R'].forEach(k => { pv(k); $('rc-logo' + k.toLowerCase()).onchange = e => { const f = e.target.files[0]; if (!f) return; const im = new Image(); im.onload = () => { const z = Math.min(1, 150 / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = im.width * z; cv.height = im.height * z; cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); logos[k] = cv.toDataURL('image/png'); pv(k); }; im.src = URL.createObjectURL(f); }; });
    $('rc-save').onclick = () => { localStorage.setItem('rptCfg', JSON.stringify({ head: $('rc-head').value.trim(), headNip: $('rc-headnip').value.trim(), place: $('rc-place').value.trim(), date: $('rc-date').value, logoL: logos.L, logoR: logos.R })); toast('Identitas disimpan!', 'success'); };
    $('rc-file').onchange = e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = ev => {
      const wb = XLSX.read(ev.target.result, { type: 'array' }), rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
      const all = rows.filter(r => r[0] && !/^nama/i.test(String(r[0]).trim())).map(r => ({ name: String(r[0]).trim(), class: String(r[1] ?? 'Umum').trim() })), list = all.filter(x => { try { return ACC.classAllowed(x.class); } catch (e) { return true; } }), skip = all.length - list.length;
      localStorage.setItem('rptRoster', JSON.stringify(list)); info(); toast(`${list.length} siswa dimuat` + (skip ? `, ${skip} dilewati (kelas di luar profil Anda)` : ''), skip ? 'warn' : 'success'); }; rd.readAsArrayBuffer(f); };
    $('rc-clr').onclick = () => { if (confirm('Kosongkan data siswa?')) { localStorage.removeItem('rptRoster'); info(); } };
    $('rc-tpl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFFNama,Kelas\nAhmad Fauzi,6A\nSiti Aisyah,6A\nBudi Santoso,6B\n'], { type: 'text/csv' })); a.download = 'template_data_siswa.csv'; a.click(); };
  }
  function decorateList() {
    document.querySelectorAll('#ql > div').forEach(card => {
      if (card.querySelector('.rp-pr')) return; const m = card.innerHTML.match(/dQ\('([A-Z0-9]+)'\)/); if (!m) return;
      const b = document.createElement('button'); b.className = 'rp-pr px-2 py-1 bg-amber-100 text-amber-800 rounded text-[9px] font-bold hover:bg-amber-200'; b.textContent = '🖨️Cetak Soal'; b.onclick = () => printQuiz(m[1]);
      card.querySelector('.shrink-0').prepend(b);
      const a2 = document.createElement('button'); a2.className = 'rp-pr px-2 py-1 bg-indigo-100 text-indigo-800 rounded text-[9px] font-bold hover:bg-indigo-200'; a2.textContent = '🔁Kesempatan'; a2.onclick = () => attemptsUI(m[1]); card.querySelector('.shrink-0').prepend(a2);
    });
  }
  /* ---------- Uraian ---------- */
  const UMAX = 10;
  const urInfo = (quiz, res) => {
    const idx = (quiz.questions || []).map((q, i) => q.type === 'UR' ? i : -1).filter(i => i >= 0), mx = quiz.urMax || UMAX;
    const sc = res.filter(r => r.urScores);
    const avg = idx.map(i => { const v = sc.map(r => r.urScores[i]).filter(x => x !== undefined); return v.length ? v.reduce((a, b) => a + b, 0) / v.length / mx * 100 : 0; });
    return { idx, mx, sc, avg };
  };
  const svgHead = t => `<svg viewBox="0 0 330 210" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;font-family:Arial,sans-serif"><text x="165" y="14" text-anchor="middle" font-size="11" font-weight="700" fill="#1e293b">${esc(t)}</text>`;
  function area(lb, v, title, unit) {
    const n = v.length, mx = Math.max(...v, 1), x = k => 42 + k * (250 / Math.max(n - 1, 1)), y = t => 160 - t / mx * 100, line = v.map((t, k) => `${x(k).toFixed(1)},${y(t).toFixed(1)}`).join(' ');
    let s = svgHead(title) + '<line x1="34" x2="310" y1="160" y2="160" stroke="#94a3b8"/>';
    s += `<polygon points="${x(0) + 7},167 ${v.map((t, k) => `${(x(k) + 7).toFixed(1)},${(y(t) + 7).toFixed(1)}`).join(' ')} ${x(n - 1) + 7},167" fill="#0e7490" fill-opacity=".4"/>`;
    s += `<polygon points="${x(0)},160 ${line} ${x(n - 1)},160" fill="#06b6d4" fill-opacity=".6"/><polyline points="${line}" fill="none" stroke="#0e7490" stroke-width="2.5"/>`;
    v.forEach((t, k) => { s += `<circle cx="${x(k).toFixed(1)}" cy="${y(t).toFixed(1)}" r="3" fill="#0e7490"/><text x="${x(k).toFixed(1)}" y="177" text-anchor="middle" font-size="8" fill="#475569">${esc(String(lb[k]).slice(0, 7))}</text><text x="${x(k).toFixed(1)}" y="${(y(t) - 6).toFixed(1)}" text-anchor="middle" font-size="8" font-weight="700">${Math.round(t)}${unit || ''}</text>`; });
    return s + '</svg>';
  }
  function urSection(quiz, res) {
    const { idx, mx, sc, avg } = urInfo(quiz, res); if (!idx.length) return '';
    if (!sc.length) return `<section class="rp-sec"><h3>Uraian — ${idx.length} soal</h3><div class="rp-card" style="font-size:12px;color:#64748b">Belum dinilai. Gunakan tab "Penilaian Uraian".</div></section>`;
    const pct = r => idx.reduce((a, i) => a + (r.urScores[i] || 0), 0) / idx.length / mx * 100, all = Math.round(avg.reduce((a, b) => a + b, 0) / avg.length);
    const cnt = Array(mx + 1).fill(0); sc.forEach(r => idx.forEach(i => { if (r.urScores[i] !== undefined) cnt[Math.min(mx, Math.round(r.urScores[i]))]++; }));
    const bin = [0, 0, 0, 0, 0]; sc.forEach(r => { bin[Math.min(4, Math.floor(pct(r) / 20))]++; });
    const kl = {}; sc.forEach(r => { const k = r.class || '-'; (kl[k] = kl[k] || []).push(pct(r)); }); const ks = Object.keys(kl).slice(0, 8);
    return `<section class="rp-sec"><h3>Uraian — ${idx.length} soal, rata-rata ${all}%</h3><div class="rp-grid">` + [
      area(idx.map(i => 'No.' + (i + 1)), avg, 'Rata-rata Skor per Soal (%)', '%'), area(cnt.map((_, k) => k), cnt, 'Sebaran Skor Jawaban'),
      area(['0-20', '21-40', '41-60', '61-80', '81-100'], bin, 'Sebaran Nilai Uraian Siswa (%)'), area(ks, ks.map(k => kl[k].reduce((a, b) => a + b, 0) / kl[k].length), 'Rata-rata Uraian per Kelas (%)', '%')
    ].map(x => `<div class="rp-card">${x}</div>`).join('') + '</div></section>';
  }
  /* penilaian manual */
  let U = { code: '', quiz: null, rows: [] };
  const dl = (t, n) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFF' + t], { type: 'text/csv' })); a.download = n; a.click(); };
  const cell = (k, i) => document.querySelector(`#ur-box input[data-r="${k}"][data-q="${i}"]`);
  function renderUR() {
    const { idx, mx } = urInfo(U.quiz, []), b = $('ur-box');
    if (!idx.length) { b.innerHTML = '<p class="text-sm text-slate-400 italic">Kuis ini tidak punya soal uraian.</p>'; $('ur-tools').classList.add('hidden'); return; }
    $('ur-tools').classList.remove('hidden');
    let h = `<table class="w-full text-xs border-collapse"><thead><tr class="bg-emerald-100"><th class="border p-1">No</th><th class="border p-1">Nama</th><th class="border p-1">Kelas</th>${idx.map(i => `<th class="border p-1 text-left min-w-[230px]">No.${i + 1}: ${esc((U.quiz.questions[i].q || '').slice(0, 90))}<br><span class="font-normal text-emerald-800">Kunci: ${esc((U.quiz.questions[i].answer || '').slice(0, 120))}</span></th>`).join('')}<th class="border p-1">Nilai Akhir</th></tr></thead><tbody>`;
    U.rows.forEach((x, k) => { h += `<tr class="align-top"><td class="border p-1 text-center">${k + 1}</td><td class="border p-1 font-semibold">${esc(x.r.name)}</td><td class="border p-1">${esc(x.r.class)}</td>${idx.map(i => `<td class="border p-1"><div class="max-h-24 overflow-y-auto sb text-slate-700 mb-1 whitespace-pre-wrap">${esc((x.r.essay || {})[i] || '(kosong)')}</div><input type="number" min="0" max="${mx}" step="0.5" data-r="${k}" data-q="${i}" value="${(x.r.urScores || {})[i] ?? ''}" class="w-20 px-2 py-1 border rounded text-center font-bold"> / ${mx}</td>`).join('')}<td class="border p-1 text-center font-black">${x.r.urScores ? x.r.score : '-'}</td></tr>`; });
    b.innerHTML = h + '</tbody></table>';
  }
  function setupUR() {
    const tabs = document.querySelector('.gt').parentElement, host = $('tab-stat').parentElement, bt = 'px-3 py-1.5 rounded-lg text-[11px] font-bold ';
    const tb = document.createElement('button'); tb.className = 'gt px-4 py-3 text-xs font-bold border-b-[3px] border-transparent text-slate-500 whitespace-nowrap transition'; tb.dataset.tab = 'ur'; tb.textContent = '✍️ Penilaian Uraian'; tabs.appendChild(tb);
    const pn = document.createElement('div'); pn.id = 'tab-ur'; pn.className = 'gtc hidden space-y-4';
    pn.innerHTML = `<div class="flex flex-wrap items-end gap-2"><div class="flex-1 min-w-[200px]"><label class="text-xs font-bold text-slate-600 mb-1 block">Pilih Kuis:</label><select id="ur-sel" class="w-full px-3 py-2.5 rounded-xl border text-sm bg-white"></select></div><button id="ur-load" class="${bt}bg-brand-700 text-white">📂 Muat Jawaban</button></div>` +
      `<div id="ur-tools" class="hidden flex flex-wrap gap-2 items-center"><button id="ur-prompt" class="${bt}bg-purple-600 text-white">🤖 Salin Prompt AI</button><button id="ur-tpl" class="${bt}bg-slate-100 border">⬇️ Template CSV Skor</button><label class="${bt}bg-blue-100 text-blue-800 cursor-pointer">⬆️ Upload CSV Skor<input type="file" id="ur-up" accept=".csv,.txt" class="hidden"></label><button id="ur-save" class="${bt}bg-emerald-600 text-white">💾 Simpan Semua Nilai</button><p class="text-[10px] text-slate-500 w-full">Alur: Salin prompt → tempel ke AI beserta hasilnya disimpan sebagai .csv → Upload CSV → periksa/koreksi manual → Simpan Semua.</p></div><div id="ur-box" class="overflow-x-auto"></div>`;
    host.appendChild(pn);
    tb.onclick = () => { document.querySelectorAll('.gt').forEach(x => { x.classList.remove('border-brand-600', 'text-brand-800', 'bg-white'); x.classList.add('border-transparent', 'text-slate-500'); }); tb.classList.add('border-brand-600', 'text-brand-800', 'bg-white'); document.querySelectorAll('.gtc').forEach(x => x.classList.add('hidden')); pn.classList.remove('hidden'); $('ur-sel').innerHTML = $('sa').innerHTML; };
    $('ur-load').onclick = async () => {
      const code = $('ur-sel').value; if (!code) { toast('Pilih kuis!', 'warn'); return; }
      try { const qd = await db.collection('quizzes').doc(code).get(), rs = await db.collection('quizzes').doc(code).collection('results').get();
        U = { code, quiz: qd.data(), rows: [] }; rs.forEach(d => U.rows.push({ id: d.id, r: d.data() }));
        U.rows.sort((a, b) => (a.r.class || '').localeCompare(b.r.class || '') || (a.r.name || '').localeCompare(b.r.name || '')); renderUR();
      } catch (e) { toast(e.message, 'error'); }
    };
    $('ur-prompt').onclick = () => {
      const { idx, mx } = urInfo(U.quiz, []);
      let t = `Anda adalah guru penilai. Nilai jawaban uraian siswa berikut dengan skor 0 sampai ${mx} (boleh desimal 0.5) berdasarkan kunci/pedoman jawaban. Pertimbangkan kesesuaian isi, kelengkapan, dan ketepatan konsep.\n\nKELUARKAN HANYA teks CSV (tanpa penjelasan, tanpa tanda kode markdown) dengan pemisah backslash (\\) dan header persis:\nnama\\kelas\\no_soal\\skor\\catatan\nSatu baris untuk setiap siswa pada setiap nomor soal. Catatan maksimal 10 kata dan tidak boleh memuat karakter backslash.\n\n=== SOAL & KUNCI ===\n`;
      idx.forEach(i => { const q = U.quiz.questions[i]; t += `No.${i + 1}: ${q.q}\nKUNCI: ${q.answer}\n\n`; });
      t += '=== JAWABAN SISWA ===\n'; U.rows.forEach(x => idx.forEach(i => { t += `[${x.r.name} | ${x.r.class} | No.${i + 1}] ${String((x.r.essay || {})[i] || '(kosong)').replace(/\s+/g, ' ')}\n`; }));
      copyT(t);
    };
    $('ur-tpl').onclick = () => { const { idx } = urInfo(U.quiz, []); let t = 'nama\\kelas\\no_soal\\skor\\catatan\n'; U.rows.forEach(x => idx.forEach(i => { t += `${x.r.name}\\${x.r.class}\\${i + 1}\\\\\n`; })); dl(t, 'skor_uraian.csv'); };
    $('ur-up').onchange = e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = ev => { let n = 0;
      ev.target.result.replace(/^\uFEFF/, '').split(/\r?\n/).filter(x => x.trim()).forEach(ln => { const c = ln.split('\\').map(x => x.trim()); if (c.length < 4 || /^nama$/i.test(c[0])) return;
        const sk = parseFloat(String(c[3]).replace(',', '.')); if (isNaN(sk)) return;
        const ri = U.rows.findIndex(x => (x.r.name || '').toLowerCase() === c[0].toLowerCase() && (x.r.class || '').toLowerCase() === c[1].toLowerCase()), el = cell(ri, parseInt(c[2]) - 1);
        if (el) { el.value = Math.max(0, Math.min(U.quiz.urMax || UMAX, sk)); n++; } });
      toast(`${n} skor dimasukkan. Periksa lalu klik Simpan Semua.`, n ? 'success' : 'warn'); }; rd.readAsText(f); e.target.value = ''; };
    $('ur-save').onclick = async () => {
      const { idx, mx } = urInfo(U.quiz, []);
      try { const b = db.batch(); let n = 0;
        U.rows.forEach((x, k) => { const us = {}; idx.forEach(i => { const el = cell(k, i); if (el && el.value !== '') us[i] = Math.min(mx, Math.max(0, parseFloat(el.value) || 0)); });
          if (!Object.keys(us).length) return;
          const sum = Object.values(us).reduce((a, v) => a + v / mx, 0), upd = { urScores: us, score: Math.round(((x.r.correct || 0) + sum) / ((x.r.total || 0) + idx.length) * 100) };
          idx.forEach(i => { if (us[i] !== undefined) upd['perQuestion.' + i] = us[i] / mx >= .6; });
          b.update(db.collection('quizzes').doc(U.code).collection('results').doc(x.id), upd); Object.assign(x.r, { urScores: us, score: upd.score }); n++; });
        await b.commit(); renderUR(); toast(`${n} siswa dinilai & tersimpan!`, 'success');
      } catch (e) { toast('Gagal: ' + e.message, 'error'); }
    };
  }
  /* ---------- jenis soal baru: PM, MJ, PG 3-6 opsi ---------- */
  function setupTypes() {
    const L = 'ABCDEF', FS = ['a', 'b', 'c', 'd', 'e', 'f'], st = $('st'), spg = $('spg'), sap = $('sap');
    st.insertAdjacentHTML('beforeend', '<option value="PM">PM (PG Majemuk)</option><option value="MJ">MJ (Menjodohkan)</option>');
    const rows = spg.children[1], rowD = $('sod').parentElement;
    ['e', 'f'].forEach(x => { const r = rowD.cloneNode(true); r.querySelector('span').textContent = x.toUpperCase(); const i = r.querySelector('input'); i.id = 'so' + x; i.value = ''; rows.appendChild(r); });
    spg.insertAdjacentHTML('afterbegin', '<div class="flex items-center gap-2 mb-2"><label class="text-[11px] font-bold text-slate-600">Jumlah opsi</label><select id="son" class="px-2 py-1 rounded-lg border text-sm bg-white">' + [3, 4, 5, 6].map(n => `<option ${n === 4 ? 'selected' : ''}>${n}</option>`).join('') + '</select></div>');
    sap.insertAdjacentHTML('afterend', '<div id="sapm" class="hidden flex flex-wrap gap-3 text-sm"></div>');
    $('san').insertAdjacentHTML('afterend', '<div id="smj" class="hidden space-y-2"><div class="flex items-center gap-2"><label class="text-[11px] font-bold text-slate-600">Jumlah pasangan</label><select id="smjn" class="px-2 py-1 rounded-lg border text-sm bg-white">' + [3, 4, 5, 6, 7, 8, 9, 10].map(n => `<option ${n === 4 ? 'selected' : ''}>${n}</option>`).join('') + '</select></div><div id="smjr" class="space-y-1"></div><p class="text-[9px] text-slate-500">Isi kolom kiri (pernyataan) dan kanan (pasangan). Pilihan siswa diacak otomatis.</p></div>');
    const mjSet = pairs => { const ls = [...document.querySelectorAll('#smjr .mjl')], rs = [...document.querySelectorAll('#smjr .mjr')], old = pairs || ls.map((x, i) => ({ l: x.value, r: rs[i].value })), n = +$('smjn').value;
      $('smjr').innerHTML = [...Array(n)].map((_, k) => `<div class="flex items-center gap-1.5"><span class="w-5 text-[10px] font-bold text-slate-500">${k + 1}</span><input class="mjl flex-1 px-2 py-1.5 border rounded-lg text-sm" placeholder="Kiri" value="${esc((old[k] || {}).l || '')}"><span>⇄</span><input class="mjr flex-1 px-2 py-1.5 border rounded-lg text-sm" placeholder="Kanan" value="${esc((old[k] || {}).r || '')}"></div>`).join(''); };
    $('smjn').onchange = () => mjSet();
    const curN = () => +$('son').value;
    const applyN = () => {
      const n = curN(); FS.forEach((x, k) => $('so' + x).parentElement.classList.toggle('hidden', k >= n));
      const v = +sap.value || 0; sap.innerHTML = [...Array(n)].map((_, k) => `<option value="${k}">${L[k]}</option>`).join(''); sap.value = v < n ? v : 0;
      const m = new Set([...$('sapm').querySelectorAll('input:checked')].map(c => +c.value));
      $('sapm').innerHTML = [...Array(n)].map((_, k) => `<label class="flex items-center gap-1"><input type="checkbox" value="${k}" ${m.has(k) ? 'checked' : ''}>${L[k]}</label>`).join('');
    };
    $('son').onchange = applyN;
    const tg = window.tgST; window.tgST = function () { tg(); const t = st.value, o = t === 'PG' || t === 'PM'; spg.classList.toggle('hidden', !o); sap.classList.toggle('hidden', t !== 'PG'); $('sapm').classList.toggle('hidden', t !== 'PM'); $('smj').classList.toggle('hidden', t !== 'MJ'); if (t === 'MJ' && !$('smjr').children.length) mjSet(); if (o) applyN(); };
    const es = window.editSe; window.editSe = function (i) {
      es(i); const q = PQ[i];
      if (q.type === 'PG' || q.type === 'PM') {
        $('son').value = Math.min(6, Math.max(3, (q.options || []).length)); FS.forEach((x, k) => { $('so' + x).value = (q.options || [])[k] || ''; }); applyN();
        if (q.type === 'PG') sap.value = q.answer; else $('sapm').querySelectorAll('input').forEach(c => { c.checked = (q.answer || []).includes(+c.value); });
      }
      if (q.type === 'MJ') { $('smjn').value = Math.min(10, Math.max(3, (q.pairs || []).length)); mjSet(q.pairs || []); }
      tgST();
    };
    const sv = window.svSe; window.svSe = function () {
      const i = eIdx, t = st.value, n = curN(); sv(); if (i < 0) return;
      const q = PQ[i], ops = FS.slice(0, n).map(x => $('so' + x).value.trim()).filter(o => o);
      if (t === 'PG') { q.options = ops; q.answer = Math.min(parseInt(sap.value) || 0, ops.length - 1); delete q.letters; }
      else if (t === 'PM') { q.options = ops; q.answer = [...$('sapm').querySelectorAll('input:checked')].map(c => +c.value).filter(k => k < ops.length); delete q.letters; if (!q.answer.length) toast('PG Majemuk: pilih minimal 1 jawaban benar!', 'warn'); }
      else if (t === 'MJ') { q.pairs = [...document.querySelectorAll('#smjr .mjl')].map((x, i) => ({ l: x.value.trim(), r: document.querySelectorAll('#smjr .mjr')[i].value.trim() })).filter(p => p.l && p.r); q.options = []; q.answer = ''; delete q.letters; if (q.pairs.length < 3) toast('Menjodohkan: minimal 3 pasangan!', 'warn'); }
      renderS3();
    };
    /* sisi siswa */
    const rq = window.renderQz; window.renderQz = function () {
      rq(); const q = AQ[CI]; if (!q) return;
      const badge = (t, c) => { $('bt').textContent = t; $('bt').className = 'px-2.5 py-1 rounded-full text-[10px] font-bold border ' + c; };
      if (q.type === 'UR') {
        badge('UR', 'bg-amber-100 text-amber-800 border-amber-300');
        const ta = document.createElement('textarea'); ta.rows = 7; ta.placeholder = 'Tulis jawaban Anda di sini...'; ta.className = 'w-full p-3 rounded-xl border-2 border-slate-200 text-sm focus:border-brand-700 outline-none'; ta.value = UA[CI] || '';
        ta.oninput = () => { UA[CI] = ta.value; renderGr(); }; $('qo').appendChild(ta);
      } else if (q.type === 'PM') {
        badge('PM', 'bg-teal-100 text-teal-800 border-teal-300'); $('qo').insertAdjacentHTML('beforeend', '<p class="text-[11px] font-bold text-teal-700 mb-1">Pilih semua jawaban yang benar. Mencentang semua opsi dianggap salah.</p>');
        const cur = UA[CI] || [];
        q.options.forEach((o, k) => {
          const on = cur.includes(k), b = document.createElement('button'); b.type = 'button';
          b.className = `w-full text-left p-3 rounded-xl border-2 transition-all flex items-center gap-2.5 ${on ? 'border-brand-700 bg-brand-50 text-brand-900 font-bold' : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'}`;
          b.innerHTML = `<span class="w-6 h-6 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 ${on ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-600'}">${on ? '✓' : L[k]}</span><span class="text-sm">${o}</span>`;
          b.onclick = () => { const a = new Set(UA[CI] || []); a.has(k) ? a.delete(k) : a.add(k); if (a.size) UA[CI] = [...a].sort((x, y) => x - y); else delete UA[CI]; renderQz(); renderGr(); }; $('qo').appendChild(b);
        });
      } else if (q.type === 'MJ') {
        badge('MJ', 'bg-pink-100 text-pink-800 border-pink-300'); $('qo').insertAdjacentHTML('beforeend', '<p class="text-[11px] font-bold text-pink-700 mb-1">Jodohkan setiap pernyataan dengan pasangan yang tepat</p>');
        const cur = UA[CI] || [];
        q.pairs.forEach((p, k) => {
          const d = document.createElement('div'); d.className = 'flex items-center gap-2 p-2 rounded-xl border bg-white';
          d.innerHTML = `<span class="flex-1 text-sm font-semibold text-slate-700">${k + 1}. ${p.l}</span><select class="w-44 px-2 py-2 rounded-lg border text-sm bg-white"><option value="">— pilih —</option>${q.rOpts.map(r => `<option value="${esc(r)}" ${cur[k] === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>`;
          d.querySelector('select').onchange = e => { const a = [...(UA[CI] || q.pairs.map(() => ''))]; a[k] = e.target.value; if (a.some(x => x)) UA[CI] = a; else delete UA[CI]; renderGr(); }; $('qo').appendChild(d);
        });
      }
    };
    /* generator prompt */
    const an = $('ai-an');
    if (an) {
      const g = an.parentElement.parentElement; g.classList.replace('grid-cols-3', 'grid-cols-4');
      const mk = (id, lb, v, mn, mx) => { const d = an.parentElement.cloneNode(true); d.querySelector('label').textContent = lb; const i = d.querySelector('input'); i.id = id; i.value = v; i.min = mn; i.max = mx; return d; };
      g.appendChild(mk('ai-ur', 'Soal UR', 0, 0, 200));
      const g2 = g.cloneNode(false); g2.className = g.className + ' mt-2';
      [mk('ai-pm', 'Soal PM', 0, 0, 200), mk('ai-mj', 'Soal MJ', 0, 0, 200), mk('ai-npg', 'Opsi PG (3-6)', 4, 3, 6), mk('ai-npm', 'Opsi PM (3-6)', 5, 3, 6), mk('ai-npj', 'Pasangan MJ (3-10)', 5, 3, 10)].forEach(d => g2.appendChild(d)); g.after(g2);
    }
    const gp = window.genPrompt; window.genPrompt = function () {
      gp(); const o = $('prompt-out'); if (!o || !o.value) return;
      const g = id => parseInt(($(id) || {}).value) || 0, npg = Math.min(6, Math.max(3, g('ai-npg') || 4)), npm = Math.min(6, Math.max(3, g('ai-npm') || 5)), ur = g('ai-ur'), pm = g('ai-pm'), mj = g('ai-mj'), npj = Math.min(10, Math.max(3, g('ai-npj') || 5));
      o.value += `\n\n===== PERUBAHAN FORMAT (UTAMAKAN BAGIAN INI) =====\nGunakan header BARU (12 kolom, pemisah backslash):\nbab\\type\\difficulty\\question\\option_a\\option_b\\option_c\\option_d\\option_e\\option_f\\answer\\discussion\n- PG: isi tepat ${npg} opsi (option_a sampai option_${'abcdef'[npg - 1]}), sisanya kosong; answer = nomor opsi benar (0 = A, 1 = B, dst).\n` +
        (pm ? `- Buat ${pm} soal type PM (PG Majemuk): isi tepat ${npm} opsi, jawaban benar LEBIH DARI SATU; answer = huruf benar dipisah koma, contoh A,C.\n` : '') +
        (mj ? `- Buat ${mj} soal type MJ (Menjodohkan): question = instruksi singkat; option_a = pasangan "kiri=kanan" dipisah tanda |, contoh Jakarta=Indonesia|Tokyo=Jepang|Seoul=Korea Selatan (isi tepat ${npj} pasangan); option_b sampai option_f dan answer dikosongkan.\n` : '') +
        (ur ? `- Buat ${ur} soal type UR (Uraian): option_a sampai option_f dikosongkan (tetap sisakan pemisah backslash); answer = kunci/pedoman penskoran.\n` : '') + `- Semua baris wajib memiliki 12 kolom.`;
    };
  }
  /* ---------- profil, mode ujian terkunci, kesempatan mengerjakan ---------- */
  const nl = t => esc(t).replace(/\n/g, '<br>');
  function qHtml(q, base = '') {   // teks soal + gambar sesuai posisi: atas, bawah, kiri, kanan, tengah (teks atas & bawah), sisi (teks kiri & kanan)
    const M = '{gambar}', t = String(q.q || ''), full = t.replace(M, '').trim(), src = q.img ? esc(base + q.img) : '', pos = q.imgPos || 'atas';
    if (!src) return nl(full);
    const parts = t.includes(M) ? t.split(M) : [t, ''], a = parts[0].trim(), b = parts.slice(1).join('').trim();
    const im = (st = 'max-width:100%;max-height:240px;object-fit:contain;border-radius:8px') => `<img src="${src}" style="${st}">`;
    if (pos === 'bawah') return `${nl(full)}<div style="margin:8px 0">${im()}</div>`;
    if (pos === 'kiri') return `<div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:0 0 38%">${im()}</div><div style="flex:1">${nl(full)}</div></div>`;
    if (pos === 'kanan') return `<div style="display:flex;gap:12px;align-items:flex-start"><div style="flex:1">${nl(full)}</div><div style="flex:0 0 38%">${im()}</div></div>`;
    if (pos === 'tengah') return `${nl(a)}<div style="margin:8px 0;text-align:center">${im()}</div>${nl(b)}`;
    if (pos === 'sisi') return `<div style="display:flex;gap:12px;align-items:center"><div style="flex:1">${nl(a)}</div><div style="flex:0 0 38%">${im()}</div><div style="flex:1">${nl(b)}</div></div>`;
    return `<div style="margin:8px 0">${im()}</div>${nl(full)}`;
  }
  function showProfile(p) {
    const b = $('rc-prof'); if (!b) return;
    b.innerHTML = p ? `<div class="font-bold text-emerald-900 mb-1">Data dari Profil Akun (otomatis dipakai di laporan & cetak soal)</div><div>Sekolah: <b>${esc(p.school) || '-'}</b></div><div>Guru: <b>${esc(p.teacher) || '-'}</b> • NIP: <b>${esc(p.nip) || '-'}</b></div><div>${p.role ? (p.role === 'guru_kelas' ? 'Guru Kelas' : 'Mapel: <b>' + (p.mapel || []).map(esc).join(', ') + '</b>') + ' • Kelas: <b>' + (p.kelas || []).map(esc).join(', ') + '</b>' : '<span class="text-amber-700">Mapel/kelas belum diisi — hubungi admin</span>'}</div><div class="text-[10px] text-slate-500">Akun dibatasi ${p.maxMapel || 1} mapel & ${p.maxKelas || 1} kelas. Daftar siswa hanya boleh untuk kelas di profil.</div><div class="mt-1 text-[10px] text-slate-500">🔒 Data profil terkunci. Perubahan dan penambahan mapel/kelas memerlukan izin admin.</div><button type="button" onclick="ACC.requestProfileChange()" class="mt-2 px-3 py-1 bg-white border rounded-lg font-bold text-[11px]">Minta Tambah Mapel/Kelas atau Ubah Profil</button>` : 'Memuat profil...';
  }
  function pubOpts() {
    const att = $('rp-unl') && $('rp-unl').checked ? 0 : Math.max(1, parseInt(($('rp-att') || {}).value) || 1);
    return { lockMode: !!($('rp-lock') || {}).checked, maxViol: Math.max(0, parseInt(($('rp-viol') || {}).value) || 0), maxAttempts: roster().length ? att : 0 };
  }
  const aid = w => (w.name + '~' + w.class).toLowerCase().replace(/[^a-z0-9~]+/g, '_');
  async function useAttempt() {
    const d = window.RPT_Q, who = window.RPT_ID; if (!d || !who || !(d.roster || []).length || !(d.maxAttempts > 0)) return true;
    const ref = db.collection('quizzes').doc($('jc').value.trim().toUpperCase()).collection('attempts').doc(aid(who));
    try {
      const s = await ref.get(), n = s.exists ? s.data().count : 0;
      if (n >= d.maxAttempts) { toast(`Kesempatan mengerjakan sudah habis (${n}/${d.maxAttempts}). Hubungi guru.`, 'error'); return false; }
      if (s.exists) await ref.update({ count: n + 1 }); else await ref.set({ count: 1, name: who.name, class: who.class });
      return true;
    } catch (e) { toast('Gagal memeriksa kesempatan: ' + e.message, 'error'); return false; }
  }
  /* kunci layar ujian (upaya terbaik di browser) */
  const LK = { on: false, v: 0, h: [], wl: null };
  function lkOv(html, btn) {
    let o = $('lk-ov'); if (!o) { o = document.createElement('div'); o.id = 'lk-ov'; o.className = 'fixed inset-0 z-[300] bg-rose-700/95 text-white flex flex-col items-center justify-center gap-4 p-6 text-center'; document.body.appendChild(o); }
    o.innerHTML = `<div class="text-5xl">⚠️</div><div class="text-lg font-extrabold max-w-sm">${html}</div><button id="lk-ok" class="px-6 py-3 bg-white text-rose-700 font-extrabold rounded-xl">${btn}</button>`;
    $('lk-ok').onclick = () => { const e = document.documentElement; (e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : Promise.resolve()).catch(() => { }); o.remove(); };
  }
  function viol(msg) {
    if (!LK.on) return; LK.v++; window.RPT_V = LK.v; pill();
    const mx = (window.RPT_Q || {}).maxViol || 0;
    if (mx > 0 && LK.v >= mx) { lockOff(); toast('Ujian dikumpulkan otomatis karena pelanggaran berulang.', 'warn'); calcRes(); return; }
    lkOv(`Pelanggaran ke-${LK.v}${mx ? ' dari ' + mx : ''}: ${msg}.<br><span class="text-sm font-normal">Tetap di halaman ujian. ${mx ? 'Ujian dikumpulkan otomatis bila mencapai batas.' : 'Pelanggaran dicatat untuk guru.'}</span>`, 'Kembali ke Ujian');
  }
  function pill() { let p = $('lk-pill'); if (!p) { p = document.createElement('div'); p.id = 'lk-pill'; p.className = 'fixed top-1 right-1 z-[250] bg-slate-900/80 text-white text-[10px] font-bold px-2 py-1 rounded-full'; document.body.appendChild(p); } p.textContent = `🔒 Mode ujian • pelanggaran ${LK.v}`; }
  function lockOn() {
    if (LK.on) return; LK.on = true; LK.v = 0; window.RPT_V = 0; pill();
    const e = document.documentElement; try { (e.requestFullscreen ? e.requestFullscreen({ navigationUI: 'hide' }) : Promise.reject()).catch(() => lkOv('Ketuk tombol untuk masuk layar penuh. Mode ujian terkunci aktif.', 'Mulai Layar Penuh')); } catch (x) { }
    const wake = () => { if (navigator.wakeLock && LK.on && !document.hidden) navigator.wakeLock.request('screen').then(w => { LK.wl = w; }).catch(() => { }); }; wake();
    history.pushState({ lk: 1 }, '', location.href); history.pushState({ lk: 2 }, '', location.href);
    const on = (t, f, tg = document) => { tg.addEventListener(t, f, true); LK.h.push([tg, t, f]); };
    on('popstate', () => { history.pushState({ lk: 1 }, '', location.href); viol('Tombol kembali ditekan'); }, window);
    on('beforeunload', ev => { ev.preventDefault(); ev.returnValue = ''; }, window);
    on('visibilitychange', () => { if (document.hidden) viol('Meninggalkan halaman ujian'); else wake(); });
    on('fullscreenchange', () => { if (!document.fullscreenElement && !$('lk-ov')) viol('Keluar dari layar penuh'); });
    ['contextmenu', 'copy', 'cut', 'paste', 'dragstart'].forEach(t => on(t, ev => ev.preventDefault()));
    on('keydown', ev => { const k = (ev.key || '').toLowerCase(); if (ev.key === 'F12' || ev.key === 'F5' || ((ev.ctrlKey || ev.metaKey) && 'cvxapsuw'.includes(k) && k.length === 1) || (ev.ctrlKey && ev.shiftKey && 'ijc'.includes(k))) ev.preventDefault(); });
    const st = document.createElement('style'); st.id = 'lk-st'; st.textContent = '#s-quiz{user-select:none;-webkit-user-select:none}#s-quiz textarea,#s-quiz input{user-select:text;-webkit-user-select:text}'; document.head.appendChild(st);
  }
  function lockOff() {
    if (!LK.on) return; LK.on = false; LK.h.forEach(([tg, t, f]) => tg.removeEventListener(t, f, true)); LK.h = [];
    ['lk-ov', 'lk-pill', 'lk-st'].forEach(i => { const x = $(i); if (x) x.remove(); });
    try { if (LK.wl) LK.wl.release(); } catch (x) { } try { if (document.fullscreenElement) document.exitFullscreen(); } catch (x) { }
  }
  function setupExam() {
    const ss = window.showS; window.showS = function (id) { ss(id); if (id === 's-quiz' && (window.RPT_Q || {}).lockMode) lockOn(); else lockOff(); };
    const bre = $('bre'); if (bre) { const ob = bre.onclick; bre.onclick = async () => { if (!(await useAttempt())) return; ob(); }; }
    const host = ($('i-end') && ($('i-end').closest('.grid') || $('i-end').parentElement)); if (!host || $('rp-card')) return;
    host.insertAdjacentHTML('afterend', `<div id="rp-card" class="mt-3 p-4 rounded-xl border bg-slate-50 space-y-3"><h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">🔒 Mode Ujian & Kesempatan Mengerjakan</h4>
      <label class="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" id="rp-lock" checked> Kunci layar siswa selama ujian (layar penuh, tombol kembali & salin-tempel dinonaktifkan)</label>
      <div class="flex items-center gap-2 text-sm"><span>Kumpulkan otomatis setelah</span><input id="rp-viol" type="number" min="0" value="3" class="w-16 px-2 py-1 border rounded-lg text-center"><span>pelanggaran (0 = hanya dicatat)</span></div>
      <div class="flex flex-wrap items-center gap-2 text-sm"><span>Kesempatan mengerjakan per siswa:</span><input id="rp-att" type="number" min="1" value="1" class="w-16 px-2 py-1 border rounded-lg text-center"><label class="flex items-center gap-1"><input type="checkbox" id="rp-unl"> tanpa batas</label></div>
      <p class="text-[10px] text-slate-500">Batas kesempatan hanya berlaku bila Data Siswa (daftar nama) sudah dimuat. Browser tidak bisa mematikan tombol daya atau mencegah semua gestur perangkat; untuk penguncian penuh, gunakan juga "Pin Layar" (Android) atau "Akses Terpandu" (iPhone/iPad).</p></div>`);
  }
  /* kelola kesempatan per kuis */
  async function attemptsUI(code) {
    try {
      const qd = (await db.collection('quizzes').doc(code).get()).data(), col = db.collection('quizzes').doc(code).collection('attempts'), snap = await col.get(), rows = []; snap.forEach(d => rows.push({ id: d.id, ...d.data() }));
      const o = document.createElement('div'); o.className = 'fixed inset-0 z-[200] bg-slate-900/60 flex items-center justify-center p-4'; document.body.appendChild(o);
      const draw = () => { o.innerHTML = `<div class="bg-white rounded-2xl p-5 w-full max-w-lg max-h-[85vh] overflow-y-auto space-y-3"><h3 class="font-extrabold">Kesempatan Mengerjakan — ${esc(qd.title)}</h3><div class="flex items-center gap-2 text-sm">Maks. per siswa: <input id="at-max" type="number" min="0" value="${qd.maxAttempts || 0}" class="w-16 px-2 py-1 border rounded-lg text-center"> <span class="text-[10px] text-slate-500">(0 = tanpa batas)</span><button id="at-save" class="px-3 py-1 bg-brand-700 text-white rounded-lg text-xs font-bold">Simpan</button></div><table class="w-full text-xs border-collapse"><tr class="bg-emerald-100"><th class="border p-1 text-left">Nama</th><th class="border p-1">Kelas</th><th class="border p-1">Dipakai</th><th class="border p-1"></th></tr>${rows.map((r, i) => `<tr><td class="border p-1">${esc(r.name)}</td><td class="border p-1 text-center">${esc(r.class)}</td><td class="border p-1 text-center">${r.count}</td><td class="border p-1 text-center"><button data-i="${i}" class="at-rs px-2 py-0.5 bg-amber-100 text-amber-800 rounded font-bold">Reset</button></td></tr>`).join('') || '<tr><td colspan="4" class="p-2 text-slate-400 text-center">Belum ada siswa yang memulai.</td></tr>'}</table><button id="at-x" class="w-full py-2 text-xs text-slate-500">Tutup</button></div>`;
        $('at-x').onclick = () => o.remove();
        $('at-save').onclick = async () => { const v = Math.max(0, parseInt($('at-max').value) || 0); await db.collection('quizzes').doc(code).update({ maxAttempts: v }); qd.maxAttempts = v; toast('Tersimpan', 'success'); };
        o.querySelectorAll('.at-rs').forEach(b => { b.onclick = async () => { const r = rows[+b.dataset.i]; await col.doc(r.id).delete(); rows.splice(+b.dataset.i, 1); toast('Kesempatan direset', 'success'); draw(); }; });
      }; draw();
    } catch (e) { toast('Gagal: ' + e.message, 'error'); }
  }
  return { qHtml, showProfile, pubOpts, setupExam, useAttempt, renderCharts, setupUI, setupUR, setupTypes, decorateList, joinRoster, roster };
})();
document.addEventListener('DOMContentLoaded', () => { RPT.setupUI(); RPT.setupUR(); RPT.setupTypes(); RPT.setupExam(); });
