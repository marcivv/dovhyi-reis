// Rendering helpers: model decoding, procedural textures, materials
'use strict';
const G={night:0,wet:0,time:0,q:{},lite:false,gpu:''};
// which graphics chip runs the page: weak ones get the light pipeline
G.probe=()=>{try{const g=document.createElement('canvas').getContext('webgl'),e=g.getExtension('WEBGL_debug_renderer_info');G.gpu=e?String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)):'';const l=g.getExtension('WEBGL_lose_context');if(l)l.loseContext()}catch(_){}const n=G.gpu;return/RTX|GTX 1[06-9]|RX [5-9]\d{3}|Apple M|Arc/i.test(n)?2:/NVIDIA|Radeon (RX|Pro)|GeForce|Quadro/i.test(n)?1:0};
G.gpuName=()=>{const m=G.gpu.match(/(NVIDIA|Intel|AMD|Radeon|Apple|Adreno|Mali|SwiftShader)[^,(/]*(\(R\)[^,(]*)?/);return m?m[0].replace(/\(R\)/g,'').replace(/ Direct3D.*/,'').trim():'невідома'};
// surface material: physically based on strong chips, plain diffuse on weak ones
function stdMat(p){if(!G.lite)return new THREE.MeshStandardMaterial(p);const{roughness,metalness=0,envMapIntensity,normalMap,normalScale,...q}=p;const m=new THREE.MeshLambertMaterial(q);if(metalness>.6)m.color.multiplyScalar(.8);return m}
// four-sample soft shadow in place of three's 17 samples, used with PCFShadowMap
{const k=THREE.ShaderChunk,s=k.shadowmap_pars_fragment,a=s.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'),b=s.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');if(a>0&&b>a)k.shadowmap_pars_fragment=s.slice(0,a)+`#if defined( SHADOWMAP_TYPE_PCF )
 vec2 px=shadowCoord.xy*shadowMapSize-.5,fr=fract(px),b0=(floor(px)+.5)/shadowMapSize,tx=1./shadowMapSize;
 shadow=mix(mix(texture2DCompare(shadowMap,b0,shadowCoord.z),texture2DCompare(shadowMap,b0+vec2(tx.x,0.),shadowCoord.z),fr.x),mix(texture2DCompare(shadowMap,b0+vec2(0.,tx.y),shadowCoord.z),texture2DCompare(shadowMap,b0+tx,shadowCoord.z),fr.x),fr.y);
`+s.slice(b)}
// models put together from shared parts
for(const n in MODELS)if(MODELS[n]._use){const o={_meta:MODELS[n]._meta};for(const u of MODELS[n]._use)for(const p in MODELS[u])if(p!=='_meta')o[p]=(o[p]||[]).concat(MODELS[u][p]);MODELS[n]=o}
// ground photos, decoded before the world is built
const PH={};const loadPhotos=()=>Promise.all(Object.entries(window.PHOTO||{}).map(async([k,u])=>{try{const i=new Image();i.src=u;await i.decode();PH[k]=i}catch(_){}}));
const b64=(s,T)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new T(u.buffer)};
// long flat trailer walls have few vertices, so their baked shade is kept light
for(const n in MODELS)if(n.startsWith('tr_'))for(const p in MODELS[n])if(p!=='_meta')for(const q of MODELS[n][p])q.ao=.22;
function partGeo(g){if(g.geo)return g.geo;const a=b64(g.a,Uint8Array),n=a.length,p=b64(g.p,Int16Array),P=new Float32Array(n*3),N=new Float32Array(n*3),nn=b64(g.n,Int8Array),C=new Float32Array(n*3);
  for(let i=0;i<n*3;i++){P[i]=p[i]*g.s;N[i]=nn[i]/120}for(let i=0;i<n;i++){const v=1-(1-a[i]/255)*(g.ao||1);C[i*3]=C[i*3+1]=C[i*3+2]=v}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(P,3));o.setAttribute('normal',new THREE.BufferAttribute(N,3));o.setAttribute('color',new THREE.BufferAttribute(C,3));o.setIndex(new THREE.BufferAttribute(b64(g.i,n<65536?Uint16Array:Uint32Array),1));return o}
// merge geometries into one; items: {g, m:Matrix4, c:[r,g,b], uv}
function merge(items,useUV){let nv=0,ni=0;for(const t of items){nv+=t.g.attributes.position.count;ni+=t.g.index?t.g.index.count:t.g.attributes.position.count}
  const P=new Float32Array(nv*3),N=new Float32Array(nv*3),C=new Float32Array(nv*3),U=useUV?new Float32Array(nv*2):null,I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v=0,k=0;const V=new THREE.Vector3(),nm=new THREE.Matrix3();
  for(const t of items){const a=t.g.attributes,n=a.position.count;if(t.m)nm.getNormalMatrix(t.m);for(let i=0;i<n;i++){V.fromBufferAttribute(a.position,i);if(t.m)V.applyMatrix4(t.m);P.set([V.x,V.y,V.z],(v+i)*3);V.fromBufferAttribute(a.normal,i);if(t.m)V.applyMatrix3(nm).normalize();N.set([V.x,V.y,V.z],(v+i)*3);
      const c=t.c||[1,1,1],w=a.color,q=(v+i)*3;C[q]=w?c[0]*w.getX(i):c[0];C[q+1]=w?c[1]*w.getY(i):c[1];C[q+2]=w?c[2]*w.getZ(i):c[2];if(U&&a.uv){U[(v+i)*2]=a.uv.getX(i);U[(v+i)*2+1]=a.uv.getY(i)}}
    if(t.g.index){const x=t.g.index;for(let i=0;i<x.count;i++)I[k++]=x.getX(i)+v}else for(let i=0;i<n;i++)I[k++]=v+i;v+=n}
  const o=new THREE.BufferGeometry();o.setAttribute('position',new THREE.BufferAttribute(P,3));o.setAttribute('normal',new THREE.BufferAttribute(N,3));o.setAttribute('color',new THREE.BufferAttribute(C,3));if(U)o.setAttribute('uv',new THREE.BufferAttribute(U,2));o.setIndex(new THREE.BufferAttribute(I,1));return o}
const lin=h=>{const c=new THREE.Color(h);return[c.r,c.g,c.b]};
const bakeCache=new Map();
function bake(name,over={},parts,m,only){const key=name+JSON.stringify([over,parts])+(only||'');let g=bakeCache.get(key);if(!g){const l=[];for(const p in MODELS[name]){if(p==='_meta'||(parts&&!parts.includes(p)&&!(p.startsWith('x_')&&parts.includes('body')&&!parts.includes('!'+p))))continue;for(const q of MODELS[name][p])if(!only||only(q))l.push({g:partGeo(q),c:over[q.m]||MATCOL[q.m]})}g=merge(l);bakeCache.set(key,g)}return m?{g,m}:g}
const mtx=(x,y,z,ry=0,s=1,sy)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),ry),new THREE.Vector3(s,sy||s,s));
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function tex(c,o={}){const t=new THREE.CanvasTexture(c);t.colorSpace=o.data?THREE.NoColorSpace:THREE.SRGBColorSpace;if(!o.clamp)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=o.an||G.maxAn||4;return t}
// tiling noise sheet: r fine grain, g soft clouds, b medium
function noiseTex(){const n=256,c=cv(n,n),x=c.getContext('2d'),d=x.createImageData(n,n);const L=(u,v,f,s)=>{const a=u*f/n,b=v*f/n,i=Math.floor(a),j=Math.floor(b),p=a-i,q=b-j,P=p*p*(3-2*p),Q=q*q*(3-2*q),h=(k,l)=>hash2((i+k)%f,(j+l)%f,s);return lerp(lerp(h(0,0),h(1,0),P),lerp(h(0,1),h(1,1),P),Q)};
  for(let v=0;v<n;v++)for(let u=0;u<n;u++){const k=(v*n+u)*4,cl=L(u,v,4,1)*.5+L(u,v,8,2)*.25+L(u,v,16,3)*.13+L(u,v,32,4)*.08+L(u,v,64,5)*.04;d.data[k]=255*(L(u,v,64,6)*.35+L(u,v,128,7)*.35+hash2(u,v,8)*.3);d.data[k+1]=255*cl;d.data[k+2]=255*(L(u,v,16,9)*.5+L(u,v,32,10)*.3+L(u,v,64,11)*.2);d.data[k+3]=255}x.putImageData(d,0,0);return tex(c,{data:1})}
function asphalt(x,w,h,base=74,amp=16,seed=1,px=w/4.5){if(PH.asphalt){const t=px*3.4;for(let v=0;v<h;v+=t)for(let u=0;u<w;u+=t)x.drawImage(PH.asphalt,u,v,t+1,t+1);x.fillStyle=`rgba(${base*.62|0},${base*.62|0},${base*.63|0},.52)`;x.fillRect(0,0,w,h);const d=x.getImageData(0,0,w,h),q=d.data;for(let i=0;i<w*h;i++){const g=hash2(i%w,(i/w)|0,seed),k=(g-.5)*17+(g>.988?30:0);q[i*4]+=k;q[i*4+1]+=k;q[i*4+2]+=k}x.putImageData(d,0,0);return}const d=x.createImageData(w,h);for(let i=0;i<w*h;i++){const u=i%w,v=(i/w)|0,g=hash2(u,v,seed),m=noise(u/40,v/40,seed)*5+noise(u/9,v/9,seed+1)*3;const b=base+(g-.5)*amp+m+(g>.985?26:0);d.data[i*4]=b*1.0;d.data[i*4+1]=b*.99;d.data[i*4+2]=b*.975;d.data[i*4+3]=255}x.putImageData(d,0,0)}
const SH=2.6; // gravel shoulder width in the road sheet
function roadTex(type){const hw=HW[type]+SH,W=type==='H'?1024:512,H=1024,c=cv(W,H),x=c.getContext('2d'),px=W/(hw*2),X=l=>(l+hw)*px,Y=m=>m*H/24;asphalt(x,W,H,type==='H'?84:78,15,type==='H'?3:7,px);
  const lanes=type==='H'?[4,7.8,-4,-7.8]:[2.2,-2.2];for(const l of lanes)for(const o of[-.95,.95]){const g=x.createLinearGradient(X(l+o-.5),0,X(l+o+.5),0);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.5,'rgba(12,12,14,.24)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(X(l+o-.5),0,px,H)}
  x.strokeStyle='rgba(20,20,22,.55)';x.lineWidth=2;for(let k=0;k<6;k++){let u=hash2(k,1,5)*W,v=hash2(k,2,5)*H;x.beginPath();x.moveTo(u,v);for(let q=0;q<14;q++){u+=(hash2(k,q,6)-.5)*26;v+=14;x.lineTo(u,v)}x.stroke()}
  const line=(l,w,a,b,col='rgba(226,226,218,.93)')=>{x.fillStyle=col;x.fillRect(X(l-w/2),Y(a),w*px,Y(b-a))};
  if(type==='H'){for(const s of[1,-1]){line(s*9.9,.28,0,24);line(s*2.1,.22,0,24);line(s*5.9,.18,0,4);line(s*5.9,.18,12,16)}
    x.fillStyle='rgb(92,100,58)';x.fillRect(X(-1.5),0,3*px,H);for(let i=0;i<5000;i++){x.fillStyle=`rgba(${60+hash2(i,1)*60|0},${74+hash2(i,2)*50|0},${36+hash2(i,3)*20|0},.8)`;x.fillRect(X(-1.55+3.1*hash2(i,4)),hash2(i,5)*H,2,5)}}
  else if(type==='R'){line(4.35,.2,0,24);line(-4.35,.2,0,24);line(0,.16,0,4);line(0,.16,12,16)}else{line(0,.15,0,3);line(0,.15,6,9);line(0,.15,12,15);line(0,.15,18,21)}
  // ragged gravel shoulder
  const d=x.getImageData(0,0,W,H),q=d.data;for(let v=0;v<H;v++)for(let u=0;u<W;u++){const l=Math.abs((u+.5)/px-hw),e=l-HW[type];if(e>-.35){const k=(v*W+u)*4,g=hash2(u,v,9),t=clamp((e+.35)/.6,0,1),b=104+g*62;q[k]=lerp(q[k],b*1.03,t);q[k+1]=lerp(q[k+1],b*.96,t);q[k+2]=lerp(q[k+2],b*.82,t);q[k+3]=255*clamp((1.75-e-noise(u/14,v/14,4)*.45-noise(u/5,v/5,5)*.4-g*.5)/1.1,0,1)}}x.putImageData(d,0,0);return tex(c,{an:16})}
// facades: wall colour + window grid, and a matching night sheet
function facade(style){const n=512,c=cv(n,n),e=cv(n,n),x=c.getContext('2d'),y=e.getContext('2d'),r=RNG(style*77+5);y.fillStyle='#000';y.fillRect(0,0,n,n);
  const S=[['#c9bfae',8,'#6f7f88',.5,.6],['#8d6a58',8,'#5a6a72',.42,.58],['#9fb0b8',8,'#3f5a68',.86,.82],['#d8d3c6',8,'#58707c',.62,.5]][style];x.fillStyle=S[0];x.fillRect(0,0,n,n);
  for(let i=0;i<9000;i++){x.fillStyle=`rgba(${r()<.5?'0,0,0':'255,255,255'},.035)`;x.fillRect(r()*n,r()*n,r()*14,2)}if(style===1){x.fillStyle='rgba(40,20,12,.22)';for(let j=0;j<64;j++)x.fillRect(0,j*8,n,1)}
  const k=S[1],s=n/k;for(let j=0;j<k;j++){x.fillStyle='rgba(0,0,0,.13)';x.fillRect(0,j*s+s-3,n,3);for(let i=0;i<k;i++){const w=s*S[3],h=s*S[4],a=i*s+(s-w)/2,b=j*s+(s-h)/2,g=x.createLinearGradient(0,b,0,b+h);g.addColorStop(0,'#aebfc8');g.addColorStop(.35,S[2]);g.addColorStop(1,'#25323a');x.fillStyle='rgba(0,0,0,.3)';x.fillRect(a-2,b-2,w+4,h+5);x.fillStyle=g;x.fillRect(a,b,w,h);x.fillStyle='rgba(240,240,235,.7)';if(style!==2)x.fillRect(a+w/2-1,b,2,h);
      if(style===0&&i%3===1){x.fillStyle='#a39a8b';x.fillRect(a-6,b+h*.62,w+12,h*.5)}if(r()<.36){y.fillStyle=r.pick(['#ffd79a','#ffc36e','#fff0cf','#cfe4ff']);y.globalAlpha=r.r(.45,1);y.fillRect(a,b,w,h);y.globalAlpha=1}}}
  return{map:tex(c),em:tex(e)}}
function glowTex(){const c=cv(128,128),x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return tex(c,{clamp:1})}
function rbox2(x,a,b,w,h,r){x.beginPath();x.roundRect(a,b,w,h,r)}
// road signs
function signTex(kind,data){const c=cv(kind==='dir'?512:256,256),x=c.getContext('2d');x.textAlign='center';x.textBaseline='middle';const F='"Exo 2","Segoe UI",Arial,sans-serif';
  if(kind==='limit'){x.fillStyle='#fff';x.beginPath();x.arc(128,128,122,0,7);x.fill();x.strokeStyle='#d3222b';x.lineWidth=30;x.beginPath();x.arc(128,128,106,0,7);x.stroke();x.fillStyle='#111';x.font='700 118px '+F;x.fillText(data,128,136)}
  else if(kind==='city'){x.fillStyle='#fff';rbox2(x,4,60,248,136,12);x.fill();x.strokeStyle='#111';x.lineWidth=5;x.stroke();x.fillStyle='#111';let s=52;do{x.font='700 '+s+'px '+F;s-=2}while(x.measureText(data).width>228);x.fillText(data,128,131)}
  else if(kind==='gas'){x.fillStyle='#1557a8';rbox2(x,4,4,248,248,22);x.fill();x.fillStyle='#fff';rbox2(x,40,34,176,188,8);x.fill();x.fillStyle='#111';rbox2(x,78,66,66,128,8);x.fill();x.fillStyle='#fff';x.fillRect(90,80,42,34);x.strokeStyle='#111';x.lineWidth=10;x.beginPath();x.moveTo(144,120);x.lineTo(166,120);x.lineTo(166,176);x.quadraticCurveTo(180,196,184,170);x.lineTo(184,104);x.lineTo(168,84);x.stroke()}
  else if(kind==='dir'){x.fillStyle=data.h?'#16713f':'#1557a8';rbox2(x,4,4,504,248,20);x.fill();x.strokeStyle='#fff';x.lineWidth=6;rbox2(x,14,14,484,228,14);x.stroke();x.fillStyle='#fff';data.rows.slice(0,3).forEach((r,i,a)=>{const y=256*(i+.5)/a.length*.86+18;x.textAlign='left';let s=50;do{x.font='600 '+s+'px '+F;s-=2}while(x.measureText(r[0]).width>300);x.fillText(r[0],86,y);x.textAlign='right';x.font='600 42px '+F;x.fillText(r[1],484,y);x.save();x.translate(50,y);x.rotate(r[2]);x.lineWidth=9;x.beginPath();x.moveTo(0,20);x.lineTo(0,-18);x.moveTo(-14,-4);x.lineTo(0,-20);x.lineTo(14,-4);x.stroke();x.restore()})}
  const t=tex(c,{clamp:1});return t}
