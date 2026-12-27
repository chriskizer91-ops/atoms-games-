/* boot.js: fetches the game, shows how far it has come, and says what to do when it cannot start.
   window.BOOT_FILES (written by tools/build.py) lists the scripts in order with their size in bytes. A file that gets lost on the way is asked
   for again twice; the scripts then run strictly in their order. */
(function () {
  'use strict';
  // two things that iPhones and iPads on iOS 15 and older do not know
  var P = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (P && !P.roundRect) P.roundRect = function (x, y, w, h, r) { r = Math.max(0, Math.min(r || 0, w / 2, h / 2)); this.moveTo(x + r, y); this.arcTo(x + w, y, x + w, y + h, r); this.arcTo(x + w, y + h, x, y + h, r); this.arcTo(x, y + h, x, y, r); this.arcTo(x, y, x + w, y, r); this.closePath(); };
  if (!Array.prototype.at) Object.defineProperty(Array.prototype, 'at', { value: function (n) { return this[n < 0 ? this.length + n : n]; } });
  var card = document.getElementById('bootCard'), bar = document.getElementById('bootBar'), say = document.getElementById('bootSay');
  var files = window.BOOT_FILES, base = 'js/', tail = '?v=' + window.BOOT_VERSION, total = 0, got = files.map(function () { return 0; }), stopped = false;
  files.forEach(function (f) { total += f[1]; });
  function show() { var n = 0; got.forEach(function (x) { n += x; }); bar.style.width = Math.max(3, Math.min(100, 100 * n / total)) + '%'; }
  function stop(text) { // the card becomes a message with buttons
    if (stopped) return; stopped = true; if (!card.isConnected) document.body.appendChild(card);
    card.style.pointerEvents = 'auto'; say.textContent = text; bar.parentNode.remove();
    var row = document.createElement('div'), b = document.createElement('button'), a = document.createElement('a');
    row.className = 'bootRow'; b.textContent = 'Try again'; b.onclick = function () { location.reload(); };
    a.href = '../2d/'; a.textContent = 'Play the original'; row.appendChild(b); row.appendChild(a); card.appendChild(row);
  }
  async function fetchOne(i, tries) { // 15 seconds of silence count as lost
    var c = window.AbortController ? new AbortController() : { abort: function () {} }, clock, alive = function () { clearTimeout(clock); clock = setTimeout(function () { c.abort(); }, 15000); };
    try {
      alive(); var r = await fetch(base + files[i][0] + tail, { signal: c.signal }); alive(); if (!r.ok) throw Error(r.status);
      if (!r.body || !r.body.getReader) { var t = await r.text(); clearTimeout(clock); got[i] = files[i][1]; show(); return t; }
      var rd = r.body.getReader(), parts = [], k; got[i] = 0;
      while (!(k = await rd.read()).done) { alive(); parts.push(k.value); got[i] += k.value.length; show(); }
      clearTimeout(clock); return await new Blob(parts).text();
    } catch (e) { clearTimeout(clock); got[i] = 0; if (tries <= 0) throw e; await new Promise(function (ok) { setTimeout(ok, 900); }); return fetchOne(i, tries - 1); }
  }
  window.BOOT = { stop: stop, no3d: function () { stop('This device or browser cannot show the 3D game. The original has the same adventure.'); } };
  (async function () {
    try { new Function('var a={};a.b??=1'); } catch (e) { return BOOT.no3d(); } // a browser too old for the game
    var code = [], next = 0;
    async function lane() { while (next < files.length) { var i = next++; code[i] = await fetchOne(i, 2); } }
    try { await Promise.all([lane(), lane(), lane(), lane()]); }
    catch (e) { return stop('Part of the game did not arrive. Check the internet connection.'); }
    say.textContent = 'Opening the gate…'; await new Promise(function (ok) { setTimeout(ok, 30); });
    files.forEach(function (f, i) { var s = document.createElement('script'); s.textContent = code[i] + '\n//# sourceURL=' + base + f[0]; code[i] = null; document.body.appendChild(s); });
    if (!window.__cc) BOOT.no3d();
  })();
})();
