// Company paint on trailers, and scratches that stay after a hit
'use strict';
// which painted part carries the picture, and the wall it covers: along the trailer z0..z1, height y0..y1
const LV={tr_curtain:{m:'paint2',z:[-12.3,1.4],y:[1.18,4.13],k:'wall'},tr_reefer:{m:'paint2',z:[-12.3,1.4],y:[1.18,4.13],k:'wall'},tr_cont:{m:'paint',z:[-12.05,1.12],y:[1.2,3.88],k:'wall'},tr_hopper:{m:'paint',z:[-12.2,1.1],y:[1.28,3.33],k:'wall'},tr_tank:{m:'paint',z:[-9.6,-.1],y:[2.15,2.7],k:'strip'}};
const SLOGAN=['Солодко від пасіки до полиці','Метал, що тримає країну','Ліс, якому довіряють','Свіже молоко щоранку','Будуємо на віки','Доставимо кожну краплю','Від поля до столу','Техніка з характером','Усі порти поруч','Пластик без зайвого','Машини для великих справ','Глибше, ніж здається','Дім починається тут','Здоровʼя завжди вчасно'];
const Livery={t:new Map(),
// little signs of the invented firms, drawn in a 100x100 square around 0,0
icon(x,i,c,d){const L=(...p)=>{x.beginPath();p.forEach(([a,b],k)=>k?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill()},O=(a,b,r,q)=>{x.beginPath();x.ellipse(a,b,r,q==null?r:q,0,0,7);x.fill()};x.fillStyle=c;x.strokeStyle=c;x.lineCap=x.lineJoin='round';
 if(i===0){const h=[];for(let k=0;k<6;k++)h.push([48*Math.sin(k*Math.PI/3),48*Math.cos(k*Math.PI/3)]);L(...h);x.fillStyle=d;O(0,6,17,25);x.fillStyle=c;for(const y of[-4,6,16])x.fillRect(-20,y,40,5);x.fillStyle=d;O(-17,-17,14,9);O(17,-17,14,9)}
 else if(i===1){x.fillRect(-42,-44,84,20);x.fillRect(-42,24,84,20);x.fillRect(-12,-26,24,52)}
 else if(i===2){L([0,-50],[26,-14],[-26,-14]);L([0,-30],[34,14],[-34,14]);L([0,-6],[42,40],[-42,40]);x.fillRect(-6,38,12,12)}
 else if(i===3){x.lineWidth=11;x.beginPath();x.moveTo(-48,-10);x.quadraticCurveTo(-24,-42,0,-4);x.quadraticCurveTo(24,-42,48,-10);x.stroke();O(0,26,15);L([0,-6],[13,18],[-13,18])}
 else if(i===4){for(let r=0;r<4;r++)for(let k=0;k<3;k++){const a=-46+k*33+(r%2?-16:0),b=Math.max(-46,a),e=Math.min(46,a+29);if(e>b)x.fillRect(b,-42+r*22,e-b,17)}x.fillRect(35,-20,11,17);x.fillRect(35,24,11,17)}
 else if(i===5){x.beginPath();x.moveTo(0,-50);x.bezierCurveTo(46,6,34,46,0,46);x.bezierCurveTo(-34,46,-46,6,0,-50);x.fill();x.fillStyle=d;L([8,-14],[-14,16],[0,16],[-8,38],[16,6],[2,6])}
 else if(i===6){x.lineWidth=5;x.beginPath();x.moveTo(0,48);x.lineTo(0,-30);x.stroke();for(let k=0;k<4;k++)for(const s of[1,-1]){x.save();x.translate(s*13,-26+k*18);x.rotate(s*.6);O(0,0,7,14);x.restore()}O(0,-42,7,12)}
 else if(i===7){x.lineWidth=12;x.beginPath();x.moveTo(-46,-28);x.lineTo(0,2);x.lineTo(46,-28);x.moveTo(0,2);x.lineTo(0,44);x.stroke();O(0,-30,11)}
 else if(i===8){x.lineWidth=9;x.beginPath();x.arc(0,-36,10,0,7);x.moveTo(0,-26);x.lineTo(0,42);x.moveTo(-20,-10);x.lineTo(20,-10);x.moveTo(-40,10);x.quadraticCurveTo(-34,42,0,43);x.quadraticCurveTo(34,42,40,10);x.stroke()}
 else if(i===9){L([-12,-46],[12,-46],[12,-12],[42,38],[34,48],[-34,48],[-42,38],[-12,-12]);x.fillStyle=d;O(-8,28,8);O(12,34,6);O(6,14,5)}
 else if(i===10){for(let k=0;k<8;k++){x.save();x.rotate(k*Math.PI/4);x.fillRect(-9,-49,18,22);x.restore()}O(0,0,36);x.fillStyle=d;O(0,0,14)}
 else if(i===11){L([-50,42],[-14,-38],[8,6],[20,-14],[50,42]);x.fillStyle=d;L([-14,-38],[-24,-14],[-13,-18],[-5,-12],[-2,-14])}
 else if(i===12){x.beginPath();x.roundRect(-46,-4,92,34,10);x.fill();x.beginPath();x.roundRect(-34,-32,68,34,10);x.fill();x.fillRect(-38,30,9,14);x.fillRect(29,30,9,14);x.fillStyle=d;x.fillRect(-2,-26,4,26)}
 else{for(const[a,b]of[[0,14],[-22,8],[22,8],[-11,28],[11,28],[0,-6],[-12,-6]])O(a,b,11);x.lineWidth=6;x.beginPath();x.moveTo(0,-4);x.quadraticCurveTo(4,-34,24,-46);x.stroke();x.save();x.translate(-22,-32);x.rotate(.5);O(0,0,20,9);x.restore()}},
// one sheet per firm and shape: wall above, rear doors and a plain patch below
sheet(co,kind,lo){const W=lo?1024:2048,k=W/2048,c=cv(W,W/2),x=c.getContext('2d');x.scale(k,k);const i=co.id,own=co.own,st=own?[0,1,2][co.st]:[1,2,0][i%3],main=co.c,pale=own&&lum(main)>.62,on=pale?'#20262b':'#fff',wall=430,ico=(a,b,flat)=>own?Firm.draw(x,own):this.icon(x,i,a,b),F=s=>x.font=`800 ${s}px "Exo 2","Segoe UI",Arial`,base=st===1?main:'#f1efe8',ink=st===1?own?on:'#ffffff':pale?'#20262b':main;x.fillStyle=base;x.fillRect(0,0,2048,1024);x.textBaseline='middle';
 const fit=(t,w,s)=>{do{F(s);s-=4}while(x.measureText(t).width>w&&s>20);return x.measureText(t).width};
 if(kind==='strip'){x.fillStyle=main;x.fillRect(0,0,2048,1024);x.save();x.translate(150,wall/2+0);x.scale(1,3.3);x.fillStyle=on;x.textAlign='left';F(100);x.scale(2048/9.5/(wall/.55)*3.3,1);x.fillText((co.n+'   ·   ').repeat(3),0,0);x.restore();return c}
 x.save();x.beginPath();x.rect(0,0,2048,wall);x.clip();
 if(st===0){x.fillStyle=main;x.beginPath();x.moveTo(0,0);x.lineTo(520,0);x.bezierCurveTo(360,150,560,300,330,wall);x.lineTo(0,wall);x.fill();x.globalAlpha=.35;x.beginPath();x.moveTo(545,0);x.bezierCurveTo(385,150,585,300,355,wall);x.lineTo(400,wall);x.bezierCurveTo(630,300,430,150,590,0);x.fill();x.globalAlpha=1;x.fillRect(560,wall-34,1488,34)}
 else if(st===1){x.save();x.globalAlpha=.13;x.translate(1640,215);x.scale(6.2,6.2);own?Firm.sign(x,own.g,on,main,own.n):this.icon(x,i,'#fff',main);x.restore();x.globalAlpha=.9;x.fillStyle=on;x.fillRect(0,wall-26,2048,10);x.globalAlpha=1}
 else{x.fillStyle=main;x.beginPath();x.moveTo(0,300);x.bezierCurveTo(500,200,900,400,1400,290);x.bezierCurveTo(1700,225,1900,250,2048,300);x.lineTo(2048,wall);x.lineTo(0,wall);x.fill();x.globalAlpha=.4;x.beginPath();x.moveTo(0,270);x.bezierCurveTo(500,170,900,370,1400,260);x.bezierCurveTo(1700,195,1900,220,2048,270);x.lineTo(2048,288);x.bezierCurveTo(1900,238,1700,213,1400,278);x.bezierCurveTo(900,388,500,188,0,288);x.fill();x.globalAlpha=1}
 const ic=st===0?[230,205,2.9]:[250,st===2?140:205,st===2?2.3:2.9];x.save();x.translate(ic[0]-(st===0?20:0),ic[1]);x.scale(ic[2],ic[2]);ico(st===0?'#fff':ink,st===0?main:base);x.restore();
 x.textAlign='left';const X=st===0?620:440,Y=st===2?125:178;x.fillStyle=ink;fit(co.n,1380,190);x.fillText(co.n,X,Y);x.font='600 62px "Exo 2","Segoe UI",Arial';x.fillStyle=st===1?own?on:'rgba(255,255,255,.92)':st===2?on:'#3a4146';x.fillText(own?co.sl:SLOGAN[i],st===2?X+40:X+6,st===2?365:305);x.restore();
 // the rear doors
 x.save();x.translate(0,440);x.fillStyle=base;x.fillRect(0,0,440,584);x.fillStyle=main;x.fillRect(0,470,440,114);x.save();x.translate(220,185);x.scale(2.1,2.1);ico(ink,base);x.restore();x.fillStyle=ink;x.textAlign='center';fit(co.n,390,70);x.fillText(co.n,220,355);x.restore();return c},
mat(co,type){const L=LV[type],lo=G.lite,k=co.id+L.k+lo;if(co.own&&!this.t.has(k)){const l=[...this.t.keys()].filter(q=>typeof q==='string'&&q[0]==='F');if(l.length>14){const o=this.t.get(l[0]);o.map.dispose();o.dispose();this.t.delete(l[0])}}let m=this.t.get(k);if(!m){m=stdMat({vertexColors:true,map:tex(this.sheet(co,L.k,lo),{clamp:1}),roughness:.42,metalness:.05});this.t.set(k,m)}return m},
// picture coordinates from the place of every triangle on the trailer
geo(g,type){const L=LV[type],o=g.index?g.toNonIndexed():g.clone(),P=o.attributes.position,n=P.count,U=new Float32Array(n*2),A=V=>1-V/1024;for(let t=0;t<n;t+=3){const p=[0,1,2].map(k=>[P.getX(t+k),P.getY(t+k),P.getZ(t+k)]),e=p[1].map((v,k)=>v-p[0][k]),f=p[2].map((v,k)=>v-p[0][k]),N=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],l=Math.hypot(...N)||1,side=Math.abs(N[0])/l>.55&&p.every(q=>q[1]>L.y[0]-.06),rear=!side&&-N[2]/l>.55&&p[0][2]<L.z[0]+.5;
 for(let k=0;k<3;k++){const[X,Y,Z]=p[k],v=clamp((L.y[1]-Y)/(L.y[1]-L.y[0]),.004,.996);let u,w;if(side){u=clamp((Z-L.z[0])/(L.z[1]-L.z[0]),.002,.998);if(X>0)u=1-u;u*=2048;w=v*430}else if(rear&&L.k==='wall'){u=clamp((1.28-X)/2.56,.01,.99)*440;w=440+v*584}else{u=1500;w=760}U[(t+k)*2]=u/2048;U[(t+k)*2+1]=A(w)}}
 o.setAttribute('uv',new THREE.BufferAttribute(U,2));return o},
of(c){return COMPANIES.find(q=>q.c===c)},
// light trailer for traffic and friends: [everything else in one piece, the painted wall]
light(n,type,co){const k='w'+n;const L=LV[type];let w=this.t.get(k);if(!w){w=this.geo(bake(n,{[L.m]:[1,1,1]},['body'],null,q=>q.m===L.m),type);w.userData.keep=1;this.t.set(k,w)}const m=new THREE.Mesh(w,this.mat(co,type));m.castShadow=true;m.userData.shared=1;return m}};
// ---- scratches: up to eight places in the truck's own coordinates, w is the size
// a painted picture on the cab, laid on from both sides, from the front and from above; every part of the sheet is measured in metres
const SKZ=[-3.4,1.6],SKY0=[.3,4.2],SKX=1.35,SKING=`{vec3 gn=abs(cross(dFdx(vLP),dFdy(vLP)));float zz=clamp((vLP.z+3.4)/5.,.004,.996)*.5,yy=clamp((vLP.y-.3)/3.9,.004,.996)*.5,xx=clamp(vLP.x/2.7+.5,.004,.996)*.5;
 vec2 a=vLP.x<0.?vec2(zz,.5+yy):vec2(1.-zz,.5+yy),b=vec2(xx,yy),c=vec2(.5+xx,zz);bool sd=gn.x>gn.z*.75&&gn.x>gn.y*.8,tp=!sd&&gn.y>gn.z*1.3;vec2 q=sd?a:tp?c:b,dx=sd?dFdx(a):tp?dFdx(c):dFdx(b),dy=sd?dFdy(a):tp?dFdy(c):dFdy(b);diffuseColor.rgb=textureGrad(uPt,q,dx,dy).rgb;}
`;
const WEAR={n:8,
uni(l){const u={uS:{value:Array.from({length:8},()=>new THREE.Vector4())},uSn:{value:0}};this.set(u,l);return u},
set(u,l){const n=Math.min(8,l?l.length:0);for(let i=0;i<n;i++)u.uS.value[i].set(...l[i]);u.uSn.value=n},
// remember a hit; close ones grow together
add(l,x,y,z,r){for(const h of l)if(Math.hypot(h[0]-x,h[1]-y,h[2]-z)<h[3]*.7){h[3]=+Math.min(1.25,h[3]+r*.3).toFixed(2);return}l.push([x,y,z,r].map(v=>+v.toFixed(2)));if(l.length>8){let k=0;l.forEach((h,i)=>{if(h[3]<l[k][3])k=i});l.splice(k,1)}},
patch(m,u,skin){if(skin)u={...u,uPt:{value:skin}};m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='varying vec3 vLP;uniform vec4 uS[8];uniform int uSn;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vLP=position;for(int i=0;i<8;i++){if(i>=uSn)break;float q=1.-length(position-uS[i].xyz)/(uS[i].w*1.1);if(q>0.)transformed-=(abs(uS[i].x)>1.05?vec3(sign(uS[i].x),0.,0.):vec3(0.,0.,sign(uS[i].z)))*.085*smoothstep(0.,1.,q);}`);
 s.fragmentShader='varying vec3 vLP;uniform vec4 uS[8];uniform int uSn;'+(skin?'uniform sampler2D uPt;':'')+'float hS(float a){return fract(sin(a*127.1)*43758.5453);}\n'+s.fragmentShader.replace('#include <color_fragment>',(skin?SKING:'')+`#include <color_fragment>
 for(int i=0;i<8;i++){if(i>=uSn)break;vec3 d=vLP-uS[i].xyz;float q=1.-length(d*vec3(1.,1.25,1.))/uS[i].w;if(q<=0.)continue;
  float a=vLP.z+vLP.x*.9,y=vLP.y+.035*sin(a*2.3+float(i))+a*.03*(hS(float(i))-.5),e=smoothstep(0.,.55,q),t=y*64.,w=clamp(1.6-fwidth(t),0.,1.),k=floor(t),L=hS(k+float(i)*17.),b=hS(floor(a*5.+L*30.)+k*3.1);
  float g=mix(.34,step(1.-.62*e,L)*step(.28,b),w),p=mix(.25,step(1.-.85*e,hS(k*1.7+4.+float(i)))*step(.4,hS(floor(a*3.+L*9.)+k)),w);
  diffuseColor.rgb*=1.-.38*smoothstep(.25,1.,q);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.052,.048,.045),p*e*.75);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.39,.37),g*e*.85);}`)};m.customProgramCacheKey=()=>skin?'wearp':'wear';return m}};

// ---- glass: it mirrors the sky, brighter at a flat angle; "see" is real see-through glass, otherwise a dark cabin behind it is painted
// glass inside one-piece (baked) vehicles is marked by a negative blue in the vertex colour
MATCOL.glass=[.05,.09,-1];
const SKYU={gT:{value:new THREE.Color('#5a93c4')},gH:{value:new THREE.Color('#cfe0e6')}};
const GLF=`vec3 gN=normalize(vNormal)*(gl_FrontFacing?1.:-1.),gV=normalize(vViewPosition),gU=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);float gF=.07+.93*pow(1.-clamp(dot(gN,gV),0.,1.),4.);vec3 gR=reflect(-gV,gN);float gY=dot(gR,gU);vec3 gS=mix(gH,gT,clamp(gY*1.7,0.,1.));gS=mix(gH*vec3(.20,.24,.17),gS,smoothstep(-.03,.05,gY+.02*sin(gR.x*23.)*sin(gR.z*17.)));`;
const glassSee=m=>{m.transparent=true;m.depthWrite=false;m.color.setRGB(.012,.02,.022);m.roughness=.04;m.metalness=0;m.envMapIntensity=0;m.vertexColors=false;m.onBeforeCompile=s=>{Object.assign(s.uniforms,SKYU);s.fragmentShader='uniform vec3 gT,gH;\n'+s.fragmentShader.replace('#include <opaque_fragment>',GLF+`float gk=clamp(gF*1.2+.12,0.,.92);outgoingLight+=gS*gk;diffuseColor.a=clamp(.30+gk*.75,0.,.96);\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'see';return m};
const glassMark=(m,before,key)=>{m.onBeforeCompile=s=>{if(before)before(s);Object.assign(s.uniforms,SKYU);s.fragmentShader='uniform vec3 gT,gH;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 bool gl=vColor.b<-.001;if(gl)diffuseColor.rgb=vec3(.05,.066,.07);`).replace('#include <opaque_fragment>',`if(gl){${GLF}outgoingLight+=gS*(gF*.9+.24);}\n#include <opaque_fragment>`)};m.customProgramCacheKey=()=>'mark'+(key||'');return m};
