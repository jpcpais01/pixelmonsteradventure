import type {Character} from './progression'
import type {Gear} from './gear'
import {portraitGear} from './portraitGear'

// The same six-step ramps are used under the field camera and in portraits.
export const HAIR_RAMPS=[
  '361927 592535 874134 b96036 e48343 fdc975',
  '131627 22213a 302d47 494360 706784 aca0b3',
  '401934 6c2b42 9b423b d65632 ff8f47 ffd48a',
  '592b3f 8d4b35 bc7638 e1a23f f7d674 fff6b4',
  '2a2849 4b4d70 777ba0 a4b0ce dce2ee fffcf9',
  '251c3e 3d275b 623f89 8a54ae ca85cf ffc3e6'
]
export const SKIN_RAMPS=[
  '733032 ac4d3e dc7750 f8a768 ffd38e ffe9b6',
  '73323d b45b58 e59477 ffbfa0 ffe1c4 fff6d9',
  '612536 8e403d b6593d d6804b f8ab66 ffd594',
  '431e32 693038 853d34 a4563a cb7c50 f1aa72',
  '2a182c 442338 5e2d36 793e39 a05d4a c78561'
]
export const SCARF_RAMPS=[
  '5b2032 902636 b7292f e54233 ff7953 ffbd76',
  '261943 462072 682fb2 9355df b78bf9 f0dfff',
  '103633 115645 147857 26a66b 7eda85 d6f49b'
]
export const COAT_RAMPS=[
  '1e1a36 283459 435274 64799c 9dbdd3 d5effa',
  '1f183d 302265 384799 455abd 7b96ed 9ce7ff',
  '202436 303746 365653 487970 68a88d c2ebae'
]
export const GEAR_RAMPS=[
  '391e2c 713929 a9542e d37b38 f5b966 ffe398',
  '232639 384266 526990 8daaca c7e3ed f6fff8',
  '172b4e 194679 257eba 4dc4fc aaeaff fbffff',
  '552d31 914822 ce782f ffbe55 ffe594 fff6cb'
]
export const HAIR_COLORS=HAIR_RAMPS.map(r=>'#'+r.split(' ')[3])
export const SKIN_COLORS=SKIN_RAMPS.map(r=>'#'+r.split(' ')[4])
export const HAIR_STYLES=['Windswept','Cropped','High knot','Long']

const wornTier=(gear:Gear|undefined,slot:number)=>gear?.items[gear.equipped[slot]]?.tier??-1

export function appearanceKey(c:Character,gear?:Gear){
  const face=1+((c.job*4+c.style)*SKIN_RAMPS.length+c.skin)*HAIR_RAMPS.length+c.hair
  if(!gear)return face
  // Portraits show five pieces. Rank changes affect stats only.
  const equipped=[0,1,2,6,7].reduce((key,id)=>key*5+wornTier(gear,id)+1,0)
  return face+equipped*3*HAIR_STYLES.length*SKIN_RAMPS.length*HAIR_RAMPS.length
}

export function drawHeroPortrait(character:Character,gear?:Gear):HTMLCanvasElement {
  return heroPortrait(character,gear)
}

// Rowan, lit from the left. Scanline fills keep the portrait on a native
// pixel grid, including the finer hair strands and the edge of the scarf.
export function heroPortrait(character?:Character,gear?:Gear): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 88
  const ctx = canvas.getContext('2d')!
  const hair = HAIR_RAMPS[character?.hair??0].split(' ')
  const tone = SKIN_RAMPS[character?.skin??0].split(' ')
  const scarf = SCARF_RAMPS[character?.job??0].split(' ')
  const coat = COAT_RAMPS[character?.job??0].split(' ')
  const style = character?.style??0
  const remap:Record<string,string> = {}
  if(character){
    const from = (base:string, values:string[])=>base.split(' ').forEach((col,i)=>remap[col]=values[i])
    from('541a38 841b39 c32433 ff4831 ff9560',scarf)
    from('c92c36 f03728 ff8551 ff7847',[scarf[2],scarf[3],scarf[4],scarf[4]])
    from('162247 274078 4272ac 6097c9 7ebcd5',coat.slice(1))
  }
  const p = (color: string, ...points: number[]) => {
    ctx.fillStyle = '#' + (remap[color]??color)
    const n = points.length
    for (let y = 0; y < 88; y++) {
      const row = []
      for (let i = 0; i < n; i += 2) {
        const j = (i + 2) % n
        const a = points[i+1], b = points[j+1]
        if ((a > y) !== (b > y))
          row.push(Math.round(points[i] + (points[j] - points[i]) * (y - a) / (b - a)))
      }
      row.sort((a,b) => a - b)
      for (let i = 0; i < row.length; i += 2)
        ctx.fillRect(row[i], y, row[i+1] - row[i] + 1, 1)
    }
  }
  const dot = (color: string, x: number, y: number, w=1, h=1) => {
    ctx.fillStyle = '#' + (remap[color]??color)
    ctx.fillRect(x,y,w,h)
  }
  const ink='20172c', dark='3e2132', brown='682e32', red='9a4030', copper='c55b30', amber='e98a45', sun='ffcb74'
  const [shade,tan,peach,skin,light]=character?tone.slice(1):['ad5450','e5845f','ffb673','ffd899','fff0c1']
  // Upper silhouette remains visible under the circular HUD mask.
  if(character?.job===1){
    p(ink,0,85,11,45,21,52,29,60,55,50,67,48,82,42,76,66,85,88)
    p(scarf[1],3,82,12,48,26,58,66,50,80,46,74,68,82,87)
    p(scarf[3],66,65,68,55,77,50,73,65,74,72)
    p('ffcd67',69,57,79,47,74,66,77,52)
    p('40eaf4',68,58,74,54,71,61)
    p(scarf[4],8,76,12,50,19,57,13,57)
  }
  if(character?.job===2){
    for(let i=0;i<3;i++){
      const x=1+i*6,y=31+i*4
      p(ink,x,y,x+8,y+5,x+13,y+20,x+10,y+19,x+25,71,x+20,77,x+8,y+21,x+4,y+17)
      p('fbc366',x+2,y+4,x+7,y+7,x+12,y+18,x+5,y+15)
      p('feeed1',x+2,y+4,x+6,y+10,x+4,y+11)
      p('a5472c',x+4,y+13,x+9,y+12,x+11,y+17,x+5,y+15)
      p('bd7043',x+8,y+15,x+19,72,x+17,73)
    }
  }
  const kit=gear?portraitGear(character?.job??0,id=>wornTier(gear,id),GEAR_RAMPS,scarf,p,dot):undefined
  kit?.back()
  // Leather and indigo riding coat
  p(ink,0,88,3,78,11,70,23,66,60,65,78,74,87,87)
  p('274078',2,88,6,78,14,72,33,69,69,71,77,76,85,88)
  p('4272ac',3,88,8,77,17,72,27,73,21,88)
  p('7ebcd5',6,83,10,76,17,73,21,73,12,78)
  p('162247',39,88,41,75,64,76,71,88)
  p('6097c9',66,73,76,77,82,86,75,80)
  p(ink,12,88,19,75,27,69,40,73,32,81,29,88)
  p(brown,15,88,21,76,28,71,36,74,29,81,26,88)
  p(copper,16,88,23,75,30,73,32,74,25,79,20,88)
  p(sun,16,86,21,78,30,82,28,85,22,81,18,87)
  if(character?.job===0){
    // Fluted plate with a brass border.
    p(ink,0,83,4,70,19,64,32,72,27,84,12,81,3,88)
    p('bd6334',1,82,6,71,19,66,30,72,27,82,12,79)
    p('ffda6d',3,80,7,72,19,67,29,72,26,80,12,78)
    p(coat[2],6,77,8,73,19,68,27,73,25,79,15,76)
    p(coat[4],8,76,11,72,19,69,24,72,15,73)
    p(coat[5],9,75,11,72,20,69,12,73)
    p('f08d38',8,82,12,80,23,83,11,82)
    p(coat[4],9,84,13,83,20,86,17,88)
    p(ink,67,76,77,70,86,75,88,87,76,84)
    p('ffcf65',70,75,77,72,85,76,86,85,77,82)
    p(coat[3],72,76,77,73,83,77,85,83,77,81)
    p(coat[5],74,76,77,74,81,76,76,76)
  } else if(character?.job===1){
    p('ffc461',13,88,19,76,26,74,23,76,19,84)
    p('81edff',5,87,12,77,13,85)
    p('f9ffff',7,84,12,78,11,82)
    p('ffbe58',67,77,78,81,83,87,75,82)
  }
  kit?.chest()
  if(style===3){
    p(ink,14,54,18,33,54,18,67,39,71,59,83,72,68,68,58,50,30,57,15,76,2,70)
    p(hair[2],15,54,21,37,29,48,14,70,6,69)
    p(hair[3],18,52,19,58,11,66)
    p(hair[1],62,43,66,47,71,60,79,70,69,66)
  }
  // Scarf
  p(ink,21,73,15,67,18,60,26,57,51,55,64,59,69,64,68,72,63,76,56,86,42,83)
  p('841b39',21,72,17,67,20,60,29,58,60,59,67,64,66,71,54,84,38,80)
  p('c32433',18,67,20,60,42,60,64,63,58,78,37,75)
  p('ff4831',20,66,21,60,31,59,46,68,61,72,50,73,32,69,45,75,34,73)
  p('ff9560',20,64,22,60,26,60,38,67,26,63)
  p('541a38',27,59,60,59,65,65,49,71,38,68)
  p('f03728',38,76,58,78,66,69,57,82)
  p('ff8551',41,77,60,77,56,79)
  p('c92c36',61,65,66,64,64,69,56,74)
  p('ff7847',63,65,66,64,65,67,61,69)
  kit?.mantle()
  if(wornTier(gear,7)<0){
    // Gold clasp
    p(ink,25,75,31,68,38,74,32,82)
    p('df872b',27,75,31,70,36,74,32,80)
    p('fff29d',27,75,31,70,35,73,31,72,29,76)
    p('684030',29,75,31,72,34,74,32,78)
    dot('2fb3b9',30,74,3,2)
    dot('faffd9',30,74)
  }else kit?.amulet()
  // Neck, face and reflected light
  p(ink,29,46,31,60,42,67,55,70,60,68,68,56,67,52,70,50,67,46,69,30,54,21,28,31)
  p(shade,32,48,33,61,42,65,53,68,51,55)
  p(tan,35,50,36,60,42,64,48,65)
  p(brown,36,52,43,62,54,68,59,67,60,61)
  p(tan,31,42,34,53,42,59,55,67,59,66,66,56,66,51,68,50,66,45,67,30,56,21,34,28)
  p(peach,35,44,37,53,46,60,56,65,60,64,65,55,65,49,64,45,66,33,55,23,36,31)
  p(skin,38,45,42,54,48,59,55,63,60,62,63,57,62,50,59,44,57,32,53,29,39,34)
  p(light,40,46,49,46,54,48,47,51,42,50)
  p(light,52,59,61,59,58,61,55,61)
  p(tan,34,42,51,43,57,39,54,33,56,28,45,29,37,34)
  p(skin,45,35,55,27,58,37,54,38)
  p(tan,59,40,65,34,67,43)
  // Eyes
  p(shade,39,40,50,39,54,44,49,47,42,46)
  p('fff9dd',40,41,50,41,53,46,43,46)
  p('fff9dd',60,44,62,40,66,40,66,45,62,46)
  for(const [x,y,w] of [[45,40,6],[62,39,4]]) {
    dot(ink,x,y,w,6)
    dot('0d5669',x,y+2,w,4)
    dot('4ed4cc',x+1,y+5,w-2)
    dot('142442',x+1,y+1,w-2,3)
    dot('ffffff',x,y+1,2,2)
    dot('9ef0ef',x+w-2,y+4)
  }
  p(ink,37,39,43,38,49,39,53,41,54,44,50,41,43,40,41,42)
  p(ink,60,42,62,39,67,38,67,40,63,40)
  p(character?hair[0]:dark,37,37,42,33,47,34,55,38,52,39,43,36)
  p(character?hair[0]:dark,59,38,65,33,68,34,68,36,65,35,60,39)
  // Nose, cheekbone and smile
  p(tan,57,41,61,45,64,50,60,52,57,51,59,49)
  p(light,56,41,59,48,58,50,56,49)
  p(shade,56,51,60,51,62,50,59,52)
  dot(brown,57,51,2)
  dot(peach,42,49,2)
  dot(tan,46,48)
  dot(tan,44,50)
  p(tan,49,54,53,56,62,55,60,57,53,58)
  p(brown,49,54,54,55,62,55,60,56,53,56)
  dot(shade,50,54,2)
  dot(shade,61,55)
  dot(peach,54,58,4)
  const [base,low,mid,high,shine,spark]=character?hair:[dark,brown,red,copper,amber,sun]
  if(style===0){
    // Windblown silhouette and sideburns
    p(ink,23,61,23,56,14,59,18,51,12,53,15,46,10,39,15,35,7,36,16,27,8,27,20,20,19,13,28,16,34,8,34,3,43,8,50,3,57,2,54,8,68,7,65,13,76,17,72,21,81,32,73,30,75,40,67,34,64,29,60,35,56,25,49,35,47,30,38,38,37,49,32,45,31,56,28,53)
    p(base,25,56,23,52,17,56,22,48,15,50,17,45,12,39,22,32,12,34,20,25,14,26,22,21,21,16,31,19,36,11,36,6,44,10,54,4,50,11,65,9,61,15,73,18,69,21,78,30,69,26,73,36,67,31,64,25,61,32,56,21,50,31,49,26,36,37,35,46,32,42,27,43,29,51)
  } else {
    if(style===2){
      p(ink,10,26,5,21,4,10,12,4,23,2,30,6,35,15,30,23)
      p(low,10,24,7,20,6,11,13,6,22,4,29,7,34,15,28,21)
      p(mid,8,17,8,10,14,7,24,5,30,10,19,9,13,11)
      p(high,8,15,9,10,14,7,19,7,15,8,10,13)
      p(shine,10,12,11,9,19,6,15,8)
      p(mid,10,20,12,14,19,10,26,10,19,13)
      p('e58f33',16,20,23,13,31,11,22,18)
    }
    p(ink,14,39,17,25,26,15,35,11,46,9,58,11,67,16,73,26,71,37,63,31,57,27,46,30,38,38,37,47,33,43,29,48,24,55,16,55)
    p(base,16,40,19,26,26,17,38,12,46,11,58,13,66,18,71,26,70,34,62,28,57,24,45,29,36,37,35,42,30,39,24,53,18,52)
    p(low,17,40,20,26,28,17,45,12,59,15,68,22,69,31,59,25,54,24,43,29,33,38,26,39,21,47)
    p(mid,18,35,21,26,30,18,45,12,59,15,66,20,54,18,42,24,43,20,28,32,28,28)
    p(high,20,31,24,24,31,18,47,13,54,14,39,18,30,24)
    p(shine,23,27,28,21,39,17,34,20)
    p(shine,40,16,45,14,53,14,47,15)
    p(spark,28,22,31,19,34,19)
    p(mid,31,33,48,24,40,30,33,38)
    p(high,52,20,62,20,66,25,58,22)
    if(style===2){
      p(ink,17,26,21,17,30,11,36,13,28,18,24,24)
      p('d88031',19,24,22,18,30,12,34,13,27,17,23,23)
      p('ffdb74',20,23,23,18,30,13,32,13,25,18)
      dot('fffbb3',24,17,2)
    }
    if(style===1){
      p(ink,23,19,29,11,35,14,42,7,44,10,52,6,58,11,66,11,63,15,72,21,68,23)
      p(mid,25,19,30,14,34,16,41,10,43,12,51,8,57,13,64,12,62,16,69,21,54,17,41,16,36,20)
      p(high,28,18,31,14,35,17,40,12,46,13,52,9,48,15,59,14,36,19)
      p(mid,26,20,43,16,55,14,66,19,68,24,55,18,38,19,32,23)
      p(high,27,20,40,16,49,15,37,18,30,22)
      p(high,47,18,56,15,63,18,55,17)
      p(shine,32,16,35,16,39,14,36,17)
      p(shine,44,14,50,10,47,14)
      p(base,19,41,21,34,32,30,29,34,34,34,27,37,21,37)
      p(mid,31,40,35,36,34,41)
    } else {
      p(low,18,39,23,27,38,17,54,14,64,19,58,19,42,23,32,29)
      p(mid,19,37,25,27,39,17,56,15,38,21)
      p(high,23,29,32,20,45,17,36,20)
      p(shine,26,27,30,22,37,20)
      p(mid,21,39,31,29,44,23,32,31)
      p(high,22,37,32,28,39,26,31,30)
      p(mid,55,17,65,19,71,25,64,22)
      p(high,58,17,64,19,66,21)
      p(low,56,21,68,24,75,38,66,31)
      p(mid,58,21,68,23,73,34,67,27)
      p(high,59,21,66,22,70,27)
      p(low,55,23,60,27,59,36,57,28,51,28,47,32,44,33,43,29)
      p(mid,55,23,57,25,47,30,40,35,42,31)
      p(high,43,30,50,25,55,25,48,27)
      p(base,40,30,38,45,40,52,36,47,35,36)
    }
    if(style===3){
      p(ink,16,32,14,47,8,62,2,68,10,67,5,73,16,71,13,81,22,70,26,73,28,53,30,41)
      p(low,17,35,15,51,6,66,15,62,8,71,18,66,16,76,22,64,25,68,29,44)
      p(mid,17,36,24,36,22,49,12,64,18,48)
      p(high,17,47,18,39,22,35,20,46,14,55)
      p(shine,17,48,20,39,19,46)
      p(mid,18,65,22,49,25,54)
    }
  }
  // Ear
  p(ink,34,46,30,41,26,41,24,44,27,52,31,54,36,53)
  p(tan,35,47,30,42,27,42,26,45,28,51,32,53,35,52)
  p(skin,27,47,26,43,29,42,33,46,29,44)
  p(shade,28,45,31,45,34,49,31,51)
  dot(brown,30,47,2,2)
  dot(sun,30,52,3,2)
  dot('fff5c3',30,52)
  if(style===0){
    // Layered locks
    p(low,13,39,25,25,16,25,23,21,22,16,32,19,38,12,37,7,43,11,53,5,49,14,65,9,59,16,73,19,67,21,76,28,65,24,71,33,63,23,61,28,55,19,50,30,49,23,38,33,34,40,32,37,30,40,23,38,17,45,20,38)
    p(mid,13,39,26,24,18,24,25,21,22,16,31,19,38,13,37,7,43,12,53,5,47,15,64,9,57,17,72,19,65,22,60,19,63,25,55,17,51,25,51,19,42,27,33,32,38,26,26,32,21,38,22,34)
    p(high,15,36,29,22,23,23,31,20,38,14,37,8,42,14,52,6,44,18,62,10,55,17,51,16,43,21,45,17,31,26,34,21,23,31)
    p(shine,20,31,30,22,38,17,37,20,46,15,40,20,35,20,30,25,30,23)
    p(shine,28,20,36,15,32,19)
    p(shine,49,15,61,11,54,15)
    p(high,56,17,67,18,65,20)
    p(mid,34,41,33,35,41,29,36,36)
    p(mid,17,43,23,36,22,40)
    p(mid,18,54,23,47,22,52)
    p(low,24,53,23,44,27,50)
    p(shine,16,39,23,33,20,37)
    p(spark,24,27,31,21,30,24)
    dot(spark,35,18,3)
    dot(spark,24,20,2)
    dot(spark,38,12,1,2)
    dot(spark,50,14,3)
    dot(shine,47,16,2)
    dot(shine,38,24,3)
    dot(high,30,31,2)
    // Broken glints on loose strands
    p(mid,41,26,50,18,47,24,47,22)
    p(high,38,27,42,22,47,21)
    p(high,52,17,53,14,57,19)
    p(high,35,13,38,16,34,14,29,17)
    p(shine,16,38,22,33,20,36)
    p(high,18,43,23,36,23,39)
    p(mid,26,35,33,28,30,34)
    p(low,16,46,24,38,21,44)
    p(high,23,21,29,20,24,23)
    p(shine,23,19,29,20,25,21)
    p(shine,31,17,35,14,33,17)
    p(shine,41,15,51,7,44,15)
    p(shine,58,18,68,18,64,19)
    dot(spark,28,23,2,2)
    dot(spark,41,16,2)
    dot(shine,24,29,1,2)
    dot(shine,40,22,2)
    dot(shine,32,28,1)
    dot(high,47,25)
    dot(high,28,33,2)
    dot(high,67,24,2)
  }
  kit?.helm()
  return canvas
}
