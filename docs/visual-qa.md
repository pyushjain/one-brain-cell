# One Brain Cell visual release review

The landing illustration sells a panicked, flailing office worker. The old in-game figure looked down at his shoes and held a rigid pose while standing through the interview chair. The new eyes, hair, mismatched sleeves, bent knees and relieved grin carry the joke into play. The office delivers on the title best.

## Scoring

The independent review scored the Chromium build before the last lunch and animation changes described below. A 1 blocks play, 3 looks unfinished, 5 works with obvious distractions, 7 holds up in ordinary play, 9 holds up in motion and on smaller screens, and 10 leaves no observable defect in the tested cases. Each row uses its own criterion. Performance is scored on the measured desktop only.

| Criterion | Before / 10 | After / 10 | Visual evidence and deductions |
| --- | --- | --- | --- |
| Character silhouette and expression | 5 | 8 | Large inked eyes and swept hair read even in the phone office shot. The fingers and cuffs still lose their outline at that size. |
| Environment and storytelling | 4 | 7 | The office gains a real workstation, company plaque and a coffee station. Breakfast and lunch still share an almost identical layout, with food on the floor. |
| Lighting and time of day | 5 | 8 | The sun cuts across the office rug. Lavender moonlight and warm lamp pools distinguish bedtime from morning. Noon barely changes the kitchen's light. |
| Shadows and contact | 5 | 6 | The mug, chair and shoes read as grounded at High. At Low the laptop and chair lose cast shadows and look suspended over the sunlit rug. |
| Materials and surface variety | 4 | 7 | Bound rug edges, wood seams and flecked gym tiles are distinct. The bedding and cabinet fronts still look like rigid plastic. |
| Animation and physical contact | 4 | 7 | The interviewer reaches and the hero settles into the chair, then smiles. From behind, the handshake and held pillow can disappear behind the torso. |
| Effects and action feedback | 3 | 6 | Stars and the success stamp punctuate the gym win. Eating and drinking depend heavily on the prompt change and score. |
| Camera and framing | 5 | 7 | At 390×844 the bread and both weights fit. A large blue gap remains between the play area and thumb controls. |
| UI consistency and legibility | 6 | 8 | Step count, outlined clock, role colours and contextual verbs match the cover. The narrow layout has little clearance around the score and mission. |
| Gameplay readability | 6 | 8 | Gold weight bands stand out against the dark gym. The arrow clears the compact interview prompt. The far hand can still hide a grabbed item. |
| Performance and first draw | 8 | 7 | The office kept smooth frame pacing at High. Texture storage and GPU time increased. |
| Overall art direction | 5 | 7 | Posters, prop labels and the face carry the mascot and cover style between scenes. A static pose still has less energy than the title. |

## What changed during review

1. **High impact.** At 320×568, the interview arrow covered part of the objective. At 568×320 it touched the hint. The compact HUD and sideways arrow now leave both clear. The wider portrait view also restores the clipped breakfast bread. Compare `qa/{review,final}/touch/Hired-320x568.png` and `qa/{review,final}/mobile/kitchen.png`.
2. **High impact.** Both dumbbells blended into the navy floor. The bright grip and end accents stay visible in the final gym shot and during the two-weight jump.
3. **Moderate impact.** The first launch exposed empty HUD elements on a blank background. The final recording shows “Waking up the brain…” until the room appears.
4. **Lower impact.** The bookshelf hid the morning poster and plain cabinet blocks weakened the bedroom and kitchen. The final frames show the full poster, door seams, drawers and handles.

## Follow-up after scoring

The lunch counter now has brickwork, a scalloped awning and a stack of takeaway boxes. Checked picnic mats and plates mark each serving spot. Compare the breakfast and lunch rows of the [six-scene comparison](visual-comparison.jpg). The layout and pickup coordinates remain unchanged.

The character now raises food and drinks to his mouth. Brief “CHOMP!” and “SLURP!” lettering identifies the action when the camera cannot see the hand. Reduced motion suppresses the lettering. The effect runs once when a held item is consumed, including when a multiplayer update combines grabbing and eating. Separate regression tests cover delayed and repeated snapshots. The scorecard retains the original reviewer's scores.

## Browser evidence

Paths below are local artifacts under `test-results/`. In the [six-scene comparison](visual-comparison.jpg) the baseline is on the left and the final build on the right. The six rows are `practice`, `kitchen`, `office`, `lunch`, `gym` and `bed`.

- Compare `before/*.png` with `qa/final/desktop/*.png` and `qa/final/mobile/*.png`. The final pass covered all six stages at 1440×900 and 390×844, plus the menus and graphics panel. The phone used touch emulation and reduced motion. No horizontal overflow, page or console errors, HTTP errors or failed requests appeared in `qa/final/check.json`.
- `qa/final/desktop/tour.webm` shows practice selection, movement and jumping across all six scenes. Compare `before/gameplay.webm` with `after/gameplay.webm` for the handshake, greeting and chair.
- `qa/final/solo/late-game.webm` shows a keyboard run starting at Lunch Break, including the pizza, banana, coffee, both weights, the pillow and the final results screen. The first three scenes were deliberately skipped on that run. Playwright recordings are silent. Sound triggers and muting were tested without a listening review.
- The four local browser clients in `tests/coop.mjs` used all four roles to complete all six scenes. They received identical snapshots at common ticks for 16 objective checkpoints and the final results. All four displayed six completed scenes. See `coop/{legs,head,left,right}.png` and `coop/results.png` for the 1,100-point finish. This checks shared game state. Frame-perfect presentation and WAN latency remain untested.

## Performance

The matched runs in `before/graphics.json` and `after/graphics.json` used Chromium on an AMD Radeon Vega 11 via ANGLE Vulkan, at 1440×900. Each run sampled 180 frame intervals in the office after warm-up. Low drew at 1200×750. All other buffers matched the viewport. All runs averaged 60 fps with a 16.7 ms median frame interval.

| Build | First draw, ms | Frame p95, ms | Median GPU, ms | Draw calls | Triangles | Tracked textures, MiB |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | 496 | 16.7 | 6.98 | 764 | 106,348 | 3.01 |
| Low | 638 | 16.7 | 5.53 | 227 | 106,485 | 7.63 |
| Medium | 441 | 16.7 | 7.10 | 391 | 202,718 | 14.03 |
| High | 461 | 16.8 | 7.66 | 391 | 202,718 | 25.59 |
| Ultra | 550 | 16.7 | 8.43 | 393 | 202,720 | 34.55 |

High cut draw calls by 49% but increased GPU time by 0.68 ms and tracked texture storage by 8.5×. First draw measures the practice click to the first WebGL draw, once per run. A 35 ms difference cannot establish a loading improvement. GPU timings use asynchronous queries. Storage covers recognized immutable `texStorage2D` formats only and excludes driver overhead, cube maps, MSAA buffers and the swap chain.

## Release decision

**Ready for a limited desktop playtest. Hold broad mobile sign-off.** The office benchmark leaves headroom on this GPU. The texture increase warrants a full-day run on lower-memory phones, with frame pacing and WebGL context loss monitored across scene transitions. Test Safari and a four-player session over realistic network latency before wider release. The next visual priorities are hand visibility during pickups, softer-looking bedding and contact shadows for large props on Low.
