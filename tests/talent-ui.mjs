import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:720},hasTouch:true})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.evaluate(async()=>{
    const {Game}=await import('/src/game.ts')
    const {UI}=await import('/src/ui.ts')
    const {measureDisplay}=await import('/src/display.ts')
    const {makeMon}=await import('/src/combat.ts')
    const g=new Game()
    Object.assign(g.save,{created:true,party:[makeMon(0)]})
    measureDisplay()
    document.querySelector('#launch').remove()
    const ui=new UI(g,{screen:a=>a,scale:1})
    window.visit=(job,xp)=>{
      g.paneTo()
      Object.assign(g.save,{xp,talents:[]})
      g.save.character.job=job
      measureDisplay()
      g.paneTo('profile')
    }
    window.balance=()=>g.talentPoints
    visit(0,0)
    await document.fonts.ready
  })
  const panel=page.locator('.talentMenu')
  const tap=key=>panel.locator('[data-do="'+key+'"]').tap()
  const balance=()=>page.evaluate(()=>balance())
  assert.equal(await panel.locator('.talentNode').count(),15)
  assert.equal(await balance(),1)
  await tap('learnTalent')
  assert.equal(await balance(),0)
  await tap('talent3')
  assert.equal(await panel.locator('[data-do=learnTalent]').count(),0)
  const overflow=[]
  for(const [width,height,job] of [[1280,720,0],[844,390,1],[568,320,2],[390,844,0]]){
    await page.setViewportSize({width,height})
    await page.evaluate(job=>visit(job,5300),job)
    for(const id of [1,4,7,10,13,0,3]){
      await tap('talent'+id)
      await tap('learnTalent')
    }
    assert.equal(await balance(),2)
    await tap('talent14')
    await tap('required11')
    assert.equal(await panel.locator('[data-do=talent11]').getAttribute('aria-pressed'),'true')
    if(shots)await panel.screenshot({path:shots+'/skills-'+width+'.png'})
    const over=await panel.evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
    if(over.some(d=>d>1))overflow.push({width,over})
    await tap('confirmReset')
    await tap('cancelReset')
    assert.equal(await balance(),2)
    await tap('confirmReset')
    await tap('resetTalents')
    assert.equal(await balance(),9)
  }
  assert.deepEqual(errors,[])
  assert.deepEqual(overflow,[])
  console.log('All 3 classes, unlocks, dependencies, point spending, and refunds passed at 4 sizes.')
}finally{await browser.close()}
