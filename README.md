# Traseu optim

Aplicație web (PWA-style, optimizată pentru iPhone) care planifică cel mai bun traseu printr-o listă de puncte
încărcate din fișiere **KMZ/KML**, cu navigare vocală, trafic live (TomTom), limite de viteză și semne rutiere
(OpenStreetMap), clădiri 3D cu ferestre simulate la zoom apropiat (cu rezervă OpenStreetMap dacă TomTom nu este disponibil) și mod GPS liber.

Nu are dependențe de build: este HTML + CSS + JavaScript simplu. Harta folosește [MapLibre GL](https://maplibre.org/) din CDN.

## Rulare locală

Orice server static merge (geolocația cere HTTPS sau `localhost`):

```bash
python3 -m http.server 8080
# deschide http://localhost:8080
```

## Publicare pe GitHub Pages

1. Pune tot conținutul acestui folder în repository.
2. *Settings → Pages → Deploy from a branch → `main` / `(root)`*.
3. Adaugă `icon.png` (180×180) în rădăcină pentru iconița de pe ecranul principal iOS.

## Structura proiectului

```
index.html            # doar structura (HTML); încarcă CSS și JS în ordine
css/                  # stiluri, în ordinea cascadei (numerotate)
js/
  core/               # state.js (stare + config), storage.js, progress.js
  data/               # kml.js – citire KMZ/KML
  ui/                 # list, settings, sheet, point-card, map-controls
  location/           # locația de start (GPS / IP / manual)
  routing/            # tomtom.js (matrice, trafic), osrm.js (rute, calcul)
  map/                # helpers, style (TomTom/OSM, 3D, satelit), init
  nav/                # guidance (instrucțiuni, voce), loop (cameră), session
  road/               # signs.js – semne și restricții (Overpass)
  traffic/            # lane.js (flux live), delays.js (întârzieri, demo)
  app/                # resume.js – revenire în aplicație
  gps/                # free.js (căutare/destinație), route.js (traseu GPS)
  main.js             # pornirea aplicației
tools/build.py        # build opțional pentru producție
```

### Important: ordinea încărcării

Fișierele JS sunt scripturi clasice (nu module ES) care împart același scop global, deci **ordinea din `index.html`
contează** (`defer` păstrează ordinea). `core/state.js` se încarcă primul, `main.js` ultimul.
Când adaugi un fișier nou, pune-l în `index.html` după fișierele de care depinde.

## Build de producție (opțional)

```bash
python3 tools/build.py
```

Generează `dist/` cu un singur `app.css` și un singur `app.js` (mai puține cereri HTTP). Dacă ai
[esbuild](https://esbuild.github.io/) instalat, fișierele sunt și minificate automat. Citește ordinea direct
din `index.html`, deci nu trebuie să întreții o a doua listă.

## Chei și date

- Cheia TomTom (opțională) se introduce din *Setări* și se păstrează doar în `localStorage` pe dispozitiv. Nu o pune în cod.
- Toate datele (hărți, progres, setări) rămân local în browser. *Setări → Șterge toate datele* le elimină.
