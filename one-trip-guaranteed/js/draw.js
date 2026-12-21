/* One Trip, Guaranteed — canvas renderer. World space is metres with y up. */
(function () {
  'use strict';
  const OT = (window.OT = window.OT || {});
  const INK = '#26242e';
  const TAU = Math.PI * 2;
  const FONT_SIGN = '"Barlow Condensed", "Arial Narrow", sans-serif';
  const FONT_MARK = '"Permanent Marker", "Comic Sans MS", cursive';
  const FONT_DOOR = '"Bowlby One", Impact, sans-serif';

  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return s - Math.floor(s);
  }
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    if (c.roundRect) c.roundRect(x, y, w, h, r || 0); else c.rect(x, y, w, h);
  }
  // rounded box from bottom-centre
  function box(c, cx, y0, w, h, fill, r) {
    rr(c, cx - w / 2, y0, w, h, r == null ? 0.03 : r);
    c.fillStyle = fill; c.fill(); c.stroke();
  }
  function fillBox(c, cx, y0, w, h, fill, r) {
    rr(c, cx - w / 2, y0, w, h, r || 0);
    c.fillStyle = fill; c.fill();
  }
  function poly(c, pts, fill, stroke) {
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke !== false) c.stroke();
  }
  function circ(c, x, y, r, fill, stroke) {
    c.beginPath(); c.arc(x, y, r, 0, TAU);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke !== false) c.stroke();
  }
  function line(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  // text in a y-up space; size in metres
  function txt(c, s, x, y, size, color, font, align, weight) {
    c.save();
    c.translate(x, y);
    c.scale(size / 100, -size / 100);
    c.font = (weight || '400') + ' 100px ' + (font || FONT_MARK);
    c.fillStyle = color;
    c.textAlign = align || 'center';
    c.textBaseline = 'middle';
    c.fillText(s, 0, 0);
    c.restore();
  }

  /* ------------------------------------------------------------ furniture */
  const cardboard = (c, it, w, h) => {
    box(c, 0, 0, w, h, '#c99a5e', 0.015);
    fillBox(c, 0, 0.012, 0.09, h - 0.024, '#e6d3a8');
    c.save(); c.globalAlpha = 0.25; line(c, -w / 2 + 0.02, h * 0.82, w / 2 - 0.02, h * 0.82); c.restore();
    const red = it.label === 'FRAGILE';
    txt(c, it.label, 0, h * 0.42, red ? 0.1 : 0.105, red ? '#b3261e' : '#3a2c1c');
    if (red) { c.save(); c.strokeStyle = '#b3261e'; c.lineWidth = 0.014; rr(c, -w / 2 + 0.05, h * 0.27, w - 0.1, h * 0.3, 0.01); c.stroke(); c.restore(); }
  };
  const DRAW = {
    box_s: (c, it) => cardboard(c, it, 0.45, 0.4),
    box_m: (c, it) => cardboard(c, it, 0.6, 0.5),
    box_books: (c, it) => cardboard(c, it, 0.55, 0.45),
    box_dishes: (c, it) => cardboard(c, it, 0.5, 0.42),
    mattress(c) {
      box(c, 0, 0, 1.95, 0.26, '#f1ede4', 0.08);
      c.save(); c.strokeStyle = '#9db7cf'; c.lineWidth = 0.012;
      line(c, -0.93, 0.07, 0.93, 0.07); line(c, -0.93, 0.19, 0.93, 0.19);
      for (let x = -0.8; x <= 0.81; x += 0.2) circ(c, x, 0.13, 0.012, '#9db7cf', false);
      c.restore();
    },
    couch(c) {
      box(c, 0, 0.28, 1.72, 0.54, '#a8653f', 0.08);
      box(c, 0, 0, 2.0, 0.42, '#c47a4b', 0.05);
      line(c, 0, 0.2, 0, 0.42);
      fillBox(c, 0, 0.02, 1.9, 0.05, '#8a4f30', 0.02);
      box(c, -0.88, 0, 0.24, 0.68, '#d08656', 0.09);
      box(c, 0.88, 0, 0.24, 0.68, '#d08656', 0.09);
    },
    armchair(c) {
      box(c, 0, 0.26, 0.68, 0.52, '#4f7f7a', 0.08);
      box(c, 0, 0, 0.95, 0.4, '#6aa39b', 0.05);
      box(c, -0.385, 0, 0.18, 0.62, '#79b3aa', 0.07);
      box(c, 0.385, 0, 0.18, 0.62, '#79b3aa', 0.07);
    },
    fridge(c) {
      box(c, 0, 0, 0.72, 1.7, '#e4e7e9', 0.04);
      line(c, -0.36, 1.12, 0.36, 1.12);
      c.save(); c.lineWidth = 0.035; c.lineCap = 'round'; c.strokeStyle = '#8b9299';
      line(c, -0.27, 0.72, -0.27, 1.02); line(c, -0.27, 1.22, -0.27, 1.45); c.restore();
      fillBox(c, 0.18, 1.3, 0.12, 0.09, '#d9596b'); fillBox(c, 0.08, 1.42, 0.1, 0.12, '#f2c230');
    },
    washer(c) {
      box(c, 0, 0, 0.68, 0.86, '#eceeed', 0.03);
      line(c, -0.34, 0.72, 0.34, 0.72);
      circ(c, 0, 0.36, 0.22, '#9aa3ab'); circ(c, 0, 0.36, 0.16, '#3d5a73');
      circ(c, -0.22, 0.79, 0.03, '#d9596b', false); fillBox(c, 0.14, 0.765, 0.22, 0.05, '#2f3640');
    },
    tv(c) {
      box(c, 0, 0, 1.25, 0.74, '#1d1c24', 0.03);
      fillBox(c, 0, 0.05, 1.17, 0.64, '#2c3f5c', 0.01);
      c.save(); c.globalAlpha = 0.16; poly(c, [[-0.5, 0.69], [-0.15, 0.69], [-0.5, 0.05], [-0.585, 0.05], [-0.585, 0.5]], '#ffffff', false); c.restore();
    },
    lamp(c) {
      box(c, 0, 0, 0.36, 0.06, '#5b5763', 0.02);
      fillBox(c, 0, 0.06, 0.05, 1.36, '#5b5763'); c.strokeRect(-0.025, 0.06, 0.05, 1.36);
      poly(c, [[-0.2, 1.4], [0.2, 1.4], [0.13, 1.7], [-0.13, 1.7]], '#f3d98a');
    },
    bookshelf(c, it) {
      box(c, 0, 0, 0.8, 1.8, '#8c5f3c', 0.02);
      const cols = ['#d9596b', '#4d6fa8', '#e0a530', '#3f9a78', '#efe6cf', '#7b5aa6'];
      for (let s = 0; s < 4; s++) {
        const y = 0.08 + s * 0.43;
        fillBox(c, 0, y, 0.7, 0.36, '#5e3e26');
        let x = -0.33, i = 0;
        while (x < 0.26) {
          const w = 0.05 + hash(it.seed * 90 + s * 13 + i) * 0.05, h = 0.22 + hash(it.seed * 50 + s * 7 + i) * 0.12;
          fillBox(c, x + w / 2, y, w - 0.008, h, cols[Math.floor(hash(it.seed * 30 + s * 5 + i) * cols.length)]);
          x += w; i++;
        }
      }
    },
    table(c) {
      box(c, -0.62, 0, 0.07, 0.69, '#9a6a3f', 0.01); box(c, 0.62, 0, 0.07, 0.69, '#9a6a3f', 0.01);
      box(c, 0, 0.69, 1.4, 0.07, '#b9834f', 0.02);
    },
    chair(c) {
      box(c, -0.19, 0, 0.045, 0.43, '#9a6a3f', 0.01); box(c, 0.19, 0, 0.045, 0.43, '#9a6a3f', 0.01);
      box(c, -0.2, 0.47, 0.045, 0.46, '#9a6a3f', 0.01);
      box(c, 0, 0.425, 0.44, 0.05, '#b9834f', 0.015);
    },
    plant(c) {
      fillBox(c, 0, 0.3, 0.05, 0.3, '#6b4a2f');
      circ(c, -0.12, 0.72, 0.2, '#3f8a56'); circ(c, 0.13, 0.76, 0.2, '#4c9c62'); circ(c, 0, 0.9, 0.19, '#58ad6e');
      poly(c, [[-0.14, 0], [0.14, 0], [0.19, 0.34], [-0.19, 0.34]], '#c56a44');
      fillBox(c, 0, 0.29, 0.4, 0.05, '#d57c55', 0.01);
    },
    tank(c, it) {
      box(c, 0, 0, 0.8, 0.48, '#bfe6ea', 0.01);
      fillBox(c, 0, 0.02, 0.76, 0.36, '#74c2d2');
      fillBox(c, 0, 0.02, 0.76, 0.05, '#d9c79a');
      const fx = Math.sin(OT.g.t * 0.8 + it.seed * 6) * 0.22, fy = 0.2 + Math.sin(OT.g.t * 1.3) * 0.03;
      poly(c, [[fx - 0.06, fy], [fx, fy + 0.035], [fx + 0.05, fy], [fx + 0.09, fy + 0.03], [fx + 0.09, fy - 0.03], [fx + 0.05, fy], [fx, fy - 0.035]], '#f08a3c', false);
      fillBox(c, 0, 0.44, 0.8, 0.04, INK); fillBox(c, 0, 0, 0.8, 0.03, INK);
    },
    mirror(c) {
      box(c, 0, 0, 0.62, 1.55, '#c9a24a', 0.05);
      rr(c, -0.24, 0.07, 0.48, 1.41, 0.03); c.fillStyle = '#d5e6ea'; c.fill(); c.stroke();
      c.save(); c.globalAlpha = 0.6; c.strokeStyle = '#ffffff'; c.lineWidth = 0.03;
      line(c, -0.15, 1.0, 0.05, 1.3); line(c, -0.12, 0.8, 0.12, 1.16); c.restore();
    },
    piano(c) {
      box(c, 0, 0, 1.48, 1.24, '#2b2330', 0.03);
      fillBox(c, 0, 0.66, 1.4, 0.1, '#f4f0e4');
      c.save(); c.fillStyle = '#15121a';
      for (let i = 0; i < 20; i++) if (i % 7 !== 2 && i % 7 !== 6) c.fillRect(-0.68 + i * 0.07, 0.7, 0.035, 0.06);
      c.restore();
      line(c, -0.74, 0.62, 0.74, 0.62);
      fillBox(c, 0, 0.9, 0.5, 0.2, '#3a3040', 0.01);
      fillBox(c, -0.08, 0.03, 0.05, 0.03, '#c9a24a'); fillBox(c, 0.08, 0.03, 0.05, 0.03, '#c9a24a');
    },
    bike(c) {
      c.save(); c.lineWidth = 0.045; c.strokeStyle = '#2a2932';
      circ(c, -0.52, 0.33, 0.3, null); circ(c, 0.52, 0.33, 0.3, null);
      c.lineWidth = 0.012; c.strokeStyle = '#8b9299';
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 6;
        line(c, -0.52 - Math.cos(a) * 0.28, 0.33 - Math.sin(a) * 0.28, -0.52 + Math.cos(a) * 0.28, 0.33 + Math.sin(a) * 0.28);
        line(c, 0.52 - Math.cos(a) * 0.28, 0.33 - Math.sin(a) * 0.28, 0.52 + Math.cos(a) * 0.28, 0.33 + Math.sin(a) * 0.28);
      }
      c.lineWidth = 0.045; c.strokeStyle = '#d9596b'; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-0.52, 0.33); c.lineTo(-0.05, 0.33); c.lineTo(0.36, 0.8); c.lineTo(-0.24, 0.8); c.closePath(); c.stroke();
      line(c, -0.05, 0.33, -0.26, 0.86); line(c, 0.52, 0.33, 0.33, 0.92);
      c.strokeStyle = INK; line(c, 0.24, 0.95, 0.45, 0.94); line(c, -0.36, 0.9, -0.16, 0.9);
      c.restore();
    },
    microwave(c) {
      box(c, 0, 0, 0.52, 0.32, '#d8dadb', 0.02);
      fillBox(c, -0.06, 0.05, 0.32, 0.22, '#2f3640', 0.01);
      circ(c, 0.19, 0.2, 0.025, '#8b9299', false); circ(c, 0.19, 0.1, 0.025, '#8b9299', false);
    },
    dresser(c) {
      box(c, 0, 0, 1.0, 0.82, '#a87447', 0.02);
      for (let i = 0; i < 3; i++) {
        rr(c, -0.44, 0.06 + i * 0.25, 0.88, 0.2, 0.01); c.fillStyle = '#bb8858'; c.fill(); c.stroke();
        circ(c, -0.2, 0.16 + i * 0.25, 0.022, '#e6d3a8', false); circ(c, 0.2, 0.16 + i * 0.25, 0.022, '#e6d3a8', false);
      }
    },
    nightstand(c) {
      box(c, 0, 0, 0.48, 0.56, '#a87447', 0.02);
      rr(c, -0.19, 0.3, 0.38, 0.2, 0.01); c.fillStyle = '#bb8858'; c.fill(); c.stroke();
      circ(c, 0, 0.4, 0.022, '#e6d3a8', false);
      fillBox(c, 0, 0.04, 0.4, 0.2, '#7d5431');
    },
    rug(c) {
      box(c, 0, 0, 2.1, 0.24, '#a8433f', 0.11);
      c.save(); c.strokeStyle = '#e9c46a'; c.lineWidth = 0.02;
      for (let x = -0.8; x <= 0.81; x += 0.4) line(c, x, 0.02, x, 0.22);
      c.restore();
      circ(c, -0.95, 0.12, 0.05, '#e6d3a8'); circ(c, 0.95, 0.12, 0.05, '#e6d3a8');
    },
    ball(c) {
      circ(c, 0, 0.32, 0.32, '#4bb3a7');
      c.save(); c.globalAlpha = 0.5; c.strokeStyle = '#d7f3ee'; c.lineWidth = 0.02;
      c.beginPath(); c.ellipse(0, 0.32, 0.12, 0.31, 0, 0, TAU); c.stroke();
      line(c, -0.31, 0.32, 0.31, 0.32); c.restore();
    },
    clock(c) {
      box(c, 0, 0, 0.5, 1.95, '#6a4128', 0.03);
      rr(c, -0.15, 0.25, 0.3, 0.95, 0.02); c.fillStyle = '#3d2618'; c.fill(); c.stroke();
      const sw = Math.sin(OT.g.t * 3) * 0.07;
      c.save(); c.strokeStyle = '#c9a24a'; c.lineWidth = 0.02; line(c, 0, 1.15, sw, 0.5); c.restore();
      circ(c, sw, 0.47, 0.06, '#c9a24a', false);
      circ(c, 0, 1.55, 0.18, '#f4f0e4');
      c.save(); c.lineWidth = 0.018; line(c, 0, 1.55, 0, 1.67); line(c, 0, 1.55, 0.08, 1.52); c.restore();
      poly(c, [[-0.25, 1.9], [0, 2.02], [0.25, 1.9]], '#6a4128');
    },
    gnome(c) {
      box(c, 0, 0, 0.3, 0.32, '#4d6fa8', 0.08);
      circ(c, 0, 0.3, 0.1, '#f0c9a4');
      poly(c, [[-0.11, 0.3], [0.11, 0.3], [0, 0.1]], '#f4f0e4');
      poly(c, [[-0.13, 0.32], [0.13, 0.32], [0, 0.56]], '#c4372f');
    },
    canoe(c) {
      poly(c, [[-1.7, 0.42], [-1.3, 0.05], [-0.8, 0], [0.8, 0], [1.3, 0.05], [1.7, 0.42]], '#3f9a78');
      c.save(); c.strokeStyle = '#e9dcc0'; c.lineWidth = 0.035; line(c, -1.62, 0.37, 1.62, 0.37); c.restore();
      line(c, -0.5, 0.37, -0.5, 0.25); line(c, 0.5, 0.37, 0.5, 0.25);
    },
    guitar(c) {
      fillBox(c, 0, 0.5, 0.06, 0.46, '#5b3a22'); c.strokeRect(-0.03, 0.5, 0.06, 0.46);
      box(c, 0, 0.94, 0.1, 0.1, '#3d2618', 0.02);
      circ(c, 0, 0.43, 0.15, '#d99a4e'); circ(c, 0, 0.2, 0.2, '#d99a4e');
      circ(c, 0, 0.36, 0.055, '#3d2618', false);
    },
    vase(c) {
      poly(c, [[-0.07, 0], [0.07, 0], [0.14, 0.22], [0.08, 0.5], [-0.08, 0.5], [-0.14, 0.22]], '#f4f0e4');
      c.save(); c.strokeStyle = '#3f62b0'; c.lineWidth = 0.02;
      line(c, -0.12, 0.2, 0.12, 0.2); line(c, -0.1, 0.34, 0.1, 0.34);
      circ(c, 0, 0.27, 0.035, null); c.restore();
    },
    painting(c) {
      box(c, 0, 0, 0.9, 0.7, '#c9a24a', 0.02);
      fillBox(c, 0, 0.07, 0.76, 0.56, '#bfe0e6');
      poly(c, [[-0.38, 0.07], [-0.38, 0.25], [-0.15, 0.42], [0.05, 0.25], [0.2, 0.36], [0.38, 0.2], [0.38, 0.07]], '#5c9a6a', false);
      circ(c, 0.2, 0.5, 0.06, '#f6c453', false);
    },
  };

  function drawItem(c, it) {
    const g = OT.g, def = it.def, p = it.body.getPosition();
    c.save();
    c.translate(p.x, p.y);
    c.rotate(it.body.getAngle());
    const pop = Math.min(1, (g.t - it.born) * 6);
    if (pop < 1) c.scale(0.6 + 0.4 * pop, 0.6 + 0.4 * pop);
    c.translate(0, -def.h / 2);
    if (it.state === 'left' || it.state === 'lost') c.globalAlpha = 0.55;
    c.lineWidth = 0.028; c.strokeStyle = INK; c.lineJoin = 'round';
    DRAW[it.kind](c, it, def);
    if (it.dmg > 0.05) {
      c.save();
      c.strokeStyle = 'rgba(20,16,22,' + Math.min(0.9, 0.35 + it.dmg * 0.7) + ')';
      c.lineWidth = 0.018;
      const n = Math.ceil(it.dmg * 7);
      for (let i = 0; i < n; i++) {
        let x = (hash(it.seed * 77 + i) - 0.5) * def.w * 0.7, y = (0.15 + hash(it.seed * 31 + i) * 0.7) * def.h;
        c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 4; k++) {
          x += (hash(it.seed * 13 + i * 9 + k) - 0.5) * def.w * 0.3;
          y += (hash(it.seed * 17 + i * 5 + k) - 0.5) * def.h * 0.25;
          c.lineTo(Math.max(-def.w * 0.45, Math.min(def.w * 0.45, x)), Math.max(0.03, Math.min(def.h - 0.03, y)));
        }
        c.stroke();
      }
      c.restore();
    }
    if (g.phase === 'load' && it.crush && it.aboard) {
      c.save();
      c.strokeStyle = 'rgba(212,40,40,' + (0.55 + 0.4 * Math.sin(g.t * 9)) + ')';
      c.lineWidth = 0.05; c.setLineDash([0.12, 0.08]);
      c.strokeRect(-def.w / 2 - 0.04, -0.04, def.w + 0.08, def.h + 0.08);
      c.restore();
    }
    if (g.hold && g.hold.it === it) {
      c.save(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 0.025; c.setLineDash([0.1, 0.1]);
      c.strokeRect(-def.w / 2 - 0.05, -0.05, def.w + 0.1, def.h + 0.1); c.restore();
    }
    c.restore();
  }

  /* ------------------------------------------------------------ truck */
  const PAINT = '#6dbdab', PAINT_D = '#4b9787', CREAM = '#efe4c8', RUST = '#a2603c';

  function truckBack(c, g) {
    const p = g.truck.getPosition();
    c.save();
    c.translate(p.x, p.y); c.rotate(g.truck.getAngle());
    c.lineWidth = 0.035; c.strokeStyle = INK; c.lineJoin = 'round';
    // far bed wall and floor
    rr(c, 0, 0, 2.7, 0.45, 0.01); c.fillStyle = PAINT_D; c.fill(); c.stroke();
    rr(c, -0.1, -0.3, 2.8, 0.3, 0.02); c.fillStyle = '#3d3b45'; c.fill(); c.stroke();
    if ((g.save.ups.rack || 0) > 0) {
      c.save(); c.lineWidth = 0.07; c.strokeStyle = '#3a3942';
      line(c, 2.75, 1.1, 2.75, 1.7); line(c, 2.7, 1.68, 2.85, 1.68); c.lineWidth = 0.03; line(c, 2.75, 1.4, 2.85, 1.1); c.restore();
    }
    // tailgate
    if (g.gateUp) {
      rr(c, -0.1, 0, 0.1, 0.45, 0.02); c.fillStyle = CREAM; c.fill(); c.stroke();
      if (g.gateH > 0.5) {
        c.save(); c.lineWidth = 0.025; c.strokeStyle = '#3a3942';
        c.strokeRect(-0.09, 0.45, 0.08, 0.45);
        for (let y = 0.54; y < 0.9; y += 0.09) line(c, -0.09, y, -0.01, y);
        c.restore();
      }
    } else { rr(c, -0.1 - g.gateH, -0.1, g.gateH, 0.1, 0.02); c.fillStyle = CREAM; c.fill(); c.stroke(); }
    // cab and hood
    const body = [[2.7, -0.3], [5.6, -0.3], [5.6, 0.2], [5.45, 0.45], [4.4, 0.45], [3.95, 1.1], [2.7, 1.1]];
    poly(c, body, PAINT);
    c.save();
    c.beginPath(); c.moveTo(body[0][0], body[0][1]); for (const q of body) c.lineTo(q[0], q[1]); c.closePath(); c.clip();
    c.fillStyle = CREAM; c.fillRect(2.6, -0.4, 3.2, 0.36);
    c.fillStyle = RUST; c.globalAlpha = 0.75;
    c.beginPath(); c.ellipse(4.15, -0.28, 0.22, 0.1, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(5.5, 0.05, 0.12, 0.2, 0, 0, TAU); c.fill();
    c.beginPath(); c.ellipse(2.95, 0.98, 0.2, 0.06, 0, 0, TAU); c.fill();
    c.restore();
    poly(c, body, null);
    line(c, 2.7, -0.04, 5.6, -0.04);
    // window, driver
    const win = [[2.95, 0.5], [4.2, 0.5], [3.88, 0.98], [2.95, 0.98]];
    poly(c, win, '#cfe9ee');
    if (g.phase === 'drive' || g.phase === 'arrive' || g.phase === 'done') {
      c.save();
      c.beginPath(); c.moveTo(win[0][0], win[0][1]); for (const q of win) c.lineTo(q[0], q[1]); c.closePath(); c.clip();
      circ(c, 3.5, 0.74, 0.13, '#f0c9a4'); fillBox(c, 3.5, 0.3, 0.42, 0.34, '#d9596b', 0.1);
      poly(c, [[3.36, 0.8], [3.72, 0.8], [3.62, 0.9], [3.38, 0.9]], '#2f3640', false);
      c.restore(); poly(c, win, null);
    }
    line(c, 2.82, -0.26, 2.82, 1.02); line(c, 4.28, -0.26, 4.28, 0.5);
    fillBox(c, 3.0, 0.36, 0.16, 0.04, INK, 0.02);
    txt(c, 'ONE TRIP', 3.56, 0.28, 0.17, '#2b5d53', FONT_DOOR);
    txt(c, 'GUARANTEED*', 3.56, 0.1, 0.105, '#2b5d53', FONT_DOOR);
    // nose
    rr(c, 5.5, 0.12, 0.1, 0.18, 0.03); c.fillStyle = '#fff3c4'; c.fill(); c.stroke();
    rr(c, 5.52, -0.36, 0.16, 0.14, 0.04); c.fillStyle = '#8b9299'; c.fill(); c.stroke();
    rr(c, -0.2, -0.36, 0.16, 0.12, 0.04); c.fillStyle = '#8b9299'; c.fill(); c.stroke();
    line(c, 4.25, 0.62, 4.4, 0.7);
    c.restore();
  }

  function wheelsDraw(c, g) {
    for (const w of g.wheels) {
      const p = w.getPosition();
      c.save(); c.translate(p.x, p.y); c.rotate(w.getAngle());
      c.lineWidth = 0.035; c.strokeStyle = INK;
      circ(c, 0, 0, 0.36, '#2a2932'); circ(c, 0, 0, 0.2, CREAM);
      for (let i = 0; i < 5; i++) circ(c, Math.cos(i * 1.2566) * 0.12, Math.sin(i * 1.2566) * 0.12, 0.022, '#5b5763', false);
      fillBox(c, 0.27, -0.03, 0.06, 0.06, '#5b5763');
      c.restore();
    }
  }

  function truckFront(c, g) {
    const p = g.truck.getPosition();
    c.save();
    c.translate(p.x, p.y); c.rotate(g.truck.getAngle());
    c.lineWidth = 0.035; c.strokeStyle = INK; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-0.1, 0.45); c.lineTo(2.7, 0.45); c.lineTo(2.7, -0.3); c.lineTo(1.38, -0.3);
    c.arc(0.9, -0.36, 0.48, 0.12, Math.PI - 0.12, false);
    c.lineTo(-0.1, -0.3); c.closePath();
    c.save(); c.globalAlpha = 0.46; c.fillStyle = PAINT; c.fill(); c.restore();
    c.stroke();
    c.save(); c.lineWidth = 0.06; line(c, -0.1, 0.45, 2.7, 0.45); c.restore();
    c.save(); c.globalAlpha = 0.5; c.fillStyle = CREAM; c.fillRect(1.5, -0.27, 1.17, 0.21); c.fillRect(-0.07, -0.27, 0.4, 0.21);
    c.fillStyle = RUST; c.beginPath(); c.ellipse(1.5, -0.2, 0.16, 0.08, 0, 0, TAU); c.fill(); c.restore();
    rr(c, -0.1, 0.16, 0.06, 0.2, 0.02); c.fillStyle = g.braking ? '#ff4b3a' : '#a8332b'; c.fill(); c.stroke();
    if (g.braking) { c.save(); c.globalAlpha = 0.35; circ(c, -0.1, 0.26, 0.22, '#ff4b3a', false); c.restore(); }
    // front arch
    c.beginPath(); c.arc(4.6, -0.36, 0.48, 0.12, Math.PI - 0.12, false); c.stroke();
    c.restore();
  }

  function strapsDraw(c, g) {
    for (const s of g.straps) {
      const h = s.path;
      if (!h || h.length < 2) continue;
      const hot = Math.min(1, s.T / g.breakT);
      const col = hot > 0.75 ? '#ff3b1f' : '#ff7a1a';
      const trace = () => {
        c.beginPath(); c.moveTo(h[0].x, h[0].y);
        if (s.type === 'tie' && s.P < s.L - 0.02) {
          const sag = Math.sqrt(Math.max(0, s.L * s.L - s.P * s.P)) * 0.45;
          c.quadraticCurveTo((h[0].x + h[1].x) / 2, (h[0].y + h[1].y) / 2 - sag, h[1].x, h[1].y);
        } else for (let i = 1; i < h.length; i++) c.lineTo(h[i].x, h[i].y);
      };
      c.save(); c.lineJoin = 'round'; c.lineCap = 'round';
      if (g.sel === s) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.19; trace(); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 0.115; trace(); c.stroke();
      c.strokeStyle = col; c.lineWidth = 0.07; trace(); c.stroke();
      c.strokeStyle = 'rgba(40,20,0,.55)'; c.lineWidth = 0.012; c.setLineDash([0.05, 0.05]); trace(); c.stroke();
      c.setLineDash([]);
      // ratchet buckle a little way up from the first hook
      const dx = h[1].x - h[0].x, dy = h[1].y - h[0].y, l = Math.hypot(dx, dy) || 1, d = Math.min(0.3, l * 0.5);
      c.translate(h[0].x + dx / l * d, h[0].y + dy / l * d); c.rotate(Math.atan2(dy, dx));
      c.lineWidth = 0.025; c.strokeStyle = INK;
      rr(c, -0.09, -0.075, 0.18, 0.15, 0.03); c.fillStyle = '#8b9299'; c.fill(); c.stroke();
      c.restore();
      if (s.type === 'tie') circ(c, h[1].x, h[1].y, 0.06, '#8b9299');
    }
  }

  function anchorsDraw(c, g) {
    if (g.phase !== 'load') return;
    for (const a of g.anchors) {
      const w = g.truck.getWorldPoint(new window.planck.Vec2(a.x, a.y));
      const near = Math.hypot(w.x - g.mouse.x, w.y - g.mouse.y) < 0.3;
      const on = g.strapFrom === a;
      c.save();
      c.lineWidth = 0.05; c.strokeStyle = INK; circ(c, w.x, w.y, near || on ? 0.13 : 0.095, null);
      c.lineWidth = 0.035; c.strokeStyle = on ? '#ffffff' : '#ff7a1a';
      circ(c, w.x, w.y, near || on ? 0.13 : 0.095, near || on ? 'rgba(255,122,26,.45)' : 'rgba(38,36,46,.5)');
      if (g.strapsLeft > 0 && !g.strapFrom) {
        const pulse = 0.5 + 0.5 * Math.sin(g.t * 3 + a.x);
        c.globalAlpha = 0.25 * pulse; c.lineWidth = 0.03; circ(c, w.x, w.y, 0.16 + pulse * 0.06, null);
      }
      c.restore();
    }
    if (g.strapFrom) {
      const w = g.truck.getWorldPoint(new window.planck.Vec2(g.strapFrom.x, g.strapFrom.y));
      c.save(); c.strokeStyle = '#ff7a1a'; c.lineWidth = 0.06; c.setLineDash([0.16, 0.1]); c.lineCap = 'round';
      line(c, w.x, w.y, g.mouse.x, g.mouse.y); c.restore();
    }
  }

  /* ------------------------------------------------------------ street */
  function person(c, x, y, shirt, wave, t) {
    c.save(); c.translate(x, y);
    c.lineWidth = 0.03; c.strokeStyle = INK; c.lineCap = 'round';
    box(c, -0.09, 0, 0.13, 0.75, '#3d4a66', 0.04); box(c, 0.09, 0, 0.13, 0.75, '#3d4a66', 0.04);
    box(c, 0, 0.7, 0.44, 0.66, shirt, 0.12);
    c.save(); c.lineWidth = 0.11; c.strokeStyle = INK;
    const a = wave ? 2.2 + Math.sin(t * 9) * 0.35 : -1.2;
    line(c, 0.2, 1.25, 0.2 + Math.cos(a) * -0.45, 1.25 + Math.sin(a) * 0.45);
    c.lineWidth = 0.07; c.strokeStyle = shirt; line(c, 0.2, 1.25, 0.2 + Math.cos(a) * -0.43, 1.25 + Math.sin(a) * 0.43);
    c.restore();
    circ(c, 0, 1.56, 0.17, '#f0c9a4');
    c.beginPath(); c.arc(0, 1.6, 0.17, 0, Math.PI); c.fillStyle = '#3a2c1c'; c.fill();
    c.restore();
  }

  function apartment(c, g) {
    // brick walk-up behind the curb
    c.save(); c.translate(2, 0);
    c.save(); c.lineWidth = 0.04; c.strokeStyle = INK;
    c.fillStyle = '#b86f55'; c.fillRect(-11.6, 0.1, 9.4, 12); c.strokeRect(-11.6, 0.1, 9.4, 12);
    c.fillStyle = 'rgba(0,0,0,.08)';
    for (let y = 0.5; y < 12; y += 0.5) c.fillRect(-11.6, y, 9.4, 0.04);
    for (let fl = 0; fl < 3; fl++) for (let i = 0; i < 4; i++) {
      const wx = -9.1 + i * 1.85, wy = 3.4 + fl * 2.6;
      if (fl === 0 && i === 0) continue;
      rr(c, wx, wy, 1.0, 1.5, 0.03); c.fillStyle = hash(fl * 9 + i + g.jobIdx) > 0.6 ? '#f6dc9a' : '#5f7f92'; c.fill(); c.stroke();
      line(c, wx + 0.5, wy, wx + 0.5, wy + 1.5); line(c, wx, wy + 0.75, wx + 1, wy + 0.75);
      fillBox(c, wx + 0.5, wy - 0.12, 1.2, 0.1, '#e6d3a8');
    }
    // door and stoop
    rr(c, -11.1, 0.3, 1.25, 2.3, 0.04); c.fillStyle = '#3e5a54'; c.fill(); c.stroke();
    rr(c, -10.9, 1.6, 0.85, 0.8, 0.03); c.fillStyle = '#f6dc9a'; c.fill(); c.stroke();
    circ(c, -10.05, 1.35, 0.045, '#c9a24a');
    fillBox(c, -10.47, 0.1, 1.8, 0.22, '#cfc8ba', 0.02); c.strokeRect(-11.37, 0.1, 1.8, 0.22);
    poly(c, [[-11.4, 2.75], [-9.55, 2.75], [-9.75, 3.15], [-11.4, 3.15]], g.job.shirt);
    txt(c, g.job.title.toUpperCase(), -6.8, 2.75, 0.3, 'rgba(255,240,215,.8)', FONT_SIGN, 'center', '700');
    c.restore();
    person(c, -9.35, 0.12, g.job.shirt, !!g.said, g.t);
    // hoarding at the left edge of the lot
    c.save(); c.lineWidth = 0.04; c.strokeStyle = INK;
    c.fillStyle = '#d9b26b'; c.fillRect(-16, 0, 4.5, 3.1); c.strokeRect(-16, 0, 4.5, 3.1);
    for (let x = -15.4; x < -11.6; x += 0.75) line(c, x, 0, x, 3.1);
    c.restore();
    c.restore();
  }

  function house(c, g) {
    const r = g.route, x0 = r.destX0 + 6, y = r.h(x0);
    c.save(); c.translate(x0, y); c.lineWidth = 0.04; c.strokeStyle = INK;
    c.fillStyle = '#e9dcc0'; c.fillRect(0, 0.1, 9, 4.2); c.strokeRect(0, 0.1, 9, 4.2);
    poly(c, [[-0.5, 4.3], [9.5, 4.3], [4.5, 7.4]], '#7b4a45');
    rr(c, 1.0, 0.1, 1.2, 2.3, 0.03); c.fillStyle = g.job.shirt; c.fill(); c.stroke();
    for (const wx of [3.2, 5.4, 7.0]) { rr(c, wx, 1.4, 1.2, 1.5, 0.03); c.fillStyle = '#f6dc9a'; c.fill(); c.stroke(); line(c, wx + 0.6, 1.4, wx + 0.6, 2.9); }
    circ(c, 4.5, 5.3, 0.45, '#f6dc9a');
    // sold sign
    line(c, -2.2, 0, -2.2, 1.6);
    rr(c, -2.9, 1.0, 1.4, 0.75, 0.03); c.fillStyle = '#c4372f'; c.fill(); c.stroke();
    txt(c, 'SOLD', -2.2, 1.37, 0.36, '#fff', FONT_DOOR);
    c.restore();
    person(c, x0 - 3.6, y + 0.05, g.job.shirt, g.phase === 'arrive' || g.phase === 'done', g.t);
    // driveway markers
    c.save(); c.lineWidth = 0.05; c.strokeStyle = INK;
    for (const fx of [r.destX0, r.destX1]) {
      const fy = r.h(fx);
      line(c, fx, fy, fx, fy + 2.4);
      poly(c, [[fx, fy + 2.4], [fx + 0.9, fy + 2.1], [fx, fy + 1.8]], '#3f9a78');
    }
    c.restore();
  }

  function sign(c, p, y) {
    c.save(); c.translate(p.x, y); c.lineWidth = 0.035; c.strokeStyle = INK;
    fillBox(c, 0, 0, 0.08, 2.5, '#7d8892'); c.strokeRect(-0.04, 0, 0.08, 2.5);
    if (p.round) { circ(c, 0, 2.7, 0.52, '#f2c230'); txt(c, p.txt, 0, 2.7, 0.36, INK, FONT_SIGN, 'center', '700'); }
    else {
      c.save(); c.translate(0, 2.75); c.rotate(Math.PI / 4);
      rr(c, -0.5, -0.5, 1, 1, 0.07); c.fillStyle = p.orange ? '#f08a3c' : '#f2c230'; c.fill(); c.stroke(); c.restore();
      if (p.turn) {
        c.save(); c.translate(0, 2.92); c.scale(p.turn, 1); c.lineWidth = 0.07; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(-0.16, -0.16); c.lineTo(-0.16, 0.04); c.lineTo(0.14, 0.04); c.stroke();
        poly(c, [[0.1, 0.14], [0.26, 0.04], [0.1, -0.06]], INK, false); c.restore();
        txt(c, '15 MPH', 0, 2.5, 0.2, INK, FONT_SIGN, 'center', '700');
      } else {
        const parts = p.txt.split(' ');
        const size = p.txt.length > 5 ? 0.2 : 0.27;
        parts.forEach((w, i) => txt(c, w, 0, 2.75 + (parts.length - 1) * size * 0.45 - i * size * 0.9, size, INK, FONT_SIGN, 'center', '700'));
      }
    }
    c.restore();
  }

  function prop(c, g, p) {
    const y = g.route.h(p.x) + 0.1;
    c.lineWidth = 0.035; c.strokeStyle = INK;
    if (p.t === 'tree') {
      const s = 0.8 + p.v * 0.5;
      fillBox(c, p.x, y, 0.22 * s, 2.2 * s, '#6b4a2f'); c.strokeRect(p.x - 0.11 * s, y, 0.22 * s, 2.2 * s);
      circ(c, p.x - 0.7 * s, y + 2.7 * s, 0.9 * s, '#4c8a5a'); circ(c, p.x + 0.7 * s, y + 2.8 * s, 0.95 * s, '#55986a');
      circ(c, p.x, y + 3.5 * s, 1.05 * s, '#63a878');
    } else if (p.t === 'lamp') {
      fillBox(c, p.x, y, 0.1, 4.6, '#5b5763'); c.strokeRect(p.x - 0.05, y, 0.1, 4.6);
      c.save(); c.lineWidth = 0.09; line(c, p.x, y + 4.55, p.x + 0.9, y + 4.75); c.restore();
      rr(c, p.x + 0.7, y + 4.55, 0.5, 0.16, 0.05); c.fillStyle = g.job.sky >= 3 ? '#fff3c4' : '#d8dadb'; c.fill(); c.stroke();
    } else if (p.t === 'hydrant') {
      box(c, p.x, y, 0.3, 0.6, '#c4372f', 0.08); box(c, p.x, y + 0.3, 0.46, 0.12, '#c4372f', 0.04);
    } else if (p.t === 'bin') {
      box(c, p.x, y, 0.6, 0.95, '#3e5a54', 0.05); box(c, p.x, y + 0.9, 0.68, 0.1, '#2f4640', 0.03);
    } else if (p.t === 'sign') sign(c, p, y);
    else if (p.t === 'cone') {
      poly(c, [[p.x - 0.2, y - 0.08], [p.x + 0.2, y - 0.08], [p.x + 0.05, y + 0.6], [p.x - 0.05, y + 0.6]], '#f08a3c');
      fillBox(c, p.x, y + 0.2, 0.26, 0.1, '#fff');
    } else if (p.t === 'crossbuck') {
      fillBox(c, p.x, y, 0.1, 3.2, '#d8dadb'); c.strokeRect(p.x - 0.05, y, 0.1, 3.2);
      c.save(); c.translate(p.x, y + 3.1);
      for (const a of [0.6, -0.6]) { c.save(); c.rotate(a); rr(c, -0.9, -0.11, 1.8, 0.22, 0.03); c.fillStyle = '#f4f0e4'; c.fill(); c.stroke(); c.restore(); }
      c.restore();
    } else if (p.t === 'chevron') {
      fillBox(c, p.x, y, 0.08, 1.5, '#7d8892');
      rr(c, p.x - 0.45, y + 1.3, 0.9, 0.7, 0.04); c.fillStyle = '#f2c230'; c.fill(); c.stroke();
      c.save(); c.translate(p.x, y + 1.65); c.scale(p.dir, 1); c.lineWidth = 0.11; c.lineJoin = 'miter';
      c.beginPath(); c.moveTo(-0.15, 0.2); c.lineTo(0.12, 0); c.lineTo(-0.15, -0.2); c.stroke(); c.restore();
    } else if (p.t === 'light') {
      const st = p.ev.state;
      fillBox(c, p.x, y, 0.14, 5.2, '#3a3942'); c.strokeRect(p.x - 0.07, y, 0.14, 5.2);
      c.save(); c.lineWidth = 0.12; c.strokeStyle = '#3a3942'; line(c, p.x, y + 5.1, p.x - 1.6, y + 5.1); c.restore();
      rr(c, p.x - 2.0, y + 3.9, 0.6, 1.5, 0.1); c.fillStyle = '#23222b'; c.fill(); c.stroke();
      const lamp = (i, on, col) => circ(c, p.x - 1.7, y + 5.1 - i * 0.45, 0.17, on ? col : '#3d3b45', false);
      lamp(0, st === 'stop', '#ff4b3a'); lamp(1, st === 'warn', '#ffc93a'); lamp(2, st !== 'stop' && st !== 'warn', '#4ddb7c');
      if (st === 'stop' || st === 'warn') {
        c.save(); c.globalAlpha = 0.25; circ(c, p.x - 1.7, y + (st === 'stop' ? 5.1 : 4.65), 0.5, st === 'stop' ? '#ff4b3a' : '#ffc93a', false); c.restore();
      }
    } else if (p.t === 'ducks') {
      const st = p.ev.state;
      if (st === 'done' && !p.ev.scatter) return;
      const fly = p.ev.scatter ? g.t - p.ev.scatter : 0;
      if (fly > 2) return;
      const walk = st === 'stop' ? 1 - p.ev.timer / 4.2 : st === 'warn' ? 0 : st === 'idle' || st === 'pass' ? -0.2 : 1;
      for (let i = 0; i < 4; i++) {
        const s = i === 0 ? 1 : 0.6;
        const dx = p.x - 1.5 - walk * 2.4 + i * 0.55 + (fly ? fly * (i - 1.5) * 2 : 0);
        const dy = g.route.h(dx) + 0.02 + (fly ? fly * 3 + Math.sin(fly * 20) * 0.1 : Math.abs(Math.sin(g.t * 9 + i)) * 0.04);
        c.save(); c.translate(dx, dy); c.scale(-s, s); c.lineWidth = 0.03;
        c.beginPath(); c.ellipse(0, 0.16, 0.22, 0.14, 0, 0, TAU); c.fillStyle = i === 0 ? '#f4f0e4' : '#f6dc6a'; c.fill(); c.stroke();
        circ(c, 0.2, 0.36, 0.09, i === 0 ? '#f4f0e4' : '#f6dc6a');
        poly(c, [[0.28, 0.38], [0.4, 0.34], [0.28, 0.31]], '#f08a3c', false);
        c.restore();
      }
    }
  }

  function ground(c, g, x0, x1, yb) {
    const r = g.route, dx = r.DX;
    const a = Math.max(r.X0, Math.floor(x0 / dx) * dx - dx), b = Math.min(r.X0 + (r.hs.length - 1) * dx, x1 + dx);
    const trace = (off) => {
      c.beginPath();
      let first = true;
      for (let x = a; x <= b + 0.001; x += dx) { const y = r.h(x) + off; if (first) { c.moveTo(x, y); first = false; } else c.lineTo(x, y); }
    };
    // far kerb and pavement
    trace(0.16); c.lineTo(b, yb); c.lineTo(a, yb); c.closePath(); c.fillStyle = '#c9c2b3'; c.fill();
    trace(0.16); c.strokeStyle = '#9a9485'; c.lineWidth = 0.04; c.stroke();
    return function road() {
      trace(0); c.lineTo(b, yb); c.lineTo(a, yb); c.closePath(); c.fillStyle = '#35343d'; c.fill();
      trace(-0.3); c.lineTo(b, yb); c.lineTo(a, yb); c.closePath(); c.fillStyle = '#2a2931'; c.fill();
      c.lineJoin = 'round';
      trace(0); c.strokeStyle = '#5a5964'; c.lineWidth = 0.09; c.stroke();
      for (const p of r.paint) {
        if (p.x1 < x0 || p.x0 > x1) continue;
        c.save();
        c.beginPath();
        for (let x = p.x0; x <= p.x1 + 0.001; x += dx / 2) { const y = r.h(x); if (x === p.x0) c.moveTo(x, y); else c.lineTo(x, y); }
        c.lineCap = 'butt';
        if (p.k === 'bump') { c.strokeStyle = '#f2c230'; c.lineWidth = 0.11; c.stroke(); c.setLineDash([0.16, 0.16]); c.strokeStyle = INK; c.stroke(); }
        else if (p.k === 'cobble') { c.strokeStyle = '#8d8794'; c.lineWidth = 0.13; c.setLineDash([0.3, 0.08]); c.stroke(); }
        else if (p.k === 'plate') { c.strokeStyle = '#9aa3ab'; c.lineWidth = 0.1; c.setLineDash([2.9, 0.1]); c.stroke(); }
        else if (p.k === 'rail') { c.strokeStyle = '#6b4a2f'; c.lineWidth = 0.12; c.setLineDash([0.3, 0.1]); c.stroke(); }
        else if (p.k === 'hole') { c.strokeStyle = '#17161c'; c.lineWidth = 0.12; c.stroke(); }
        else if (p.k === 'line') { c.strokeStyle = '#f4f0e4'; c.lineWidth = 0.14; c.stroke(); }
        c.restore();
      }
      // driveway
      c.save(); c.beginPath();
      for (let x = r.destX0; x <= r.destX1; x += dx) { const y = r.h(x); if (x === r.destX0) c.moveTo(x, y); else c.lineTo(x, y); }
      c.strokeStyle = '#4ddb7c'; c.lineWidth = 0.13; c.setLineDash([0.6, 0.4]); c.stroke(); c.restore();
    };
  }

  function skyline(c, g, sky, W, H) {
    const cam = g.cam;
    const horizon = H / 2 + (cam.y - g.route.h(cam.x)) * cam.s;
    for (let layer = 0; layer < 2; layer++) {
      const par = layer ? 0.42 : 0.2, s = cam.s * (layer ? 0.75 : 0.5), cw = layer ? 4.2 : 5.5;
      const cx = cam.x * par + (g.yaw || 0) * (layer ? 9 : 5);
      const i0 = Math.floor((cx - W / 2 / s) / cw) - 1, i1 = Math.ceil((cx + W / 2 / s) / cw) + 1;
      c.fillStyle = layer ? sky.near : sky.far;
      for (let i = i0; i <= i1; i++) {
        const hgt = (layer ? 2.5 : 4) + hash(i * 3.7 + layer * 99 + g.jobIdx * 13) * (layer ? 4.5 : 7);
        const w = cw * (0.72 + hash(i * 1.3 + layer * 7) * 0.26);
        const sx = W / 2 + (i * cw - cx) * s, base = horizon - (layer ? 0 : 20), top = base - hgt * s;
        c.fillStyle = layer ? sky.near : sky.far;
        c.fillRect(sx, top, w * s + 1, H - top);
        if (hash(i * 5.1 + layer) > 0.5) c.fillRect(sx + w * s * 0.2, top - 0.5 * s, w * s * 0.3, 0.5 * s + 1);
        if (layer) {
          c.fillStyle = g.job.sky >= 3 ? 'rgba(255,225,150,.55)' : 'rgba(255,255,255,.16)';
          const cols = Math.max(2, Math.floor(w / 0.9)), rows = Math.floor(hgt / 0.9);
          for (let a = 0; a < cols; a++) for (let b = 0; b < rows; b++) {
            if (hash(i * 31 + a * 7 + b * 13) < 0.45) continue;
            c.fillRect(sx + (0.25 + a * 0.9) * s, top + (0.3 + b * 0.9) * s, 0.4 * s, 0.5 * s);
          }
        }
      }
    }
  }

  /* ------------------------------------------------------------ frame */
  OT.render = function (g) {
    const c = g.ctx, W = g.W, H = g.H, cam = g.cam;
    if (!g.world) return;
    c.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
    const sky = OT.SKIES[g.job.sky];
    const grad = c.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, sky.top); grad.addColorStop(0.75, sky.bot);
    c.fillStyle = grad; c.fillRect(0, 0, W, H);
    c.save(); c.globalAlpha = 0.9; c.fillStyle = sky.sun;
    c.beginPath(); c.arc(W * 0.78 - cam.x * 0.4, H * (g.job.sky === 4 ? 0.52 : g.job.sky === 3 ? 0.42 : 0.2), Math.max(26, H * 0.06), 0, TAU); c.fill();
    c.globalAlpha = 0.5; c.fillStyle = '#ffffff';
    for (let i = 0; i < 5; i++) {
      const x = ((i * 421 - cam.x * 6 + g.t * 4) % (W + 500) + W + 500) % (W + 500) - 250, y = H * (0.1 + hash(i) * 0.25);
      c.beginPath(); c.ellipse(x, y, 110 + hash(i + 9) * 80, 20 + hash(i + 3) * 14, 0, 0, TAU); c.fill();
      c.beginPath(); c.ellipse(x + 50, y - 14, 60, 18, 0, 0, TAU); c.fill();
    }
    c.restore();
    g.yaw = (g.yaw || 0) + g.turn * 0.0009 * Math.max(0, g.speed);
    skyline(c, g, sky, W, H);

    c.save();
    c.translate(W / 2, H / 2);
    if (g.roll) c.rotate(g.roll);
    c.scale(cam.s, -cam.s);
    c.translate(-cam.x, -cam.y);
    const x0 = cam.x - W / 2 / cam.s - 2, x1 = cam.x + W / 2 / cam.s + 2, yb = cam.y - H / 2 / cam.s - 3;
    const road = ground(c, g, x0, x1, yb);
    if (x0 < 0) apartment(c, g);
    if (x1 > g.route.destX0 - 12) house(c, g);
    for (const p of g.route.props) if (p.x > x0 - 3 && p.x < x1 + 3) prop(c, g, p);
    road();
    // debris and curb items behind the truck
    for (const it of g.cargo) if (it.state === 'left' || it.state === 'lost') drawItem(c, it);
    truckBack(c, g);
    for (const it of g.cargo) if (it.state !== 'left' && it.state !== 'lost' && !(g.hold && g.hold.it === it)) drawItem(c, it);
    wheelsDraw(c, g);
    truckFront(c, g);
    strapsDraw(c, g);
    anchorsDraw(c, g);
    if (g.hold) drawItem(c, g.hold.it);
    for (const p of g.parts) {
      const a = 1 - p.age / p.life;
      c.save(); c.globalAlpha = a * (p.type === 'dust' ? 0.5 : p.type === 'smoke' ? 0.35 : 1);
      if (p.type === 'dust' || p.type === 'smoke') { c.fillStyle = p.type === 'dust' ? '#d8cfc0' : '#4a4852'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
      else {
        c.translate(p.x, p.y); c.rotate(p.rot);
        c.fillStyle = p.type === 'web' ? '#ff7a1a' : '#f4f0e4';
        c.fillRect(-p.r, -p.r * 0.4, p.r * 2, p.r * 0.8);
      }
      c.restore();
    }
    c.restore();

    // floating notes
    c.save();
    c.textAlign = 'center'; c.lineJoin = 'round';
    for (const f of g.floats) {
      const p = OT.toScreen(f.x, f.y);
      c.globalAlpha = Math.min(1, (2.2 - f.age) * 1.5);
      c.font = '700 19px ' + FONT_SIGN;
      c.lineWidth = 5; c.strokeStyle = 'rgba(30,28,38,.9)'; c.strokeText(f.text, p.x, p.y);
      c.fillStyle = f.color; c.fillText(f.text, p.x, p.y);
    }
    c.restore();
    if (Math.abs(g.turn) > 1.2) {
      c.save(); c.globalAlpha = Math.min(0.9, Math.abs(g.turn) / 6);
      c.font = '700 26px ' + FONT_SIGN; c.textAlign = 'center';
      c.lineWidth = 6; c.strokeStyle = 'rgba(30,28,38,.9)'; c.fillStyle = '#f2c230';
      const s = g.turn < 0 ? '◀ LOAD SLIDING BACK' : 'LOAD SLIDING FORWARD ▶';
      c.strokeText(s, W / 2, H * 0.3); c.fillText(s, W / 2, H * 0.3);
      c.restore();
    }
    if (g.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + g.flash * 0.5 + ')'; c.fillRect(0, 0, W, H); }
  };
})();
