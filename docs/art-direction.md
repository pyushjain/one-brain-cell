# One Brain Cell art direction

Use the title illustration as the model sheet. The same panicked employee should be recognizable from across the room, even with a pillow in his face. Give every location the chunky shapes and sunny colour of a toy office playset.

## Colour and character

These are visual targets under the scene lighting. Match the resulting image when choosing material colours.

| Use | Swatches |
| --- | --- |
| Ink and paper | Midnight navy `#191A34`, warm cream `#FFF9EE` |
| Face | Peach `#FFC38E`, coral blush `#FF967E`, chocolate `#402932`, auburn glint `#73463E` |
| Shared controls | Left arm Q coral `#FF595E`, right arm E blue `#428BFF`, head and torso yellow `#FFCB38`, legs green `#47BF7B` |
| Rooms | Turquoise `#62C5C9`, ocean `#3565A1`, honey oak `#E7B57C`, sky `#69CBFF` |
| Small accents | Brain pink `#FF8AB5`, tie violet `#7050DA` |

Aim for a standing height of two and a half heads including the hair. Sweep three broad locks to one side. Keep the forehead clear of two almost touching white eyes with navy rims, bright pupil dots and raised brows. A little cheek colour and an open mouth sell the panic. Let chunky hands, rolled cuffs and broad cream sneakers show which limb just moved. The left sleeve stays on the character’s left through every turn.

## Materials, light and framing

- Round the edges of painted furniture. Give rugs a deep bound edge and soft matte pile, wood broad planks with quiet seams, and enamel one clean highlight. Save heavy navy accents for expressive features, prop silhouettes and controls.
- Light from high camera left with warm sun. Fill from the sky so eyes stay bright under the fringe. Use short contact shadows under shoes and loose objects to show where they land.
- Frame the open dollhouse from above at a shallow three-quarter angle. At rest, aim for a hero roughly a quarter of the landscape frame tall. Keep the face and both hands visible. Leave space above the target for the arrow and below the feet for controls.
- The player should spot the hero, the marked object and its destination in that order. Group small details at the edges. Keep the path between objectives clear of busy floor patterns and decorative copies of usable props.

## Just Another Monday

| Scene | Setting and visual joke | Keep readable |
| --- | --- | --- |
| Rise & Shine | Peach morning light, rumpled quilt and one sock hanging over the hamper. | Red alarm, open basket rim |
| Breakfast Rush | Cream and mint kitchen, angled sunlight and a few crumbs leading away from breakfast. | Bread crust, toaster slots, mug handle |
| You're Hired | Sunny skyline, honey desks, plush turquoise rug and ocean-blue upholstery. Give Brain Cell a smiling pink brain on a crooked company plaque and a matching mug. | Interviewer’s offered hand, clear wall behind the arrow, swivel chair |
| Lunch Break | Turn the same kitchen into a pizzeria at noon. Use a scalloped red awning, brickwork, checked picnic mats and a grease ring in an open pizza box. | Pizza triangle, curved banana, coffee |
| Gym Bro | Warm evening window over cool rubber tiles. Put a tiny sweatband on the brain mascot in a wall poster. | Both dumbbell grips and open jumping space |
| Good Night | Repeat the bedroom landmarks in lavender moonlight with a honey bedside glow. Leave the sock where it was. | Pale pillow against the floor, bed landing area |

## Reviewing a room

Compare the start frame with the title at thumbnail size. Can you recognize the hair, eyes and sleeve colours? Check the whole route at desktop and phone sizes, then turn the camera both ways. Look for a hidden hand, an arrow crossing a sign, a prop lost in shadow or a target behind the HUD. For a new room, choose one time-of-day cue, one unmistakable destination and one visual joke that still works without text.

## Browser budgets

For the 1440×900 interview on integrated graphics, aim for a 16.7 ms frame and less than 12 ms median GPU work on High. Keep the default view below 450 draw calls and 230,000 submitted triangles including the shadow pass. Investigate sustained frame times above 23 ms, the threshold at which the game starts lowering resolution. On Low, aim for 250 calls and less than 10 MiB of tracked 2D texture storage in the interview. Check performance while moving and when crossing scenes as well as at the starting pose.

Build new furniture with the shared decor helpers. Put solid, fixed scenery in a group marked `userData.static = true`. Mark moving children with `userData.static = false` or keep them outside that group. Set shadow flags before batching. Keep all generated resources scoped to a room. Test the default, dragged and portrait cameras before adding more foreground detail.
