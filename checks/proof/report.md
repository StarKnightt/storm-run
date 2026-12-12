# world-check report

- URL: http://127.0.0.1:4176/?hud=0
- Renderer: ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 (0x00002808) Direct3D11 vs_5_0 ps_5_0, D3D11)
- FPS: 200 (p95 frame 5 ms)
- Cameras: hero, wide, deck, motion, beacon, harbour
- References: 28

## Must fix
- Nothing.

## Look at these
- [hero] More saturated than the references (0.426 vs 0.231).
- [wide] Darker than the references (0.327 vs 0.492).
- [wide] Flatter than the references (contrast 0.125 vs 0.226).
- [wide] More saturated than the references (0.432 vs 0.231).
- [deck] Darker than the references (0.171 vs 0.492).
- [deck] Flatter than the references (contrast 0.101 vs 0.226).
- [deck] More saturated than the references (0.612 vs 0.231).
- [motion] Darker than the references (0.224 vs 0.492).
- [motion] Flatter than the references (contrast 0.133 vs 0.226).
- [beacon] Darker than the references (0.195 vs 0.492).
- [beacon] Flatter than the references (contrast 0.099 vs 0.226).

## Next

Open contact-sheet.png. Put each shot next to the closest reference and go through the slop list in SKILL.md.
Write down every difference you can name (light direction, shadow color, fog density, grass color, scale), fix the biggest one, and run world-check again.
The numbers above catch broken renders. Your eyes catch slop. Use both.
