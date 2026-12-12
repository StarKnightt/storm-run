# Storm Run progress

The goal is recorded in GOAL.md. Stop visual revisions after the first zero-MAJOR verdict or after round 6. Keep each set of six cameras and each independent verdict. Do not push.

## Preparation

Kept all 12 existing images and the original credits file. Recovered source rows, added Commons photographs and recorded shot targets in refs/OBSERVATIONS.md. The host has an NVIDIA RTX 4060. The browser and film dependencies are installed. Check for the other project's ffmpeg before rendering.

## Round 1

Saved six 1920 × 1080 screenshots in checks/round-1/. A separate critic compared them to real photographs with image-only access.

The critic counted 10 MAJOR issues by view.

- Hero (2) had a thick neon lightning outline and faceted headlands.
- Wide (2) showed the keel suspended clear of the wave and flat triangular cliffs.
- Deck (2) showed water cutting through the floor, and an overly polished helm without contact shadows.
- Motion (1) showed beads and smoke in place of breaking spray.
- Beacon (1) had geometric black cliffs with little surf.
- Harbour (2) had repeated unfinished boats and houses, and missing water reflections.

Minor issues included high stern, painted foam, lighthouse stripe, hanging lines, ring marks and pristine windows.

Next pass will constrain hull motion to the swell, exclude the ocean from the hull, refine hardware, spray and lightning, replace the rock field and add harbour detail with planar reflections. Resume with npm run dev then npm run round -- 2 after the fixes.

## Round 2

Saved six 1920 × 1080 screenshots in checks/round-2/. A separate critic compared them to real photographs with image-only access.

The critic counted 4 MAJOR issues. Hero and Motion had none. Wide had spiked cliffs, Deck had toy-like controls, Beacon had floating spray ribbons and Harbour had repeated generic buildings and boats. Minor notes included a high stern, too much occlusion in Wide, blurry dial and loose stays, mist and runoff spacing, pristine tower finishes and aliasing in reflections.

Live Chrome on the 4060 at 1080p passed steering, throttle, camera, restart and arrival tests. The largest upward hull offset fell from 5.66 m to 0.41 m.

Next pass will change the rock shapes and shore plumes, machine and weather the controls, add varied harbour silhouettes and improve reflection sampling. Keep camera presets and run npm run round -- 3.

## Round 3

Saved six 1920 × 1080 screenshots in checks/round-3/. A separate critic compared them to real photographs with image-only access.

The critic found 1 MAJOR issue. In Harbour the moored boats still had blank hulls, repeated fenders and simple wheelhouses. The other five views passed at MAJOR level. Minor notes covered stern contact, cloudy foam, cliff smoothing, wave occlusion, line terminals, wood sheen, spray, tower finish, surf density and window repetition.

Next pass will give the fleet individual hulls and deck fittings, soften the uniform window pattern and address the smaller visual notes before npm run round -- 4.

## Round 4

Saved six 1920 × 1080 screenshots in checks/round-4/. A separate critic compared them to real photographs with image-only access.

**0 MAJOR issues. Visual stop rule reached.** The separate image-only critic confirmed all six shots had no MAJOR issues. The fleet now has distinct silhouettes, fittings and hull finishes.

Remaining minor observations were a high-looking stern and soft foam in Hero, cliff smoothness and a heavily obscured hull in Wide, rail fastenings and bright lantern glass in Deck, regular side spray in Motion, surf density in Beacon and repeated gables and a loose mooring in Harbour. The loose mooring was independently spotted in the full-size screenshot during review and connected to its actual piling. The fixed screenshots preserve what the critic saw. The live audio scheduler now uses queued Web Audio buffers.

Stop the critic loop here. Remaining delivery tasks are final browser verification, film render after the process check, encoding verification, documentation and a local commit without a push.

## Final delivery

- Kept the round 4 stopping point. No further critic rounds were run.
- The headless Chrome check used the RTX 4060 and reported 200 fps at 1920 × 1080. The six-camera check of the built game returned no must-fix findings, console or page errors, camera failures or failed requests. See checks/proof/report.json and checks/proof/performance.json. The first checker used software rendering. The final checker selected installed Chrome and D3D11 with the same world-taste tests.
- Diagnostics flagged lower brightness and contrast and higher saturation in some night views than across the mixed reference set. The dark crossing and local warm lights were retained. The saved contact sheet, side-by-side comparison and quarter-speed strip are under checks/proof/.
- Steering, throttle, camera, restart and automatic harbour arrival passed. The default crossing reached the shelter at 52.7 s. Recorded minimum and maximum hull elevations were −3.44 m and 4.25 m.
- No FFmpeg process was present at the final preflight on 12 December 2026 at 23:27:06 IST. The first long attempt was stopped for high GPU memory use. The replacement ran all 3,900 frames in 204 seconds, with full 3840 × 2160 frames downsampled to 1920 × 1080. The final recording is media/Storm-Run.mp4. The existing ignore rule keeps the video local. Its poster, metadata and checks are tracked.
- Verified 65.000 seconds at 60 fps, 45.02 Mbps H.264 video, 48 kHz stereo AAC, no black or repeated frames at 64 × 36, and quieter harbour audio. See checks/proof/film.json for the checksum and checks/proof/film.jpg for samples.
- PROMPT.md and GOAL.md have identical bytes. The deliverables are ready for the requested local commit. Do not push.
