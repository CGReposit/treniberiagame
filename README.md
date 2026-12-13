<p align="center">
  <img src="assets/iberia-rail-co.png" width="124" height="124" alt="A red and cream electric train crossing the Iberian countryside">
</p>
<h1 align="center">Iberia Rail Co.</h1>
<p align="center"><strong>A railway management game set on the Iberian Peninsula</strong></p>
<p align="center">
  <a href="https://github.com/CGReposit/treniberiagame/raw/refs/heads/main/Iberia-Rail-Co-GitHub-Export.zip"><strong>Download the game</strong></a>
  · <a href="#network-map">Network map</a>
  · <a href="#your-first-trip">How to play</a>
  · <a href="#the-fleet">Fleet guide</a>
</p>

Start with €1,450 and one Cercanías train. Reinvest your earnings from passenger and freight jobs to connect **44 cities across Spain and Portugal**.

## Network map

[![Map of 44 cities on the Iberian Peninsula. Three red lines connect Madrid to Segovia, Guadalajara and Toledo.](docs/network.png)](docs/network.svg)

**Red tracks** show your starting Cercanías routes from **Madrid** to **Segovia**, **Guadalajara** and **Toledo**. The **40 grey markers** show stations you can unlock.

[Open the full-size map](docs/network.svg)

Head north through Valladolid and León to Oviedo and Gijón, link Porto to Vigo and Compostela, or extend your railway south from Sevilla to Cádiz.

## Your first trip

Download and extract the ZIP, then open **`index.html`** in a browser. Keep the extracted files together. No installation or internet connection is required to play.

1. Choose a passenger job in **Dispatch**. Each of the three starting lines has a trip ready to go. You collect the fare on arrival.
2. Select a city on the map or in **Stations** to see its price. Opening a station starts a new line. Select an existing station to pay for the track and connect them.
3. Use **Build track** to link two stations you already own. A service can travel through intermediate stations.
4. Buy a train in **Fleet**. Pick it in **Dispatch** before your next trip. Each passenger or freight unit takes one slot. You can run one delivery at a time.

Use **+** and **−** to zoom, drag the enlarged map to move around, and choose **Fit** for the full peninsula. You can also tab through stations and press Enter to select one.

Progress saves locally when browser storage is available. The downloaded game and hosted copies have separate saves. Existing saves gain any missing Madrid Cercanías connections for free.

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

The game is a static site. For GitHub Pages, select **Settings → Pages → Deploy from a branch**, then choose **main** and **/(root)**.

To refresh both maps after a change, run these commands from the repository root with Node.js and Inkscape installed.

```sh
node scripts/preview.cjs
inkscape docs/network.svg --export-width=1600 --export-filename=docs/network.png
```

## Map sources

The map uses [Natural Earth](https://www.naturalearthdata.com/) public domain [country boundaries](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson) and [river lines](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_rivers_lake_centerlines.geojson) at 1:50 million scale. The game uses a mainland extract with a small adjustment at the Tagus estuary. The illustrated hills and trees are decorative.

Station markers represent cities. Coordinate references include the [Instituto Geográfico Nacional](https://www.ign.es/web/resources/acercaDe/libDigPub/Anuario2027.pdf#page=162), the [Museo Nacional de Arte Romano](https://www.cultura.gob.es/mnromano/en/actividades/iconab/la-ciudad.html) for Mérida and the [Xunta de Galicia](https://oficinaeconomicagalicia.xunta.gal/es/concellos/santiago-de-compostela/) for Santiago de Compostela.
