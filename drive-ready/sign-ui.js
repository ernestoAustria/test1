/* Separate Zeichenbibliothek mit Originaldarstellungen aus dem RIS. */
const SIGN_CATS=[
 {id:'danger',name:'Gefahrenzeichen',short:'Gefahr',icon:'△',color:'#ffe2cb'},
 {id:'prohibit',name:'Verbots- & Beschränkungszeichen',short:'Verbote',icon:'⊘',color:'#ffe3e5'},
 {id:'mandatory',name:'Gebotszeichen',short:'Gebote',icon:'↑',color:'#dce6ff'},
 {id:'priority',name:'Vorrangzeichen',short:'Vorrang',icon:'◇',color:'#fff0c2'},
 {id:'information',name:'Hinweiszeichen',short:'Hinweise',icon:'▣',color:'#d7f0ff'},
 {id:'extra',name:'Zusatztafeln',short:'Zusatz',icon:'▭',color:'#e4ddff'}
];
const CATALOG_OFFICIAL=SIGN_CATALOG.filter(s=>!s.example).length;
const catalogSign=id=>SIGN_CATALOG.find(s=>s.id===id);
const signCat=id=>SIGN_CATS.find(c=>c.id===id);
function signSource(s){return window.SIGN_ASSETS?.[s.asset]?'data:image/webp;base64,'+window.SIGN_ASSETS[s.asset]:s.source||''}
function signFigure(s,quiz=false){
 let inner='',a=quiz?'Schematische oder amtliche Verkehrszeichen-Abbildung':s.name;
 if(s.overlay==='text')inner='<div class="extra-example">'+esc(s.sample).replace(/\n/g,'<br>')+'</div>';
 else if(s.overlay==='radio')inner='<div class="radio-example"><div>RADIO</div><small>101,0 MHz</small></div>';
 else if(s.asset)inner='<div class="sign-image-wrap"><img src="'+signSource(s)+'" alt="'+esc(a)+'" loading="'+(quiz?'eager':'lazy')+'" decoding="async">'+(s.overlay==='end'?'<span class="end-slash" aria-hidden="true"></span>':'')+'</div>';
 return '<div class="sign-figure '+(s.overlay?'example-figure':'')+'">'+inner+'</div>';
}
const SIGN_QUESTIONS=SIGN_CATALOG.map((s,idx)=>{
 const other=SIGN_CATALOG.filter(x=>x.category===s.category&&x.name!==s.name);
 const labels=[s.name];for(let j=0;j<other.length&&labels.length<4;j++){const x=other[(idx*13+j*7)%other.length];if(!labels.includes(x.name))labels.push(x.name)}
 for(const x of other){if(labels.length===4)break;if(!labels.includes(x.name))labels.push(x.name)}
 return {id:s.id,topic:'signs',module:'GW',q:'Was bedeutet dieses Verkehrszeichen?',options:labels,correct:[0],why:s.meaning,signId:s.id};
});
let catalogState={category:'all',search:'',status:'all',limit:24,active:null};
function normalizeSignText(x){return String(x).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/ß/g,'ss')}
function catalogFiltered(){const term=normalizeSignText(catalogState.search.trim());return SIGN_CATALOG.filter(s=>(catalogState.category==='all'||s.category===catalogState.category)&&(catalogState.status==='all'||(catalogState.status==='learned'&&state.history[s.id]?.last===true)||(catalogState.status==='open'&&state.history[s.id]?.last!==true)||(catalogState.status==='marked'&&state.marks.includes(s.id)))&&(!term||normalizeSignText([s.name,s.meaning,s.code,signCat(s.category).name].join(' ')).includes(term)))}
function catalogCount(){return SIGN_CATALOG.filter(s=>state.history[s.id]?.last===true).length}
function openCatalog(reset=true){clearInterval(timer);page='catalog';session=null;flash=null;if(reset)catalogState={category:'all',search:'',status:'all',limit:24,active:null};catalogView();window.scrollTo(0,0)}
function catalogGrid(){
 const list=catalogFiltered(),shown=list.slice(0,catalogState.limit);
 return '<div class="spread sign-results"><b>'+list.length+' Zeichen</b><span class="small">'+list.filter(s=>state.history[s.id]?.last===true).length+' gelernt</span></div>'+
 (list.length?'<div class="sign-grid">'+shown.map(s=>'<button class="sign-card" data-sign-detail="'+s.id+'">'+signFigure(s)+'<span class="sign-name">'+esc(s.name)+'</span><span class="sign-foot"><span>'+esc(s.code)+'</span>'+(state.history[s.id]?.last===true?'<span class="sign-learned">✓</span>':state.marks.includes(s.id)?'<span class="sign-learned">★</span>':'')+'</span></button>').join('')+'</div>':'<div class="empty card"><h3>Keine Zeichen gefunden</h3><p>Versuche eine andere Suche oder einen anderen Filter.</p></div>')+
 (shown.length<list.length?'<button class="secondary wide" style="margin-top:15px" data-action="catalog-more">Weitere Zeichen anzeigen ('+(list.length-shown.length)+')</button>':'');
}
function catalogView(){
 page='catalog';
 const n=catalogCount(),cats=SIGN_CATS;
 setView('<div class="head"><div class="flex"><button class="back" data-nav="learn" aria-label="Zurück">‹</button><div><h1>Schilder-Atlas</h1><p class="sub">'+SIGN_CATALOG.length+' Zeichen und Varianten · Österreich</p></div></div></div>'+
 '<div class="card catalog-hero"><div><span class="eyebrow">Verkehrszeichen verstehen</span><h2>'+n+' / '+SIGN_CATALOG.length+' gelernt</h2><p class="sub">196 StVO-Abbildungen, '+(CATALOG_OFFICIAL-196)+' amtliche Varianten der StVZVO und weitere Lernbeispiele.</p><div style="margin-top:12px">'+bar(pct(n,SIGN_CATALOG.length))+'</div></div><button class="primary wide" data-start="catalog:all">Schilderquiz · 15 Fragen →</button></div>'+
 '<div class="section-title"><h2>Kategorien</h2></div><div class="sign-cats">'+cats.map(c=>'<button class="sign-cat '+(catalogState.category===c.id?'active':'')+'" data-sign-filter="'+c.id+'"><span class="tile-icon" style="background:'+c.color+'">'+c.icon+'</span><span><b>'+c.name+'</b><small>'+SIGN_CATALOG.filter(s=>s.category===c.id).length+' Zeichen</small></span></button>').join('')+'</div>'+
 '<div class="section-title"><h2>Alle Zeichen</h2><button data-sign-filter="all">Alle Kategorien</button></div><label class="sr-only" for="sign-search">Verkehrszeichen suchen</label><input id="sign-search" class="sign-search" type="search" placeholder="🔎 Zeichen suchen, z. B. Vorrang" value="'+esc(catalogState.search)+'" autocomplete="off">'+
 '<div class="sign-tools"><label class="sr-only" for="sign-status">Lernstatus filtern</label><select id="sign-status" class="sign-select">'+[['all','Alle Lernstände'],['open','Noch nicht gelernt'],['learned','Gelernt'],['marked','Gemerkt']].map(([v,n])=>'<option value="'+v+'" '+(catalogState.status===v?'selected':'')+'>'+n+'</option>').join('')+'</select><button class="secondary" data-start="catalog:filtered">Auswahl üben</button></div><div id="catalog-grid">'+catalogGrid()+'</div><p class="note"><strong>Quellen:</strong> RIS – StVO §§ 50, 52, 53 und 54, Fassung 01.01.2027. Ergänzende amtliche Varianten: StVZVO Anlage 5. Variable Richtungspfeile, Zahlen, Ziele und freie Zusatztexte können in der Praxis anders aussehen. Die ergänzenden Beispiele sind gekennzeichnet. <a href="https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10012793" target="_blank" rel="noopener">StVZVO (amtliche Gestaltung und Varianten)</a>.</p>');
}
function catalogUpdate(){const grid=$('#catalog-grid');if(grid)grid.innerHTML=catalogGrid()}
function catalogDetail(id){
 const s=catalogSign(id);if(!s)return;catalogState.active=id;page='sign-detail';const cat=signCat(s.category),saved=state.marks.includes(s.id),list=catalogFiltered(),i=list.findIndex(x=>x.id===id);
 setView('<div class="quiz"><div class="head"><div class="flex"><button class="back" data-action="catalog-back" aria-label="Zum Schilder-Atlas">‹</button><div><div class="eyebrow">'+cat.name+'</div><h1>'+esc(s.name)+'</h1></div></div><button class="bookmark '+(saved?'saved':'')+'" data-mark="'+id+'" aria-label="'+(saved?'Merkzeichen entfernen':'Frage merken')+'">'+(saved?'★':'☆')+'</button></div><div class="card sign-detail">'+signFigure(s)+'<div class="spread" style="margin:15px 0"><span class="pill">'+esc(s.code)+'</span><span class="pill">'+(s.example?'Lernbeispiel':s.annex?'Amtliche StVZVO-Variante':'Amtliche Abbildung')+'</span></div><h2>Das bedeutet es</h2><p class="sign-meaning">'+esc(s.meaning)+'</p><div class="stack"><button class="primary wide" data-start="catalog:one:'+id+'">Dieses Zeichen testen</button><button class="secondary wide" data-start="catalog:'+s.category+'">Kategorie üben</button></div><a class="source-link" href="https://www.ris.bka.gv.at/NormDokument.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10011336&Paragraf='+s.section+'&FassungVom=2027-01-01" target="_blank" rel="noopener">Amtliche Rechtsgrundlage ↗</a></div><div class="actions"><button class="secondary" '+(i<=0?'disabled':'data-sign-detail="'+list[i-1].id+'"')+'>‹ Voriges</button><button class="primary" '+(i<0||i===list.length-1?'disabled':'data-sign-detail="'+list[i+1].id+'"')+'>Nächstes Zeichen →</button></div></div>');window.scrollTo(0,0)
}
document.addEventListener('input',e=>{if(e.target.id==='sign-search'){catalogState.search=e.target.value;catalogState.limit=24;catalogUpdate()}});
document.addEventListener('change',e=>{if(e.target.id==='sign-status'){catalogState.status=e.target.value;catalogState.limit=24;catalogUpdate()}});
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.signFilter!==undefined){catalogState.category=b.dataset.signFilter;catalogState.limit=24;catalogView();$('#sign-search')?.scrollIntoView({block:'nearest',behavior:'smooth'})}
 if(b.dataset.signDetail)catalogDetail(b.dataset.signDetail);
 if(b.dataset.action==='catalog-more'){catalogState.limit+=24;catalogUpdate()}
 if(b.dataset.action==='catalog-back'){catalogState.active=null;openCatalog(false)}
});
