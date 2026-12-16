/**
 * Sixteen local pose samples per attack, independent of world movement.
 * Keys are [start, apex, end] in those samples. The basic, first and second
 * techniques make contact at 10, 11 and 12 respectively. Ranged attacks
 * release earlier so the projectile can arrive on the contact beat.
 */
export function choreography(id:number, skill:0|1|2, frame:number, evolved:boolean) {
  function pulse(start:number, apex:number, end:number) {
    if(frame<=start || frame>=end) return 0
    const u=frame<apex ? (frame-start)/(apex-start) : (end-frame)/(end-apex)
    return u*u*(3-2*u)
  }
  const impact=[10,11,12][skill]
  const gather=pulse(0,skill===0?4:6,impact-1)
  const release=pulse(impact-6,impact-2,impact+2)
  const strike=pulse(impact-3,impact,15)
  const recover=pulse(impact,impact+2,15)
  const wave=Math.sin((frame-2)*Math.PI/6)*pulse(0,7,15)
  // Forward and lateral motion use the facing vector. Elevations are upward.
  const a={
    push:0, sway:0, height:0, chest:0, reach:0, bow:0,
    tail:0, spread:0, wing:0, bank:0,
    fore:0, hind:0, kick:0, trail:0, air:0,
    punch:0, raise:0, guard:0,
    jaw:0, charge:0
  }
  switch(id*3+skill) {
    case 0: // Flame Fang: coil, extend the muzzle, snap down, recoil.
      a.push=-3*gather+6*strike
      a.height=-2*gather+2*release
      a.bow=3*gather-3*release+3*strike
      a.reach=4*strike
      a.chest=-2*gather+release
      a.jaw=pulse(3,8,11)
      a.tail=5*gather-4*release
      a.fore=4*release
      a.kick=3*strike
      a.trail=-3*strike
      a.charge=a.jaw
      break
    case 1: { // Ember Pounce: four paws airborne, then a staggered landing.
      const leap=pulse(3,8,12)
      a.push=-3*gather+3*leap
      a.height=10*leap-3*pulse(0,3,5)-3*recover
      a.air=10*leap
      a.chest=3*pulse(3,6,9)-3*strike
      a.reach=3*strike
      a.bow=2*gather+4*strike
      a.fore=5*leap+2*strike
      a.hind=3*leap+5*strike
      a.kick=7*leap
      a.trail=-6*leap
      a.tail=-4*leap+6*strike
      a.jaw=strike
      a.charge=leap
      break
    }
    case 2: // Wildfire: lift and sweep the head in a fan.
      a.height=-2*gather+release
      a.push=-2*gather+2*release
      a.sway=-3*release+3*strike
      a.chest=4*gather
      a.bow=-3*gather+2*strike
      a.reach=2*release
      a.fore=4*gather
      a.jaw=Math.min(1,release+strike)
      a.tail=6*pulse(0,8,15)
      a.charge=Math.min(1,gather+release)
      break
    case 3: // Vine Lash: step across and whip the antlers sideways.
      a.sway=-3*gather+4*release-2*recover
      a.height=-2*gather
      a.push=3*release
      a.fore=6*gather
      a.kick=5*release
      a.reach=4*release
      a.bow=-2*gather+4*release
      a.tail=4*wave
      a.charge=release
      break
    case 4: // Briar Bloom: rear up, open the ruff and set down gently.
      a.height=2*release
      a.push=-2*release
      a.chest=7*release
      a.fore=13*release
      a.kick=-4*gather+5*strike
      a.bow=-2*release+3*recover
      a.tail=-4*release
      a.charge=Math.max(gather,release,strike)
      break
    case 5: // Root Snare: paw the earth twice and drive the crown low.
      a.height=-3*strike
      a.fore=5*pulse(0,3,5)+9*pulse(5,9,12)
      a.kick=4*release-3*strike
      a.chest=2*gather-3*strike
      a.reach=4*strike
      a.bow=-2*gather+5*strike
      a.tail=5*strike
      a.charge=release
      break
    case 6: // Bubble Shot: inhale, spit, then bob backwards.
      a.height=2*gather-2*strike
      a.push=2*release-3*strike
      a.chest=2*gather
      a.reach=-2*gather+4*release
      a.bow=2*wave
      a.tail=5*strike
      a.jaw=release
      a.charge=gather
      break
    case 7: // Skip Tide: two quick skipping bounds, with the fins trailing.
      a.air=4*pulse(1,4,7)+7*pulse(7,10,14)
      a.height=a.air-2*recover
      a.sway=3*wave
      a.push=3*release
      a.tail=-5*wave
      a.chest=2*wave
      a.fore=a.air*.7
      a.hind=a.air*.5
      a.kick=5*release
      a.trail=-5*release
      a.bow=3*strike
      a.jaw=release
      a.charge=release
      break
    case 8: { // Undertow: wind the tail around, brace and haul back.
      const wind=pulse(0,8,15)
      a.sway=4*wave
      a.push=3*gather-4*strike
      a.height=-2*wind
      a.tail=10*wind
      a.bank=-7*wave
      a.bow=3*gather-4*strike
      a.chest=3*strike
      a.fore=3*strike
      a.kick=4*strike
      a.charge=wind
      break
    }
    case 9: // Feather Dart: flick one wing like a throwing arm.
      a.height=3*gather
      a.wing=-4*gather+5*release
      a.spread=3*release
      a.bank=7*gather-9*release
      a.push=4*release
      a.sway=2*wave
      a.bow=2*release
      a.charge=release
      break
    case 10: // Wind Shear: backstroke, rapid downbeat and lift.
      a.height=4*gather-2*release+4*strike
      a.wing=-12*gather+15*release-6*recover
      a.spread=6*gather+4*release
      a.tail=4*release
      a.push=-4*strike
      a.bow=-2*gather+3*release
      a.charge=release
      break
    case 11: // Sky Dive: climb, fold wings, extend talons, bank out.
      a.height=13*gather-3*strike+5*recover
      a.wing=5*gather-8*strike+9*recover
      a.bank=4*wave
      a.spread=-9*release+4*recover
      a.push=5*strike
      a.tail=8*strike
      a.bow=5*strike
      a.kick=6*strike
      a.charge=strike
      break
    case 12: // Dust Spark: shake glitter from the hindwings.
      a.wing=5*Math.sin(frame*1.65)*pulse(1,7,14)
      a.bank=4*wave
      a.height=2*wave
      a.spread=3*release
      a.sway=2*wave
      a.charge=release
      break
    case 13: // Dream Drain: curl forward and draw the captured light in.
      a.push=5*gather-5*strike
      a.height=-2*gather+5*strike
      a.wing=3*gather-6*strike
      a.spread=5*gather-5*strike
      a.bow=2*gather-2*strike
      a.tail=-4*strike
      a.charge=strike
      break
    case 14: // Moon Haze: slow ascending spiral with a full wing display.
      a.height=9*release
      a.sway=7*wave
      a.bank=6*wave
      a.wing=-5*gather+2*release
      a.spread=7*release
      a.tail=4*wave
      a.charge=Math.max(gather,release)
      break
    case 15: // Stone Fist: shoulder turn and a single heavy straight.
      a.push=-2*gather+4*strike
      a.sway=-2*gather+2*strike
      a.height=-2*gather
      a.punch=-4*gather+20*strike
      a.raise=5*gather+9*strike
      a.guard=3*strike
      a.charge=strike
      break
    case 16: // Fault Line: both arms overhead, slam and settle.
      a.height=3*gather-5*strike
      a.bow=-2*gather+3*strike
      a.raise=24*gather+12*release-2*strike
      a.punch=5*strike
      a.guard=-3*gather
      a.charge=strike
      break
    case 17: // Crystal Guard: cross forearms, brace, open a shield.
      a.guard=9*gather-5*strike
      a.raise=11*gather+7*strike
      a.bow=2*gather
      a.height=-3*gather+2*strike
      a.punch=5*strike
      a.charge=Math.max(gather,release,strike)
      break
    case 18: // Static Kick: spring onto the forepaws and thrust a hind foot.
      a.height=-2*gather+5*release+2*strike
      a.push=-3*gather+5*strike
      a.chest=2*gather-3*strike
      a.hind=4*release+5*strike
      a.kick=16*strike
      a.bow=2*strike
      a.tail=5*release
      a.charge=strike
      break
    case 19: { // Thunderstep: compress, streamline and ricochet.
      const bounce=pulse(10,13,15)
      a.height=-3*gather+6*release+6*bounce
      a.push=-3*gather+7*strike-3*bounce
      a.tail=9*release+5*strike
      a.bow=4*gather+4*release-3*bounce
      a.reach=4*strike
      a.hind=4*release
      a.trail=-6*release
      a.fore=5*release
      a.kick=5*release
      a.charge=Math.max(gather,release,strike)
      break
    }
    case 20: // Storm Crown: rise on the haunches to draw down lightning.
      a.chest=4*release
      a.height=-2*gather+release
      a.bow=2*gather-2*release+3*strike
      a.fore=10*release
      a.tail=-4*release
      a.charge=Math.max(gather,release,strike)
      break
    case 21: // Pincer Chop: raise the large pincer, then snap down.
      a.push=-3*gather+4*strike
      a.raise=10*release-3*strike
      a.punch=7*strike-3*gather
      a.sway=3*wave
      a.jaw=Math.max(gather,release)-strike
      a.guard=-2*strike
      a.charge=release
      break
    case 22: // Riptide Clamp: open, grasp and haul with both pincers.
      a.push=5*release-4*recover
      a.raise=4*release+6*strike
      a.punch=7*release-3*recover
      a.guard=7*strike
      a.jaw=release-strike
      a.height=-2*gather+2*strike
      a.charge=Math.max(release,strike)
      break
    case 23: // Coral Bastion: hunker under the shell and heave it up.
      a.height=-3*gather+3*release
      a.raise=-3*gather+9*release
      a.guard=7*gather-3*release
      a.bow=5*gather
      a.spread=6*release
      a.charge=Math.max(gather,release,strike)
      break
    case 24: // Star Quill: draw the train sideways and flick it outward.
      a.bank=5*wave
      a.tail=-4*gather+7*release
      a.sway=-3*gather+4*release
      a.push=3*strike
      a.wing=-4*gather+4*release
      a.bow=3*release
      a.charge=release
      break
    case 25: // Comet Veil: fold and bank, then climb into a turn.
      a.spread=-6*gather+4*release
      a.wing=5*gather-7*release
      a.bank=9*wave
      a.sway=6*wave
      a.height=-3*gather+8*release
      a.tail=7*release
      a.charge=Math.max(gather,release)
      break
    case 26: // Celestial Choir: lift the wings and open the full fan.
      a.wing=-10*release+4*strike
      a.spread=3*release
      a.height=-3*gather+4*release
      a.tail=12*release+4*strike
      a.bow=-3*release+4*strike
      a.charge=Math.max(gather,release,strike)
      break
    case 27:
      a.bow=4*gather-4*strike;a.bank=6*wave;a.push=5*strike
      break
    case 28:
      a.height=-3*gather+4*release;a.bow=6*gather-5*strike
      a.fore=5*release;a.raise=4*release;a.charge=gather
      break
    case 29:
      a.height=5*gather-2*strike;a.bow=-6*gather+5*strike
      a.raise=7*gather;a.charge=strike
      break
    case 30:
      a.bank=-6*wave;a.push=5*release;a.tail=11*wave;a.bow=4*strike
      break
    case 31:
      a.wing=-8*gather+9*release;a.height=5*release;a.sway=5*wave
      a.bank=8*wave;a.charge=release
      break
    case 32:
      a.wing=-11*gather+7*strike;a.spread=8*release;a.bow=-5*gather
      a.height=6*release;a.tail=12*wave;a.charge=Math.max(gather,release)
      break
  }
  if(evolved){
    a.charge=Math.min(1,a.charge*1.25)
    a.tail*=1.18
    a.spread*=1.12
  }
  return a
}
