/* =====================================================================
   ASSET CATALOG  —  edit this file to add, remove or change options.
   ---------------------------------------------------------------------
   assetCatalog : Description  ->  list of Brand/Model options.
                  Add a new category by adding a new key.
   autoNACategories : Descriptions whose Asset Number is automatically
                  "N/A" and locked.
   TOTAL_ROWS : number of asset rows on the form (the template has 7).
   ===================================================================== */

const assetCatalog = {
  "Laptop": [
    "Lenovo ThinkPad E14",
    "Dell Latitude 3420",
     "Acer TravelMate",
     "Macbook Pro"
  ],
  "Monitor": [
    "Lenovo ThinkVision E24",
     "Samsung F24T350FHE"
  ],
  "CPU": [
    "Lenovo ThinkCentre M70q"
  ],
  "UPS": [
    "APC 1000VA",
     "PROLINK RO851SFCU"
  ],
  "Keyboard": [
    "Lenovo/A4tech"
  ],
  "Mouse": [
    "Lenovo/A4tech"
  ],
  "Headset": [
    "SC60 EPOS/Sennheiser"
  ],
  "Webcam": [
    "A4tech"
  ],
   "Keyboard & Mouse": [
   "Lenovo/A4tech"
   ]
};

const autoNACategories = ["Keyboard", "Mouse", "Headset", "Webcam", "Keyboard & Mouse"];

const TOTAL_ROWS = 7;

/* If a category has exactly one Brand/Model, pick it automatically
   (still reset whenever the Description changes). Set to false to disable. */
const AUTO_SELECT_SINGLE_OPTION = true;
