// One Trip, Guaranteed — game shell: boot, job setup, screens, main loop.
import { THREE, RAPIER } from './lib.js';
import { Cargo, SUBSTEP } from './cargo.js';
import { buildTruckMesh } from './truck.js';
import { buildRoute } from './route.js';
import { Town, makeSky } from './world.js';
import { LoadPhase } from './loading.js';
import { DrivePhase } from './drive.js';
import { JOBS, UPGRADES } from './jobs.js';
import { ITEMS } from './items.js';
import { UI } from './ui.js';
import { Audio } from './audio.js';
import { money, fmtTime, mulberry32, clamp } from './util.js';

const SAVE_KEY = 'one-trip-guaranteed-v1';
const G0 = { x: 0, y: -9.81, z: 0 };
const BASE_STRAPS = 3;
const freshSave = () => ({ v: 1, job: 0, money: 0, up: { straps: 0, shocks: 0, stakes: 0, liner: 0, blankets: 0, hd: 0 }, history: [], finished: false });

class Game {
  constructor() {
    this.keys = new Set();
    this.touch = { left: false, right: false, gas: false, brake: false };
    this.state = 'boot';
    this.paused = false;
    this.driving = false;
    this.acc = 0; this.last = 0; this.titleT = 0;
    this.save = this.loadSave();
    this.rng = mulberry32(1234);
  }

  loadSave() {
    try {
      const s = JSON.parse(localStorage.getItem(SAVE_KEY));
      if (s && s.v === 1) return { ...freshSave(), ...s, up: { ...freshSave().up, ...s.up } };
    } catch (e) { /* storage unavailable */ }
    return freshSave();
  }
  persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (e) { /* ignore */ } }
  strapTotal() { return BASE_STRAPS + this.save.up.straps; }

  async init() {
    await RAPIER.init();
    const canvas = document.getElementById('c');
    const coarse = matchMedia('(pointer: coarse)').matches;
    if (coarse) document.body.classList.add('touch');
    window.addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.1, 1600);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x6b7a55, 1.2);
    this.sun = new THREE.DirectionalLight(0xffffff, 2.2);
    this.sun.castShadow = true;
    const sc = this.sun.shadow.camera;
    sc.left = -17; sc.right = 17; sc.top = 17; sc.bottom = -17; sc.near = 1; sc.far = 120;
    this.sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.truck = buildTruckMesh();
    this.scene.add(this.truck.root);
    this.ui = new UI();
    this.audio = new Audio();
    this.load = new LoadPhase(this);
    this.drive = new DrivePhase(this);
    this.bind();
    this.resize();
    this.setupJob(Math.min(this.save.job, JOBS.length - 1));
    document.getElementById('boot').remove();
    this.showTitle();
    requestAnimationFrame((t) => this.frame(t));
  }

  resize() {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 64 : 50;
    this.camera.updateProjectionMatrix();
  }

  bind() {
    const $ = (id) => document.getElementById(id);
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('keydown', (e) => {
      this.audio.unlock();
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (e.code === 'Escape' && this.paused) { this.resume(); return; }
      if (this.ui.isOpen) return;
      if (e.repeat) return;
      if (this.state === 'load') {
        if (e.code === 'Escape' && !this.load.held && this.load.mode !== 'strap') this.pause(); else this.load.key(e.code, e.shiftKey);
      } else if (this.state === 'drive') {
        this.keys.add(e.code);
        if (e.code === 'KeyC') this.drive.camMode = (this.drive.camMode + 1) % 3;
        if (e.code === 'Escape') this.pause();
      }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); for (const k in this.touch) this.touch[k] = false; });
    window.addEventListener('pointerdown', () => this.audio.unlock(), true);
    $('btn-mute').addEventListener('click', () => { this.audio.setMuted(!this.audio.muted); $('btn-mute').classList.toggle('off', this.audio.muted); });
    $('btn-menu').addEventListener('click', () => { if (this.state === 'load' || this.state === 'drive') this.pause(); });
    $('tb-move').addEventListener('click', () => this.load.setMode('move'));
    $('tb-strap').addEventListener('click', () => this.load.setMode(this.load.mode === 'strap' ? 'move' : 'strap'));
    $('tb-gate').addEventListener('click', () => this.load.toggleTailgate());
    $('tb-drop').addEventListener('click', () => this.load.drop());
    $('tb-ready').addEventListener('click', () => this.depart());
    document.querySelectorAll('[data-rot]').forEach((b) => b.addEventListener('click', () => this.load.rotate(b.dataset.rot)));
    document.querySelectorAll('[data-strap]').forEach((b) => b.addEventListener('click', () => this.load.strapAction(b.dataset.strap)));
    document.querySelectorAll('[data-touch]').forEach((b) => {
      const set = (v) => (e) => { e.preventDefault(); this.touch[b.dataset.touch] = v; b.classList.toggle('down', v); };
      b.addEventListener('pointerdown', set(true));
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, set(false));
    });
  }

  // ---------------------------------------------------------- job setup

  setupJob(idx) {
    const up = this.save.up, job = JOBS[idx];
    this.jobIdx = idx; this.job = job;
    if (this.driving) this.drive.end();
    this.driving = false;
    this.load.active = false;
    for (const it of this.allItems || []) { if (it.mesh.parent) it.mesh.parent.remove(it.mesh); }
    this.truck.cargoGroup.clear();
    if (this.cargo) this.cargo.dispose();
    if (this.town) { this.scene.remove(this.town.group); this.town.dispose(); }
    if (this.sky) { this.scene.remove(this.sky); this.sky.geometry.dispose(); }
    this.allItems = []; this.lostItems = []; this.leftItems = [];
    this.rng = mulberry32(job.seed * 31 + 7);

    this.route = buildRoute(job.route, job.seed, job.rough);
    this.town = new Town(this.route, job.theme, job.seed);
    this.scene.add(this.town.group);
    const th = this.town.theme;
    this.sky = makeSky(th);
    this.scene.add(this.sky);
    this.scene.fog = new THREE.Fog(th.horizon, 110, 520);
    this.hemi.color.set(th.top).lerp(new THREE.Color('#ffffff'), 0.6);
    this.hemi.groundColor.set(th.grass).multiplyScalar(0.7);
    this.hemi.intensity = th.amb;
    this.sun.color.set(th.sun); this.sun.intensity = th.sunI;
    this.sunDir = new THREE.Vector3(...th.dir).normalize();

    this.cargo = new Cargo();
    this.cargo.setTruck({ wallExtra: up.stakes ? 0.4 : 0, tailgateDown: false, floorFriction: up.liner ? 0.95 : 0.55 });
    this.cargo.strapMax = up.hd ? 4800 : 2400;
    this.cargo.padding = up.blankets ? 0.67 : 1;
    this.cargo.onDamage = (it, dmg) => this.onDamage(it, dmg);
    this.cargo.onSnap = (st) => {
      if (st.mesh && st.mesh.parent) st.mesh.parent.remove(st.mesh);
      this.ui.feed('A strap snapped!', 'bad'); this.audio.play('snap');
    };
    this.truck.stakes.visible = !!up.stakes;
    this.truck.gateUp.visible = true; this.truck.gateDown.visible = false;
    this.drive.park();
    this.placeClient();
    this.ui.setTop(`Job ${idx + 1}/${JOBS.length} · ${job.title}`, this.save.money);
    this.ui.clearFeed();
  }

  placeClient() {
    const g = new THREE.Group();
    const mat = (c) => new THREE.MeshLambertMaterial({ color: c });
    const cols = ['#c8553d', '#3f6fb5', '#7d5a8f', '#d99a2b', '#4f8f6a'];
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.75, 8), mat(cols[this.jobIdx % cols.length])); body.position.y = 1.05;
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.7, 0.2), mat('#3b4250')); legs.position.y = 0.35;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), mat('#e8b796')); head.position.y = 1.6;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.55, 0.09), mat('#e8b796')); arm.geometry.translate(0, 0.27, 0); arm.position.set(0.26, 1.3, 0);
    g.add(body, legs, head, arm);
    for (const m of g.children) m.castShadow = true;
    const p = new THREE.Vector3(3.9, -0.9, 6.6);
    this.truck.root.localToWorld(p);
    g.position.copy(p);
    g.rotation.y = this.truck.root.rotation.y + Math.PI * 0.75;
    this.client = { g, arm };
    this.town.group.add(g);
  }

  onDamage(it, dmg) {
    if (this.driving) { this.drive.onDamage(it, dmg); return; }
    // While loading: warn each time an item loses another tenth of its condition.
    const tier = Math.ceil(it.hp * 10 - 1e-6);
    if (tier < (it.warnTier ?? 10)) {
      it.warnTier = tier;
      this.audio.play(it.stats.tag === 'FRAGILE' ? 'glass' : 'thud', 0.6);
      this.ui.toast(it.hp <= 0 ? `${it.def.name} is destroyed` : dmg < 0.02 ? `${it.def.name} is being crushed — ${Math.round(it.hp * 100)}% intact` : `Careful — ${it.def.name} is now ${Math.round(it.hp * 100)}% intact`);
    }
  }

  // ------------------------------------------------------------ screens

  showTitle() {
    this.state = 'title';
    this.ui.show(null);
    const s = this.save, started = s.job > 0 || s.history.length > 0;
    const p = this.ui.open(`
      <div class="kicker">A physics sandbox about bad promises</div>
      <h1>One Trip,<br>Guaranteed<sup>*</sup></h1>
      <p>You have one pickup truck, a few ratchet straps, questionable suspension, and a client who keeps bringing out more furniture.</p>
      <p>Stack it. Strap it. Drive it across town. <b>Your paycheck depends on what survives.</b></p>
      <div class="btns">
        ${started && !s.finished ? `<button class="btn primary" id="b-cont">Continue · job ${s.job + 1}</button><button class="btn" id="b-new">New career</button>` : `<button class="btn primary" id="b-new">Start career</button>`}
        ${s.finished ? '<button class="btn" id="b-pick">Replay a job</button>' : ''}
        <button class="btn" id="b-help">How to play</button>
      </div>
      <p class="fine">*Not a guarantee. About 20 minutes, five jobs. Sound on recommended.</p>`, { clear: true });
    this.ui.on('#b-cont', () => this.showBrief());
    this.ui.on('#b-new', () => { this.save = freshSave(); this.persist(); this.setupJob(0); this.showBrief(); });
    this.ui.on('#b-help', () => this.showHelp(() => this.showTitle()));
    this.ui.on('#b-pick', () => this.showPick());
    void p;
  }

  showPick() {
    this.ui.open(`<h2>Replay a job</h2><p>Your truck keeps every upgrade you bought.</p>
      <div class="shop">${JOBS.map((j, i) => `<div class="row"><div><b>${i + 1}. ${j.title}</b><span>${j.client} · fee ${money(j.fee)}</span></div><button class="btn" data-j="${i}">Go</button></div>`).join('')}</div>
      <div class="btns"><button class="btn" id="b-back">Back</button></div>`, { clear: true });
    this.ui.panel.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => { this.setupJob(+b.dataset.j); this.showBrief(); }));
    this.ui.on('#b-back', () => this.showTitle());
  }

  showHelp(back) {
    this.ui.open(`<h2>How to play</h2>
      <p><b>1 · Load.</b> Drag furniture from the curb into the truck. It lands wherever it would rest, so stack freely. Heavy things low, fragile things somewhere soft.</p>
      <div class="help">
        <kbd>Drag</kbd><span>carry an item (or click it, move, click again)</span>
        <kbd>Q</kbd> <span>/ <kbd>E</kbd> turn · <kbd>R</kbd> tip on its side · <kbd>F</kbd> roll</span>
        <kbd>Drag empty space</kbd><span>look around · scroll or pinch to zoom</span>
        <kbd>T</kbd><span>strap mode: click two yellow anchors to run a strap over the load</span>
        <kbd>G</kbd><span>drop or raise the tailgate</span>
      </div>
      <p><b>2 · Strap.</b> A strap only helps if it presses on something. Select a strap to tighten it. Too tight crushes fragile things; too loose does nothing.</p>
      <p><b>3 · Drive.</b></p>
      <div class="help">
        <kbd>W</kbd> <span>/ <kbd>↑</kbd> gas · <kbd>S</kbd> / <kbd>↓</kbd> brake (hold longer = harder) · <kbd>Space</kbd> emergency stop</span>
        <kbd>A</kbd> <span>/ <kbd>D</kbd> or <kbd>←</kbd> <kbd>→</kbd> change lanes · <kbd>C</kbd> camera</span>
      </div>
      <p>The dot on the g-meter shows which way your load is being thrown. Slow down for corners, bumps and potholes, stop for red lights and trains, and come to a halt in the green delivery zone.</p>
      <p><b>4 · Get paid.</b> Damage, lost items, things left on the curb and traffic fines all come out of your fee.</p>
      <div class="btns"><button class="btn primary" id="b-ok">Got it</button></div>`, { wide: true });
    this.ui.on('#b-ok', back);
  }

  showBrief() {
    const job = this.job, r = this.route;
    this.state = 'brief';
    this.ui.show(null);
    this.ui.setTop(`Job ${this.jobIdx + 1}/${JOBS.length} · ${job.title}`, this.save.money);
    const count = job.waves.flat().length;
    const kinds = new Set(r.feats.map((f) => f.type));
    const haz = [['turn', 'Sharp turns'], ['pothole', 'Potholes'], ['bump', 'Speed bumps'], ['light', 'Traffic lights'], ['rail', 'Railroad'], ['cobble', 'Cobblestones'], ['hill', 'Steep hill'], ['van', 'Blocked lane'], ['cart', 'Surprises']]
      .filter(([k]) => kinds.has(k)).map(([, n]) => `<span class="chip warn">${n}</span>`).join('');
    this.ui.open(`
      <div class="kicker">Job ${this.jobIdx + 1} of ${JOBS.length} · work order</div>
      <h2>${job.title}</h2>
      <p>${job.blurb}</p>
      <p class="quote">${job.quote}<br>— ${job.client}</p>
      <div class="facts">
        <div class="fact"><span>Fee</span><b>${money(job.fee)}</b></div>
        <div class="fact"><span>Items (so far)</span><b>${count}</b></div>
        <div class="fact"><span>Straps</span><b>${this.strapTotal()}</b></div>
        <div class="fact"><span>Route</span><b>${Math.round(r.len)} m</b></div>
        <div class="fact"><span>Due in</span><b>${fmtTime(r.par)}</b></div>
      </div>
      <div class="chips">${haz}</div>
      <div class="btns"><button class="btn primary" id="b-go">Start loading</button><button class="btn" id="b-help">How to play</button></div>`, { clear: true });
    this.ui.on('#b-go', () => this.startLoad());
    this.ui.on('#b-help', () => this.showHelp(() => this.showBrief()));
  }

  startLoad() {
    this.ui.close();
    this.state = 'load';
    this.ui.show('load');
    this.load.begin(this.job);
  }

  depart() {
    if (this.state !== 'load' || !this.load.tryDepart()) return;
    const left = this.load.leftBehind();
    if (!left.length) { this.startDrive(); return; }
    const cost = left.reduce((s, i) => s + i.value, 0);
    this.paused = true;
    this.ui.open(`<h2>Leave it behind?</h2>
      <p>${left.length} item${left.length > 1 ? 's are' : ' is'} still on the curb: ${left.map((i) => i.def.name).join(', ')}.</p>
      <p>You guaranteed one trip. Anything left behind is charged just like something you lost on the road — <b>${money(cost)}</b> in total.</p>
      <div class="btns"><button class="btn primary" id="b-back">Keep loading</button><button class="btn" id="b-go">Drive anyway</button></div>`);
    this.ui.on('#b-back', () => { this.paused = false; this.ui.close(); });
    this.ui.on('#b-go', () => { this.paused = false; this.ui.close(); this.startDrive(); });
  }

  startDrive() {
    const cargo = this.cargo;
    this.load.end();
    for (const it of [...cargo.items]) {
      if (it.onTruck) { it.aboard = true; continue; }
      cargo.detachItem(it);
      this.scene.attach(it.mesh);
      it.state = 'left';
      this.leftItems.push(it);
    }
    this.aboardCount = cargo.items.length;
    this.drive.begin();
    this.driving = true;
    this.state = 'drive';
    this.keys.clear();
    this.ui.show('drive');
    this.audio.play('start');
    this.ui.feed(`Deliver to the green zone. Due in ${fmtTime(this.route.par)}.`, 'good');
    if (this.jobIdx === 0) this.ui.feed(document.body.classList.contains('touch') ? 'Hold Gas to go. Brake early. Arrows change lanes.' : 'W or ↑ gas · S or ↓ brake · A / D change lanes', '');
    if (this.client) this.waveT = 2.5;
  }

  pause() {
    if (this.paused) return;
    this.paused = true;
    this.audio.engineOff();
    this.ui.open(`<h2>Paused</h2><p>${this.job.title} — ${this.state === 'load' ? 'loading' : 'on the road'}.</p>
      <div class="btns"><button class="btn primary" id="b-res">Resume</button><button class="btn" id="b-help">How to play</button>
      <button class="btn" id="b-redo">Restart job</button><button class="btn" id="b-quit">Quit to title</button></div>`);
    this.ui.on('#b-res', () => this.resume());
    this.ui.on('#b-help', () => this.showHelp(() => { this.paused = false; this.pause(); }));
    this.ui.on('#b-redo', () => { this.paused = false; this.setupJob(this.jobIdx); this.showBrief(); });
    this.ui.on('#b-quit', () => { this.paused = false; this.setupJob(this.jobIdx); this.showTitle(); });
  }
  resume() { this.paused = false; this.ui.close(); this.keys.clear(); }

  // ------------------------------------------------------------ results

  tally() {
    const job = this.job, d = this.drive, rows = [];
    let ded = 0, totalValue = 0, dmgValue = 0;
    for (const it of this.allItems) totalValue += it.value;
    for (const it of this.cargo.items) {
      if (it.hp >= 0.995) continue;
      const c = it.value * (1 - it.hp);
      dmgValue += c;
      rows.push([`${it.def.name} <small>${it.hp <= 0 ? 'destroyed' : Math.round((1 - it.hp) * 100) + '% damaged'}</small>`, -c]);
    }
    for (const it of this.lostItems) { rows.push([`${it.def.name} <small>lost on the road</small>`, -it.value]); dmgValue += it.value; }
    for (const it of this.leftItems) rows.push([`${it.def.name} <small>left on the curb</small>`, -it.value]);
    for (const f of d.fines) rows.push([f.why, -f.amount]);
    if (d.rolled) rows.push(['Tow truck and roadside cleanup', -250]);
    const late = d.time - this.route.par;
    const clean = !d.rolled && !this.lostItems.length && !this.leftItems.length;
    if (!d.rolled) {
      if (late <= 0) rows.push([`On time <small>${fmtTime(d.time)} of ${fmtTime(this.route.par)}</small>`, job.fee * 0.1]);
      else rows.push([`Late by ${fmtTime(late)}`, -Math.min(job.fee * 0.2, (late / 3) * job.fee * 0.01)]);
    }
    if (clean && dmgValue < totalValue * 0.02) rows.push(['Tip: “not a scratch!”', job.fee * 0.2]);
    for (const r of rows) { r[1] = Math.round(r[1]); ded += r[1]; }
    const net = job.fee + ded;
    const stars = net >= job.fee * 1.05 ? 3 : net >= job.fee * 0.7 ? 2 : net > 0 ? 1 : 0;
    return { rows, net, stars, delivered: this.cargo.items.length, total: this.allItems.length };
  }

  showResults() {
    const job = this.job, t = this.tally();
    this.state = 'results';
    this.ui.show(null);
    this.audio.engineOff();
    this.audio.play(t.stars >= 2 ? 'cash' : 'sad');
    this.result = t;
    const stamp = t.stars === 3 ? ['good', 'Paid in full'] : t.stars === 2 ? ['good', 'Paid'] : t.stars === 1 ? ['mid', 'Paid, barely'] : ['bad', 'You owe us'];
    const verdict = this.drive.rolled ? '“You rolled. The truck. With my things in it.”'
      : t.stars === 3 ? '“One trip! I honestly didn’t think you could do it.”'
        : t.stars === 2 ? '“Most of it made it. I’ll take most of it.”'
          : t.stars === 1 ? '“I’m deducting this. All of this.”' : '“My lawyer will be in touch about the guarantee.”';
    const last = this.jobIdx === JOBS.length - 1;
    this.ui.open(`
      <div class="stamp ${stamp[0]}">${stamp[1]}</div>
      <div class="kicker">Invoice · ${job.client}</div>
      <h2>${job.title}</h2>
      <div class="stars">${'★'.repeat(t.stars)}<i>${'★'.repeat(3 - t.stars)}</i></div>
      <p class="quote">${verdict}</p>
      <table class="inv">
        <tr><td>Moving fee <small>${t.delivered} of ${t.total} items delivered</small></td><td>${money(job.fee)}</td></tr>
        ${t.rows.map((r) => `<tr class="${r[1] < 0 ? 'neg' : 'pos'}"><td>${r[0]}</td><td>${r[1] > 0 ? '+' : ''}${money(r[1])}</td></tr>`).join('')}
        <tr class="total"><td>Paycheck</td><td>${money(t.net)}</td></tr>
      </table>
      <div class="btns"><button class="btn primary" id="b-take">${t.net >= 0 ? 'Take the money' : 'Pay up'}${last ? '' : ' · next job'}</button><button class="btn" id="b-redo">Redo this job</button></div>`, { wide: true });
    this.ui.on('#b-take', () => this.acceptResult());
    this.ui.on('#b-redo', () => { this.setupJob(this.jobIdx); this.showBrief(); });
  }

  acceptResult() {
    const s = this.save, t = this.result;
    s.money = Math.max(0, s.money + t.net);
    s.history[this.jobIdx] = { net: t.net, stars: t.stars };
    if (this.jobIdx >= JOBS.length - 1) { s.finished = true; this.persist(); this.showEnding(); return; }
    if (!s.finished) s.job = Math.max(s.job, this.jobIdx + 1);
    this.persist();
    this.setupJob(this.jobIdx + 1);
    this.showShop();
  }

  showShop() {
    this.state = 'shop';
    const s = this.save;
    this.ui.setTop(`Job ${this.jobIdx + 1}/${JOBS.length} · ${this.job.title}`, s.money);
    const rows = UPGRADES.map((u) => {
      const n = s.up[u.id] || 0, maxed = n >= u.max, price = u.price(n);
      return `<div class="row ${maxed ? 'owned' : ''}"><div><b>${u.name}${u.max > 1 ? ` <small>(${n}/${u.max})</small>` : ''}</b><span>${u.desc}</span></div>
        <button class="btn" data-up="${u.id}" ${maxed || price > s.money ? 'disabled' : ''}>${maxed ? 'Owned' : money(price)}</button></div>`;
    }).join('');
    this.ui.open(`<div class="kicker">Between jobs · Earl’s Truck Parts</div><h2>Spend it or save it</h2>
      <p>In the bank: <b>${money(s.money)}</b>. Next up: <b>${this.job.title}</b>.</p>
      <div class="shop">${rows}</div>
      <div class="btns"><button class="btn primary" id="b-next">See the next job</button></div>`, { clear: true });
    this.ui.panel.querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => {
      const u = UPGRADES.find((x) => x.id === b.dataset.up), n = s.up[u.id] || 0, price = u.price(n);
      if (n >= u.max || price > s.money) return;
      s.money -= price; s.up[u.id] = n + 1;
      this.persist(); this.audio.play('cash');
      this.setupJob(this.jobIdx);
      this.showShop();
    }));
    this.ui.on('#b-next', () => this.showBrief());
  }

  showEnding() {
    this.state = 'end';
    const s = this.save;
    const total = s.history.reduce((a, h) => a + (h ? h.net : 0), 0), stars = s.history.reduce((a, h) => a + (h ? h.stars : 0), 0);
    const rank = stars >= 14 ? 'Legend of the Loading Dock' : stars >= 11 ? 'Actually Pretty Good At This' : stars >= 7 ? 'Technically A Professional' : stars >= 4 ? 'One Trip, Mostly' : 'Please Stop Moving Things';
    this.ui.open(`<div class="kicker">Career summary</div><h1>${rank}</h1>
      <div class="stars">${'★'.repeat(stars)}<i>${'★'.repeat(15 - stars)}</i></div>
      <table class="inv">${JOBS.map((j, i) => `<tr class="${(s.history[i]?.net ?? 0) < 0 ? 'neg' : ''}"><td>${j.title} <small>${'★'.repeat(s.history[i]?.stars ?? 0)}</small></td><td>${money(s.history[i]?.net ?? 0)}</td></tr>`).join('')}
        <tr class="total"><td>Career earnings</td><td>${money(total)}</td></tr></table>
      <p>Five moves, one truck, and a guarantee that was never legally binding. Thanks for playing.</p>
      <div class="btns"><button class="btn primary" id="b-pick">Replay a job</button><button class="btn" id="b-title">Title screen</button></div>`, { wide: true, clear: true });
    this.ui.on('#b-pick', () => this.showPick());
    this.ui.on('#b-title', () => this.showTitle());
  }

  // --------------------------------------------------------------- loop

  frame(t) {
    requestAnimationFrame((n) => this.frame(n));
    const dt = Math.min(0.05, (t - this.last) / 1000 || 0.016);
    this.last = t;
    if (!this.paused) this.update(dt);
    const tp = this.truck.root.position;
    this.sun.target.position.copy(tp);
    this.sun.position.copy(tp).addScaledVector(this.sunDir, 55);
    this.sky.position.copy(this.camera.position);
    this.renderer.render(this.scene, this.camera);
  }

  update(dt) {
    const cargo = this.cargo;
    this.acc += dt;
    let n = 0;
    while (this.acc >= SUBSTEP && n < 6) {
      cargo.step(this.driving ? this.drive.step(SUBSTEP) : G0);
      this.acc -= SUBSTEP; n++;
    }
    if (n === 6) this.acc = 0;
    cargo.frame();

    if (this.state === 'load') {
      this.load.update(dt);
      this.load.updateCamera(this.camera, dt);
    } else if (this.driving) {
      this.drive.frame(dt);
      this.drive.updateCamera(this.camera, dt);
      if (this.state === 'drive') {
        let lostV = 0, dmgV = 0;
        for (const it of this.lostItems) lostV += it.value;
        for (const it of cargo.items) dmgV += it.value * (1 - it.hp);
        this.ui.cargoStat(cargo.items.length, this.aboardCount, lostV, dmgV);
        if ((this.drive.done && this.drive.doneT > 1.4) || (this.drive.rolled && this.drive.rollT > 3.5)) this.showResults();
      }
    } else {
      // Title and menus: slow orbit around the parked truck.
      this.titleT += dt;
      const c = this.load.cam;
      c.az = 2.2 + Math.sin(this.titleT * 0.12) * 0.7; c.pol = 1.12; c.dist = 11.5;
      this.load.updateCamera(this.camera, dt);
    }
    if (this.client) {
      this.waveT = Math.max(0, (this.waveT || 0) - dt);
      const wave = this.state === 'load' ? 0.25 : 1;
      this.client.arm.rotation.z = -2.4 + Math.sin(performance.now() * 0.008) * 0.35 * wave;
    }
  }
}

const game = new Game();
window.__otg = game;
window.__ITEMS = ITEMS;
game.init().catch((err) => {
  console.error(err);
  const b = document.getElementById('boot');
  if (b) b.textContent = 'Could not start the game: ' + (err && err.message ? err.message : err);
});
void clamp;
