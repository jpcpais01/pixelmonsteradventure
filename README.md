# Wildkin · Willow Vale

A single-player, offline-capable creature RPG in TypeScript. The first map includes Willowbrook, Amberwood, Starfall Ridge, Bloomfen and Mistwater Bend. Six species each have a second form at level 4.

## Run locally

Use Node.js 24 and npm. From this directory run the following commands.

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). For a production build with offline caching, use the following commands.

```sh
npm run build
npm run preview -- --port 4173
```

## Publish on Vercel

Import the directory that contains `package.json` as a Vite project. Use Node.js 24, the build command `npm run build` and the output directory `dist`. Serve the app at the domain root. No server, API keys or environment variables are required.

The production service worker caches the game on first successful load over HTTPS or localhost. Allow that load to finish before going offline. Use the browser's install or Add to Home Screen command. Updates take over after all tabs using the previous version close.

Progress lives in the current browser's local storage under `wildkin/1`. Changing domains or clearing site data affects access to saves. Encounters save when they resolve. Refreshing during a battle resumes the previous saved exploration state.

## Play

- Click or tap a starter, then choose it. Tap a destination, drag to steer, or use WASD or the arrow keys. Hold Shift to turn a keyboard heading clockwise by 22.5 degrees.
- Tap a creature or press E nearby. Choose up to two extra allies before a fight. Your companions fight as a group. Tap a foe to mark it.
- Use 1 for Mend, 2 for Rally, 3 for Bolt and 4 for Link. A link always succeeds when the target has 30% health or less. Repeated links earn coins.
- Visit the inn to heal for free. Buy berry potions at the market. Open the map and tap to travel.
- B opens the backpack, C your companions, J the field guide, M the map, L the device instructions and Esc settings. Toggle the close exploration camera with Z or in settings. Reduced effects lowers terrain resolution and caps the animation rate.

## Graphics and audio

The game draws its pixel art in code. The layered renderer uses a WebGL height field, buildings, foliage and bridges, with Canvas 2D for actors and effects. The river shader uses depth-dependent absorption, underwater detail, displaced reflections, surface highlights and projected shadows. It approximates water volume. Canvas-only mode provides a flat map when WebGL is unavailable.

Sprite frames are generated on demand and cached. The character and creature rigs use nine facing views with mirrored side angles for 16 headings. Attacks are rasterized at 16 angles. Portraits use their own artwork. Music and effects are synthesized with Web Audio. Fonts are bundled locally through Fontsource.

## Verification and captures

`npm test` runs the combat and heading checks. Browser tests use Playwright with Chromium at `/usr/bin/chromium`. Set `CHROMIUM` to override the executable. For browser tests, run the corresponding server in another terminal first.

| Command | Server | Purpose |
| --- | --- | --- |
| `npm run test:art` | Development | Check all spawn routes and 8,704 rendered direction samples. Set `SHEET` to a PNG path for the sprite sheet. |
| `npm run icons` | Development | Rebuild the install icons from the Link artwork before building. |
| `node scripts/field-guide.mjs` | Development | Draw the 4K portrait and sprite reference sheet. |
| `npm run test:play` | Production preview | Recruit a companion, reload offline, cross the river and test touch controls. |
| `node tests/team.mjs` | Production preview | Exercise a three-on-three encounter from a seeded test save. |
| `node scripts/capture.mjs` | Production preview | Capture the village and bridge directly at 3840 × 2160. |

The default development and preview addresses are http://localhost:3000 and http://localhost:4173. Use `DEV_URL` or `GAME_URL` for alternative test addresses. Capture scripts write PNGs to `test-results` or the directory given by `SHOTS`.
