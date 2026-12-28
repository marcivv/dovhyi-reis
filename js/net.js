// Friends on the same road. Players link browser to browser (WebRTC). Public MQTT brokers are used only
// to find each other by room code, and as a slow spare path when a direct link cannot be made.
// Everything that goes through a broker is sealed with a key made from the room code.
'use strict';

// ---- sealing: SHA-256, HMAC and ChaCha20 (crypto.subtle is missing on plain http sites)
const Seal = (() => {
  const K = new Uint32Array(64), H0 = new Uint32Array(8), rot = (x, n) => (x >>> n) | (x << (32 - n));
  { let n = 0; for (let p = 2; n < 64; p++) { let ok = 1; for (let d = 2; d * d <= p; d++) if (p % d === 0) { ok = 0; break } if (!ok) continue; const fr = x => (x - Math.floor(x)) * 4294967296; if (n < 8) H0[n] = fr(Math.sqrt(p)); K[n++] = fr(Math.cbrt(p)) } }
  const W = new Uint32Array(64);
  const sha = m => {
    const n = m.length, b = new Uint8Array(((n + 72) >> 6) << 6), h = H0.slice(), v = new DataView(b.buffer); b.set(m); b[n] = 128; v.setUint32(b.length - 4, n * 8);
    for (let o = 0; o < b.length; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = v.getUint32(o + i * 4);
      for (let i = 16; i < 64; i++) { const a = W[i - 15], c = W[i - 2]; W[i] = W[i - 16] + (rot(a, 7) ^ rot(a, 18) ^ a >>> 3) + W[i - 7] + (rot(c, 17) ^ rot(c, 19) ^ c >>> 10) }
      let [a, c, d, e, f, g, j, k] = h;
      for (let i = 0; i < 64; i++) { const t = (k + (rot(f, 6) ^ rot(f, 11) ^ rot(f, 25)) + (f & g ^ ~f & j) + K[i] + W[i]) | 0, u = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + (a & c ^ a & d ^ c & d)) | 0; k = j; j = g; g = f; f = (e + t) | 0; e = d; d = c; c = a; a = (t + u) | 0 }
      h[0] += a; h[1] += c; h[2] += d; h[3] += e; h[4] += f; h[5] += g; h[6] += j; h[7] += k;
    }
    const r = new Uint8Array(32), w = new DataView(r.buffer); h.forEach((x, i) => w.setUint32(i * 4, x)); return r;
  };
  const cat = (...l) => { const r = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let o = 0; for (const x of l) { r.set(x, o); o += x.length } return r };
  const mac = (k, m) => { const a = new Uint8Array(64).fill(0x36), b = new Uint8Array(64).fill(0x5c); for (let i = 0; i < k.length; i++) { a[i] ^= k[i]; b[i] ^= k[i] } return sha(cat(b, sha(cat(a, m)))) };
  const chacha = (key, nonce, m) => {
    const s = new Uint32Array(16), kv = new DataView(key.buffer, key.byteOffset), nv = new DataView(nonce.buffer, nonce.byteOffset); s.set([0x61707865, 0x3320646e, 0x79622d32, 0x6b206574]);
    for (let i = 0; i < 8; i++) s[4 + i] = kv.getUint32(i * 4, true); s[12] = 1; for (let i = 0; i < 3; i++) s[13 + i] = nv.getUint32(i * 4, true);
    const out = new Uint8Array(m.length), x = new Uint32Array(16), l = (a, n) => (a << n) | (a >>> (32 - n));
    const q = (a, b, c, d) => { x[a] += x[b]; x[d] = l(x[d] ^ x[a], 16); x[c] += x[d]; x[b] = l(x[b] ^ x[c], 12); x[a] += x[b]; x[d] = l(x[d] ^ x[a], 8); x[c] += x[d]; x[b] = l(x[b] ^ x[c], 7) };
    for (let o = 0; o < m.length; o += 64) {
      x.set(s); for (let i = 0; i < 10; i++) { q(0, 4, 8, 12); q(1, 5, 9, 13); q(2, 6, 10, 14); q(3, 7, 11, 15); q(0, 5, 10, 15); q(1, 6, 11, 12); q(2, 7, 8, 13); q(3, 4, 9, 14) }
      for (let i = 0; i < 16; i++) x[i] += s[i]; for (let i = 0; i < 64 && o + i < m.length; i++) out[o + i] = m[o + i] ^ (x[i >> 2] >>> (i % 4) * 8); s[12]++;
    }
    return out;
  };
  const en = new TextEncoder(), de = new TextDecoder(), hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
  return {
    sha, mac, chacha, hex, cat,
    id: n => hex(crypto.getRandomValues(new Uint8Array(n))),
    // a slow step, so that trying many codes costs time
    keys(code) { let h = en.encode('convoy|' + code); for (let i = 0; i < 20000; i++) h = sha(h); const d = s => mac(h, en.encode(s)); return { topic: hex(d('topic')).slice(0, 32), e: d('enc'), m: d('mac') } },
    seal(k, o) { const n = crypto.getRandomValues(new Uint8Array(12)), c = chacha(k.e, n, en.encode(JSON.stringify(o))), b = cat(n, c); return cat(b, mac(k.m, b).subarray(0, 16)) },
    open(k, u) { if (u.length < 30) return null; const b = u.slice(0, -16), t = mac(k.m, b); let d = 0; for (let i = 0; i < 16; i++) d |= t[i] ^ u[b.length + i]; if (d) return null; try { return JSON.parse(de.decode(chacha(k.e, b.slice(0, 12), b.slice(12)))) } catch (_) { return null } }
  };
})();

// ---- a small MQTT 3.1.1 client: connect, subscribe, publish at QoS 0, ping
class Mqtt {
  constructor(url, topics, onmsg, onstate) { this.url = url; this.topics = topics; this.onmsg = onmsg; this.onstate = onstate; this.up = false; this.fails = 0; this.dead = false; this.open() }
  open() {
    if (this.dead) return; let w; this.buf = new Uint8Array(0); try { w = this.w = new WebSocket(this.url, 'mqtt') } catch (_) { this.lost(); return } w.binaryType = 'arraybuffer';
    const S = s => { const b = new TextEncoder().encode(s); return Seal.cat([b.length >> 8, b.length & 255], b) }; this.S = S;
    w.onopen = () => this.send(0x10, Seal.cat(S('MQTT'), [4, 2, 0, 50], S('w' + Seal.id(8))));
    w.onmessage = e => { if (w === this.w) { this.rx = Date.now(); this.buf = Seal.cat(this.buf, new Uint8Array(e.data)); this.parse() } }; w.onclose = () => { if (w === this.w) this.lost() };
    clearTimeout(this.wd); this.wd = setTimeout(() => { if (!this.up && w === this.w) { try { w.close() } catch (_) { } this.lost() } }, 12000);
  }
  send(h, body) { const w = this.w; if (!w || w.readyState !== 1) return; const l = []; let n = body.length; do { let b = n % 128; n = n / 128 | 0; if (n) b |= 128; l.push(b) } while (n); try { w.send(Seal.cat([h], l, body)) } catch (_) { } }
  parse() {
    for (; ;) {
      const b = this.buf; if (b.length < 2) return; let n = 0, k = 1, i = 1; for (; ; i++) { if (i >= b.length) return; n += (b[i] & 127) * k; k *= 128; if (!(b[i] & 128)) break; if (i > 4) { this.w.close(); return } } i++; if (b.length < i + n) return;
      const t = b[0] >> 4, p = b.subarray(i, i + n); this.buf = b.slice(i + n);
      if (t === 2) { if (p[1]) { this.w.close(); return } this.send(0x82, Seal.cat([0, 1], ...this.topics.map(q => Seal.cat(this.S(q), [0])))) }
      else if (t === 9) { this.up = true; this.fails = 0; clearInterval(this.pt); this.pt = setInterval(() => { this.check(50000); this.send(0xc0, []) }, 20000); this.onstate() }
      else if (t === 3) { const tl = p[0] << 8 | p[1]; this.onmsg(p.slice(2 + tl)) }
    }
  }
  // a sleeping phone leaves sockets that look open but are not
  check(ms) { const w = this.w; if (this.up && Date.now() - this.rx > ms) { this.lost(); try { w.close() } catch (_) { } } }
  pub(topic, data) { if (this.up) this.send(0x30, Seal.cat(this.S(topic), data)) }
  lost() { const was = this.up; this.w = null; this.up = false; clearInterval(this.pt); clearTimeout(this.wd); this.fails++; if (this.dead) return; if (was || this.fails < 5) this.onstate(); clearTimeout(this.rt); this.rt = setTimeout(() => this.open(), Math.min(20000, 1200 * 2 ** Math.min(4, this.fails))) }
  close() { this.dead = true; clearTimeout(this.rt); clearTimeout(this.wd); clearInterval(this.pt); this.up = false; const w = this.w; this.w = null; if (w && w.readyState === 1) { try { w.send(new Uint8Array([0xe0, 0])) } catch (_) { } } try { w && w.close() } catch (_) { } }
}

// ---- another player's truck
const MCOL = ['#ff8a5c', '#7fd4ff', '#ffd45c', '#a6e37a', '#e79bff', '#ff9ec4', '#6fe3cf'];
const LOT = { truck1: 'lo_truck1', truck2: 'lo_truck2', truck3: 'lo_truck3', truck4: 'lo_truck4', truck5: 'lo_truck5', tr_curtain: 'lo_tr_curtain', tr_reefer: 'lo_tr_reefer' };
class Mate {
  constructor(id, col) { this.id = id; this.col = col; this.i = { n: 'Водій', m: 0, p: 0, t: null, c: '#e9e4d8', j: null, h0: 0, tn: {}, fm: null, ow: 0 }; this.buf = []; this.gap = 70; this.jit = 10; this.x = null; this.z = 0; this.h = 0; this.v = 0; this.st = 0; this.th = 0; this.fl = 0; this.hr = 0; this.w = 1; this.ghost = true; this.sp = 0; this.key = ''; this.y = null; this.W = 1.27 }
  // what came over the wire is checked field by field
  info(o) {
    if (!o || typeof o !== 'object') return; const i = this.i, int = (v, n) => Number.isInteger(v) && v >= 0 && v < n;
    if (typeof o.n === 'string') i.n = Net.clean(o.n, 16) || 'Водій'; if (int(o.m, TRUCKS.length)) i.m = o.m; if (int(o.p, PAINTS.length)) i.p = o.p; i.t = typeof o.t === 'string' && Object.hasOwn(TRAILERS, o.t) ? o.t : null; if (/^#[0-9a-f]{6}$/i.test(o.c)) i.c = o.c; if (Number.isFinite(o.h0)) i.h0 = o.h0; i.tn = Tune.clean(o.tn, i.m); i.fm = Firm.clean(o.fm); i.ow = i.fm && o.ow === 1 ? 1 : 0;
    const j = o.j; i.j = j && Object.hasOwn(CARGO, j.cg) && int(j.f, M.depots.length) && int(j.to, M.depots.length) && j.f !== j.to && Number.isFinite(j.t) ? { cg: j.cg, f: j.f, to: j.to, t: clamp(j.t, 1, 60), u: int(j.u, 3) ? j.u : 0, v: /^[0-9a-f]{8,16}$/.test(j.v) ? j.v : null, sp: typeof j.sp === 'string' && Object.hasOwn(SPEC, j.sp) ? j.sp : undefined } : null; i.dv = /^[0-9a-f]{8,16}$/.test(o.dv) ? o.dv : null;
  }
  // [sender ms, x, z, heading, speed, steer, trailer heading | null, flags, game hour, weather]
  push(a, now) {
    if (!Array.isArray(a) || a.length < 10) return; for (let i = 0; i < 10; i++) if (!(i === 6 && a[6] === null) && !Number.isFinite(a[i])) return;
    const L = this.buf[this.buf.length - 1]; if (L && a[0] <= L[0]) { if (a[0] > L[0] - 3000) return; this.buf.length = 0; this.off = null } if (Math.abs(a[1]) > 1e5 || Math.abs(a[2]) > 1e5) return;
    const d = now - a[0]; this.off = this.off == null ? d : d < this.off ? d : this.off + (d - this.off) * .004;
    if (L) { const g = clamp(a[0] - L[0], 10, 1500); this.gap += (g - this.gap) * .1; this.jit += (Math.max(0, d - this.off) - this.jit) * .05; if (Math.hypot(a[1] - L[1], a[2] - L[2]) > 40 + g * .06) { this.buf.length = 0; this.y = null; this.ghost = true } }
    this.buf.push([a[0], a[1], a[2], wrapA(a[3]), clamp(a[4], -12, 45), clamp(a[5], -.8, .8), a[6] === null ? null : wrapA(a[6])]); if (this.buf.length > 24) this.buf.shift(); this.fl = a[7] | 0; this.hr = clamp(a[8], 0, 1e6); this.w = clamp(a[9] | 0, 0, WX.length - 1);
  }
  drop() { const S = Game.scene; for (const g of [this.g, this.tr && this.tr.g, this.tag]) if (g) { S.remove(g); g.traverse(m => { if (m.isMesh && !m.geometry.userData.keep && !m.userData.shared) m.geometry.dispose() }) } if (this.tag) { this.tag.material.map.dispose(); this.tag.material.dispose() } Tune.drop(this.tg); this.tg = null; this.g = this.tr = this.tag = null; this.key = '' }
  build() {
    this.drop(); const i = this.i, S = Game.scene, T = Game.tf, lite = G.lite, name = TRUCKS[i.m].model, me = this.meta = MODELS[name]._meta, g = this.g = new THREE.Group(), c2 = i.p === 1 ? '#20262b' : '#e9e4d8'; this.wh = []; this.lamp = {}; this.key = this.want();
    const shared = m => { m.userData.shared = 1; return m }, basic = (n, p, col) => { const m = shared(new THREE.Mesh(bake(n, {}, [p]), new THREE.MeshBasicMaterial({ color: col }))); m.on = new THREE.Color(col); return m };
    const tn = i.tn, no = Tune.no(Tune.num(i.m), tn), skin = Tune.skin(i.m, tn, PAINTS[i.p], i.fm || Firm.fresh()), own = i.ow && LV[i.t] ? Firm.co(i.fm) : null, rim = tn.rim ? { rim: lin((RIMC[tn.rim - 1] || [PAINTS[i.p]])[0]) } : {}, wheels = (n, L, x, r = {}) => { const l = []; for (const z of L) for (const s of [1, -1]) l.push({ g: bake(n, r), m: mtx(s * x, .5, z, s > 0 ? 0 : Math.PI) }); return l };
    if (lite) {
      const n = LOT[name] || name, pl = ['body', 'hood', ...no.map(q => '!' + q)], over = { paint: lin(PAINTS[i.p]), paint2: lin(c2) }, tp = Tune.parts(i.m, tn, 1), b = new THREE.Mesh(merge([{ g: bake(n, over, pl, null, skin ? TRF.paint : undefined) }, ...tp.filter(q => !skin || q.m !== 'paint').map(q => ({ g: q.geo, c: q.m === 'neon' && tn.neon ? lin(NEON[tn.neon - 1]) : over[q.m] || MATCOL[q.m] })), ...wheels('wheelB', [0, ...Array.from({ length: me.axles - 1 }, (_, k) => -me.wb - k * 1.3)], 1.02, rim)]), T.mBody); b.castShadow = true; g.add(b);
      if (skin) { const pm = WEAR.patch(stdMat({ vertexColors: true, roughness: .4 }), WEAR.uni(), skin), w = new THREE.Mesh(merge([{ g: bake(n, { paint: [1, 1, 1] }, pl, null, q => q.m === 'paint') }, ...tp.filter(q => q.m === 'paint').map(q => ({ g: q.geo }))]), pm); w.castShadow = true; g.add(w) }
      g.add(this.tg = Tune.build(i.m, tn, null, { name: i.n, firm: i.fm, bare: 1 }));
      for (const [p, col] of [['tail', '#ff2414'], ['blinkL', '#ff9a1c'], ['blinkR', '#ff9a1c']]) if (MODELS[n][p]) { const m = basic(n, p, col); g.add(m); this.lamp[p] = m }
    } else {
      const mt = this.mats = Tune.mats(makeMats(PAINTS[i.p], c2), tn, PAINTS[i.p]); if (skin) WEAR.patch(mt.paint, WEAR.uni(), skin); const b = buildModel(name, mt, { no }); g.add(b, this.tg = Tune.build(i.m, tn, mt, { name: i.n, firm: i.fm })); this.lit = b.lit || {};
      for (const s of [1, -1]) for (let k = 0; k < me.axles; k++) { const w = wheelMesh(partGeoAll(k ? 'wheelR' : 'wheelF'), mt); w.position.set(s * 1.02, .5, k ? -me.wb - (k - 1) * 1.3 : 0); w.s = s; w.front = !k; g.add(w); this.wh.push(w) }
    }
    this.glow = []; const spr = (o, mt, x, y, z, k) => { const p = new THREE.Sprite(mt); p.scale.setScalar(k); p.position.set(x, y, z); o.add(p); this.glow.push(p) }, F = -me.front;
    for (const s of [1, -1]) spr(g, T.gm, s * .92, .95, F + .1, 1.5); const bm = shared(new THREE.Mesh(T.beam, T.bm)); bm.position.z = F; g.add(bm); this.glow.push(bm);
    if (i.t) {
      if (lite) { const n = LOT[i.t] || i.t, m = MODELS[i.t]._meta, tg = new THREE.Group(), co = LV[i.t] && (own || Livery.of(i.c)), b = new THREE.Mesh(merge([{ g: bake(n, { paint: lin(i.c), paint2: lin('#e9e4d8') }, ['body'], null, co ? TRF[LV[i.t].m] : undefined) }, ...wheels('wheelB', m.axles.map(z => -z), 1.02)]), T.mBody); b.castShadow = true; tg.add(b); if (co) tg.add(Livery.light(n, i.t, co)); if (MODELS[n].tail) tg.add(this.lamp.tail2 = basic(n, 'tail', '#ff2414')); tg.parts = {}; S.add(tg); this.tr = Object.assign(Object.create(Trailer.prototype), { type: i.t, meta: m, g: tg, wh: [], L: 7.75, att: true, roll: 0, spin: 0, x: 0, z: 0, kx: 0, kz: 0, h: 0 }) }
      else { this.tr = new Trailer(S, i.t, i.c, '#e9e4d8', own); this.tr.att = true }
      for (const s of [1, -1]) spr(this.tr.g, T.gr, s * .95, .85, -this.tr.meta.end - .08, .8);
    } else for (const s of [1, -1]) spr(g, T.gr, s * .95, .85, -me.wb - 1.3 * (me.axles - 2) - 1, .8);
    // the name floats above the cab; layer 4 keeps it out of the mirrors
    const k = cv(512, 96), x = k.getContext('2d'); x.font = '700 46px "Exo 2","Segoe UI",sans-serif'; const w = Math.min(470, x.measureText(i.n).width) + 60; x.fillStyle = 'rgba(11,35,39,.86)'; x.beginPath(); x.roundRect(256 - w / 2, 10, w, 76, 22); x.fill(); x.fillStyle = this.col; x.beginPath(); x.arc(256 - w / 2 + 28, 48, 10, 0, 7); x.fill(); x.fillStyle = '#f7f2e5'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i.n, 270, 50, 430);
    this.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex(k, { clamp: 1 }), transparent: true, depthWrite: false, fog: false, toneMapped: false, sizeAttenuation: false })); this.tag.layers.set(4); S.add(g, this.tag); this.sp0 = 0; this.y = null;
  }
  want() { const i = this.i; return [i.n, i.m, i.p, i.t, i.c, G.lite, JSON.stringify(i.tn), i.ow || i.tn.em || i.tn.flap === 2 ? Firm.key(i.fm) : '', i.ow].join() }
  // where the truck was a moment ago, between the two reports around that time
  step(dt, now) {
    const B = this.buf; if (!B.length) return; if (this.key !== this.want()) this.build();
    const lag = clamp(this.gap * 1.35 + this.jit * 2 + 25, 90, 900); this.lag = this.lag == null ? lag : this.lag + clamp(lag - this.lag, -dt * 60, dt * 200); const T = now - this.off - this.lag; let i = B.length - 1; while (i > 0 && B[i][0] > T) i--; const a = B[i], b = B[i + 1]; let x, z, h, v, s, th;
    if (b && T >= a[0]) { const k = (T - a[0]) / (b[0] - a[0]); x = lerp(a[1], b[1], k); z = lerp(a[2], b[2], k); h = a[3] + wrapA(b[3] - a[3]) * k; v = lerp(a[4], b[4], k); s = lerp(a[5], b[5], k); th = a[6] === null || b[6] === null ? b[6] : a[6] + wrapA(b[6] - a[6]) * k }
    else { const e = clamp((T - a[0]) / 1000, 0, .7); h = a[3]; v = T - a[0] > 2500 ? 0 : a[4]; x = a[1] + Math.sin(h) * a[4] * e; z = a[2] + Math.cos(h) * a[4] * e; s = a[5]; th = a[6] }
    const dist = this.x == null ? 0 : v * dt; this.x = x; this.z = z; this.h = wrapA(h); this.v = v; this.st = s; if (th !== null) this.th = wrapA(th); this.on = th !== null && !!this.tr;
    const P = Game.P, D = this.D = Math.hypot(x - P.x, z - P.z), see = D < (G.lite ? 700 : 1500); this.g.visible = see; if (this.tr) this.tr.g.visible = see && this.on; this.tag.visible = D < 3000 && Game.mode === 'drive';
    const wb = this.meta.wb, sh = Math.sin(this.h), ch = Math.cos(this.h), fx = x + sh * wb, fz = z + ch * wb, yf = driveH(fx, fz), yr = driveH(x, z), y = this.y == null ? yf : this.y + (yf - this.y) * Math.min(1, dt * 14); this.y = y; const k = D < 2000 ? clamp(D / 40, .55, 1) : 1; this.tag.position.set(fx, y + 4.7 + D * .012, fz); this.tag.scale.set(.30 * k, .30 * k * 96 / 512, 1); if (!see) return;
    const mx = x + sh * wb * .5, mz = z + ch * wb * .5, pt = Math.atan2(yf - yr, wb), rl = Math.atan2(driveH(mx + ch, mz - sh) - driveH(mx - ch, mz + sh), 2); this.g.position.set(fx, y, fz); this.g.rotation.set(-pt, this.h, -rl, 'YXZ'); this.sp0 += dist / WR; for (const w of this.wh) { w.children[0].rotation.x = w.s > 0 ? this.sp0 : -this.sp0; w.rotation.y = (w.s < 0 ? Math.PI : 0) + (w.front ? s : 0) }
    if (this.on) { const q = wb - this.meta.fifth, t = this.tr; t.kx = x + sh * q; t.kz = z + ch * q; t.h = this.th; t.x = t.kx - Math.sin(t.h) * t.L; t.z = t.kz - Math.cos(t.h) * t.L; t.sync(dist, lerp(y, yr, clamp(1 - q / wb, 0, 1))) }
    const f = this.fl, L = f & 1, br = f & 4, bk = (now % 760) < 380, bl = bk && f & 8, brr = bk && f & 16, l = this.lamp;
    if (this.mats) { this.mats.lampW.emissiveIntensity = L ? 3.6 : .05; for (const g of [this.lit, this.tr && this.tr.g.lit]) if (g) { if (g.tail) g.tail.emissiveIntensity = br ? 2.1 : L ? .8 : .05; if (g.blinkL) g.blinkL.emissiveIntensity = bl ? 4 : .05; if (g.blinkR) g.blinkR.emissiveIntensity = brr ? 4 : .05 } }
    else for (const [m, e] of [[l.tail, br ? 1 : L ? .5 : .18], [l.tail2, br ? 1 : L ? .5 : .18], [l.blinkL, bl ? 1 : .25], [l.blinkR, brr ? 1 : .25]]) if (m) m.material.color.copy(m.on).multiplyScalar(e);
    const n = L && G.night > .12; for (const p of this.glow) p.visible = !!n; Tune.glow(this.mats, this.tg, { high: L && f & 2, on: L, bcn: f & 64 });
  }
  boxes() { const m = this.meta, s = Math.sin(this.h), c = Math.cos(this.h), f = m.wb - m.front, b = m.wb - m.end, k = (f + b) / 2, o = [{ x: this.x + s * k, z: this.z + c * k, hx: 1.27, hz: (f - b) / 2, a: this.h }]; if (this.on) o.push(this.tr.box()); return o }
  circles() { const o = []; for (const b of this.boxes()) for (let k = b.hz - 1; k >= -b.hz; k -= 2.4) o.push([b.x + Math.sin(b.a) * k, b.z + Math.cos(b.a) * k]); return o }
}

// ---- the room
const Net = {
  on: false, code: '', me: '', peers: new Map(), mq: [], h0: 0, msg: '', seen: new Set(), chat: [],
  brokers: ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], ice: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }], MAX: 7,
  clean: (t, n) => String(t).replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, n),
  // the address of the game itself, when friends can open it too
  link() { return /^https?:$/.test(location.protocol) && !/^(localhost|127\.|\[::1\])/.test(location.hostname) && !/claude/.test(location.hostname) ? location.origin + location.pathname + '?r=' + this.code : '' },
  fmt: c => c.slice(0, 4) + ' ' + c.slice(4),
  // the room from the invitation link, or the one this tab was in before a reload
  invite() { let c = ''; try { c = new URLSearchParams(location.search).get('r') || sessionStorage.getItem('reis-room') || '' } catch (_) { } return /^\d{8}$/.test(c) ? c : '' },
  mates() { const o = []; for (const p of this.peers.values()) if (p.mate.x != null) o.push(p.mate); return o },
  live() { return [...this.peers.values()].filter(p => p.known) },
  create() { const a = crypto.getRandomValues(new Uint32Array(1))[0]; return this.join(String(a % 90000000 + 10000000)) },
  join(code) {
    code = String(code).replace(/\D/g, ''); if (code.length !== 8) return false; this.leave(true); this.on = true; this.code = code; this.me = Seal.id(5); this.h0 = Date.now(); this.msg = ''; this.k = Seal.keys(code); this.seen.clear(); this.chat = []; this.set1 = 0; this.nx = 0; this.host = null; this.li = '';
    try { sessionStorage.setItem('reis-room', code) } catch (_) { }
    const T = this.k.topic; this.mq = this.brokers.map(u => new Mqtt(u, [T + '/a', T + '/' + this.me], b => this.recv(b), () => { if (this.mq.some(m => m.up)) this.hi(); this.ui() }));
    this.ts = setInterval(() => this.report(), 66); this.tb = setInterval(() => this.beat(), 1000); this.t0 = performance.now(); this.lastHi = 0; this.ui(); return true;
  },
  leave(quiet) {
    if (this.on) { for (const p of this.peers.values()) this.tell(p, { k: 'bye' }); this.sig('a', { k: 'bye' }); try { sessionStorage.removeItem('reis-room') } catch (_) { } } clearInterval(this.ts); clearInterval(this.tb); for (const p of this.peers.values()) { this.hang(p); p.mate.drop() } this.peers.clear();
    const l = this.mq; this.mq = []; setTimeout(() => l.forEach(m => m.close()), 300); if (Game.tf) for (const v of Game.tf.rl.slice()) Game.tf.kill(v); this.on = false; this.code = ''; Snd.far(0); if (!quiet) this.ui();
  },
  // closing the page: say so, but keep the room for a reload
  bye() { if (!this.on) return; for (const p of this.peers.values()) this.tell(p, { k: 'bye' }); this.sig('a', { k: 'bye' }) },
  wake() { if (!this.on) return; for (const m of this.mq) { m.fails = Math.min(m.fails, 1); if (m.up) m.check(24000); else if (!m.w) { clearTimeout(m.rt); m.open() } } this.hi() },
  // state of the way to the brokers: 1 up, 0 trying, -1 cannot reach any
  way() { return this.mq.some(m => m.up) ? 1 : this.mq.length && this.mq.every(m => m.fails > 1) ? -1 : 0 },
  // ---- through the brokers, sealed
  sig(to, o) { o.f = this.me; const b = Seal.seal(this.k, o); for (const m of this.mq) m.pub(this.k.topic + '/' + to, b) },
  recv(b) {
    if (!this.on || b.length > 20000 || b.length < 30) return; const id = Seal.hex(b.subarray(0, 12)); if (this.seen.has(id)) return; const o = Seal.open(this.k, b); if (!o || !/^[0-9a-f]{10}$/.test(o.f) || o.f === this.me) return; this.seen.add(id); if (this.seen.size > 600) this.seen.delete(this.seen.values().next().value);
    if (o.k === 'full') { if (!this.live().length || this.live().length >= this.MAX) { this.leave(); this.msg = 'У кімнаті вже 8 гравців.'; this.ui() } return }
    const p = this.peer(o.f, o.k); if (p) this.got(p, o);
  },
  peer(id, k) {
    let p = this.peers.get(id); if (p) return p; if (k !== 'hi') return null; if (this.peers.size >= this.MAX) { this.sig(id, { k: 'full' }); return null }
    const used = new Set([...this.peers.values()].map(q => q.mate.col)); p = { id, mate: new Mate(id, MCOL.find(c => !used.has(c)) || MCOL[0]), born: performance.now(), last: performance.now(), tries: 0, dialT: -1e9, link: '', rtt: 0, known: false, said: [] }; this.peers.set(id, p); return p;
  },
  hi(to, re) { this.lastHi = performance.now(); this.sig(to || 'a', { k: 'hi', re: re ? 1 : 0, i: this.info() }) },
  got(p, o) {
    const now = performance.now(); p.last = now;
    switch (o.k) {
      case 'hi': { p.mate.info(o.i); p.cars = p.cars || !!(o.i && o.i.tr === 1); if (p.known) this.convoy(p); if (!p.known) { p.known = true; UI.toast(p.mate.i.n + ' у кімнаті', 'ok'); Snd.ui() } if (!o.re) this.hi(p.id, 1); if (!p.pc && this.me < p.id && now - p.dialT > 4000) this.dial(p); this.ui(); break }
      case 'info': p.mate.info(o.i); p.cars = p.cars || !!(o.i && o.i.tr === 1); this.convoy(p); this.ui(); break;
      case 'of': if (typeof o.d === 'string' && this.me > p.id) this.answer(p, o); break;
      case 'an': if (p.pc && o.s === p.sid && typeof o.d === 'string' && p.pc.signalingState === 'have-local-offer') p.pc.setRemoteDescription({ type: 'answer', sdp: o.d }).catch(() => { }); break;
      case 'st': if (p.link !== 'p2p') p.mate.push(o.a, now); break;
      case 'ms': { const t = this.clean(o.t || '', 120); p.said = p.said.filter(q => now - q < 6000); if (t && p.said.length < 5) { p.said.push(now); this.line(p.mate.i.n, t, p.mate.col); UI.toast(p.mate.i.n + ': ' + t, 'say', 7000); Snd.radio() } break }
      case 'tr': if (p.link !== 'p2p') this.gotCars(p, o, 1); break;
      case 'lg': this.gotLogo(p, o); break;
      case 'tk': if (Game.ready) Game.tf.take(p, o.c); break;
      case 'bp': if (Game.ready) Game.tf.bumped(o.c); break;
      case 'rd': if (Game.ready) Road.heard(p, o.l); break;
      case 'rm': if (Game.ready) Game.tf.removed(p, o.l, 1); break;
      case 'pi': this.tell(p, { k: 'po', t: o.t }); break;
      case 'po': if (Number.isFinite(o.t)) p.rtt = clamp(now - o.t, 0, 9999); break;
      case 'bye': if (p.known) UI.toast(p.mate.i.n + ' більше не в кімнаті'); this.lose(p); break;
    }
  },
  lose(p) { this.hang(p); p.mate.drop(); this.peers.delete(p.id); if (Game.tf) Game.tf.orphan(p.id); this.ui() },
  // ---- direct links; the player with the smaller id calls
  wire(p, c) {
    p.fast = c.createDataChannel('s', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }); p.safe = c.createDataChannel('m', { negotiated: true, id: 1 });
    const J = (e, f) => { if (typeof e.data !== 'string' || e.data.length > 4000) return; try { f(JSON.parse(e.data)) } catch (_) { } };
    p.fast.onmessage = e => J(e, a => { p.last = performance.now(); if (Array.isArray(a)) p.mate.push(a, p.last); else this.gotCars(p, a) }); p.safe.onmessage = e => J(e, o => { if (o && typeof o === 'object' && !['of', 'an', 'hi', 'st'].includes(o.k)) this.got(p, o) });
    p.safe.onopen = () => { if (p.pc !== c) return; p.link = 'p2p'; p.tries = 0; p.mate.buf.length = 0; p.mate.off = null; p.mate.gap = 70; this.tell(p, { k: 'info', i: this.info() }); this.ui() };
    c.onconnectionstatechange = () => { if (p.pc === c && /failed|closed/.test(c.connectionState)) { this.hang(p); p.dialT = performance.now() - 9000; this.ui() } };
  },
  hang(p) { const c = p.pc; p.pc = null; p.lgS = null; p.fast = p.safe = null; if (p.link === 'p2p') { p.link = 'relay'; p.mate.buf.length = 0; p.mate.off = null } if (c) { c.onconnectionstatechange = null; try { c.close() } catch (_) { } } },
  gather: c => new Promise(r => { if (c.iceGatheringState === 'complete') return r(); const t = setTimeout(r, 2500); c.addEventListener('icegatheringstatechange', () => { if (c.iceGatheringState === 'complete') { clearTimeout(t); r() } }) }),
  async dial(p) { if (!window.RTCPeerConnection) return; this.hang(p); p.dialT = performance.now(); p.tries++; try { const c = p.pc = new RTCPeerConnection({ iceServers: this.ice }); p.sid = Seal.id(4); this.wire(p, c); await c.setLocalDescription(await c.createOffer()); await this.gather(c); if (p.pc === c) this.sig(p.id, { k: 'of', s: p.sid, d: c.localDescription.sdp }) } catch (_) { this.hang(p) } },
  async answer(p, o) { if (!window.RTCPeerConnection) return; this.hang(p); try { const c = p.pc = new RTCPeerConnection({ iceServers: this.ice }); p.sid = o.s; this.wire(p, c); await c.setRemoteDescription({ type: 'offer', sdp: o.d }); await c.setLocalDescription(await c.createAnswer()); await this.gather(c); if (p.pc === c) this.sig(p.id, { k: 'an', s: o.s, d: c.localDescription.sdp }) } catch (_) { this.hang(p) } },
  tell(p, o) { if (p.link === 'p2p' && p.safe && p.safe.readyState === 'open') { try { p.safe.send(JSON.stringify(o)); return } catch (_) { } } this.sig(p.id, { ...o }) },
  // ---- a firm's own picture goes straight from one browser to another, in pieces
  logo(p) { const f = Game.s && Game.s.firm, m = f && f.im, q = m && Firm.pics.get(m); if (!q || p.lgS === m || p.link !== 'p2p' || !p.safe || p.safe.readyState !== 'open') return; p.lgS = m; const n = Math.ceil(q.data.length / 3600); for (let i = 0; i < n; i++) try { p.safe.send(JSON.stringify({ k: 'lg', m, i, n, d: q.data.slice(i * 3600, (i + 1) * 3600) })) } catch (_) { p.lgS = null } },
  gotLogo(p, o) { if (p.link !== 'p2p' || typeof o.m !== 'string' || !/^[0-9a-f]{12}$/.test(o.m) || !Number.isInteger(o.n) || o.n < 1 || o.n > 12 || !Number.isInteger(o.i) || o.i < 0 || o.i >= o.n || typeof o.d !== 'string' || o.d.length > 3600) return; if (Firm.pics.has(o.m)) return; let r = p.lgR; if (!r || r.m !== o.m || r.n !== o.n) r = p.lgR = { m: o.m, n: o.n, a: [] }; r.a[o.i] = o.d; let k = 0; for (let i = 0; i < r.n; i++) if (r.a[i] != null) k++; if (k === r.n) { p.lgR = null; Firm.put(r.a.join(''), r.m).catch(() => { }) } },
  // ---- what I tell the others
  info() { const s = Game.s, P = Game.P, j = s.job, t = P.tr; return { n: this.nick(), m: P.own.m, p: P.own.paint, t: t ? t.type : null, c: t ? t.color : '#e9e4d8', tr: 1, tn: P.tn || {}, fm: s.firm || undefined, ow: t && j && j.own ? 1 : 0, h0: this.h0, j: j && j.on ? { cg: j.cg, f: j.from, to: j.to, t: j.t, u: j.u, v: j.cv || (j.cv = Seal.id(5)), sp: j.sp } : null, dv: this.cvd && performance.now() < this.cvd.t ? this.cvd.v : null } },
  // ---- a convoy: friends with the same job, known by the id the first of them gave it
  pals(j) { return this.on && j && j.on && j.cv ? this.live().filter(p => p.mate.i.j && p.mate.i.j.v === j.cv) : [] },
  // who came together with me: already at the gate, or handed over a few minutes ago
  arrived(j) {
    if (!this.on || !j || !j.cv) return []; const d = M.depots[j.to], l = this.live().filter(p => { const m = p.mate; return m.i.dv === j.cv || m.i.j && m.i.j.v === j.cv && m.x != null && Math.hypot(m.x - d.x, m.z - d.z) < 450 });
    this.cvd = { v: j.cv, t: performance.now() + 3e5, pay: j.pay, got: new Set(l.map(p => p.id)) }; return l;
  },
  convoy(p) {
    const c = this.cvd, i = p.mate.i, j = Game.s && Game.s.job;
    // a friend came a little later than I did: the bonus reaches me then
    if (c && performance.now() < c.t && i.dv === c.v && !c.got.has(p.id) && c.got.size < 3) { c.got.add(p.id); const a = Math.round(c.pay * CONVOY); Game.s.money += a; Game.s.st.earn += a; UI.toast(i.n + ' теж на місці. За колону +' + fm(a), 'ok', 6000); Snd.ok(); if (!Game.s.ach.conv) { Game.s.ach.conv = 1; Game.ach(['conv']) } Game.save() }
    if (j && j.on && j.cv && i.j && i.j.v === j.cv) { if (p.cv !== j.cv) { p.cv = j.cv; UI.toast(i.n + ' їде з тобою. Приїдьте разом, і обом +15%', 'ok', 6000) } } else p.cv = null;
  },
  nick() { return this.clean(Game.set.nick || '', 16) || 'Водій' },
  state() { const P = Game.P, r = (v, k) => Math.round(v * k) / k, on = P.blink, still = Game.paused || Game.modal || Game.mode !== 'drive'; return [Math.round(performance.now()), r(P.x, 100), r(P.z, 100), r(P.h, 1e4), still ? 0 : r(P.v, 100), r(P.steer, 1e3), P.tr ? r(P.tr.h, 1e4) : null, (P.lights ? 1 : 0) | (P.high ? 2 : 0) | (P.brk > .06 ? 4 : 0) | (on === 1 || on === 3 ? 8 : 0) | (on === 2 || on === 3 ? 16 : 0) | (Snd.hn ? 32 : 0) | (P.bcn || P.tr && P.tr.meta.W ? 64 : 0) | (still ? 128 : 0), r(Game.s.hour, 1e4), Math.max(0, WX.indexOf(Game.wi))] },
  report() {
    if (!Game.ready || !this.peers.size) return; const n = this.rn = (this.rn || 0) + 1, P = Game.P, idle = Game.paused || Math.abs(P.v) < .05 && P.steer === this.ls; this.ls = P.steer; let a = null, relay = false;
    for (const p of this.peers.values()) { if (p.link === 'p2p' && p.fast && p.fast.readyState === 'open') { if ((!idle || n % 8 === 0) && p.fast.bufferedAmount < 20000) { a = a || JSON.stringify(this.state()); try { p.fast.send(a) } catch (_) { } } } else if (p.link === 'relay' && p.known) relay = true }
    if (relay && n % (idle ? 24 : 4) === 0) this.sig('a', { k: 'st', a: this.state() });
    this.cars(n);
  },
  beat() {
    const now = performance.now(), i = JSON.stringify(this.info()); if (now - this.lastHi > 12000) this.hi('a', 1); if (i !== this.li) { this.li = i; for (const p of this.peers.values()) if (p.known) this.tell(p, { k: 'info', i: this.info() }) }
    for (const p of [...this.peers.values()]) {
      this.logo(p);
      if (now - p.last > 26000) { if (p.known) UI.toast(p.mate.i.n + ': звʼязок утрачено'); this.lose(p); continue }
      if (p.link === 'p2p') { if (now - (p.pt || 0) > 3000) { p.pt = now; this.tell(p, { k: 'pi', t: now }) } if (now - p.last > 9000) { this.hang(p); p.dialT = now - 9000 } }
      else { if (now - p.born > 7000 && p.link !== 'relay') { p.link = 'relay'; this.ui() } if (p.known && this.me < p.id && now - p.dialT > (p.tries < 4 ? 13000 : 40000)) this.dial(p) }
    }
    this.ui(true);
  },
  say(t) { t = this.clean(t, 120); if (!t || !this.on) return; for (const p of this.peers.values()) this.tell(p, { k: 'ms', t }); this.line(this.nick(), t, '#f7f2e5'); UI.toast('Ти: ' + t, 'say', 4000) },
  line(n, t, c) { this.chat.push({ n, t, c }); if (this.chat.length > 30) this.chat.shift(); UI.rad && UI.radLog && UI.radLog() },
  // ---- every frame
  step(dt) {
    // the frame's own time keeps friends' motion even
    if (!this.on) return; const now = Game.last || performance.now(), P = Game.P; let hn = 0, hv = 0; for (const m of this.mates0()) { if (!(Game.ph && Photo.busy)) m.step(dt, now); if (m.fl & 32 && m.D < 700) { const q = .9 / (1 + m.D / 45); if (q > hn) { hn = q; hv = m.i.tn && m.i.tn.horn | 0 } } } Snd.far(Game.paused ? 0 : hn, hv); if (!Game.paused) Game.tf.mirror(dt);
    // the one who came first sets the sky for everyone
    let h = null; for (const p of this.peers.values()) if (p.mate.buf.length && p.mate.i.h0 && (p.mate.i.h0 < this.h0 || p.mate.i.h0 === this.h0 && p.id < this.me) && (!h || p.mate.i.h0 < h.i.h0)) h = p.mate; this.host = h;
    // arriving on top of a friend: move to the road beside them
    // (looked at again until this player drives off or a minute has passed: friends turn up one by one)
    if (Game.mode === 'drive' && !Game.paused && !this.set1) { if (Math.abs(P.v) > 1 || Date.now() - this.h0 > 60000) this.set1 = 1; else if (now > this.nx) { this.nx = now + 700; const c = this.mates().find(m => m.D < 13 && Math.abs(m.v) < 1 && m.i.h0 < this.h0); if (c) Game.beside(c) } }
  },
  mates0() { const o = []; for (const p of this.peers.values()) if (p.mate.buf.length && p.known) o.push(p.mate); return o },
  // friends' trucks are solid once the two have been apart; touching costs nothing
  solid() { if (!this.on) return null; const P = Game.P, o = []; for (const m of this.mates()) { if (!m.g || m.D > 45) { m.ghost = m.D == null; continue } const l = m.boxes(); if (m.ghost) { const mine = [P.box()]; if (P.tr) mine.push(P.tr.box()); if (mine.some(a => l.some(b => obbHit(a, b)))) continue; m.ghost = false } o.push(...l) } return o },
  ui(soft) { if (typeof UI !== 'undefined' && UI.netui) UI.netui(soft) }
};
addEventListener('pagehide', () => Net.bye()); addEventListener('pageshow', e => { if (e.persisted) Net.wake() }); addEventListener('online', () => Net.wake()); addEventListener('visibilitychange', () => { if (!document.hidden) Net.wake() });
