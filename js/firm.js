// The player's own firm: its emblem, colours and the paint on its trailers
'use strict';
const SHAPES=['Без рамки','Коло','Щит','Шестикутник','Квадрат','Ромб'],SIGNS=['Кермо','Зірка','Крило','Блискавка','Гори','Соняшник','Лелека','Корона','Стріли','Вовк','Лапа','Підкова','Компас','Тягач','Вогонь','Ініціали'],FSTY=['Хвиля збоку','Суцільний колір','Хвиля знизу'];
const FCOL=['#c8412d','#e07b2f','#d9a514','#2d6b45','#1f8a7a','#1f6f8b','#1f3a78','#7b3f8c','#b34a78','#20262b','#6b7480','#f1efe8'];
const lum=h=>{const n=parseInt(h.slice(1),16);return(.3*(n>>16)+.59*(n>>8&255)+.11*(n&255))/255};
const Firm={
// one of the hired drivers may be met on the road
mine:()=>{const s=Game.s;return s&&s.firm&&s.drivers.length&&Math.random()<Math.min(.3,.08+.04*s.drivers.length)},
pics:new Map(), // uploaded pictures by their mark: {im, data}
hex:c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c),
fresh:n=>({n:n||'Мій рейс',sl:'Доїдемо куди треба',g:6,sh:1,c1:'#1f6f8b',c2:'#f1efe8',st:0,im:null}),
// a firm that came from a save or from a friend is checked field by field
clean(o){if(!o||typeof o!=='object')return null;const int=(v,n)=>Number.isInteger(v)&&v>=0&&v<n?v:0,t=(v,n)=>typeof v==='string'?Net.clean(v,n):'';const f=this.fresh();return{n:t(o.n,18)||f.n,sl:t(o.sl,34),g:int(o.g,SIGNS.length),sh:int(o.sh,SHAPES.length),c1:this.hex(o.c1)?o.c1.toLowerCase():f.c1,c2:this.hex(o.c2)?o.c2.toLowerCase():f.c2,st:int(o.st,3),im:typeof o.im==='string'&&/^[0-9a-f]{12}$/.test(o.im)?o.im:null}},
key:f=>f?JSON.stringify([f.n,f.sl,f.g,f.sh,f.c1,f.c2,f.st,f.im&&Firm.pics.has(f.im)?f.im:0]):'',
// the same firm as the paint shop sees it
co(f){const id='F'+this.key(f);return{id,c:f.c1,n:f.n,sl:f.sl,st:f.st,own:f}},
sign(x,g,c,d,name){const L=(...p)=>{x.beginPath();p.forEach(([a,b],k)=>k?x.lineTo(a,b):x.moveTo(a,b));x.closePath();x.fill()},O=(a,b,r,q,t=0)=>{x.beginPath();x.ellipse(a,b,r,q==null?r:q,t,0,7);x.fill()};x.fillStyle=x.strokeStyle=c;x.lineCap=x.lineJoin='round';
 if(g===0){x.lineWidth=10;x.beginPath();x.arc(0,0,40,0,7);x.stroke();O(0,3,14);x.lineWidth=11;x.beginPath();x.moveTo(-40,-4);x.lineTo(40,-4);x.moveTo(0,4);x.lineTo(0,38);x.stroke();x.fillStyle=d;O(0,3,6)}
 else if(g===1){const p=[];for(let k=0;k<10;k++){const r=k%2?19:48,a=-Math.PI/2+k*Math.PI/5;p.push([r*Math.cos(a),r*Math.sin(a)+3])}L(...p)}
 else if(g===2)for(let i=0;i<4;i++){const y=-30+i*19,l=48-i*11;x.beginPath();x.moveTo(-46+i*9,y+17);x.bezierCurveTo(-20,y+16,l-30,y+10,l,y-12);x.bezierCurveTo(l-6,y+8,l-26,y+17,-46+i*9,y+17);x.fill()}
 else if(g===3)L([12,-50],[-30,8],[-5,8],[-14,50],[32,-12],[6,-12]);
 else if(g===4){L([-50,38],[-16,-34],[2,2],[17,-20],[50,38]);x.fillStyle=d;L([-16,-34],[-27,-10],[-18,-15],[-12,-7],[-5,-12]);L([17,-20],[10,-8],[17,-11],[25,-5])}
 else if(g===5){for(let k=0;k<14;k++){x.save();x.rotate(k*Math.PI/7);O(0,-34,7.5,16);x.restore()}x.fillStyle=d;O(0,0,22);x.fillStyle=c;O(0,0,18);x.fillStyle=d;for(let k=0;k<14;k++){const r=4*Math.sqrt(k),a=k*2.4;O(r*Math.cos(a),r*Math.sin(a),1.9)}}
 else if(g===6){x.beginPath();x.moveTo(-50,-9);x.lineTo(-22,-15);x.bezierCurveTo(-14,-20,-6,-14,-2,-7);x.bezierCurveTo(4,-30,18,-44,42,-47);x.bezierCurveTo(36,-40,36,-36,38,-34);x.bezierCurveTo(30,-32,28,-28,30,-25);x.bezierCurveTo(20,-20,17,-10,18,-2);x.bezierCurveTo(28,2,34,8,50,24);x.lineTo(44,27);x.lineTo(16,14);x.bezierCurveTo(8,18,-2,16,-8,8);x.bezierCurveTo(-12,2,-12,-6,-18,-7);x.closePath();x.fill();x.beginPath();x.moveTo(2,12);x.bezierCurveTo(-6,24,-16,34,-30,42);x.bezierCurveTo(-10,42,14,34,18,12);x.closePath();x.fill();x.fillStyle=d;O(-18,-12,1.9)}
 else if(g===7){L([-44,30],[-48,-22],[-22,2],[0,-40],[22,2],[48,-22],[44,30]);x.fillRect(-44,36,88,9);O(-48,-26,6);O(0,-44,6);O(48,-26,6);x.fillStyle=d;for(const a of[-24,0,24])O(a,20,5)}
 else if(g===8)for(const a of[-34,-4,26])L([a-12,-34],[a+6,-34],[a+26,0],[a+6,34],[a-12,34],[a+8,0]);
 else if(g===9){L([-40,-46],[-16,-26],[16,-26],[40,-46],[44,-8],[30,14],[14,30],[0,48],[-14,30],[-30,14],[-44,-8]);x.fillStyle=d;L([-28,-6],[-8,4],[-22,6]);L([28,-6],[8,4],[22,6]);L([-7,32],[7,32],[0,41]);L([-33,-32],[-22,-22],[-32,-16]);L([33,-32],[22,-22],[32,-16])}
 else if(g===10){x.beginPath();x.moveTo(0,-4);x.bezierCurveTo(26,-4,40,20,30,36);x.bezierCurveTo(22,46,10,36,0,36);x.bezierCurveTo(-10,36,-22,46,-30,36);x.bezierCurveTo(-40,20,-26,-4,0,-4);x.fill();O(-38,-10,9,13,-.4);O(-15,-32,10,14,-.1);O(15,-32,10,14,.1);O(38,-10,9,13,.4)}
 else if(g===11){x.lineWidth=17;x.lineCap='butt';x.beginPath();x.moveTo(-22,42);x.bezierCurveTo(-52,-10,-34,-38,0,-38);x.bezierCurveTo(34,-38,52,-10,22,42);x.stroke();x.fillRect(-36,36,26,11);x.fillRect(10,36,26,11);x.fillStyle=d;for(const[a,b]of[[-34,2],[-27,-20],[0,-38],[27,-20],[34,2],[-29,24],[29,24]])O(a,b,3.2)}
 else if(g===12){x.lineWidth=7;x.beginPath();x.arc(0,0,44,0,7);x.stroke();L([0,-40],[9,-9],[40,0],[9,9],[0,40],[-9,9],[-40,0],[-9,-9]);x.fillStyle=d;L([0,-30],[0,0],[7,-7]);L([0,30],[0,0],[-7,7]);O(0,0,3.5)}
 else if(g===13){x.beginPath();x.roundRect(-34,-46,68,76,12);x.fill();x.fillRect(-44,-26,7,24);x.fillRect(37,-26,7,24);x.fillRect(-30,30,16,17);x.fillRect(14,30,16,17);x.fillStyle=d;x.beginPath();x.roundRect(-26,-34,52,27,5);x.fill();for(let i=0;i<3;i++)x.fillRect(-14,2+i*7,28,3.5);O(-24,14,5);O(24,14,5)}
 else if(g===14){x.beginPath();x.moveTo(4,-50);x.bezierCurveTo(12,-24,40,-10,36,20);x.bezierCurveTo(34,40,16,48,0,48);x.bezierCurveTo(-20,48,-36,36,-36,14);x.bezierCurveTo(-36,-4,-24,-12,-20,-28);x.bezierCurveTo(-12,-22,-8,-14,-7,-6);x.bezierCurveTo(4,-18,8,-34,4,-50);x.fill();x.fillStyle=d;x.beginPath();x.moveTo(3,-4);x.bezierCurveTo(8,10,19,14,17,28);x.bezierCurveTo(15,38,7,41,0,41);x.bezierCurveTo(-10,41,-18,35,-17,25);x.bezierCurveTo(-16,15,-6,12,3,-4);x.fill()}
 else{const w=(name||'').trim().split(/[\s\-]+/).filter(Boolean),t=(w.length>1?w[0][0]+w[1][0]:(w[0]||'Р').slice(0,2)).toUpperCase();x.font='800 62px "Exo 2","Segoe UI",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(t,0,4,84)}},
// the whole emblem in a circle of radius 50 around 0,0; bg is what it stands on
draw(x,f,c1=f.c1,c2=f.c2){const p=f.im&&this.pics.get(f.im);if(p&&p.im){const k=100/Math.max(p.im.width,p.im.height),w=p.im.width*k,h=p.im.height*k;x.drawImage(p.im,-w/2,-h/2,w,h);return}
 const s=f.sh;let k=1,dy=0;if(!s){this.sign(x,f.g,c2,c1,f.n);return}const path=r=>{x.beginPath();if(s===1)x.arc(0,0,50*r,0,7);else if(s===2){const q=50*r;x.moveTo(0,-q);x.bezierCurveTo(q*.4,-q*.8,q*.7,-q*.78,q*.88,-q*.78);x.bezierCurveTo(q*.92,q*.1,q*.6,q*.66,0,q);x.bezierCurveTo(-q*.6,q*.66,-q*.92,q*.1,-q*.88,-q*.78);x.bezierCurveTo(-q*.7,-q*.78,-q*.4,-q*.8,0,-q)}else if(s===3)for(let i=0;i<6;i++)x[i?'lineTo':'moveTo'](50*r*Math.sin(i*Math.PI/3),50*r*Math.cos(i*Math.PI/3));else if(s===4)x.roundRect(-45*r,-45*r,90*r,90*r,16*r);else{x.moveTo(0,-50*r);x.lineTo(50*r,0);x.lineTo(0,50*r);x.lineTo(-50*r,0)}x.closePath()};
 if(s===2){k=.56;dy=-5}else k=[0,.62,.56,.60,.68,.46][s];path(1);x.fillStyle=c2;x.fill();path(.91);x.fillStyle=c1;x.fill();path(.84);x.strokeStyle=c2;x.lineWidth=1.6;x.stroke();x.save();x.translate(0,dy);x.scale(k,k);this.sign(x,f.g,c2,c1,f.n);x.restore()},
canvas(f,n=256,bg){const c=cv(n,n),x=c.getContext('2d');if(bg){x.fillStyle=bg;x.fillRect(0,0,n,n)}x.translate(n/2,n/2);x.scale(n/104,n/104);this.draw(x,f);return c},
// ---- a picture of the player's own: made small, kept in this browser, sent to friends straight
async load(file){const b=await createImageBitmap(file),k=Math.min(1,256/Math.max(b.width,b.height)),c=cv(Math.max(1,Math.round(b.width*k)),Math.max(1,Math.round(b.height*k)));c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close&&b.close();let d=c.toDataURL('image/webp',.86);if(!d.startsWith('data:image/webp'))d=c.toDataURL('image/png');for(let q=.7;d.length>this.MAX&&q>.2;q-=.15)d=c.toDataURL('image/webp',q);if(d.length>this.MAX)throw new Error('big');return this.put(d)},
MAX:42000,
async mark(d){let h=2166136261,g=5381;for(let i=0;i<d.length;i++){h=Math.imul(h^d.charCodeAt(i),16777619);g=Math.imul(g,33)^d.charCodeAt(i)}return((h>>>0).toString(16).padStart(8,'0')+(g>>>0).toString(16).padStart(8,'0')).slice(0,12)},
// a picture is taken in only as pixels: a short list of kinds, a size limit, a real decode
async put(d,want){if(typeof d!=='string'||d.length>this.MAX||!/^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(d))throw new Error('kind');const m=await this.mark(d);if(want&&m!==want)throw new Error('mark');if(this.pics.has(m))return m;const im=new Image();im.src=d;await im.decode();if(im.width>512||im.height>512||!im.width)throw new Error('size');const c=cv(im.width,im.height);c.getContext('2d').drawImage(im,0,0);if(this.pics.size>12)for(const k of this.pics.keys())if(k!==(Game.s&&Game.s.firm&&Game.s.firm.im)){this.pics.delete(k);break}this.pics.set(m,{im:c,data:d});return m},
keep(m){try{const p=this.pics.get(m);if(p)localStorage.setItem('reis-logo',p.data);else localStorage.removeItem('reis-logo')}catch(_){}},
async recall(){try{const d=localStorage.getItem('reis-logo');if(d)await this.put(d)}catch(_){}}
};
