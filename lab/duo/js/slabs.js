// Two hands. One runs, jumps and flies; the other plays the song.
// The song comes as lights down four strings to the bottom of the picture: a touch as one arrives takes it, a long one is held. Every light taken is light for the rabbit to fly on.
// And the land has more to fly to: short floating islands, each a step higher than the last, with diamonds on them. Up there every light is worth half as much again.
import*as THREE from'three';
import{clamp,lerp,smooth,tuneOf}from'./song.js';
const LVS=[{name:'33',sp:.62,win:.19},{name:'45',sp:.40,win:.15},{name:'78',sp:.27,win:.11}];
export const LEAD=1.55;
// islands in the air: a little stair of them for every phrase of the song, on alternate sides; put into the course before its land is built
export function addPlatforms(song,course){const B=song.beat,bar=4*B,T=b=>song.t0+b*bar,EN=song.dur-(song.tail||3.2),lastB=(EN-song.t0)/bar-1.5,old=course.roads.slice(),add=[];let side=1;
  for(let b=2;b<lastB;b+=2){const sec=song.sections.find(s=>b>=s.from&&b<s.to)||song.sections[0],k=sec.kind.replace(/\d/,''),n=k==='drop'?3:k==='intro'||k==='outro'?1:2,len=bar*.42,gap=bar*.16;side=-side;
    for(let i=0;i<n;i++){const t0=T(b)+bar*.25+i*(len+gap),t1=t0+len,x=side*(i%2?7.2:3.4),H=6.5+i*5.5;if(old.some(r=>t1>r.t0-1.2&&t0<r.t1+1.2&&Math.abs(r.x-x)<r.w+9)||course.flightAt(t0-.3)&&course.flightAt(t0-.3).final)continue;add.push({tier:1,isle:1,ta:t0,tb:t1,t0,t1,x,w:5.2,H,step:i})}}
  for(const r of add){r.s0=course.s(r.t0)-2;r.s1=course.s(r.t1)+2;r.h=s=>course.line(s)+r.H;course.roads.push(r)}course.roads.sort((a,b)=>a.t0-b.t0);return add}
export function makeChart(song,course,o={}){const B=song.beat,lvl=o.level??1,LV={...LVS[lvl]},V=tuneOf(song),EN=song.dur-(song.tail||3.2)-1,notes=[],gems=[],t00=song.t0+6*B;
  const floor0=(t,x)=>course.flightAt(t)?course.base(t):course.ground(course.s(t),x);
  // the lights: the notes of the tune, and the beat where the tune is silent. Which string: by the height of the note, among those sung around it
  const C=[];for(const v of V)if(v.t>t00&&v.t<EN)C.push({t:v.t,p:v.p,d:v.d});let last=t00-B;const M=[];
  for(let i=0;i<=C.length;i++){const c=C[i],to=c?c.t:EN;for(let g=song.t0+Math.ceil((last+B*1.9-song.t0)/B)*B;g<to-B*.9;g+=B*2)M.push({t:g,p:null,d:0});if(c&&c.t-last>=LV.sp){M.push(c);last=c.t}else if(!c)break}M.sort((a,b)=>a.t-b.t);
  let lane=1,lp=null,gl=0;M.forEach((m,i)=>{const nx=M[i+1],sp=nx?nx.t-m.t:9;if(m.p===null){gl=(gl+1)%4;lane=[1,2,0,3][gl]}else{const W_=M.slice(Math.max(0,i-6),i+7).map(q=>q.p).filter(p=>p!==null),lo=Math.min(...W_),hi=Math.max(...W_);let l=hi>lo?Math.round((m.p-lo)/(hi-lo)*3):lane;if(lp!==null&&m.p!==lp&&l===lane)l=clamp(lane+Math.sign(m.p-lp),0,3);lane=l;lp=m.p}
    const d=m.d>=.5&&sp>=m.d+.22?Math.min(m.d,1.7):m.d>=.38&&sp>=.9?Math.min(sp-.3,1.2):0;notes.push({t:m.t,l:lane,d,st:0,i})});
  // diamonds: a few in the grass, more on every island
  for(const r of course.roads){const n=r.isle?3:Math.min(8,Math.floor((r.t1-r.t0)/B));for(let j=0;j<n;j++){const t=lerp(r.t0,r.t1,(j+1)/(n+1));gems.push({t,x:r.x+(r.isle?0:Math.sin(j*1.3)*r.w*.4),h:0,r,st:0,tier:1})}}
  for(let t=t00;t<EN;t+=B*2){const x=5*Math.sin(t*.37);gems.push({t,x,h:floor0(t,x),st:0,tier:0})}gems.sort((a,b)=>a.t-b.t).forEach((g,i)=>g.i=i);
  return{level:lvl,LV,seqs:[],notes,gems,total:notes.length,roads:course.roads||[],checks:[],floor0}}
export class SlabView{constructor(){this.mesh=new THREE.Object3D();this.near=[]}update(){}}
