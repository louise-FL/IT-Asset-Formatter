# IT Asset Accountability Form Formatter

Client-side web app (HTML + CSS + JavaScript). It fills in the **exact** ConnectOS Word template
(`template/COSID_-_IT_Asset_Receipt_-_NAME.docx`) from dropdowns and downloads the filled `.docx`.
No backend, database, login or API keys; nothing leaves the browser.

The template is never rebuilt or restyled. The app opens it, changes only the **Name**, **Position** and the
**7 asset rows** inside `word/document.xml`, and saves it. Header, footer, logo, wording, fonts, signature block
and every other file inside the .docx stay byte-for-byte identical.

## Deploy on GitHub Pages
1. Create a public repo and upload the contents of this folder (keep the folder structure).
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.
3. Open `https://<your-username>.github.io/<repo>/`.

To try it locally, serve the folder (e.g. `python3 -m http.server`) rather than double-clicking `index.html`
(browsers block loading the template from a file:// page).

## Changing the form
- **Edit the wording/layout:** open the template .docx in Word, change it, save it under the SAME file name,
  and replace it in `template/`. Keep the asset table (header + 7 rows) as the first table, and keep the
  "Name" and "Position" lines (each ending in the value that gets replaced).
- **Updating the asset list:** edit `js/asset-catalog.js` (`assetCatalog`, `autoNACategories`, `TOTAL_ROWS`, `AUTO_SELECT_SINGLE_OPTION`).

## PDF
Open the downloaded .docx in Word → File → Save As → PDF. This is exact. (The in-app preview is only an
approximation, so the app does not make PDFs itself.)

## Files
- `index.html` – editor + preview screens
- `css/styles.css` – app UI
- `js/app.js` – logic, validation, fills the template, preview, download · `js/asset-catalog.js` – the catalog
- `template/` – the official Word template (unchanged)
- `vendor/` – JSZip (MIT/GPLv3) and docx-preview (Apache-2.0), bundled
- `fonts/` – Poppins (OFL), used by the preview
