# One Brain Cell visual release review

The landing illustration sells a panicked, flailing office worker. The old in-game figure looked down at his shoes and held a rigid pose while standing through the interview chair. The overhauled character adds sleek comic-inked eyes with dual catchlights, sculpted folded collar lapels, an outlined sweeping tie, outlined fingers and cuffs, squash-and-stretch motion, and dynamic expressions for eating, heavy lifting, panic, and victory. All six rooms now share cohesive stylized materials, tailored time-of-day lighting, volumetric light shafts, floating dust motes, and a grounded comic target ring.

## Scoring

Scores reflect the full visual overhaul verified across desktop, mobile, and compact touch Chromium builds. A 1 blocks play, 3 looks unfinished, 5 works with obvious distractions, 7 holds up in ordinary play, 9 holds up in motion and on smaller screens, and 10 leaves no observable defect in the tested cases. Performance is scored on the measured desktop GPU only.

| Criterion | Before / 10 | First Pass / 10 | Final / 10 | Visual evidence and notes |
| --- | --- | --- | --- | --- |
| Character silhouette and expression | 5 | 8 | 9 | Sleek comic-inked eyes, folded collar, outlined purple tie, outlined fingers/cuffs, and continuous nape hair hold up in both `/inspect.html` and phone views. |
| Environment and storytelling | 4 | 7 | 9 | Bedroom replaces the office binder shelf with a cozy cubby + pink brain plushie; Breakfast adds subway tiles, fried-egg skillet, baguette crate, and woven placemats; Lunch adds a pizzeria specials chalkboard, copper cookware, and trattoria table; Gym adds neon marquee trim, kettlebell handles, bench, and stenciled 24" plyo box. |
| Lighting and time of day | 5 | 8 | 9 | Six distinct sun angles, warm key/cool fill/floor bounce pairs, volumetric light shafts, lamp halos, and drifting dust motes give sunrise, breakfast, office, noon pizzeria, sunset gym, and moonlight bedroom unmistakable moods. |
| Shadows and contact | 5 | 6 | 8 | Stronger grounded contact shadows anchor the swivel chair, couch, desks, beds, and props even on Low (shadow map off). |
| Materials and surface variety | 4 | 7 | 8.5 | Velvety Fresnel cloth sheen softens bedding, cushions, and curtains; gloss/metal/wood/rubber roughness separation distinguishes appliances, cookware, chrome, and tiles. |
| Animation and physical contact | 4 | 7 | 8.5 | Squash-and-stretch jump/land, heavy-weight strain face, chewing bliss expression, rear-facing held-item arm opening, and shared handshake target. |
| Effects and action feedback | 3 | 6 | 8.5 | Grounded comic target ring turns green in range; 3D expanding dust shockwaves, `BONK!`/`NICE!`/`CHOMP!`/`SLURP!` starburst stamps, win confetti bursts, and layered WebAudio synth punctuate every action. |
| Camera and framing | 5 | 7 | 8 | Tighter portrait framing reduces empty space above touch controls on 390×844 while keeping bread, dumbbells, and sideways arrows clear at 320×568 and 568×320. |
| UI consistency and legibility | 6 | 8 | 8.5 | Extra portrait clearance between the score badge and mission card eliminates crowding on narrow viewports with zero HUD overlaps across 21 tested touch states. |
| Gameplay readability | 6 | 8 | 9 | Pulsing comic floor ring + overhead arrow + contextual role buttons make pickup, drop, and reach states immediately clear. |
| Performance and first draw | 8 | 7 | 8 | Static batching on goal props and rigid items cut draw calls further (High 382 vs 764 original) while locking 60 fps across all four presets. |
| Overall art direction | 5 | 7 | 9 | Ultra's enhanced comic ink contours, crevice AO, and selective bloom closely match the landing poster; High preserves clean 60 fps styling on integrated graphics. |

## Key polish completed

1. **Character polish (`actor-costume.js`, `actor-face.js`, `actor-motion.js`, `character.js`)**: Replaced the pillowy oval collar with crisp ink-backed folded shirt lapels, added a navy outline ribbon behind the waving purple tie, slimmed the eye rims so they read as comic ink instead of goggles, added dual eye catchlights, outlined palms/thumbs/fingers/cuffs for phone readability, added rear belt loops and continuous back hair locks, added squash-and-stretch and heavy-lift/eating expressions, and opened carrying arms slightly when facing away from the camera.
2. **Lighting, shaders, and atmosphere (`graphics.js`, `lighting.js`, `atmosphere.js`, `render.js`)**: Added velvety Fresnel cloth sheen for fabric surfaces, six scene-specific key/rim/hemisphere moods, dual-side character rim lighting with cool shadow lift, upgraded Ultra comic contours/AO/selective bloom, volumetric window sunbeams, warm lamp glow halos, drifting dust motes, and a pulsing comic floor target ring.
3. **Six-scene environment overhaul (`world.js`, `decor.js`, `roomDetails.js`, `roomArt.js`, `office.js`, `officeArt.js`)**: Built a cozy bedroom cubby shelf (pink brain plushie, cactus, novels, baskets), plush velvet draped duvets, bunny slippers, tufted beanbag, glossy kitchen subway tile backsplash, cast-iron fried-egg skillet, slatted baguette/fruit crate, woven breakfast placemats, toaster cart shelf and tea towel, pizzeria specials chalkboard, hanging copper cookware, trattoria table candle, office H.R. nameplate and spilled resume detail, glowing neon gym marquee border, looped kettlebell handles, weight bench, stenciled `24"` birch plyo box, and gym duffel bag.
4. **VFX, audio, and framing (`effects-art.js`, `effects.js`, `main.js`, `style.css`, `render.js`)**: Added high-DPI starburst stamps (`CHOMP!`, `SLURP!`, `BONK!`, `NICE!`), tumbling win confetti, 3D floor shockwave rings, harmonic dual-oscillator comic audio, tighter portrait camera framing, and cleaner narrow-screen HUD clearance.

## Browser evidence

In the [six-scene comparison](visual-comparison.jpg) the original baseline is on the left and the final build is on the right (`practice`, `kitchen`, `office`, `lunch`, `gym`, `bed`).

- `npm test`: all 25 unit/server/simulation/actor/batch/effects/presentation tests pass.
- `OBC_VULKAN=1 npm run test:browser`: full desktop (`1440×900`) and touch mobile (`390×844`) suite passed with zero console/page/HTTP errors and zero horizontal overflow across all six scenes, lobby, invite link, role swap, chat, disconnect, and quick play.
- `OBC_VULKAN=1 npm run test:coop`: four live Chromium clients completed all six scenes with identical server snapshots across all 16 checkpoints and matching 1,100-point results.
- Compact touch checks across 7 viewports (`844×390`, `667×375`, `568×320`, `320×568`, `768×1024`, `960×540`, `820×1180`) × 3 scenes (`Breakfast`, `Hired`, `Lunch`) confirmed zero unintended HUD overlaps and zero overflows.

## Performance

Matched 180-frame interview runs in `test-results/after/graphics.json` used Chromium on an AMD Radeon Vega 11 via ANGLE Vulkan at `1440×900` (`Low` renders at `1200×750`). All four presets sustained **60.0 fps** with a `16.7 ms` median frame interval.

| Build | First draw, ms | Frame p95, ms | Median GPU, ms | Draw calls | Triangles | Tracked textures, MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | 496 | 16.7 | 6.98 | 764 | 106,348 | 3.01 |
| Low | 1641 | 16.8 | 6.59 | 223 | 114,692 | 7.71 |
| Medium | 646 | 16.7 | 6.99 | 382 | 219,124 | 14.10 |
| High (default) | 544 | 16.8 | 7.64 | 382 | 219,124 | 25.67 |
| Ultra | 655 | 16.7 | 8.61 | 384 | 219,126 | 34.62 |

High cuts draw calls by **50%** versus the original build (`382` vs `764`) and remains well within the `< 12 ms` GPU, `< 450` call, and `< 230,000` triangle budgets.

## Release decision

**Ready for desktop and friend-group playtesting.** Real-device testing on Safari/iOS and high-latency WAN connections remains recommended before a broad public launch.
