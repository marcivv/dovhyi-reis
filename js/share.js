// One stream of cars for everybody in the room. Each car is driven by one player's game, usually the nearest one.
// The others hear where it is on its lane a few times a second and move it along the same lane in between.
'use strict';
const SHARE={R:900,LOST:2600};
Object.assign(Traffic.prototype,{
// what a car looks like, in one number
look(v){return Math.max(0,TP.findIndex(t=>t[0]===v.type))|v.ci<<4|v.kd<<8|v.ti<<11},
unlook(n){const t=TP[n&15],ci=n>>4&15,kd=n>>8&7,ti=n>>11&31;return t&&ci<CARCOL.length&&ti<=14&&(t[0]==='semi'?kd>0&&kd<6:!kd)?[t[0],ci,kd,ti]:null},
// [id, look, road, next road, bits, along, speed, push, aside, seconds before it goes away]
pack(v){const r=Math.round,b=(v.d>0?1:0)|(v.lane?2:0)|(v.nd>0?4:0)|(v.nl?8:0)|(v.c?16:0)|(v.hit>0?32:0),cr=v.cr==null?-1:r(v.cr*10);if(v.hit>0)return[v.id,this.look(v),-1,0,b,r(v.x*10),r(v.z*10),r(v.h*1000),r((v.kx||0)*10),r((v.kz||0)*10),cr];return[v.id,this.look(v),v.e.id,v.ne?v.ne.id:-1,b,r(v.s*10),r(v.v*10),r((v.a||0)*10),r(v.lo*100),0,cr]},
// a report is checked before anything is built from it
sound(q){if(!Array.isArray(q)||q.length!==11||!q.every(Number.isInteger)||q[0]<1||q[1]<0||!this.unlook(q[1]))return false;const b=q[4];if(b&32)return q[2]===-1&&Math.abs(q[5])<1e6&&Math.abs(q[6])<1e6;const e=M.edges[q[2]];if(!e)return false;const n=b&1?e.b:e.a,f=q[3]<0?null:M.edges[q[3]];if(q[3]>=0&&(!f||(b&4?f.a:f.b)!==n)||b&16&&!f)return false;if(b&2&&e.type!=='H'||f&&b&8&&f.type!=='H')return false;return q[5]>=-50&&q[5]<=(b&16?3000:e.len*10+50)&&q[6]>=0&&q[6]<600},
// put a car where the report says, a moment later
seat(v,q,age){const b=q[4];if(b&32){v.hit=.6;v.x=q[5]/10;v.z=q[6]/10;v.h=q[7]/1000;v.kx=clamp(q[8]/10,-14,14);v.kz=clamp(q[9]/10,-14,14);v.v=0;v.a=0;v.ox=v.oz=null;if(!v.e){const w=nearRoad(v.x,v.z,95);if(w){v.e=w.e;v.d=1;v.lane=0;v.lo=laneOff(w.e,0);v.s=w.s}}}
  else{v.hit=0;v.e=M.edges[q[2]];v.d=b&1?1:-1;v.lane=b&2?1:0;v.node=v.d>0?v.e.b:v.e.a;v.ne=q[3]<0?null:M.edges[q[3]];v.nd=b&4?1:-1;v.nl=b&8?1:0;v.lo=clamp(q[8]/100,-12,12);v.s=q[5]/10;v.v=q[6]/10;v.a=clamp(q[7]/10,-8,3);if(b&16){v.c=this.conn(v.node,v.e,v.d,v.lane,v.ne,v.nd,v.nl);v.fe=v.e;v.s=Math.min(v.s,v.c.len)}else v.c=null;const w=clamp(v.v+v.a*age*.5,0,45)*age;v.v=Math.max(0,v.v+v.a*age);if(w>0){const k=v.v;v.v=w/Math.max(age,.001);this.go(v,age,1);v.v=k}}
  v.cr=q[10]<0?null:q[10]/10},
where(v,o){if(v.hit>0){o.x=v.x;o.z=v.z;o.h=v.h;const w=nearRoad(o.x,o.z,60);o.y=w?w.y:driveH(o.x,o.z);return o}if(v.c)return this.cp(v.c,v.s,o);edgePos(v.e,v.s,o);const la=(v.lo+Road.aside(v.e,v.d,v.lane,v.s))*v.d;o.x-=o.tz*la;o.z+=o.tx*la;o.h=Math.atan2(o.tx*v.d,o.tz*v.d);return o},
// news from friend p: q is a list of reports, age is how old they are
hear(p,l,age,cap){const now=performance.now(),px=Game.P.x,pz=Game.P.z,me=Net.me;for(const q of l){if(!this.sound(q))continue;const id=q[0],mine=this.l.find(v=>v.id===id);
   if(mine){if(now-(mine.tk||-1e9)<3000||p.id>me)continue;this.l.splice(this.l.indexOf(mine),1);mine.own=p.id;this.rl.push(mine)}
   let v=this.rl.find(w=>w.id===id);if(v&&now<(v.held||0)){v.at=now;continue}
   if(!v){const e=M.edges[q[2]],x=q[4]&32?q[5]/10:e.X[clamp(Math.round(q[5]/10/e.step),0,e.n-1)],z=q[4]&32?q[6]/10:e.Z[clamp(Math.round(q[5]/10/e.step),0,e.n-1)],D=Math.hypot(x-px,z-pz);if(D>SHARE.R+80||this.rl.length>=cap&&D>260||this.rl.length>60||this.gone9&&this.gone9.has(id))continue;this.from=p.mate.i.fm;v=this.make(...this.unlook(q[1]));this.from=null;v.id=id;v.th=0;v.wait=0;v.own=p.id;v.at=now;this.seat(v,q,age);if(!v.e){this.scene.remove(v.g);if(v.tr)this.scene.remove(v.tr);continue}v.hs=null;const o=this.where(v,{});if(v.c)o.y=v.c.n.y;v.y=o.y+.05;this.pose(v,o,1);if(v.tr){v.tx=v.x-Math.sin(o.h)*10;v.tz=v.z-Math.cos(o.h)*10;this.pose(v,o,1)}this.rl.push(v);continue}
   const x0=v.x,z0=v.z;v.own=p.id;v.at=now;this.seat(v,q,age);const o=this.where(v,TMPA),dx=x0-o.x,dz=z0-o.z;if(v.hit>0)v.ox=v.oz=null;else if(Math.hypot(dx,dz)<16){v.ox=dx;v.oz=dz}else{v.ox=v.oz=null;v.tx=null}}},
// friends' cars between the reports
mirror(dt){const now=performance.now(),P=Game.P,vis=G.night>.12;for(let i=this.rl.length-1;i>=0;i--){const v=this.rl[i],D=Math.hypot(v.x-P.x,v.z-P.z),old=now-v.at;if(old>(v.slow?6000:SHARE.LOST)||D>1100){this.kill(v);continue}
   if(v.cr!=null){v.cr-=dt;if(v.cr<0){this.kill(v);continue}v.g.visible=v.cr>1.4||Math.sin(v.cr*26)>-.2}else v.g.visible=true;if(v.tr)v.tr.visible=v.g.visible;for(const g of v.glow)g.visible=vis&&D<600;
   if(v.hit>0){v.hit-=dt;v.kx*=.92;v.kz*=.92;v.x+=v.kx*dt;v.z+=v.kz*dt;v.g.position.x=v.x;v.g.position.z=v.z;v.g.rotation.y=v.h;continue}
   if(old<500)v.v=Math.max(0,v.v+(v.a||0)*dt);else if(old>1500&&!v.slow)v.v*=Math.max(0,1-dt*3);this.go(v,dt)}},
// ---- handing a car over
toMate(v,m){const p=Net.peers.get(m.id);if(!p||!p.known||!(p.cars))return false;Net.tell(p,{k:'tk',c:this.pack(v)});const i=this.l.indexOf(v);if(i>=0)this.l.splice(i,1);v.own=p.id;v.at=performance.now()+1500;this.rl.push(v);return true},
take(p,q){if(!this.sound(q)||this.l.some(v=>v.id===q[0]))return;let v=this.rl.find(w=>w.id===q[0]);if(!v){this.hear(p,[q],0,99);v=this.rl.find(w=>w.id===q[0]);if(!v)return}this.mine(v)},
mine(v){const i=this.rl.indexOf(v);if(i>=0)this.rl.splice(i,1);v.own=null;v.tk=performance.now();v.scan=0;v.gap=99;v.wait=0;v.ply=0;v.ign=0;v.lead=null;if(v.hit>0&&v.kx==null)v.kx=v.kz=0;this.l.push(v)},
// this player stops looking after the road: a pause, a hidden tab. Cars near friends go to them
release(){for(const v of this.l.slice()){let b=null,d=SHARE.R-50;for(const m of Net.mates()){if(m.fl&128)continue;const q=Math.hypot(m.x-v.x,m.z-v.z);if(q<d){d=q;b=m}}if(b)this.toMate(v,b)}},
// a friend has left: whoever is nearest to a car goes on with it
orphan(id){const P=Game.P,me=Game.paused||document.hidden?1e9:0;for(const v of this.rl.slice())if(v.own===id){const D=Math.hypot(v.x-P.x,v.z-P.z)+me;let near=1;for(const m of Net.mates())if(m.id!==id&&!(m.fl&128)&&Math.hypot(m.x-v.x,m.z-v.z)<D)near=0;if(near&&D<SHARE.R)this.mine(v);else v.at=performance.now()}},
// the truck I have just pushed belongs to a friend's game: tell them
bump(v){const now=performance.now();v.held=now+450;if(now<(v.bt||0))return;v.bt=now+150;const p=Net.peers.get(v.own);if(p)Net.tell(p,{k:'bp',c:this.pack(v)})},
bumped(q){if(!this.sound(q)||!(q[4]&32))return;const v=this.l.find(w=>w.id===q[0]);if(!v||Math.hypot(v.x-q[5]/10,v.z-q[6]/10)>40)return;v.hit=2.5;v.x=q[5]/10;v.z=q[6]/10;v.kx=clamp(q[8]/10,-14,14);v.kz=clamp(q[9]/10,-14,14);v.g.position.x=v.x;v.g.position.z=v.z;if(v.cr==null)v.cr=7},
// clear a place for a truck that is being moved there
wipe(x,z,r){for(const v of this.l.slice())if(Math.hypot(v.x-x,v.z-z)<r)this.kill(v);for(const v of this.rl.slice())if(Math.hypot(v.x-x,v.z-z)<r){const p=Net.peers.get(v.own);if(p)Net.tell(p,{k:'rm',l:[v.id]});this.forget(v.id);this.kill(v)}},
forget(id){(this.gone9=this.gone9||new Set()).add(id);if(this.gone9.size>200)this.gone9.delete(this.gone9.values().next().value)},
removed(p,l,ask){if(!Array.isArray(l))return;for(const id of l.slice(0,60)){if(!Number.isInteger(id))continue;const o=this.l.find(v=>v.id===id);if(o){if(!ask)continue;this.kill(o);continue}const v=this.rl.find(w=>w.id===id&&w.own===p.id);this.forget(id);if(v)this.kill(v)}},
// leaving the place for good: cars near friends stay with them
move(){if(Net.on)this.release();this.clear()}
});
{const kill=Traffic.prototype.kill;Traffic.prototype.kill=function(v){if(!v.own&&Net.on&&this.l.includes(v))(this.dead=this.dead||[]).push(v.id);kill.call(this,v)}}
Traffic.prototype.give=function(v,m){return Net.on&&this.toMate(v,m)};
// ---- the network side
Object.assign(Net,{
// my cars for every friend: near ones first, by direct link five times a second, through the broker once
cars(n){const T=Game.tf;if(!T||!T.l)return;const still=Game.paused||Game.modal||document.hidden||Game.mode!=='drive';if(still)T.release();
  if(T.dead&&T.dead.length){const l=T.dead.splice(0,60);for(const p of this.peers.values())if(p.known&&p.cars)this.tell(p,{k:'rm',l})}
  const now=Math.round(performance.now()),near=(m,R,N)=>T.l.map(v=>[v,Math.hypot(v.x-m.x,v.z-m.z)]).filter(a=>a[1]<R).sort((a,b)=>a[1]-b[1]).slice(0,N).map(a=>T.pack(a[0]));let rel=[];
  for(const p of this.peers.values()){const m=p.mate;if(m.x==null||!p.cars)continue;if(p.link==='p2p'&&p.fast&&p.fast.readyState==='open'){if(n%3||p.fast.bufferedAmount>30000)continue;const l=near(m,SHARE.R,44);for(let i=0;i<l.length;i+=16)try{p.fast.send(JSON.stringify({t:now,c:l.slice(i,i+16)}))}catch(_){}}else if(p.link==='relay'&&p.known&&n%15===0)rel.push(...near(m,420,16))}
  if(rel.length){const s=new Set();rel=rel.filter(q=>!s.has(q[0])&&s.add(q[0])).slice(0,40);this.sig('a',{k:'tr',t:now,c:rel})}},
gotCars(p,o,slow){if(!Game.ready||!o||!Array.isArray(o.c)||!Number.isFinite(o.t))return;const now=performance.now(),m=p.mate,late=m.off==null?0:now-o.t-m.off,age=clamp((late+(p.rtt||60)/2)/1000,0,1.2);p.cars=1;Game.tf.hear(p,o.c.slice(0,44),age,Math.max(18,G.q.tr*1.6));if(slow)for(const v of Game.tf.rl)if(v.own===p.id)v.slow=1}
});
addEventListener('visibilitychange',()=>{if(document.hidden&&Net.on&&Game.tf&&Game.tf.l)Game.tf.release()});
