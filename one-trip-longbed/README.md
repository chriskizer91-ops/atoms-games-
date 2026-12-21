# One Trip, Guaranteed! (Longbed)

A second take on the same brief as `../one-trip-guaranteed/`: one pickup, a few ratchet straps and an entire apartment. This is the version with the illustrated desert look. It is one self-contained file; open `index.html` in a browser.

The first commit of this folder is the game exactly as provided. The second adds deeper load mechanics while leaving the art, interface and controls alone.

## What the mechanics pass changed

| Area | Before | Now |
|---|---|---|
| Straps | One strap welded one piece to the bed and made it immune to damage. | A strap runs from rail to rail over the piece it is tied on and presses on everything under its path, so one strap can pin a stack. It holds by tension and friction. Select the piece to loosen or tighten it (snug, tight, cranked). Straps can go slack if the load settles and can snap if the load is thrown at them. |
| Crushing | Only knocks did damage. | Each fragile piece can carry a limited weight. Stack too much on it, or crank a strap over it, and it is crushed during the drive. The balance read-out and the selected piece show the load while packing. |
| Cushioning | None. | Landing on the loveseat, armchair or bear takes most of the sting out of a knock. |
| Sudden stops | Nothing ever made you brake. | Traffic lights that change as you approach, and stop signs. Running either is a fine. The brake now bites harder the longer it is held, so early braking is gentle and a late stop throws the load forward. |
| Money | Paychecks were only a score. | Paychecks go in a bank. The parts counter (from the title screen, the pause menu or a receipt) sells extra straps, shock absorbers, a bed liner, moving blankets and heavy-duty straps. |
| The client | One hidden last item per job. | From the third job on, the client remembers two more things, one after the other. |

Everything new lives in one block near the end of the file, headed "Load mechanics"; the rest are small edits where the existing code calls into it.

## What the rendering pass changed

Aimed at the more cinematic look of a reference build (Redline County). The models, textures and interface are the originals; what changed is how the frame is lit and finished.

| Area | Before | Now |
|---|---|---|
| Frame | Drawn straight to the screen, highlights clipped at white. | Drawn into a floating-point buffer with 4x anti-aliasing. Bright areas bloom, a film-style curve rolls highlights off, then a split-tone grade, light sharpening, vignette and grain. Each place has its own grade (the sunset roads run warm). |
| Shadows | Only the truck and its load cast real shadows; scenery had painted blobs. | On the road the sun's shadow map covers the roadside, so buildings, trees, poles and signs throw real shadows across the asphalt. The light moves in whole shadow texels so they do not shimmer. |
| Lamps | Flat colour. | Brake lights and traffic lights are brighter than white and glow. |
| Road | Flat shading. | The asphalt grain bends the shading normal, so the surface has relief. |
| Effects | None. | Tyre dust (thick on the verge), exhaust when pulling away, bursts on potholes, kerbs and landings, a cloud where lost cargo lands, sparks for coins. |

Battery mode and the low-power fallback skip all of this and draw as before. The code is the block headed "Cinematic look" near the end of the file.

Not matched from the reference: its photoreal vehicle models, procedural sky and clouds, and its own renderer. Getting there would mean new models and textures rather than more shading.

## Checked

Scripted headless runs: loading, strapping, tightening, the shake test, crushing, the parts counter, both signal types, and full autopilot drives of jobs 3 and 6 with and without straps. In those runs an unstrapped tall load lost pieces at the first hard stop, tight straps delivered it intact at a careful pace, and fast driving snapped straps.

Not checked: play by a person, and sound. Expect the numbers (strap strength, crush limits, prices) to need tuning.
