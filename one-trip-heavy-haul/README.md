# One Trip, Guaranteed! Heavy Haul

A pickup, a trailer, a few ratchet straps and somebody's entire house. One self-contained file: open `index.html` in a browser.

The first commit of this folder is the game exactly as provided. The overhaul rebuilds the physics and the driving, adds traffic and scoring, and gives the picture a finishing pass. The art, models, routes and interface are the originals.

## Driving

The truck runs on **Redline County 6's own vehicle core**: its tyre curve, springs, dampers, engine, gearbox, brakes, steering filter and chase camera, with its pickup's numbers and this truck's wheelbase and track. The packaged core is `src/core.gen.js`. Hauling adds, in `src/haulrig.js`:

- Cargo is real mass. Where it sits moves the centre of gravity and changes the inertia, so a load changes how the truck stands, stops, leans and turns.
- The trailer is its own rigid body on a ball hitch, with its own sprung axle and tyres. Nothing scripts its behaviour: it sways when loaded behind the axle at speed, pushes under braking, and can jackknife.
- Potholes, speed bumps, ramps and the verge are shapes in the road that each wheel climbs. Rollovers, jumps and hard landings follow from that.
- Crashes share momentum between the truck, the trailer and whatever was hit, and the cargo feels them.

**Controls.** Gas is half throttle; tap twice for all of it, or on a phone slide the thumb up. Hold the brake at a standstill to back up. Steer with the arrows or by dragging across the road.

**Grip.** Redline County starts every drive at 200% traction. By default this game keeps the steering response that gives and puts it on the grip a real tyre has. "Redline 200%" in the Steering panel is the doubled grip itself.

Measured with the truck empty, against Redline's pickup:

| | Redline | Here |
|---|---|---|
| 0 to 60 mph | 6.8 to 7.0 s | 7.0 s |
| 60 to 0 mph | 44 to 46 m | 45 to 47 m |
| Cornering at 20 m/s, 200% grip | 1.11 g | 1.09 g |

## Cargo

Each bed is a Rapier physics world (`src/phys.js`) that feels exactly what the drawn bed does: linear and angular acceleration at every point, true weights, 9.81 m/s². Pieces have compound shapes (`src/colliders.json`), so a box fits between the arms of a sofa. Straps pull in newtons along their path over the load and hold by pressure and friction, so a strapped piece stays put until its limit and then breaks loose. Damage is the speed change of a knock, or sustained weight above what a piece can carry.

## Game

- Traffic that keeps its distance, signals, stops for lights and moves over for the horn (`src/game.js`).
- Three stars per job: everything arrives, 93% intact, on time. The time allowed counts the lights, bumps and barricades on the route. A ride meter pays for smooth driving, and the receipt says what went wrong, when and why.
- Nine truck parts that change the simulation (dampers, springs, tyres, trailer brakes and so on).
- Settings: hands-on steering or Bend assist, real grip or Redline's.

## Picture

`src/look.js` draws the world into a floating-point buffer, then adds contact shading, bloom, sun shafts, a filmic curve and a grade for each time of day. The sun's shadow map covers the roadside while driving. Battery mode skips all of it.

## Building

`index.html` is generated: `tools/build.py` applies the anchored edits in `tools/edits_*.py` to the original (the first commit of `index.html`, passed as an argument) and inserts the modules from `src/`.

```bash
git show 4904d28:one-trip-heavy-haul/index.html > /tmp/heavy-haul-original.html
```

```bash
python3 tools/build.py /tmp/heavy-haul-original.html
```

`tools/rig-test.cjs` and `tools/phys-test.cjs` check the truck and the cargo against known figures in Node. `tools/run-jobs.cjs` drives whole jobs with an autopilot in a headless browser, and `tools/play-test.cjs` clicks through every mode with real input.
