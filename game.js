'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const city = Object.fromEntries(stations.map(s => [s.id,s]));
  const name = id => city[id].name;
  const key = (a,b) => [a,b].sort().join('/');
  const euro = n => '€' + n.toLocaleString('en-GB');
  const services = [
    {id:'cercanias',name:'Cercanías',subtitle:'Commuter rail',icon:'🚈',cost:0,speed:82,capacity:4,color:'#d64d42',about:'Your starting train serves Segovia, Guadalajara and Toledo from Madrid.'},
    {id:'renfe',name:'Renfe Regional',subtitle:'Regional service',icon:'🚆',cost:680,speed:112,capacity:5,color:'#245e87',about:'A dependable all-rounder for connecting regional stations.'},
    {id:'ave',name:'Renfe AVE',subtitle:'High-speed rail',icon:'🚄',cost:1450,speed:205,capacity:5,color:'#303b4f',about:'Fast intercity service. Higher purchase cost, shorter journeys.'},
    {id:'ouigo',name:'OUIGO',subtitle:'High-speed service',icon:'🚄',cost:1190,speed:190,capacity:4,color:'#db4e9a',about:'A compact high-speed train for lighter loads.'},
    {id:'iryo',name:'iryo',subtitle:'Premium high-speed',icon:'🚄',cost:1780,speed:220,capacity:6,color:'#8d56aa',about:'Premium speed and the largest passenger capacity in the fleet.'}
  ];
  const initial = {
    cash: 1450, owned:[], tracks:[],
    trains:[{id:'train-1',service:'cercanias',name:'Civia 465',busy:false}],
    jobs:[], trip:null, selectedCity:null, buildMode:false, buildOrigin:null,
    delivered:0, year:1, logTitle:'Madrid Cercanías is open',logCopy:'Choose your first trip to Segovia, Guadalajara or Toledo.'
  };

  const service = id => services.find(s => s.id === id);
  const storageKey = 'iberia-rail-save-v1';
  let state;
  try { state = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  if (!state?.owned || !state.trains?.length) state = initial;
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify(state)); }
    catch { document.querySelector('.panel-foot').textContent = 'Saving is unavailable. Progress will last until this tab closes.'; }
  }
  function selectedTrain() {
    return state.trains.find(t => t.id === state.trainId) || state.trains[0];
  }
  let toastTimer;
  function toast(message) {
    $('toast').textContent = message;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2600);
  }
  function log(title,copy) {
    state.logTitle = title;
    state.logCopy = copy;
  }
  // Prices and distances use city coordinates, independent of map zoom and track bends.
  function distance(a,b) {
    const rad = n => n * Math.PI / 180;
    const A = city[a], B = city[b];
    const dLat = rad(B.lat-A.lat), dLon = rad(B.lon-A.lon);
    const h = Math.sin(dLat/2)**2 + Math.cos(rad(A.lat))*Math.cos(rad(B.lat))*Math.sin(dLon/2)**2;
    return Math.round(12742*Math.atan2(Math.sqrt(h), Math.sqrt(1-h)));
  }
  const stationCost = id => 240+Math.round(distance('madrid',id)*.16);
  const trackCost = (a,b) => 185+Math.round(distance(a,b)*.24);
  const links = id => state.tracks.filter(edge => edge.includes(id)).map(([a,b]) => a===id ? b : a);
  function routesFrom(start) {
    const paths = new Map([[start,[start]]]);
    for (const [stop,path] of paths) {
      for (const next of links(stop)) if (!paths.has(next)) paths.set(next,[...path,next]);
    }
    return paths;
  }
  const connected = () => [...routesFrom('madrid').keys()];
  function openCercanias() {
    if (state.madridCercaniasOpen) return;
    const firstRun = !state.delivered && !state.trip && state.owned.length <= 2 && state.trains.length === 1;
    // Merge the three starting lines into older games without charging twice or interrupting a trip.
    for (const [hub,stop] of madridCercanias) {
      for (const id of [hub,stop]) if (!state.owned.includes(id)) state.owned.push(id);
      if (!links(hub).includes(stop)) state.tracks.push([hub,stop]);
    }
    if (firstRun) {
      log(initial.logTitle,initial.logCopy);
      state.jobs = madridCercanias.map(([hub,stop],i) => makeJob(hub,stop,true,i+2));
    }
    state.madridCercaniasOpen = true;
  }
  function makeJob(origin,destination,passenger,units) {
    const km = distance(origin,destination);
    const freight = ['mail','produce','machinery','post'];
    const load = passenger ? (units===1 ? '1 passenger' : units+' passengers')
      : units+' × '+freight[Math.floor(Math.random()*freight.length)];
    return {id:'job-'+Math.random().toString(36).slice(2),origin,destination,km,
      kind:passenger?'passenger':'cargo',load,units,reward:Math.round(75+km*.21+(passenger?28:0))};
  }
  function offerJobs() {
    if (state.jobs.length >= 3) return;
    const cities = connected(), available = [];
    for (const a of cities) for (const b of cities) {
      if (a !== b && !state.jobs.some(job => job.origin === a && job.destination === b)) available.push([a,b]);
    }
    while (state.jobs.length < 3 && available.length) {
      const index = Math.floor(Math.random()*available.length);
      const [origin,destination] = available.splice(index,1)[0];
      const passenger = Math.random() < .55;
      const units = 1+Math.floor(Math.random()*Math.min(6,Math.max(...state.trains.map(t => service(t.service).capacity))));
      state.jobs.push(makeJob(origin,destination,passenger,units));
    }
  }

  let tab = 'jobs';
  const atlas = createAtlas({stations, geography, madridCercanias}).mount($('map'), chooseCity);
  function chooseCity(id) {
    state.selectedCity = id;
    if (!state.buildMode || !state.owned.includes(id)) {
      tab = 'stations';
      $('panel-content').scrollTop = 0;
    } else if (state.buildOrigin === id) {
      state.buildOrigin = null;
    } else if (!state.buildOrigin) {
      state.buildOrigin = id;
    } else {
      const a = state.buildOrigin, cost = trackCost(a,id);
      if (state.tracks.some(edge => key(...edge)===key(a,id))) {
        toast('These stations already share a track.');
      } else if (state.cash < cost) {
        toast(`This line costs ${euro(cost)}. Complete a delivery to earn more.`);
      } else {
        state.cash -= cost;
        state.tracks.push([a,id]);
        state.buildMode = false;
        state.buildOrigin = null;
        log('New line opened',`${name(a)} and ${name(id)} are now connected.`);
        tab = 'jobs';
        toast(`${name(a)} – ${name(id)} opened for ${euro(cost)}.`);
      }
    }
    render();
  }
  function openStation(id) {
    const cost = stationCost(id);
    if (state.owned.includes(id) || state.cash < cost) return;
    state.cash -= cost;
    state.owned.push(id);
    state.selectedCity = id;
    state.buildMode = true;
    state.buildOrigin = id;
    log('Station acquired',name(id)+' is ready for its first connection.');
    toast(name(id)+' opened. Choose an open station to connect it.');
    render();
  }
  function buyTrain(id) {
    const svc = service(id);
    if (!svc?.cost || state.cash < svc.cost) return;
    const models = {renfe:'Regional 599',ave:'AVE S-103',ouigo:'OUIGO España',iryo:'iryo 109'};
    const n = 1+state.trains.filter(t => t.service===id).length;
    const train = {id:'train-'+Date.now(),service:id,name:models[id]+(n>1?' #'+n:''),busy:false};
    state.cash -= svc.cost;
    state.trains.push(train);
    state.trainId = train.id;
    log('Fleet expanded',train.name+' is ready for the next trip.');
    toast(train.name+' added to your fleet.');
    render();
  }

  function duration(path,segment,train) {
    const km = distance(path[segment],path[segment+1]);
    return 3+km/(service(train.service).speed*.5);
  }
  function dispatch(id) {
    const job = state.jobs.find(j => j.id === id);
    if (!job || state.trip) return;
    const train = selectedTrain(), path = routesFrom(job.origin).get(job.destination);
    if (!path || job.units > service(train.service).capacity) return;
    state.jobs = state.jobs.filter(j => j.id !== id);
    train.busy = true;
    state.trip = {job,trainId:train.id,path,segment:0,elapsed:0,segmentDuration:duration(path,0,train)};
    log('Train dispatched',`${train.name} is on its way to ${name(job.destination)}.`);
    render();
  }
  // Update only the travelling marker and timer between stops, so map focus is stable.
  function tick() {
    const trip = state.trip;
    if (!trip) return;
    trip.elapsed += .1;
    if (trip.elapsed >= trip.segmentDuration) {
      const train = state.trains.find(t => t.id === trip.trainId);
      trip.elapsed -= trip.segmentDuration;
      trip.segment++;
      if (trip.segment === trip.path.length-1) {
        train.busy = false;
        state.cash += trip.job.reward;
        state.delivered++;
        state.year = 1+Math.floor(state.delivered/16);
        state.trip = null;
        log('Delivery complete',`${trip.job.load} delivered to ${name(trip.job.destination)} for ${euro(trip.job.reward)}.`);
        toast(state.logCopy);
        render();
        return;
      }
      trip.segmentDuration = duration(trip.path,trip.segment,train);
    }
    atlas.move(trip);
    renderTimer();
    if (Math.round(trip.elapsed*10)%10 === 0) save();
  }
  function renderTimer() {
    const t = state.trip;
    if (!t || !$('remaining')) return;
    $('remaining').textContent = Math.ceil(t.segmentDuration-t.elapsed)+'s';
    $('trip-leg').textContent = name(t.path[t.segment])+' to '+name(t.path[t.segment+1]);
    $('progress').style.width = Math.min(100,t.elapsed/t.segmentDuration*100)+'%';
  }

  function dispatchPanel() {
    const t = state.trip, train = selectedTrain();
    const board = state.jobs.map(job => {
      const tooLarge = job.units > service(train.service).capacity;
      const action = t ? 'Train in transit' : tooLarge ? 'Select a larger train' : 'Dispatch delivery';
      return `<article class="job">
        <div class="job-top">
          <div class="job-route">${name(job.origin)} to ${name(job.destination)}</div>
          <span class="job-kind ${job.kind}">${job.kind==='passenger'?'Passengers':'Freight'}</span>
        </div>
        <div class="job-meta"><span>${job.load} · ${job.km} km</span><strong>${euro(job.reward)}</strong></div>
        <button class="btn primary" data-dispatch="${job.id}" ${t||tooLarge?'disabled':''}>${action}</button>
      </article>`;
    }).join('');
    const travel = t ? `<div class="trip-card">
      <strong><span>${state.trains.find(tr => tr.id===t.trainId).name} in transit</span><span id="remaining"></span></strong>
      <small id="trip-leg"></small><div class="progress"><span id="progress"></span></div></div>` : '';
    const options = state.trains.map(tr =>
      `<option value="${tr.id}" ${tr === train ? 'selected':''}>${tr.name} · ${service(tr.service).capacity} slots</option>`
    ).join('');
    const choice = state.trains.length>1 ? `<label class="train-choice">Train for next delivery
      <select id="train-choice">${options}</select></label>` : '';
    return `${travel}${choice}<div class="section-label"><span>Available deliveries</span><span>${state.jobs.length} jobs</span></div>
      ${board}<div class="tip">Select a city to open a station. Then choose a station on your network to connect it.</div>`;
  }
  function stationPanel() {
    const focus = state.selectedCity;
    const buyButton = id => `<button class="btn primary" data-buy="${id}" ${state.cash<stationCost(id)?'disabled':''}>Open · ${euro(stationCost(id))}</button>`;
    const selection = focus ? `<div class="city-detail"><h3>${name(focus)}</h3><p>${city[focus].region}</p>
      ${state.owned.includes(focus) ? 'Station open' : buyButton(focus)}</div>` : '';
    const owned = state.owned.map(id => {
      const count = links(id).length, from = state.buildOrigin;
      let detail = count + (count===1?' line':' lines');
      if (from && from !== id && !links(id).includes(from)) {
        detail = `${euro(trackCost(from,id))} from ${name(from)}`;
      }
      return `<div class="station-row"><div class="station-icon">🚉</div><div class="row-copy">
        <strong>${name(id)}</strong><small>${detail}</small></div></div>`;
    }).join('');
    const rest = stations.filter(c => !state.owned.includes(c.id) && c.id!==focus)
      .sort((a,b) => a.name.localeCompare(b.name,'es'))
      .map(c => `<div class="station-row"><div class="row-copy"><strong>${c.name}</strong><small>${c.region}</small></div>${buyButton(c.id)}</div>`).join('');
    return `${selection}<div class="section-label"><span>Your stations</span><span>${state.owned.length} open</span></div>
      ${owned}${rest ? '<div class="section-label" style="margin-top:16px">Available stations</div>'+rest : ''}`;
  }

  function fleetPanel() {
    const fleet = state.trains.map(t => `<div class="fleet-row">
      <div class="train-icon">${service(t.service).icon}</div>
      <div class="row-copy"><strong>${t.name}</strong><small>${service(t.service).name} · ${t.busy?'On delivery':'Ready'}</small></div>
    </div>`).join('');
    const shop = services.map(s => `<div class="service-card">
      <div class="service-emoji">${s.icon}</div>
      <div><h3>${s.name}</h3><p>${s.about}</p>
        <div class="service-foot"><span>${s.speed} km/h · ${s.capacity} slots</span>
        ${s.cost ? `<button class="btn" data-train="${s.id}" ${state.cash<s.cost?'disabled':''}>Buy ${euro(s.cost)}</button>` : '<span>Included</span>'}
        </div>
      </div>
    </div>`).join('');
    return `<div class="section-label"><span>Your fleet</span><span>${state.trains.length} trains</span></div>
      ${fleet}<div class="section-label" style="margin-top:16px">Train shop</div>${shop}`;
  }
  const panels = {
    jobs:['Dispatch office','Choose a delivery to earn money for your next line.',dispatchPanel],
    stations:['Station office','Open a station and connect it to your network.',stationPanel],
    fleet:['Train depot','Choose a train by its speed and load capacity.',fleetPanel]
  };
  function renderPanel() {
    const [title,subtitle,panel] = panels[tab];
    $('side-title').textContent = title;
    $('side-subtitle').textContent = subtitle;
    document.querySelectorAll('.tab').forEach(button => {
      button.classList.toggle('active',button.dataset.tab===tab);
      button.setAttribute('aria-pressed',String(button.dataset.tab===tab));
    });
    $('panel-content').innerHTML = panel();
    renderTimer();
  }
  function render() {
    offerJobs();
    $('cash').textContent = euro(state.cash);
    $('station-count').textContent = state.owned.length+' / '+stations.length;
    $('route-count').textContent = state.tracks.length;
    $('company-level').textContent = 'Level '+(1+Math.floor(state.delivered/5));
    const season = ['Spring','Summer','Autumn','Winter'][Math.floor(state.delivered/4)%4];
    $('season-label').textContent = season+' · Year '+state.year;
    $('log-date').textContent = 'Year '+state.year;
    $('log-title').textContent = state.logTitle;
    $('log-copy').textContent = state.logCopy;
    $('line-caption').textContent = connected().length+' connected cities';
    $('route-list').innerHTML = state.tracks.map(([a,b]) =>
      `<span class="route-chip">${name(a)} – ${name(b)} · ${distance(a,b)} km</span>`
    ).join('');
    $('build-btn').textContent = state.buildMode ? 'Cancel build' : '＋ Build track';
    $('build-btn').setAttribute('aria-pressed',String(state.buildMode));
    const origin = state.buildOrigin;
    let hint = 'Zoom in and drag to explore the map.';
    if (state.buildMode) hint = origin ? 'Building from '+name(origin)+'. Select a second open station.' : 'Select the first open station for your line.';
    else if (state.selectedCity) hint = name(state.selectedCity)+' · '+city[state.selectedCity].region;
    $('map-note').textContent = hint;
    atlas.render(state);
    renderPanel();
    save();
  }

  $('panel-content').addEventListener('click',e => {
    const button = e.target.closest('button');
    if (!button || button.disabled) return;
    const action = button.dataset;
    if (action.dispatch) dispatch(action.dispatch);
    else if (action.buy) openStation(action.buy);
    else if (action.train) buyTrain(action.train);
  });
  $('panel-content').addEventListener('change',e => {
    if (e.target.id !== 'train-choice') return;
    state.trainId = e.target.value;
    render();
  });
  document.querySelectorAll('.tab').forEach(button => button.onclick = () => {
    tab = button.dataset.tab;
    $('panel-content').scrollTop = 0;
    renderPanel();
  });
  $('build-btn').onclick = () => {
    state.buildMode = !state.buildMode;
    state.buildOrigin = state.selectedCity = null;
    if (state.buildMode) tab = 'stations';
    render();
  };
  const modal = $('modal-backdrop');
  $('map-help').onclick = () => {
    $('modal-copy').innerHTML = `<p>Your <b>Madrid Cercanías</b> network starts with direct lines to Segovia, Guadalajara and Toledo. Choose your first passenger trip in Dispatch.</p>
      <p>Click a city or its name and open a station. Choose a second open station to build a track. For two existing stations, use <b>Build track</b> first.</p>
      <p>Use <b>+</b> and drag to explore. Press <b>Fit</b> or Escape on the map to see the whole peninsula.</p>
      <p>Buy trains in <b>Fleet</b> and select one in <b>Dispatch</b>. Each passenger or freight unit needs one slot. One delivery runs at a time.</p>`;
    modal.classList.add('show');
    $('modal-close').focus();
  };
  function closeHelp() { modal.classList.remove('show'); $('map-help').focus(); }
  $('modal-close').onclick = closeHelp;
  modal.onclick = e => { if (e.target === modal) closeHelp(); };
  document.addEventListener('keydown',e => {
    if (modal.classList.contains('show') && e.key === 'Escape') closeHelp();
  });
  window.addEventListener('pagehide',save);
  openCercanias();
  render();
  setInterval(tick,100);
})();
