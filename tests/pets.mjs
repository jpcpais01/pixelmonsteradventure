import {chromium} from 'playwright'
import assert from 'node:assert/strict'

// Pet actions run on the game clock. Hold fighter AI still in this test
// to distinguish each assistant's actual damage and support from allied AI.
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  const result=await page.evaluate(async()=>{
    const {pets,petIcon,drawPet,updatePet}=await import('/src/pets.ts')
    const {Battle,makeMon}=await import('/src/combat.ts')
    const {petFrame}=await import('/src/petArt.ts')
    const canvas=document.createElement('canvas'),p=canvas.getContext('2d')
    canvas.width=300;canvas.height=200
    const at=a=>({x:a.x+120,y:a.y+100,scale:1})
    function trial(petId,rate,mode='active'){
      const spawn=x=>({mon:makeMon(0,3),x,y:0})
      const fight=new Battle([spawn(-42),spawn(-32)],[spawn(64)],()=>true,()=>{},1,()=>.5)
      const [first,ally,foe]=fight.fighters
      ally.mon.hp-=40
      ally.cooldowns=[1,4,0]
      if(mode==='link'){fight.linkTarget=foe;foe.mon.hp=2}
      const g={fight,time:0,battleStart:0,hero:{x:0,y:0,angle:1,distance:0},
        save:{pets:mode==='unowned'?[]:[petId],petId},world:{walkable:()=>true},fx(){}}
      const hp=ally.mon.hp,enemy=foe.mon.hp
      for(let i=0;i<2*rate;i++){
        g.time+=1/rate
        if(mode==='unequip'&&g.time>1.3)g.save.petId=-1
        updatePet(g,1/rate)
        if(i===Math.floor(rate*1.35))drawPet(g,p,at,0)
        if(g.time<1.46&&foe.mon.hp!==enemy)throw Error('Pet damage before impact')
      }
      if(first.guardTime||first.mon.hp!==first.maxHP)throw Error('Wrong pet assist target')
      return {damage:enemy-foe.mon.hp,cooldown:ally.cooldowns[1],guard:ally.guardTime,heal:ally.mon.hp-hp}
    }
    const checks=pets.map((_,id)=>{
      const icon=petIcon(id)
      if(icon.width!==96||icon.height!==96)throw Error('Pet portrait size')
      const appearances=new Set()
      for(let turn=0;turn<16;turn++){
        const frame=petFrame(id,turn*Math.PI/8,.23,false)
        if(frame.image.width<22||frame.image.height<22)throw Error('Missing pet art')
        appearances.add(frame.image.toDataURL())
      }
      if(appearances.size!==16)throw Error('Missing direction')
      return [trial(id,30),trial(id,144),trial(id,60,'link'),trial(id,60,'unowned'),trial(id,60,'unequip')]
    })
    return checks
  })
  assert.equal(result.length,3)
  for(const [a,b,link,unowned,unequip] of result){
    assert.ok(a.damage>0)
    assert.deepEqual(a,b)
    assert.equal(link.damage,1)
    assert.deepEqual(unowned,{damage:0,cooldown:4,guard:0,heal:0})
    assert.deepEqual(unequip,unowned)
  }
  assert.equal(result[0][0].cooldown,3)
  assert.ok(result[1][0].heal>0)
  assert.equal(result[2][0].guard,2)
  console.log(result.map(([v])=>v))
}finally{await browser.close()}
