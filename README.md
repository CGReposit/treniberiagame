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

Start with €1,450 and one Cercanías train. Reinvest your earnings from passenger and freight jobs to connect **55 cities across Spain and Portugal**.

## Network map

The **red ferroviaria** has 80 links, including 28 high-speed corridors. You start with three Cercanías lines from **Madrid** to **Segovia**, **Guadalajara** and **Toledo**.

[![Iberia Rail Co. map with all 55 cities, high-speed and conventional lines, and the three starting routes around Madrid.](docs/network.png)](docs/network.svg)

**Red tracks** are open. **Navy lines** are high-speed corridors and **thin terracotta lines** are conventional routes. Pick a city to see the lowest-cost extension in **turquoise**.

**Corredor Mediterráneo** (yellow in the game) connects Algeciras → Málaga → Granada → Almería → Murcia → Alicante → Valencia → Castellón → Tarragona → Barcelona → Girona. Open any of its ten links to unlock a dedicated service paying 50% extra over your longest continuous section.

[Open the full-size map](docs/network.svg)

### City rankings

| Map symbol | Station group | Cities |
| --- | --- | --- |
| ★ | Major hubs | 1. Madrid · 2. Barcelona · 3. Valencia · 4. Bilbao · 5. Sevilla |
| ■ | Mid-sized cities | 6. Málaga · 7. Córdoba · 8. Granada · 9. A Coruña |
| ● | Other provincial capitals | 38 stations, ordered by the number of direct rail connections |
| ○ | Regional stops | Vigo, Compostela, Gijón, Mérida and Algeciras |
| ○ | Portugal | Lisboa, Porto and Faro |

The first three groups cover all 47 provincial capitals in mainland Spain. The rankings are game settings. Under **Stations**, compare cities by rank, number of connections, passenger demand or cost to connect.

A major hub starts with 5 demand points, a mid-sized city with 4, a provincial capital or Portuguese station with 3 and a regional stop with 2. Each open line adds 0.5 points at both ends, up to eight lines per station. Busier stations attract more passenger jobs. The fare includes €4 per combined demand point at the two endpoints when the job appears.

## Your first trip

Download and extract the ZIP, then open **`index.html`** in a browser. Keep the extracted files together. No installation or internet connection is required to play.

1. Choose a passenger job in **Dispatch**. Each of the three starting lines has a trip ready to go. You collect the fare on arrival.
2. Choose **Plan a line** to compare expansion costs, or select a destination on the map. The quote includes all missing stations and track. Build the next section or the whole route.
3. For an extra connection, select one of your open stations and choose a direct neighbour. The latest new line gets a passenger job in **Dispatch**. Trains follow the shortest open route by distance.
4. Buy a train in **Fleet**. Pick it in **Dispatch** before your next trip. Each passenger or freight unit takes one slot. You can run one delivery at a time.

Use **+** and **−** to zoom, drag the enlarged map to move around, and choose **Fit** for the full peninsula. You can also tab through stations and press Enter to select one.

Progress saves locally when browser storage is available. The downloaded game and hosted copies have separate saves. Earlier saves keep their trains, progress and direct tracks, including routes outside the new network.

## The fleet

| Service | Speed | Slots | Purchase price |
| --- | ---: | ---: | ---: |
| Cercanías | 82 km/h | 4 | Included |
| Renfe Regional | 112 km/h | 5 | €680 |
| Renfe AVE | 205 km/h | 5 | €1,450 |
| OUIGO | 190 km/h | 4 | €1,190 |
| iryo | 220 km/h | 6 | €1,780 |

Conventional lines have a 130 km/h speed limit in the game. Routes, travel times, capacities and prices are simplified for play. This is an independent game with no affiliation to the operators.

## Project files

| File | Purpose |
| --- | --- |
| [index.html](index.html) and [style.css](style.css) | Game screen and responsive layout |
| [game.js](game.js) | Dispatch, purchases, fleet management and local saves |
| [geography.js](geography.js) | Station coordinates, coastlines, borders and rivers |
| [network.js](network.js) | Corridors, city rankings, route planning and construction costs |
| [map.js](map.js) | Map projection, pixel art, track routing and train movement |

The game is a static site. For GitHub Pages, select **Settings → Pages → Deploy from a branch**, then choose **main** and **/(root)**.

To check the network and refresh the map, run these commands from the repository root with Node.js and Inkscape installed.

```sh
node scripts/check-network.cjs
node scripts/preview.cjs
inkscape docs/network.svg --export-width=1600 --export-filename=docs/network.png
```

## Map sources

The corridors take inspiration from the [Adif rail network maps](https://www.adif.es/documents/20124/0/20261211_03_DR_Adif_2027_Mapas.pdf/c65acadb-6825-a237-5f82-04596f5076fd?t=1796993419755#page=4). The game combines some sections, omits intermediate stops and simplifies junctions and cross-border links. The opening Cercanías routes are fictional.

The map uses [Natural Earth](https://www.naturalearthdata.com/) public domain [country boundaries](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson) and [river lines](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_rivers_lake_centerlines.geojson) at 1:50 million scale. The game uses a mainland extract with a small adjustment at the Tagus estuary. The illustrated hills and trees are decorative.

Station markers represent cities. Coordinate references include the [Instituto Geográfico Nacional](https://www.ign.es/web/resources/acercaDe/libDigPub/Anuario2027.pdf#page=162), the [Museo Nacional de Arte Romano](https://www.cultura.gob.es/mnromano/en/actividades/iconab/la-ciudad.html) for Mérida and the [Xunta de Galicia](https://oficinaeconomicagalicia.xunta.gal/es/concellos/santiago-de-compostela/) for Santiago de Compostela.

For background on the rail network along Spain’s Mediterranean coast, see [Corredor Mediterráneo](https://es.wikipedia.org/wiki/Corredor_Mediterr%C3%A1neo) on Spanish Wikipedia.
