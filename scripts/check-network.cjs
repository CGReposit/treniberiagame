'use strict';
const assert = require('node:assert/strict');
const data = require('../geography.js');
const net = require('../network.js')(data);
const {stations, madridCercanias} = data;
const ids = stations.map(s=>s.id);
const ranked = net.groups.flatMap(g=>g.ids);
assert.equal(ids.length,55);
assert.equal(new Set(ids).size,ids.length);
assert.deepEqual([...ranked].sort(),[...ids].sort());
assert.deepEqual(ranked.slice(0,9),['madrid','barcelona','valencia','bilbao','sevilla','malaga','cordoba','granada','a-coruna']);
assert.equal(net.groups[2].ids.length,38);
assert.equal(net.edges.size,78);
assert.deepEqual(madridCercanias.map(pair=>pair.join('/')),['madrid/segovia','madrid/guadalajara','madrid/toledo']);
for (const [a,b] of madridCercanias) assert.ok(net.edge(a,b));
for (const {a,b,km} of net.edges.values()) {
  assert.notEqual(a,b);
  assert.ok(km>0);
  assert.equal(net.km(a,b),net.km(b,a));
  assert.ok(net.neighbors(a).includes(b) && net.neighbors(b).includes(a));
}
const start = [...new Set(madridCercanias.flat())];
const choices = net.plan(start,start,madridCercanias);
assert.equal(choices.size,ids.length);
for (const [to,{path,total}] of choices) {
  assert.ok(start.includes(path[0]));
  assert.equal(path.at(-1),to);
  assert.equal(new Set(path).size,path.length);
  let cost=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1], b=path[i];
    assert.ok(net.edge(a,b));
    assert.ok(!start.includes(b));
    cost+=net.trackCost(a,b)+net.stationCost(b);
  }
  assert.equal(cost,total);
  assert.equal(total===0,start.includes(to));
}
for (const from of ids) {
  const routes=net.paths([from],net.neighbors,net.km);
  assert.equal(routes.size,ids.length);
  for (const [to,{path,total}] of routes) {
    assert.equal(path.at(-1),to);
    assert.equal(total,path.slice(1).reduce((sum,b,i)=>sum+net.km(path[i],b),0));
  }
}
// An old direct connection stays traversable without becoming a new build option.
assert.equal(net.edge('madrid','barcelona'),undefined);
const legacy=net.plan(start,[...start,'barcelona'],[...madridCercanias,['madrid','barcelona']]);
assert.equal(legacy.get('barcelona').total,0);
assert.equal(legacy.get('girona').total,net.stationCost('girona')+net.trackCost('barcelona','girona'));
const svg = require('../map.js')({...data,network:net}).preview();
assert.equal((svg.match(/data-edge=/g)||[]).length,net.edges.size);
assert.equal((svg.match(/data-city=/g)||[]).length,ids.length);
assert.equal((svg.match(/class="city owned"/g)||[]).length,4);
assert.ok(!/NaN|undefined/.test(svg));
console.log('Verified '+ids.length+' cities, '+net.edges.size+' links, all routes, planning costs, starting lines, legacy links and map markers.');
