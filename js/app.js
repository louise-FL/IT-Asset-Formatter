/* IT Asset Accountability Form Formatter — all processing happens in the browser. */
(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const A4_PX = 210 / 25.4 * 96; // page width in CSS px
  const NA = 'N/A';

  const els = {
    name: $('empName'), position: $('empPosition'), body: $('assetBody'),
    err: $('errorBox'), editor: $('editor'), previewSection: $('previewSection'),
    scroller: $('previewScroller'), scaler: $('previewScaler'), formRoot: $('formRoot'),
    btnPreview: $('btnPreview'), btnClear: $('btnClear'), btnBack: $('btnBack'), btnExport: $('btnExport')
  };

  /* ---------- build the 7 editable rows (same 3 columns as the template) ---------- */
  const rows = [];
  function buildRows() {
    els.body.innerHTML = '';
    for (let i = 0; i < TOTAL_ROWS; i++) {
      const tr = document.createElement('tr');

      const num = document.createElement('input');
      num.type = 'text'; num.placeholder = 'Asset no.'; num.autocomplete = 'off';
      num.setAttribute('aria-label', 'Asset Number, row ' + (i + 1));

      const brand = document.createElement('select');
      brand.disabled = true;
      brand.setAttribute('aria-label', 'Model/Brand, row ' + (i + 1));

      const desc = document.createElement('select');
      desc.setAttribute('aria-label', 'Description, row ' + (i + 1));

      [num, brand, desc].forEach((c) => { const td = document.createElement('td'); td.appendChild(c); tr.appendChild(td); });
      els.body.appendChild(tr);

      const row = { num, brand, desc };
      rows.push(row);
      fillDescriptionOptions(row);
      resetBrand(row);

      desc.addEventListener('change', () => onDescriptionChange(row));
      [num, brand, desc].forEach((c) => c.addEventListener('input', () => c.classList.remove('invalid')));
    }
  }

  function fillDescriptionOptions(row) {
    row.desc.innerHTML = '';
    row.desc.appendChild(new Option('— Select description —', ''));
    Object.keys(assetCatalog).forEach((d) => row.desc.appendChild(new Option(d, d)));
  }

  function resetBrand(row, description) {
    const list = description ? (assetCatalog[description] || []) : [];
    row.brand.innerHTML = '';
    if (!description) {
      row.brand.appendChild(new Option('Pick description first', ''));
      row.brand.disabled = true;
    } else if (!list.length) {
      row.brand.appendChild(new Option('No models listed yet', ''));
      row.brand.disabled = true;
    } else {
      row.brand.appendChild(new Option('— Select brand/model —', ''));
      list.forEach((m) => row.brand.appendChild(new Option(m, m)));
      row.brand.disabled = false;
      if (AUTO_SELECT_SINGLE_OPTION && list.length === 1) row.brand.value = list[0];
    }
  }

  function onDescriptionChange(row) {
    const d = row.desc.value;
    resetBrand(row, d);                       // brand always resets when description changes
    row.brand.classList.remove('invalid');
    if (!d) {                                  // blank description = clear this row
      row.num.value = ''; row.num.disabled = false; row.num.placeholder = 'Asset no.';
    } else if (autoNACategories.includes(d)) { // designated peripherals
      row.num.value = NA; row.num.disabled = true;
    } else {                                   // restore editable + empty
      if (row.num.disabled) row.num.value = '';
      row.num.disabled = false;
    }
    row.num.classList.remove('invalid');
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- validation ---------- */
  function clearMarks() {
    els.err.hidden = true; els.err.innerHTML = '';
    document.querySelectorAll('.invalid').forEach((n) => n.classList.remove('invalid'));
  }
  function showErrors(list) {
    els.err.innerHTML = '<strong>Please fix the following:</strong><ul>' +
      list.map((m) => '<li>' + esc(m) + '</li>').join('') + '</ul>';
    els.err.hidden = false;
    els.err.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function validate() {
    clearMarks();
    const errors = [];
    const name = els.name.value.trim(), position = els.position.value.trim();
    if (!name) { errors.push('Employee Name is required.'); els.name.classList.add('invalid'); }
    if (!position) { errors.push('Position is required.'); els.position.classList.add('invalid'); }

    const complete = [];
    rows.forEach((r, i) => {
      const d = r.desc.value, b = r.brand.value, n = r.num.value.trim();
      const started = d || b || (n && !r.num.disabled);
      if (!started) return;                    // untouched row — ignored
      const na = autoNACategories.includes(d);
      const problems = [];
      if (!d) { problems.push('choose a Description'); r.desc.classList.add('invalid'); }
      if (d && !b) { problems.push('choose a Model/Brand'); r.brand.classList.add('invalid'); }
      if (d && !na && !n) { problems.push('enter the Asset Number'); r.num.classList.add('invalid'); }
      if (problems.length) errors.push('Row ' + (i + 1) + ': please ' + problems.join(' and ') + ' (or clear the row).');
      else complete.push({ number: na ? NA : n, brand: b, description: d });
    });
    if (!complete.length && !errors.some((e) => e.startsWith('Row'))) errors.push('Add at least one complete asset to the table.');
    return { errors, name, position, assets: complete };
  }

  /* ---------- build the PDF ----------
     template/base-form.pdf is the official COSID Word template exported to PDF with only
     Name, Position and the 7 asset rows left empty (see tools/build_base_pdf.py).
     The app stamps the typed values onto it, so everything else is exactly the template. */
  const BASE_PDF_URL = 'template/base-form.pdf';
  const FONT_URL = 'fonts/Poppins-Regular.ttf';
  // Positions in PDF points, measured from the TOP-LEFT of page 1 (A4 = 595.28 x 841.89).
  const LAYOUT = {
    pageHeight: 841.89,
    textColor: [0x42 / 255, 0x40 / 255, 0x43 / 255],       // #424043, same as the template text
    fontSize: 10, minFontSize: 6.5,
    valueX: 115.15,                                        // where the text after "Name : " / "Position : " starts
    nameBaseline: 141.5, positionBaseline: 156.5, valueMaxWidth: 538 - 115.15,
    firstRowBaseline: 221.1, rowStep: 26,                  // baseline of row 1, distance between rows
    cols: [{ center: 116.7, width: 109 }, { center: 285.9, width: 207 }, { center: 466.85, width: 132 }]
  };

  const bytesCache = {};
  async function loadBytes(url) {
    if (bytesCache[url]) return bytesCache[url];
    const res = await fetch(url);
    if (!res.ok) throw new Error(url + ' not found (' + res.status + ')');
    return (bytesCache[url] = await res.arrayBuffer());
  }

  // keep only characters the font has, so odd symbols never crash the export
  function drawable(font, text) {
    let out = '';
    for (const ch of text) { try { font.widthOfTextAtSize(ch, 10); out += ch; } catch (e) { out += '?'; } }
    return out;
  }

  async function buildPdf(data) {
    const { PDFDocument, rgb } = PDFLib;
    const pdf = await PDFDocument.load(await loadBytes(BASE_PDF_URL));
    pdf.registerFontkit(fontkit);
    const font = await pdf.embedFont(await loadBytes(FONT_URL), { subset: true });
    const page = pdf.getPage(0);
    const color = rgb(...LAYOUT.textColor);

    function stamp(text, baseline, centerX, maxWidth, leftX) {
      text = drawable(font, text);
      if (!text) return;
      let size = LAYOUT.fontSize;
      while (size > LAYOUT.minFontSize && font.widthOfTextAtSize(text, size) > maxWidth) size -= 0.25;
      const w = font.widthOfTextAtSize(text, size);
      const x = leftX !== undefined ? leftX : centerX - w / 2;
      page.drawText(text, { x, y: LAYOUT.pageHeight - baseline, size, font, color });
    }

    stamp(data.name, LAYOUT.nameBaseline, 0, LAYOUT.valueMaxWidth, LAYOUT.valueX);
    stamp(data.position, LAYOUT.positionBaseline, 0, LAYOUT.valueMaxWidth, LAYOUT.valueX);

    data.assets.slice(0, TOTAL_ROWS).forEach((a, i) => {
      const base = LAYOUT.firstRowBaseline + i * LAYOUT.rowStep;
      [a.number, a.brand, a.description].forEach((txt, c) =>
        stamp(txt, base, LAYOUT.cols[c].center, LAYOUT.cols[c].width));
    });

    pdf.setTitle(safeBase(data.name));
    return pdf.save();   // Uint8Array
  }

  /* ---------- preview (renders the finished PDF itself) ---------- */
  let snapshot = null, pdfBytes = null;

  async function renderPreview(bytes) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js';
    const doc = await pdfjsLib.getDocument({ data: bytes.slice(0) }).promise;
    els.formRoot.innerHTML = '';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    for (let n = 1; n <= doc.numPages; n++) {
      const pg = await doc.getPage(n);
      const base = pg.getViewport({ scale: 1 });
      const scale = (A4_PX / base.width) * 1.5 * dpr;      // crisp render, shown at A4 CSS size
      const vp = pg.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(vp.width); canvas.height = Math.floor(vp.height);
      canvas.style.cssText = 'display:block;width:' + A4_PX + 'px;height:' + (A4_PX * base.height / base.width) + 'px;background:#fff' + (n > 1 ? ';margin-top:10px' : '');
      els.formRoot.appendChild(canvas);
      await pg.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise;
    }
  }

  function scalePreview() {
    els.scaler.style.transform = 'none';
    els.scaler.style.width = A4_PX + 'px';
    const s = Math.min(1, (els.scroller.clientWidth - 28) / A4_PX);
    els.scaler.style.transform = 'scale(' + s + ')';
    els.scaler.style.marginLeft = Math.max(0, (els.scroller.clientWidth - 28 - A4_PX * s) / 2) + 'px';
    els.scroller.style.height = (els.formRoot.offsetHeight * s + 28) + 'px';
  }

  async function showPreview() {
    const res = validate();
    if (res.errors.length) { showErrors(res.errors); return; }
    els.btnPreview.disabled = true; els.btnPreview.textContent = 'Preparing…';
    try {
      snapshot = res;
      pdfBytes = await buildPdf(res);
      els.editor.hidden = true; els.previewSection.hidden = false;
      await renderPreview(pdfBytes);
      scalePreview();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (e) {
      console.error(e);
      els.previewSection.hidden = true; els.editor.hidden = false;
      showErrors(['Sorry, the form could not be prepared: ' + e.message + ' (If you opened index.html directly, serve the folder or use the GitHub Pages link.)']);
    } finally {
      els.btnPreview.disabled = false; els.btnPreview.textContent = 'Preview Form';
    }
  }

  function backToEdit() {
    els.previewSection.hidden = true; els.editor.hidden = false;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  /* ---------- download ---------- */
  function safeBase(name) {
    return ('COSID - IT Asset Receipt - ' + name).replace(/[^\w\- .]+/g, '').replace(/\s+/g, ' ').trim();
  }

  function downloadPdf() {
    if (!snapshot || !pdfBytes) return;
    const url = URL.createObjectURL(new Blob([pdfBytes], { type: 'application/pdf' }));
    const a = document.createElement('a');
    a.href = url; a.download = safeBase(snapshot.name) + '.pdf';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------- clear ---------- */
  function clearForm() {
    if (!confirm('Clear the whole form? This removes the name, position and all assets.')) return;
    els.name.value = ''; els.position.value = '';
    rows.forEach((r) => { r.desc.value = ''; r.num.value = ''; r.num.disabled = false; resetBrand(r); });
    clearMarks(); snapshot = null; pdfBytes = null;
    els.previewSection.hidden = true; els.editor.hidden = false;
    els.name.focus();
  }

  /* ---------- init ---------- */
  buildRows();
  els.btnPreview.addEventListener('click', showPreview);
  els.btnBack.addEventListener('click', backToEdit);
  els.btnExport.addEventListener('click', downloadPdf);
  els.btnClear.addEventListener('click', clearForm);
  [els.name, els.position].forEach((i) => i.addEventListener('input', () => i.classList.remove('invalid')));
  window.addEventListener('resize', () => { if (!els.previewSection.hidden) scalePreview(); });
  })();
