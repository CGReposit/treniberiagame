'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const city = Object.fromEntries(stations.map(s => [s.id,s]));
  const name = id => city[id].name;
  const network = createNetwork({stations,madridCercanias});
  const {key, profiles, neighbors, stationCost, trackCost, km:distance} = network;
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
    jobs:[], trip:null, selectedCity:null,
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
  const links = id => state.tracks.filter(edge => edge.includes(id)).map(([a,b]) => a===id ? b : a);
  const routesFrom = start => network.paths([start], links, distance);
  const connected = () => [...routesFrom('madrid').keys()];
  const linked = (a,b) => links(a).includes(b);
  const demand = id => profiles[id].demand + Math.min(links(id).length,8)*.5;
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
    const km = routesFrom(origin).get(destination).total;
    const bonus = passenger ? Math.round(4*(demand(origin)+demand(destination))) : 0;
    const freight = ['mail','produce','machinery','post'];
    const load = passenger ? (units===1 ? '1 passenger' : units+' passengers')
      : units+' × '+freight[Math.floor(Math.random()*freight.length)];
    return {id:'job-'+Math.random().toString(36).slice(2),origin,destination,km,
      kind:passenger?'passenger':'cargo',load,units,bonus,reward:Math.round(75+km*.21+(passenger?28:0))+bonus};
  }
  function offerJobs() {
    const limit = state.jobs.some(job => job.inaugural) ? 4 : 3;
    if (state.jobs.length >= limit) return;
    const cities = connected(), available = [];
    for (const a of cities) for (const b of cities) {
      if (a !== b && !state.jobs.some(job => job.origin === a && job.destination === b)) available.push([a,b]);
    }
    while (state.jobs.length < limit && available.length) {
      // More lines at a junction draw more travelers, even at smaller stations.
      const passenger = Math.random() < .6;
      const weights = available.map(([a,b]) => passenger ? demand(a)*demand(b) : 1);
      let pick = Math.random()*weights.reduce((sum,w) => sum+w,0);
      const index = weights.findIndex(w => (pick -= w) <= 0);
      const [origin,destination] = available.splice(index,1)[0];
      const units = 1+Math.floor(Math.random()*Math.min(6,Math.max(...state.trains.map(t => service(t.service).capacity))));
      state.jobs.push(makeJob(origin,destination,passenger,units));
    }
  }

  let tab = 'jobs';
  const atlas = createAtlas({stations, geography, madridCercanias, network}).mount($('map'), chooseCity);
  let sortMode = 'rank', plans, reachable;
  function chooseCity(id) {
    tab = 'stations';
    state.selectedCity = id;
    $('panel-content').scrollTop = 0;
    render();
  }

  // A proposal always starts on the connected network. Pay only for missing segments.
  function missing(path) {
    return path.slice(1).map((b,i) => [path[i],b]).filter(([a,b]) => !linked(a,b));
  }
  function linePrice(a,b) {
    return trackCost(a,b) + (state.owned.includes(b) ? 0 : stationCost(b));
  }
  function build(segments) {
    if (!segments.length) return;
    const available = new Set(reachable);
    // A previous save can own a small network disconnected from Madrid.
    // Reaching one of its stations also unlocks all of its existing tracks.
    const addComponent = id => routesFrom(id).forEach((_,stop) => available.add(stop));
    let cost = 0;
    for (const [a,b] of segments) {
      if (!network.edge(a,b) || !available.has(a) || linked(a,b)) return;
      cost += linePrice(a,b);
      addComponent(b);
    }
    if (cost > state.cash) return;
    state.cash -= cost;
    for (const [a,b] of segments) {
      if (!state.owned.includes(b)) state.owned.push(b);
      state.tracks.push([a,b]);
    }
    const a=segments[0][0], b=segments.at(-1)[1];
    // Offer a first service immediately, keeping the three regular jobs intact.
    state.jobs = state.jobs.filter(job => !job.inaugural);
    state.jobs.unshift({...makeJob(a,b,true,3),inaugural:true});
    const route = name(a)+' – '+name(b);
    log('Line opened',route+' · '+euro(cost)+'. A passenger trip is ready in Dispatch.');
    toast(route+' opened for '+euro(cost)+'.');
    if (state.selectedCity && reachable.includes(state.selectedCity)) state.selectedCity = b;
    $('panel-content').scrollTop = 0;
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
    const speed = service(train.service).speed;
    const limit = network.edge(path[segment],path[segment+1])?.fast ? speed : Math.min(speed,130);
    return 3+km/(limit*.5);
  }
  const {med} = network;
  function express() {
    let best = [], run = [];
    for (const stop of med) {
      if (!run.length || !linked(run.at(-1),stop)) run = [];
      run.push(stop);
      if (run.length > best.length) best = run.slice();
    }
    if (best.length < 2) return null;
    const km = best.slice(1).reduce((sum,b,i)=>sum+distance(best[i],b),0);
    const origin=best[0], destination=best.at(-1);
    const fare= Math.round(103+km*.21)+Math.round(4*(demand(origin)+demand(destination)));
    return {id:'med',origin,destination,km,units:2,kind:'passenger',load:'Mediterráneo',reward:Math.round(fare*1.5),path:best};
  }
  $('med-stops').onclick = e => { if(e.target.dataset.stop) chooseCity(e.target.dataset.stop); };
  function dispatch(id) {
    const job = id === "med" ? express() : state.jobs.find(j => j.id === id);
    if (!job || state.trip) return;
    const train = selectedTrain(), path = job.path || routesFrom(job.origin).get(job.destination)?.path;
    if (!path || job.units > service(train.service).capacity) return;
    state.jobs = state.jobs.filter(j => j.id !== id);
    train.busy = true;
    state.trip = {job,updatedAt:Date.now(),trainId:train.id,path,segment:0,elapsed:0,segmentDuration:duration(path,0,train)};
    log('Tren en marcha',`${train.name} is on its way to ${name(job.destination)}.`);
    render();
  }
  // Update only the travelling marker and timer between stops, so map focus is stable.
  function tick() {
    const trip = state.trip;
    if (!trip) return;
    const now = Date.now();
    trip.elapsed += Math.max(0, now - (trip.updatedAt ?? now)) / 1000;
    trip.updatedAt = now;
    while (trip.elapsed >= trip.segmentDuration) {
      const train = state.trains.find(t => t.id === trip.trainId);
      trip.elapsed -= trip.segmentDuration;
      trip.segment++;
      if (trip.segment === trip.path.length-1) {
        train.busy = false;
        state.cash += trip.job.reward;
        state.delivered++;
        state.year = 1+Math.floor(state.delivered/16);
        state.trip = null;
        log('Viaje completado',`${trip.job.load} delivered to ${name(trip.job.destination)} for ${euro(trip.job.reward)}.`);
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
      const action = t ? 'En marcha' : tooLarge ? 'Elige un tren más grande' : 'Enviar tren';
      return `<article class="job">
        <div class="job-top">
          <div class="job-route">${name(job.origin)} to ${name(job.destination)}</div>
          <span class="job-kind ${job.kind}">${job.kind==='passenger'?'Pasajeros':'Mercancías'}</span>
        </div>
        <div class="job-meta"><span>${job.load} · ${routesFrom(job.origin).get(job.destination).total} km</span><strong>${euro(job.reward)}</strong></div>
        ${job.bonus? `<div class="job-demand">${job.inaugural?'First service · ':''}Demand bonus included · ${euro(job.bonus)}</div>`:''}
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
    const special = express();
    const card = special && !t ? `<article class="job" style="border:2px solid #dbab19;background:#fff7d6">
      <strong>Corredor Mediterráneo · +50 %</strong>
      <div class="job-route">${name(special.origin)} → ${name(special.destination)}</div>
      <div class="job-meta">2 pasajeros · ${special.km} km <strong>${euro(special.reward)}</strong></div>
      <button class="btn gold" data-dispatch="med">Enviar tren</button></article>` : '';
    return `${travel}${choice}${card}<div class="section-label"><span>Available deliveries</span><span>${state.jobs.length} jobs</span></div>
      ${board}<div class="tip">Pick a city on the map to preview the cheapest extension. More connections bring more passengers.</div>`;
  }
  function buildButton(action,title,price,primary=false) {
    return `<button class="btn${primary?' primary':''}" ${action} ${state.cash<price?'disabled':''}>${title} · ${euro(price)}</button>`;
  }
  function extensionPanel(id) {
    const {path,total} = plans.get(id);
    const list = missing(path);
    if (!list.length) return '';
    const [a,b] = list[0], price = linePrice(a,b);
    const newStops = list.filter(([,to])=>!state.owned.includes(to)).length;
    return `<div class="extension">
      <strong>Lowest-cost route · ${euro(total)}</strong>
      <p class="itinerary">${path.map(name).join(' – ')}</p>
      <p>${newStops} new station${newStops===1?'':'s'} · ${list.length} track${list.length===1?'':'s'}</p>
      ${list.length>1?buildButton('data-extend="full"','Build entire route',total,state.cash>=total):''}
      ${buildButton('data-extend="next"',(state.owned.includes(b)?'Connect ':'Open ')+name(b),price,true)}
      <small>${state.owned.includes(b)?'':euro(stationCost(b))+' station + '}${euro(trackCost(a,b))} track from ${name(a)}${price>state.cash?' · Earn '+euro(price-state.cash)+' more':''}</small>
    </div>`;
  }
  const linkLabel = id => neighbors(id).filter(other=>linked(id,other)).length+' / '+profiles[id].links;
  const tierMark = id => `<span aria-hidden="true" class="tier-symbol ${profiles[id].tier}">${profiles[id].tier==='hub'?'★':profiles[id].tier==='mid'?'■':'●'}</span>`;
  function stationDetail(id) {
    const p = profiles[id];
    const connections = [...new Set([...neighbors(id),...links(id)])].map(other => {
      const corridor = network.edge(id,other);
      const label = !corridor ? 'Legacy' : corridor.fast ? 'High-speed' : 'Conventional';
      const open = linked(id,other);
      const canConnect = !open && reachable.includes(id);
      return `<div class="connection"><button class="city-link" data-city-id="${other}">
        <strong>${name(other)}</strong><small>${label} · ${distance(id,other)} km</small></button>
        ${canConnect ? buildButton('data-link="'+other+'"',state.owned.includes(other)?'Link':'Open',linePrice(id,other)) :
          '<small class="'+(open?'operating':'')+'">'+(open?'Open':'Planned')+'</small>'}</div>`;
    }).join('');
    return `<section class="city-detail">
      <div class="detail-title">${tierMark(id)}<h3>${name(id)}</h3><button class="plain" data-back="1">All cities</button></div>
      <p>${p.rank?'#'+p.rank+' · ':''}${p.label} · ${city[id].region}</p>
      <div class="stats"><span><small>Open links</small><b>${linkLabel(id)}</b></span>
        <span><small>Demand</small><b>${demand(id).toFixed(1)}</b></span>
        <span><small>Station</small><b>${state.owned.includes(id)?'Owned':euro(stationCost(id))}</b></span></div>
      ${extensionPanel(id)}
      <div class="section-label">Direct connections</div>${connections}
      ${reachable.includes(id) ? '<small>Opening a stop includes its track. Extra links increase demand.</small>' : ''}
    </section>`;
  }
  function stationPanel() {
    const focus = state.selectedCity;
    const group = (title,ids) => {
      const rows = ids.map(id => {
        const p = profiles[id], ready = reachable.includes(id);
        const price = plans.get(id).total;
        return `<button class="station-row" data-city-id="${id}" aria-pressed="${focus===id}">
          ${tierMark(id)}
          <span class="row-copy"><strong>${sortMode==='rank' && p.rank?'#'+p.rank+' ':''}${name(id)}</strong>
          <small>${sortMode==='demand'?demand(id).toFixed(1)+' demand · ':sortMode==='rank'?'':p.label+' · '}${linkLabel(id)} links</small></span>
          <span class="city-price ${ready?'operating':''}">${ready?'Connected':euro(price)}</span></button>`;
      }).join('');
      return rows ? `<div class="section-label"><span>${title}</span><span>${ids.length}</span></div>${rows}` : '';
    };
    const ids = network.groups.flatMap(g => g.ids);
    let list;
    if (sortMode==='rank') list = network.groups.map(g => group(g.name,g.ids)).join('');
    else if (sortMode==='links') list = group('Most connecting lines',ids.sort((a,b)=>profiles[b].links-profiles[a].links));
    else if (sortMode==='demand') list = group('Highest demand',ids.sort((a,b)=>demand(b)-demand(a)));
    else list = group('Next extensions',ids.filter(id=>!reachable.includes(id)).sort((a,b)=>plans.get(a).total-plans.get(b).total)) || '<p>All cities connected.</p>';
    return `${focus ? stationDetail(focus) : ''}
      <div class="directory">
        <label class="train-choice">View stations by
          <select id="sort-stations">${[['rank','City ranking'],['links','Number of connections'],['demand','Passenger demand'],['price','Cost to connect']].map(([value,label]) =>
            '<option value="'+value+'" '+(sortMode===value?'selected':'')+'>'+label+'</option>').join('')}</select>
        </label>
        <p>Prices include the route to your network. Links show open and possible connections.</p>
        ${list}
      </div>`;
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
    jobs:['Centro de operaciones','Choose a delivery to earn money for your next line.',dispatchPanel],
    stations:['Station office','Compare cities or select a stop to plan a line.',stationPanel],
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
    $('med-count').textContent = med.slice(1).filter((b,i)=>linked(med[i],b)).length+'/'+(med.length-1)+' tramos';
    $('med-stops').innerHTML = med.map(id=>`<button class="btn" data-stop="${id}" style="background:${state.owned.includes(id)?'#ffdf36':'#fff'};color:#18364a">${name(id)}</button>`).join('');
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
    reachable = connected();
    plans = network.plan(reachable,state.owned,state.tracks);
    const focus = tab==='stations' ? state.selectedCity : null;
    const plan = focus && !reachable.includes(focus) ? plans.get(focus) : null;
    $('build-btn').textContent = tab==='stations' ? 'Dispatch' : 'Plan a line';
    $('show-lines').checked = !state.hideCorridors;
    $('map-note').textContent = plan ? 'Ruta turquesa a '+name(focus)+' · '+euro(plan.total)+' including stations' :
      focus ? name(focus)+' · '+linkLabel(focus)+' links open · '+profiles[focus].label :
      'Select a city to see its connections and expansion cost.';
    atlas.render({...state,selectedCity:focus},plan?.path);
    document.querySelectorAll('.map-legend .proposed').forEach(el => el.hidden = state.hideCorridors && !plan);
    renderPanel();
    save();
  }

  $('panel-content').addEventListener('click',e => {
    const button = e.target.closest('button');
    if (!button || button.disabled) return;
    const action = button.dataset;
    if (action.dispatch) dispatch(action.dispatch);
    else if (action.cityId) chooseCity(action.cityId);
    else if (action.back) chooseCity(null);
    else if (action.extend) {
      const segments = missing(plans.get(state.selectedCity).path);
      build(action.extend==='next' ? segments.slice(0,1) : segments);
    } else if (action.link) build([[state.selectedCity,action.link]]);
    else if (action.train) buyTrain(action.train);
  });
  $('panel-content').addEventListener('change',e => {
    if (e.target.id === 'sort-stations') {
      sortMode = e.target.value;
      chooseCity(null);
      $('sort-stations').focus({preventScroll:true});
      return;
    }
    if (e.target.id !== 'train-choice') return;
    state.trainId = e.target.value;
    render();
  });
  function switchTab(next) {
    tab = next;
    state.selectedCity = null;
    $('panel-content').scrollTop = 0;
    render();
  }
  document.querySelectorAll('.tab').forEach(button => button.onclick = () => switchTab(button.dataset.tab));
  $('build-btn').onclick = () => {
    if (tab==='stations') switchTab('jobs');
    else { sortMode = 'price'; switchTab('stations'); }
  };
  $('show-lines').onchange = e => {
    state.hideCorridors = !e.target.checked;
    state.selectedCity = null;
    render();
  };
  const modal = $('modal-backdrop');
  $('map-help').onclick = () => {
    $("modal-copy").innerHTML = `<p>Tu red de <b>Cercanías Madrid</b> conecta con Segovia, Guadalajara y Toledo. En <b>Viajes</b>, elige un encargo y pulsa <b>Enviar tren</b>.</p><p>El viaje continúa aunque cierres la página. Al volver en el mismo navegador, cobrarás los viajes terminados. Solo puede circular un tren a la vez.</p><p>Selecciona una ciudad para ver en turquesa la ruta más económica. Puedes comprar un tramo o la ruta completa. Las estrellas indican los grandes centros ferroviarios y los cuadrados, las ciudades medianas.</p><p>Las nuevas líneas aumentan la demanda. En <b>Flota</b> puedes comprar trenes de mayor capacidad. Solo los corredores azul oscuro permiten superar los 130 km/h.</p>`;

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
  delete state.buildMode;
  delete state.buildOrigin;
  state.selectedCity = null;
  openCercanias();
  render();
  tick();
  document.addEventListener('visibilitychange',tick);
  setInterval(tick,100);
})();
