# One Trip, Guaranteed

A side-view physics sandbox, about twenty minutes long. You are an independent mover with one pickup, a few ratchet
straps and a promise to do every job in a single trip. Stack the apartment into the bed, tie it down, drive it across
town, and get paid for what survives.

Open `index.html` in a browser to play. No build step.

## How it plays

**Loading.** Drag furniture from the curb into the truck. `Q` / `E` or the mouse wheel turn what you are holding, `R`
squares it up. Click an orange hook and then a second hook to throw a strap over everything between them; click a hook
and then an item to tie that one item down. Click a strap to tighten, loosen or remove it. The client keeps bringing out
things that were not on the quote.

**Driving.** `→` / `D` is gas, `←` / `A` is brake (tap for gentle, hold for hard, hold at a standstill to reverse).
Potholes, speed bumps, rail crossings, cobbles, sharp turns, red lights and ducks all test the load. Park in the
driveway at the far end.

**Getting paid.** Each item pays its fee scaled by condition. Wrecked or lost items cost half their fee, items left on
the curb cost $25, and delivering everything adds 20%. Between jobs the parts counter sells extra straps, tougher
webbing, a suspension rebuild, a bed liner, a tailgate cage and a headache rack. Rent is due after job five.

## Files

| File | What it holds |
|---|---|
| `index.html` | Page, HUD markup and all CSS |
| `js/data.js` | Furniture (shape, mass, fee, fragility), the five jobs and their routes, upgrades |
| `js/game.js` | Simulation and rules: truck, suspension, straps, damage, driving, paperwork, input |
| `js/draw.js` | Canvas renderer: street, truck, furniture, signage |
| `js/audio.js` | Synthesised sound effects (no audio files) |
| `vendor/planck.min.js` | planck.js 1.4.2 (Box2D port, MIT), used when the CDN copy is unreachable |

## Notes on the simulation

- Physics is [planck.js](https://github.com/piqnt/planck.js), stepped at 120 Hz. Units are metres and kilograms.
- A strap over the load is the convex hull of everything above the line between its two hooks. When that path is longer
  than the strap, tension presses down on every corner it wraps and pulls on both hooks; past its rating the strap snaps.
- Damage comes from impact shock per kilogram, from sustained crushing (weight or strap pull beyond what an item can
  carry) and from dragging on the road. Mattresses, couches and rugs cushion what touches them.
- Sharp turns push the load along the bed with a force that grows with the square of speed. Rough surfaces shake the
  whole bed harder the faster you cross them.
- Routes are written in a small text language in `js/data.js` (`f30 p b L u30:1.6 …`); the key is in a comment there.
- Progress (job number, cash, upgrades) is saved in the browser's local storage.
