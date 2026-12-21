# One Trip, Guaranteed*

A 3D physics sandbox about a struggling independent contractor who promised to move an entire apartment in one pickup truck. Stack the furniture, tie it down with a limited number of ratchet straps, and drive it across town. Every pothole, sharp turn and sudden stop tests your engineering; the paycheck depends on what survives.

About 20 minutes: five jobs, a shop between them, and a career summary at the end.

*Not a guarantee.

## Play it

The game is plain HTML and ES modules with no build step, but browsers do not load modules from `file://`, so serve the folder:

```bash
node tools/serve.mjs
```

Then open http://localhost:8765/.

## How it plays

| Phase | What you do |
|---|---|
| Load | Drag furniture from the curb into the bed. A carried item hovers where it would come to rest, so stacking is precise. `Q`/`E` turn, `R` tip, `F` roll. The client brings things out in waves, and always remembers one more thing when you try to leave. |
| Strap | `T` for strap mode, then click two yellow anchors to run a strap over the load. Select a strap to tighten or loosen it. Tight straps hold; too tight crushes fragile things. `G` drops the tailgate for a longer bed. |
| Drive | `W`/`↑` gas, `S`/`↓` brake (progressive), `Space` emergency stop, `A`/`D` change lanes, `C` camera. Potholes, speed bumps, cobblestones, traffic lights, a freight train, a hill, a double-parked van and the occasional runaway shopping cart. |
| Get paid | Damage, lost items, things left on the curb and traffic fines come out of the fee. On-time and spotless deliveries earn extra. |

Touch works too: tap an item to pick it up, tap where it should go, pinch and two-finger drag for the camera, on-screen pedals for driving.

## How it works

| File | Role |
|---|---|
| `js/cargo.js` | Cargo physics (Rapier). Everything is simulated in the truck's own frame: the bed never moves, and driving is felt as a changing gravity vector. Also the strap model (a taut string over the load's height profile) and the damage model (impact spikes and slow crushing, cushioned by soft neighbours). |
| `js/drive.js` | Truck dynamics, suspension, road hazards, fines, the chase camera, and a second physics world for anything that falls off. |
| `js/loading.js` | Loading-phase interaction: orbit camera, pick/rotate/place, straps, the client's waves. |
| `js/route.js`, `js/world.js` | Route geometry from straights and arcs; the low-poly town built along it. |
| `js/items.js`, `js/truck.js`, `js/jobs.js` | Furniture catalogue, the truck, and the five jobs with their upgrades. |
| `js/main.js`, `js/ui.js`, `js/audio.js` | Game shell, panels and HUD, synthesised sound. |
| `vendor/` | three.js r170 and Rapier 0.21 (`rapier3d-compat`), unmodified. |

## Testing

`tools/smoke.cjs` plays all five jobs end to end in a headless browser with a deliberately sloppy auto-packer and an autopilot, and fails on any page error or unfinished job.

```bash
node tools/serve.mjs &
```

```bash
NODE_PATH=/opt/node22/lib/node_modules node tools/smoke.cjs
```

## Known limits

- Balance was tuned with scripted loads and an autopilot, not with many human playthroughs. Expect rough edges in difficulty, especially on the last two jobs.
- Straps are a force model, not simulated rope: they press on whatever sticks up highest between two anchors.
- Progress is saved in the browser's local storage only.
