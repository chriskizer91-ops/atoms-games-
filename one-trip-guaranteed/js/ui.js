// DOM side of the game: HUD widgets and the paper panels.
import { el, money, fmtTime } from './util.js';

const $ = (id) => document.getElementById(id);

export class UI {
  constructor() {
    this.overlay = $('overlay'); this.panel = $('panel');
    this.speechT = null;
    this.manifestKey = '';
    this.gctx = $('gmeter').getContext('2d');
    $('manifest').addEventListener('click', () => $('manifest').classList.toggle('open'));
  }

  setTop(job, wallet) { $('jobname').textContent = job; $('wallet').textContent = money(wallet); }
  show(which) { $('load-ui').hidden = which !== 'load'; $('drive-ui').hidden = which !== 'drive'; if (which !== 'load') $('speech').hidden = true; }

  say(who, text, ms = 6500) {
    const s = $('speech');
    s.querySelector('b').textContent = who; s.querySelector('span').textContent = text;
    s.hidden = true; void s.offsetWidth; s.hidden = false;
    clearTimeout(this.speechT);
    this.speechT = setTimeout(() => { s.hidden = true; }, ms);
  }
  toast(text) {
    const t = el('div', 'toast'); t.textContent = text;
    $('toasts').appendChild(t);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => t.remove(), 3200);
  }
  feed(text, cls = '') {
    const f = el('div', 'feed ' + cls); f.textContent = text;
    $('feed').appendChild(f);
    while ($('feed').children.length > 5) $('feed').firstChild.remove();
    setTimeout(() => f.remove(), 6000);
  }
  clearFeed() { $('feed').innerHTML = ''; $('toasts').innerHTML = ''; }

  tooltip(item, x, y) {
    const t = $('tooltip');
    if (!item) { t.hidden = true; return; }
    const tag = item.stats.tag ? ` · <span class="tag">${item.stats.tag}</span>` : '';
    const hp = item.hp < 0.995 ? ` · ${Math.round(item.hp * 100)}% intact` : '';
    t.innerHTML = `<b>${item.def.name}</b>${item.mass} kg · ${money(item.value)}${tag}${hp}`;
    t.style.left = x + 'px'; t.style.top = y + 'px';
    t.hidden = false;
  }

  loadHud(d) {
    $('tb-move').classList.toggle('on', d.mode === 'move');
    $('tb-strap').classList.toggle('on', d.mode === 'strap');
    $('tb-strapcount').textContent = `${d.strapsLeft}/${d.strapTotal}`;
    $('tb-gate').textContent = 'Tailgate: ' + (d.tailgateDown ? 'down' : 'up');
    $('tb-held').hidden = !d.held;
    $('tb-sel').hidden = !d.selStrap;
    if (d.selStrap) {
      const st = d.selStrap;
      const word = st.T < 60 ? 'slack' : st.T < 200 ? 'loose' : st.T < 450 ? 'snug' : st.T < 900 ? 'tight' : 'very tight';
      $('tb-tension').textContent = `${Math.round(st.T)} N · ${word}`;
    }
    let hint;
    if (d.held) hint = `Carrying: ${d.held.def.name} — Q/E turn · R tip · F roll · click to set down · Esc to put back`;
    else if (d.mode === 'strap') hint = d.anchorSel >= 0 ? 'Now click a second anchor to run the strap over the load' : d.selStrap ? 'Tighter holds better, but too tight crushes fragile things under the strap' : 'Click two yellow anchors to run a strap between them · click a strap to select it';
    else hint = 'Drag furniture into the truck bed · drag empty space to look around · scroll to zoom';
    $('hint').textContent = hint;
    const key = d.items.map((i) => i.uid + (i.onTruck ? '1' : '0') + (i.hp < 0.995 ? Math.round(i.hp * 20) : '')).join(',');
    if (key !== this.manifestKey) {
      this.manifestKey = key;
      const on = d.items.filter((i) => i.onTruck).length;
      const rows = d.items.map((i) => `<li class="${i.onTruck ? 'on' : ''}"><span class="n">${i.def.name}</span>${i.stats.tag === 'FRAGILE' ? '<span class="t">!</span>' : ''}${i.hp < 0.995 ? `<span class="t">${Math.round(i.hp * 100)}%</span>` : ''}<span class="k">${i.mass}kg</span></li>`).join('');
      $('manifest').innerHTML = `<h3><span>On the curb</span><span>${on}/${d.items.length}</span></h3><ul>${rows}</ul><div class="sum">Loaded: ${Math.round(d.mass)} kg · <span class="t" style="color:var(--bad)">!</span> = fragile</div>`;
    }
  }

  driveHud(d) {
    $('speed').firstElementChild.textContent = Math.round(d.mph);
    $('route-fill').style.width = d.progress * 100 + '%';
    $('route-truck').style.left = d.progress * 100 + '%';
    const nh = $('next-haz');
    nh.textContent = d.inZone ? 'Delivery zone — come to a stop' : d.next ? `${d.next} · ${Math.round(d.dist / 5) * 5} m` : '';
    nh.classList.toggle('hot', d.inZone || (!!d.next && d.dist < 45));
    const late = d.time > d.par;
    $('clock').textContent = `${fmtTime(d.time)} / ${fmtTime(d.par)}`;
    $('clock').classList.toggle('late', late);
    // G-meter
    const g = this.gctx, R = 52;
    g.clearRect(0, 0, 120, 120);
    g.fillStyle = 'rgba(20,24,30,0.8)'; g.beginPath(); g.arc(60, 60, 58, 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.25)'; g.lineWidth = 2;
    g.beginPath(); g.arc(60, 60, R * 0.5, 0, 7); g.stroke();
    g.beginPath(); g.moveTo(60, 8); g.lineTo(60, 112); g.moveTo(8, 60); g.lineTo(112, 60); g.stroke();
    // The dot shows which way the load is being thrown (1 g at the rim).
    let x = -d.aLat, y = d.aLong;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    g.fillStyle = m > 0.5 ? '#e2371f' : m > 0.3 ? '#f2b21b' : '#5fd08a';
    g.beginPath(); g.arc(60 + x * R, 60 + y * R, 9, 0, 7); g.fill();
  }
  cargoStat(aboard, total, lostValue, dmgValue) {
    $('cargo-stat').innerHTML = `Aboard <b>${aboard}/${total}</b><br>Damage <b>${money(dmgValue)}</b><br>Lost <b>${money(lostValue)}</b>`;
  }

  // ------------------------------------------------------------ panels

  open(html, { wide = false, clear = false } = {}) {
    this.panel.className = wide ? 'wide' : '';
    this.overlay.className = clear ? 'clear' : '';
    this.panel.innerHTML = html;
    this.overlay.hidden = false;
    this.panel.scrollTop = 0;
    return this.panel;
  }
  close() { this.overlay.hidden = true; this.panel.innerHTML = ''; }
  get isOpen() { return !this.overlay.hidden; }
  on(sel, fn) { const b = this.panel.querySelector(sel); if (b) b.addEventListener('click', fn); return b; }
}
