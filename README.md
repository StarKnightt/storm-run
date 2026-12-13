![Mairi climbing a breaking swell beneath a fork of lightning](checks/round-4/hero.jpg)

<p align="center">
  <a href="https://buymeacoffee.com/prasenx"><img src="https://raw.githubusercontent.com/StarKnightt/StarKnightt/main/assets/support/bmc-button.png" alt="Buy me a coffee" height="44"></a>&nbsp;&nbsp;<a href="https://github.com/sponsors/StarKnightt"><img src="https://raw.githubusercontent.com/StarKnightt/StarKnightt/main/assets/support/github-sponsor.svg" alt="Sponsor on GitHub" height="44"></a>
</p>

# Storm Run

Take the wooden fishing boat *Mairi* through a night squall, pass the lighthouse on your right and steer between the red and green lights into harbour.

## Play

Play it in your browser: https://starknightt.github.io/storm-run/

To run it locally:

Use Node 22.19 or newer with npm and a WebGL 2 browser. The game uses floating-point render targets and works best with hardware acceleration enabled.

```sh
npm ci
npm run dev
```

Open the address Vite prints, normally [localhost on port 5173](http://localhost:5173/). The boat is already underway. Press a key or click to enable sound. Lightning causes brief bright flashes.

| Control | Action |
| --- | --- |
| W / â†‘ | Increase throttle |
| S / â†“ | Reduce throttle, then reverse |
| A / â† and D / â†’ | Turn to port and starboard |
| C | Switch between the chase camera and the wheel |
| R | Restart from open water |

Releasing the throttle keys holds the setting. Releasing the steering keys centres the rudder. The initial heading points into the channel. Beyond the headland the motor idles down, the waves settle and dawn breaks. Press **R** to sail again.

`npm run build` produces a self-contained `dist/index.html`. The runtime makes no requests to asset hosts. Add `?hud=0` for a clean frame. For a still, use `?cam=hero&hud=0` or substitute `wide`, `deck`, `motion`, `beacon` or `harbour`. Press **R** to resume play from the start.

## Watch

[Storm Run, 65 seconds](media/Storm-Run.mp4) opens on the lightning strike. Each of the 3,900 frames starts at 3840 Ã— 2160, then four samples are averaged per output pixel for 1920 Ã— 1080 at 60 fps. The encoder targets 45 Mbps H.264 with stereo AAC. [Recording metadata](media/recording.json) gives the measured stream properties.

Run `node tools/verify.mjs` to decode and check every frame and the soundtrack. [Film checks](checks/proof/film.json) include a SHA-256 checksum.

The MP4 stays local under the repositoryâ€™s existing ignore rule. To recreate it, keep the dev server running and use `npm run film` in another terminal with Chrome installed. On Windows the renderer checks for an existing jeep-howto FFmpeg process before capture and waits a minute between checks if busy. The film uses a fixed simulation clock and a scripted camera. Frames cross the loopback interface as high-quality JPEGs. The stereo track is generated from the same simulation at 48 kHz.

## How it works

- Nine long wave components share their phases between physics and graphics. The hull samples bow, stern and beam heights and follows the moving surface with damped heave, pitch and roll. The impact strength controls deck wash, spray and sound.
- Two GPU Fourier wave bands add shorter wind waves, horizontal displacement and changing slopes. A history of local wave compression drives whitecaps. The shader adds wind streaks, rain impacts, boat wake, broken highlights and reflections in sheltered water.
- Lightning illuminates the clouds, sea and boat. A rotating light sweeps through the rain from the headland. The Web Audio mix combines rain, wind, engine pulses, timber creaks, waves and delayed thunder.
- The hull, wheel, compass, canvas, stays, shore, tower, houses and fleet are generated in Three.js. Only the sky panorama and surface textures are external artwork.

## Verification

With the server running, `npm test` exercises the keys, checks the wave transform, simulates arrival and measures live frame timing in Chrome. `node tools/framing.mjs` samples the film once per second. `npm run round -- N` records six fixed views for an unused round number from 1 to 6. Earlier rounds are protected from overwrite.

[World-taste contact sheet](checks/proof/contact-sheet.png) Â· [Hero and reference photos](checks/proof/comparison.jpg) Â· [Quarter-speed motion strip](checks/proof/motion.jpg) Â· [Film frames](checks/proof/film.jpg)

The independent image-only critic counted **10 â†’ 4 â†’ 1 â†’ 0 MAJOR issues**. The loop stopped at [round 4](checks/round-4/six.jpg). See the [round log](PROGRESS.md), [visual targets](refs/OBSERVATIONS.md) and [original brief](PROMPT.md). One foreground swell hides much of the boat in the wide still. The stern can look high in the opening shot, and the spray and waterfront architecture retain some repetition. The moving camera lifts over intervening waves.

## Credits

All three [Poly Haven](https://polyhaven.com/) sources are CC0. The bundled JPEGs are local texture copies prepared for the game.

| Asset | Creators | Use |
| --- | --- | --- |
| [Overcast Soil (Pure Sky)](https://polyhaven.com/a/overcast_soil_puresky) | Sergej Majboroda and Jarod Guest | Cloud detail and environment lighting |
| [Wood Planks](https://polyhaven.com/a/wood_planks) | Amal Kumar | Timber colour and normal maps |
| [Rock Face 03](https://polyhaven.com/a/rock_face_03) | Dario Barresi and Rico Cilliers | Cliffs, masonry and surface wear |

The comparison pairs the game with [Lightning storm over the Caribbean](https://commons.wikimedia.org/wiki/File:Lightning_storm_over_the_Caribbean.jpg) by Keith Pomakis ([CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/)) and [Fishing Boat in the Waves](https://commons.wikimedia.org/wiki/File:Fishing_Boat_in_the_Waves.jpg) by Amdadphoto ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)). Both are scaled to fit.

The [Wikimedia Commons credits](refs/CREDITS.md) list each reference, author, licence and original file page. These images are for visual comparison only and stay outside the game and film. Three paintings and an unrelated original photo were preserved with the initial collection. All sound is synthesized.

Made with [Three.js](https://threejs.org/), Vite, Playwright and FFmpeg. The project adapts the world-taste starter, noise helpers and check hook by Prasenjit Nayak ([MIT licence](tools/kit-license.txt)) and the installed Three.js spectral ocean example for the Fourier transform, spectrum and wave cascade. The browser and recording tools follow the local Jeep Pass workflow.