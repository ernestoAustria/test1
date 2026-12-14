const ROOT='https://www.wienerlinien.at/ogd_realtime/';
const HEAD={'access-control-allow-origin':'*','content-type':'application/json; charset=utf-8','cache-control':'public,max-age=20'};
function csv(t){const lines=t.replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean);const delim=lines[0]?.includes(';')?';':',';return lines.map(l=>{let a=[],v='',q=false;for(let i=0;i<l.length;i++){let c=l[i];if(c==='"'){if(q&&l[i+1]==='"'){v+='"';i++}else q=!q}else if(c===delim&&!q){a.push(v);v=''}else v+=c}a.push(v);return a})}
const norm=s=>String(s||'').toLocaleLowerCase('de-AT').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/ß/g,'ss');
let cache=null;
async function lookup(){if(cache&&Date.now()-cache.at<21600000)return cache;
const urls=['wienerlinien-ogd-haltestellen.csv','wienerlinien-ogd-steige.csv','wienerlinien-ogd-haltepunkte.csv'];
const res=await Promise.all(urls.map(async x=>{let r=await fetch(ROOT+'doku/ogd/'+x);if(!r.ok)throw Error('Stammdaten '+x+': HTTP '+r.status);return csv(await r.text())}));
const [stops,platforms,points]=res;
const headers=arr=>arr[0].map(x=>norm(x).replace(/[^a-z0-9]/g,''));
const objectRows=arr=>{const h=headers(arr);return arr.slice(1).map(row=>Object.fromEntries(h.map((k,i)=>[k,row[i]||''])))};
const ss=objectRows(stops),ps=objectRows(platforms),hs=objectRows(points);
const get=(o,...keys)=>{for(const k of keys)if(o[k]!==undefined)return o[k];return ''};
const names={theergasse:/theergasse/,niederhofstrasse:/niederhofstrasse/};
let ids={theergasse:[],niederhofstrasse:[]},foundNames={theergasse:[],niederhofstrasse:[]};
for(const [key,re] of Object.entries(names)){
 const matchedPoints=hs.filter(p=>re.test(norm(get(p,'stoptext','name','haltestellenname'))));
 const divaSet=new Set(matchedPoints.map(p=>get(p,'diva')).filter(Boolean));
 const matchedStops=ss.filter(p=>re.test(norm(get(p,'platformtext','name','haltestellenname')))||divaSet.has(get(p,'diva')));
 const stopIds=new Set(matchedPoints.map(p=>get(p,'stopid')).filter(Boolean));
 for(const p of matchedPoints)foundNames[key].push({stoptext:get(p,'stoptext'),stopid:get(p,'stopid'),diva:get(p,'diva')});
 for(const p of matchedStops)foundNames[key].push({platformtext:get(p,'platformtext'),diva:get(p,'diva')});
 // Wiener Linien OGD: stopId in Haltepunkte CSV is the RBL ID for the realtime monitor.
 ids[key]=[...new Set([...stopIds,...ps.filter(p=>stopIds.has(get(p,'stopid'))).map(p=>get(p,'stopid'))])].filter(x=>/^\d+$/.test(x));
}
cache={ids,at:Date.now(),headers:{stops:headers(stops),platforms:headers(platforms),points:headers(points)},matches:foundNames};return cache}
export default{async fetch(request){try{let u=new URL(request.url);let which=u.searchParams.get('stop')||'theergasse';if(!['theergasse','niederhofstrasse'].includes(which))return new Response(JSON.stringify({status:'error',error:'Unbekannte Haltestelle'}),{status:400,headers:HEAD});let found=await lookup();if(u.searchParams.get('debug')==='1')return new Response(JSON.stringify({status:'debug',...found}),{headers:HEAD});const ids=which==='niederhofstrasse'?['4616']:found.ids[which];if(!ids.length)throw Error('Keine verifizierte RBL-Haltepunktnummer für '+which+' in den Wiener-Linien-Stammdaten gefunden');const target=new URL(ROOT+'monitor');for(let id of ids)target.searchParams.append('stopId',id);const response=await fetch(target,{headers:{Accept:'application/json'}});if(!response.ok)throw Error('Wiener Linien API HTTP '+response.status);const json=await response.json();if(u.searchParams.get('debug')==='departures'){const overview=(json.data?.monitors||[]).flatMap(m=>(m.lines||[]).map(l=>({rbl:m.locationStop?.properties?.attributes?.rbl,line:l.name,towards:l.towards,departures:(l.departures?.departure||[]).length})));return new Response(JSON.stringify({status:'debug-departures',stop:which,ids,overview,apiMessage:json.message||null}),{headers:HEAD})}const departures=[];for(const m of json.data?.monitors||[])for(const l of m.lines||[]){const name=String(l.name||'');const towards=String(l.towards||'');if(which==='theergasse'&&!(name==='8A'&&/kuniglberg|küniglberg|orf/i.test(towards)))continue;if(which==='niederhofstrasse'&&!(name==='U6'&&/floridsdorf/i.test(towards)))continue;for(const d of l.departures?.departure||[]){const t=d.departureTime||{};departures.push({line:name,destination:towards,time:t.timeReal||t.timePlanned||null,realtime:!!t.timeReal,countdown:t.countdown,platform:m.locationStop?.properties?.attributes?.rbl||null})}}
departures.sort((a,b)=>(a.countdown??999)-(b.countdown??999));return new Response(JSON.stringify({status:'ok',stop:which,updated:new Date().toISOString(),departures,platforms:ids.length}),{headers:HEAD})}catch(e){return new Response(JSON.stringify({status:'error',error:String(e.message||e)}),{status:502,headers:HEAD})}}};