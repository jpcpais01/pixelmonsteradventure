// Production briefs stay in the authoring tools, outside the browser bundle.
const music = (id, seconds, direction) => ({
  id, kind: 'music', seconds,
  prompt: `Original instrumental fantasy field recording score for Wildlands, a sunlit mountain valley. Intimate chamber ensemble, natural wood and string tones. A recurring motif climbs D, E, A then resolves to F sharp. No vocals, no choir, no environmental sounds. ${direction} Continuous loopable underscore, start immediately on a downbeat, match the closing bar to the opening harmony and pulse, no intro, climax, fade or final cadence.`
})
const bed = (id, direction) => ({
  id, kind: 'ambience', seconds: 16,
  prompt: `Seamless quiet stereo nature ambience, continuous mid-distance perspective. ${direction} Restrained variation over a steady soft bed. No voices, music, footsteps, loud foreground events or obvious repeating rhythm.`
})
const fx = (id, seconds, direction) => ({
  id, kind: 'effect', seconds,
  prompt: `One isolated game sound, immediate clear onset and short natural decay. ${direction} Clean dry studio detail, no background ambience, no words, no unrelated sounds.`
})

export const soundtrack = [
  music('village', 72, 'Willowbrook. Warm D major, lilting 80 BPM in four. Fingerpicked nylon guitar and a soft viola pulse, a lyrical wooden flute enters with breathing space. A restrained second phrase on hammered dulcimer, return to guitar.'),
  music('journey', 64, 'Out on the high trail. D major with a Lydian inflection, 90 BPM in four. Woven mandolin, light hand drum, soft cello ostinato and clear alto recorder. Wide open breathing spaces beneath the tune.'),
  music('battle', 48, 'A swift playful pursuit. B minor at 140 BPM in four. Nimble bowed strings, taut frame drum and a low wooden flute trading short, urgent phrases. Keep headroom for combat sounds.'),
  bed('willowbrook', 'Sheltered orchard village on a mild spring morning. Leaves in a breeze, occasional distant sparrow chatter, one faint wooden wind chime.'),
  bed('amberwood', 'Autumn woodland under a dense canopy. Dry copper leaves whisper overhead and a far woodpecker taps briefly.'),
  bed('ridge', 'Mountain pass above the pines, clean airy wind curling round stone, very distant single alpine bird, peaceful and clear.'),
  bed('bloomfen', 'Flower meadow, soft grass swaying in intermittent gusts, distant pollinators and a pair of swallows.'),
  bed('mistwater', 'Sheltered wetland, quiet reeds rubbing, distant little frog chirrs, faint lapping against earth.'),
  bed('night', 'Still blue summer night beneath trees, sparse far crickets answering each other and the occasional rustling branch.'),
  bed('river', 'Close smooth shallow stream flowing around pebbles under a wooden bridge. Small bubbles glint across the stereo field over a steady mellow rush. No birds.'),
  fx('tap', .5, 'A delicate tactile selection tick, polished walnut with a tiny ceramic tip.'),
  fx('open', .65, 'A slim leather journal unfolding with a soft brass clasp click.'),
  fx('pickup', .75, 'A small gold token caught in a gloved palm, two bright bell overtones.'),
  fx('step', .5, 'Single light leather boot fall on a grassy dirt path, compact thud and soft grit.'),
  fx('step-wood', .5, 'Single walking boot on a hollow oak bridge plank, low woody contact, no creak.'),
  fx('summon', 1.15, 'A crystal device opens with a soft metallic latch, expanding prism shimmer and airy release.'),
  fx('link', .55, 'A fine electric filament unfurling fast, a high glass ping with a short suction swoosh.'),
  fx('capture', 1.3, 'A luminous crystal snapping into its socket, resolving to two warm harmonics, subtle magical resonance.'),
  fx('fail', .7, 'A thin glass filament recoils and loses charge with a descending muted double click.'),
  fx('heal', 1.25, 'A spring droplet blooms into a warm ascending fan of glass notes.'),
  fx('buff', 1.1, 'A padded frame drum accent sends a warm resonant golden pulse upwards.'),
  fx('bolt', .7, 'Compact violet lightning crack with a sparkling electrostatic tail.'),
  fx('hit', .5, 'Round punchy padded impact with a little sand scatter, controlled bass, nonviolent.'),
  fx('dodge', .5, 'Short narrow sideways air displacement with a silken flutter.'),
  fx('xp', .95, 'Level up cue, three rising plucked harp notes in D major.'),
  fx('win', 2.8, 'Tiny victory fanfare in D major for woodwind, glockenspiel and pizzicato strings.'),
  fx('lose', 2.3, 'Gentle reassuring defeat sting, descending nylon string harmonics in B minor.'),
  fx('evolve', 3.8, 'A delicate low glass resonance blossoms into a shimmering D major chamber string chord with bright, clear bells, then resolves.'),
  ...[
    'Cinder, a quick lick of fire and a bright ember scattering swoosh.',
    'Bramble, a taut vine unfurling with leaves bursting out at the tip.',
    'Ripple, a narrow ribbon of water curling up then splashing into droplets.',
    'Gale, two strong owl wing beats pushing a gust of wind.',
    'Gloam, a soft flutter of velvet wings trailing luminous glass particles.',
    'Crag, heavy layered stone plates shifting and a sudden quartz crack.'
  ].map((text,i)=>fx('attack-'+i,.75,text)),
  ...[
    'A curious little red fox makes a quiet high natural chirrup and breathy sniff.',
    'A small forest deer gives a soft nasal contact call, followed by a tiny exhale.',
    'A small aquatic drake gives a playful otter-like liquid trill.',
    'A tawny owl gives a short, rounded, friendly two-note hoot.',
    'A large moth flutters its velvet wings with a soft airy cicada chirp.',
    'A small rock creature resonates like a hollow river stone with a quiet crystal overtone.'
  ].map((text,i)=>fx('call-'+i,1.35,text))
]
