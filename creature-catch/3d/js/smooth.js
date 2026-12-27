/* smooth.js: keeps the game running well on slow phones, and brings the picture back when a phone has thrown it away. */
(function () {
  'use strict';
  var D3 = window.D3, r = D3 && D3.renderer; if (!r) return;
  // D3.sharp: how fine the 3D picture is drawn, 1 = full. It goes down a step when the game has stayed under about 26 pictures a second
  // for a few seconds. (A phone saving battery runs at 30 on purpose: that is not slow.)
  D3.sharp = 1; var last = 0, mean = 16, n = 0;
  requestAnimationFrame(function tick(t) {
    requestAnimationFrame(tick); var d = t - last; last = t;
    if (document.hidden || d > 400 || d <= 0) return; // away, or a model being unpacked (shorter hitches count as 60 at most)
    mean += (Math.min(d, 60) - mean) * .03; if (++n > 160 && mean > 38 && D3.sharp > .5) { D3.sharp = Math.max(.5, D3.sharp * .78); n = 0; mean = 20; }
  });
  // if the picture does not come back within 5 seconds, say so; the game is saved first, unless a battle or a scene is half finished
  r.domElement.addEventListener('webglcontextlost', function () { (function wait() { setTimeout(function () {
    if (!r.getContext().isContextLost()) return; if (document.hidden) return wait(); var CC = window.CC;
    try { if (CC.top() === CC.world && !CC.world.busy) CC.saveGame(); } catch (e) {}
    window.BOOT && BOOT.stop('The phone has switched the 3D picture off. Try again brings it back.'); }, 5000); })(); });
  // phones may drop the graphics of a page that was in the background; three.js comes back by itself, the sky light has to be made again
  r.domElement.addEventListener('webglcontextrestored', function () { setTimeout(function () { D3.relight && D3.relight(); }, 0); });
})();
