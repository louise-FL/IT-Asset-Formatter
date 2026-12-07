#!/usr/bin/env python3
"""Build template/base-form.pdf from the official Word template.

The app stamps Name, Position and the 7 asset rows on top of this PDF in the browser.
Run this again ONLY if you change the .docx template (needs LibreOffice + the Poppins fonts installed):

    python3 tools/build_base_pdf.py

It copies the .docx, empties Name / Position / the 7 asset rows (nothing else is touched),
converts that copy to PDF with LibreOffice, and saves it as template/base-form.pdf.
Alternative: do the same by hand in Word (clear those fields, File > Save As > PDF).
If the table or the Name/Position lines move, update the layout numbers (LAYOUT) in js/app.js.
"""
import os, shutil, subprocess, sys, tempfile, zipfile
from lxml import etree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, 'template', 'COSID_-_IT_Asset_Receipt_-_NAME.docx')
OUT = os.path.join(ROOT, 'template', 'base-form.pdf')
W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main'
q = lambda t: '{%s}%s' % (W, t)
TOTAL_ROWS = 7

def blank_document_xml(xml):
    root = etree.fromstring(xml)
    body = root.find(q('body'))
    tbl = next(body.iter(q('tbl')))
    for p in body.iter(q('p')):
        if any(a is tbl for a in p.iterancestors()):
            continue
        text = ''.join(t.text or '' for t in p.iter(q('t'))).strip()
        if text.startswith('Name') or text.startswith('Position'):
            runs = [r for r in p.iter(q('r')) if r.find(q('t')) is not None]
            last = runs[-1]
            for t in last.findall(q('t')):
                t.text = ''
    rows = tbl.findall(q('tr'))
    for tr in rows[1:TOTAL_ROWS + 1]:
        for tc in tr.findall(q('tc')):
            for p in tc.findall(q('p')):
                for r in p.findall(q('r')):
                    p.remove(r)
    return etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True)

def main():
    tmp = tempfile.mkdtemp()
    blank = os.path.join(tmp, 'blank.docx')
    with zipfile.ZipFile(SRC) as zin, zipfile.ZipFile(blank, 'w', zipfile.ZIP_DEFLATED) as zout:
        for item in zin.infolist():
            data = zin.read(item.filename)
            if item.filename == 'word/document.xml':
                data = blank_document_xml(data)
            zout.writestr(item, data)
    subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', tmp, blank], check=True,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    shutil.copy(os.path.join(tmp, 'blank.pdf'), OUT)
    print('wrote', OUT)

if __name__ == '__main__':
    sys.exit(main())
