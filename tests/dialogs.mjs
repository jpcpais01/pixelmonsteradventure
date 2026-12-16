import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(async()=>{
    await import('/src/styles.css')
    const {Game}=await import('/src/game.ts')
    const {makeMon}=await import('/src/combat.ts')
    const {Renderer}=await import('/src/render.ts')
    const {UI}=await import('/src/ui.ts')
    const {quests}=await import('/src/quests.ts')
    const g=new Game()
    g.save.character={name:'Willow',job:1,skin:1,hair:5,style:2}
    g.save.xp=3610
    g.save.created=true
    g.save.party=[0,1,2,3,4,5,6,7,8,9,10].map(id=>makeMon(id,5))
    g.save.time=100
    const r=new Renderer(g),ui=new UI(g,r)
    g.group=g.wild.filter(w=>w.group===27)
    g.team=[0,1,2];g.save.support=[1,2]
    window.refresh=()=>{r.resize();r.paint(1);ui.draw()}
    window.show=name=>{
      const id=name.startsWith('scene')?Number(name.slice(5)):15
      g.save.quests={index:id,progress:name==='done'?quests[id].target:0}
      g.detail=0
      if(name==='coastReward')g.result='Starlight Shroud\n+360 coins · +500 keeper XP'
      if(name==='reward')g.result='Starlight Pendant\n+220 coins · +320 keeper XP\nKeeper Lv. 64'
      if(name==='win'){g.battleRewards={fighterXP:246,keeperXP:100,coins:30};g.result='Keeper Lv. 45'}
      if(name==='lose')g.result='Your team recovered at Willowbrook Inn.'
      g.paneTo(name==='done'||name.startsWith('scene')?'quests':name)
      const a=ui.modal.firstElementChild
      const {x,y,right,bottom}=a.getBoundingClientRect()
      const arts=ui.modal.querySelectorAll('[data-chapter] canvas')
      return {x:a.scrollWidth-a.clientWidth,y:a.scrollHeight-a.clientHeight,
        inside:x>=0&&y>=0&&right<=innerWidth+.5&&bottom<=innerHeight+.5,
        art:arts.length?arts[0].width:0}
    }
    await document.fonts.ready
  })
  let checked=0
  for(const [width,height] of [[1440,900],[390,844],[844,390],[568,320],[320,568],[768,1024],[1280,720]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>window.refresh())
    for(const name of ['scene0','scene3','scene6','scene10','scene15','done','archive','companion','party','journal','profile','settings','bag','guide','spells','reward','win','lose','inn','map','coast','coastReward','equipment','shop']){
      const dims=await page.evaluate(name=>window.show(name),name)
      checked++
      if(dims.y>1||dims.x>1||!dims.inside)console.log(width,name,dims)
      if(name.startsWith('scene'))assert.equal(dims.art,480)
      if(name==='party')assert.ok(dims.y<=1,'Team controls should fit at '+width)
      if(!dims.inside||dims.x>1)errors.push([width,name,dims])
      if(shots&&[1440,390,568].includes(width))await page.screenshot({path:shots+'/'+name+width+'.png'})
    }
  }
  for(let i=0;i<16;i++){
    const dims=await page.evaluate(i=>window.show('scene'+i),i)
    assert.equal(dims.art,480)
    assert.ok(dims.y<=1)
  }
  if(process.env.ART){
    const sheet=await page.evaluate(async()=>{
      const {questScene}=await import('/src/questScenes.ts')
      const c=document.createElement('canvas')
      c.width=1944;c.height=3272
      const p=c.getContext('2d')
      p.imageSmoothingEnabled=false
      p.fillStyle='#061820';p.fillRect(0,0,c.width,c.height)
      for(let i=0;i<16;i++)p.drawImage(questScene(i),8+i%2*968,8+Math.floor(i/2)*408,960,400)
      return c.toDataURL()
    })
    writeFileSync(process.env.ART,Buffer.from(sheet.split(',')[1],'base64'))
  }
  await page.locator('.qIndex').click()
  await page.locator('[data-do=chapter3]').click()
  assert.match(await page.locator('.qHeading h2').innerText(),/Last Ferry/)
  await page.locator('.qPage [data-do=quests]').click()
  assert.match(await page.locator('.qHeading h2').innerText(),/All Safely Home/)
  assert.deepEqual(errors,[])
  console.log(checked,'layouts checked plus 16 chapter paintings and archive navigation')
}finally{await browser.close()}
