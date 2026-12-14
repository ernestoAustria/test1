// Cloudflare Worker: LINZ AG JKU Universität live departures
const API = "https://www.linzag.at/static/";
const ORIGIN = "*";
const headers = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": ORIGIN,
  "access-control-allow-methods": "GET, OPTIONS",
  "access-control-allow-headers": "Content-Type, Accept",
  "access-control-max-age": "86400",
  "cache-control": "public, max-age=20"
};
async function efa(path, params) {
  const url = new URL(path, API);
  for (const [k,v] of Object.entries(params)) url.searchParams.set(k,String(v));
  const response = await fetch(url.toString(), { headers: {"accept":"application/json"}, cf: { cacheTtl: 20, cacheEverything: true } });
  if (!response.ok) throw Error("LINZ AG HTTP " + response.status);
  return response.json();
}
function asArray(value) { return !value ? [] : Array.isArray(value) ? value : [value]; }
function efaDate(t) {
  if (!t || typeof t !== "object") return null;
  const pad = x => String(x).padStart(2,"0");
  const y=Number(t.year),m=Number(t.month),d=Number(t.day),h=Number(t.hour),min=Number(t.minute);
  if (![y,m,d,h,min].every(Number.isFinite)) return null;
  // Linz local time: determine CET/CEST using Intl, including transition dates.
  const utc = Date.UTC(y,m-1,d,h,min);
  const parts = new Intl.DateTimeFormat("en-GB",{timeZone:"Europe/Vienna",timeZoneName:"shortOffset",hour:"2-digit"}).formatToParts(new Date(utc));
  const tz = parts.find(p=>p.type==="timeZoneName")?.value||"GMT+1";
  const offset = Number(tz.match(/GMT([+-]\d+)/)?.[1]||1);
  return new Date(utc-offset*3600000).toISOString();
}
export default {
  async fetch(request) {
    if (request.method === "OPTIONS") return new Response(null,{status:204,headers});
    if (request.method !== "GET") return new Response("Method not allowed",{status:405,headers});
    const params=new URL(request.url).searchParams;
    const is27=params.get("stop")==="27";
    const isBG41=params.get("stop")==="bg41";
    const isTurm=params.get("stop")==="turm";
    const debug=params.get("debug")==="1";
    const output={status:"error",source:"LINZ AG EFA",updated_at:new Date().toISOString(),stop:"Universität",departures:[]};
    try {
      const common={locationServerActive:1,stateless:1,outputFormat:"JSON"};
      const search=await efa("XML_STOPFINDER_REQUEST",{...common,type_sf:"any",name_sf:isTurm?"Turmstraße":isBG41?"Betriebsgebäude 41":is27?"Lüftenegger":"Universität",anyObjFilter_sf:2});
      const points=asArray(search?.stopFinder?.points?.point || search?.stopFinder?.points);
      const stops=points.filter(p=>isTurm?/turmstra(?:ß|ss)e/i.test(p.name||""):isBG41?/betriebsgebäude\s*41|betriebsgebaude\s*41|bg\s*41/i.test(p.name||""):is27?/lüftenegger|lueftenegger/i.test(p.name||""):/universit|jku/i.test(p.name||"") && /linz|jku/i.test(p.name||""));
      if((is27||isBG41||isTurm)&&debug)return new Response(JSON.stringify({status:"debug",rawStopFinder:search?.stopFinder,rawKeys:Object.keys(search||{}),points:points.map(p=>({name:p.name,id:p.ref?.id||p.id,ref:p.ref})),matched:stops.map(p=>({name:p.name,id:p.ref?.id||p.id}))}),{headers});
      if (!stops.length) throw Error(isTurm?"Haltestelle Turmstraße nicht gefunden":isBG41?"Haltestelle Betriebsgebäude 41 nicht gefunden":is27?"Haltestelle Lüfteneggerstraße nicht gefunden":"Haltestelle Universität nicht gefunden");
      output.stop=isTurm?"Linz, Turmstraße · Straßenbahn 1 und 2":isBG41?"Linz, Betriebsgebäude 41 · 25 → Oed":is27?"Linz, Lüfteneggerstraße · 27 → Chemiepark / 26 → Stadion":"Linz/Donau, JKU | Universität";
      // Regionalbussteige liegen neben der Straßenbahn-Endhaltestelle und
      // können im EFA-System eigene Haltestellen-IDs besitzen.
      const ids=[...new Set([...(isTurm?["60501500"]:[]),...(isBG41?["60500320"]:[]),...(is27?["60502230"]:[]),...stops.map(p=>p.ref?.id||p.id)].filter(Boolean))].slice(0,10);
      if (!ids.length) throw Error("Haltestellen-ID fehlt");
      const results=await Promise.allSettled(ids.map(id=>efa("XML_DM_REQUEST",{...common,type_dm:"stopID",name_dm:id,itdDateTimeDepArr:"dep",mode:"direct",useRealtime:1,useProxFootSearch:0,limit:70})));
      const seen=new Set();
      for (const result of results) {
        if (result.status!=="fulfilled") continue;
        for (const dep of asArray(result.value.departureList)) {
          const line=dep.servingLine||{};
          const time=efaDate(dep.realDateTime||dep.dateTime);
          if (!time) continue;
          const number=String(line.number||"");
          const destination=line.direction||"";
          if(is27&&!((number==="27"&&/chemiepark/i.test(destination))||(number==="26"&&/stadion/i.test(destination))))continue;
          if(isBG41&&(number!=="25"||!/oed|öd/i.test(destination)))continue;
          if(isTurm&&!["1","2"].includes(number))continue;
          const key=number+"|"+destination+"|"+time;
          if(seen.has(key))continue;
          seen.add(key);
          output.departures.push({
            line:number,destination,time,
            kind:["1","2","3","4"].includes(number)?"tram":"bus",
            realtime:!!dep.realDateTime
          });
        }
      }
      output.departures.sort((a,b)=>a.time.localeCompare(b.time));
      output.regional_bus_lines=["305","315"];
      output.regional_bus_found=output.departures.some(d=>["305","315"].includes(d.line));
      if (!output.departures.length && !is27 && !isBG41 && !isTurm) throw Error("Keine Abfahrten in der LINZ-AG-Antwort");
      output.status="ok";
    } catch (e) { output.error=String(e?.message||e); }
    return new Response(JSON.stringify(output),{status:output.status==="ok"?200:502,headers});
  }
};
