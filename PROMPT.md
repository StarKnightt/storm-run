Before you start: install the skill this prompt uses with `npx -y skills add StarKnightt/world-taste -y`, then read its SKILL.md and follow it.

﻿# Storm Run — goal

Build a photoreal, playable browser game in three.js: you steer a small wooden fishing boat through a violent night thunderstorm at sea, toward a lighthouse on a rocky headland.

End state (the goal is met only when ALL are true):
- Runs from `npm run dev`, 60 fps on an RTX 4060 at 1080p, no console errors.
- The boat steers with WASD/arrows and has a throttle. It pitches, rolls and climbs real swells: waves 4-8 m high that the bow rises over and crashes down from, with spray over the deck and water running off it.
- The sea looks real at night: deep dark water, white foam on crests, wind streaks, rain hitting the surface, mist. Lightning flashes light up the whole sea and the cloud base for a moment. Thunder follows with a delay.
- The lighthouse beam sweeps across the waves and the boat. Reaching the harbour behind the headland ends the run: the storm calms, the sea flattens, first light.
- A boat lantern, a wet deck, a flapping canvas cover, rigging that sways. Rain, wind, engine, creaking wood and waves are all in the audio.
- Chase camera, plus C for a deck camera at the wheel.
- A 60-75 s cinematic recording at 1080p60 in `media/` (frame 0 is already a strong shot: the boat on a big wave lit by lightning or the beam, no black start), rendered at 2x supersample, encoded at 40-50 Mbps.

Method:
1. Use the world-taste skill. Download real reference photos (storms at sea at night, fishing boats in heavy swell, lighthouses in storms, lightning over the ocean) into `refs/` before building, with a credits file.
2. After each major pass, take screenshots from 6 fixed viewpoints into `checks/round-N/`.
3. Critic: a separate sub-agent compares each screenshot against the reference photos and lists what reads fake, as MAJOR or minor. It never edits code.
4. Fix every MAJOR, then repeat. Stop when the critic finds 0 MAJOR issues or after 6 rounds, whichever comes first.
5. Write README.md (with credits for any CC0 textures or photos used) and PROMPT.md (this goal, verbatim). Commit with the repo's local git config. Do not push.

Write progress to PROGRESS.md after each round so the work can resume if the PC shuts down.

## Note
Another video render (F:\jeep-howto) may be using the GPU. Before rendering the final film, wait until no ffmpeg.exe process from F:\jeep-howto is running (check every minute). Screenshots and checks are fine meanwhile.
13 reference photos are already in refs\ from an earlier start; keep them and add more.
