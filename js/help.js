// What to do next: the way to the parking spot, the first haul step by step, a camera that keeps the truck in sight
'use strict';
// roofs without walls: the camera must not climb above them
const ROOFS=[];for(const c of CITIES)for(const b of c.blocks)if(b.type==='gas'){const p=b.L(0,-6),s=b.sn!==0;ROOFS.push({x:p.x,z:p.z,hx:s?8:17,hz:s?17:8,a:0,y0:c.y+5.4,y1:c.y+7.4})}
for(const p of M.pads){const q=p.f(0,-3);ROOFS.push({x:q.x,z:q.z,hx:7,hz:15,a:p.h,y0:p.y+5.4,y1:p.y+7})}
// does the segment a-b go through the box; both ends in world space
const segBox=(a,b,q,y0,y1,m)=>{const c=Math.cos(q.a||0),s=Math.sin(q.a||0),L=p=>{const x=p.x-q.x,z=p.z-q.z;return[x*c-z*s,p.y,x*s+z*c]},A=L(a),B=L(b),lo=[-q.hx-m,y0-m,-q.hz-m],hi=[q.hx+m,y1+m,q.hz+m];let t0=0,t1=1;for(let i=0;i<3;i++){const d=B[i]-A[i];if(Math.abs(d)<1e-6){if(A[i]<lo[i]||A[i]>hi[i])return false;continue}let u=(lo[i]-A[i])/d,v=(hi[i]-A[i])/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)return false}return t1>.06};
const HELP={
blocked(a,b){const seen=new Set();for(let i=Math.floor((Math.min(a.x,b.x)-2)/60);i<=Math.floor((Math.max(a.x,b.x)+2)/60);i++)for(let j=Math.floor((Math.min(a.z,b.z)-2)/60);j<=Math.floor((Math.max(a.z,b.z)+2)/60);j++){const l=M.coll.get(i*10000+j);if(l)for(const q of l){if(seen.has(q)||q.h==null||q.kind==='pump')continue;seen.add(q);const y=q.y==null?0:q.y;if(segBox(a,b,q,y,y+q.h+.3,.4))return true}}
  for(const q of ROOFS)if(Math.abs(q.x-a.x)<70&&Math.abs(q.z-a.z)<70&&segBox(a,b,q,q.y0,q.y1,.5))return true;return false},
// the height angle nearest to the wished one from which the truck can be seen
seeAngle(V,a,e,D,dt){const at=k=>TV2.set(V.x-Math.sin(a)*Math.cos(k)*D,V.y+Math.sin(k)*D,V.z-Math.cos(a)*Math.cos(k)*D);this.sa=(this.sa||0)-dt;if(this.sa<=0){this.sa=.12;let w=e;if(this.blocked(V,at(e)))for(const k of[.13,.07,.45,.65,.9,1.15,1.4])if(Math.abs(k-e)>.04&&!this.blocked(V,at(k))){w=k;break}this.sw=w-e}const k=this.ce==null||this.mode!=='drive'?1:Math.min(1,dt*(this.sw?5:2));this.ce=(this.ce||0)+((this.sw||0)-(this.ce||0))*k;return clamp(e+this.ce,.03,1.5)},
// ---- the way over the yard: the navigator points straight at the frame
aim(){const T=this.tgt,P=this.P;this.aimT=null;if(!T)return;const c=P.tr&&!T.pick?P.tr.center():P,dx=T.x-c.x,dz=T.z-c.z,d=Math.hypot(dx,dz);if(d>(T.pick?95:190))return;const a=wrapA(Math.atan2(T.x-P.x,T.z-P.z)-P.h),k=T.pick?0:P.tr?P.tr.h:P.h;this.aimT={T,d,a,f:dx*Math.sin(k)+dz*Math.cos(k),l:dx*Math.cos(k)-dz*Math.sin(k)};this.nav={km:0,here:1,turn:{k:'s',a:-a*57.3,d,t:T.ok?'Стій! Тисни '+(this.touch?'підказку':'T'):T.pick?'До причепа':this.way==='dock'?'До рампи':'До жовтої рамки'}}},
parkHint(){const A=this.aimT,T=this.tgt;if(!A||T.pick)return'';const m=v=>v<9.5?v.toFixed(1).replace('.',','):Math.round(v),dock=this.way==='dock',an=dock?T.an:Math.min(T.an,Math.PI-T.an),side=A.l>0?'ліворуч':'праворуч',n=dock?'Рампа':'Рамка',b=Math.abs(A.a);
  if(A.d>(dock?24:15))return`${n}: ${Math.round(A.d)} м ${b<.5?'попереду':b>2.5?'позаду':A.a>0?'ліворуч':'праворуч'}`;if(dock&&an>1.6)return'Розвернись: до рампи заїжджають задом';if(an>(dock?.12:.25))return dock?`Вирівняй причіп, ще ${Math.round(an*57.3)}°`:'Вирівняй причіп уздовж рамки';if(Math.abs(A.l)>(dock?.95:1.5))return`${n} ${side} на ${m(Math.abs(A.l))} м`;return`Ще ${m(Math.abs(A.f))} м ${A.f>0?'уперед':'назад'}`},
// ---- looking around with the mouse alone: the cursor is taken while driving and given back for every menu
canGrab(){return this.set.lock&&!this.set.mouse&&!this.touch&&this.mode==='drive'&&!this.paused&&!this.modal&&!this.adj&&!UI.radOn},
grab(){if(!this.canGrab()||this.lock)return false;const v=$('view');if(!v.requestPointerLock)return false;try{const p=v.requestPointerLock();if(p&&p.catch)p.catch(()=>{})}catch(_){return false}return true},
give(){this.gave=performance.now();if(this.lock)document.exitPointerLock()},
freeLook(){let fails=0,since=0;document.addEventListener('pointerlockchange',()=>{const on=document.pointerLockElement===$('view'),was=this.lock,now=performance.now();if(on){this.lock=1;fails=0;since=now;if(!this.canGrab())this.give();else if(!this.told){this.told=1;UI.toast('Озирайся мишкою. Esc поверне курсор','',5000)}}else{this.lock=0;/* Esc is taken by the browser: losing the cursor means pause */if(was&&now-since>250&&now-(this.gave||0)>700&&this.canGrab())UI.open()}document.body.classList.toggle('locked',!!on)});
  // the browser refuses for about a second after Esc: ask once more
  document.addEventListener('pointerlockerror',()=>{if(++fails<3)setTimeout(()=>this.grab(),1300)});
  document.addEventListener('mousemove',e=>{if(!this.lock)return;const k=.0021*this.set.look,x=clamp(e.movementX,-160,160),y=clamp(e.movementY,-160,160);this.ret=0;this.yaw-=x*k;this.pit=clamp(this.pit-y*k,-1.1,.9);this.lk=3})},
// called every frame: menus free the cursor by themselves
cursor(){if(this.lock&&!this.canGrab()&&performance.now()-(this.gave||0)>200)this.give()},
// ---- the first haul, step by step
STEPS:[
 [g=>g.touch?'Торкнись кнопки ручного гальма вгорі, щоб рушити':'Натисни <kbd>Пробіл</kbd>, щоб зняти ручне гальмо',g=>!g.P.hand],
 [g=>g.touch?'Тисни «Газ», а кермо веди лівим пальцем':'Тримай <kbd>W</kbd>, щоб їхати. <kbd>A</kbd> і <kbd>D</kbd> повертають кермо',g=>Math.abs(g.P.v)>5],
 [g=>`Їдь за помаранчевою лінією навігатора до «${M.depots[g.s.job.to].co.n}», ${M.depots[g.s.job.to].city.name}`+(g.touch?'':'. <kbd>V</kbd> змінює камеру'),g=>!!g.way],
 [g=>'Ти на місці. Обери, як здати вантаж'+(g.touch?'':': клавіша <kbd>U</kbd>')+'. Диспетчер найпростіше',g=>g.way==='dock'||g.way==='easy'],
 [g=>`Постав причіп у ${g.way==='dock'?'рамку біля рампи, заїжджай задом':'жовту рамку під стрілкою, рівно вздовж неї'}. Коли рамка позеленіє, зупинись і тисни ${g.touch?'підказку':'<kbd>T</kbd>'}`,g=>g.s.st.jobs>0],
 [g=>'Перший вантаж здано! Відкрий планшет'+(g.touch?'':' (<kbd>Tab</kbd>)')+' і візьми наступне замовлення',g=>!!g.s.job],
 [g=>`Їдь по причіп: «${M.depots[g.s.job.from].co.n}», ${M.depots[g.s.job.from].city.name}`,g=>g.s.job&&(g.s.job.on||g.tgt&&g.tgt.pick&&g.aimT&&g.aimT.d<60)],
 [g=>`Стань спиною до причепа й повільно здавай назад (${g.touch?'«Гальмо»':'<kbd>S</kbd>'}), доки не зʼявиться «Зчепити»`,g=>g.s.job&&g.s.job.on]],
guide(){const s=this.s,b=$('guide');if(s.gd==null)s.gd=s.st.jobs>0||s.xp>900?99:0;const N=this.STEPS.length;if(s.gd<5&&s.st.jobs>0)s.gd=5;if(s.gd<N){if(s.gd>1&&s.gd<5&&!s.job)s.gd=5;if(s.gd>5&&!s.job)s.gd=5;if(s.gd===4&&this.way!=='dock'&&this.way!=='easy')s.gd=this.way?3:2;let n=0;while(s.gd<N&&n++<N&&!(s.gd>1&&s.gd!==5&&!s.job)&&this.STEPS[s.gd][1](this)){s.gd++;if(s.gd===N){UI.toast('Далі ти впораєшся сам. Гарної дороги!','ok',6000);this.save()}}}
  const on=this.set.hint&&s.gd<N&&!this.modal&&!this.adj&&!(s.gd>1&&s.gd!==5&&!s.job);b.hidden=!on;document.body.classList.toggle('guided',on);if(!on)return;const h=`<small>Перший рейс, крок ${s.gd+1} з ${N}</small><p>${this.STEPS[s.gd][0](this)}</p><button aria-label="Більше не показувати підказки" title="Більше не показувати">✕</button>`;if(h!==this.gh){this.gh=h;b.innerHTML=h;b.querySelector('button').onclick=()=>{s.gd=99;this.save()}}}
};
