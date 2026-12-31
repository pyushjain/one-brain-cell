# One Brain Cell

A free browser co-op comedy for one to four people. Share the legs, head, and both arms of one very uncoordinated man through six scenes of *Just Another Monday*.

## Run locally

Use Node.js 22.12+ and npm. This prototype was tested with Node.js 26.

```sh
npm ci
npm run dev
```

Open [the game](http://127.0.0.1:4173). The command builds once, then serves the game and its WebSocket endpoint. Restart it after code edits.

- **Play Now** starts right away and places other quick-play visitors to this server in open public rooms.
- **Create Room** gives the host a room code and an invite link. A second browser tab can join using either one. The host can rotate roles before starting.
- **Solo Practice** runs the simulation in the browser. Open the in-game menu to pause or practice a specific scene.

By default the server only listens on this computer. For a trusted local network, start it with `HOST=0.0.0.0 npm run dev` and open it via the host computer's LAN address on port 4173 before copying the invite. A localhost link only works on the same machine.

## Play

Follow the arrow. It turns green when you get close. Press the same arm button again to throw, or drop the item at its goal. The clock advances even when things go wrong.

| Role | Keyboard | Actions |
| --- | --- | --- |
| Legs | WASD or arrow keys, Space | Walk, jump |
| Left arm | Q | Grab, shake, release |
| Right arm | E | Grab, shake, release |
| Head and torso | F, Z and X | Speak or eat, lean left or right |

Drag the scene to rotate or zoom the camera. Double-click to reset. Use C for preset chat and Escape for the menu. Touch devices have a movement pad and role buttons. On smaller screens, landscape gives a wider view of the room.

## Graphics and character studio

To try the interview, open **Solo Practice → Game menu → Practice a scene → You're Hired**. Shake hands, say hello and jump onto the blue chair. **Game menu → Graphics** changes quality and camera shake for this browser. Reduced motion turns off camera shake, particle bursts and HUD bounce.

| Preset | Shadows | Maximum drawing buffer | Other features |
| --- | --- | --- | --- |
| Low | Contact only | 0.9 MP | Smaller textures, up to 768 px wide |
| Medium | 768 px map | 1.5 MP | Up to 1280 px textures |
| High (default) | 1536 px map | 2.4 MP | Studio reflections on supported GPUs |
| Ultra | 2048 px map | 3 MP | HDR highlights, depth outlines and ambient occlusion on supported GPUs |

All presets use WebGL 2. The drawing buffer adapts to sustained slow frames without changing the HUD resolution or network tick. The game builds only the current scene and disposes its GPU resources when changing scenes.

Open the [character studio](http://127.0.0.1:4173/inspect.html) to orbit the employee, freeze a pose or check the front, side and back. The same JavaScript geometry generators build the character in the game and the studio. No external model downloads or offline asset exporter are required.

See the [art direction](docs/art-direction.md), [visual review and performance measurements](docs/visual-qa.md) and [asset credits and license notices](game/public/credits.html). The built game serves the notices at `/credits.html`.

## Verification

```sh
npm test
npm run build
npx playwright install chromium
npm run test:browser
npm run test:coop
npm run profile:graphics
```

The browser suite uses a temporary loopback server. Screenshots go in `test-results/`. The renderer needs WebGL 2. Browser and server use the same simulation, with a fixed 60 Hz step and 20 Hz multiplayer snapshots.

The co-op test drives four real clients through all six scenes and compares their server snapshots and final results. The profiler saves each preset's interview screenshot and a JSON report in `test-results/after/`. Browser tests default to software WebGL. On Linux with a working Vulkan driver, run `OBC_VULKAN=1 OBC_FRAMES=180 npm run profile:graphics` for the hardware test. Check the renderer field before comparing results.

## Prototype limits

Rooms live in memory. Leaving releases a player's roles and the last departure deletes the room. This build has no public hosting, account system, persistent saves, or moderation service. Movement uses procedural animation, inverse kinematics, balance assistance and spring grips. Scenery is decorative and there is no full body rigid-body collision simulation. The six scenes use a fixed order. The extra game modes and replay recording from the pitch are future ideas.
