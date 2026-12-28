// World data and maths: noise, cities, road network, terrain height, routing. No rendering here.
'use strict';
const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t, sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
function RNG(s){let a=(s|0)||1;const f=()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};f.i=(n)=>Math.floor(f()*n);f.r=(x,y)=>x+f()*(y-x);f.pick=l=>l[Math.floor(f()*l.length)];return f}
const hash2=(x,y,s=0)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
function noise(x,y,s=0){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
  const a=hash2(xi,yi,s),b=hash2(xi+1,yi,s),c=hash2(xi,yi+1,s),d=hash2(xi+1,yi+1,s);return (a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v)*2-1}
const fbm=(x,y,o,s=0)=>{let a=.5,r=0;for(let i=0;i<o;i++){r+=a*noise(x,y,s+i*17);x=x*2.03+7.1;y=y*2.03+3.7;a*=.5}return r};

const WORLD={w:26000,d:20000,scale:20,cityScale:5}, S=140;
const CITIES=[ // name, x km, z km, size
 ['Кригопіль',4.5,2.1,1],['Сіверин',10,1.8,1],['Білосніж',16,2.2,1],['Вершинськ',22.5,2.6,0],['Маякове',3.3,6,0],['Соснобір',8,5.4,1],
 ['Рудогір',13.2,5.5,1],['Орлинець',18.8,5.7,0],['Кам\'яновир',23.6,7.2,0],['Бурштинпорт',3.5,9.9,2],['Липоград',7.8,9.2,1],['Золотопіль',12.6,9.6,2],
 ['Яворин',17.4,9.5,1],['Залізногір',21.6,11.4,2],['Вітролуг',9.6,13,0],['Калинець',14.8,13.2,1],['Тополевець',18.7,13.6,1],['Стрімчак',24,14.4,0],
 ['Хвилегірськ',5.2,14.8,1],['Кавунівськ',11.6,16.2,1],['Степогін',16.6,17.4,1],['Сонцебереж',7.5,17.9,2],['Соляни',20.7,17.7,1],['Лиманець',12,18.7,0]
].map((c,i)=>({id:i,name:c[0],x:c[1]*1000,z:c[2]*1000,size:c[3],cols:[4,5,6][c[3]],rows:[3,4,5][c[3]]}));
const ROUND=[[6.3,3.7],[13,3.4],[10.3,7.4],[15.6,7.6],[20.9,8.7],[5.7,12.1],[9.2,15.6],[17,15.4],[21.9,15.4]];
// c = city, r = roundabout; H = motorway, R = regional road
const LINKS='c4-c9 H,c9-c10 H,c10-r2 H,r2-c11 H,r2-c5 H,c5-r0 H,c11-r3 H,r3-c12 H,r3-c6 H,c12-r4 H,r4-c13 H,c11-c15 H,c15-r7 H,r7-c20 H,r7-c16 H,c18-r6 H,r6-c19 H,c0-r0 R,r0-c4 R,r0-c1 R,c1-r1 R,r1-c2 R,r1-c6 R,c2-c3 R,c2-c7 R,c3-c8 R,c7-r3 R,c7-r4 R,c8-r4 R,c13-c17 R,c13-c16 R,c9-r5 R,r5-c10 R,r5-c18 R,r5-c14 R,c14-c11 R,c14-r6 R,r6-c21 R,c18-c21 R,c21-c23 R,c23-c19 R,c19-c15 R,c23-c20 R,c20-c22 R,c22-r8 R,r8-c16 R,r8-c17 R,c5-c6 R,c12-c16 R'.split(',');
const RIVERS=[[[25.5,9.6],[23.6,9.5],[22.2,9.9],[19.4,11.2],[17.4,11.6],[15,11.3],[13,11.6],[11,11.3],[9,11.1],[7,10.8],[5.4,11],[3.8,11.7],[1,12]],
 [[15.4,4],[13.8,4.3],[11.6,3.7],[9.4,3.7],[8.2,3.7],[7,4.6],[5.9,6.2],[4.9,7.7],[3.2,8],[1,8]],[[23.4,16.6],[21.4,16.4],[19,15.9],[17.8,16.2],[15,15.4],[14.2,16.4],[14.2,18],[14.6,21]]];

const M={nodes:[],edges:[],cities:CITIES,pads:[],pois:[],flats:[]};
const HW={H:12,R:5,S:5};
(function buildNet(){
  const addNode=(x,z,type,city)=>{const n={id:M.nodes.length,x,z,y:0,type,city,edges:[],r:type==='round'?35:14};M.nodes.push(n);return n};
  const addEdge=(a,b,type,pts,street)=>{const e={id:M.edges.length,a,b,type,hw:HW[type],pts,street:!!street};M.edges.push(e);a.edges.push(e);b.edges.push(e);return e};
  M.addNode=addNode;
  for(const c of CITIES){c.grid=[];c.x0=c.x-(c.cols-1)*S/2;c.z0=c.z-(c.rows-1)*S/2;
    for(let j=0;j<c.rows;j++)for(let i=0;i<c.cols;i++){const n=addNode(c.x0+i*S,c.z0+j*S,'city',c);n.i=i;n.j=j;c.grid.push(n)}
    c.at=(i,j)=>c.grid[j*c.cols+i];
    for(let j=0;j<c.rows;j++)for(let i=0;i<c.cols;i++){if(i+1<c.cols)addEdge(c.at(i,j),c.at(i+1,j),'S',null,true);if(j+1<c.rows)addEdge(c.at(i,j),c.at(i,j+1),'S',null,true)}
    c.hx=(c.cols-1)*S/2;c.hz=(c.rows-1)*S/2;c.used=new Set()}
  const rn=ROUND.map(p=>addNode(p[0]*1000,p[1]*1000,'round',null));
  const ref=t=>t[0]==='c'?CITIES[+t.slice(1)]:rn[+t.slice(1)];
  // city gates: the free border crossing that best faces the destination
  const gate=(c,t)=>{let best=null,bs=-9;const dx=t.x-c.x,dz=t.z-c.z,l=Math.hypot(dx,dz);
    for(const n of c.grid)for(const [ox,oz] of [[n.i===0?-1:n.i===c.cols-1?1:0,0],[0,n.j===0?-1:n.j===c.rows-1?1:0]]){if(!ox&&!oz)continue;const k=n.id+','+ox+','+oz;if(c.used.has(k)||c.used.has('n'+n.id))continue;
      const px=n.x+ox*600-c.x,pz=n.z+oz*600-c.z,s=(px*dx+pz*dz)/l/Math.hypot(px,pz)+(ox*dx+oz*dz)/l*.6;if(s>bs){bs=s;best={n,ox,oz,k}}}
    c.used.add(best.k);c.used.add('n'+best.n.id);for(const m of c.grid)if(Math.abs(m.i-best.n.i)+Math.abs(m.j-best.n.j)===1&&(best.ox?m.i===best.n.i:m.j===best.n.j)&&c.size>0)c.used.add(m.id+','+best.ox+','+best.oz);return best};
  const jobs=LINKS.map(l=>{const[p,type]=l.split(' '),[a,b]=p.split('-').map(ref);return{a,b,type,l:p}});
  const end=(o,t,type)=>{if(o.grid){const g=gate(o,t);if(type==='H'){const m=addNode(g.n.x+g.ox*300,g.n.z+g.oz*300,'round',null);m.gateOf=o;m.fixed=1;const e=addEdge(g.n,m,'S',null);e.link=1;
        const dx=t.x-m.x,dz=t.z-m.z,l=Math.hypot(dx,dz);let tx=dx/l,tz=dz/l;if(tx*g.ox+tz*g.oz<.2){const s=Math.sign(g.ox?tz:tx)||1;tx=g.ox?g.ox*.35:s*.94;tz=g.ox?s*.94:g.oz*.35}return{n:m,tx,tz}}
      return{n:g.n,tx:g.ox,tz:g.oz}}const dx=t.x-o.x,dz=t.z-o.z,l=Math.hypot(dx,dz);return{n:o,tx:dx/l,tz:dz/l,free:1}};
  for(const j of jobs){j.A=end(j.a,j.b,j.type);j.B=end(j.b,j.a,j.type)}
  // spread arms on roundabouts
  for(const n of rn){const arms=[];for(const j of jobs)for(const e of[j.A,j.B])if(e.n===n)arms.push(e);arms.forEach(e=>e.ang=Math.atan2(e.tx,e.tz));
    for(let k=0;k<80;k++){arms.sort((p,q)=>p.ang-q.ang);for(let i=0;i<arms.length;i++){const p=arms[i],q=arms[(i+1)%arms.length];let d=q.ang-p.ang;if(i===arms.length-1)d+=2*Math.PI;const m=Math.min(1.12,2*Math.PI/arms.length*.95);if(d<m){p.ang-=(m-d)*.3;q.ang+=(m-d)*.3}}}
    arms.forEach(e=>{e.tx=Math.sin(e.ang);e.tz=Math.cos(e.ang)})}
  for(const j of jobs){const{A,B}=j,x0=A.n.x,z0=A.n.z,x1=B.n.x,z1=B.n.z,L=Math.hypot(x1-x0,z1-z0),k=L*.85,sd=j.a.id*31+j.b.id*7,amp=Math.min(170,L*.045)*(j.type==='H'?.7:1),nx=-(z1-z0)/L,nz=(x1-x0)/L,raw=[];
    for(let i=0;i<=400;i++){const t=i/400,t2=t*t,t3=t2*t,h0=2*t3-3*t2+1,h1=t3-2*t2+t,h2=-2*t3+3*t2,h3=t3-t2,en=Math.sin(Math.PI*t)**2,w=en*amp*(Math.sin(t*Math.PI*2*Math.round(L/2300)+hash2(sd,1)*6)+.5*Math.sin(t*Math.PI*2*Math.round(L/1300)+hash2(sd,2)*6));
      raw.push([h0*x0+h1*A.tx*k+h2*x1-h3*B.tx*k+nx*w,h0*z0+h1*A.tz*k+h2*z1-h3*B.tz*k+nz*w])}
    j.e=addEdge(A.n,B.n,j.type,raw)}
  // resample every edge evenly
  for(const e of M.edges){const raw=e.pts||[[e.a.x,e.a.z],[e.b.x,e.b.z]];let L=0;const cum=[0];for(let i=1;i<raw.length;i++){L+=Math.hypot(raw[i][0]-raw[i-1][0],raw[i][1]-raw[i-1][1]);cum.push(L)}
    const n=Math.max(2,Math.round(L/8)+1),X=new Float64Array(n),Z=new Float64Array(n),Y=new Float32Array(n),TX=new Float32Array(n),TZ=new Float32Array(n);let k=0;
    for(let i=0;i<n;i++){const s=L*i/(n-1);while(k<raw.length-2&&cum[k+1]<s)k++;const t=(s-cum[k])/(cum[k+1]-cum[k]);X[i]=lerp(raw[k][0],raw[k+1][0],t);Z[i]=lerp(raw[k][1],raw[k+1][1],t)}
    for(let i=0;i<n;i++){const a=Math.max(0,i-1),b=Math.min(n-1,i+1),dx=X[b]-X[a],dz=Z[b]-Z[a],l=Math.hypot(dx,dz);TX[i]=dx/l;TZ[i]=dz/l}
    Object.assign(e,{len:L,n,step:L/(n-1),X,Z,Y,TX,TZ,br:new Uint8Array(n),sA:e.a.r,sB:L-e.b.r});delete e.pts}
})();

// coarse "distance to road" field keeps valleys open around roads
const FG=100,FW=WORLD.w/FG+41,FD=WORLD.d/FG+41,FO=-2000,field=new Float32Array(FW*FD).fill(1e5);
for(const e of M.edges)for(let i=0;i<e.n;i+=3){const a=Math.round((e.X[i]-FO)/FG),b=Math.round((e.Z[i]-FO)/FG);field[b*FW+a]=0}
for(let p=0;p<2;p++){const D1=FG,D2=FG*1.414;for(let q=0;q<FW*FD;q++){const i=p?FW*FD-1-q:q,x=i%FW,y=(i/FW)|0,s=p?1:-1;let v=field[i];const t=(xx,yy,d)=>{if(xx>=0&&yy>=0&&xx<FW&&yy<FD)v=Math.min(v,field[yy*FW+xx]+d)};t(x+s,y,D1);t(x,y+s,D1);t(x+s,y+s,D2);t(x-s,y+s,D2);field[i]=v}}
const roadField=(x,z)=>{const u=clamp((x-FO)/FG,0,FW-1.001),v=clamp((z-FO)/FG,0,FD-1.001),i=u|0,j=v|0,a=u-i,b=v-j,k=j*FW+i;return lerp(lerp(field[k],field[k+1],a),lerp(field[k+FW],field[k+FW+1],a),b)};
const segD=(x,z,ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(x-ax-dx*t,z-az-dz*t)};
const RV=RIVERS.map(r=>{const o=[];for(let i=0;i<r.length-1;i++){const p0=r[Math.max(0,i-1)],p1=r[i],p2=r[i+1],p3=r[Math.min(r.length-1,i+2)];for(let k=0;k<12;k++){const t=k/12,f=(a,b,c,d)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t)*1000;o.push([f(p0[0],p1[0],p2[0],p3[0]),f(p0[1],p1[1],p2[1],p3[1])])}}return o});
const rvHash=new Map();RV.forEach((r,ri)=>{for(let i=0;i<r.length-1;i++){const a=r[i],b=r[i+1];for(let x=Math.floor((Math.min(a[0],b[0])-300)/500);x<=Math.floor((Math.max(a[0],b[0])+300)/500);x++)for(let z=Math.floor((Math.min(a[1],b[1])-300)/500);z<=Math.floor((Math.max(a[1],b[1])+300)/500);z++){const k=x*1000+z;(rvHash.get(k)||rvHash.set(k,[]).get(k)).push([a[0],a[1],b[0],b[1]])}}});
const riverD=(x,z)=>{const l=rvHash.get(Math.floor(x/500)*1000+Math.floor(z/500));let d=1e4;if(l)for(const s of l)d=Math.min(d,segD(x,z,s[0],s[1],s[2],s[3]));return d};
const coastD=(x,z)=>Math.min(x-(1900+520*noise(z/2600,3.3,5)+120*noise(z/500,8,6)),19750+420*noise(x/2400,1.7,8)-z+sstep(13500,17000,x)*2500);
const mountM=(x,z)=>clamp(sstep(18200,23800,x+1500*noise(z/4000,2,31))*.95*sstep(18800,14500,z)+sstep(5200,1500,z+900*noise(x/3000,5,32))*.55*sstep(3000,7000,x)+.5*sstep(1500,300,Math.hypot((x-15600)/1.6,z-4300)),0,1);
const snowM=(x,z,y)=>clamp(sstep(5200,3300,z+700*noise(x/1700,z/1700,41))+sstep(230,330,y+40*noise(x/200,z/200,42)),0,1);
const dryM=(x,z)=>sstep(12500,17000,z+900*noise(x/2500,z/2500,43));
const forestM=(x,z)=>sstep(-.05,.2,fbm(x/1500,z/1500,3,51)+.16*sstep(8500,3500,z)-.2*dryM(x,z)+.1*mountM(x,z));
const farmM=(x,z)=>(1-forestM(x,z))*(1-mountM(x,z))*sstep(5200,7000,z)*sstep(200,700,coastD(x,z));
function rawH(x,z){const dr=roadField(x,z),c=coastD(x,z),m=mountM(x,z);
  let h=15+15*fbm(x/2100,z/2100,2,1)+5*noise(x/330,z/330,3);h+=88*Math.max(0,fbm(x/1500,z/1500,3,9)+.16)*sstep(70,820,dr);
  if(m>0){const r=1-Math.abs(fbm(x/1900,z/1900,4,21)*2);h+=m*30+m*(r*r*430+30*noise(x/260,z/260,25)+60)*sstep(110,1250,dr)}
  h=lerp(-16,h,sstep(-160,260,c));const rd=riverD(x,z);if(rd<170)h=lerp(-5,h,sstep(30,160,rd));return h}
// flat pads: cities, roundabouts, service areas
const flatHash=new Map(),FL=600;
function addFlat(f){M.flats.push(f);const R=Math.max(f.hx,f.hz)+f.bl+10;for(let a=Math.floor((f.x-R)/FL);a<=Math.floor((f.x+R)/FL);a++)for(let b=Math.floor((f.z-R)/FL);b<=Math.floor((f.z+R)/FL);b++){const k=a*1000+b;(flatHash.get(k)||flatHash.set(k,[]).get(k)).push(f)}}
function natH(x,z){let h=rawH(x,z);const l=flatHash.get(Math.floor(x/FL)*1000+Math.floor(z/FL));if(l)for(const f of l){const dx=Math.max(0,Math.abs(x-f.x)-f.hx),dz=Math.max(0,Math.abs(z-f.z)-f.hz),d=Math.hypot(dx,dz);if(d<f.bl)h=lerp(f.y,h,sstep(0,f.bl,d))}return h}
for(const c of CITIES){let y=0;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)y+=rawH(c.x+i*250,c.z+j*200)/9;c.y=clamp(y,7,120);for(const n of c.grid)n.y=c.y;addFlat({x:c.x,z:c.z,hx:c.hx+95,hz:c.hz+95,bl:330,y:c.y,city:c})}
for(const n of M.nodes)if(n.type==='round'){n.y=n.gateOf?n.gateOf.y:Math.max(8,rawH(n.x,n.z));addFlat({x:n.x,z:n.z,hx:48,hz:48,bl:130,y:n.y})}

// road profiles, bridges
const blur=(y,r)=>{const n=y.length,o=new Float32Array(n),p=new Float64Array(n+1);for(let i=0;i<n;i++)p[i+1]=p[i]+y[i];for(let i=0;i<n;i++){const q=Math.min(r,i,n-1-i);o[i]=(p[i+q+1]-p[i-q])/(2*q+1)}return o};
for(const e of M.edges){if(e.street){e.Y.fill(e.a.y);continue}
  const n=e.n,base=new Float32Array(n);let y=new Float32Array(n);for(let i=0;i<n;i++)base[i]=natH(e.X[i],e.Z[i]);
  for(let i=0;i<n;i++){let need=-99;for(let k=Math.max(0,i-14);k<=Math.min(n-1,i+14);k++)if(base[k]<2)need=8.5;y[i]=Math.max(base[i]+.4,need)}
  const pin=()=>{for(let i=0;i<n;i++){const s=i*e.step,wa=1-sstep(e.a.r+6,e.a.r+110,s),wb=1-sstep(e.b.r+6,e.b.r+110,e.len-s);y[i]=lerp(lerp(y[i],e.a.y,wa),e.b.y,wb)}};
  pin();for(let k=0;k<3;k++){y=blur(y,14);pin()}
  e.Y=y;for(let i=0;i<n;i++)e.br[i]=base[i]<1.5&&y[i]-base[i]>3.5&&i*e.step>60&&e.len-i*e.step>60?1:0}
// spatial hash of road samples
const RC=100,rHash=new Map();
for(const e of M.edges)for(let i=0;i<e.n-1;i++){const k=Math.floor(e.X[i]/RC)*1000+Math.floor(e.Z[i]/RC);(rHash.get(k)||rHash.set(k,[]).get(k)).push(e,i)}
const Q={d:1e9,e:null,i:0,t:0,s:0,y:0,lat:0,tx:0,tz:1,br:0};
function nearRoad(x,z,max=100,filter){Q.d=1e9;Q.e=null;const ci=Math.floor(x/RC),cj=Math.floor(z/RC);
  for(let a=ci-1;a<=ci+1;a++)for(let b=cj-1;b<=cj+1;b++){const l=rHash.get(a*1000+b);if(!l)continue;for(let k=0;k<l.length;k+=2){const e=l[k],i=l[k+1];if(filter&&!filter(e))continue;
    const ax=e.X[i],az=e.Z[i],dx=e.X[i+1]-ax,dz=e.Z[i+1]-az,t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz),0,1),px=x-ax-dx*t,pz=z-az-dz*t,d=Math.sqrt(px*px+pz*pz)-(e.hw-5);if(d<Q.d){Q.d=d;Q.e=e;Q.i=i;Q.t=t}}}
  if(!Q.e||Q.d>max){Q.e=null;return null}const e=Q.e,i=Q.i,t=Q.t;Q.d+=e.hw-5;Q.s=(i+t)*e.step;Q.y=lerp(e.Y[i],e.Y[i+1],t);Q.tx=lerp(e.TX[i],e.TX[i+1],t);Q.tz=lerp(e.TZ[i],e.TZ[i+1],t);
  Q.lat=(x-lerp(e.X[i],e.X[i+1],t))*-Q.tz+(z-lerp(e.Z[i],e.Z[i+1],t))*Q.tx;Q.br=e.br[i];return Q} // lat>0 = right of travel a->b
const cityAt=(x,z,m=90)=>{for(const c of CITIES)if(Math.abs(x-c.x)<c.hx+m&&Math.abs(z-c.z)<c.hz+m)return c;return null};
function groundH(x,z){let h=natH(x,z);const q=nearRoad(x,z,75);if(q&&!q.br&&!q.e.street){const in0=q.e.hw+11,w=1-sstep(in0,in0+clamp(Math.abs(h-q.y)*2.4,18,62),q.d);h=lerp(h,q.y-.4,w)}else if(q&&q.br)h=Math.min(h,q.y-4);return h}
// height the wheels stand on
// the drawn ground is a net with a 12 m mesh: the wheels stand on that net, not on the exact formula
const gridC=new Map();
function gridH(i,j){const k=i*65536+j;let h=gridC.get(k);if(h===undefined){if(gridC.size>6000)gridC.clear();gridC.set(k,h=groundH(i*12,j*12))}return h}
function meshH(x,z){const u=x/12,v=z/12,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,B=gridH(i+1,j),C=gridH(i,j+1);if(a+b<=1){const A=gridH(i,j);return A+a*(B-A)+b*(C-A)}const D=gridH(i+1,j+1);return D+(1-a)*(C-D)+(1-b)*(B-D)}
function driveH(x,z){const c=cityAt(x,z,60);if(c)return c.y+.1;const l=flatHash.get(Math.floor(x/FL)*1000+Math.floor(z/FL));if(l)for(const f of l)if(!f.city&&Math.abs(x-f.x)<=f.hx&&Math.abs(z-f.z)<=f.hz)return f.y+.1;const q=nearRoad(x,z,40);if(q){const o=q.d-q.e.hw,y=q.y+.08;if(o<1)return y;if(!q.br&&o<6)return lerp(y,meshH(x,z),o/6)}return meshH(x,z)}
const ROUNDS=M.nodes.filter(n=>n.type==='round'),ISLE=15.6,WATER=-.7;
const edgePos=(e,s,o)=>{const f=clamp(s/e.step,0,e.n-1.0001),i=f|0,t=f-i;o.x=lerp(e.X[i],e.X[i+1],t);o.z=lerp(e.Z[i],e.Z[i+1],t);o.y=lerp(e.Y[i],e.Y[i+1],t);o.tx=lerp(e.TX[i],e.TX[i+1],t);o.tz=lerp(e.TZ[i],e.TZ[i+1],t);return o};
const edgeKm=e=>e.len*(e.street||e.link?WORLD.cityScale:WORLD.scale)/1000, edgeLimit=e=>e.street||e.link?50:e.type==='H'?90:80;

// blocks, companies, points of interest
const COMPANIES=[
 {n:'Бджола-Маркет',c:'#f2b01e',out:'food',in:'food goods'},{n:'Сталькряж',c:'#5b6b7a',out:'metal',in:'ore fuel'},{n:'Лісова Вежа',c:'#2f7d4f',out:'wood',in:'mach fuel'},{n:'МолоЧайка',c:'#4aa3d8',out:'cold',in:'grain food'},
 {n:'Цеглоград',c:'#c4532d',out:'build',in:'ore wood'},{n:'Пальне-Експрес',c:'#d8262c',out:'fuel',in:'chem'},{n:'Агросвіт',c:'#7aa62b',out:'grain',in:'mach chem'},{n:'ТехноЛелека',c:'#6d4bc3',out:'goods',in:'metal chem'},
 {n:'Морський Вузол',c:'#0f5e8c',out:'cont',in:'cont goods grain'},{n:'Хімера-Пласт',c:'#b8388f',out:'chem',in:'fuel ore'},{n:'Важмаш Опора',c:'#d9822b',out:'mach',in:'metal'},{n:'Рудний Двір',c:'#7b5a43',out:'ore',in:'mach fuel'},
 {n:'Затишок Меблі',c:'#a8794a',out:'furn',in:'wood goods'},{n:'Аптека Калина',c:'#1f9d8f',out:'pharma',in:'chem pharma'}].map((c,i)=>({...c,id:i,in:c.in.split(' ')}));
M.depots=[];M.coll=new Map();
const collAdd=c=>{const R=Math.hypot(c.hx,c.hz);for(let a=Math.floor((c.x-R)/60);a<=Math.floor((c.x+R)/60);a++)for(let b=Math.floor((c.z-R)/60);b<=Math.floor((c.z+R)/60);b++){const k=a*10000+b;(M.coll.get(k)||M.coll.set(k,[]).get(k)).push(c)}};
const poi=(type,name,x,z,y,city,extra)=>{const p={id:M.pois.length,type,name,x,z,y,city,r:7,...extra};M.pois.push(p);return p};
for(const c of CITIES){const r=RNG(c.id*977+13),bl=[];for(let j=0;j<c.rows-1;j++)for(let i=0;i<c.cols-1;i++)bl.push({i,j,x:c.x0+(i+.5)*S,z:c.z0+(j+.5)*S,edge:i===0||j===0||i===c.cols-2||j===c.rows-2,city:c});
  const mid=bl.slice().sort((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)-Math.hypot(b.x-c.x,b.z-c.z)),free=bl.slice();const take=(f)=>{let l=free.filter(f);if(!l.length)l=free;const b=r.pick(l);free.splice(free.indexOf(b),1);return b};
  if(c.size){const p=mid[0];p.type='park';free.splice(free.indexOf(p),1)}
  const nD=[3,5,8][c.size],port=c.x<5400&&c.z<13000||c.name==='Сонцебереж',pool=COMPANIES.slice();const mustHave=port?[8]:c.name==='Залізногір'||c.name==='Рудогір'?[1,11]:[];
  for(let k=0;k<nD;k++){const b=take(q=>q.edge),co=k<mustHave.length?COMPANIES[mustHave[k]]:COMPANIES[(c.id*5+k*3+(k>>1))%COMPANIES.length];b.type='depot';b.co=co;const dup=M.depots.some(d=>d.city===c&&d.co===co);if(dup){b.co=COMPANIES.find(q=>!M.depots.some(d=>d.city===c&&d.co===q))}
    b.side=r.i(4);const D={id:M.depots.length,co:b.co,city:c,block:b,x:b.x,z:b.z};M.depots.push(D);b.depot=D}
  take(q=>q.edge).type='gas';take(()=>1).type='service';if(c.size)take(()=>1).type='garage';if(c.size===2||c.id%3===0&&c.size)take(()=>1).type='dealer';
  for(const b of free)b.type=Math.hypot(b.x-c.x,b.z-c.z)<S*1.3&&c.size?'towers':r()<.55?'flats':r()<.6||!c.size?'houses':'park';
  c.blocks=bl;
  // local frame: side 0 gate at -z, 1 +x, 2 +z, 3 -x ; (u right, v into the block)
  for(const b of bl){if(b.side==null)b.side=r.i(4);const a=[0,-Math.PI/2,Math.PI,Math.PI/2][b.side],cs=Math.round(Math.cos(a)),sn=Math.round(Math.sin(a));b.a=a;b.L=(u,v)=>({x:b.x+u*cs+v*sn,z:b.z-u*sn+v*cs});b.cs=cs;b.sn=sn;b.box=[];
    // world heading for local direction +v
    b.hv=Math.atan2(sn,cs);
    const B=(u,v,hu,hv,h,kind,col)=>{const p=b.L(u,v),sw=Math.abs(sn)===1,q={x:p.x,z:p.z,hx:sw?hv:hu,hz:sw?hu:hv,a:0,h,kind,col,y:c.y};b.box.push(q);collAdd(q);return q};
    if(b.type==='depot'){const col=b.co.c;B(0,43,44,13,10,'ware',col);B(-52,26,7,18,6,'office',col);
      B(-34,-60,25,.3,2.2,'fence');B(34,-60,25,.3,2.2,'fence');B(-60,0,.3,60,2.2,'fence');B(60,0,.3,60,2.2,'fence');B(0,60,60,.3,2.2,'fence');
      if(b.co.out==='grain'||b.co.out==='fuel'||b.co.out==='chem')B(50,36,6,20,11,'silo',col);
      const D=b.depot,back=wrapA(b.hv+Math.PI);D.y=c.y;D.bays=[-30,-10,10,30].map((u,i)=>{const k=b.L(u,30-14.2);return{id:i,x:k.x,z:k.z,h:back,u}}); // kingpin position, trailer faces gate
      const e=b.L(48,-14),e2=b.L(48,4);D.easy={x:e.x,z:e.z,h:back};const g=b.L(0,-52);D.gate={x:g.x,z:g.z,h:b.hv};
      const o=b.L(-42,-10);poi('depot',b.co.n,o.x,o.z,c.y,c,{depot:D});const pb=b.L(0,-74);D.road=pb}
    else if(b.type==='gas'){B(0,34,22,10,5,'shop','#d8262c');B(-12,-6,.5,3,1.9,'pump');B(12,-6,.5,3,1.9,'pump');const p=b.L(0,-6);poi('gas','АЗС «Крапля»',p.x,p.z,c.y,c,{r:11});const q=b.L(44,10);poi('rest','Стоянка',q.x,q.z,c.y,c,{r:9})}
    else if(b.type==='service'){B(0,38,34,16,9,'ware','#e0662b');const p=b.L(0,10);poi('service','СТО «Гайка»',p.x,p.z,c.y,c,{r:10});if(!c.size){const q=b.L(-38,0);poi('garage','Гараж',q.x,q.z,c.y,c,{r:9})}}
    else if(b.type==='garage'){B(0,38,40,16,8,'ware','#27707c');const p=b.L(0,8);poi('garage','Гараж',p.x,p.z,c.y,c,{r:10})}
    else if(b.type==='dealer'){B(0,36,36,15,9,'glass','#dfe6e8');const p=b.L(0,2);poi('dealer','Автосалон «Тягач»',p.x,p.z,c.y,c,{r:10})}
    else if(b.type==='towers'){const n=2+r.i(2);for(let k=0;k<n;k++)for(let m=0;m<2;m++)if(r()<.85)B((k-(n-1)/2)*(n===2?56:38),m?30:-30,r.r(11,n===2?20:15),r.r(12,18),r.r(18,c.size===2?72:38),'tower',r.i(4))}
    else if(b.type==='flats'){for(const[u,v,hu,hv]of[[0,-46,40,7],[0,46,40,7],[-48,0,7,28],[48,0,7,28]])if(r()<.88)B(u,v,hu,hv,r.r(9,21),'flat',r.i(4))}
    else if(b.type==='houses'){for(let k=-2;k<=2;k++)for(const s of[-1,1])if(r()<.85){const q=B(k*23,s*40,4.2,3.7,5.5,'house',r.i(5));q.flip=s}}
    else if(b.type==='park'){const q=B(0,0,c.id%2?5:4,c.id%2?5:6,9,c.id%2?'statue':'chapel')}
  }}
M.depots.forEach(d=>{d.poi=M.pois.find(p=>p.depot===d)});
// roadside service areas on long roads
for(const e of M.edges){if(e.street||e.link||e.len<2600)continue;const r=RNG(e.id*71+5);const n=e.len>5200?2:1;for(let k=0;k<n;k++){let ok=0,i=0,sd=r()<.5?1:-1;for(let t=0;t<14&&!ok;t++){i=Math.round(e.n*(n===2?[.3,.7][k]:.5)+(t%2?1:-1)*t*7);ok=1;for(let q=i-16;q<=i+16;q++)if(!e.X[q]||e.br[q]||rawH(e.X[q],e.Z[q])<4||riverD(e.X[q],e.Z[q])<140)ok=0}if(!ok)continue;
    const y=e.Y[i],nx=-e.TZ[i]*sd,nz=e.TX[i]*sd,w=e.hw+24;for(let q=Math.max(0,i-40);q<Math.min(e.n,i+41);q++)e.Y[q]=lerp(y,e.Y[q],sstep(12,38,Math.abs(q-i)));
    const P={e,i,sd,y,x:e.X[i]+nx*w,z:e.Z[i]+nz*w,h:Math.atan2(e.TX[i]*sd,e.TZ[i]*sd),gas:1,nx,nz};M.pads.push(P);addFlat({x:P.x,z:P.z,hx:62,hz:62,bl:110,y});
    const f=(u,v)=>({x:P.x+Math.sin(P.h)*u+nx*v,z:P.z+Math.cos(P.h)*u+nz*v});P.f=f;const s=f(0,17);collAdd({x:s.x,z:s.z,hx:5,hz:13,a:P.h,h:4.5,kind:'shop',y});for(const u of[-10,10]){const q=f(u,-3);collAdd({x:q.x,z:q.z,hx:.5,hz:2,a:P.h,h:2,kind:'pump',y})}
    const g=f(0,-3);poi('gas','АЗС «Крапля»',g.x,g.z,y,null,{r:11,pad:P});const z=f(-42,4);poi('rest','Стоянка',z.x,z.z,y,null,{r:9,pad:P})}}
// traffic lights on every crossing of a town; the shift from one to the next lets a driver at 45 km/h pass on green
for(const n of M.nodes)if(n.type==='city'&&n.edges.length>2){n.sig=1;n.off=(22*((n.i>>1)+(n.j>>1))+n.city.id*7)%44}
const sigState=(n,t,axisZ)=>{const p=(t+n.off)%44,q=axisZ?p:(p+22)%44;return q<17?2:q<20?1:q<43?0:3}; // 2 green 1 amber 0 red 3 red+amber
// where wheels go: roads, crossings, roundabouts, driveways; m: metres to keep clear. Nothing that grows or stands may be put there
for(const c of CITIES)for(const b of c.blocks){const w=b.type==='gas'?[[-30,16],[30,16]]:b.type==='depot'?[[0,18]]:/^(service|garage|dealer)$/.test(b.type)?[[0,22]]:[];b.gates=w.map(([u,l])=>{const p=b.L(u,-65),t=b.sn!==0;return{x:p.x,z:p.z,hx:(t?12:l)/2,hz:(t?l:12)/2}})}
function onDrive(x,z,m=0){const q=nearRoad(x,z,60);if(q){const e=q.e;for(const n of[e.a,e.b])if(n.type==='round'){const r=Math.hypot(x-n.x,z-n.z);if(r<37.2+m)return r>15.8-m}if(q.d<e.hw+m)return true}
 const c=cityAt(x,z,20);if(!c)return false;const i=Math.round((x-c.x0)/S),j=Math.round((z-c.z0)/S);if(i>=0&&j>=0&&i<c.cols&&j<c.rows){const n=c.at(i,j),u=x-n.x,v=z-n.z,U=Math.abs(u),V=Math.abs(v);if(U<14.2&&V<14.2&&Math.hypot(14.2-U,14.2-V)>9.2-m){let a=0,b=0;for(const e of n.edges){const o=e.a===n?0:e.n-1,g=e.a===n?1:-1,tx=Math.round(e.TX[o]*g),tz=Math.round(e.TZ[o]*g);if(tx&&tx*u>0)a=1;if(tz&&tz*v>0)b=1}if(a&&b)return true}}
 for(const b of c.blocks)for(const g of b.gates)if(Math.abs(x-g.x)<g.hx+m&&Math.abs(z-g.z)<g.hz+m)return true;return false}
// routing (A*)
function route(from,to,avoid){ // from:{x,z,h}, to:{x,z}; returns edges in order with direction
  const nr=(p)=>{const q=nearRoad(p.x,p.z,100);return q?{e:q.e,s:q.s,tx:q.tx,tz:q.tz}:null};let A=nr(from),B=nr(to);
  if(!A||!B){const f=(p)=>{let b=null,bd=1e9;for(const e of M.edges)for(let i=0;i<e.n;i+=2){const d=(e.X[i]-p.x)**2+(e.Z[i]-p.z)**2;if(d<bd){bd=d;b={e,s:i*e.step,tx:e.TX[i],tz:e.TZ[i]}}}return b};A=A||f(from);B=B||f(to)}
  if(A.e===B.e)return{legs:[{e:A.e,d:B.s>=A.s?1:-1,s0:A.s,s1:B.s}],km:Math.abs(A.s-B.s)*edgeKm(A.e)/A.e.len};
  const g=new Float64Array(M.nodes.length).fill(1e9),pr=new Array(M.nodes.length),done=new Uint8Array(M.nodes.length),open=[];
  const cost=e=>edgeKm(e)/edgeLimit(e)*(!avoid&&M.closed&&M.closed.has(e)?80:1);const turn=from.h==null?0:(Math.sin(from.h)*A.tx+Math.cos(from.h)*A.tz);
  const push=(n,c,p)=>{if(c<g[n.id]){g[n.id]=c;pr[n.id]=p;open.push(n)}};
  push(A.e.b,cost(A.e)*(1-A.s/A.e.len)+(turn<-.3?.15:0),null);push(A.e.a,cost(A.e)*A.s/A.e.len+(turn>.3?.15:0),null);
  let best=1e9,bn=null;while(open.length){let k=0;for(let i=1;i<open.length;i++)if(g[open[i].id]<g[open[k].id])k=i;const n=open.splice(k,1)[0];if(done[n.id])continue;done[n.id]=1;if(g[n.id]>best)break;
    for(const[m,c]of[[B.e.a,cost(B.e)*B.s/B.e.len],[B.e.b,cost(B.e)*(1-B.s/B.e.len)]])if(m===n&&g[n.id]+c<best){best=g[n.id]+c;bn=n}
    for(const e of n.edges){if(e===A.e&&!pr[n.id])continue;const m=e.a===n?e.b:e.a;push(m,g[n.id]+cost(e)+.012,{n,e})}}
  if(!bn)return null;const legs=[];let n=bn;legs.unshift({e:B.e,d:B.e.a===n?1:-1,s0:B.e.a===n?0:B.e.len,s1:B.s});while(pr[n.id]){const{n:m,e}=pr[n.id];legs.unshift({e,d:e.a===m?1:-1,s0:e.a===m?0:e.len,s1:e.a===m?e.len:0});n=m}
  legs.unshift({e:A.e,d:A.e.b===n?1:-1,s0:A.s,s1:A.e.b===n?A.e.len:0});let km=0;for(const l of legs)km+=Math.abs(l.s1-l.s0)*edgeKm(l.e)/l.e.len;return{legs,km}}
if(typeof module!=='undefined')module.exports={meshH,ROUNDS,M,CITIES,COMPANIES,WORLD,route,groundH,driveH,natH,rawH,nearRoad,riverD,coastD,RV,edgeKm,edgeLimit,RNG,hash2,noise,cityAt,mountM};
