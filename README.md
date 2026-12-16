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
- Tap a creature or press E nearby. Choose up to two extra allies before a fight. Your companions fight as a group. Tap a foe or its card to ask your allies to focus fire and aim your spells. Tap an ally card to inspect your party.
- Each species has a basic attack and two abilities. In the field guide you can see their effects and recharge times. A teal ring means a fighter is guarded, a green ring indicates roots and a violet ring marks a vulnerability.
- Use 1 for Mend, 2 for Rally, 3 for Bolt and 4 for Link. A link always succeeds when the target has 30% health or less. Repeated links earn coins.
- Visit the inn to heal for free. Buy berry potions at the market. The upper-left minimap shows your heading, planned route and nearby creatures. Tap it to open the full map, then tap a destination to travel.
- B opens the backpack, C your companions, J the field guide, M the map, L the device instructions and Esc settings. Toggle the close exploration camera with Z or in settings. Reduced effects lowers terrain resolution and caps the animation rate.

## Graphics and audio

The game draws its pixel art in code. The layered renderer uses a WebGL height field, buildings, foliage and bridges, with Canvas 2D for actors and effects. The river shader uses depth-dependent absorption, underwater detail, displaced reflections, surface highlights and projected shadows. It approximates water volume. Canvas-only mode provides a flat map when WebGL is unavailable.

There are 37 wild creatures in 22 groups. Grounded grass clumps in each biome respond to nearby feet and spring back after contact. The scene batches visible blades and caches still terrain. Carved pillars use layered stone geometry with inset crystals.

Sprite frames are generated on demand and cached. The character and creature rigs use nine facing views with mirrored side angles for 16 headings. Walk cycles have 16 frames. Grounded strides follow distance travelled, and flying companions continue their wingbeats while hovering. Combat uses a fixed 60 Hz simulation, interpolated positions, and 16-direction art for all 18 techniques. Portraits use their own artwork. Fonts are bundled locally through Fontsource.

## ElevenLabs soundtrack

The game mixes audio locally with Web Audio. The soundtrack has three instrumental scores, five daytime environments, a night loop, a spatial river layer and 30 one-shot effects including calls and attacks for each species. Settings has independent 0–100% sliders for music, ambience and sound effects. Tap a speaker to mute or restore the previous volume. Levels are saved locally under `wildkin/audio`, including during battle and before starter selection. The synth supplies a fallback for missing music, ambient beds and core actions. There are no ElevenLabs calls from the PWA or the Vercel build.

Run `npm run audio:plan` to see which files are present and what remains. The briefs live in `scripts/soundtrack.mjs`. Generation and mastering require Node 24, FFmpeg with libmp3lame, and ffprobe.

1. For new recordings, configure a private `ELEVENLABS_API_KEY` environment secret with Music Generation and Sound Effects permissions for `api.elevenlabs.io`. Never use a `VITE_` prefix or commit the key. Local authoring also supports a Git-ignored `.env.local`.
2. Run `npm run audio:generate -- tap` to generate one sound or `npm run audio:generate` to produce the remaining set. These commands consume ElevenLabs credits. Existing masters and downloaded originals are reused. After an interrupted request, check provider history for a completed recording before resuming.
3. For existing ElevenLabs files, place the MP3 originals in `audio-input/`, named by cue ID (for example `river.mp3`). Run `npm run audio:import` to master them without making network calls. To refresh existing masters from their local sources, use `npm run audio:remaster`.
4. Check the mix in the game and run `npm run build`. Vite hashes the masters in `src/sounds/`, and the service worker caches them for offline playback. Commit only the finished MP3s for release. Keep originals and credentials private.

## Verification and captures

`npm test` runs the frame pacing, combat, heading and audio request checks. Browser tests use Playwright with Chromium at `/usr/bin/chromium`. Set `CHROMIUM` to override the executable. For browser tests, run the corresponding server in another terminal first.

| Command | Server | Purpose |
| --- | --- | --- |
| `npm run test:art` | Development | Check all spawn routes and 20,224 rendered direction samples. Set `SHEET` to a PNG path for the sprite sheet. |
| `npm run icons` | Development | Rebuild the install icons from the Link artwork before building. |
| `node scripts/field-guide.mjs` | Development | Draw the 4K portrait and sprite reference sheet. |
| `npm run test:meadow` | Development | Check grass recovery for all four actor groups, placement, WebGL errors and population. |
| `npm run test:motion` | Development | Check the companion on straight paths and turns across five refresh rates, including bridge and collision tests. |
| `npm run test:play` | Production preview | Recruit a companion, reload offline, cross the river and test touch controls. |
| `npm run test:volume` | Production preview | Verify slider gain, mute restore, touch and keyboard controls and saved preferences. |
| `npm run test:audio` | Production preview with all 40 MP3s | Decode the full bank offline and check scene changes, combat and mute controls. |
| `node tests/team.mjs` | Production preview | Exercise a three-on-three encounter from a seeded test save. |
| `node scripts/capture.mjs` | Production preview | Capture the village and bridge directly at 3840 × 2160. |

The default development and preview addresses are http://localhost:3000 and http://localhost:4173. Use `DEV_URL` or `GAME_URL` for alternative test addresses. Capture scripts write PNGs to `test-results` or the directory given by `SHOTS`.
