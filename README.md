# Wildlands · Willow Vale

An online creature RPG in TypeScript with Google cloud saves and a shared world for up to ten players. The roads from Willowbrook run west to Copperwood, through Cinder Pass and Rimepine Heights, south to Reedwater and Iris Fields, and east to Sunspire Coast. Continue south into Ashfall Reach and cross Ember Strait to the Crown Isles. All 22 species evolve at level 4 and ascend at level 12.

Find Mosshelm, Bellume and Voltgear among the trees of Amberwood. Look for Tideglass on Sunspire Coast, Forgeheart in Ashfall Reach and Ashveil in the Crown Isles. Approach a wild creature to add it to your album. Travel to the Star Gate in Willowbrook and defeat its Astral guardian to recruit it.

## One shared Willow Vale

The Star Gate has a larger courtyard in Willowbrook. Its carved base, nested rings and crystals use the town's WebGL renderer. Guardian encounters take place on a floating 3D platform with a raised rim, crystal spires and a moving sky. The game retains a fallback for devices without WebGL.

Sign in with Google on the title screen. An internet connection and a place in Willow Vale are required to play. Returning players automatically load the current campaign and join the shared world. The scenery on the title screen is drawn in code and animated in a dedicated worker. Browsers without worker canvas support and players who prefer reduced motion get a still scene.

Your progress is checkpointed on the device and synced after victories, roster changes and chapter rewards, periodically during exploration, on backgrounding when possible, and with **Save now** in **Settings → Account & multiplayer**. Wait for save confirmation before switching devices and sign out to free your place. If another device has saved a newer revision, reconnect to load it. Use trusted devices because signing out leaves a local checkpoint.

Choose a companion to share your keeper name, level, appearance, leader and position with other signed-in players. Tap the online count to wave, travel to another keeper’s last known location or sign out. Battles, quests, creatures and rewards are individual. A disconnect releases your place. Stale slots can be reclaimed after 45 seconds. This is a social exploration mode with client-simulated progression. It does not provide authoritative combat, trading or cheat prevention.

### Enable Firebase once

Open the [guided setup page](https://pixelmonsteradventure.vercel.app/firebase-setup.html) alongside the [Firebase console](https://console.firebase.google.com/). The page bundles the rules and release certificate fingerprints and generates the JSON locally. It is also available at `/firebase-setup.html` after `npm run build` and `npm run preview`. A valid configuration is required.

1. Create a dedicated Firebase project. Enable Google under Authentication, select a support email and authorize `pixelmonsteradventure.vercel.app` and any other web domains you use.
2. Create the default Standard Firestore database in production mode. Publish [firestore.rules](firestore.rules) in its Rules tab. Each Google user owns one private document at `players/{uid}`. Each write must advance its revision by one.
3. Create one Realtime Database in locked mode. Publish [database.rules.json](database.rules.json) in its Rules tab and copy the database URL. Ten numbered slots under `world` store temporary public game state and Firebase user IDs. Monitor database downloads and Firestore usage in Firebase, especially on the free Spark plan.
4. Register the Android package `com.jpcpais.wildkin` with both signed APK fingerprints from the guide. Copy the Google **Web client ID** under Authentication → Sign-in method → Google → Web SDK configuration. A build signed with a different key needs its own fingerprints.
5. Register a Web app without Firebase Hosting. Enter its public SDK configuration, the database URL and the Web client ID in the guide. Commit the generated JSON to [public/firebase-config.json](public/firebase-config.json) on `main`. Keep client secrets, private keys and service accounts out of the repo. Access control comes from the published rules.
6. After Vercel deploys and GitHub's raw cache refreshes, reopen the game. The signed APK reads the public configuration from this repo, so no rebuild or `google-services.json` is needed. Verify saving and loading with one account, then join with two different accounts to see movement and greetings.

### Local online checks

Use Node 24, Java 21, Chromium and the Firebase CLI. Run `firebase emulators:start --only auth,firestore,database --project demo-wildlands` from this directory. In a separate shell start `VITE_FIREBASE_EMULATORS=1 npm run dev -- --port 3033`. Run `node --experimental-strip-types tests/online.mjs` and then `node --experimental-strip-types tests/cloud.mjs` against the idle emulators. They check access control, conflicting writes, room capacity, disconnects, movement, campaign reset and restoration with simulated Google accounts. Run `PREVIEW_URL=http://localhost:4173 node tests/setup.mjs` against the production preview on port 4173 to verify the setup page.

## Android

**[Download Wildlands.apk](https://raw.githubusercontent.com/jpcpais01/pixelmonsteradventure/android-downloads/Wildlands.apk)** · [Release notes](https://github.com/jpcpais01/pixelmonsteradventure/releases/latest)

**Version 0.15.2 keeps progress from 0.15.0 and 0.15.1. Older versions start a new campaign.** Install over the previous APK. Open the APK on an Android phone with a current Android System WebView. Android may ask for permission to install from the browser or file manager. The game assets are bundled with the app. Sign in with Google to play online. Rotate either way in landscape. Swipe from the edge to reveal system controls. Back closes a menu or backgrounds the game.

The web and Android builds share the same campaign. Google sign-ins are preserved. The new campaign uses a separate device slot and ignores legacy cloud progress. Your first new cloud save replaces your old record. The release does not bulk-delete Firestore documents.

Use **Check for updates** on the sign-in screen in 0.15.0 or later. Starting with 0.10.2, open **Settings → Check for updates** outside battle. A check contacts the public GitHub download branch. Choose **Download APK**, then **Install update**. On Android 8 or later, the first install may ask you to allow Wildlands to install apps. Return to Wildlands and confirm the system installer. Earlier builds need the direct download above once.

### Build for Android

Use Node.js 24, JDK 21, the Android SDK with platform 36 and Build Tools 35.0.0, and a configured `ANDROID_HOME`. After `npm ci`, run `npm run android:sync` to bundle the production game into the Capacitor project. Open it with `npx cap open android` or run `cd android && ./gradlew :app:assembleDebug`.

For a signed build, set `WILDKIN_KEYSTORE` to an absolute path to a private PKCS12 keystore with alias `wildkin` and `WILDKIN_KEY_PASSWORD` to its store and key password. Keep these out of Git. Updates require the same signing key and a higher version in `package.json`. Run `npm run android:release` from the repository root. Without signing credentials Gradle produces an unsigned APK.

The signed APK is `android/app/build/outputs/apk/release/app-release.apk`. Use `apksigner verify --verbose` on that file. With Chromium and unzip installed, `npm run test:android` checks the packaged files against `dist` and exercises the game with the Android bridge in headless Chromium. Check fullscreen, touch, backgrounding and audio on a device before distribution to players.

### Publish Android updates

After building and testing a signed APK with an increased version, run `node scripts/android-update.mjs` with the Android build tools on `PATH`. It checks the package ID, version, signing certificate and alignment. It prepares two local commits without switching branches. The first holds the APK, the second adds `update.properties` pointing to the first commit. This keeps downloads pinned to the right file during later releases.

Review the output and run the printed Git push command to publish the APK and feed together on `android-downloads`. Keep the public branch and both download aliases available. A GitHub release or a Vercel deploy alone does not update the feed. The app checks file size, SHA-256, package identity, version and signing certificates before opening Android’s installer.

To compare the live download against the local release and test rejection of damaged files, run the following with JDK 21 and Android build tools.

```sh
apk=android/app/build/outputs/apk/release/app-release.apk
mkdir -p test-results/update
javac -d test-results/update android/app/src/main/java/com/jpcpais/wildkin/UpdateRelease.java tests/UpdateReleaseTest.java
code=$(aapt dump badging "$apk" | sed -n "s/.*versionCode='\([0-9]*\)'.*/\1/p")
java -cp test-results/update com.jpcpais.wildkin.UpdateReleaseTest "$apk" --live "$code"
```

## Run locally

Use Node.js 24 and npm. From this directory run the following commands.

```sh
npm ci
npm run dev
```

Open [localhost on port 3000](http://localhost:3000). For a production build with asset caching, use the following commands.

```sh
npm run build
npm run preview -- --port 4173
```

## Publish on Vercel

Import the directory that contains `package.json` as a Vite project. Use Node.js 24, the build command `npm run build` and the output directory `dist`. Serve the app at the domain root. No server, API keys or environment variables are required.

The production service worker caches the game on first successful load over HTTPS or localhost. Cached assets speed up future visits. Gameplay still requires a connection. Use the browser's install or Add to Home Screen command. Updates take over after all tabs using the previous version close.

Progress lives in the current browser's local storage under `wildkin/2`. The 0.11.0 reset leaves the old `wildkin/1` slot inactive. Only preferences carry over. Changing domains or clearing site data affects access to saves. Encounters save when they resolve. Refreshing during a battle resumes the previous saved exploration state.

## Mobile display

Install Wildlands from the browser for the most screen space. The app requests fullscreen landscape at launch. If Android opens a standalone window with system bars, the game requests fullscreen on the first tap and retries the landscape lock. Use Settings to exit or re-enter fullscreen where the browser supports it. Some browsers keep their own controls visible. If the device stays in portrait, Wildlands rotates the playfield, menus and touch controls together. Turn the phone sideways to play.

## Play

- Create a Warrior, Mage or Archer. Choose your name, hairstyle, hair color and skin tone, then pick your first companion.
- Tap the ground to walk, drag a little to move slowly or drag farther to run. You can also use WASD or the arrow keys. Longer walks show distance along the route. Tap the route indicator or press Esc to stop. Shift turns a keyboard heading clockwise by 22.5 degrees. The minimap shows your heading, planned route and nearby creatures. Open it for map travel.
- Tap a sign in Willowbrook to walk to a service. The fountain court has Willow Market, the inn, the Magic Market and the Star Gate. Go west to the Arena or Guild Farm, or follow the south lane to the Creature Library.
- Open the map with **M** or tap the minimap. Pinch, scroll or use **+** and **−** for up to 8× zoom. Drag to pan. Tap **You**, **Quest** or **Town** to center the view, toggle wild packs and compasses, or tap a shop icon to visit it.
- Open **Backpack → Pets & mounts** to equip one small pet. Pipwing is free and cuts cooldowns. Luma costs 240 coins and heals. Nib costs 210 coins and guards. Each pet also attacks automatically. Pets ride along out of view during travel and never occupy a fighter slot.
- **Skycrest** unlocks at keeper level 2 for flight. **Briarhorn** unlocks at keeper level 10 or after a daily boss victory for ground travel. Select one in the backpack or on the map. A selected mount boosts agility or defense by 5 plus riding rank. Gale and Rillhart are combat creatures. Existing owners keep them and receive the corresponding mounts, with previous riding times intact.
- Tap a map destination at least 500 world units away to ride. Water and scenery taps select nearby land. Story and beacon trips start at 700 units and interact with the target on arrival. Shorter trips and trips without an unlocked mount use walking. Reloading mid-trip restores the departure point.
- Take either road east from Bloomfen to **Sunspire Coast**, or open the map and select **Sunspire Coast → Travel to target**. You can rest at the windmill. Discover Sparkfoot (Lightning), Reefling (Tide) and Aster (Celestial) in the fields, along the coast and on the high ground. They evolve into Stormjack, Atollus and Solstice.
- South of Reedwater and Iris Fields, look for Kilnox, Flitash, Glasscoil, Brinicle and Sootling. Their evolved forms are Caldrake, Solphoenix, Prismwyrm, Venturion and Pyroclast. The stone causeways connect all three islands on foot. Use the crossings to avoid molten rock.
- In **The Last Light**, win the three guardian encounters in any order and visit the lighthouse to restore its beam. You earn an Epic cape for your class, 360 coins and 275 keeper XP. Watch for an answering signal offshore. Beacon progress is independent of the main story. Press Q to see the main quest at any time during exploration.
- Follow **Five Notes Home** through 16 quests and five bosses. The right-hand tracker travels to the next encounter. Tap the scroll or press Q for an illustrated quest page with the story, objective and rewards. Open Chapters to revisit each completed quest and its outcome. The campaign takes 59 victories. Each gold marker counts once per chapter, regardless of pack size. Clear the patrols before challenging a boss.
- Visit the ten stone compasses on the outer roads for coin rewards. Their stars turn mint on the map when discovered. Four lodges offer free rest along the route.
- Open **Battle team** with the paw button or C. Select a reserve portrait, then tap an empty position to deploy it or a support to replace it. You start with two support slots. A third support opens at keeper level 12 and a fourth at level 30. Promoting a support to leader puts the previous leader in its spot. Changes save immediately. **Details** shows techniques and lets you use a potion.
- Choose **Wedge**, **Wall** or **Split**, or select a deployed creature and tap a position to move or swap it. The right edge of the board faces the enemy. Positions save automatically and apply to field battles, arena matches, keeper duels, daily bosses and Star Gate trials. A replacement inherits the outgoing creature’s position. A fainted member leaves a gap.
- On the map, the walking leader and wild creatures stay where you met. Summons use nearby open ground if the formation would put them inside scenery. During combat the group turns toward the opposition and regroups between attacks. Individuals can still dodge, dive, flank and pursue their own targets.
- The world has 116 roaming creatures across 90 encounter sites, down from 166. All 22 species are still available.
- Approach a wild creature to battle its pack automatically. Tapping one, pressing E nearby or following a quest also starts combat immediately. The walking leader stays on the field while your supports drop through individual sky rifts. Reduced effects simplifies arrivals. Keeper spells are equipped in advance through **Auto spells**. Esc pauses.
- Teal circles mark allies and coral diamonds mark enemies. Tap a fighter, its health bar or its portrait to highlight its current matchup. Tap it again or tap open ground to clear the view. This has no effect on targeting or spells. Tap **1×** to slow battles to **0.75×**, or tap again for normal speed. The speed preference saves after the fight.
- Mend restores health, Rally boosts power and speed, and Bolt targets a vulnerable opponent. The retired Link slot automatically takes an available spell. Wild wins earn XP, coins and quest progress. A new recruit waits in reserve until you select **Battle team** and add it.
- Creature HP is now 2.2 times the old base, rounded after level and evolution bonuses. Existing saves preserve each creature’s health percentage. Outnumbered wild packs get additional health. In prolonged battles healing tapers from 24 seconds and attacks gain strength after 28 seconds.
- A wild win pays 24 keeper XP plus 5 per extra foe, up to 44 XP. Each fighter earns 21 XP for a lone level 1 opponent and more for stronger packs. Story and arena XP also grow more slowly. Previously earned levels and XP are unchanged.
- Each species starts with a basic attack and two abilities. In the field guide you can see their effects and recharge times. A teal ring indicates guard, green indicates roots and violet marks vulnerability.
- Click the keeper portrait for class stats and abilities. Power affects damage, stamina improves healing, agility improves speed and defense reduces damage. Each class has three branches of five talents. Spend a point at levels 1, 5, 10, 15, 20, 30, 40, 50 and 60. Learn a node to open the next one in that branch once you meet its level requirement. Reset outside battle for a full refund.
- Open the backpack with B or I. The left side shows all eight equipped slots. Use the All, Stored and Equipped tabs on the right to manage gear, including swapping and removing pieces. Compare, equip and upgrade weapons, headgear, chest gear, gloves, knee guards, boots, capes and amulets. Equip best selects the highest power in each slot. Each piece changes your keeper’s outfit in the field and during spellcasting. Select **Inspect** or **Try on** in the backpack or on a daily market offer, then drag the keeper to rotate freely or use the arrows for 16 fixed angles. You can also drag during character creation. Trying on an item leaves your gear and coins unchanged.
- Visit the striped stall in central Willowbrook or use **Backpack → Market**. Earn coins from battles, quests and exploration. Daily stock and prices rotate at midnight UTC using the device clock. The real-money tab is a noninteractive preview. No payments, account or server are involved. You can also buy berry potions.
- Rest at any inn, lodge or the windmill at any time, even at full health. Each free rest advances the game clock by six hours and fully heals every companion. The rest menu shows your wake-up time.
- B opens the backpack, C your companions, J the creature album, M the map, L the field notes and Esc settings. Toggle the close exploration camera with Z or in settings. Reduced effects lowers terrain resolution, caps the animation rate and reduces combat particles. It also disables menu idle animations, kicked-up dust and camera shake, as does the system preference for reduced motion.

## Creature progression

Open **Battle team → Details → Enhance** or choose a recruited creature in the album. Level-up cards appear over rewards and training without blocking controls.

- **Evolution** shows the line from base to evolved (level 4) and ascended (level 12). Switch between Sun and Moon for free after ascension. Sun increases attack and critical chance and marks a foe on the first ability hit. Moon increases defense and dodge and heals the weakest ally on that hit. Rare, Epic and Legendary creatures also have Aurora and Rosegold colors.
- **Training** returns all earned XP to a shared bank. Resetting returns a new recruit to its innate level. The bank can fund the next level or transfer its full balance. Previous saves lack recruitment records, so all their XP is treated as earned. Evolution is automatic and requires no consumables.
- **Fusion** permanently consumes selected reserves after confirmation. The recipient gets their trained XP and reaches any resulting evolution milestones. Innate levels, crowns and cosmetics do not transfer. The leader, supports and untrained creatures are protected.
- **Keeper portrait → Auras** shows six rarities with ground effects and stat bonuses. Each equipped aura has a single bonus set. Collect them with coins, achievements, a daily patrol, arena victories, the daily boss or the winter festival. Starforge is a premium preview with no billing. Creature aura colors follow species rarity.

## Adventures

After choosing a companion, tap the crossed swords or press **G**. Progress stays with the current account.

- **Arena** opens at keeper level 5. Visit the red pennant on the west side of town or open the Arena tab. Select three to five healthy companions. Your keeper casts alongside them. Ring battles start at full HP and return you to your starting location with field HP intact. Each win earns a sigil. Later story packs also call reinforcements when facing four or five companions.
- **Side quests** take you to Mira, Oren, Sela and Finn for duels with gear rewards. After a duel, visit that keeper to accept a daily patrol. Track it again from Side quests. Each cleared patrol awards one sigil.
- **Daily boss** rotates at midnight UTC using the device clock. Your best score for damage, speed and survivors competes against 120 local computer rivals. Awards settle immediately. Improvements pay the difference. Defeat the pack to give a companion of that species a crown with 5% more attack. Recruit the species at the Star Gate first. No purchases are needed.
- **Guild farm** lets you join one of three local guilds with an NPC partner. Spend 10 coins per planting. Wild, arena and duel wins advance every crop. Harvest three and six times to unlock additional plots. Harvest all crops before switching guilds.
- **Magic Market** trades sigils for rotating rare and epic equipment. Buying an owned piece increases its rank up to rank 3. This shop also opens from Willow Market.
- **Star Gate** stands beside Willow Market on the east edge of the square. Select a discovered species you don’t own. Your chosen fighters challenge one Astral guardian at full health in a floating arena. The gate shows recommended team size and level. Every attempt is free. Victory restores the creature to its original form and adds it to your reserve at level 1. You return to the gate with field HP unchanged on either outcome. Guardians award no training XP or coins.
- **Creature album** opens with **J**. Approach wild creatures to record sightings. Select a discovered species and choose **Travel to Star Gate**. Open Special attacks in the album or a companion’s details to see Pierce, Twin arc and Starfall. They unlock at companion levels 20, 40 and 60 and cycle on every third direct attack, strongest first.
- **Mount training** records each mount’s completed travel time separately. Earn 40 XP per minute and another 600 XP every 30 minutes. The map shows progress toward the next minute. Menus, walking and time offline earn no riding XP.

## Graphics and audio

The game draws its pixel art in code. The layered renderer uses a WebGL height field, buildings, foliage and bridges, with a separate WebGL 2 pass for the moving cast. Canvas 2D composites the models with combat effects, foreground grass and bridge rails. The river shader uses depth-dependent absorption, underwater detail, displaced reflections, surface highlights and projected shadows. It approximates water volume. Canvas-only mode provides a flat map when WebGL is unavailable.

Trees, fences, buildings, bridges, pillars and other props cast shadows from their mesh silhouettes. A shared light map is built once on the GPU. It shades the ground, grass, water and scenery, and a compact copy lets moving characters pick up the shade beneath a canopy. The light direction stays fixed to match the highlights in the pixel art. Color and intensity follow the game clock. After sunset, lit windows and lanterns illuminate the village and a small pool of light follows the keeper. The flat map uses a simpler painted shadow layer.

Biome transitions blend ground, grass and foliage across irregular borders. Quest boundaries, routes and collisions stay fixed. Gusts lift leaves and petals from nearby trees. Watch for butterflies near the flower beds, fireflies after dusk and low mist over Mistwater Bend. Reduced effects and the system preference for reduced motion disable those ambient particles.

There are 132 wild creatures in 71 groups. Grounded grass clumps in each biome respond to nearby feet and spring back after contact. The scene batches visible blades and caches still terrain. Carved pillars use layered stone geometry with inset crystals.

The three keeper classes and the 22 species and their evolved and ascended forms use articulated meshes in `src/actors`. Each model has its own joints, motion and materials. The GPU transforms indexed geometry with one joint per vertex. Grounded strides follow distance travelled, flying companions keep beating their wings while hovering, and a short local pose blend smooths transitions. Skycrest and the rider share a skeleton and depth buffer during flight.

The keeper's running cycle in `src/runner.ts` drives both the articulated rig and the sprite fallback. Each step covers 36.8 world units. The heel and toe act as pivots during contact, and the knees solve toward each boot as the hips shift. Footsteps and dust use the same distance clock.

The renderer batches visible poses into a nearest-filtered atlas with a fixed 256 × 256 cell per actor. At two samples per world unit, the model keeps the same pixel grid through camera movement and zoom. A height map aligned to the sun supplies moving ground shadows and self-shadowing. The ink pass uses normals, depth samples, neighbouring actors and six-tone material ramps to draw contact shading, metal highlights and coloured contours. Buildings and foliage use the existing world depth and fade rules. If WebGL 2 is unavailable or its context is lost, the original 16-direction sprites take over.

Exploration keeps the same wide 50° view in Willowbrook and the surrounding regions. The field battle camera rises to 60–64° and follows the living fighters. Terrain, water, shadows and grass share the lens projection. Foreground canopies fade across the action and keep their outer branches. In group fights, ordinary damage shows as lost health on each bar. Watching a creature brings back numbers for its exchanges.

Combat uses a fixed 60 Hz simulation, interpolated positions, and 16-direction art for all 66 techniques. Portraits use their own artwork. Fonts are bundled locally through Fontsource.

## ElevenLabs soundtrack

The game mixes audio locally with Web Audio. The soundtrack has three instrumental scores, six daytime environments, a night loop, spatial river and surf layers and 44 one-shot effects including calls and attacks. Rillhart and Lumenray use the existing recordings with new pitch, timing and layering. Settings has independent 0–100% sliders for music, ambience and sound effects. Tap a speaker to mute or restore the previous volume. Footsteps have a separate on/off switch. The creature calls and attacks combine locally remixed ElevenLabs samples with short tonal layers. Levels are saved locally under `wildkin/audio`, including during battle and before starter selection. The synth supplies a fallback for missing music, ambient beds and core actions. There are no ElevenLabs calls from the PWA or the Vercel build.

Run `npm run audio:plan` to see which files are present and what remains. The briefs live in `scripts/soundtrack.mjs`. Generation and mastering require Node 24, FFmpeg with libmp3lame, and ffprobe.

1. For new recordings, configure a private `ELEVENLABS_API_KEY` environment secret with Music Generation and Sound Effects permissions for `api.elevenlabs.io`. Never use a `VITE_` prefix or commit the key. Local authoring also supports a Git-ignored `.env.local`.
2. Run `npm run audio:generate -- tap` to generate one sound or `npm run audio:generate` to produce the remaining set. These commands consume ElevenLabs credits. Existing masters and downloaded originals are reused. After an interrupted request, check provider history for a completed recording before resuming.
3. For existing ElevenLabs files, place the MP3 originals in `audio-input/`, named by cue ID (for example `river.mp3`). Run `npm run audio:import` to master them without making network calls. The `npm run audio:remaster` command overwrites masters from local sources, including the creature mixes. Preserve the current mixes before remastering.
4. Check the mix in the game and run `npm run build`. Vite hashes the masters in `src/sounds/`, and the service worker caches them for faster playback. Commit only the finished MP3s for release. Keep originals and credentials private.

## Verification and captures

`npm test` runs the frame pacing, running gait, combat, heading and audio request checks. Browser tests use Playwright with Chromium at `/usr/bin/chromium`. Set `CHROMIUM` to override the executable. For browser tests, run the corresponding server in another terminal first.

| Command | Server | Purpose |
| --- | --- | --- |
| `npm run test:town` | Development | Check all seven storefronts, signs and routes from the plaza. |
| `npm run test:collection` | Development | Check migration, pets, mounts, level-up cards, fusion, XP, persistence and menu layout on desktop and Xiaomi 17 in landscape. |
| `npm run test:ascension` | Development | Render Sun and Moon forms, rare colors and distinct riding models with WebGL and software projection. |
| `npm run test:pets` | Development | Check pet assists, hits, knockouts and 16-direction poses at two simulation rates. |
| `npm run test:backpack` | Development | Check equipment filters, upgrades, removal, swaps and previews. |
| `npm run test:star-gate` | Development | Check migration, wild victory, album travel, guardian selection, transformation, loss and saved recruitment. Use `XIAOMI=1` for Xiaomi 17 landscape, `SHOTS` for screenshots and `CLIP=1` for the transformation sequence. |
| `npm run test:guardian-balance` | Development | Simulate all 22 guardians at recommended level and after training, plus each starter against Gale. |
| `npm run test:guardians` | Development | Check all six new creatures, recruitment, team, album, talent tree and atlas using the Xiaomi 17 landscape profile (2656 × 1220). |
| `npm run test:volcanic` | Development | Verify southern encounters, collectibles, navigation and terrain rendering. |
| `npm run test:causeways` | Development | Check the full walking lane across all volcanic bridges and their landings. Set `SHOTS` for screenshots. |
| `npm run test:rift` | Development | Check staggered summons, cleanup and reduced effects. Set `SHOTS` for screenshots, `CLIP=1` for every frame of the five-creature arrival and `XIAOMI=1` for Xiaomi 17 landscape. |
| `npm run test:talent-ui` | Development | Check all three classes, talent prerequisites, point spending and refunds. |
| `npm run test:atlas` | Development | Check touch zoom, map navigation and shop selection. |
| `npm run test:travel` | Development | Check mount selection, small screens, save compatibility, ground travel and automatic quest encounters. |
| `npm run test:flight` | Development | Check map and quest flights, blocked pins, walking fallback, the chase camera, saving and landing, and the 16-direction wing animation. |
| `npm run test:standalone` | Development | Simulate a standalone install, retry a denied request with Chromium fullscreen and check post-battle controls in six mobile viewports. |
| `npm run test:mobile` | Production preview | Exercise fullscreen entry and exit, denied orientation lock, rotated steering, map taps and landscape menus. |
| `npm run test:render-load` | Development | Measure WebGL submission calls and dynamic buffer uploads over 192 moving frames across eight areas at 844 × 390. Use `SINGLE=1` to test without multi-draw. |
| `npm run test:wardrobe` | Development | Verify 10,752 equipped poses, individual pieces, portraits and upgrade details across all classes. |
| `npm run test:lighting` | Development | Check shadows, night illumination, six-hour rests at every lodging and a switch to the flat map. Set `SHOTS` to a screenshot directory. |
| `npm run test:dialogs` | Development | Check 168 menu layouts, all 16 main quest illustrations and archive navigation. Set `ART` to a PNG path to save the chapter art sheet. |
| `npm run test:expansion` | Development | Check routes to every pack, lodge and compass, survey rewards and long-distance movement. |
| `npm run test:coast` | Development | Travel to every landmark, record three wild species, restore the lighthouse, reload progress and check responsive layouts. |
| `npm run test:effects` | Development | Exercise all 66 techniques and Bolt across 16 directions, with ground contacts and reduced effects. |
| `npm run test:actors` | Development | Render 11,576 GPU samples covering all classes, creature forms and both types of mount. Check for detached pixels, clipping, repeated poses, animation blending and occlusion. |
| `npm run test:software-sprites` | Development | Check all six new creatures in software rendering mode, including 16 directions, movement and attack poses. |
| `npm run test:art` | Development | Check all spawn routes and 41,616 fallback sprite and attack samples, including blinks, flight and connected creature silhouettes. Set `SHEET` to a PNG path for the sprite sheet. |
| `npm run icons` | Development | Rebuild the install icons from the original device artwork before building. |
| `node scripts/field-guide.mjs` | Development | Draw the 4K portrait and sprite reference sheet. |
| `npm run test:meadow` | Development | Check grass recovery for all four actor groups, placement, WebGL errors and population. |
| `npm run test:motion` | Development | Check the companion on straight paths and turns across five refresh rates, including bridge and collision tests. |
| `npm run test:adventures` | Development | Check arena gates, saved teams, NPC travel, patrols, bond trials, event scoring, farming, Star Gate travel and responsive layouts. |
| `npm run test:campaign` | Development | Travel to every objective, fight all bosses, claim equipment and finish the story as each class. |
| `npm run test:battle-view` | Development | Check camera pitch, portrait tracking, pace controls, KO handling and fallback rendering. Includes synthetic five-a-side battles. |
| `npm run test:encounter` | Development | Check camera continuity, keeper momentum and creature positions at 30, 60 and 120 Hz. Set `SHOTS` to save results and `CLIP=1` to capture the first 90 frames. |
| `npm run test:team` | Development | Check roster editing, formation presets, swaps, saved positions, automatic battles and targeting. Use `XIAOMI=1` for Xiaomi 17 landscape. |
| `npm run test:title` | Production preview | Check login and measure worker draws during a main-thread stall. |
| `npm run test:play` | Firebase emulators and Vite on port 3033 | Create a keeper, recruit a companion, claim gear, visit the market, reconnect, cross the river and test touch controls. |
| `npm run test:volume` | Production preview | Verify slider gain, mute restore, touch and keyboard controls and saved preferences. |
| `npm run test:audio` | Production preview with all 56 MP3s | Decode the full bank offline and check scene changes, combat and mute controls. |
| `node tests/team.mjs` | Production preview | Exercise a three-on-three encounter from a seeded test save. |
| `node scripts/capture.mjs` | Production preview | Capture the village and bridge directly at 3840 × 2160. |

The default development and preview addresses are http://localhost:3000 and http://localhost:4173. Use `DEV_URL` or `GAME_URL` for alternative test addresses. Capture scripts write PNGs to `test-results` or the directory given by `SHOTS`.
