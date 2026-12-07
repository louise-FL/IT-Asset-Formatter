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

  /* ---------- fill the EXACT Word template ----------
     The template file is never rebuilt or restyled: we open it, change only the
     Name, Position and the 7 asset rows inside word/document.xml, and save it. */
  const TEMPLATE_URL = 'template/COSID_-_IT_Asset_Receipt_-_NAME.docx';
  const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  let templateBuf = null;

  async function loadTemplate() {
    if (templateBuf) return templateBuf;
    const res = await fetch(TEMPLATE_URL);
    if (!res.ok) throw new Error('Template not found (' + res.status + ')');
    templateBuf = await res.arrayBuffer();
    return templateBuf;
  }

  const wEls = (node, tag) => Array.from(node.getElementsByTagNameNS(W_NS, tag));
  const textOf = (node) => wEls(node, 't').map((t) => t.textContent).join('');

  function makeRun(doc, text) {
    const r = doc.createElementNS(W_NS, 'w:r');
    const t = doc.createElementNS(W_NS, 'w:t');
    t.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
    t.textContent = text;
    r.appendChild(t);
    return r;
  }

  // replace the value after "Name :" / "Position :" (the last text run of that line)
  function setLineValue(doc, label, value) {
    const body = doc.getElementsByTagNameNS(W_NS, 'body')[0];
    const firstTable = wEls(body, 'tbl')[0];
    const p = wEls(body, 'p').find((para) =>
      !firstTable.contains(para) && textOf(para).trim().startsWith(label));
    if (!p) throw new Error('Could not find the "' + label + '" line in the template.');
    const runs = wEls(p, 'r').filter((r) => wEls(r, 't').length);
    const last = runs[runs.length - 1];
    const ts = wEls(last, 't');
    ts[0].textContent = value;
    ts[0].setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:space', 'preserve');
    ts.slice(1).forEach((t) => t.remove());
  }

  function setCell(doc, tc, text) {
    const p = wEls(tc, 'p')[0];
    wEls(p, 'r').forEach((r) => r.remove());     // drop whatever sample text was there
    if (text) p.appendChild(makeRun(doc, text)); // paragraph formatting from the template is kept
  }

  async function buildDocx(data) {
    const zip = await JSZip.loadAsync(await loadTemplate(), { createFolders: false });
    const xml = await zip.file('word/document.xml').async('string');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('Template XML could not be read.');

    setLineValue(doc, 'Name', data.name);
    setLineValue(doc, 'Position', data.position);

    const table = wEls(doc.documentElement, 'tbl')[0];
    const trs = Array.from(table.childNodes).filter((n) => n.localName === 'tr');
    if (trs.length < TOTAL_ROWS + 1) throw new Error('Template table has fewer than ' + TOTAL_ROWS + ' asset rows.');
    for (let i = 0; i < TOTAL_ROWS; i++) {
      const a = data.assets[i];
      const tcs = Array.from(trs[i + 1].childNodes).filter((n) => n.localName === 'tc');
      setCell(doc, tcs[0], a ? a.number : '');
      setCell(doc, tcs[1], a ? a.brand : '');
      setCell(doc, tcs[2], a ? a.description : '');
    }

    const out = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\r\n' + new XMLSerializer().serializeToString(doc.documentElement);
    zip.file('word/document.xml', out);
    return zip.generateAsync({ type: 'blob', mimeType: DOCX_MIME, compression: 'DEFLATE' });
  }

  /* ---------- preview (renders the filled .docx itself) ---------- */
  let snapshot = null, snapshotBlob = null;

  function scalePreview() {
    const wrap = els.formRoot.querySelector('.docx-wrapper');
    if (!wrap) return;
    const page = wrap.querySelector('section.docx');
    const pageW = page ? page.offsetWidth : A4_PX;
    els.scaler.style.transform = 'none';
    els.scaler.style.width = pageW + 'px';
    const s = Math.min(1, (els.scroller.clientWidth - 28) / pageW);
    els.scaler.style.transform = 'scale(' + s + ')';
    els.scroller.style.height = (els.formRoot.offsetHeight * s + 28) + 'px';
  }

  async function renderPreview(blob) {
    els.formRoot.innerHTML = '';
    await docx.renderAsync(blob, els.formRoot, null, {
      className: 'docx', inWrapper: true, ignoreWidth: false, ignoreHeight: false,
      ignoreFonts: false, breakPages: true, renderHeaders: true, renderFooters: true
    });
  }

  async function showPreview() {
    const res = validate();
    if (res.errors.length) { showErrors(res.errors); return; }
    els.btnPreview.disabled = true; els.btnPreview.textContent = 'Preparing…';
    try {
      snapshot = res;
      snapshotBlob = await buildDocx(res);
      els.editor.hidden = true; els.previewSection.hidden = false;
      await renderPreview(snapshotBlob);
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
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

  /* ---------- downloads ---------- */
  function safeBase(name) {
    return ('COSID - IT Asset Receipt - ' + name).replace(/[^\w\- .]+/g, '').replace(/\s+/g, ' ').trim();
  }

  function downloadDocx() {
    if (!snapshot || !snapshotBlob) return;
    const url = URL.createObjectURL(snapshotBlob);
    const a = document.createElement('a');
    a.href = url; a.download = safeBase(snapshot.name) + '.docx';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  /* ---------- clear ---------- */
  function clearForm() {
    if (!confirm('Clear the whole form? This removes the name, position and all assets.')) return;
    els.name.value = ''; els.position.value = '';
    rows.forEach((r) => { r.desc.value = ''; r.num.value = ''; r.num.disabled = false; resetBrand(r); });
    clearMarks(); snapshot = null; snapshotBlob = null;
    els.previewSection.hidden = true; els.editor.hidden = false;
    els.name.focus();
  }

  /* ---------- init ---------- */
  buildRows();
  els.btnPreview.addEventListener('click', showPreview);
  els.btnBack.addEventListener('click', backToEdit);
  els.btnExport.addEventListener('click', downloadDocx);
  els.btnClear.addEventListener('click', clearForm);
  [els.name, els.position].forEach((i) => i.addEventListener('input', () => i.classList.remove('invalid')));
  window.addEventListener('resize', () => { if (!els.previewSection.hidden) scalePreview(); });
  })();
