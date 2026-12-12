# Vinyl Rabbit

Drop a song on the record. The song becomes the road.

A web game for phones and computers: a run built on momentum and speed, timed to the rhythm of a song you choose.
The stage is generated from the audio file you upload. Everything runs in the browser (WebGL 2 + Web Audio), with no server and no libraries.

## How it plays

- **Hold** (Space / mouse / finger): dive. The rabbit gets heavy, sticks to the ground, gains speed on downslopes and falls faster in the air.
- **Release**: light. The rabbit floats and launches by itself off every lip.
- **Steer**: ← → / A D, or drag / tilt on a phone (a quick sideways drag steers without diving).
- **Land on the downslope, on the beat** → PERFECT: speed, combo, and charge for the needle.
- **Needle drop** (E / Shift / two fingers / the round button): the rabbit dissolves into liquid light, gets faster, and scores double.
- Losing momentum muffles the song. A glowing needle runs ahead to show where the song is; the groove pulls you gently back to it.

## How a stage is made (`js/analysis-worker.js`, `js/level.js`)

1. The file is decoded and analysed off the main thread: an STFT with onsets in four bands (kick, bass, snare, hat — the same four voices as Docktave's BeatAnalyzer), tempo from an autocorrelation, a beat grid from Ellis' dynamic-programming tracker, an energy curve, bars, and drops.
2. Every moment of the song gets an ideal speed (calm = slower, intense = faster). Integrating it gives the needle, S(t).
3. Each hill is a small ski jump: ramp → lip → a dip under the ballistic arc → a landing point on the beat. At the song's own pace, an undived jump lands a touch late; a well-timed dive lands on the beat, along the slope.
4. Intense passages slope downhill and calm ones climb (as in Audiosurf). A drop gets a big kicker. Hats place light motes along the arcs, and strong snares in hot passages leave scratches to steer around.

## Look

The liquid light is Docktave's ink fluid (stable fluids carrying coloured ink, kept moving by curl noise and stirred by the beats, drawn as light: `1 − exp(−1.7k)`, glow, glints) moved to the GPU (`js/fluid.js`). One fluid swirls on the record, and a wider one wraps the sky.

## Files

| file | what |
|---|---|
| `index.html`, `style.css` | page, HUD, results |
| `js/main.js` | rendering, the room and the cutscene, play, camera, input |
| `js/sim.js` | the rabbit's movement and judgement (headless, tunable) |
| `js/level.js` | song analysis → road |
| `js/analysis-worker.js` | the analysis itself (Worker) |
| `js/fluid.js` | liquid light on the GPU |
| `js/shaders.js` | sky, road, rabbit, room, record, glow, post |
| `js/rabbit.js` | the rabbit: ellipsoids, hop cycle, liquid shader |
| `js/audio.js` | song playback (momentum low-pass), crackle, scratch, chimes |

Run locally with any static server, e.g. `python3 -m http.server`, then open `http://localhost:8000`.

Debug views of the road shader: `?debug=1` (base) `2` (reflection) `3` (sheen) `4` (normals).

Vinyl Rabbit by Tomash.
