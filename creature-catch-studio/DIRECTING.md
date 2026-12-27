# Directing a Creature Catch film

A film is a list of shots in `films/`. Each shot loads one scene of the game's own viewer (character, place, light, effects) and films it with a cinema camera, in time with a song.
Pictures are 1920 x 864 (20:9, fills a phone held sideways), 30 a second.

## Look before you render
```
node stills.js silence_before_the_drop:act2 out/silence out/look/act2.jpg --shots toad --n 6 --cols 3
node stills.js silence_before_the_drop:act2 out/silence out/look/act2.jpg --at 19.9,20.4,21.0
```
`--shots a,b` or `name*`, `--n` pictures per shot, `--at` exact song seconds, `--size 1920x864 --full` for full size. About 5 s per shot plus .5 s per picture. Look at the result with the Read tool.

## A shot
```js
S.add('name', from, to, {            // song seconds; shots of a film must join without gaps
  hero:'infernotoad',                // folder in creature-catch/characters: its place, light and effects come with it
  place:'solarion',                  // OR a place without its owner (hero hidden, actors come from guests; hero:'x' not needed)
  idle:{clip:'Idle',from:1.2,rate:1},// what it does when no clip is running (any looping clip: 'Fly','Walk','Swim'...)
  clips:[['MagmaSlam',{on:19.8,hit:1.15,rate:1,fade:.18,hold:false}]],  // second `hit` of the clip falls on song time `on`; from: start inside the clip; loop:true; hold:true stays on the last pose
  guests:[{id:'player-a',at:[1,0,.5],turn:-40,size:1,clips:[...],idle:{...},path:(T,S)=>({at,turn,tilt,roll,size}),effects:false}],   // more characters, metres, degrees
  cfg:{exposure:.9,fog:{...}},       // overrides of the character's model.json
  warp:T=>1,                         // speed of the world against the song: .1 almost frozen, 1 normal, 2 fast. Clips still hit on time
  cam:q=>({yaw,pitch,dist|k,aim,shift,fov,roll,shake,focus,pos,minY}),
  look:{...},                        // the lens and the colour room, list at the top of studio/post.js
  lights:[{type:'point'|'dir'|'spot',color,power:n|q=>n,range,pos,target,shadow}],     // extra lamps
  motes:{kind:'dust|snow|ember|petal|spark|leaf|bubble',n,color,color2,size,box:[x,y,z],vel,ahead,power},   // or a list
  each:(q,L,S)=>{S.dim(key,env)},    // every picture: S.dim(.1,.2) turns down the scene's own lamps and sky light; L.lights[name], L.scene
  setup:(L,S)=>{...},                // once after loading: L.hero.root, L.guests[i].holder, L.scene, L.set.scene; add own three.js objects with L.scene.add
  sub:q=>1, warm:2.2, show:{objectName:false}
});
```
`q` = `{T song time, t seconds since the cut, u 0..1, left, hero, guests, bone(name,offset), at (where the hero stands), drum(kind,pre,post) 0..1}`.
- Camera: without `aim` it looks where the viewer looks. `k` multiplies the viewer's distance (.7 = closer). `aim` can be `q.bone('head')` (a Vector3; `.lerp()` it with a fixed point or it copies every tremble). yaw 0 = the front of the creature (+z), 90 = its left side; pitch negative = from below. `pos:[x,y,z]` places the camera freely.
- `S.mix ss io out inn keys hit wob V3 cl` are helpers (studio/stage.js). `S.hit(T,T0,pre,post)` swells into a beat and rings out. `S.drum(T)` follows the low drums.
- `S.WORDS.push({text,a,b,y,x,size,font:'Cinzel'(700)|'Lilita'(400)|'Baloo'(800),weight,track,power,fill:[...],dark,in,out,grow})`.
- `sub:3` draws every picture three times across the shutter: true motion blur on fast limbs, three times the cost. Only for the fastest half second.
- Where a clip strikes: look at `effects`/`events` in the character's `model.json` (phases 0..1 of the clip), or make 8 stills across it. `characters/INDEX.csv` lists clips and lengths, `characters/<id>/sheet.png` and `hero.png` show them. `player-a`, `embroak`, `crystalwyrm` are in `toolkit/web/chars/`.

## Taste
- Vivid and epic: strong silhouette, bright subject against a darker or complementary background, rim light, depth (something near, something far), air you can see (motes, haze, shafts).
- The face or the outline must read within a third of a second. The subject is large; nothing important is cut off by accident; never look through the ground or a rock (check!).
- The camera always moves, slowly or fast, with one clear idea per shot (push in, rise, orbit, crane down). Low angles make things big. Neighbouring shots differ in size (wide / close), direction and colour.
- The strike lands ON the drum. Movement swells before the beat; nothing snaps, nothing jumps. Shake is small (.1 to .5) and rings out.
- Highlights keep their colour: if a face or wing burns out to flat yellow or white, lower `expo` or `bloom`.
- Full-screen flashes: at most `flash:.35`, at most 2 in any second. No strobing.
- Creatures are realistic with big eyes, people are matte cartoon: nobody gets shiny skin. Capture **cubes**, never balls. Family-friendly: mighty, never cruel.
- Faces: check the eyes are open at the moment that matters (idle blinks). 
