# Creature Catch Studio

A film studio for the 3D cast of **Creature Catch**. Give it a song: it finds the beat with [Lantern](https://github.com/chriskizer91-ops/lantern-engine)'s listener, then films the game's own creatures, people, places and effects so that every roar lands on a drum.

First film: **Silence Before the Drop**, the trailer (1:46, 1920 x 864, 30 pictures a second).

## Just ask (no code needed)

Open a chat with Claude, attach the repositories `atoms-games-`, `lantern-engine` and `creature-catch` and a song, and say something like:

> Make a new Creature Catch film to this song.

or, about the trailer: "make the silence longer", "I want Starlynx in the finale", "make a 30 second version".

## What makes it look better than the game

The models, places and special effects are the game's own. The studio adds what a cinema camera adds (`studio/post.js`): 16-bit light, depth of field, haze that lies on the ground, light shafts from the sun and moon, motion blur, a wide soft glow, lens streaks, dust and embers in the air, and a colour grade per shot. One picture takes about a second to draw, so this is for films, not for playing.

## What is in here

| File | What it does |
|---|---|
| `song_cut.py` | shortens a song on its bar lines and lets Lantern listen to the result |
| `studio/open.js` | opens the set without a screen; reads the art from the `creature-catch` folder beside this repository |
| `studio/stage.js` | loads characters and places, plays their moves so that the strike falls on the beat, moves the camera, draws the words |
| `studio/post.js` | lens, light and colour |
| `films/` | the films: `silence_before_the_drop.js` and its eight acts |
| `stills.js` | contact sheets, to look before rendering |
| `render.js`, `finish.py` | all pictures, then the film with its sound |
| `sheet.py` | looks at pictures that are already drawn, and measures jumps and burnt spots |
| `DIRECTING.md` | how to write a shot, and the taste rules |

**No art is stored here.** The characters stay in the private `creature-catch` repository; this folder only holds the instructions for filming them. Finished films go to `out/`, which is not committed.

## For anyone at a keyboard

```
apt-get install -y libegl-mesa0 libgl1-mesa-dri      # a painter several times faster than the browser's own
npm install                                          # three.js and the letters
sh ../../lantern-engine/setup.sh K                   # the listener (its folder: LANTERN=...)

python3 song_cut.py song.mp3 out/silence "0:67.797,91.797:115.797,151.797:159.797,173.797:179.76"
node stills.js silence_before_the_drop out/silence out/look/all.jpg --n 1 --cols 6
node render.js silence_before_the_drop out/silence out/silence --workers 2      # carries on where it stopped
python3 finish.py out/silence out/silence --name "Creature Catch - Silence Before the Drop" --phone
```

`creature-catch` and `lantern-engine` are looked for beside this repository; `CREATURE_CATCH=` and `LANTERN=` name other folders. To redo a shot after changing it, delete its pictures (`out/.../shots.json` lists them).

Before a film is shown to anyone, run `python3 <lantern-engine>/tests/flash.py film.mp4`: no more than 3 flashes in a second. The trailer measures 3, which is the limit, so warn people who are sensitive to flashing light.
