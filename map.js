// A single projection keeps the rendered landscape, stops and rolling stock aligned.
function createAtlas({ stations, geography, madridCercanias, network }) {
  const width = 1280, height = 988;
  const project = ([lon, lat]) => [
    Math.round((640 + (lon + 3.1) * 85.18) * 10) / 10,
    Math.round((494 - (lat - 39.9) * 111.2) * 10) / 10
  ];
  const points = list => list.map(project);
  const line = list => 'M' + list.map(point => point.join(',')).join('L');
  const outline = points([...geography.coast, ...geography.frontier.slice(1)]);
  const positions = Object.fromEntries(stations.map(s => [s.id, project([s.lon, s.lat])]));
  const viewBox = `0 0 ${width} ${height}`;

  // Game links are schematic. Bend coastal routes inland where a chord would cross water.
  const inside = ([x, y]) => {
    let land = false;
    for (let i = 0, j = outline.length-1; i < outline.length; j = i++) {
      const [x1, y1] = outline[i], [x2, y2] = outline[j];
      if ((y1 > y) !== (y2 > y) && x < x1 + (y-y1)*(x2-x1)/(y2-y1)) land = !land;
    }
    return land;
  };
  const length = (a,b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
  const mix = (a,b,t) => [a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])];
  function onLand(a, b) {
    const n = Math.ceil(length(a,b) / 5);
    for (let i = 1; i < n; i++) if (!inside(mix(a,b,i/n))) return false;
    return true;
  }
  // Waypoints are bends only. They never unlock stations or add intermediate jobs.
  const inland = points([
    [-8.35,42.96],[-8.37,42],[-8.4,41.05],[-8.52,40.5],[-8.69,39.45],
    [-9.12,38.93],[-8.5,39.15],[-8.23,38.37],[-8.45,37.42],[-7.94,37.31],
    [-7.3,37.51],[-6.59,37.5],[-6,37.2],[-5.92,36.73],[-5.41,36.46],
    [-5.03,36.92],[-4.47,37.02],[-3.4,37.1],[-2.65,37.1],[-1.85,37.69],
    [-1.25,38.12],[-0.74,38.55],[-0.55,39.55],[-0.35,40],[-0.09,40.37],
    [0.35,40.91],[0.94,41.3],[1.84,41.46],[2.49,41.78],[2.11,41.9],
    [-2.84,42.92],[-3.97,43.04],[-5.52,43.18],[-7.49,43.06],
    [-6.2,39.81],[-3.58,40.1],[-3.7,38.3],[-1.65,41.1]
  ]);
  const visibility = new Map(), paths = new Map();
  function visible(a,b) {
    const key = a < b ? a+'|'+b : b+'|'+a;
    if (!visibility.has(key)) visibility.set(key, onLand(a,b));
    return visibility.get(key);
  }
  function routing(a,b) {
    if (visible(a,b)) return [a,b];
    const corners = [a,...inland,b], end = corners.length-1;
    const cost = corners.map(() => Infinity), previous = [], seen = new Set();
    cost[0] = 0;
    for (;;) {
      let next = -1, best = Infinity;
      for (let i = 0; i <= end; i++) {
        const estimate = cost[i]+length(corners[i],b);
        if (!seen.has(i) && estimate < best) { next = i; best = estimate; }
      }
      if (next === end) break;
      if (next === -1) return [a,b];
      seen.add(next);
      for (let i = 1; i <= end; i++) {
        const value = cost[next]+length(corners[next],corners[i])+8;
        if (!seen.has(i) && value < cost[i] && visible(corners[next],corners[i])) {
          cost[i] = value;
          previous[i] = next;
        }
      }
    }
    const route = [];
    for (let i = end; i !== undefined; i = previous[i]) route.unshift(corners[i]);
    return route;
  }
  // Visual guides only. Keep network distances, fares and existing saves unchanged.
  const guides = {
    'lugo leon':[[-7.25,42.84],[-6.57,42.63],[-6.04,42.66]],
    'ourense leon':[[-7.5,42.43],[-6.83,42.35],[-6.1,42.44]],
    'vigo porto':[[-8.54,42.01],[-8.76,41.73],[-8.59,41.42]],
    'porto lisboa':[[-8.57,40.86],[-8.4,40.24],[-8.62,39.46],[-9.23,39.06],[-9.22,38.84]],
    'malaga algeciras':[[-4.7,36.64],[-5.02,36.57],[-5.27,36.45],[-5.42,36.24]],
    'malaga granada':[[-4.36,37.01],[-4.08,37.12]],
    'cordoba granada':[[-4.53,37.65],[-4.33,37.32],[-3.97,37.25]],
    'cordoba malaga':[[-4.84,37.54],[-4.68,37.11]],
    'sevilla malaga':[[-5.67,37.19],[-5.13,37.19],[-4.78,36.92]],
    'jaen almeria':[[-3.28,37.65],[-2.81,37.41],[-2.52,37.05]],
    'granada almeria':[[-3.13,37.14],[-2.83,37.02]],
    'madrid jaen':[[-3.5,39.97],[-3.48,39.49],[-3.62,38.9],[-3.54,38.34]],
    'madrid albacete':[[-3.29,39.99],[-3.05,39.66],[-2.48,39.46]],
    'madrid caceres':[[-4.28,40.05],[-4.83,39.95],[-5.63,39.98],[-6.16,39.83]],
    'merida ciudad-real':[[-5.8,38.88],[-5.03,38.81],[-4.4,38.85]],
    'segovia zamora':[[-4.6,41.08],[-5.11,41.41]],
    'avila valladolid':[[-4.65,41.04],[-4.64,41.37]],
    'segovia valladolid':[[-4.27,41.31],[-4.55,41.5]],
    'guadalajara soria':[[-2.98,40.89],[-2.66,41.15],[-2.52,41.5]],
    'burgos bilbao':[[-3.54,42.68],[-3.13,42.95]],
    'burgos logrono':[[-3.31,42.39],[-2.88,42.41]],
    'pamplona zaragoza':[[-1.6,42.46],[-1.32,42.12],[-1.06,41.88]],
    'logrono zaragoza':[[-1.99,42.3],[-1.59,41.94],[-1.36,41.8]],
    'lleida barcelona':[[1.25,41.67],[1.84,41.62],[2.04,41.47]],
    'zaragoza tarragona':[[-.32,41.29],[.38,41.2],[.86,41.18]],
    'valencia alicante':[[-.42,39.14],[-.59,38.82],[-.57,38.57]],
    'albacete alicante':[[-1.46,38.82],[-.94,38.51]],
    'valencia castellon':[[-.28,39.69],[-.17,39.87]]
  };
  function railPath(route) {
    // Quadratic fillets stay within each bend's triangle and cannot overshoot.
    const fmt = p => p.map(x=>+x.toFixed(2)).join(',');
    let d = 'M'+fmt(route[0]);
    for (let i=1;i<route.length-1;i++) {
      const p=route[i], left=mix(p,route[i-1],.48), right=mix(p,route[i+1],.48);
      d+='L'+fmt(left)+'Q'+fmt(p)+' '+fmt(right);
    }
    return d+'L'+fmt(route.at(-1));
  }
  function track(a,b) {
    const key = [a,b].sort().join('/');
    if (!paths.has(key)) {
      const corridor = network.edge(a,b);
      const via = corridor && (guides[corridor.a+' '+corridor.b] ||
        guides[corridor.b+' '+corridor.a]?.slice().reverse() || corridor.via);
      const stops = corridor ? [positions[corridor.a], ...points(via), positions[corridor.b]] : [positions[a],positions[b]];
      const route = [stops[0]];
      for (let i=1;i<stops.length;i++) route.push(...(corridor ? [stops[i]] : routing(stops[i-1],stops[i]).slice(1)));
      paths.set(key, { from:corridor?.a || a, d:railPath(route) });
    }
    return paths.get(key);
  }


  // Pixel art symbols stay independent of the geographic outlines and station hit areas.
  function landscape() {
    const path = coords => line(points(coords));
    const scatter = (id, places) => places.map(([x,y,s=1]) =>
      `<use xlink:href="#${id}" transform="translate(${x} ${y}) scale(${s})"/>`).join('');
    const peaks = [
      [363,161,.67],[389,157,.8],[415,162,.78],
      [451,160,.84],[476,164,.55],[812,197,.62],[835,197,.88],[864,205,1.1],
      [888,210,.77],[918,214,.92],[947,215,.54],[1018,238,.67],[1040,237,.82],
      [341,445,.73],[371,431,.95],[399,423,.65],[421,413,.52],[517,413,.48],
      [682,374,.66],[705,370,.92],[731,380,.62],[757,376,.71],
      [569,824,.57],[647,837,.52],[666,840,.56]
    ];
    const forests = [
      [230,119,.85],[247,220],[331,243,.85],[497,207],[555,150,.9],[616,177,.8],
      [741,245],[790,232,.88],[1063,277,.65],[645,348],[240,281],[201,394,.85],
      [470,375,.71],[453,496],[280,502,.66],[195,559],[202,679],[272,724,.83],
      [369,671],[461,673,.87],[547,553,.85],[676,623,.75],[804,536,.83],
      [870,400,.85],[745,666,.9],[769,751,.8],[510,785,.66],[445,835,.9]
    ];
    return `<defs>
      <linearGradient id="ocean" x2="0.35" y2="1">
        <stop stop-color="#218cbf"/><stop offset="1" stop-color="#1166a7"/>
      </linearGradient>
      <linearGradient id="grass" x1="0.14" y1="0" x2=".49" y2="1">
        <stop stop-color="#68ad59"/><stop offset=".29" stop-color="#90c75f"/>
        <stop offset=".68" stop-color="#aad460"/><stop offset="1" stop-color="#d8cd62"/>
      </linearGradient>
      <linearGradient id="west" x2=".35" y2="1">
        <stop stop-color="#4ea971"/><stop offset="1" stop-color="#89c95e"/>
      </linearGradient>
      <linearGradient id="edge" x2="0" y2="1">
        <stop stop-color="#a1c9bc" stop-opacity=".36"/><stop offset="1" stop-color="#bdd6ac"/>
      </linearGradient>
      <pattern id="waves" width="157" height="96" patternUnits="userSpaceOnUse">
        <path d="M12 15h15v-3h14m-13 9h11m39 40h8v-3h16v3h8m-19 6h12" fill="none" stroke="#a3e6ee" stroke-width="2.6" opacity=".23"/>
      </pattern>
      <pattern id="grassTufts" width="78" height="62" patternUnits="userSpaceOnUse">
        <path d="M5 10h5v4H5zm37 33h8v3h-8zm10-6h4v4h-4z" fill="#387a43" opacity=".18"/>
        <path d="M55 12h7v4h-7zM11 45h4v4h-4z" fill="#fffebb" opacity=".35"/>
      </pattern>
      <g id="tree">
        <path fill="#44773c" d="M-3 -8h6V2h-6z"/>
        <path fill="#247a4a" d="M-3 -32h6v6h4v7h4v5H8v4h6v6h-28v-6h5v-4h-3v-5h5v-7h4z"/>
        <path fill="#46a253" d="M-3 -32h5v8h-4v8h-4v5h-7v-2h4v-3h-3v-3h5v-7h4z"/>
      </g>
      <g id="grove" opacity=".78">
        <use xlink:href="#tree" transform="translate(-13 0) scale(.7)"/>
        <use xlink:href="#tree" transform="translate(5 -4) scale(.91)"/>
        <use xlink:href="#tree" transform="translate(21 3) scale(.62)"/>
      </g>
      <g id="peak">
        <path fill="#6a8848" d="M-28 0v-6h5v-7h6v-8h5v-8h6v-9H5v9h6v8h6v8h6v7h6v6z"/>
        <path fill="#a5ad69" d="M-28 0v-6h5v-7h6v-8h5v-8h6v-9H1v18h-6v8h-6v9h-5V0z"/>
        <path fill="#fff2c7" d="M-12 -21v-8h6v-9H5v9h6v8H4v-4h-8v4z"/>
      </g>
      <g id="boat">
        <path fill="#144e79" d="M-22 4h44l-9 10h-26zM-2-29h3V6h-3z"/>
        <path fill="#fff8d5" d="M-5-26V0h-16z"/><path fill="#ffc554" d="M4-21V0h13z"/>
        <path stroke="#78d8e5" stroke-width="3" d="M-25 16h52m-59 6h12m7 0H9"/>
      </g>
      <path id="land" d="${line(outline)}Z"/>
      <clipPath id="inland"><use xlink:href="#land"/></clipPath>
    </defs>
    <rect x="-1200" y="-600" width="3680" height="2188" fill="url(#ocean)"/>
    <rect x="-1200" y="-600" width="3680" height="2188" fill="url(#waves)"/>
    <g stroke-linecap="round" stroke-linejoin="round" fill="none">
      <path d="${path(geography.coast)}" stroke="#39c6da" stroke-opacity=".35" stroke-width="44"/>
      <path d="${path(geography.coast)}" stroke="#6de1dd" stroke-width="21" stroke-opacity=".76"/>
      <path d="${path([...geography.context, ...geography.frontier.slice().reverse()])}Z" fill="url(#edge)"/>
      <use xlink:href="#land" fill="url(#grass)"/>
      <path d="${path(geography.portugal)}Z" fill="url(#west)"/>
      <path d="${path(geography.andorra)}Z" fill="#87b675" stroke="#447c58" stroke-width="1.8"/>
      <g clip-path="url(#inland)">
        <use xlink:href="#land" fill="url(#grassTufts)"/>
        <path d="${geography.rivers.map(path).join(' ')}" stroke="#4aa5bb" stroke-opacity=".8" stroke-width="3.7"/>
        ${scatter('grove',forests)}${scatter('peak',peaks)}
      </g>
      <path d="${path(geography.coast)}" stroke="#fff1a7" stroke-width="5"/>
      <path d="${path(geography.frontier)}" stroke="#416e51" stroke-width="3" stroke-dasharray="7 6"/>
      <path d="${path(geography.spainPortugal)}" stroke="#336d4c" stroke-width="4" stroke-dasharray="7 7"/>
    </g>
    <g text-anchor="middle" font-family="Verdana, sans-serif" font-weight="bold">
      <g fill="#255337" opacity=".64" font-size="24" letter-spacing="7">

        <text transform="translate(250 444) rotate(-79)" font-size="19" letter-spacing="4">PORTUGAL</text>
      </g>
      <g fill="#c6f4fc" font-size="19" opacity=".82" letter-spacing="4">
        <text transform="translate(54 421) rotate(-90)">ATLÁNTICO</text>
        <text transform="translate(1080 726) rotate(-22)">MEDITERRÁNEO</text>
        <text x="246" y="33" font-size="16">MAR CANTÁBRICO</text>
      </g>
      ${scatter('boat',[[108,507,.85],[1164,533],[770,914,.9],[95,797,.6]])}
      <g transform="translate(87 909)" font-size="18" fill="#eaffff">
        <path d="M0 0H200" stroke="#024260" stroke-width="9"/>
        <path d="M0 0h100" stroke="#edffff" stroke-width="9"/>
        <text y="29">0</text><text x="100" y="29">100</text><text x="204" y="29">200 km</text>
      </g>
    </g>`;
  }


  function stationMarkup(owned = new Set()) {
    // Adjust only labels, never station positions. Keep the two pairs of close coastal stops distinct.
    const custom = {
      bilbao:[0,-29], santander:[-29,-40], 'san-sebastian':[17,5,'start'],
      gijon:[-1,-21], oviedo:[-14,6,'end'], lugo:[0,-19],
      pontevedra:[-13,-4,'end'], vigo:[-14,13,'end'], compostela:[-14,6,'end'],
      ourense:[14,8,'start'], leon:[-17,-10,'end'], vitoria:[-17,6,'end'],
      burgos:[-19,-7,'end'], logrono:[-4,38,'end'], soria:[-17,-3,'end'],
      valladolid:[14,8,'start'], segovia:[15,0,'start'], avila:[-14,13,'end'],
      zamora:[-17,6,'end'], madrid:[-28,15,'end'], toledo:[-17,15,'end'],
      guadalajara:[16,1,'start'], cuenca:[16,7,'start'], teruel:[18,6,'start'],
      albacete:[18,8,'start'], huesca:[12,-18], zaragoza:[-16,25,'end'],
      lleida:[24,-22], tarragona:[18,31,'start'], barcelona:[24,10,'start'],
      cordoba:[-21,0,'end'], sevilla:[-23,-6,'end'], malaga:[22,24,'start'],
      cadiz:[-17,7,'end'], 'ciudad-real':[-30,-14,'end'],
      merida:[12,20,'start'], caceres:[-14,-9,'end'], badajoz:[-13,-10,'end'],
      almeria:[14,13,'start'], jaen:[17,7,'start'], murcia:[13,22,'start'],
      granada:[21,5,'start'], pamplona:[19,3,'start']
    };
    const offsets = { W: [-17,7,'end'], E: [17,7,'start'], N: [0,-19], S:[0,33] };
    return stations.map(({id,name,label}) => {
      const [x,y] = positions[id], p = network.profiles[id];
      const [dx,dy,anchor='middle'] = custom[id] || offsets[label];
      const compact = ['oviedo','gijon','vigo','pontevedra'].includes(id);
      const size = p.tier==='hub' ? 28 : p.tier==='mid' ? 24 : 21;
      const nameWidth = name.length * size * .59 + 5;
      const hitX = dx - (anchor==='middle'?nameWidth/2:anchor==='end'?nameWidth:0);
      const pin = p.tier==='hub' ?
        '<circle class="pin" r="18" fill="#ffce55"/><path class="core" d="M0-14 3.8-4.8 13-4 6 2 8 12 0 7 -8 12 -6 2 -13-4 -3.8-4.8Z"/>' :
        p.tier==='mid' ? '<rect class="pin" x="-13" y="-13" width="26" height="26" rx="4" fill="#fff2ae"/><rect class="core" x="-6" y="-6" width="12" height="12" rx="1"/>' :
        '<circle class="pin" r="'+(compact?8:10)+'" fill="#fffdee"/><circle class="core" r="'+(compact?3:4)+'"/>';
      return `<g data-city="${id}" data-tier="${p.tier}" class="city${owned.has(id)?' owned':''}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${name}">
        <title>${name} · ${p.label} · ${p.links} ${p.links===1?'link':'links'}</title>
        <circle r="${compact?11:19}" fill="#fff" opacity="0"/>
        <rect class="label-target" x="${hitX}" y="${dy-size}" width="${nameWidth}" height="${size+7}" fill="#fff" opacity="0"/>
        ${id==='santander'?'<path d="M0 0L-21-31" stroke="#173c48" stroke-width="3"/>':''}
        <circle class="focus" r="${p.tier==='hub'?24:18}" fill="none" stroke="#ffed50" stroke-width="6"/>
        ${pin}
        <text x="${dx}" y="${dy}" font-size="${size}" text-anchor="${anchor}">${name}</text>
      </g>`;
    }).join('\n');
  }
  const mapStyle = `
    .city { cursor:pointer; outline:none }
    .city text { font-family:Arial,sans-serif; font-weight:bold; fill:#fffef0; stroke:#173c48; stroke-width:5px; stroke-linejoin:round; paint-order:stroke; }
    .city[data-tier=hub] text { fill:#ffde72; stroke-width:7px }
    .city .focus { opacity:0 }
    .city .pin { stroke:#193949; stroke-width:3 }
    .city .core { fill:#18374a }
    .city.owned .pin { stroke:#952d21; stroke-width:4; fill:#fff3b7 }
    .city.owned .core { fill:#e53224 }
    .city[data-tier=regional] .core, .city[data-tier=pt] .core { opacity:0 }
    .city.owned circle.core { r:6px }
    .city[data-tier=regional].owned .pin, .city[data-tier=pt].owned .pin { stroke:#ed3022 }
    .city.owned text { fill:#fff2a1; stroke:#542a28 }
    .city.selected .focus, .city:focus-visible .focus, .city:hover .focus { opacity:1 }
    .city.selected .pin, .city:hover .pin { fill:#ffcf42 }
    .city.selected text, .city:hover text { fill:#ffe363; stroke:#182f3c }
    .corridor path, .track path { fill:none; stroke-linejoin:round; stroke-linecap:round }
    .corridor .rim { stroke:#fff5cb; stroke-width:7 }
    .corridor .line { stroke:#ad5445; stroke-width:3.6 }
    .corridor.express .rim { stroke-width:9 }
    .corridor.express .line { stroke:#243955; stroke-width:5.7 }
    .corridor.med .rim { stroke:#534422; stroke-width:12 }
    .corridor.med .line { stroke:#ffdc24; stroke-width:8 }
    .track.med .rail { stroke:#ffdf29; stroke-width:6 }
    .corridor.planned .rim { stroke:#1c3e45; stroke-width:12 }
    .corridor.planned .line { stroke:#56eeeb; stroke-width:7 }
    .track .ties { stroke:#642e2d; stroke-width:15; stroke-linecap:butt; stroke-dasharray:3 7 }
    .track .railbed { stroke:#fff3ca; stroke-width:10 }
    .track .rail { stroke:#eb3022; stroke-width:6 }
    .track.active .rail { stroke:#ffb22b }
  `;
  function corridorMarkup() {
    return [...network.edges.values()].sort((a,b)=>Number(!!a.med)-Number(!!b.med)||a.fast-b.fast).map(({a,b,fast}) => {
      const d = track(a,b).d;
      return `<g class="corridor${network.edge(a,b).med?" med":""}${fast?' express':''}" data-edge="${network.key(a,b)}">
        <path class="rim" d="${d}"/><path class="line" d="${d}"/></g>`;
    }).join('');
  }
  const trackMarkup = ([a,b]) => {
    const { d, from } = track(a,b);
    return `<g class="track${network.edge(a,b)?.med?" med":""}" data-pair="${[a,b].sort().join('/')}" data-from="${from}">
      <path d="${d}" class="ties"/><path d="${d}" class="railbed"/><path d="${d}" class="rail"/>
    </g>`;
  };
  function content(owned) {
    return `<style>${mapStyle}</style>
      <g pointer-events="none">${landscape()}</g>
      <g id="corridors" pointer-events="none">${corridorMarkup()}</g>
      <g id="rails" pointer-events="none"></g>
      <g id="cities">${stationMarkup(owned)}</g>
      <g id="engine" pointer-events="none" opacity="0">
        <circle r="24" fill="#122f43" stroke="#fff3ac" stroke-width="3"/>
        <path fill="#f84935" d="M-13 9V-12h5v-4H8v4h5V9z"/>
        <path fill="#fff5c3" d="M-13-3H13V7H-13zM-7 11h14v4H-7z"/>
        <path fill="#1e465b" d="M-10-10h8v9h-8zm12 0h8v9H2z"/>
        <path fill="#ffc900" d="M-10 2h5v5h-5zM5 2h5v5H5z"/>
      </g>`;
  }
  function preview() {
    const starterRails = madridCercanias.map(trackMarkup).join('');
    const art = content(new Set(madridCercanias.flat()))
      .replace('<g id="rails" pointer-events="none"></g>', starterRails)
      .replace(/^[ \t]+$/gm,'');
    return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1280" height="988" viewBox="${viewBox}">
      <title>Iberia Rail Co. • Red ferroviaria • Spain and Portugal</title>${art}</svg>`;
  }


  function mount(svg, chooseCity) {
    svg.setAttribute('viewBox',viewBox);
    svg.innerHTML = content();
    const markers = svg.querySelectorAll('[data-city]');
    const rails = svg.querySelector('#rails');
    const engine = svg.querySelector('#engine');
    const railByKey = new Map();
    const zoomIn = document.getElementById('zoom-in');
    const zoomOut = document.getElementById('zoom-out');
    const reset = document.getElementById('zoom-fit');
    let level = 1, cx = width/2, cy = height/2, drag, moved = false;
    function frame() {
      const w = width/level, h = height/level;
      cx = Math.max(w/2,Math.min(width-w/2,cx));
      cy = Math.max(h/2,Math.min(height-h/2,cy));
      svg.setAttribute('viewBox',`${cx-w/2} ${cy-h/2} ${w} ${h}`);
      svg.classList.toggle('zoomed',level>1);
      zoomIn.disabled = level >= 3;
      zoomOut.disabled = reset.disabled = level <= 1;
    }
    function zoom(delta) {
      level = Math.max(1,Math.min(3,level+delta));
      frame();
    }
    zoomIn.onclick = () => zoom(0.5);
    zoomOut.onclick = () => zoom(-0.5);
    reset.onclick = () => zoom(-3);
    svg.addEventListener('pointerdown', e => {
      if (!e.isPrimary || e.button !== 0) return;
      moved = false;
      if (level > 1) drag = { startX:e.clientX, startY:e.clientY, cx, cy, id:e.pointerId };
    });
    svg.addEventListener('pointermove', e => {
      if (!drag || drag.id !== e.pointerId) return;
      const dx = e.clientX-drag.startX, dy = e.clientY-drag.startY;
      if (!moved && Math.hypot(dx,dy)<6) return;
      moved = true;
      svg.setPointerCapture(e.pointerId);
      const scale = svg.getScreenCTM().a;
      cx = drag.cx - dx/scale;
      cy = drag.cy - dy/scale;
      frame();
    });
    for (const event of ['pointerup','pointercancel','lostpointercapture','pointerleave']) {
      svg.addEventListener(event, e => { if (drag?.id === e.pointerId) drag = null; });
    }
    svg.addEventListener('click', e => {
      const marker = e.target.closest('[data-city]');
      if (marker && !moved) chooseCity(marker.dataset.city);
    });
    svg.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        const marker = e.target.closest('[data-city]');
        if (marker) { e.preventDefault(); chooseCity(marker.dataset.city); }
      } else if (e.key === 'Escape') zoom(-3);
      else if (e.key === '+') zoom(.5);
      else if (e.key === '-') zoom(-.5);
    });
    svg.addEventListener('focusin', e => {
      const marker = e.target.closest('[data-city]');
      if (!marker || !marker.matches(':focus-visible') || level === 1) return;
      [cx,cy] = positions[marker.dataset.city];
      frame();
    });
    frame();
    let currentRail;
    function move(trip) {
      if (!trip) {
        engine.setAttribute('opacity','0');
        currentRail?.classList.remove('active');
        currentRail = null;
        return;
      }
      const a = trip.path[trip.segment], b = trip.path[trip.segment+1];
      const route = railByKey.get([a,b].sort().join('/'));
      if (!route) return;
      if (currentRail !== route) {
        currentRail?.classList.remove('active');
        currentRail = route;
        route.classList.add('active');
      }
      const path = route.querySelector('.rail');
      const ratio = Math.min(1,Math.max(0,trip.elapsed/trip.segmentDuration));
      const t = a === route.dataset.from ? ratio : 1-ratio;
      const {x,y} = path.getPointAtLength(path.getTotalLength()*t);
      engine.setAttribute('transform',`translate(${x} ${y})`);
      engine.setAttribute('opacity','1');
    }
    const corridors = svg.querySelectorAll('[data-edge]');
    function render(state, plan=[]) {
      const planned = new Set(plan.slice(1).map((b,i) => network.key(plan[i],b)));
      corridors.forEach(g => g.classList.toggle('planned',planned.has(g.dataset.edge)));
      svg.querySelector('#corridors').style.display = state.hideCorridors && !planned.size ? 'none' : '';
      if (railByKey.size !== state.tracks.length) {
        rails.innerHTML = state.tracks.map(trackMarkup).join('');
        railByKey.clear();
        for (const route of rails.children) railByKey.set(route.dataset.pair,route);
      }
      markers.forEach(marker => {
        const id = marker.dataset.city;
        const open = state.owned.includes(id), selected = state.selectedCity === id;
        marker.classList.toggle('owned',open);
        marker.classList.toggle('selected',selected);
        marker.setAttribute('aria-pressed',String(selected));
        marker.setAttribute('aria-label',marker.querySelector('title').textContent + (open?', open station':', available station'));
      });
      move(state.trip);
    }
    return {render, move};
  }
  return {mount, preview};
}

if (typeof module !== 'undefined') module.exports = createAtlas;
