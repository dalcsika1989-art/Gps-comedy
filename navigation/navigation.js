(()=>{
"use strict";
const $n=id=>document.getElementById(id);
const panel=document.createElement('section');
panel.className='card';
panel.innerHTML='<div class="eyebrow">NAVIGÁCIÓ · 5.2</div><h2>Útvonaltervező</h2><div id="navInput"></div><select id="navChoices" hidden style="margin-top:8px"></select><div class="row" style="margin-top:8px"><button id="navGo" class="primary" disabled>Indítás</button><button id="navStop">Útvonal törlése</button></div><div id="navInfo" class="muted" role="status" style="margin-top:8px">Indítsd el a GPS-t, majd keress címet.</div><div id="navTurn" style="font-size:23px;font-weight:800;margin-top:8px"></div><div id="navMap" style="display:none;height:290px;position:relative;overflow:hidden;border-radius:14px;background:#192b3a;margin-top:10px"></div><div id="navAttribution" class="muted" style="margin-top:6px">Térkép: © OpenStreetMap közreműködők · OSRM · Photon. <a href="https://www.openstreetmap.org/copyright">Licenc</a> · <a href="https://www.openstreetmap.org/">Térkép javítása</a></div><p class="muted">A keresés és útvonaltervezés elküldi a címet, illetve az induló- és célkoordinátákat a Photon/OSRM szolgáltatásnak. Az útvonal a memóriában marad; a hangutasításhoz nem kell Kilo. Kísérleti navigáció. Nincs élő forgalmi adat. A térképi sebességhatár tájékoztató jellegű.</p>';
$n('map').after(panel);
panel.id='navPanel';
const main=document.querySelector('main'),hero=document.querySelector('.hero'),header=document.querySelector('header');
const style=document.createElement('style');style.textContent=`
main{max-width:none;padding:10px 12px 24px}
#navPanel{display:flex;flex-direction:column;gap:5px;margin:8px 0;padding:10px}
#navPanel h2,#navPanel .eyebrow{display:none}
#navMap{height:clamp(320px,62dvh,850px)!important;flex-shrink:0;background:#e2e9e1!important}
#navMap .glMap{position:absolute;inset:0;z-index:1}
#navMap .maplibregl-ctrl-attrib{font-size:10px;color:#111;background:#ffffffdd}
#navMap .maplibregl-ctrl-attrib a{color:#174d66}
#navPanel .navVoice{font-size:13px;min-height:35px;color:#d9eaf5;padding:6px 8px;background:#172a39;border-radius:8px}
#navPanel .navMode{font-size:11px;color:#2de3aa;font-weight:bold}
body.activeNav #navInput,body.activeNav #navChoices{display:none!important}
body.activeNav #navMap{height:clamp(320px,64dvh,850px)!important}
#navMap .mapOverlay button{color:#fff}
#navMap .meMarker{width:38px;height:38px;filter:drop-shadow(0 2px 3px #0008)}
#navMap .mapMessage{position:absolute;bottom:24px;left:8px;right:8px;z-index:2;background:#102030e8;color:#fff;border-radius:8px;padding:8px;font-size:12px;pointer-events:none}
#navPanel #navTurn{font-size:21px!important;line-height:1.2;margin:4px 0!important}
#navPanel #navInfo{margin:0!important}
#navPanel .row{margin-top:2px!important}
#navPanel input,#navPanel button,#navPanel select{min-height:42px;padding:9px}
#navPanel #navAttribution{font-size:10px}
#navPanel>p{font-size:10px;margin:0}
#map,#mapBtn,#coords{display:none!important}
header{margin-bottom:6px}
.hero{padding:7px 12px;margin:5px 0;grid-template-columns:1fr 100px}
.hero .speed{font-size:52px;letter-spacing:-2px}
.hero .limit{height:65px;width:65px;font-size:26px;border-width:6px}
.hero .limitLabel{margin-top:3px;font-size:9px}
.navTabs{display:flex;gap:6px;margin:5px 0}
.navTabs button{flex:1;min-height:40px;padding:6px}
body.drive main>section:not(.hero):not(#navPanel),body.drive main>.row:not(.navTabs),body.drive main>.footer{display:none}
body.settings #navPanel,body.settings .hero{display:none}
#navMap .mapOverlay{position:absolute;right:7px;top:7px;z-index:3;display:flex;flex-direction:column;gap:5px}
#navMap .mapOverlay button{background:#101e2cdd;min-width:44px;min-height:42px}
#roadName{font-size:12px;color:#b9cddc;line-height:1.3}
#navMap .tileError{position:absolute;bottom:8px;left:8px;background:#102030e8;padding:6px;border-radius:8px;font-size:11px;z-index:2}
@media(max-height:650px){#navMap{height:44dvh!important}}
`;document.head.append(style);
const tabs=document.createElement('div');tabs.className='navTabs';tabs.innerHTML='<button id="navTab" class="primary">Navigáció</button><button id="settingsTab">Hangok / beállítások</button><button id="gpsToggle">GPS indítása</button>';header.after(tabs);
function page(d){document.body.classList.toggle('drive',d);document.body.classList.toggle('settings',!d);$n('navTab').classList.toggle('primary',d);$n('settingsTab').classList.toggle('primary',!d);if(d){lastDraw=0;draw(point())}}
$n('navTab').onclick=()=>page(true);$n('settingsTab').onclick=()=>page(false);
const label=document.querySelector('.limitLabel');label.textContent='TÉRKÉPI HATÁR';$n('limitSign').textContent='?';
const roadName=document.createElement('div');roadName.id='roadName';roadName.textContent='Sebességhatár: nincs adat';hero.firstElementChild.append(roadName);
const manual=$n('limitInput');manual.hidden=true;document.querySelector('label[for="limitInput"]')?.remove();manual.parentElement.querySelector('.muted').textContent='Automatikus, térképi sebességhatár. Ha nincs megbízható adat, nem ad gyorshajtási riasztást. Mindig a közúti táblák az irányadók.';
const originalStart=$n('start').onclick;
function beginConsent(){try{if(localStorage.getItem('gpsComedyMapConsent')!=='1'){if(!confirm('A navigáció internetes térképe és útvonaltervezése a helyzetedet, címkeresésedet és célodat továbbítja az OpenStreetMap, Overpass, Photon és OSRM szolgáltatásoknak. Engedélyezed?'))return false;localStorage.setItem('gpsComedyMapConsent','1')}return true}catch(e){return false}}
function beginGps(){if(watch!==null||!beginConsent())return;originalStart();$n('gpsToggle').textContent='GPS leállítása'}
$n('gpsToggle').onclick=()=>{if(watch!==null){stop();$n('gpsToggle').textContent='GPS indítása'}else beginGps()};$n('start').onclick=$n('gpsToggle').onclick;
renderMap=()=>{};
const dest=$n('destination'), search=$n('navigate'), oldRow=dest.parentElement, oldNote=oldRow.nextElementSibling;
$n('navInput').append(oldRow);document.querySelector('label[for="destination"]')?.remove();if(oldNote?.classList.contains('muted'))oldNote.remove();search.textContent='Cím keresése';
const info=$n('navInfo'), turn=$n('navTurn'), choices=$n('navChoices'), map=$n('navMap'), go=$n('navGo');
let selected=null,route=null,busy=false,seq=0,off=0,lastPlan=0,lastPos=0,progress=0,announced=new Set(),navText='',lastDraw=0,found=[],requestId=0;let active=false,overview=false,zoom=16,roadData=[],roadCenter=null,roadTime=0,roadBusy=false,roadToken=0,limitValue=null,limitPending=null,limitCount=0,roadRadius=1600,previousFix=null;map.style.display='block';
const modeLabel=document.createElement('div');modeLabel.className='navMode';modeLabel.textContent='ÉLŐ TÉRKÉP · CÉL KERESÉSE';turn.before(modeLabel);
const voiceLine=document.createElement('div');voiceLine.className='navVoice';voiceLine.textContent=$n('quote').textContent;map.after(voiceLine);new MutationObserver(()=>{voiceLine.textContent=$n('quote').textContent}).observe($n('quote'),{childList:true,characterData:true,subtree:true});
const driveRow=document.createElement('div');driveRow.className='row';const driver=document.createElement('select');driver.setAttribute('aria-label','Navigátor személyisége');driver.replaceChildren(...Array.from($n('persona').options,x=>new Option(x.textContent,x.value)));driver.value=$n('persona').value;driver.onchange=()=>{$n('persona').value=driver.value;$n('persona').dispatchEvent(new Event('change'))};$n('persona').addEventListener('change',()=>driver.value=$n('persona').value);const repeatBtn=document.createElement('button');repeatBtn.textContent='Ismétlés';repeatBtn.onclick=()=>$n('repeat').click();driveRow.append(driver,repeatBtn);voiceLine.after(driveRow);
const pending=new Map();
const controls=document.createElement('div');controls.className='mapOverlay';controls.innerHTML='<button id="navOverview" aria-label="Teljes útvonal">Út</button><button id="navCenter" aria-label="Saját helyzet">◎</button><button id="navPlus" aria-label="Nagyítás">+</button><button id="navMinus" aria-label="Kicsinyítés">−</button>';map.append(controls);
function redraw(){lastDraw=0;glOverview=false;draw(point())}
$n('navOverview').onclick=()=>{if(route){overview=!overview;redraw()}};
$n('navCenter').onclick=()=>{overview=false;zoom=17;redraw()};
$n('navPlus').onclick=()=>{overview=false;zoom=Math.min(19,zoom+1);redraw()};
$n('navMinus').onclick=()=>{overview=false;zoom=Math.max(5,zoom-1);redraw()};
function setLimit(value,name=''){limitValue=value;$n('limitSign').textContent=value===null?'?':String(value);roadName.textContent=value===null?'Sebességhatár: nincs biztos térképi adat':(name?name+' · ':'')+'OSM: '+value+' km/h';if(value===null){over=0;$n('speed').classList.remove('warning')}}
limit=()=>limitValue===null?Infinity:limitValue;
function applyRoad(fix){const p=[fix.coords.longitude,fix.coords.latitude];if(!roadCenter||distance(p,roadCenter)>roadRadius-150||Date.now()-roadTime>180000){setLimit(null);limitPending=null;limitCount=0;return}const h=Number.isFinite(fix.coords.heading)&&fix.coords.speed>2?fix.coords.heading:null;const hit=window.GpsRoadSpeed.match(roadData,p,fix.coords.accuracy,h);if(!hit){setLimit(null);limitPending=null;limitCount=0;return}if(hit.limit!==limitPending){limitPending=hit.limit;limitCount=1;setLimit(null)}else if(++limitCount>=2)setLimit(hit.limit,hit.name)}
async function refreshRoad(fix){const p=[fix.coords.longitude,fix.coords.latitude];if(fix.coords.accuracy>25||roadBusy||Date.now()-roadTime<60000||roadCenter&&distance(p,roadCenter)<500&&Date.now()-roadTime<180000)return;roadBusy=true;roadTime=Date.now();const token=++roadToken;try{const q='[out:json][timeout:20];way(around:1600,'+p[1].toFixed(5)+','+p[0].toFixed(5)+')["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link|road)$"];out geom;';const data=await getJson('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(q));if(token!==roadToken)return;if(!Array.isArray(data.elements)||data.remark)throw Error('Hiányos úthálózati adat');roadData=data.elements.filter(x=>x.type==='way'&&x.geometry);roadCenter=p;if(position)applyRoad(position)}catch(e){if(token===roadToken){roadCenter=null;roadData=[];setLimit(null)}}finally{if(token===roadToken)roadBusy=false}}

window.navNetPart=(id,part)=>{pending.get(id)?.parts.push(part)};
window.navNetDone=(id,code,msg)=>{const p=pending.get(id);if(!p)return;pending.delete(id);clearTimeout(p.timer);try{if(code!==200)throw Error(msg||'HTTP '+code);const raw=Uint8Array.from(atob(p.parts.join('')),c=>c.charCodeAt(0));p.resolve(JSON.parse(new TextDecoder().decode(raw)))}catch(e){p.reject(e)}};
async function getJson(url){if(window.AndroidGps)return new Promise((resolve,reject)=>{const id=String(++requestId);const timer=setTimeout(()=>{pending.delete(id);reject(Error('Hálózati időtúllépés.'))},35000);pending.set(id,{resolve,reject,timer,parts:[]});window.AndroidGps.postMessage('navNet:'+JSON.stringify({id,url}))});const c=new AbortController();const t=setTimeout(()=>c.abort(),25000);try{const r=await fetch(url,{signal:c.signal,credentials:'omit',redirect:'error'});if(!r.ok)throw Error('HTTP '+r.status);return await r.json()}finally{clearTimeout(t)}}
const good=c=>Array.isArray(c)&&c.length>=2&&Number.isFinite(c[0])&&Number.isFinite(c[1])&&Math.abs(c[0])<=180&&Math.abs(c[1])<=90;
const point=()=>position&&position.coords.accuracy<=50&&Date.now()-lastPos<12000?[position.coords.longitude,position.coords.latitude]:null;
const rad=x=>x*Math.PI/180;
function distance(a,b){const y=rad(b[1]-a[1]),x=rad(b[0]-a[0]);const h=Math.sin(y/2)**2+Math.cos(rad(a[1]))*Math.cos(rad(b[1]))*Math.sin(x/2)**2;return 6371000*2*Math.asin(Math.sqrt(Math.min(1,h)))}
function fmt(m){return m>=1000?(m/1000).toFixed(1).replace('.',',')+' km':Math.max(0,Math.round(m/10)*10)+' m'}
function instr(s){const m=s.maneuver||{},d=m.modifier||'',type=m.type||'';let text='';if(type==='arrive')return 'Megérkezés a célhoz.';if(type==='roundabout'||type==='rotary'||type==='roundabout turn')return Number.isInteger(m.exit)&&m.exit>0?'A körforgalomnál hajts ki a '+m.exit+'. kijáraton.':'Kövesd a körforgalom jelzéseit.';if(type==='exit roundabout'||type==='exit rotary')return 'Hajts ki a körforgalomból.';if(d==='uturn')return 'Fordulj meg, ha szabályosan és biztonságosan lehet.';if(type==='merge')text=d.includes('left')?'Sorolj be balra.':d.includes('right')?'Sorolj be jobbra.':'Sorolj be.';else if(type==='off ramp')text=d.includes('left')?'Hajts le balra.':d.includes('right')?'Hajts le jobbra.':'Hajts le a kijáraton.';else if(type==='fork')text=d.includes('left')?'Tarts balra az elágazásnál.':d.includes('right')?'Tarts jobbra az elágazásnál.':'Kövesd az elágazást.';else if(d==='slight right')text='Tarts enyhén jobbra.';else if(d==='slight left')text='Tarts enyhén balra.';else if(d.includes('right'))text='Fordulj jobbra.';else if(d.includes('left'))text='Fordulj balra.';else text='Haladj tovább egyenesen.';return text+(s.name?' '+String(s.name).slice(0,85)+'.':'')}
const tone={more:'More, figyelj!',anyos:'Na, most figyelj ide!',rap:'Figyelj, tesó, jön a következő lépés!',jarvis:'Uram, navigációs utasítás.',oktato:'Figyelem, következő manőver.'};
function speakNav(t){navText=(tone[$n('persona').value]||'')+' '+t;currentClip=null;$n('quote').textContent=navText;if($n('muted').checked||hdBusy)return;silence();localSpeak(navText)}
const oldSay=say;say=function(kind){navText='';return oldSay(kind)};
const oldRepeat=$n('repeat').onclick;$n('repeat').onclick=()=>navText?speakNav(navText.replace(/^[^]*? (?=(?:[0-9]|Újra|Meg|Az útvonal|Fordulj|Haladj|Tarts|Hajts|Sorolj|A körforgalom|Kövesd))/,'')||navText):oldRepeat();
function clearNav(){seq++;busy=false;active=false;document.body.classList.remove('activeNav');modeLabel.textContent='ÉLŐ TÉRKÉP · CÉL KERESÉSE';go.textContent='Indítás';route=null;selected=null;found=[];off=0;progress=0;announced.clear();navText='';choices.hidden=true;choices.replaceChildren();go.disabled=true;search.disabled=false;turn.textContent='';overview=false;map.style.display='block';map.querySelector(':scope > svg')?.remove();lastDraw=0;draw(point());info.textContent='Útvonal törölve. Keress új címet.'}
$n('navStop').onclick=clearNav;
choices.onchange=()=>{selected=found[Number(choices.value)]||null;route=null;overview=false;go.disabled=true;lastDraw=0;draw(point());if(selected){if(point())plan(false);else info.textContent='GPS-helyzetre várunk…'}};
dest.addEventListener('input',()=>{if(!active){seq++;busy=false;search.disabled=false;selected=null;route=null;overview=false;go.disabled=true;choices.hidden=true;lastDraw=0;draw(point())}});
search.onclick=async()=>{if(busy)return;if(!beginConsent())return;const q=dest.value.trim();if(q.length<3){info.textContent='Adj meg pontosabb címet.';return}if(route){clearNav()}const token=++seq;busy=true;search.disabled=true;go.disabled=true;choices.hidden=true;info.textContent='Cím keresése…';try{const j=await getJson('https://photon.komoot.io/api/?limit=5&q='+encodeURIComponent(q));if(token!==seq)return;found=(j.features||[]).filter(x=>good(x.geometry?.coordinates)).map(x=>({coord:x.geometry.coordinates,label:[x.properties?.name,x.properties?.street,x.properties?.housenumber,x.properties?.postcode,x.properties?.city||x.properties?.town,x.properties?.country].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(', ')}));if(!found.length)throw Error('Nincs találat. Adj meg települést és utcát is.');choices.replaceChildren(...found.map((x,i)=>new Option(x.label||'Cím '+(i+1),i)));choices.hidden=false;selected=found[0];go.disabled=true;info.textContent='Cím megtalálva. Útvonal előkészítése…'}catch(e){if(token===seq)info.textContent='Címkeresési hiba: '+e.message}finally{if(token===seq){busy=false;search.disabled=false;if(selected){if(point())plan(false);else{info.textContent='GPS-helyzetre várunk…';beginGps()}}}}};
go.onclick=()=>{if(!selected||busy)return;if(!point()){info.textContent='GPS-helyzetre várunk…';beginGps();return}if(!route){plan(false);return}if(active){overview=!overview;redraw();return}if(distance(point(),route.pts[0])>150){plan(false);return}active=true;overview=false;zoom=17;off=0;announced.clear();document.body.classList.add('activeNav');modeLabel.textContent='NAVIGÁCIÓ · 3D KÖVETÉS';go.textContent='Teljes útvonal';lastDraw=0;speakNav('Navigáció elindítva. Kövesd az útvonalat.');update(point(),true);draw(point())};
async function plan(re){const from=point();if(!from||!selected||busy)return;const token=++seq;busy=true;lastPlan=Date.now();go.disabled=true;search.disabled=true;info.textContent=re?'Újratervezés…':'Útvonal számítása…';if(re){modeLabel.textContent='ÚJRATERVEZÉS';say('reroute')}try{const url='https://routing.openstreetmap.de/routed-car/route/v1/driving/'+from.map(x=>x.toFixed(6)).join(',')+';'+selected.coord.map(x=>x.toFixed(6)).join(',')+'?steps=true&geometries=geojson&overview=full&generate_hints=false';const j=await getJson(url);if(token!==seq)return;const r=j.routes?.[0];if(j.code!=='Ok'||!r||!r.legs?.[0]?.steps?.length)throw Error('Nem található autós útvonal.');const pts=[],cum=[],steps=[];let length=0;for(const s of r.legs.flatMap(l=>l.steps)){const path=s.geometry?.coordinates||[];if(!path.length||!path.every(good))continue;if(pts.length){const gap=distance(pts[pts.length-1],path[0]);length+=gap;pts.push(path[0]);cum.push(length)}else{pts.push(path[0]);cum.push(0)}if(s.maneuver?.type!=='depart')steps.push({at:length,s});for(const p of path.slice(1)){length+=distance(pts[pts.length-1],p);pts.push(p);cum.push(length)}}if(pts.length<2||!steps.length||!Number.isFinite(length))throw Error('Hiányos útvonaladat.');route={pts,cum,steps,length,duration:r.duration,end:pts[pts.length-1]};overview=!active;progress=0;off=0;announced.clear();map.style.display='block';lastDraw=0;info.textContent='Útvonal: '+fmt(length)+' · kb. '+Math.ceil(r.duration/60)+' perc';if(active){modeLabel.textContent='NAVIGÁCIÓ · 3D KÖVETÉS';update(point(),true)}else{modeLabel.textContent='ÚTVONAL ELŐNÉZETE';turn.textContent=selected.label||'Kiválasztott cél';go.textContent='Indítás';draw(point())}}catch(e){if(token===seq){route=null;active=false;document.body.classList.remove('activeNav');modeLabel.textContent='ÚTVONAL NEM ELÉRHETŐ';go.textContent='Újratervezés';turn.textContent='';overview=false;lastDraw=0;draw(point());info.textContent='Útvonalhiba: '+e.message+'. Próbáld újra álló helyzetben.'}}finally{if(token===seq){busy=false;go.disabled=!selected;search.disabled=false}}}
function nearest(p){let best={d:Infinity,along:0};const {pts,cum}=route;const k=Math.cos(rad(p[1]))*111195;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],ax=(a[0]-p[0])*k,ay=(a[1]-p[1])*111195,bx=(b[0]-p[0])*k,by=(b[1]-p[1])*111195,dx=bx-ax,dy=by-ay,den=dx*dx+dy*dy;const t=den?Math.max(0,Math.min(1,-(ax*dx+ay*dy)/den)):0;const d=Math.hypot(ax+t*dx,ay+t*dy),along=cum[i-1]+t*(cum[i]-cum[i-1]);const score=d+Math.min(20,Math.max(0,progress-along-30)*.025);if(score<(best.score??Infinity))best={d,along,score}}return best}
function update(p,force=false){if(!active||!route||!p||busy&&!force)return;const n=nearest(p);if(n.d>Math.max(90,position.coords.accuracy*2.5)){off++;info.textContent='Letérés észlelve – ellenőrzés…';if(off>=3&&Date.now()-lastPlan>45000&&!busy)plan(true);draw(p);return}off=0;progress=Math.max(progress,n.along);const remain=Math.max(0,route.length-progress);if(remain<80&&distance(p,route.end)<35){route=null;active=false;overview=false;selected=null;go.disabled=true;document.body.classList.remove('activeNav');modeLabel.textContent='MEGÉRKEZTÉL';turn.textContent='Megérkeztél';info.textContent='Navigáció befejezve.';say('arrival');lastDraw=0;draw(p);return}const idx=route.steps.findIndex(x=>x.at>=progress-12);const next=route.steps[idx];if(next){const d=Math.max(0,next.at-progress);turn.textContent=fmt(d)+' · '+instr(next.s);const speed=Number(position.coords.speed)||0;const early=Math.max(110,Math.min(450,speed*13));const stage=d<=Math.max(30,Math.min(85,speed*4))?'near':d<=early?'early':null;if(stage&&!announced.has(idx+stage)&&!force){announced.add(idx+stage);if(stage==='near')announced.add(idx+'early');speakNav((d>15?Math.max(10,Math.round(d/10)*10)+' méter múlva. ':'Következő manőver. ')+instr(next.s))}}else turn.textContent='Kövesd az útvonalat a célig.';info.textContent='Hátra: '+fmt(remain)+' · becslés: '+Math.max(1,Math.ceil(route.duration*remain/route.length/60))+' perc';draw(p)}
const tiles=new Map();
function world(p,z){const scale=256*2**z,lat=Math.max(-85,Math.min(85,p[1]));return[(p[0]+180)/360*scale,(1-Math.log(Math.tan(rad(lat))+1/Math.cos(rad(lat)))/Math.PI)/2*scale]}
function drawRaster(p){if(!p||Date.now()-lastDraw<1000||!document.body.classList.contains('drive'))return;lastDraw=Date.now();const w=map.clientWidth||320,h=map.clientHeight||290;let z=zoom,center=world(p,z);if(overview&&route){for(z=17;z>=3;z--){const bounds=route.pts.reduce((b,q)=>{const a=world(q,z);return [Math.min(b[0],a[0]),Math.min(b[1],a[1]),Math.max(b[2],a[0]),Math.max(b[3],a[1])]},[Infinity,Infinity,-Infinity,-Infinity]);center=[(bounds[0]+bounds[2])/2,(bounds[1]+bounds[3])/2];if(bounds[2]-bounds[0]<w-55&&bounds[3]-bounds[1]<h-55)break}}const left=center[0]-w/2,top=center[1]-h/2;let layer=map.querySelector('.navTiles');if(!layer){tiles.clear();layer=document.createElement('div');layer.className='navTiles';layer.style.cssText='position:absolute;inset:0';map.append(layer)}const keep=new Set();for(let x=Math.floor(left/256);x<=Math.floor((left+w)/256);x++)for(let y=Math.floor(top/256);y<=Math.floor((top+h)/256);y++){if(y<0||y>=2**z)continue;const k=z+','+x+','+y;keep.add(k);let img=tiles.get(k);if(!img){img=document.createElement('img');img.alt='';img.style.cssText='position:absolute;width:256px;height:256px';img.referrerPolicy='strict-origin-when-cross-origin';img.onerror=()=>{if(!map.querySelector('.tileError')){const e=document.createElement('div');e.className='tileError';e.textContent='Térképcsempe nem elérhető';map.append(e)}};img.onload=()=>map.querySelector('.tileError')?.remove();img.src='https://tile.openstreetmap.org/'+z+'/'+((x+2**z)%2**z)+'/'+y+'.png';layer.append(img);tiles.set(k,img)}img.style.left=(x*256-left)+'px';img.style.top=(y*256-top)+'px'}for(const [k,v] of tiles)if(!keep.has(k)){v.remove();tiles.delete(k)}let svg=map.querySelector('svg');if(!svg){svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';map.append(svg)}svg.setAttribute('viewBox','0 0 '+w+' '+h);svg.replaceChildren();const make=(name,attrs)=>{const e=document.createElementNS('http://www.w3.org/2000/svg',name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);svg.append(e)};if(route){const data=route.pts.map(q=>world(q,z)).map(q=>(q[0]-left).toFixed(1)+','+(q[1]-top).toFixed(1)).join(' ');make('polyline',{points:data,fill:'none',stroke:'#102c45','stroke-width':9,'stroke-linejoin':'round','stroke-linecap':'round'});make('polyline',{points:data,fill:'none',stroke:'#2de3aa','stroke-width':5,'stroke-linejoin':'round','stroke-linecap':'round'});const end=world(route.end,z);make('circle',{cx:end[0]-left,cy:end[1]-top,r:7,fill:'#ff5964',stroke:'#fff','stroke-width':2})}const me=world(p,z),mx=me[0]-left,my=me[1]-top;const hd=Number.isFinite(position?.coords?.heading)?position.coords.heading:null;if(hd!==null){make('path',{d:'M0 -13 L9 10 L0 6 L-9 10 Z',fill:'#1976ff',stroke:'#fff','stroke-width':2,transform:'translate('+mx+' '+my+') rotate('+hd+')'})}else make('circle',{cx:mx,cy:my,r:9,fill:'#1976ff',stroke:'#fff','stroke-width':3})}

let glMap=null,glReady=false,glFailed=false,glRoute=null,glOverview=false,glHeading=0,glMarker=null,glDest=null,glLastError=0;
const cameraHost=document.createElement('div');cameraHost.className='glMap';cameraHost.hidden=true;map.prepend(cameraHost);
const emptyGeo={type:'FeatureCollection',features:[]};
function routeGeo(){return route?{type:'Feature',properties:{},geometry:{type:'LineString',coordinates:route.pts}}:emptyGeo}
function fallbackMap(){if(glFailed)return;glFailed=true;glReady=false;try{glMap?.remove()}catch(e){}glMap=null;cameraHost.hidden=true;const e=document.createElement('div');e.className='mapMessage';e.textContent='A 3D térképmotor nem érhető el. 2D nézet.';map.append(e);lastDraw=0;drawRaster(point())}
function initGL(p){
 if(glMap||glFailed)return;
 if(!window.maplibregl){fallbackMap();return}
 try{
 cameraHost.hidden=false;
 glMap=new maplibregl.Map({container:cameraHost,style:{version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> közreműködők'},route:{type:'geojson',data:emptyGeo}},layers:[{id:'basemap',type:'raster',source:'osm'},{id:'routeBorder',type:'line',source:'route',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#173b6b','line-width':10}},{id:'route',type:'line',source:'route',layout:{'line-join':'round','line-cap':'round'},paint:{'line-color':'#1986ff','line-width':6}}]},center:p,zoom:16,bearing:0,pitch:0,attributionControl:true,renderWorldCopies:false,dragRotate:false,touchPitch:false});
 const me=document.createElement('div');me.className='meMarker';me.innerHTML='<svg viewBox="0 0 40 40" width="38" height="38"><circle cx="20" cy="20" r="18" fill="#2585ff" opacity=".25"/><path d="M20 3L33 34L20 27L7 34Z" fill="#1683ff" stroke="white" stroke-width="3" stroke-linejoin="round"/></svg>';
 glMarker=new maplibregl.Marker({element:me,rotationAlignment:'map',pitchAlignment:'viewport'}).setLngLat(p).addTo(glMap);
 glMap.on('load',()=>{glReady=true;glRoute=null;glOverview=false;lastDraw=0;draw(point()||p)});
 glMap.on('error',e=>{if(!glReady)return;if(Date.now()-glLastError>15000){glLastError=Date.now();info.textContent='Egy térképadat nem elérhető. Az útvonaladatok ettől még megmaradhatnak.'}});
 glMap.getCanvas().addEventListener('webglcontextlost',e=>{e.preventDefault();fallbackMap()});
 setTimeout(()=>{if(!glReady&&!glFailed)fallbackMap()},18000);
 }catch(e){fallbackMap()}
}
function headingOfFix(p){const h=position?.coords?.heading;if(Number.isFinite(h)&&position.coords.speed>=2)return h;if(active&&route){const n=nearest(p),i=route.cum.findIndex(x=>x>n.along+25);if(i>=0){const a=route.pts[i],dx=(a[0]-p[0])*Math.cos(rad(p[1])),dy=a[1]-p[1];if(Math.hypot(dx,dy)>1e-6)return (Math.atan2(dx,dy)*180/Math.PI+360)%360}}return glHeading}
function draw(p){
 if(!p||!document.body.classList.contains('drive'))return;
 if(glFailed){drawRaster(p);return}
 initGL(p);if(!glReady){if(glFailed)drawRaster(p);return}
 if(Date.now()-lastDraw<650)return;lastDraw=Date.now();
 try{
 glMap.resize();
 if(glRoute!==route){glMap.getSource('route').setData(routeGeo());glRoute=route;glOverview=false;if(glDest){glDest.remove();glDest=null}if(route)glDest=new maplibregl.Marker({color:'#e33e40'}).setLngLat(route.end).addTo(glMap)}
 glHeading=headingOfFix(p);glMarker.setLngLat(p).setRotation(glHeading);
 if(overview&&route){
  if(!glOverview){let bounds=new maplibregl.LngLatBounds();for(const q of route.pts)bounds.extend(q);glMap.fitBounds(bounds,{padding:{top:48,bottom:48,left:42,right:58},maxZoom:16,duration:350,bearing:0,pitch:0});glOverview=true}
 }else{
  glOverview=false;
  const bearing=active||!overview?glHeading:0,pitch=active?58:42;
  glMap.easeTo({center:p,zoom:Math.max(3,zoom-1),pitch,bearing,duration:550,padding:{top:0,bottom:0,left:0,right:0},essential:true});
 }
 }catch(e){fallbackMap()}
}

const oldGps=gps;gps=function(p){if(watch===null)return;lastPos=Date.now();applyRoad(p);oldGps(p);refreshRoad(p);if(active&&route)update(point());else if(!route&&selected&&!busy&&point()&&Date.now()-lastPlan>15000)plan(false);draw(point());$n('gpsToggle').textContent='GPS leállítása'};
const oldStop=stop;stop=function(){lastPos=0;oldStop();clearNav();roadToken++;roadBusy=false;roadTime=0;roadCenter=null;roadData=[];limitPending=null;limitCount=0;setLimit(null);$n('gpsToggle').textContent='GPS indítása'};window.navPaused=()=>{lastPos=0;setLimit(null);$n('speed').textContent='–';$n('status').textContent='GPS SZÜNET';};
window.navPriority=()=>active&&!!route&&!!route.steps.find(x=>x.at>=progress-12&&x.at-progress<500);
window.addEventListener('resize',redraw);setInterval(()=>{if(watch!==null&&Date.now()-lastPos>15000){setLimit(null);$n('speed').textContent='–';$n('status').textContent='GPS JEL KERESÉSE';}},2000);page(true);setTimeout(beginGps,400);
})();