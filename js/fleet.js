// The five tractors. One detailed cab is reshaped, cut and dressed into five different trucks when it is first needed.
// x: +left, y: up, z: +forward, the front axle is z=0. Every truck has a full version and a light one ("lo_") for traffic.
'use strict';
const FLEET=(()=>{
const V3=(x,y,z)=>new THREE.Vector3(x,y,z),sm=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},tab=(T,y)=>{if(y<=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(y<=T[i][0])return lerp(T[i-1][1],T[i][1],(y-T[i-1][0])/(T[i][0]-T[i-1][0]));return T[T.length-1][1]};
class Shop{
constructor(lo){this.lo=lo;this.b={}}
put(part,mat,g){if(this.grp&&part==='body')part=this.grp;const p=this.b[part]||(this.b[part]={});(p[mat]||(p[mat]=[])).push(g)}
// take the source pieces: pick(mat,x,y,z of the middle)->material or null, warp(x,y,z)->[x,y,z], cut: nothing below this height
take(list,pick,warp,cut){for(const[part,q]of list){const g=partGeo(q),P=g.attributes.position.array,N=g.attributes.normal.array,C=g.attributes.color.array,I=g.index.array,out={};
  const vert=(o,i)=>{let k=o.map.get(i);if(k==null){k=o.p.length/3;o.map.set(i,k);o.p.push(P[i*3],P[i*3+1],P[i*3+2]);o.n.push(N[i*3],N[i*3+1],N[i*3+2]);o.c.push(C[i*3])}return k};
  const mid=(o,i,j)=>{const t=(cut-P[i*3+1])/(P[j*3+1]-P[i*3+1]),k=o.p.length/3;for(let a=0;a<3;a++){o.p.push(lerp(P[i*3+a],P[j*3+a],t));o.n.push(lerp(N[i*3+a],N[j*3+a],t))}o.c.push(lerp(C[i*3],C[j*3],t));return k};
  for(let t=0;t<I.length;t+=3){const T=[I[t],I[t+1],I[t+2]],x=(P[T[0]*3]+P[T[1]*3]+P[T[2]*3])/3,y=(P[T[0]*3+1]+P[T[1]*3+1]+P[T[2]*3+1])/3,z=(P[T[0]*3+2]+P[T[1]*3+2]+P[T[2]*3+2])/3,m=pick(q.m,x,y,z,part);if(!m)continue;const o=out[m]||(out[m]={map:new Map(),p:[],n:[],c:[],i:[]});
    if(cut!=null&&T.some(i=>P[i*3+1]<cut)){const L=[];for(let k=0;k<3;k++){const a=T[k],b=T[(k+1)%3],A=P[a*3+1]>=cut,B=P[b*3+1]>=cut;if(A)L.push(vert(o,a));if(A!==B)L.push(mid(o,a,b))}for(let k=2;k<L.length;k++)o.i.push(L[0],L[k-1],L[k]);continue}
    o.i.push(vert(o,T[0]),vert(o,T[1]),vert(o,T[2]))}
  for(const m in out){const o=out[m];if(!o.i.length)continue;const n=o.p.length/3,p=new Float32Array(o.p),nn=new Float32Array(o.n),c=new Float32Array(n*3);for(let i=0;i<n;i++)c[i*3]=c[i*3+1]=c[i*3+2]=o.c[i];
    if(warp){const e=.004;for(let i=0;i<n;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2],w=warp(x,y,z),a=warp(x+e,y,z),b=warp(x,y+e,z),d=warp(x,y,z+e),A=[a[0]-w[0],a[1]-w[1],a[2]-w[2]],B=[b[0]-w[0],b[1]-w[1],b[2]-w[2]],D=[d[0]-w[0],d[1]-w[1],d[2]-w[2]],X=nn[i*3],Y=nn[i*3+1],Z=nn[i*3+2];
      const cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],q1=cr(B,D),q2=cr(D,A),q3=cr(A,B),R=[0,1,2].map(k=>q1[k]*X+q2[k]*Y+q3[k]*Z),l=Math.hypot(...R)||1;for(let k=0;k<3;k++){p[i*3+k]=w[k];nn[i*3+k]=R[k]/l}}}
    const h=new THREE.BufferGeometry();h.setAttribute('position',new THREE.BufferAttribute(p,3));h.setAttribute('normal',new THREE.BufferAttribute(nn,3));h.setAttribute('color',new THREE.BufferAttribute(c,3));h.setIndex(o.i);this.put(part.startsWith('blink')||part==='tail'?part:'body',m,{g:h})}}}
// a smooth sheet f(u,v)->[x,y,z]; it is turned so that it faces away from the point "from"
skin(mat,f,nu,nv,from,o={}){if(this.lo){nu=Math.max(2,Math.ceil(nu*.45));nv=Math.max(2,Math.ceil(nv*.45))}const P=[],N=[],I=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)P.push(...f(i/nu,j/nv));const w=nu+1,at=(i,j)=>{const k=(j*w+i)*3;return[P[k],P[k+1],P[k+2]]};
  let sg=0;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=at(Math.max(0,i-1),j),b=at(Math.min(nu,i+1),j),c=at(i,Math.max(0,j-1)),d=at(i,Math.min(nv,j+1)),u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[d[0]-c[0],d[1]-c[1],d[2]-c[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...n)||1,p=at(i,j);N.push(n[0]/l,n[1]/l,n[2]/l);sg+=(n[0]*(p[0]-from[0])+n[1]*(p[1]-from[1])+n[2]*(p[2]-from[2]))/l}
  if(sg<0)for(let i=0;i<N.length;i++)N[i]=-N[i];for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*w+i,b=a+1,c=a+w,d=c+1;sg<0?I.push(a,c,b,b,c,d):I.push(a,b,c,b,d,c)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setIndex(I);this.put(o.part||'body',mat,{g,c:o.c})}
// a box with soft edges
box(mat,x,y,z,w,h,d,r=.02,o={}){if(this.lo)r=r<.05?0:r;const n=r?5:1,g=new THREE.BoxGeometry(2,2,2,n,n,n),p=g.attributes.position,q=g.attributes.normal,H=[w/2,h/2,d/2];if(r){r=Math.min(r,...H);const T=[1,.62,0],S=(v,k)=>{const s=Math.sign(v),i=Math.round((1-Math.abs(v))*2.5);return s*(H[k]-r+(i<2?r*(i?T[1]:1):0))};for(let i=0;i<p.count;i++){const a=[S(p.getX(i),0),S(p.getY(i),1),S(p.getZ(i),2)],e=a.map((v,k)=>clamp(v,-(H[k]-r),H[k]-r)),v=V3(a[0]-e[0],a[1]-e[1],a[2]-e[2]);v.normalize();p.setXYZ(i,e[0]+v.x*r,e[1]+v.y*r,e[2]+v.z*r);q.setXYZ(i,v.x,v.y,v.z)}}else g.scale(H[0],H[1],H[2]);
  this.put(o.part||'body',mat,{g,m:new THREE.Matrix4().compose(V3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(o.rx||0,o.ry||0,o.rz||0)),V3(1,1,1)),c:o.c})}
cyl(mat,x,y,z,r0,r1,h,ax='y',o={}){const g=new THREE.CylinderGeometry(r1,r0,h,this.lo?9:o.n||22,1,!!o.open);if(ax==='x')g.rotateZ(-Math.PI/2);if(ax==='z')g.rotateX(Math.PI/2);this.put(o.part||'body',mat,{g,m:mtx(x,y,z),c:o.c})}
tube(mat,pts,r,o={}){const c=new THREE.CatmullRomCurve3(pts.map(p=>V3(...p)),false,'catmullrom',o.t==null?.12:o.t);this.put(o.part||'body',mat,{g:new THREE.TubeGeometry(c,this.lo?pts.length*2:pts.length*7,r,this.lo?5:9),c:o.c})}
pair(f){f(1);f(-1)}
// what is seen through the glass: lining, seats, wheel, dashboard and the driver
inside(dz=0){const W='white',b=(x,y,z,w,h,d,r,c,o={})=>this.box(W,x,y,z+dz,w,h,d,r,{c,...o}),G1=[.10,.092,.082],G2=[.21,.18,.145],SE=[.055,.065,.075],wall=(x,y0,y1,z0,z1,c)=>this.skin(W,(u,v)=>[x,lerp(y0,y1,v),lerp(z0,z1,u)+dz],2,2,[x*3,y0,dz],{c});
 for(const s of[1,-1]){wall(s*1.075,1.25,2.08,-.55,1.12,G1);wall(s*1.075,2.72,2.86,-.55,1.05,G2);wall(s*1.075,2.05,2.75,.20,-.06,G2);wall(s*1.075,2.05,2.75,-.34,-.55,G2)}
 this.skin(W,(u,v)=>[lerp(-1.08,1.08,u),2.84,lerp(-.55,1.12,v)+dz],2,2,[0,9,dz],{c:G2});this.skin(W,(u,v)=>[lerp(-1.08,1.08,u),lerp(1.2,2.86,v),-.52+.02*Math.sin(u*44)+dz],44,1,[0,2,-9],{c:[.16,.11,.085]});this.skin(W,(u,v)=>[lerp(-1.08,1.08,u),1.32,lerp(-.55,1.15,v)+dz],1,1,[0,-9,dz],{c:[.03,.03,.03]});
 b(0,1.80,1.0,2.12,.34,.36,.08,[.06,.06,.058]);b(-.12,1.88,.78,.62,.24,.16,.05,[.075,.072,.068]);b(-.14,1.90,.695,.34,.17,.01,0,[.10,.26,.32]);
 for(const s of[1,-1]){b(s*.55,1.66,.02,.52,.16,.52,.07,SE);b(s*.55,2.06,-.27,.50,.74,.15,.07,SE,{rx:-.10});b(s*.55,2.52,-.33,.28,.20,.11,.05,SE)}
 this.b.body[W].push({g:new THREE.TorusGeometry(.225,.020,8,28).rotateX(-1.05),m:mtx(.55,1.96,.66+dz),c:[.035,.035,.035]});b(.55,1.95,.67,.12,.05,.10,.02,[.04,.04,.04],{rx:.5});
 // the driver
 const D={part:'driver'},SK=[.62,.40,.28],SH=[.05,.22,.24];b(.55,2.02,-.10,.42,.56,.25,.11,SH,{...D,rx:-.06});b(.55,1.80,.14,.36,.16,.46,.07,[.05,.07,.12],D);b(.55,2.35,-.09,.12,.12,.12,.04,SK,D);this.put('driver',W,{g:new THREE.SphereGeometry(.108,14,11),m:new THREE.Matrix4().makeTranslation(.55,2.475,-.075+dz).multiply(new THREE.Matrix4().makeScale(.9,1.14,1)),c:SK});b(.55,2.565,-.07,.205,.085,.225,.04,[.72,.20,.06],D);b(.55,2.535,.075,.17,.016,.12,.006,[.60,.16,.05],D);
 for(const s of[1,-1]){const X=.55+s*.22;this.put('driver',W,{g:new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(X,2.22,-.08+dz),V3(X+s*.05,1.97,.10+dz),V3(.55+s*.19,1.99,.56+dz)]),10,.048,7),c:SH});this.put('driver',W,{g:new THREE.SphereGeometry(.052,8,7),m:mtx(.55+s*.19,2.0,.60+dz),c:SK})}}
// a round lamp in a chrome ring, looking forward
lamp(x,y,z,r,o={}){this.cyl(o.ring||'chrome',x,y,z,r*1.18,r*1.18,.07,'z');this.cyl('dark',x,y,z+.028,r*1.06,r*1.06,.02,'z');this.cyl(o.m||'lampW',x,y,z+.036,r*.96,r*.9,.03,'z',{part:o.part})}
badge(x,y,z,s=1,m='chrome'){if(!this.lo)this.put('body',m,{g:new THREE.TorusGeometry(.075*s,.009*s,6,26),m:mtx(x,y,z)});for(const k of[1,-1]){this.box(m,x+k*.030*s,y+.008*s,z,.074*s,.018*s,.014,0,{rz:k*.62});this.box(m,x+k*.012*s,y-.028*s,z,.05*s,.014*s,.014,0,{rz:k*1.15})}}
done(meta){const o={_meta:meta};for(const part in this.b){o[part]=[];for(const m in this.b[part]){const g=merge(this.b[part][m]);g.userData.keep=1;o[part].push({m,geo:g})}}return o}}
// ---- the shape of the source cab's nose
const GW=[[.6,.78],[.72,.80],[.88,.79],[1.0,.84],[1.3,.89],[1.55,.90],[1.7,.93],[1.8,.97],[1.9,1.03],[2.0,1.05]],FZ=[[.36,1.02],[.5,1.23],[.7,1.265],[1.1,1.275],[1.9,1.285],[2.0,1.27]];
const inGrille=(m,x,y,z)=>(m==='plastic'||m==='dark')&&z>1.14&&y>.655&&y<1.995&&Math.abs(x)<tab(GW,y)+.03,isLamp=(m,x,y,z)=>m==='lampW'&&y>.7&&y<1.0,isFog=(m,y)=>m==='lampW'&&y<.7,isVis=(m,x,y,z)=>y>2.69&&y<2.92&&z>1.0&&(m==='plastic'||m==='lampW');
// the front corner at lamp height: k 0 (inner end) .. 1 (side)
const nose=(k,o=0)=>{const a=k*Math.PI/2,e=2/2.7;return[.78+(.40+o)*Math.pow(Math.sin(a),e),.97+(.325+o)*Math.pow(Math.max(0,Math.cos(a)),e)]};
const face=(s,mat,bulge,y0=.64,y1=1.99,o={})=>s.skin(mat,(u,v)=>{const y=lerp(y0,y1,v),w=tab(GW,y)+.035,t=u*2-1;return[t*w,y,tab(FZ,y)+bulge*(1-t*t*t*t)*(o.bell?Math.sin(Math.min(1,(y-y0+.06)/(y1-y0))*Math.PI*.8+.35):1)]},16,16,[0,1.3,0],o);
const src=(n,lo)=>{const l=[];for(const k of lo?[n==='ch2'?'lo_src1':'lo_src3']:['cabS',n])for(const p in MODELS[k])if(p!=='_meta')for(const q of MODELS[k][p])l.push([p,q]);return l};
const slats=(s,mat,n,y0,y1,z,h,d,pad=.05,o={})=>{for(let i=0;i<n;i++){const y=lerp(y0,y1,n>1?i/(n-1):0),w=(tab(GW,y)-pad)*2;s.box(mat,0,y,z,w,h,d,h*.4,o)}};
const T={
// Чумак 360: a day cab with a low roof, round lamps and a plain steel bumper
truck1(s){const lo=s.lo;s.take(src('ch2',lo),(m,x,y,z,p)=>inGrille(m,x,y,z)?null:isLamp(m,x,y,z)?'plastic':isVis(m,x,y,z)&&m==='lampW'?'plastic':m==='paint'&&y<.74&&z>.55?'plastic':m,(x,y,z)=>{const k=sm(1.05,1.3,y);if(z<-.45)z=lerp(z,-.45+(z+.45)*.58,k);if(y>2.92){const t=(y-2.92)/.86;y=2.92+(y-2.92)*.30;z-=t*t*.10*sm(0,1,z)}return[x,y,z]});
  face(s,'dark',.012);slats(s,'plastic',9,.80,1.74,1.315,.045,.05,.09);s.box('chrome',0,1.86,1.325,1.86,.05,.03,.012);s.box('chrome',0,.70,1.31,1.5,.03,.03,.01);for(const x of[-.42,.42])s.box('plastic',x,1.27,1.322,.05,1.02,.05,.012);s.badge(0,1.86,1.352,1.5);
  s.pair(k=>{s.lamp(k*.875,.845,1.285,.088);s.lamp(k*1.045,.845,1.235,.062,{});s.box('yellow',k*.98,3.10,.93,.10,.05,.08,.015)});s.box('plastic',0,.46,1.27,2.28,.20,.12,.05);s.box('dark',0,.585,1.325,.95,.03,.03,0);s.box('white',0,.47,1.337,.52,.11,.012,0)},
// Явір 440: a smooth-nosed long-haul cab with chrome-edged slots and thin light brows
truck2(s){const lo=s.lo;s.take(src('ch2',lo),(m,x,y,z)=>inGrille(m,x,y,z)?null:isLamp(m,x,y,z)?'glass':isVis(m,x,y,z)?(m==='lampW'?'dark':'dark'):m,(x,y,z)=>{if(y>2.92){const t=(y-2.92)/.86;y=2.92+(y-2.92)*.78;z-=t*t*.22*sm(-.2,1,z);x*=1-.035*t}return[x,y,z]});
  face(s,'paint',.045);for(let i=0;i<4;i++){const y=[.80,1.0,1.21,1.42][i],w=[1.32,1.42,1.5,1.52][i];s.box('dark',0,y,1.318,w,.125,.03,.02);s.box('chrome',0,y+.066,1.334,w+.03,.016,.022,.005);if(!lo)for(const e of[-.03,.03])s.box('plastic',0,y+e*.9,1.326,w-.04,.014,.03,0)}
  s.box('plastic',0,1.885,1.31,1.98,.17,.05,.03);s.badge(0,1.655,1.348,1.7);
  s.pair(k=>{s.skin('lampW',(u,v)=>{const[x,z]=nose(lerp(.02,.86,u),.034);return[k*x,.915+u*.04+(v-.5)*.036,z]},12,1,[0,.9,.5]);s.skin('lampW',(u,v)=>{const[x,z]=nose(lerp(.02,.05,u),.034);return[k*x,lerp(.75,.925,v),z]},2,3,[0,.9,.5]);s.lamp(k*.93,.825,1.275,.055,{ring:'dark'});s.lamp(k*1.055,.825,1.22,.045,{ring:'dark'});
   // skirts between the wheels and deflectors behind the cab
   s.box('paint',k*1.19,.66,-1.42,.05,.62,1.42,.022);s.box('chrome',k*1.217,.40,-1.42,.012,.03,1.36,0);s.skin('paint',(u,v)=>[k*(1.10-.03*u*u),lerp(1.15,3.45,v),-1.2-.42*u],3,6,[0,2,-1.2]);s.skin('dark',(u,v)=>[k*(1.075-.03*u*u),lerp(1.15,3.45,v),-1.2-.42*u],3,6,[k*2.4,2,-1.2])})},
// Кряж 530: three axles, a high roof, a bull bar, stacks and work lamps
truck3(s){const lo=s.lo;s.take(src('ch3',lo),(m,x,y,z)=>inGrille(m,x,y,z)?null:m==='paint'&&y<.735&&z>.5?'plastic':m,(x,y,z)=>{if(y>2.92)y=2.92+(y-2.92)*1.07;return[x,y,z]});
  face(s,'dark',.0);for(let i=-6;i<=6;i++){const x=i*.128;s.box('chrome',x,1.27,1.315,.034,1.12,.05,.012)}s.box('chrome',0,1.875,1.325,1.96,.085,.05,.02);s.box('chrome',0,.69,1.31,1.6,.05,.05,.015);s.box('plastic',0,1.27,1.335,1.62,.07,.04,.012);s.badge(0,1.875,1.36,1.1,'dark');
  // bull bar
  s.grp='x_bull';s.tube('chrome',[[-.98,.40,1.40],[-.98,.98,1.45],[-.90,1.08,1.46],[.90,1.08,1.46],[.98,.98,1.45],[.98,.40,1.40]],.036,{t:.05});for(const x of[-.36,.36])s.tube('chrome',[[x,.40,1.40],[x,1.08,1.46]],.026);s.tube('chrome',[[-.98,.72,1.43],[.98,.72,1.43]],.026);for(const x of[-.66,.66])s.lamp(x,.90,1.46,.082);
  // sun visor, roof lamps, beacons, horns
  s.grp='x_visor';s.skin('dark',(u,v)=>[(u*2-1)*1.09,lerp(2.90,2.70,v),1.31+v*.17-.05*Math.pow(u*2-1,4)],10,2,[0,3.4,.6]);s.skin('dark',(u,v)=>[(u*2-1)*1.09,lerp(2.885,2.685,v),1.305+v*.17-.05*Math.pow(u*2-1,4)],10,2,[0,3.4,2.6]);
  s.grp='x_roof';s.tube('chrome',[[-.92,3.62,.62],[-.90,3.90,.66],[.90,3.90,.66],[.92,3.62,.62]],.024,{t:.05});for(let i=0;i<6;i++)s.lamp(-.75+i*.3,3.90,.70,.085);s.pair(k=>{s.grp='x_bcn';s.cyl('lampO',k*.86,3.97,-.35,.085,.07,.17);s.cyl('dark',k*.86,3.865,-.35,.10,.10,.05);
   s.grp='x_horn';s.cyl('chrome',k*.30,3.94,.02,.018,.075,.62,'z');s.grp='x_stack';s.cyl('chrome',k*1.0,2.45,-1.50,.075,.075,2.75);s.cyl('dark',k*1.0,1.75,-1.50,.095,.095,1.05);s.cyl('chrome',k*1.0,3.93,-1.56,.06,.075,.26);
   s.grp=null;s.box('paint',k*1.17,.62,-1.45,.05,.52,1.35,.022);s.box('chrome',k*1.20,.80,-1.45,.012,.04,1.3,0)});if(!lo)for(let i=0;i<4;i++)s.box('metal',0,.93,-1.75-i*.16,1.0,.012,.05,0)},
// Обрій E: electric, no grille at all, a band of light, closed sides
truck5(s){const lo=s.lo;s.take(src('ch3',lo),(m,x,y,z,p)=>inGrille(m,x,y,z)?null:isLamp(m,x,y,z)||isVis(m,x,y,z)?'paint':isFog(m,y)?'paint':Math.abs(x)>1.17&&y>1.98&&y<2.95&&z>.6&&(m==='plastic'||m==='chrome')?null:m,(x,y,z)=>{if(y>2.80){const t=clamp((y-2.80)/.98,0,1);z-=.62*t*t*sm(-.4,1.2,z);x*=1-.06*t*t;y=2.80+(y-2.80)*.96}if(z>.8){const k=sm(.8,1.28,z)*Math.pow(Math.sin(Math.PI*clamp((y-.36)/2.0,0,1)),.8);z+=.17*k*(1-.35*Math.pow(clamp(Math.abs(x)/1.15,0,1),3))}return[x,y,z]});
  const Z=(x,y)=>tab(FZ,y)+.17*Math.pow(Math.sin(Math.PI*clamp((y-.36)/2.0,0,1)),.8)*(1-.35*Math.pow(clamp(Math.abs(x)/1.15,0,1),3));
  s.skin('paint',(u,v)=>{const y=lerp(.64,1.66,v),x=(u*2-1)*(tab(GW,y)+.05);return[x,y,Z(x,y)+.012*(1-Math.pow(Math.abs(u*2-1),6))]},18,14,[0,1.2,0]);
  s.skin('glass',(u,v)=>{const y=lerp(1.60,2.02,v),t=u*2-1,x=t*(tab(GW,y)+.045);return[x,y,Z(x,y)+.02]},18,5,[0,1.8,0]);
  s.skin('lampW',(u,v)=>{const x=(u*2-1)*1.06,y=1.50+(v-.5)*.035;return[x,y,Z(x,y)+.035-.03*Math.pow(Math.abs(x)/1.06,8)]},24,1,[0,1.5,0]);
  s.skin('dark',(u,v)=>{const x=(u*2-1)*.72,y=lerp(.50,.70,v);return[x,y,Z(x,y)+.03]},12,3,[0,.6,0]);s.badge(0,1.22,Z(0,1.22)+.03,2.1,'lampW');
  const nb=(a,y,o)=>{const[x,z]=nose(a,o);return[x,y,z+.17*sm(.8,1.28,z)*Math.pow(Math.sin(Math.PI*clamp((y-.36)/2.0,0,1)),.8)*(1-.35*Math.pow(clamp(x/1.15,0,1),3))]};
  s.pair(k=>{const f=(a,y,o)=>{const p=nb(a,y,o);p[0]*=k;return p};s.skin('dark',(u,v)=>f(lerp(.02,.80,u),lerp(.66,1.04,v),.022),10,6,[0,.8,.4]);for(let i=0;i<3;i++)s.skin('lampW',(u,v)=>f(lerp(.10,.66,u),.735+i*.115+(v-.5)*.052,.034),8,1,[0,.8,.4]);s.skin('lampO',(u,v)=>f(lerp(.70,.77,u),lerp(.70,1.0,v),.034),2,4,[0,.8,.4],{part:k>0?'blinkL':'blinkR'});
   // cameras in place of mirrors
   s.box('dark',k*1.27,2.62,.93,.20,.055,.10,.02);s.box('paint',k*1.37,2.60,.90,.085,.13,.20,.03);s.box('glass',k*1.37,2.60,.795,.06,.08,.012,0);
   // closed sides with a light line
   s.box('paint',k*1.185,.68,-1.43,.06,.72,1.50,.028);s.box('dark',k*1.19,.36,-1.43,.05,.10,1.5,.02);s.box('glow',k*1.218,.90,-1.43,.008,.022,1.36,0);s.skin('paint',(u,v)=>[k*(1.10-.10*u*u),lerp(1.10,3.40-.25*u,v),-1.2-.62*u],5,7,[0,2,-1.2]);s.skin('dark',(u,v)=>[k*(1.075-.10*u*u),lerp(1.10,3.40-.25*u,v),-1.2-.62*u],5,7,[k*2.4,2,-1.2])});s.box('dark',0,1.0,-1.62,1.7,.10,.9,.03)},
// Буревій 620: a bonnet, a long wheelbase and a lot of chrome
truck4(s){const lo=s.lo,ZC=-1.5,ZR=-1.84,CUT=1.40;
  const cab=z=>z>-1.36;s.take(src('ch3',lo).filter(([p])=>p==='body'),(m,x,y,z)=>y>CUT-.12&&cab(z)&&!inGrille(m,x,y,z)&&!isVis(m,x,y,z)?m:null,(x,y,z)=>{if(y>2.92){const t=(y-2.92)/.86;y=2.92+(y-2.92)*.86;z-=t*t*.16*sm(0,1,z)}return[x,y,z+ZC]},CUT);
  s.take(src('ch3',lo),(m,x,y,z,p)=>z<-1.95&&y<1.36&&!(p.startsWith('blink')&&z>-1)?m:null,(x,y,z)=>[x,y,z+ZR]);
  for(const k of[1,-1])s.box('dark',k*.42,.84,-1.7,.09,.24,5.2,.015);
  // lower cab, sills, steps, tanks
  s.box('paint',0,1.13,-1.62,2.30,.60,2.30,.07);s.box('chrome',0,1.405,-1.60,2.345,.045,2.36,.018);s.box('dark',0,.80,-1.6,1.9,.16,2.2,.03);
  s.pair(k=>{s.cyl('chrome',k*.93,.62,-1.45,.29,.29,1.15,'z');for(const z of[-1.02,-1.88])s.cyl('dark',k*.93,.62,z,.297,.297,.05,'z');for(const y of[.44,.80])s.box('metal',k*1.20,y,-.62,.16,.035,.46,.01);s.box('dark',k*1.06,.62,-.62,.10,.52,.46,.02);s.box('paint',k*1.02,.66,-2.72,.36,.52,.82,.05);s.box('chrome',k*1.205,.66,-2.72,.012,.05,.74,0);
   // front fenders
   s.skin('paint',(u,v)=>{const a=lerp(-.10,Math.PI*.985,u),c=Math.cos(a),sn=Math.sin(a),q=v<.72?0:(v-.72)/.28*Math.PI/2,R=.655-.07*(1-Math.cos(q)),x=v<.72?lerp(.40,1.14,v/.72):1.14+.085*Math.sin(q),e=.86,fx=Math.sign(c)*Math.pow(Math.abs(c),e)*R*1.06,fy=Math.pow(Math.max(0,sn),e)*R*.98-Math.max(0,-sn)*R;return[k*x,.505+fy,fx]},22,9,[k*.7,.3,0]);
   s.skin('dark',(u,v)=>{const a=lerp(0,Math.PI*.97,u);return[k*lerp(.40,1.18,v),.505+Math.sin(a)*.60,Math.cos(a)*.62]},14,1,[k*.8,2.2,0]);
   s.skin('paint',(u,v)=>[k*lerp(1.0,1.20,Math.sin(v*Math.PI/2)),lerp(1.10,.52,v)-.02*u,lerp(-.60,-.38,u)-.0*v],3,5,[0,.8,-.4]);
   // lamps on the fenders
   s.box('chrome',k*.93,1.06,.70,.40,.27,.22,.05);for(const x of[.84,1.02])s.lamp(k*x,1.06,.80,.075);s.box('chrome',k*.93,.86,.74,.12,.18,.10,.02);s.box('lampO',k*1.155,1.06,.72,.03,.12,.09,.01,{part:k>0?'blinkL':'blinkR'});
   // air cleaners and stacks
   s.cyl('chrome',k*1.13,1.78,-.36,.145,.145,.52);s.cyl('chrome',k*1.13,2.09,-.36,.145,.08,.10);s.cyl('chrome',k*1.13,1.48,-.36,.08,.145,.08);s.tube('dark',[[k*1.13,1.5,-.36],[k*1.0,1.42,-.30],[k*.8,1.42,-.2]],.05);
   s.grp='x_stack';s.cyl('chrome',k*1.02,2.55,-2.98,.082,.082,3.0);s.cyl('metal',k*1.02,1.72,-2.98,.105,.105,1.0);s.tube('chrome',[[k*1.02,4.03,-2.98],[k*1.02,4.16,-3.0],[k*1.02,4.27,-3.10]],.08,{t:.5});s.grp=null;for(const x of[.18,.52,.84])s.box('lampO',k*x,3.545,-.93,.09,.06,.10,.02)});s.box('metal',0,.945,-3.45,1.5,.02,1.15,0);
  // bonnet: rounded sections from the grille back to the windscreen
  const hw=t=>lerp(.60,.985,Math.pow(t,.8)),ht=t=>lerp(1.60,2.03,sm(-.1,1.15,t)),hb=t=>lerp(.80,1.12,t),hz=t=>lerp(1.20,-.30,t);
  const hood=(u,v,o=0)=>{const a=u*Math.PI,e=2/4.2,c=Math.cos(a),sn=Math.sin(a),W=hw(v)+o,t=ht(v)+o,b=hb(v),q=Math.pow(sn,e);return[Math.sign(c)*Math.pow(Math.abs(c),e)*W,lerp(b,t,q)+(1-Math.abs(c))*.035*(1-v*.4),hz(v)]};
  s.skin('paint',(u,v)=>hood(u,v),30,14,[0,1.1,.4],{part:'hood'});s.skin('chrome',(u,v)=>hood(lerp(.485,.515,u),v,.012),2,14,[0,1.1,.4],{part:'hood'});
  for(let i=0;i<4;i++)s.pair(k=>s.skin('dark',(u,v)=>{const p=hood(k>0?.055+u*.05:.945-u*.05,.34+i*.09+v*.045,.006);return p},2,2,[0,1.2,.4],{part:'hood'}));
  // radiator shell and grille
  s.skin('chrome',(u,v)=>{const p=hood(u,0,v<.5?.03:.03-.115*(v-.5)*2);p[2]=1.20+(v<.5?v*.24:.12);return p},30,4,[0,1.15,.9]);s.box('chrome',0,.80,1.27,1.22,.07,.12,.02);s.skin('dark',(u,v)=>{const p=hood(u,0,-.05);return[p[0]*v,lerp(1.15,p[1],v),1.265]},24,3,[0,1.2,0]);
  for(let i=-5;i<=5;i++){const x=i*.092,t=1.60-.03-Math.pow(Math.abs(x)/.56,4)*.10;s.box('chrome',x,(t+.82)/2,1.285,.026,t-.82,.035,.008)}s.box('chrome',0,1.20,1.30,1.05,.03,.03,.008);s.badge(0,1.66,1.335,1.0);
  // bumper, tow hooks, plate, visor
  s.skin('chrome',(u,v)=>{const t=u*2-1,b=Math.pow(Math.abs(t),5);return[t*1.24,lerp(.34,.70,v),1.47-.30*b+.035*Math.sin(v*Math.PI)]},20,6,[0,.5,0]);s.skin('dark',(u,v)=>{const t=u*2-1,b=Math.pow(Math.abs(t),5);return[t*1.23,.695,lerp(1.02,1.47-.30*b,v)]},14,1,[0,-2,1]);s.box('dark',0,.52,1.18,1.7,.22,.36,.03);s.box('white',0,.47,1.512,.52,.11,.012,0);s.pair(k=>{s.lamp(k*.72,.56,1.485,.07);s.box('yellow',k*.98,.56,1.45,.15,.07,.05,.01)});
  s.grp='x_visor';s.skin('chrome',(u,v)=>[(u*2-1)*1.08,lerp(2.93,2.70,v),1.28+ZC+v*.22-.06*Math.pow(u*2-1,4)],10,2,[0,3.4,-1.1]);s.skin('dark',(u,v)=>[(u*2-1)*1.075,lerp(2.915,2.685,v),1.275+ZC+v*.22-.06*Math.pow(u*2-1,4)],10,2,[0,3.4,1.2]);s.grp=null;s.box('paint',0,2.81,1.18+ZC,2.12,.24,.16,.03);
  s.box('dark',0,1.75,1.10+ZC,1.95,.7,.10,.02)}};
const M0={truck1:['ch2',2],truck2:['ch2',2],truck3:['ch3',3],truck4:['ch3',3],truck5:['ch3',3]},cache={};
const BASE={2:{wb:2.76,axles:2,front:-1.35,back:1.22,f:-1.35,fifth:2.701,H:3.78,end:3.62,nose:0},3:{wb:2.76,axles:3,front:-1.35,back:1.22,f:-1.35,fifth:3.581,H:3.78,end:4.91,nose:0}},META={truck1:{H:3.2},truck2:{H:3.6},truck3:{front:-1.52,H:4.05},truck4:{wb:4.6,front:-1.53,back:2.85,f:.15,fifth:5.25,end:6.75,nose:1.5,H:4.3},truck5:{front:-1.50}};
const make=(n,lo)=>{const k=(lo?'lo_':'')+n;if(!cache[k]){const s=new Shop(lo);T[n](s);if(!lo)s.inside(n==='truck4'?-1.5:0);const meta={...BASE[M0[n][1]],...META[n]};cache[k]=s.done(meta)}return cache[k]};
const lo1=MODELS.lo_truck1,lo3=MODELS.lo_truck3;MODELS.lo_src1=lo1;MODELS.lo_src3=lo3;
for(const n in T)for(const lo of[0,1]){const k=(lo?'lo_':'')+n;Object.defineProperty(MODELS,k,{configurable:true,enumerable:true,get:()=>make(n,lo)})}
// ---- passenger cars: a lofted body, a glasshouse with pillars, lamps, grille
const CARS={ // y of the bonnet, belt, boot and roof; z of the windscreen foot and head, of the rear window head and foot (parts of half the length)
hatch:{H:1.47,hood:[.74,.93],belt:.95,boot:.97,ws:[.50,.14],rw:[-.80,-.985],wr:.72,gh:.055,face:1},
sedan:{H:1.43,hood:[.72,.90],belt:.93,boot:.97,ws:[.46,.10],rw:[-.42,-.76],wr:.72,gh:.05,face:2},
suv:{H:1.74,hood:[.98,1.12],belt:1.12,boot:1.13,ws:[.46,.20],rw:[-.86,-.99],wr:.78,gh:.09,face:3,rails:1,y0:.30},
van:{H:2.02,hood:[.98,1.18],belt:1.20,boot:1.2,ws:[.80,.42],rw:[-.985,-.995],wr:.84,gh:.06,face:4,panel:1,y0:.28}};
const car=n=>{const s=new Shop(0),o=CARS[n],M=CM[n],L=M.L/2,W=M.W-.03,y0=o.y0||.24,R=.33,b0=.05;
 // plan: narrower towards the ends; the top line of the lower body
 const pw=z=>{const t=Math.abs(z)/L;return W*(1-.055*Math.pow(t,3)-.20*Math.pow(Math.max(0,(t-.82)/.18),2.4))},top=z=>{const t=z/L;return t>o.ws[0]?lerp(o.hood[1],o.hood[0],Math.pow((t-o.ws[0])/(1-o.ws[0]),1.7)):t<o.rw[1]?o.boot-.05*Math.pow((o.rw[1]-t)/Math.max(.01,1+o.rw[1]),2):lerp(o.boot,o.belt,sm(o.rw[1],o.ws[0],t))};
 const zs=u=>{const t=u*2-1;return L*(Math.sign(t)*Math.pow(Math.abs(t),.72))};
 // v: 0 left sill .. .5 middle of the top .. 1 right sill
 const body=(z,v,f=0)=>{const q=Math.abs(v*2-1),sg=v<.5?1:-1,w=pw(z)+f,h=top(z),e=Math.max(0,(Math.abs(z)/L-.90)/.10),yb=y0+.10*e*e,hh=h-.05*e*e;let x,y;if(q>.42){const k=(1-q)/.58;y=lerp(yb,hh-.075,k);x=w*(1-.055*Math.pow(1-k,3)-.035*Math.pow(k,2)+.012*Math.exp(-Math.pow((k-.62)/.07,2)))}else{const k=q/.42,c=Math.pow(k,9);x=w*.965*(k<.86?k*.985:lerp(.847,1,Math.sin((k-.86)/.14*Math.PI/2)));y=hh+.018*(1-k*k)+f-.093*c}return[sg*x,y,z]};
 s.skin('paint',(u,v)=>body(zs(u),v),22,24,[0,.5,0]);for(const e of[1,-1])s.skin('paint',(u,v)=>{const p=body(e*L,u);return[p[0]*v,lerp(.55,p[1],v),e*(L+.035*(1-v*v))]},18,2,[0,.5,0]);
 // on the body: patches given by z and v, k is the side
 const patch=(mat,z0,z1,v0,v1,f,nu,nv,O={})=>s.skin(mat,(u,v)=>body(lerp(z0,z1,u),lerp(v0,v1,v),f),nu,nv,[0,.5,0],O),endp=(mat,e,x0,x1,ya,yb,f,O={})=>s.skin(mat,(u,v)=>{const x=lerp(x0,x1,u),w=pw(e*L);return[x,lerp(ya,yb,v),e*(L+.035*(1-Math.pow(clamp(Math.abs(x)/w,0,1),2))+f)]},8,2,[0,.5,0],O);
 // the glasshouse
 const zf=L*o.ws[0],zr=L*o.rw[1],za=L*o.ws[1],zc=L*o.rw[0],gh=(z,t,f=0)=>{const k=z>za?sm(-.12,1,(zf-z)/(zf-za))/.9999:z<zc?sm(-.12,1,(z-zr)/Math.max(.01,zc-zr)):1,H=(o.H-top(z)+.02)*Math.min(1,z>za?(zf-z)/(zf-za)*1.0:z<zc?(z-zr)/Math.max(.01,zc-zr):1)-.035*Math.pow(clamp((z-(za+zc)/2)/((za-zc)/2),-1,1),2)*k,q=Math.abs(t*2-1),sg=t<.5?1:-1,w0=pw(z)*.93+f,w1=lerp(w0,W*o.wr+f,clamp(H/(o.H-o.belt),0,1)),yb=top(z)-.02;let x,y;if(q>.62){const m=(1-q)/.38;x=lerp(w0,w1,m);y=lerp(yb,yb+Math.max(0,H-.05),m)}else{const m=q/.62,c=Math.pow(m,7);x=w1*(m<.88?m:lerp(.88,1,Math.sin((m-.88)/.12*Math.PI/2)));y=yb+Math.max(0,H)+f+.02*(1-m*m)*Math.min(1,H*3)-.05*c*Math.min(1,H*4)}return[sg*x,y,z]};
 const gz=u=>{const a=[zf-.002,lerp(zf,za,.5),za,lerp(za,zc,.5),zc,lerp(zc,zr,.5),zr+.002],k=u*6,i=Math.min(5,Math.floor(k));return lerp(a[i],a[i+1],k-i)},gp=(mat,u0,u1,t0,t1,f,nu,nv)=>s.skin(mat,(u,v)=>gh(gz(lerp(u0,u1,u)),lerp(t0,t1,v),f),nu,nv,[0,1,(za+zc)/2]);
 for(const e of[1,-1])endp('paint',e,-W*.77,W*.77,y0+.05,.64,.001);gp('glass',0,o.panel?.5:1,0,1,0,o.panel?9:18,18);if(o.panel)gp('paint',.485,1,0,1,.004,10,18);gp('paint',.335,.667,.175,.825,.008,8,16);for(const[a,b]of[[.165,.215],[.835,.785]]){gp('paint',.0,.36,a,b,.009,8,3);gp('paint',.64,1,a,b,.009,8,3)}
 const pil=(u,w)=>{gp('paint',u-w,u+w,-.0,.18,.009,2,4);gp('paint',u-w,u+w,1,.82,.009,2,4)};pil(.485,.012);if(o.panel){}else if(n==='sedan')pil(.668,.035);else{pil(.61,.010);pil(.70,.055)}
 if(o.rails)s.pair(k=>s.tube('dark',[[k*W*.70,o.H-.02,za*.8],[k*W*.71,o.H+.055,za*.5],[k*W*.71,o.H+.055,zc*.75],[k*W*.70,o.H-.02,zc*.95]],.018));
 // wheel wells, sills, door gaps, handles, mirrors
 for(const w0 of M.w)s.pair(k=>{const z=-w0;s.cyl('dark',k*(W-.115),R+.03,z,.385,.385,.24,'x',{n:26});s.skin('plastic',(u,v)=>{const a=lerp(-.12,Math.PI+.12,u),r=lerp(.375,.425,v);return[k*(W+.012),R+.03+Math.sin(a)*r,z+Math.cos(a)*r]},16,1,[0,.6,z])});
 const side=(mat,z0,z1,ya,yb,f,O)=>s.pair(k=>s.skin(mat,(u,v)=>{const z=lerp(z0,z1,u);return[k*(pw(z)+f),lerp(ya,yb,v),z]},6,1,[0,.5,0],O));
 side('plastic',-M.w[0]>0?M.w[0]*0-L*.32:-L*.32,L*.32,y0-.02,y0+.13,.006);for(const u of[.36,.485,o.panel?.485:.61]){const z=gz(u);side('dark',z-.006,z+.006,y0+.13,o.belt-.09,.0045)}s.pair(k=>{for(const u of[.455,o.panel?.455:.585])s.box('plastic',k*(W+.004),o.belt-.17,gz(u),.03,.028,.15,.01);s.box('paint',k*(W+.085),o.belt+.075,lerp(zf,za,.42),.17,.12,.085,.035);s.box('glass',k*(W+.09),o.belt+.075,lerp(zf,za,.42)-.045,.13,.085,.008,0)});
 // front: lamps round the corner, grille, bumper, plate
 const yl=o.hood[0]-.10;s.pair(k=>{s.skin('lampW',(u,v)=>{const z=lerp(L*.862,L*1.0,u),t=clamp(u,0,1);return[k*(pw(z)*.985+.012-.0*t),lerp(yl-.055,yl+.045-.02*u,v),z]},6,2,[0,.5,0],{part:'head'});endp('lampW',1,k*W*.44,k*W*.775,yl-.055,yl+.04,.008,{part:'head'});endp('dark',1,k*W*.41,k*W*.79,yl-.07,yl+.055,.004);endp('lampW',1,k*W*.56,k*W*.70,y0+.14,y0+.19,.012,{part:'head'})});
 const g=o.face;endp('dark',1,-W*(g===3?.40:.36),W*(g===3?.40:.36),yl-(g===2?.05:.12),yl+(g===1?.0:.045),.007);for(let i=0;i<(g===3?2:3);i++)endp(g===4?'plastic':'chrome',1,-W*.36,W*.36,yl-.10+i*.055-(g===1?.02:0),yl-.09+i*.055-(g===1?.02:0),.011);endp('plastic',1,-W*.74,W*.74,y0+.03,y0+.21,.006);endp('white',1,-.26,.26,y0+.23,y0+.335,.012);
 // rear: lamps, plate, bumper, exhaust
 const yr=(n==='van'?1.0:o.boot-.16),tall=n==='hatch'||n==='van'||n==='suv';s.pair(k=>{s.skin('lampR',(u,v)=>{const z=lerp(-L*.90,-L*1.0,u);return[k*(pw(z)*.985+.012),lerp(yr-(tall?.12:.06),yr+.07,v),z]},4,2,[0,.5,0],{part:'tail'});endp('lampR',-1,k*W*(tall?.60:.42),k*W*.775,yr-(tall?.12:.06),yr+.07,.008,{part:'tail'})});endp('plastic',-1,-W*.74,W*.74,y0+.03,y0+.20,.006);endp('white',-1,-.26,.26,yr-.13,yr-.025,.012);endp('chrome',-1,-W*.34,W*.34,yr+.0,yr+.014,.010);s.cyl('chrome',-W*.55,y0+.02,-L+.02,.035,.035,.12,'z');
 s.skin('dark',(u,v)=>[lerp(-W*.88,W*.88,u),y0+.02,lerp(-L*.95,L*.95,v)],1,1,[0,3,0]);return s.done(M)};
const CM={};for(const n in CARS){CM[n]=MODELS[n]._meta;Object.defineProperty(MODELS,n,{configurable:true,enumerable:true,get:()=>cache[n]||(cache[n]=car(n))})}
// ---- loads wider than the lane markings like: an empty deck, boards, beacons and something huge on it
const DECK=1.285,WIDE={
tr_boat(s){const Z0=-11.2,Z1=.5,hb=t=>1.62*(1-Math.pow(t,3.4))*(.90+.10*Math.sin(Math.min(1,t*1.6)*Math.PI/2)),kl=t=>1.62+1.25*Math.pow(Math.max(0,t-.45)/.55,2.2),sh=t=>3.0+.42*t*t,z=t=>lerp(Z0,Z1,t);
 for(const k of[1,-1]){s.skin('white',(u,v)=>{const b=hb(u),y0=kl(u),y1=sh(u),c=Math.pow(v,.62);return[k*b*(v<.5?Math.pow(v*2,.8)*.86:lerp(.86,1,(v-.5)*2)),lerp(y0,y1,v<.5?v*.7:lerp(.35,1,(v-.5)*2)),z(u)+c*0]},28,12,[0,2.6,(Z0+Z1)/2],{c:[.86,.88,.9]});s.skin('paint',(u,v)=>{const w=lerp(.80,.93,v),b=hb(u);return[k*(b*lerp(.86,1,(w-.5)*2)+.012),lerp(kl(u),sh(u),lerp(.35,1,(w-.5)*2)),z(u)]},28,1,[0,2.6,(Z0+Z1)/2]);
  s.tube('metal',[.03,.3,.6,.86,.97].map(t=>[k*(hb(t)-.05),sh(t)+(t>.5?.42:.04),z(t)]),.022)}
 s.skin('white',(u,v)=>[hb(1-v)*(u*2-1),sh(1-v)-.02,z(1-v)],6,22,[0,-9,-5],{c:[.62,.50,.34]});s.skin('white',(u,v)=>[hb(0)*(u*2-1)*lerp(.86,1,v),lerp(1.75,3.0,v),Z0],6,3,[0,2,0],{c:[.86,.88,.9]});
 // cabin with a raked windscreen
 const cab=(u,v,g=0)=>{const a=u*Math.PI*2,e=.42,X=Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),e),Q=Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),e),y=lerp(2.95,4.18,v);return[X*(1.12-.16*v+g),y,-6.1+Q*(2.1-(Q>0?.95*v:.12*v)+g)]};
 s.skin('white',(u,v)=>cab(u,v),36,6,[0,3.5,-6.1],{c:[.88,.9,.92]});s.skin('glass',(u,v)=>cab(u,lerp(.42,.86,v),.012),36,2,[0,3.5,-6.1]);s.skin('white',(u,v)=>{v=lerp(.08,1,v);const p=cab(u,1,.07);return[p[0]*v,4.2+.05*(1-v*v),-6.4+(p[2]+6.4)*v]},36,3,[0,0,-6.1],{c:[.88,.9,.92]});s.box('metal',0,4.27,-6.4,.36,.08,.42,.03);for(let i=0;i<7;i++){const p=cab(i/7+.03,.64,.02);s.box('white',p[0],3.72,p[2],.07,.62,.07,.01,{c:[.88,.9,.92]})}
 s.pair(k=>{s.box('dark',k*.42,2.75,Z0-.22,.42,.75,.42,.12);s.box('dark',k*.42,2.05,Z0-.24,.16,1.0,.22,.05);s.cyl('metal',k*.42,1.72,Z0-.34,.17,.17,.06,'z')});
 // cradle
 for(const z0 of[-9.6,-6.4,-3.2]){s.box('wood',0,DECK+.12,z0,2.9,.24,.3,.02);s.pair(k=>s.box('wood',k*1.22,1.9,z0,.16,1.15,.26,.02,{rz:k*-.35}));s.pair(k=>s.tube('yellow',[[k*1.25,DECK-.1,z0+.4],[k*1.66,2.9,z0+.4],[k*1.55,3.02,z0+.4]],.022))}},
tr_trafo(s){const G=[.33,.37,.39],b=(x,y,z,w,h,d,r,o={})=>s.box('white',x,y,z,w,h,d,r,{c:G,...o}),zc=-6.6;
 s.box('wood',0,DECK+.10,zc+1.9,3.0,.2,.4,.02);s.box('wood',0,DECK+.10,zc-1.9,3.0,.2,.4,.02);b(0,2.72,zc,2.0,2.55,5.2,.10);b(0,4.02,zc,2.16,.10,5.36,.03);b(0,1.5,zc,2.2,.12,5.4,.03);
 s.pair(k=>{for(let i=0;i<22;i++){const z=zc-2.35+i*.2238;if(i%8===7)continue;b(k*1.34,2.62,z,.56,1.95,.045,0)}for(const y of[3.62,1.62])s.cyl('white',k*1.34,y,zc,.075,.075,4.9,'z',{c:G});for(const z of[-1.8,0,1.8])b(k*1.02,2.7,zc+z,.10,2.4,.14,.02)});
 for(const z of[-1.5,0,1.5]){for(let i=0;i<6;i++)s.cyl('white',-.35,4.12+i*.085,zc+z,i%2?.10:.16,i%2?.10:.16,.085,'y',{c:[.30,.10,.05],n:14});s.cyl('metal',-.35,4.68,zc+z,.045,.045,.16,'y',{n:10});for(let i=0;i<3;i++)s.cyl('white',.55,4.12+i*.07,zc+z,i%2?.07:.11,i%2?.07:.11,.07,'y',{c:[.30,.10,.05],n:12})}
 s.cyl('white',.25,4.42,zc-2.0,.30,.30,1.5,'z',{c:G});s.box('white',0,2.9,zc+2.64,.9,1.2,.16,.03,{c:[.24,.27,.29]});s.box('yellow',0,3.75,zc+2.63,.42,.36,.02,0);s.box('yellow',0,3.75,zc-2.63,.42,.36,.02,0);
 s.pair(k=>{for(const z of[2.9,-2.9])s.tube('metal',[[k*1.1,DECK,zc+z*1.35],[k*1.0,3.9,zc+z*.88]],.022,{t:0});for(const z of[-2.62,2.62])s.box('metal',k*.7,3.7,zc+z,.16,.22,.1,.02)});for(const z of[-.5,-10.9,-11.6]){s.box('wood',.5,DECK+.28,z,.95,.5,.6,.02);s.box('wood',-.62,DECK+.2,z,.8,.36,.5,.02)}},
tr_vat(s){const R=1.62,Y=DECK+.28+R,Z0=-10.6,Z1=-.7,M='satin';s.skin(M,(u,v)=>{const a=u*Math.PI*2;return[Math.cos(a)*R,Y+Math.sin(a)*R,lerp(Z0,Z1,v)]},44,1,[0,Y,-5.6]);for(const[e,z]of[[1,Z1],[-1,Z0]])s.skin(M,(u,v)=>{const a=u*Math.PI*2,k=lerp(.06,1,v);return[Math.cos(a)*R*Math.sin(k*Math.PI/2),Y+Math.sin(a)*R*Math.sin(k*Math.PI/2),z+e*.62*Math.cos(k*Math.PI/2)]},36,8,[0,Y,-5.6]);
 for(const z of[-10.55,-8.1,-5.65,-3.2,-.75])s.skin(M,(u,v)=>{const a=u*Math.PI*2,r=R+.045*Math.sin(v*Math.PI);return[Math.cos(a)*r,Y+Math.sin(a)*r,z-.07+.14*v]},44,3,[0,Y,z]);
 for(const z of[-9.0,-2.3]){s.skin('metal',(u,v)=>{const a=lerp(Math.PI*1.16,Math.PI*1.84,u);return[Math.cos(a)*(R+.03),Y+Math.sin(a)*(R+.03),z-.22+.44*v]},18,1,[0,Y,z]);s.box('metal',0,DECK+.10,z,2.6,.2,.44,.02);s.pair(k=>s.box('metal',k*1.02,DECK+.36,z,.12,.5,.4,.02));s.skin('yellow',(u,v)=>{const a=lerp(-.35,Math.PI+.35,u);return[Math.cos(a)*(R+.02),Y+Math.sin(a)*(R+.02),z+.5+.09*v]},30,1,[0,Y,z])}
 s.cyl(M,0,Y+R+.06,-5.6,.36,.36,.24,'y');s.cyl(M,0,Y+R+.2,-5.6,.42,.42,.05,'y');s.cyl(M,.0,Y+R+.05,-7.6,.12,.12,.2,'y');s.cyl('metal',0,Y,Z1+.58,.24,.24,.10,'z');s.cyl('metal',0,Y,Z0-.58,.24,.24,.10,'z');s.cyl(M,0,Y-1.0,Z1+.45,.12,.12,.3,'z');s.cyl('metal',0,Y-1.0,Z1+.62,.19,.19,.05,'z')}};
const wide=n=>{const s=new Shop(0),B=MODELS.tr_pipes,W=1.68;for(const p in B)if(p!=='_meta')for(const q of B[p])if(p==='body'&&q.m!=='concrete')s.take([[p,q]],(m,x,y)=>m==='yellow'||m==='dark'&&y>1.32?null:m);else if(p==='legs')(s.b.legs||(s.b.legs={}))[q.m]=[{g:partGeo(q)}];else if(p!=='body')s.take([[p,q]],m=>m);
 WIDE[n](s);const red=[.62,.03,.02],wh=[.85,.85,.82];
 // striped boards at the widest places, orange beacons over them
 for(const z of[1.0,-11.9])s.pair(k=>{s.box('metal',k*1.42,DECK-.06,z,.6,.07,.09,.01);for(let i=0;i<5;i++)s.box('white',k*1.50,DECK+.09+i*.1,z,.36,.1,.03,0,{c:i%2?wh:red});s.cyl('dark',k*1.50,DECK+.60,z,.075,.075,.06,'y',{n:14});s.cyl('lampO',k*1.50,DECK+.71,z,.062,.055,.17,'y',{n:14,part:'blinkB'})});
 s.box('dark',0,1.05,-12.30,2.3,.46,.03,.01);return s.done({...B._meta,W})};
for(const n in WIDE)Object.defineProperty(MODELS,n,{configurable:true,enumerable:true,get:()=>cache[n]||(cache[n]=wide(n))});
return{make,Shop,WIDE}})();
