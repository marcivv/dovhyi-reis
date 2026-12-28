// Life on the roads: works, accidents, closed streets, police with a radar, speed cameras, weigh stations.
// Everything follows from the map and the clock, so all players see the same without asking each other.
'use strict';
const RKIND={works:{n:'Ремонт дороги',c:'#e8a21a'},crash:{n:'Аварія',c:'#d8392b'},closed:{n:'Дорогу перекрито',c:'#d8392b'},radar:{n:'Патруль із радаром',c:'#2f6fd0'},cam:{n:'Камера швидкості',c:'#4b5a66'},weigh:{n:'Ваговий контроль',c:'#7a4fc0'}};
const SIDE={works:18,crash:14};
const Road={on:new Map(),cams:[],weigh:[],sites:[],streets:[],live:new Map(),sig0:0,
now(){return Date.now()/1000+(this.shift0||0)},
// ---- where things may happen
init(){const near=(e,i,m)=>M.pads.some(p=>p.e===e&&Math.abs(p.i-i)*e.step<m);
 for(const e of M.edges){if(e.street||e.link)continue;const a=e.sA+430,b=e.sB-430,n=Math.max(b-a>420?1:0,Math.floor((b-a)/1200));for(let k=0;k<n;k++)this.sites.push({id:e.id*20+k,e,a:a+(b-a)*k/n+120,b:a+(b-a)*(k+1)/n-120})}
 // streets that may be closed: nobody has a gate there and the way round is short
 const busy=new Set();for(const c of CITIES)for(const b of c.blocks)if(['depot','gas','service','garage','dealer'].includes(b.type)){const p=b.L(0,-70),q=nearRoad(p.x,p.z,40);if(q)busy.add(q.e)}
 CITIES.forEach(c=>{const l=M.edges.filter(e=>e.street&&!e.link&&e.a.city===c&&e.b.city===c&&!busy.has(e)&&e.a.edges.length>3&&e.b.edges.length>3);if(l.length)this.streets.push({id:900000+c.id,c,l})});
 // speed cameras stand still: some at the city limits, some on the open road
 for(const e of M.edges){if(e.street||e.link||e.len<900)continue;for(const d of[1,-1]){const n=d>0?e.b:e.a;if(n.city&&hash2(e.id,d+5,21)<.42)this.cams.push({kind:'cam',e,d,s:d>0?e.sB-26:e.sA+26,lim:50})}if(e.len>2400&&hash2(e.id,3,22)<.55)for(let t=0;t<12;t++){const i=Math.round(e.n*(.2+.6*hash2(e.id,t,23))),d=hash2(e.id,t,24)<.5?1:-1;if(e.br[i]||railAt(e,i,d)||near(e,i,330))continue;this.cams.push({kind:'cam',e,d,s:i*e.step,lim:edgeLimit(e)});break}}
 for(const c of this.cams){const p=this.at(c.e,c.s,(c.e.hw+1.9)*c.d);c.x=p.x;c.z=p.z;c.id='c'+c.e.id+c.d}
 // weigh stations use the far end of a roadside service area
 M.pads.forEach((p,k)=>{if(hash2(p.e.id,k,31)>.5)return;const w=p.f(22,-14);this.weigh.push({kind:'weigh',id:'w'+k,k,p,e:p.e,d:p.sd,s:p.i*p.e.step,x:w.x,z:w.z,h:p.h,y:p.y})})},
at(e,s,lat){const o=edgePos(e,clamp(s,0,e.len),{});return{x:o.x-o.tz*lat,z:o.z+o.tx*lat,y:o.y+.05,h:Math.atan2(o.tx,o.tz)}},
// ---- the timetable
slot(id,P){const p=P*(1+.5*hash2(id,1,41)),o=hash2(id,2,41)*p;return Math.floor((this.now()+o)/p)},
plan(q,n){const r=RNG(q.id*7919+n*31+5),k=r();if(q.l){if(k>.62)return null;const e=r.pick(q.l);return{id:q.id+'_'+n,kind:'closed',e,s:e.len/2,d:1,len:e.sB-e.sA-34,street:1}}
 if(q.hw){if(k>.5)return null;const e=M.edges[r.pick(q.hw)];return{id:q.id+'_'+n,kind:'closed',e,s:e.len/2,d:1,len:e.sB-e.sA-60}}
 const e=q.e,kind=k<.13?'works':k<.22?'crash':k<.38?'radar':'';if(!kind)return null;const d=r()<.5?1:-1,H=e.type==='H',lane=H&&r()<.4?1:0,len=kind==='works'?(H?r.r(80,140):r.r(42,62)):kind==='crash'?(H?36:26):10;
 for(let t=0;t<16;t++){const s=r.r(q.a,q.b),i=Math.round(s/e.step);if(M.pads.some(p=>p.e===e&&Math.abs(p.i-i)*e.step<300))continue;if(this.cams.some(c=>c.e===e&&Math.abs(c.s-s)<330))continue;if(kind==='radar'){let bad=0;for(let j=-3;j<=3;j++)if(railAt(e,i+j,d)||e.br[i+j])bad=1;if(bad)continue}
  return{id:q.id+'_'+n,kind,e,s,d,lane,len,seed:r.i(1e6)}}return null},
all(){if(!this.q9)this.q9=[...this.sites,...this.streets,{id:990001,hw:[753,770,777,776,739].filter(i=>M.edges[i]&&!M.edges[i].street)}];return this.q9},
// what is on now; nothing appears or goes away in front of a player
sync(first){const P=Game.P,who=[P,...(Net.on?Net.mates():[])],clear=v=>{if(!v)return true;if(v.kind==='closed'&&!v.street)return!who.some(p=>{const q=nearRoad(p.x,p.z,40);return q&&q.e===v.e});const c=this.at(v.e,v.s,0);return!who.some(p=>Math.hypot(p.x-c.x,p.z-c.z)<(first?160:v.street?420:900))};let ch=0;
 for(const q of this.all()){const n=this.slot(q.id,q.l||q.hw?3000:2300);if(q.n===n)continue;const old=q.v||null,v=this.plan(q,n);if(!clear(old)||!clear(v))continue;q.n=n;q.v=v;if(old)this.off(old);if(v)this.put(v);if(old||v)ch=1}
 if(ch)this.shut(first);this.talk()},
// the list of closed roads has changed: cars and routes look for another way
shut(first){{const was=M.closed;M.closed=new Set();for(const l of this.on.values())for(const v of l)if(v.kind==='closed')M.closed.add(v.e);if(Game.tf)for(const v of Game.tf.l.slice()){if(v.ne&&!v.c&&M.closed.has(v.ne))v.ne=null;if(!v.c&&M.closed.has(v.e)||!v.c&&v.e&&!this.clear(v.e,v.s)&&!was.has(v.e)&&Math.hypot(v.x-Game.P.x,v.z-Game.P.z)>200&&this.on.get(v.e).some(w=>w.t0==null&&w.kind!=='radar'))Game.tf.kill(v)}for(const l of this.on.values())for(const v of l)v.t0=1;if(!first&&Game.rt&&[...M.closed].some(e=>!was.has(e)&&Game.rt.legs.slice(1).some(l=>l.e===e)))Game.reroute();else if(!first&&Game.rt&&was&&[...was].some(e=>!M.closed.has(e)))Game.reroute()}},
// friends compare which part of the timetable they hold; whoever has the smaller number is right
talk(){if(!Net.on||(this.tk9=(this.tk9||0)+1)%8)return;for(const p of Net.peers.values()){const m=p.mate;if(!p.known||!p.cars||m.x==null||Math.hypot(m.x-Game.P.x,m.z-Game.P.z)>2600||!(Net.me<p.id))continue;const l=this.all().filter(q=>{if(q.hw)return true;const c=q.l?q.c:this.at(q.e,(q.a+q.b)/2,0);return Math.hypot(c.x-m.x,c.z-m.z)<2600}).slice(0,16).map(q=>[q.id,q.n]);if(l.length)Net.tell(p,{k:'rd',l})}},
heard(p,l){if(!Array.isArray(l)||!(p.id<Net.me))return;let ch=0;for(const a of l.slice(0,16)){if(!Array.isArray(a)||!Number.isInteger(a[0])||!Number.isInteger(a[1]))continue;const q=this.all().find(s=>s.id===a[0]);if(!q||q.n===a[1]||Math.abs(a[1]-this.slot(q.id,q.l||q.hw?3000:2300))>3)continue;if(q.v)this.off(q.v);q.n=a[1];q.v=this.plan(q,q.n);if(q.v)this.put(q.v);ch=1}if(ch)this.shut()},
put(v){const e=v.e,H=e.type==='H';v.T=H?62:34;v.H0=v.len/2+v.T+14;v.sig=!H&&(v.kind==='works'||v.kind==='crash');v.lim=50;const c=this.at(e,v.s,0);v.x=c.x;v.z=c.z;v.y=c.y;(this.on.get(e)||this.on.set(e,[]).get(e)).push(v);v.cones=[];v.solid=[];if(v.kind==='closed')this.wall(v);else this.lay(v)},
off(v){const l=this.on.get(v.e),i=l?l.indexOf(v):-1;if(i>=0)l.splice(i,1);if(l&&!l.length)this.on.delete(v.e);this.hide(v)},
// ---- rules of passing: how far a lane is moved aside at this point
aside(e,d,l,s){const L=this.on.get(e);if(!L)return 0;for(const v of L){if(v.d!==d||v.kind!=='works'&&v.kind!=='crash')continue;const p=(s-v.s)*d,a=v.len/2;if(p<-v.H0||p>v.H0)continue;const H=e.type==='H';if(H&&l!==v.lane)continue;const k=p<0?sstep(-a-v.T,-a-7,p):1-sstep(a+7,a+v.T*.8,p);return k*(H?(l?3.8:-3.8):-4.5)}return 0},
// portable lights on narrow roads: 2 go, 1 amber, 0 stop
light(v,d,t){const g=14,c=Math.ceil(v.H0*2/8.6)+4,C=2*(g+c),u=((t+v.s)%C+C)%C,x=v.d===d?u:(u+g+c)%C;return x<g-2?2:x<g?1:0},
// for a car on its lane: the speed to keep and the distance left to a stop line, if it has to stop
drive(v,t,A,DR){const L=this.on.get(v.e);if(!L||v.c)return null;let lim=99,sr=null;for(const w of L){const p=(v.s-w.s)*v.d;if(w.kind==='radar'){if(w.d===v.d&&p<30&&p>-260)lim=Math.min(lim,edgeLimit(v.e)/3.6*.97);continue}if(w.kind==='closed')continue;if(p>w.H0||p<-w.H0-170)continue;if(w.d===v.d||!(v.e.type==='H'))lim=Math.min(lim,p<-w.H0?Math.sqrt(150+2*1.3*Math.max(0,-w.H0-p)):12.2);
  if(w.sig&&p+v.fr<-w.H0+1.5){const left=-w.H0-p-v.fr;if(left<60){const s=this.light(w,v.d,t);let stop=s===0||s===1&&left>v.v*1.3;if(!stop&&left<14)stop=this.meet(w,v,A,DR);if(stop&&(v.hw||0)<150)sr=Math.max(.01,left)}}}return lim>90&&sr==null?null:{lim,sr}},
// somebody comes the other way through the narrow part
meet(w,v,A,DR){for(const c of A)if(c!==v&&c.e===w.e&&!c.c&&c.d!==v.d&&Math.abs(c.s-w.s)<w.H0-3)return true;const h=this.at(w.e,w.s,0).h;for(const q of DR)if(Math.hypot(q.cs[0][0]-w.x,q.cs[0][1]-w.z)<w.H0-3&&Math.cos(q.h-h)*v.d<.2){const r=nearRoad(q.cs[0][0],q.cs[0][1],12);if(r&&r.e===w.e&&r.d<w.e.hw+.5)return true}return false},
// a lane that ends soon: move over in time, never into it
lane(v){const L=this.on.get(v.e);if(!L)return null;for(const w of L)if(w.d===v.d&&(w.kind==='works'||w.kind==='crash')){const p=(v.s-w.s)*v.d;if(p>-w.H0-330&&p<w.H0)return w}return null},
clear(e,s){const L=this.on.get(e);if(!L)return true;for(const v of L)if(v.kind==='closed'||v.kind!=='radar'&&Math.abs(s-v.s)<v.H0+45||v.kind==='radar'&&Math.abs(s-v.s)<25)return false;return true},
solids(x,z){const o=[];for(const v of this.live.values())if(v.solid.length&&Math.hypot(v.x-x,v.z-z)<v.len/2+160)for(const b of v.solid)if(Math.abs(b.x-x)<34&&Math.abs(b.z-z)<34)o.push(b);return o},
// ---- what stands where; numbers only, the pictures come later
lay(v){const e=v.e,d=v.d,H=e.type==='H',a=v.len/2,r=RNG(v.seed),A=(p,lat)=>{const q=this.at(e,v.s+p*d,lat*d);q.h=d>0?q.h:wrapA(q.h+Math.PI);return q},lat0=H?(v.lane?2.2:5.95):.15,lat1=H?(v.lane?5.7:10.4):5.1,mid=(lat0+lat1)/2;v.A=A;v.mid=mid;v.lat0=lat0;v.lat1=lat1;v.th=[];
 const solid=(p,lat,hx,hz,t=0)=>{const q=A(p,lat);v.solid.push({x:q.x,z:q.z,hx,hz,a:q.h+t})},thing=(t,p,lat,turn=0,o={})=>{const q=A(p,lat);v.th.push({t,...q,h:q.h+turn,...o})};
 if(v.kind==='radar'){const L=e.hw+1.75;thing('police',0,L);solid(0,L,1,2.4);v.men=[[-4.2,L+.5,Math.PI,'cop'],[-1,L+2.2,Math.PI*.6,'cop']];return}
 const edge=!H?lat0:v.lane?lat1:lat0,out=!H||!v.lane?lat1:lat0; // cones go along the side of the open lane, slanting in at the start
 for(let p=-a-v.T+4;p<-a-6;p+=H?6.2:4.4){const k=(p+a+v.T)/(v.T-6);v.cones.push(A(p,lerp(out,edge,k)))}for(let p=-a-5;p<=a+4;p+=H?9:6)v.cones.push(A(p,edge));for(let p=a+8;p<a+v.T*.55;p+=5)v.cones.push(A(p,lerp(edge,out,(p-a-4)/(v.T*.55))));
 for(const c of v.cones){c.up=1;c.o=[c.x,c.z]}
 if(v.kind==='works'){thing('board',-a-3,mid,Math.PI);solid(-a-3,mid,1.5,.35);const big=r()<.5;if(big){thing('digger',a*.25,mid+.1,r.r(-.25,.25));solid(a*.25,mid+.1,1.35,2.6);thing('heap',a*.25+7.5,mid+.2);solid(a*.25+7.5,mid+.2,1.4,1.7)}else{thing('roller',a*.2,mid,0);solid(a*.2,mid,1.1,2.3);thing('hot',-a*.25,mid,0,{w:lat1-lat0-.5,l:a*.9})}if(H||v.len>54){thing('lorry',-a*.62,mid,0);solid(-a*.62,mid,1.27,3.9)}
  v.men=[[a*.25-5.5,mid-.4,.3,'w'],[a*.25-7,mid+.8,2.4,'w'],[a*.6,mid,Math.PI,'w'],[-a*.2,mid+.7,1.2,'w']].slice(0,G.lite?3:4)}
 else{const c1=r.i(9),c2=(c1+1+r.i(7))%9,t1=r.pick(['sedan','hatch','suv']),t2=r.pick(['sedan','van','hatch']);thing(t1,-3.5,mid-.3,r.r(.35,.8)*(r()<.5?-1:1),{ci:c1});thing(t2,3.6,mid+(H?.6:.3),r.r(1.9,2.6),{ci:c2});solid(-3.5,mid-.3,1.3,2.1);solid(3.6,mid+.4,1.3,2.1);thing('police',-a-1,mid,.12);solid(-a-1,mid,1,2.4);thing('amb',a+2,mid,0);solid(a+2,mid,1.05,2.7);thing('bits',0,mid);v.men=[[-a+5,mid+1.1,2.8,'cop'],[a-3,mid-.8,.4,'med'],[.2,mid+1.6,1.7,''],[1.2,mid+1.8,-1.4,'cop']].slice(0,G.lite?3:4)}},
wall(v){const e=v.e,L=e.sB-e.sA,g=v.street?14:26;v.th=[];v.men=[];for(const[s,d]of[[e.sA+g,1],[e.sB-g,-1]]){const n=Math.ceil(e.hw*2/3.3);for(let i=0;i<n;i++){const q=this.at(e,s,-e.hw+(i+.5)*e.hw*2/n);v.solid.push({x:q.x,z:q.z,hx:e.hw/n-.06,hz:.3,a:q.h});v.th.push({t:'block',...q,h:d>0?wrapA(q.h+Math.PI):q.h,w:e.hw*2/n-.12,k:i})}}
 if(v.street){const q=this.at(e,v.s,2.1),w=this.at(e,v.s+8,2.2),u=this.at(e,v.s-9,-2);v.th.push({t:'digger',...q},{t:'heap',...w},{t:'hot',...u,w:3.4,l:9});v.solid.push({x:q.x,z:q.z,hx:1.35,hz:2.6,a:q.h},{x:w.x,z:w.z,hx:1.4,hz:1.7,a:w.h});v.at0=q;v.men=[[v.s-5,1.4,.4,'w'],[v.s-6.4,2.6,2.2,'w'],[v.s+3,-1.6,1.6,'w']];v.A=(p,lat)=>this.at(e,p,lat)}},
// ---- the player and the law
open(w){const n=Math.floor((this.now()+w.k*177)/1500);return hash2(w.k,n,33)<.55},
tick(dt){const P=Game.P,q=Game.q,now=this.now();this.t9=(this.t9||0)-dt;const go=this.t9<=0;if(go){this.t9=.2;this.s9=(this.s9||0)-1;if(this.s9<0){this.s9=6;this.sync()}}
 const sp=Math.abs(P.v)*3.6,f=P.front();
 // cones fly away, barriers are solid
 for(const v of this.live.values()){if(!v.cones.length||Math.hypot(v.x-P.x,v.z-P.z)>v.H0+40)continue;const bs=[P.box()];if(P.tr)bs.push(P.tr.box());for(const c of v.cones){if(c.up){for(const b of bs){const dx=c.x-b.x,dz=c.z-b.z,s=Math.sin(b.a),k=Math.cos(b.a),x=dx*k-dz*s,z=dx*s+dz*k;if(Math.abs(x)<b.hx+.16&&Math.abs(z)<b.hz+.16){c.up=0;c.t=0;const w=Math.max(1.5,Math.abs(P.v));c.vx=Math.sin(P.h)*P.v*.8+Math.cos(b.a)*Math.sign(x)*w*.3;c.vz=Math.cos(P.h)*P.v*.8-Math.sin(b.a)*Math.sign(x)*w*.3;c.vy=1.5+w*.16;c.q=0;Snd.hit(.5);if(!(this.coneT>Game.t)){this.coneT=Game.t+12;Game.fine('zone')}break}}}else if(c.t<3){c.t+=dt;c.x+=c.vx*dt;c.z+=c.vz*dt;c.dy=Math.max(0,(c.dy||0)+c.vy*dt);c.vy-=9.8*dt;if(c.dy===0){c.vx*=.9;c.vz*=.9;c.vy*=-.3}c.q=Math.min(1.45,c.q+dt*5);c.r=(c.r||0)+dt*c.vx;v.dirty=1}}}
 if(!q)return;const e=q.e,dir=(Math.sin(P.h)*q.tx+Math.cos(P.h)*q.tz>=0?1:-1)*(P.v<0?-1:1),L=this.on.get(e);
 // portable traffic light
 if(L)for(const v of L)if(v.sig){const fq=nearRoad(f.x,f.z,14);if(!fq||fq.e!==e)continue;const p=(fq.s-v.s)*dir,k=v.id+dir;if(this.lp&&this.lp.k===k&&this.lp.p<-v.H0&&p>=-v.H0&&P.v>1.2&&this.light(v,dir,Game.sg())===0)Game.fine('red');this.lp={k,p}}
 // speed: cameras, a patrol by the road, a police car nearby
 const lim=Game.limit||0;if(lim>20)for(const c of this.cams)if(c.e===e&&c.d===dir){const p=(q.s-c.s)*dir;if(c.p!=null&&c.p<0&&p>=0&&c.p>-25){if(sp>lim+9)this.caught('Камера',sp,lim)}c.p=p}else c.p=null;
 if(L&&lim>20)for(const v of L)if(v.kind==='radar'&&v.d===dir){const p=(q.s-v.s)*dir;if(p>-95&&p<-14&&sp>lim+8&&!v.got){v.got=1;v.known=1;v.hot=Game.t+7;this.caught('Патруль',sp,lim)}if(p>200)v.got=0}
 if(go){let cop=null;for(const l of[Game.tf.l,Game.tf.rl])for(const c of l)if(c.type==='police'&&Math.hypot(c.x-P.x,c.z-P.z)<70)cop=c;if(cop&&lim>20&&sp>lim+13){this.cp=(this.cp||0)+.2;if(this.cp>2.4&&!(this.cpT>Game.t)){this.cpT=Game.t+60;cop.siren=performance.now()+9000;this.caught('Поліцейське авто',sp,lim)}}else this.cp=0;
  this.watch(e,dir,q,sp);this.warn(e,dir,q)}
 this.scale(dt,e,dir,q)},
caught(who,sp,lim){const k=Math.round((420+(sp-lim)*16)*(this.zone?1.6:1)/420*100)/100;if(!Game.set.fine)return;Game.fine('speed',k,`${who}: ${Math.round(sp)} км/год, дозволено ${lim}`);UI.flash()},
// weigh station: called in, driven on, weighed
scale(dt,e,dir,q){const P=Game.P;for(const w of this.weigh){if(w.e!==e&&!w.call)continue;const p=w.e===e?(q.s-w.s)*w.d:null;if(!w.call){if(p!=null&&dir===w.d&&p>-720&&p<-150&&P.tr&&Math.abs(q.lat)<e.hw+2&&!(this.pass>Game.s.hour)&&this.open(w)){w.call=1;w.t=0;UI.toast('Ваговий контроль: заїдь на ваги праворуч','',7000);Snd.ui()}continue}
  const c=P.box(),dx=c.x-w.x,dz=c.z-w.z,al=dx*Math.sin(w.h)+dz*Math.cos(w.h),la=dx*Math.cos(w.h)-dz*Math.sin(w.h);w.near=Math.hypot(dx,dz);w.ok=Math.abs(la)<1.5&&al>(P.tr?2.5:-7)&&al<8.5;if(w.ok&&Math.abs(P.v)<.4){w.t+=dt;if(w.t>2.4){w.call=0;this.weighed(w)}}else w.t=0;
  if(w.call&&(p!=null&&p>150&&Math.abs(q.lat)<e.hw+3||w.near>1500)){w.call=0;if(w.near<1500){this.pass=Game.s.hour+1.5;Game.fine('weigh')}}}},
weighed(w){const P=Game.P,s=Game.s,t=P.mass()/1000,f=v=>v.toFixed(1).replace('.',','),a=P.meta.axles+(P.tr?P.tr.meta.axles.length:0);this.pass=s.hour+9;const bad=P.own.dmg>.35,rows=[['Тягач',f((P.mass()-(P.tr?6800+P.tr.mass*1000:0))/1000)+' т']];if(P.tr){rows.push(['Причіп',f(6.8)+' т'],['Вантаж',f(P.tr.mass)+' т'])}rows.push(['Осей',a]);w.last=f(t);s.st.weigh=(s.st.weigh||0)+1;if(bad)Game.fine('tech');else{s.xp+=60;Snd.ok()}UI.dialog(`<h2>Зважування</h2><table>${rows.map(r=>`<tr><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table><div class="sum">${f(t)} т</div><p>${bad?'Вага гаразд, але тягач побитий. Штраф, і мерщій на СТО.':t>40?'Дозвіл на велику масу є. Щасливої дороги! +60 досвіду':'Усе гаразд, щасливої дороги! +60 досвіду'}</p>`,[['Їхати далі',null]]);Game.save();Game.ach(Eco.checkAch(s))},
// the zone the truck is in, for the limit
zone9(q,P){const L=q&&this.on.get(q.e);this.zone=null;if(!L)return 0;const dir=Math.sin(P.h)*q.tx+Math.cos(P.h)*q.tz>=0?1:-1;for(const v of L)if(v.kind==='works'||v.kind==='crash'){const p=(q.s-v.s)*dir;if((q.e.type!=='H'||v.d===dir)&&p>-v.H0-110&&p<v.len/2+20){this.zone=v;return v.lim}}return 0},
// what comes next on the way: for the board above the navigator
watch(e,dir,q,sp){const legs=Game.rt?Game.rt.legs:[],l0=legs[0]&&legs[0].e===e&&legs[0].d===dir?legs:null,o=[];let m=0;const look=(E,d,s0,base)=>{const g=v=>base+(v.s-s0)*d;for(const v of this.on.get(E)||[]){if(v.kind==='closed')continue;const k=g(v)-(v.kind==='radar'?0:v.len/2+v.T);if(v.kind==='radar'){if(v.d===d&&k>0&&k<900&&v.known)o.push([k,v])}else if(E.type!=='H'||v.d===d){if(k>-v.T-v.len&&k<1300)o.push([Math.max(0,k),v])}}for(const c of this.cams)if(c.e===E&&c.d===d){const k=g(c);if(k>0&&k<480)o.push([k,c])}for(const w of this.weigh)if(w.e===E&&w.d===d&&w.call){const k=g(w);if(k>-60&&k<900)o.push([Math.max(0,k),w])}};
 if(l0)for(let i=0;i<Math.min(4,l0.length);i++){const l=l0[i];look(l.e,l.d,i?l.s0:q.s,m);m+=Math.abs(l.s1-(i?l.s0:q.s));if(m>1400)break}else look(e,dir,q.s,0);for(const w of this.weigh)if(w.call&&!o.some(a=>a[1]===w))o.push([w.near||0,w]);o.sort((a,b)=>(b[1].kind==='weigh')-(a[1].kind==='weigh')||a[0]-b[0]);const n=o[0];this.next=n?{d:n[0],v:n[1],t:this.text(n[1],dir)}:null},
text(v,dir){return v.kind==='works'||v.kind==='crash'?v.sig?'Рух по черзі, дивись на світлофор':v.lane?'Лівий ряд закрито':'Правий ряд закрито':v.kind==='cam'?'Дозволено '+v.lim+' км/год':v.kind==='radar'?'Дозволено '+edgeLimit(v.e)+' км/год':v.t>0?'Стій, зважуємо…':v.ok?'Зупинись на платформі':'Стань на платформу за заправкою'},
// truckers' talk about the road ahead
warn(e,dir,q){this.wt=(this.wt||0)-.2;if(this.wt>0||!Game.rt)return;this.wt=4;let m=0;for(const[i,l]of Game.rt.legs.entries()){const s0=i?l.s0:q.s;for(const v of this.on.get(l.e)||[]){const k=m+(v.s-s0)*l.d;if(k<500||k>3600||v.told||v.kind==='closed'||(v.kind==='radar'||l.e.type==='H')&&v.d!==l.d||v.kind==='radar'&&hash2(v.seed,1,3)<.25)continue;v.told=v.known=1;const n=(l.d>0?l.e.b:l.e.a),c=n.city||n.gateOf,w=c?' перед містом '+c.name:' далі по трасі',T={works:[`ремонт${w}, їдьте повільно`,`дорожники${w}, один ряд закрито`],crash:[`аварія${w}, обережно там`,`двоє не розминулися${w}, поліція вже на місці`],radar:[`патруль із радаром${w}`,`поліція${w}, скиньте швидкість`]}[v.kind];UI.toast('Рація: '+T[v.seed%2],'say',6500);Snd.radio();this.wt=22;return}m+=Math.abs(l.s1-s0);if(m>3600)return}},
// what the maps show: known things only
marks(){const o=[];for(const l of this.on.values())for(const v of l)if(v.kind!=='radar'||v.known)o.push({x:v.x,z:v.z,kind:v.kind,v,n:RKIND[v.kind].n,sub:v.kind==='closed'?(v.street?v.e.a.city.name+', вулицю ремонтують':'Траса '+(v.e.no||'')+', є обʼїзд'):v.kind==='radar'?'Про нього сказали по рації':v.sig?'Рух по черзі, світлофор':v.lane?'Лівий ряд закрито':'Правий ряд закрито'});for(const c of this.cams)o.push({x:c.x,z:c.z,kind:'cam',n:RKIND.cam.n,sub:'Дозволено '+c.lim+' км/год'});for(const w of this.weigh)o.push({x:w.x,z:w.z,kind:'weigh',n:RKIND.weigh.n,sub:'Вантажівки з причепом інколи викликають'});return o},
// drivers who have just passed the patrol flash their lamps
blink(){const P=Game.P,q=Game.q,now=performance.now();if(!q)return;const L=this.on.get(q.e),dir=Math.sin(P.h)*q.tx+Math.cos(P.h)*q.tz>=0?1:-1,r=L&&L.find(v=>v.kind==='radar'&&v.d===dir&&(v.s-q.s)*dir>130&&(v.s-q.s)*dir<1100);for(const l of[Game.tf.l,Game.tf.rl])for(const c of l){if(r&&c.e===r.e&&c.d===-dir&&!c.c&&c.type!=='police'&&!c.fl9){const k=(c.s-q.s)*dir;if(k>25&&k<120&&(r.s-c.s)*dir>60&&c.id%3){c.fl9=now;r.known=1}}
  if(c.fl9&&now-c.fl9<1300){const on=(now-c.fl9)%430<230;for(let i=0;i<2;i++){c.glow[i].visible=on;c.glow[i].scale.setScalar(on?3.2:1.5)}}else if(c.fl9&&c.fl9>1){c.fl9=1;for(let i=0;i<2;i++)c.glow[i].scale.setScalar(1.5)}
  if(c.bl){const a=c.siren>now;c.bl[0].visible=a&&now%500<250;c.bl[1].visible=a&&now%500>=250}}},
// a closed road on the way of a haul: the dispatcher gives more time
detour(){const s=Game.s,j=s.job,rt=Game.rt;if(!j||!j.on||!rt||!M.closed||!M.closed.size)return;const P=Game.P,r=route({x:P.x,z:P.z,h:P.h},M.depots[j.to].road,1);if(!r||rt.km<r.km+3)return;const x=(rt.km-r.km)/62*1.6;if(x>(j.dx||0)+.2){j.due+=x-(j.dx||0);j.dx=x;UI.toast(`Дорогу перекрито. Обʼїзд +${Math.round(rt.km-r.km)} км, часу додали`,'',7000)}}
};
M.closed=new Set();
Object.assign(FINES,{zone:['Збито огорожу на дорозі',120],weigh:['Обʼїзд вагового контролю',900],tech:['Несправний тягач',350]});
