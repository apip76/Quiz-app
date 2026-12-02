/* report.js — Laporan, grafik 3D, cetak soal, data siswa (menempel pada index.html) */
const RPT = (() => {
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ld = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } };
  const cfg = () => ld('rptCfg', { school: '', head: '', headNip: '', teacher: '', teacherNip: '' });
  const roster = () => ld('rptRoster', []);
  const PAL = ['#2563eb', '#16a34a', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];
  const TYPES = [['PG', 'Pilihan Ganda', 'bar'], ['BS', 'Benar / Salah', 'donut'], ['AN', 'Isian Singkat (Anagram)', 'pie']];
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
  function chart3D(shape, items, title) {
    const W = 330, H = 210, tot = items.reduce((a, b) => a + b.v, 0);
    let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;font-family:Arial,sans-serif"><text x="${W / 2}" y="14" text-anchor="middle" font-size="11" font-weight="700" fill="#1e293b">${esc(title)}</text>`;
    if (!tot) return s + `<text x="${W / 2}" y="110" text-anchor="middle" font-size="11" fill="#94a3b8">Belum ada data</text></svg>`;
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
    items.filter(i => i.v > 0).forEach(it => { const a1 = a + Math.min(it.v / tot, .9999) * 2 * Math.PI; sl.push({ ...it, a0: a, a1 }); a = a1; });
    const P = (r1, r2, an, dy) => `${(cx + r1 * Math.cos(an)).toFixed(1)},${(cy + dy + r2 * Math.sin(an)).toFixed(1)}`;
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
      const p = panels(t, qa);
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
    return `<div style="margin-top:28px;break-inside:avoid;font-size:12px"><div style="text-align:right;margin-bottom:6px">........................, ${today()}</div><div style="display:flex;justify-content:space-between">${b('Mengetahui,<br>Kepala Sekolah', c.head, c.headNip)}${b('<br>Guru Mata Pelajaran', c.teacher, c.teacherNip)}</div></div>`;
  }
  function openPrint(html, title) {
    const w = window.open('', '_blank');
    if (!w) { toast('Pop-up diblokir. Izinkan pop-up lalu ulangi.', 'warn'); return; }
    w.document.write(`<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>${esc(title)}</title><style>@page{size:A4;margin:14mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;font-size:12px;color:#0f172a;-webkit-print-color-adjust:exact;print-color-adjust:exact}table{width:100%;border-collapse:collapse;margin:6px 0}th,td{border:1px solid #64748b;padding:4px 6px;text-align:left}th{background:#dcfce7}.kop{text-align:center;border-bottom:3px double #000;padding-bottom:6px;margin-bottom:10px}${CSS}</style></head><body>${html}<script>setTimeout(()=>print(),500)<\/script></body></html>`);
    w.document.close();
  }
  function pdf() {
    const quiz = analQuizData, res = analResults; if (!quiz || !res.length) { toast('Pilih kuis yang sudah ada hasilnya!', 'warn'); return; }
    const c = cfg(), kkm = quiz.kkm || 75, sc = res.map(r => r.score || 0), n = res.length;
    const avg = Math.round(sc.reduce((a, b) => a + b, 0) / n), lulus = sc.filter(s => s >= kkm).length;
    const qa = qStats(quiz, res), sorted = [...res].sort((a, b) => (b.score || 0) - (a.score || 0));
    let h = `<div class="kop"><div style="font-size:16px;font-weight:700">${esc(c.school) || 'NAMA SEKOLAH'}</div><div style="font-size:13px">LAPORAN HASIL & ANALISIS PENILAIAN</div></div>` +
      `<table><tr><td width="22%">Judul Kuis</td><td>${esc(quiz.title)}</td><td width="18%">Mata Pelajaran</td><td>${esc(quiz.subject)}</td></tr><tr><td>Kelas</td><td>${esc(quiz.target)}</td><td>KKM</td><td>${kkm}</td></tr>` +
      `<tr><td>Peserta</td><td>${n}</td><td>Jumlah Soal</td><td>${(quiz.questions || []).length}</td></tr><tr><td>Rata-rata</td><td>${avg}</td><td>Tertinggi / Terendah</td><td>${Math.max(...sc)} / ${Math.min(...sc)}</td></tr><tr><td>Tuntas</td><td>${lulus} (${Math.round(lulus / n * 100)}%)</td><td>Remedial</td><td>${n - lulus}</td></tr></table>` +
      chartsHTML(quiz, res) +
      `<h3 style="margin:14px 0 4px;page-break-before:always">Peringkat Siswa</h3><table><tr><th>No</th><th>Nama</th><th>Kelas</th><th>Benar</th><th>Salah</th><th>Nilai</th><th>Status</th></tr>${sorted.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r.name)}</td><td>${esc(r.class)}</td><td>${r.correct || 0}</td><td>${r.wrong || 0}</td><td><b>${r.score || 0}</b></td><td>${r.score >= kkm ? 'TUNTAS' : 'REMEDIAL'}</td></tr>`).join('')}</table>` +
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
    const sig = (ws, span) => { ws.addRow([]); const d = ws.addRow([]); d.getCell(span).value = '........................, ' + today(); d.getCell(span).alignment = { horizontal: 'right' };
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
    ws = wb.addWorksheet('Peringkat'); title(ws, 'DAFTAR NILAI: ' + (quiz.title || ''), 7);
    table(ws, ['No', 'Nama', 'Kelas', 'Benar', 'Salah', 'Nilai', 'Status'], [...res].sort((a, b) => (b.score || 0) - (a.score || 0)).map((r, i) => [i + 1, r.name || '', r.class || '', r.correct || 0, r.wrong || 0, r.score || 0, r.score >= kkm ? 'TUNTAS' : 'REMEDIAL']), [6, 30, 10, 10, 10, 10, 14]); sig(ws, 7);
    // 3 Analisis soal
    ws = wb.addWorksheet('Analisis Soal'); title(ws, 'ANALISIS BUTIR SOAL', 8);
    table(ws, ['No', 'Jenis', 'Bab', 'Kesulitan', 'Soal', 'Dijawab', 'Benar', '% / Kualitas'], qa.map(x => [x.i + 1, x.q.type, x.q.bab || '', x.q.difficulty, x.q.q, x.at, x.ok, x.rate === null ? '-' : x.rate + '% - ' + qual(x.rate)]), [6, 8, 18, 12, 60, 10, 10, 22]); sig(ws, 8);
    const buf = await wb.xlsx.writeBuffer(), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = `Laporan_${(quiz.title || 'Kuis').replace(/[^\w]+/g, '_')}.xlsx`; a.click(); URL.revokeObjectURL(a.href); toast('Excel diunduh!', 'success');
  }

  /* ---------- cetak soal ---------- */
  async function printQuiz(code) {
    try {
      const d = (await db.collection('quizzes').doc(code).get()).data(), c = cfg(), qs = d.questions || [];
      const key = confirm('Sertakan halaman KUNCI JAWABAN untuk guru?');
      const by = t => qs.filter(q => q.type === t);
      const L = ['A', 'B', 'C', 'D'];
      let h = `<div class="kop"><div style="font-size:15px;font-weight:700">${esc(c.school) || 'NAMA SEKOLAH'}</div><div>${esc(d.title)} — ${esc(d.subject)} — ${esc(d.target)}</div></div>` +
        `<table style="margin-bottom:10px"><tr><td width="50%">Nama : ..........................................</td><td>Kelas : ....................</td></tr><tr><td colspan="2">Hari/Tanggal : .................................. &nbsp; Waktu: ${d.duration || 60} menit</td></tr></table>`;
      const pg = by('PG'), bs = by('BS'), an = by('AN');
      if (pg.length) h += `<h4 style="margin:10px 0 4px">A. PILIHAN GANDA <small>(Pilih satu jawaban yang paling tepat)</small></h4>` + pg.map((q, i) => `<div style="margin:6px 0;break-inside:avoid"><div>${i + 1}. ${esc(q.q)}</div>${(q.options || []).map((o, k) => `<div style="margin-left:22px">${L[k]}. ${esc(o)}</div>`).join('')}</div>`).join('');
      if (bs.length) h += `<h4 style="margin:12px 0 4px">B. BENAR / SALAH <small>(Lingkari B jika benar, S jika salah)</small></h4>` + bs.map((q, i) => `<div style="margin:6px 0;break-inside:avoid;display:flex;gap:8px"><div style="flex:1">${i + 1}. ${esc(q.q)}</div><div style="white-space:nowrap">B &nbsp;&nbsp; S</div></div>`).join('');
      if (an.length) h += `<h4 style="margin:12px 0 4px">C. ISIAN SINGKAT <small>(Susun/isi jawaban yang tepat)</small></h4>` + an.map((q, i) => `<div style="margin:8px 0;break-inside:avoid"><div>${i + 1}. ${esc(q.q)}</div><div style="margin-left:22px;margin-top:6px">Jawab: ..........................................................</div></div>`).join('');
      if (key) h += `<div style="page-break-before:always"><h3>KUNCI JAWABAN — ${esc(d.title)}</h3>` + [['A. PG', pg, q => L[q.answer]], ['B. Benar/Salah', bs, q => q.answer === 0 ? 'BENAR' : 'SALAH'], ['C. Isian Singkat', an, q => q.answer]].map(([n, a, f]) => a.length ? `<p><b>${n}</b></p><p>${a.map((q, i) => `${i + 1}. ${esc(f(q))}`).join(' &nbsp;|&nbsp; ')}</p>` : '').join('') + '</div>';
      openPrint(h, 'Soal ' + (d.title || ''));
    } catch (e) { toast('Gagal memuat soal: ' + e.message, 'error'); }
  }

  /* ---------- data siswa (roster) ---------- */
  function joinRoster(d) {
    const r = d.roster || []; if (!r.length) return;
    let dl = $('rp-dl'); if (!dl) { dl = document.createElement('datalist'); dl.id = 'rp-dl'; document.body.appendChild(dl); }
    const inp = $('jn'), sel = $('jk'), fill = () => { dl.innerHTML = r.filter(x => !sel.value || x.class === sel.value).map(x => `<option value="${esc(x.name)}">`).join(''); };
    inp.setAttribute('list', 'rp-dl'); inp.placeholder = 'Pilih nama dari daftar...'; sel.onchange = fill; fill();
    const btn = $('bgo'), orig = btn.onclick;
    btn.onclick = () => {
      const nm = inp.value.trim().toLowerCase(), m = r.find(x => x.name.toLowerCase() === nm);
      if (!m) { toast('Nama tidak ada di daftar siswa. Pilih dari daftar!', 'error'); return; }
      if (sel.value && m.class !== sel.value) { toast(`Nama ini terdaftar di kelas ${m.class}.`, 'error'); return; }
      inp.value = m.name; orig();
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
    pn.innerHTML = `<div class="bg-white p-4 rounded-xl border space-y-3"><h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">🏫 Identitas untuk Laporan & Cetak Soal</h4><div class="grid sm:grid-cols-2 gap-3">${inp('rc-school', 'Nama Sekolah', c.school)}<div></div>${inp('rc-head', 'Nama Kepala Sekolah', c.head)}${inp('rc-headnip', 'NIP Kepala Sekolah', c.headNip)}${inp('rc-teacher', 'Nama Guru', c.teacher)}${inp('rc-teachernip', 'NIP Guru', c.teacherNip)}</div><button id="rc-save" class="px-4 py-2 bg-brand-700 text-white font-bold rounded-xl text-xs">💾 Simpan Identitas</button></div>` +
      `<div class="bg-white p-4 rounded-xl border space-y-3"><h4 class="text-xs font-extrabold uppercase tracking-wider text-slate-700">👥 Data Siswa (daftar nama untuk kuis online)</h4><p class="text-[11px] text-slate-500">Unggah file Excel/CSV: kolom A = Nama, kolom B = Kelas. Saat kuis dipublikasikan, siswa hanya bisa memilih nama dari daftar ini.</p><input type="file" id="rc-file" accept=".xlsx,.xls,.csv" class="text-xs"><div id="rc-info" class="text-xs font-semibold text-emerald-700"></div><div class="flex gap-2"><button id="rc-tpl" class="px-3 py-1.5 bg-slate-100 border rounded-lg text-[11px] font-bold">⬇️ Template</button><button id="rc-clr" class="px-3 py-1.5 bg-rose-100 text-rose-800 rounded-lg text-[11px] font-bold">🗑️ Kosongkan</button></div></div>`;
    host.appendChild(pn);
    const info = () => { const r = roster(); $('rc-info').textContent = r.length ? `✅ ${r.length} siswa dimuat (${[...new Set(r.map(x => x.class))].join(', ')})` : 'Belum ada data siswa.'; }; info();
    tb.onclick = () => { document.querySelectorAll('.gt').forEach(x => { x.classList.remove('border-brand-600', 'text-brand-800', 'bg-white'); x.classList.add('border-transparent', 'text-slate-500'); }); tb.classList.add('border-brand-600', 'text-brand-800', 'bg-white'); document.querySelectorAll('.gtc').forEach(x => x.classList.add('hidden')); pn.classList.remove('hidden'); };
    $('rc-save').onclick = () => { localStorage.setItem('rptCfg', JSON.stringify({ school: $('rc-school').value.trim(), head: $('rc-head').value.trim(), headNip: $('rc-headnip').value.trim(), teacher: $('rc-teacher').value.trim(), teacherNip: $('rc-teachernip').value.trim() })); toast('Identitas disimpan!', 'success'); };
    $('rc-file').onchange = e => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = ev => {
      const wb = XLSX.read(ev.target.result, { type: 'array' }), rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1 });
      const list = rows.filter(r => r[0] && !/^nama/i.test(String(r[0]).trim())).map(r => ({ name: String(r[0]).trim(), class: String(r[1] ?? 'Umum').trim() }));
      localStorage.setItem('rptRoster', JSON.stringify(list)); info(); toast(`${list.length} siswa dimuat`, 'success'); }; rd.readAsArrayBuffer(f); };
    $('rc-clr').onclick = () => { if (confirm('Kosongkan data siswa?')) { localStorage.removeItem('rptRoster'); info(); } };
    $('rc-tpl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\uFEFFNama,Kelas\nAhmad Fauzi,6A\nSiti Aisyah,6A\nBudi Santoso,6B\n'], { type: 'text/csv' })); a.download = 'template_data_siswa.csv'; a.click(); };
  }
  function decorateList() {
    document.querySelectorAll('#ql > div').forEach(card => {
      if (card.querySelector('.rp-pr')) return; const m = card.innerHTML.match(/dQ\('([A-Z0-9]+)'\)/); if (!m) return;
      const b = document.createElement('button'); b.className = 'rp-pr px-2 py-1 bg-amber-100 text-amber-800 rounded text-[9px] font-bold hover:bg-amber-200'; b.textContent = '🖨️Cetak Soal'; b.onclick = () => printQuiz(m[1]);
      card.querySelector('.shrink-0').prepend(b);
    });
  }
  return { renderCharts, setupUI, decorateList, joinRoster, roster };
})();
document.addEventListener('DOMContentLoaded', RPT.setupUI);
