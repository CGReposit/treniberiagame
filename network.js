'use strict';

// Schematic corridors for the game. Consecutive stops are buildable in both directions.
// Intermediate bends approximate junctions and passes without creating extra stations.
function createNetwork({ stations }) {
  const cities = new Map(stations.map(s => [s.id, s]));
  const key = (a,b) => [a,b].sort().join('/');
  const edges = new Map();
  const adjacent = new Map(stations.map(s => [s.id, []]));
  const highSpeed = [
    'madrid guadalajara zaragoza lleida tarragona barcelona girona',
    'zaragoza huesca',
    'madrid segovia valladolid palencia leon oviedo',
    'palencia burgos',
    'segovia zamora ourense compostela a-coruna',
    'madrid toledo',
    'madrid ciudad-real cordoba sevilla',
    'cordoba malaga',
    'cordoba granada',
    'madrid cuenca valencia',
    'cuenca albacete alicante murcia'
  ];
  const conventional = [
    'a-coruna lugo ourense vigo pontevedra compostela',
    'lugo leon',
    'ourense leon',
    'vigo porto lisboa faro',
    'lisboa badajoz merida caceres madrid',
    'merida ciudad-real',
    'merida sevilla',
    'madrid avila salamanca valladolid',
    'avila valladolid',
    'oviedo gijon',
    'palencia santander bilbao san-sebastian',
    'burgos bilbao',
    'burgos vitoria san-sebastian',
    'vitoria pamplona zaragoza',
    'burgos logrono zaragoza',
    'guadalajara soria',
    'zaragoza teruel valencia castellon tarragona',
    'zaragoza tarragona',
    'lleida barcelona',
    'valencia albacete murcia',
    'valencia alicante',
    'madrid albacete',
    'madrid jaen cordoba',
    'jaen almeria granada',
    'sevilla cadiz',
    'sevilla huelva',
    'sevilla malaga',
    'malaga algeciras', 'malaga granada', 'almeria murcia'
  ];
  // Each set of waypoints is ordered from the first named city to the second.
  const bends = {
    'malaga granada':[[-4.53,36.98],[-4.15,37.13]],
    'almeria murcia':[[-2.25,36.92],[-1.95,37.24],[-1.70,37.67]],
    'guadalajara zaragoza':[[-2.65,41.02],[-1.64,41.36],[-1.3,41.5]],
    'zaragoza lleida':[[-.26,41.52],[.33,41.54]],
    'lleida tarragona':[[1.04,41.45],[1.23,41.27]],
    'tarragona barcelona':[[1.51,41.23],[1.78,41.36]],
    'lleida barcelona':[[1.25,41.67],[1.84,41.7],[1.96,41.48]],
    'zaragoza tarragona':[[-.21,41.23],[.55,41.14],[.98,41.12]],
    'barcelona girona':[[2.32,41.61],[2.65,41.76]],
    'madrid segovia':[[-3.72,40.64],[-3.98,40.85]],
    'segovia valladolid':[[-4.43,41.24],[-4.68,41.44]],
    'segovia zamora':[[-4.6,41.25],[-4.94,41.31],[-5.37,41.46]],
    'zamora ourense':[[-6.06,41.75],[-6.61,42.04],[-7.16,42.08],[-7.64,42.19]],
    'ourense compostela':[[-8.08,42.58],[-8.38,42.75]],
    'leon oviedo':[[-5.68,42.94],[-5.82,43.13]],
    'palencia leon':[[-4.75,42.28],[-5.1,42.39]],
    'palencia santander':[[-4.32,42.59],[-4.13,42.99],[-4.02,43.33]],
    'santander bilbao':[[-3.44,43.35],[-3.25,43.21],[-3.07,43.21]],
    'bilbao san-sebastian':[[-2.59,43.18],[-2.39,43.26],[-2.21,43.26]],
    'burgos bilbao':[[-3.34,42.67],[-2.99,42.75],[-2.99,43.03]],
    'burgos vitoria':[[-3.36,42.52],[-2.95,42.68]],
    'burgos logrono':[[-3.21,42.52],[-2.84,42.56]],
    'vitoria san-sebastian':[[-2.27,42.96],[-2.05,43.13]],
    'vitoria pamplona':[[-2.28,42.86],[-1.94,42.79]],
    'pamplona zaragoza':[[-1.65,42.33],[-1.53,42.06]],
    'logrono zaragoza':[[-1.86,42.29],[-1.47,42.12],[-1.2,41.93]],
    'guadalajara soria':[[-2.54,41.13],[-2.43,41.32]],
    'a-coruna lugo':[[-8.17,43.28],[-7.69,43.19]],
    'lugo leon':[[-7.39,42.58],[-6.59,42.56],[-6.04,42.46]],
    'ourense leon':[[-7.55,42.48],[-6.91,42.39],[-6.16,42.46]],
    'ourense vigo':[[-8.17,42.17],[-8.54,42.12]],
    'vigo pontevedra':[[-8.61,42.28]],
    'vigo porto':[[-8.62,42.04],[-8.77,41.7],[-8.55,41.45]],
    'porto lisboa':[[-8.58,40.76],[-8.44,40.22],[-8.65,39.42],[-8.99,38.96]],
    'lisboa faro':[[-9.08,38.62],[-8.57,38.52],[-8.44,37.97],[-8.27,37.32],[-8.21,37.15]],
    'lisboa badajoz':[[-8.86,38.75],[-8.42,38.68],[-7.92,38.57],[-7.38,38.84]],
    'madrid caceres':[[-4.28,39.99],[-4.87,39.96],[-5.65,39.89],[-6.19,39.88]],
    'merida ciudad-real':[[-5.86,38.95],[-5.01,38.74],[-4.11,38.7]],
    'merida sevilla':[[-6.41,38.43],[-5.89,37.96],[-5.9,37.56]],
    'madrid avila':[[-4.08,40.62],[-4.36,40.7]],
    'salamanca valladolid':[[-5.24,41.13],[-4.94,41.31],[-4.8,41.5]],
    'avila valladolid':[[-4.72,41.06],[-4.86,41.29]],
    'madrid ciudad-real':[[-3.68,40.05],[-3.78,39.46]],
    'ciudad-real cordoba':[[-4.11,38.69],[-4.65,38.32]],
    'cordoba sevilla':[[-5.25,37.79],[-5.56,37.6]],
    'cordoba malaga':[[-4.75,37.42],[-4.7,37.09],[-4.55,36.86]],
    'cordoba granada':[[-4.59,37.47],[-4.48,37.21],[-4.12,37.17]],
    'sevilla malaga':[[-5.73,37.18],[-5.14,37.23],[-4.8,37.03]],
    'malaga algeciras':[[-4.91,36.94],[-5.2,36.75],[-5.44,36.42]],
    'sevilla cadiz':[[-5.96,37.04],[-6.12,36.68],[-6.18,36.51]],
    'madrid jaen':[[-3.5,40.05],[-3.21,39.39],[-3.45,38.8],[-3.6,38.06]],
    'jaen almeria':[[-3.48,37.71],[-3.13,37.34],[-2.63,37.1]],
    'granada almeria':[[-3.1,37.24],[-2.71,37.12]],
    'madrid cuenca':[[-3.4,40.24],[-2.95,40.16]],
    'cuenca albacete':[[-2.22,39.61],[-2.06,39.31]],
    'cuenca valencia':[[-1.66,39.83],[-1.16,39.52],[-.65,39.47]],
    'madrid albacete':[[-3.36,39.82],[-3.15,39.45],[-2.61,39.4]],
    'zaragoza teruel':[[-1.23,41.32],[-1.31,40.92]],
    'teruel valencia':[[-.76,39.94],[-.28,39.68]],
    'castellon tarragona':[[.32,40.6],[.51,40.88],[.94,41.11]],
    'valencia alicante':[[-.52,39.03],[-.68,38.68]],
    'valencia albacete':[[-.65,39.01],[-1.07,38.91]],
    'albacete alicante':[[-1.1,38.88],[-.84,38.62]],
    'albacete murcia':[[-1.67,38.6],[-1.32,38.22]],
    'alicante murcia':[[-.7,38.26],[-.94,38.09]]
  };
  const coords = id => [cities.get(id).lon, cities.get(id).lat];
  const rad = n => n * Math.PI / 180;
  function distance([lon,lat],[x,y]) {
    const h = Math.sin(rad(y-lat)/2)**2 + Math.cos(rad(lat))*Math.cos(rad(y))*Math.sin(rad(x-lon)/2)**2;
    return 12742*Math.atan2(Math.sqrt(h), Math.sqrt(1-h));
  }
  function addLine(route, fast) {
    const stops = route.split(' ');
    for (let i=1; i<stops.length; i++) {
      const a=stops[i-1], b=stops[i], id=key(a,b);
      const via = bends[a+' '+b] || (bends[b+' '+a] || []).slice().reverse();
      const path = [coords(a), ...via, coords(b)];
      const km = Math.round(path.slice(1).reduce((sum,p,j) => sum + distance(path[j],p),0));
      if (edges.has(id)) throw Error('Duplicate corridor '+id);
      edges.set(id,{a,b,via,km,fast});
      adjacent.get(a).push(b);
      adjacent.get(b).push(a);
    }
  }
  highSpeed.forEach(line => addLine(line,true));
  conventional.forEach(line => addLine(line,false));
  const neighbors = id => adjacent.get(id);
  const edge = (a,b) => edges.get(key(a,b));
  // Older saves can have custom direct tracks. Keep using their original geometry and distance.
  const km = (a,b) => edge(a,b)?.km ?? Math.round(distance(coords(a),coords(b)));
  const trackCost = (a,b) => 165 + Math.round(.32*km(a,b)) + (edge(a,b)?.fast ? 45 : 0);
  const groups = [
    {id:'hub', name:'Major hubs', label:'Major hub', demand:5, ids:['madrid','barcelona','valencia','bilbao','sevilla']},
    {id:'mid', name:'Mid-sized cities', label:'Mid-sized city', demand:4, ids:['malaga','cordoba','granada','a-coruna']},
    {id:'capital', name:'Provincial capitals', label:'Provincial capital', demand:3},
    {id:'regional', name:'Regional stops', label:'Regional stop', demand:2, ids:['vigo','compostela','gijon','merida','algeciras']},
    {id:'pt', name:'Portugal', label:'Portuguese station', demand:3, ids:['lisboa','porto','faro']}
  ];
  const assigned = new Set(groups.flatMap(g => g.ids || []));
  const byLinks = (a,b) => neighbors(b).length-neighbors(a).length || cities.get(a).name.localeCompare(cities.get(b).name,'es');
  groups[2].ids = [...cities.keys()].filter(id => !assigned.has(id)).sort(byLinks);
  const profiles = {};
  groups.forEach((g,tier) => g.ids.forEach((id,index) => {
    const rank = tier < 2 ? index + (tier === 0 ? 1 : 6) : null;
    const demand = g.demand;
    profiles[id] = {tier:g.id,label:g.label,rank,demand,links:neighbors(id).length};
  }));
  const stationCost = id => 100 + 55*profiles[id].demand + 10*neighbors(id).length;
  // Dijkstra from one or several sources. Use track length for trips or build cost for expansion.
  function paths(starts, next, cost) {
    const best = new Map(starts.map(id => [id,{path:[id],total:0}]));
    const frontier = new Set(starts);
    while (frontier.size) {
      let a;
      for (const id of frontier) if (!a || best.get(id).total < best.get(a).total) a=id;
      frontier.delete(a);
      const here = best.get(a);
      for (const b of next(a)) {
        const total = here.total + cost(a,b);
        if (!best.has(b) || total < best.get(b).total) {
          best.set(b,{path:[...here.path,b],total});
          frontier.add(b);
        }
      }
    }
    return best;
  }
  function plan(starts,owned,tracks) {
    const built = new Set(tracks.map(pair => key(...pair)));
    const ownedStarts = new Set(owned);
    // Pre-existing custom edges remain traversable but are never offered for construction.
    const extra = new Map();
    for (const [a,b] of tracks) if (!edge(a,b)) {
      for (const [x,y] of [[a,b],[b,a]]) extra.set(x,[...(extra.get(x)||[]),y]);
    }
    return paths(starts, a => neighbors(a).concat(extra.get(a)||[]), (a,b) =>
      built.has(key(a,b)) ? 0 : trackCost(a,b) + (ownedStarts.has(b) ? 0 : stationCost(b)));
  }
  const med = 'algeciras malaga granada almeria murcia alicante valencia castellon tarragona barcelona girona'.split(' ');
  med.slice(1).forEach((b,i) => edge(med[i],b).med = true);
  return {med,key,edge,edges,neighbors,groups,profiles,km,stationCost,trackCost,paths,plan};
}
if (typeof module !== 'undefined') module.exports = createNetwork;
