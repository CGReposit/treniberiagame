<p align="center">
  <img src="assets/iberia-rail-co.png" width="124" height="124" alt="A red and cream electric train crossing the Iberian countryside">
</p>
<h1 align="center">Iberia Rail Co.</h1>
<p align="center"><strong>A railway management game set on the Iberian Peninsula</strong></p>
<p align="center">
  <a href="https://github.com/CGReposit/railtraingameiberia/raw/refs/heads/main/Iberia-Rail-Co-GitHub-Export.zip"><strong>Download the game</strong></a>
  · <a href="#your-first-line">How to play</a>
  · <a href="#the-fleet">Fleet guide</a>
</p>

You start with €1,450, one Cercanías train and a line between Madrid and Segovia. Extend the line north through Valladolid to León, head east through Guadalajara to Zaragoza, or follow the Guadiana from Mérida to Badajoz on your way to Lisboa. Carry passengers and freight to finance a network of **36 cities across Spain and Portugal**.

<p align="center">
  <img src="docs/network.svg" width="800" alt="The starting network of Iberia Rail Co. The Madrid–Segovia railway is open and 34 other cities are ready for expansion.">
</p>

## Your first line

Download and extract the ZIP, then open **`index.html`** in a browser. Keep the extracted files together. No installation or internet connection is required to play.

1. Choose a job in **Dispatch**. The first train runs between Madrid and Segovia. You collect the fare on arrival.
2. Select a city on the map or in **Stations** to see its price. Opening a station starts a new line. Select an existing station to pay for the track and connect them.
3. Use **Build track** to link two stations you already own. A service can travel through intermediate stations.
4. Buy a train in **Fleet**. Pick it in **Dispatch** before your next trip. Each passenger or freight unit takes one slot. You can run one delivery at a time.

Use **+** and **−** to zoom, drag the enlarged map to move around, and choose **Fit** for the full peninsula. You can also tab through stations and press Enter to select one.

Progress saves locally when browser storage is available. The downloaded game and hosted copies have separate saves.

## The fleet

| Service | Speed | Slots | Purchase price |
| --- | ---: | ---: | ---: |
| Cercanías | 82 km/h | 4 | Included |
| Renfe Regional | 112 km/h | 5 | €680 |
| Renfe AVE | 205 km/h | 5 | €1,450 |
| OUIGO | 190 km/h | 4 | €1,190 |
| iryo | 220 km/h | 6 | €1,780 |

The network is yours to design. Routes, travel times, capacities and prices are simplified for play. This is an independent game with no affiliation to the operators.

## Project files

| File | Purpose |
| --- | --- |
| [index.html](index.html) and [style.css](style.css) | Game screen and responsive layout |
| [game.js](game.js) | Dispatch, purchases, fleet management and local saves |
| [geography.js](geography.js) | Station coordinates, coastlines, borders and rivers |
| [map.js](map.js) | Map projection, pixel art, track routing and train movement |

The game is a static site. For GitHub Pages, select **Settings → Pages → Deploy from a branch**, then choose **main** and **/(root)**. To refresh the illustration after a map change, run `node scripts/preview.cjs` from the repository root. Node is only needed to regenerate the illustration.

## Map sources

The map uses [Natural Earth](https://www.naturalearthdata.com/) public domain [country boundaries](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson) and [river lines](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_rivers_lake_centerlines.geojson) at 1:50 million scale. The game uses a mainland extract with a small adjustment at the Tagus estuary. The illustrated hills and trees are decorative.

Station markers represent cities. Coordinate references include the [Instituto Geográfico Nacional](https://www.ign.es/web/resources/acercaDe/libDigPub/Anuario2027.pdf#page=162) for Spanish provincial capitals and the [Museo Nacional de Arte Romano](https://www.cultura.gob.es/mnromano/en/actividades/iconab/la-ciudad.html) for Mérida.
