(function(root){
"use strict";
const rad=x=>x*Math.PI/180;
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite);
function number(v){if(typeof v!=='string')return null;const m=v.trim().match(/^(\d{1,3})(?:\s*(km\/h|mph))?$/i);if(!m)return null;const n=Math.round(+m[1]*(m[2]?.toLowerCase()==='mph'?1.609344:1));return n>=5&&n<=200?n:null}
function symbolic(v){if(typeof v!=='string')return null;const n=number(v);if(n!==null)return n;const s=v.trim().toLowerCase();if(s==='de:urban')return 50;if(s==='de:rural')return 100;const m=s.match(/^de:zone(?:_|-)?(10|20|30|40|50|60)$/);return m?+m[1]:null}
function getLimit(t,dir){
 if(Object.keys(t).some(k=>k.startsWith('maxspeed')&&/conditional|variable|:lanes/.test(k)))return null;
 if(t['maxspeed:variable']&&t['maxspeed:variable']!=='no')return null;
 let a=t['maxspeed:forward']??t.maxspeed,b=t['maxspeed:backward']??t.maxspeed;
 if(dir===0&&a!==b)return null;
 const chosen=dir<0?b:a;
 if(chosen!=null)return symbolic(chosen);
 if(t['maxspeed:forward']!=null||t['maxspeed:backward']!=null)return null;
 const type=t['maxspeed:type'],src=t['source:maxspeed'];
 if(type&&src&&symbolic(type)!==null&&symbolic(src)!==null&&symbolic(type)!==symbolic(src))return null;
 const implied=symbolic(type)??symbolic(src);
 if(implied===100&&/^(motorway|motorway_link|living_street|service)$/.test(t.highway||''))return null;
 if(implied===50&&/^(motorway|motorway_link|living_street)$/.test(t.highway||''))return null;
 return implied;
}
function match(ways,p,accuracy,heading){if(!valid(p)||!Number.isFinite(accuracy)||accuracy>25)return null;const candidates=[],k=111195*Math.cos(rad(p[1]));for(const w of ways){const t=w.tags||{},g=w.geometry||[];let best=null;for(let i=1;i<g.length;i++){const a=g[i-1],b=g[i];if(!a||!b||![a.lon,a.lat,b.lon,b.lat].every(Number.isFinite))continue;const ax=(a.lon-p[0])*k,ay=(a.lat-p[1])*111195,bx=(b.lon-p[0])*k,by=(b.lat-p[1])*111195,dx=bx-ax,dy=by-ay,len=dx*dx+dy*dy;if(len<1)continue;const f=Math.max(0,Math.min(1,-(ax*dx+ay*dy)/len)),d=Math.hypot(ax+f*dx,ay+f*dy);if(d>Math.max(22,accuracy+10))continue;let dir=0,angle=0;if(Number.isFinite(heading)){const bearing=(Math.atan2(dx,dy)*180/Math.PI+360)%360;const delta=Math.abs(((heading-bearing+540)%360)-180);dir=delta<=90?1:-1;angle=Math.min(delta,180-delta);if(angle>45)continue;const one=t.oneway;if((one==='yes'||one==='1'||t.junction==='roundabout')&&dir<0||one==='-1'&&dir>0)continue}const score=d+angle*.2;if(!best||score<best.score)best={d,score,limit:getLimit(t,dir),name:t.name||t.ref||'',id:w.id}}if(best)candidates.push(best)}
candidates.sort((a,b)=>a.score-b.score);const a=candidates[0];if(!a||a.limit===null)return null;const ambiguous=candidates.slice(1).some(b=>b.limit!==a.limit&&b.score-a.score<Math.max(13,accuracy*.85));return ambiguous?null:a}
const api={number,getLimit,match,symbolic};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.GpsRoadSpeed=api;
})(typeof window!=='undefined'?window:globalThis);