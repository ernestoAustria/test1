// Cloudflare Worker: LINZ AG JKU Universität live departures
const API = "https://www.linzag.at/static/";
const ORIGIN = "https://ernestoAustria.github.io";
const headers = {
  "content-type": "application/json; charset=utf-8",
  "access-control-allow-origin": ORIGIN,
  "access-control-allow-methods": "GET, OPTIONS",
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
    const output={status:"error",source:"LINZ AG EFA",updated_at:new Date().toISOString(),stop:"Universität",departures:[]};
    try {
      const common={locationServerActive:1,stateless:1,outputFormat:"JSON"};
      const search=await efa("XML_STOPFINDER_REQUEST",{...common,type_sf:"any",name_sf:"Universität",anyObjFilter_sf:2});
      const points=asArray(search?.stopFinder?.points);
      const stop=points.find(p=>/universit/i.test(p.name||"")&&/linz|jku/i.test(p.name||""))||points.find(p=>/universit/i.test(p.name||""));
      if (!stop) throw Error("Haltestelle Universität nicht gefunden");
      const id=stop.ref?.id||stop.id;
      if (!id) throw Error("Haltestellen-ID fehlt");
      output.stop=stop.name||output.stop;
      const data=await efa("XML_DM_REQUEST",{...common,type_dm:"stopID",name_dm:id,itdDateTimeDepArr:"dep",mode:"direct",useRealtime:1,useProxFootSearch:0,limit:35});
      for (const dep of asArray(data.departureList)) {
        const line=dep.servingLine||{};
        const time=efaDate(dep.realDateTime||dep.dateTime);
        if (!time) continue;
        const number=String(line.number||"");
        output.departures.push({
          line:number,
          destination:line.direction||"",
          time,
          kind:["1","2","3","4"].includes(number)?"tram":"bus",
          realtime:!!dep.realDateTime
        });
      }
      if (!output.departures.length) throw Error("Keine Abfahrten in der LINZ-AG-Antwort");
      output.status="ok";
    } catch (e) { output.error=String(e?.message||e); }
    return new Response(JSON.stringify(output),{status:output.status==="ok"?200:502,headers});
  }
};
