import json,urllib.parse,urllib.request,datetime,pathlib
BASE="https://www.linzag.at/static/"
def fetch(path,params):
 url=BASE+path+"?"+urllib.parse.urlencode(params)
 req=urllib.request.Request(url,headers={"User-Agent":"JKU-Departure-Monitor/1.0"})
 with urllib.request.urlopen(req,timeout=18) as r:return json.load(r)
common={"locationServerActive":"1","stateless":"1","outputFormat":"JSON"}
now=datetime.datetime.now(datetime.timezone.utc)
out={"updated_at":now.isoformat(),"source":"LINZ AG EFA","stop":"Universität","departures":[]}
try:
 search=fetch("XML_STOPFINDER_REQUEST",{**common,"type_sf":"any","name_sf":"Universität","anyObjFilter_sf":"2"})
 points=search.get("stopFinder",{}).get("points",[])
 if isinstance(points,dict):points=[points]
 matches=[p for p in points if "universit" in str(p.get("name","")).lower() and ("linz" in str(p.get("name","")).lower() or "jku" in str(p.get("name","")).lower())]
 if not matches:matches=[p for p in points if "universit" in str(p.get("name","")).lower()]
 if not matches:raise RuntimeError("Haltestelle Universität nicht eindeutig gefunden")
 stop=matches[0]
 sid=stop.get("ref",{}).get("id") or stop.get("id")
 if not sid:raise RuntimeError("Keine Haltestellen-ID")
 out["stop"]=stop.get("name","Universität")
 data=fetch("XML_DM_REQUEST",{**common,"type_dm":"stopID","name_dm":sid,"itdDateTimeDepArr":"dep","mode":"direct","useRealtime":"1","useProxFootSearch":"0","limit":"35"})
 rows=data.get("departureList",[])
 if isinstance(rows,dict):rows=[rows]
 for d in rows:
  line=d.get("servingLine") or {}
  dt=d.get("realDateTime") or d.get("dateTime") or {}
  if not isinstance(dt,dict):continue
  try:
   stamp=datetime.datetime(int(dt["year"]),int(dt["month"]),int(dt["day"]),int(dt["hour"]),int(dt["minute"]),tzinfo=datetime.timezone(datetime.timedelta(hours=1 if int(dt["month"]) in (11,12,1,2) else 2))).isoformat()
  except (KeyError,ValueError,TypeError):continue
  out["departures"].append({"line":str(line.get("number","")),"destination":line.get("direction",""),"time":stamp,"kind":"tram" if str(line.get("motType","")) in ("0","1") and str(line.get("number","")) in ("1","2","3","4") else "bus","realtime":bool(d.get("realDateTime"))})
 if not out["departures"]:raise RuntimeError("Keine Abfahrten in der EFA-Antwort")
 out["status"]="ok"
except Exception as exc:
 out["status"]="error";out["error"]=str(exc)
pathlib.Path("abfahrtsmonitor-universitaet").mkdir(exist_ok=True)
pathlib.Path("abfahrtsmonitor-universitaet/departures.json").write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding="utf-8")
