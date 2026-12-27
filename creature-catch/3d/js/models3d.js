/* models3d.js: puts the finished models into the game.
   The game asks for characters in two places only: D3.creature(id, shiny) and D3.person(id). Both are replaced here. What they return behaves
   like the old hand-built figures: a group standing on y=0, looking along +z, creatures about 1 high, people 1.45, with
     userData.tick(time, walk 0|1|2, throwTime)   called every frame
     userData.size                                 width, height, depth
     userData.hull                                 points of the outline in the standing pose (battle camera)
     userData.cue('move'|'hit'|'happy'|'talk'|...)  plays one clip once, then goes on standing or walking
   A model that is still loading is stood in for by the old figure, and a model that cannot be loaded leaves the old figure in place. */
(function (T) {
  'use strict';
  const D3 = window.D3, CC = window.CC, TABLE = window.MODELS3D, old = { creature: D3.creature, person: D3.person, flash: D3.flash, dispose: D3.dispose };
  const BASE = 'models/', KEEP = matchMedia('(pointer: coarse)').matches ? 8 : 20 /* models nobody shows that stay in memory */, V = T.Vector3, M4 = T.Matrix4, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const stats = D3.models3d = { loaded: 0, failed: [], bytes: 0, table: TABLE };
  const ALIAS = { player: 'player-a', ranger: 'oakley' };

  // ---------- light: a soft sky, made once ----------
  let sky = null; const lit = new Set(), light = m => { lit.add(m); m.addEventListener('dispose', () => lit.delete(m)); return m; };
  D3.relight = () => { sky = null; const e = env(); for (const m of lit) { m.envMap = e; m.needsUpdate = true; } }; // after the phone has thrown the graphics away
  function env() {
    if (sky) return sky;
    const s = new T.Scene(), box = new T.BoxGeometry(), panel = (c, k, x, y, z, a, b, d) => { const m = new T.Mesh(box, new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); m.scale.set(a, b, d); s.add(m); };
    const dome = new T.Mesh(new T.SphereGeometry(20, 24, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 p;void main(){float h=p.y;vec3 c=mix(vec3(.30,.27,.22),vec3(.62,.68,.78),smoothstep(-.25,.35,h));c=mix(c,vec3(.50,.66,.95),smoothstep(.3,1.,h));gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}' }));
    s.add(dome); panel('#fff2dc', 9, -7, 9, 6, 5, 5, 5); panel('#cfe0ff', 3.4, 9, 5, -4, 5, 5, 5); panel('#ffe2c0', 2, 2, 4, 10, 7, 3, 1);
    const g = new T.PMREMGenerator(D3.renderer); sky = g.fromScene(s, .03).texture; g.dispose(); return sky;
  }

  // ---------- surface: the game draws straight to screen colours, so the models convert themselves ----------
  const HEAD = 'uniform vec3 uTint;uniform float uAmount;uniform float uHue;uniform float uFloor;varying float vFloorY;\n' +
    'vec3 hueTurn(vec3 c,float a){const vec3 k=vec3(.57735);float s=sin(a),q=cos(a);return max(vec3(0.),c*q+cross(k,c)*s+k*dot(k,c)*(1.-q));}\n' +
    'vec3 film(vec3 x){x*=.50;return clamp((x*(2.35*x+.12))/(x*(2.2*x+.62)+.13),0.,1.);}\n';
  function surface(m, person, card, name) {
    const eye = /^(eye|iris|cornea)/.test(name), glow = /furglow/.test(name) ? .30 : 0;
    light(m).envMap = env(); m.envMapIntensity = eye ? 1.5 : person ? .75 : card ? .55 : .85;
    if (eye) { m.roughness = Math.min(m.roughness, .22); if (m.map && !m.emissiveMap) { m.emissive = new T.Color('#ffffff'); m.emissiveMap = m.map; m.emissiveIntensity = .22; } }
    if (card) { m.side = T.DoubleSide; m.transparent = false; m.depthWrite = true; m.alphaTest = .36; m.alphaToCoverage = true; }
    if (name === 'ghost') { m.vertexColors = false; m.color.set('#3f9dff'); m.emissive = new T.Color('#1a6cff'); m.emissiveIntensity = 1.25; m.roughness = .6; m.transparent = true; m.opacity = .88; } // spirit fire
    const u = m.userData.u = { uTint: { value: new T.Color(0, 0, 0) }, uAmount: { value: 0 }, uHue: { value: 0 }, uFloor: { value: -99 } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, m.userData.u);
      s.vertexShader = 'varying float vFloorY;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvFloorY=transformed.y;');
      let f = HEAD + s.fragmentShader;
      f = f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(vFloorY<uFloor)discard;');
      if (!eye) f = f.replace('#include <color_fragment>', '#include <color_fragment>\nif(uHue!=0.)diffuseColor.rgb=hueTurn(diffuseColor.rgb,uHue);');
      if (person && !eye) f = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=max(roughnessFactor,.72);');
      if (card) f = f.replace('#include <normal_fragment_begin>', 'float faceDirection=1.;vec3 normal=normalize(vNormal);vec3 geometryNormal=normal;');
      if (card) f = f.replace('reflectedLight.directSpecular + reflectedLight.indirectSpecular', '.22*(reflectedLight.directSpecular+reflectedLight.indirectSpecular)');
      if (glow) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*' + glow.toFixed(2) + ';');
      if (!eye) f = f.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nif(uHue!=0.)totalEmissiveRadiance=hueTurn(totalEmissiveRadiance,uHue);'); // a shiny one glows in its own colour
      f = f.replace('#include <encodings_fragment>', 'gl_FragColor.rgb=pow(film(gl_FragColor.rgb),vec3(1./2.2));{float l=dot(gl_FragColor.rgb,vec3(.3,.59,.11));gl_FragColor.rgb=clamp(mix(vec3(l),gl_FragColor.rgb,' + (eye ? '1.05' : card ? '1.30' : '1.17') + ')*vec3(1.02,1.,.965),0.,1.);}gl_FragColor.rgb=mix(gl_FragColor.rgb,uTint,uAmount);');
      s.fragmentShader = f;
    };
    const key = 'c3d' + [person, card, eye, glow]; m.customProgramCacheKey = () => key; return m;
  }
  function twin(m) { const c = light(m.clone()); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; // own colours, same shader
    c.userData = { u: { uTint: { value: new T.Color() }, uAmount: { value: 0 }, uHue: { value: 0 }, uFloor: { value: m.userData.u.uFloor.value } }, own: true };
    c.onBeforeCompile = s => { const keep = m.userData.u; m.userData.u = c.userData.u; m.onBeforeCompile(s); m.userData.u = keep; }; return c; }

  // ---------- loading ----------
  const bank = new Map(); let ready = null;
  function loader() {
    return ready || (ready = new Promise((ok, no) => { let n = 0; (function wait() { if (window.MeshoptDecoder) { const l = new T.GLTFLoader(); l.setMeshoptDecoder(window.MeshoptDecoder); ok(l); } else if (++n > 400) { ready = null; no(Error('decoder missing')); } else setTimeout(wait, 25); })(); }));
  }
  const num = a => { const k = a.normalized ? { 1: 255, 2: 65535, 4: 1 }[a.array.BYTES_PER_ELEMENT || 4] : 1, s = /^Int/.test((a.array || a.data.array).constructor.name), b = (a.array || a.data.array).BYTES_PER_ELEMENT; return a.normalized ? (s ? b === 1 ? 127 : 32767 : b === 1 ? 255 : 65535) : (k, 1); };
  function outline(root, step) { // points of the skinned surface as it stands now
    const P = []; root.updateMatrixWorld(true);
    root.traverse(o => { if (!o.isMesh) return; const p = o.geometry.attributes.position, n = Math.max(1, Math.floor(p.count / step)), kp = num(p), J = o.geometry.attributes.skinIndex, W = o.geometry.attributes.skinWeight, kw = W ? num(W) : 1;
      for (let i = 0; i < p.count; i += n) {
        const v = new V(p.getX(i) / kp, p.getY(i) / kp, p.getZ(i) / kp);
        if (!o.isSkinnedMesh) { P.push(v.applyMatrix4(o.matrixWorld)); continue; }
        v.applyMatrix4(o.bindMatrix); const r = new V(), q = new V(); let sum = 0;
        for (let k = 0; k < 4; k++) { const w = [W.getX(i), W.getY(i), W.getZ(i), W.getW(i)][k] / kw; if (!w) continue; const j = [J.getX(i), J.getY(i), J.getZ(i), J.getW(i)][k];
          q.copy(v).applyMatrix4(o.skeleton.boneInverses[j]).applyMatrix4(o.skeleton.bones[j].matrixWorld); r.addScaledVector(q, w); sum += w; }
        P.push(r.divideScalar(sum || 1)); } });
    return P;
  }
  function load(id) {
    id = ALIAS[id] || id; let a = bank.get(id); if (a) { bank.delete(id); bank.set(id, a); return a.promise; }
    if (!TABLE[id]) return Promise.reject(Error('no model ' + id));
    a = { id, used: 0, info: TABLE[id] }; bank.set(id, a);
    a.promise = loader().then(l => (function get(n) { return fetch(BASE + id + '.glb').then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).catch(e => { if (n > 2 || navigator.onLine === false) throw e; return new Promise(ok => setTimeout(ok, 1500 * n * n)).then(() => get(n + 1)); }); })(1).then(b => { stats.bytes += b.byteLength; return new Promise((ok, no) => l.parse(b, '', ok, no)); })).then(g => {
      const person = a.info.kind === 'person', seen = new Map(); a.scene = g.scene; a.clips = {}; for (const c of g.animations) a.clips[c.name] = c;
      g.scene.traverse(o => { if (!o.isMesh) return; const m = o.material; if (!seen.has(m)) { const ex = m.userData.gltfExtensions?.KHR_materials_emissive_strength; if (ex) m.emissiveIntensity = Math.min(3, ex.emissiveStrength ?? 1); seen.set(m, surface(m, person, m.alphaTest > 0, m.name || '')); } o.frustumCulled = false; o.userData.baked = true; if (/^sigil$/.test(m.name || '')) o.visible = false; }); // marks of light need the viewer
      if (id === 'mittencub') for (const m of seen.values()) m.aoMapIntensity = .4; // its baked shadows are too dark on the cheek
      if (id === 'stalagbat') g.scene.traverse(o => { if (!o.isSkinnedMesh) return; const { position: P, skinIndex: J, skinWeight: W } = o.geometry.attributes, r = o.skeleton.bones.findIndex(b => b.name === 'root'), beam = i => ['X', 'Y', 'Z', 'W'].reduce((s, c) => s + W['get' + c](i) * (J['get' + c](i) === r ? 1 : -1), 0) > 0;
        let k = 0; while (k < P.count && beam(k)) k++; for (let i = 0; i < P.count && k < P.count; i++) if (beam(i)) { P.setXYZ(i, P.getX(k), P.getY(k), P.getZ(k)); J.setXYZW(i, J.getX(k), J.getY(k), J.getZ(k), J.getW(k)); W.setXYZW(i, W.getX(k), W.getY(k), W.getZ(k), W.getW(k)); } }); // the rock beam it hangs from belongs to the studio set, not to the fight
      const mix = new T.AnimationMixer(g.scene); if (a.clips.Idle) { mix.clipAction(a.clips.Idle).play(); mix.update(.001); }
      const pts = outline(g.scene, 260), b = new T.Box3().setFromPoints(pts), v = b.getSize(new V()), c = b.getCenter(new V());
      a.sunk = b.min.y < -.07 * v.y; const top = b.max.y, low = a.sunk ? 0 : Math.min(b.min.y, 0), lift = !a.sunk && b.min.y > 0 ? Math.min(b.min.y, .22 * v.y) : 0; // hovering ones keep a little air under them; what stands in water or earth is cut at the ground
      v.y = top - (lift ? b.min.y - lift : low);
      a.scale = person ? 1.45 / 1.98 : 1 / Math.max(v.y, v.x / 1.38, v.z / 1.38, .01); a.shift = new V(person ? 0 : -c.x * a.scale, -(lift ? b.min.y - lift : low) * a.scale, person ? 0 : -c.z * a.scale); a.size = v.multiplyScalar(a.scale);
      a.hull = pts.filter(p => !a.sunk || p.y >= 0).map(p => p.multiplyScalar(a.scale).add(a.shift)); if (a.sunk || /^(wormapple|frostoat)$/.test(id)) for (const m of seen.values()) m.userData.u.uFloor.value = .004;
      mix.stopAllAction(); mix.uncacheRoot(g.scene); stats.loaded++; a.ready = true; a.born = performance.now(); if (bank.get(id) === a) { bank.delete(id); bank.set(id, a); } prune(); return a;
    }).catch(e => { stats.failed.push(id + ': ' + e.message); if (bank.get(id) === a) bank.delete(id); /* asked for again next time */ console.warn('model', id, e); throw e; });
    a.promise.catch(() => {}); return a.promise;
  }
  function prune() { // forget models nobody shows, oldest first; one that has just arrived is about to be shown
    const S = CC.state, mine = [S?.look || 'player-a', S?.party?.[CC.firstHealthy()]?.id]; // never the player and the creature that follows: every new place needs them again
    let n = 0; for (const a of bank.values()) if (a.ready && !a.used) n++;
    for (const [id, a] of bank) { if (n <= KEEP) break; if (!a.ready || a.used > 0 || performance.now() - a.born < 8000 || mine.includes(id)) continue; a.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); const m = o.material; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) m[k]?.dispose(); m.dispose(); } }); bank.delete(id); n--; }
  }
  D3.preload = ids => Promise.all([...new Set(ids)].filter(i => i && TABLE[ALIAS[i] || i]).map(i => load(i).catch(() => null)));

  // ---------- fire and sparks: soft points that rise from the bones ----------
  const PV = 'attribute float size;attribute vec4 tone;varying vec4 vT;uniform float uH;void main(){vT=tone;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(size*length(modelViewMatrix[0].xyz)*projectionMatrix[1][1]*uH*.5/gl_Position.w,0.,220.);}';
  const PF = 'varying vec4 vT;void main(){vec2 q=gl_PointCoord*2.-1.;float d=length(q*vec2(1.25,1.));float a=smoothstep(1.,.15,d)*vT.a;if(a<.01)discard;gl_FragColor=vec4(vT.rgb*a,a*.62);}';
  const vp = new T.Vector4(), wp = new V(), hot = new T.Color(), cool = new T.Color();
  function blaze(outer, root, list, k, hue = 0) { // k = size of the figure
    const S = list.map(e => ({ e, bone: root.getObjectByName(e.b), n: e.f ? 15 : Math.max(2, Math.round(e.r * .8)), c: e.c.map(x => new T.Color(x).offsetHSL(hue / 360, 0, 0)) })).filter(x => x.bone), N = S.reduce((s, x) => s + x.n, 0); if (!N) return null;
    const g = new T.BufferGeometry(), P = new Float32Array(N * 3), Z = new Float32Array(N), C = new Float32Array(N * 4), at = (a, n) => { const b = new T.BufferAttribute(a, n); b.setUsage(T.DynamicDrawUsage); return b; };
    g.setAttribute('position', at(P, 3)); g.setAttribute('size', at(Z, 1)); g.setAttribute('tone', at(C, 4));
    const m = new T.ShaderMaterial({ uniforms: { uH: { value: 600 } }, vertexShader: PV, fragmentShader: PF, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor }), o = new T.Points(g, m);
    o.frustumCulled = false; o.renderOrder = 5; o.userData.baked = true; o.onBeforeRender = r => { r.getCurrentViewport(vp); m.uniforms.uH.value = vp.w; m.uniformsNeedUpdate = true; }; outer.add(o);
    const Q = []; let i = 0; for (const s of S) for (let j = 0; j < s.n; j++, i++) Q.push({ s, i, t: j / s.n, life: s.e.f ? .55 + .35 * hash(i) : 1.1 + .8 * hash(i), x: 0, y: 0, z: 0, u: 0, v: 0, w: 0, born: false });
    return { free() { g.dispose(); m.dispose(); }, step(dt, time) {
      outer.updateWorldMatrix(true, true);
      for (const q of Q) { q.t += dt / q.life; const f = q.s.e.f, sz = f ? q.s.e.s * k : .05;
        if (q.t >= 1 || !q.born) { if (q.born) q.t %= 1; q.born = true; wp.set(...q.s.e.o).applyMatrix4(q.s.bone.matrixWorld); outer.worldToLocal(wp); const a = Math.random() * 6.28, r = (f ? .42 * sz : .13) * Math.sqrt(Math.random()); q.x = wp.x + Math.cos(a) * r; q.y = wp.y + (f ? 0 : (Math.random() - .3) * .16); q.z = wp.z + Math.sin(a) * r; q.u = (Math.random() - .5) * .1; q.w = (Math.random() - .5) * .1; q.v = f ? sz * (2.3 + 1.3 * Math.random()) : .06 + .12 * Math.random(); }
        const t = q.t, x = q.i * 3, y = q.i * 4; P[x] = q.x + q.u * t + .02 * Math.sin(time * 5 + q.i) * t; P[x + 1] = q.y + q.v * t * (f ? 1 : q.life); P[x + 2] = q.z + q.w * t;
        if (f) { Z[q.i] = sz * (1.05 * (1 - t) * (.6 + .4 * Math.min(1, t * 5)) + .14); hot.copy(q.s.c[q.s.c.length - 1]).lerp(cool.copy(q.s.c[0]), t); C[y] = hot.r; C[y + 1] = hot.g; C[y + 2] = hot.b; C[y + 3] = Math.min(1, t * 7) * (1 - t * t); }
        else { Z[q.i] = .045 * (.5 + .5 * Math.sin(time * 9 + q.i * 2)) + .012; const c = q.s.c[0]; C[y] = c.r; C[y + 1] = c.g; C[y + 2] = c.b; C[y + 3] = Math.sin(Math.PI * t); } }
      g.attributes.position.needsUpdate = g.attributes.size.needsUpdate = g.attributes.tone.needsUpdate = true; } };
  }
  const hash = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };

  // ---------- one figure on the stage ----------
  function fill(outer, a, shiny) {
    const root = T.SkeletonUtils.clone(a.scene), hold = new T.Group(), skel = new Map(), meshes = [];
    root.traverse(o => { if (!o.isMesh) return; o.userData.baked = true; o.frustumCulled = false; meshes.push(o); if (o.isSkinnedMesh) { const k = o.skeleton.bones[0]?.uuid + o.skeleton.bones.length, s = skel.get(k); if (s && s.boneInverses.every((x, i) => x.equals(o.skeleton.boneInverses[i]))) o.bind(s, o.bindMatrix); else skel.set(k, o.skeleton); } });
    hold.add(root); hold.scale.setScalar(a.scale); hold.position.copy(a.shift); outer.add(hold); a.used++;
    const fire = a.info.fx && blaze(outer, root, a.info.fx, a.scale, shiny ? window.CC?.shinyHue?.(a.id) || 120 : 0);
    const mix = new T.AnimationMixer(root), act = {}, I = a.info, get = n => a.clips[n] && (act[n] || (act[n] = mix.clipAction(a.clips[n])));
    let cur = null, once = null, last = null, px = null, pz = null, pace = 1;
    const go = (n, fade, loop) => { const x = get(n); if (!x || x === cur && loop) return x; x.reset(); x.enabled = true; x.setLoop(loop ? T.LoopRepeat : T.LoopOnce, Infinity); x.clampWhenFinished = !loop; x.timeScale = 1; x.setEffectiveWeight(1); x.play(); if (cur && cur !== x) x.crossFadeFrom(cur, fade, false); cur = x; return x; };
    const M = outer.userData; M.model = a; M.size = a.size.clone(); M.hull = a.hull; M.version = (M.version || 0) + 1; M.meshes = meshes;
    if (shiny) { const h = ((window.CC?.shinyHue?.(a.id) || 120) / 180) * Math.PI; own(outer); for (const o of meshes) if (!/^(eye|iris|cornea)/.test(o.material.name)) o.material.userData.u.uHue.value = h; }
    M.cue = (what, o = {}) => { const n = what === 'move' ? I.move : what === 'extra' ? I.more?.[0] || (a.clips.Happy ? 'Happy' : I.move) : what === 'hit' ? 'Hit' : what === 'happy' ? (a.clips.Happy ? 'Happy' : a.clips.Celebrate ? 'Celebrate' : I.more?.[0] || I.move) : what === 'throw' ? 'Throw' : what === 'talk' ? 'Talk' : what === 'wave' ? 'Wave' : what;
      if (!a.clips[n] || once && once.n === n && what !== 'hit') return 0; const x = go(n, o.fade ?? .14, false), d = a.clips[n].duration, rate = o.fit ? clamp(d / o.fit, .7, 2.6) : o.rate || 1; x.timeScale = rate; if (o.from) x.time = o.from; once = { n, x, end: (d - (o.from || 0)) / rate - .22 }; return d / rate; };
    M.tick = (t, walk = 0, thr = 0) => {
      let dt = last === null ? 0 : t - last; last = t; if (!(dt > 0 && dt < .25)) dt = dt > .25 ? .016 : 0;
      if (thr > 0 && (!once || once.n !== 'Throw')) M.cue('throw', { rate: 1.35, from: .12 });
      if (once) { once.end -= dt; if (once.end <= 0 || walk && once.n !== 'Throw') once = null; }
      if (!once) { const n = walk ? (walk > 1 && I.run ? I.run : I.walk) : 'Idle', x = go(a.clips[n] ? n : 'Idle', walk ? .13 : .22, true); if (walk && x) { const p = outer.parent; if (p && dt > 0) { const X = p.position.x, Z = p.position.z; if (px !== null) { const v = Math.hypot(X - px, Z - pz) / dt; if (v < 12) pace += (v - pace) * Math.min(1, dt * 9); } px = X; pz = Z; } const s = I.speed?.[n]; x.timeScale = s ? clamp(pace / (s * a.scale * outer.scale.x || 1), .75, 2.5) : 1.2; } else { px = null; if (x) x.timeScale = 1; } }
      mix.update(dt); if (fire) fire.step(dt, t); };
    M.free = () => { if (!M.model) return; mix.stopAllAction(); mix.uncacheRoot(root); fire?.free(); a.used--; M.model = null; for (const s of skel.values()) s.dispose(); for (const o of meshes) if (o.material.userData.own) o.material.dispose(); };
    M.tick(0); last = null;
  }
  function own(outer) { if (outer.userData.owned) return; outer.userData.owned = true; const map = new Map(); for (const o of outer.userData.meshes || []) { if (!map.has(o.material)) map.set(o.material, twin(o.material)); o.material = map.get(o.material); } }

  function stage(id, shiny, person, stand) {
    const key = ALIAS[id] || id, outer = new T.Group(); outer.name = key; outer.userData.c3d = true; let a = bank.get(key);
    if (a?.ready) { bank.delete(key); bank.set(key, a); fill(outer, a, shiny); return outer; }
    const doll = stand(); outer.add(doll); const M = outer.userData; M.size = person ? new V(.8, 1.45, .6) : doll.userData.size; M.doll = doll; M.version = 0; M.cue = () => 0; M.tick = (t, w, k) => doll.userData.tick?.(t, w, k);
    load(key).then(a => { if (M.gone) return; outer.remove(doll); old.dispose(doll); M.doll = null; fill(outer, a, shiny); if (M.paint) D3.flash(outer, ...M.paint); }, () => {}); return outer;
  }
  D3.creature = (id, shiny = false) => TABLE[id] ? stage(id, shiny, false, () => old.creature(id, shiny)) : old.creature(id, shiny);
  D3.person = id => TABLE[ALIAS[id] || id || 'player-a'] ? stage(id || 'player-a', false, true, () => old.person(id)) : old.person(id);
  D3.flash = function (root, c, k = 1) {
    const M = root?.userData; if (!M?.c3d) return old.flash(root, c, k); M.paint = c == null ? null : [c, k]; if (M.doll) return old.flash(M.doll, c, k); if (!M.model || c == null && !M.owned) return;
    own(outer_(root)); for (const o of M.meshes) { const u = o.material.userData.u; u.uAmount.value = c == null ? 0 : k; if (c != null) u.uTint.value.set(c); } };
  const outer_ = r => r;
  D3.dispose = function (root) { // shared shapes and pictures stay in the bank
    const mine = []; root?.traverse(o => { if (o.userData.c3d) mine.push(o); }); for (const o of mine) { const M = o.userData; M.gone = true; if (M.free) M.free(); if (M.doll) old.dispose(M.doll); o.parent?.remove(o); while (o.children.length) o.remove(o.children[0]); }
    prune(); return old.dispose(root); };

  // ---------- fetch ahead: the party, the people and the wild creatures of a place ----------
  D3.preloadMap = function (w) { const m = w.map, L = [CC.state?.look || 'player-a', ...(CC.state?.party || []).map(x => x.id)];
    for (const n of w.npcs || []) L.push(n.creature || n.art || n.sheet || n.look); const near = D3.preload(L);
    near.then(() => { const wild = D3.wildOf?.(m) || []; let i = 0; (function next() { if (i < wild.length && i < 10) D3.preload([wild[i++]]).then(() => setTimeout(next, 120)); })(); }); return near; };
})(window.THREE);
