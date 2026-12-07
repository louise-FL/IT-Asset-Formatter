# IT Asset Accountability Form Formatter

Client-side web app (HTML + CSS + JavaScript). Pick the assets from dropdowns, preview the ConnectOS
"IT Asset Receipt", and export it as an A4 **PDF**. No backend, database, login or API keys; nothing leaves the browser.

## How the PDF is made (uses your exact Word template)
`template/COSID_-_IT_Asset_Receipt_-_NAME.docx` is the official template and is never edited or recreated.
Browsers cannot turn a .docx into a PDF accurately, so the template is exported to PDF **once**
(`template/base-form.pdf`, made from that exact .docx with only Name, Position and the 7 asset rows left empty).
In the browser the app stamps the typed values onto that PDF, so the logo, header, footer, wording, fonts and
signature block are exactly the template's.

## Deploy on GitHub Pages
1. Create a public repo and upload the contents of this folder (keep the folder structure).
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.
3. Open `https://<your-username>.github.io/<repo>/`.

To try it locally, serve the folder (e.g. `python3 -m http.server`) rather than double-clicking `index.html`.

## If you change the Word template
1. Edit the .docx in Word and save it under the SAME file name in `template/`.
2. Rebuild the base PDF: `python3 tools/build_base_pdf.py` (needs Python + lxml, LibreOffice and the Poppins fonts).
   Or do it by hand: clear Name, Position and the 7 asset rows, then File → Save As → PDF as `template/base-form.pdf`.
3. If the Name/Position lines or the table moved, adjust the numbers in `LAYOUT` at the top of the PDF section in `js/app.js`
   (positions are in PDF points from the top-left of page 1).

## Updating the asset list
Edit `js/asset-catalog.js`: `assetCatalog`, `autoNACategories`, `TOTAL_ROWS` (7), `AUTO_SELECT_SINGLE_OPTION`.

## Files
- `index.html` – editor + preview screens · `css/styles.css` – app UI
- `js/app.js` – logic, validation, PDF stamping, preview · `js/asset-catalog.js` – the catalog
- `template/` – the Word template (unchanged) and `base-form.pdf` (exported from it)
- `tools/build_base_pdf.py` – rebuilds `base-form.pdf` from the .docx
- `vendor/` – pdf-lib (MIT), fontkit (MIT), pdf.js (Apache-2.0), bundled
- `fonts/` – Poppins (OFL): woff2 for the app UI, `Poppins-Regular.ttf` embedded in the PDF
