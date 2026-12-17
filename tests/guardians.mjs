import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {xiaomi17} from './xiaomi17.mjs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
  const page=await browser.newPage(xiaomi17)
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.routeWebSocket('**/*',()=>{})
  await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
  await page.goto(process.env.DEV_URL||'http://localhost:3000')
  await page.emulateMedia({reducedMotion:'reduce'})
  const result=await page.evaluate(async()=>{
    const {Game,saveKey}=await import('/src/game.ts')
    const {UI}=await import('/src/ui.ts')
    const {Renderer}=await import('/src/render.ts')
    const {makeMon,species,movesFor}=await import('/src/combat.ts')
    const {starGate}=await import('/src/town.ts')
    const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
    document.querySelector('#launch').remove()
    g.save.created=true;g.choose();g.save.wins=4;g.save.xp=5200
    g.save.coins=20000
    const packs=g.wild.filter(w=>w.group>=90)
    const homes=[]
    for(const w of packs){
      const id=w.mon.id
      if(movesFor(id).length!==3)throw Error('Missing data for '+id)
      Object.assign(g.hero,w.home);g.grace=20
      g.update(1/60)
      if(!(g.save.adventure.seen&1<<id))throw Error('Missing sighting for '+id)
      homes.push([id,species[id].name,g.areaName,Math.round(w.x),Math.round(w.y)])
    }
    Object.assign(g.hero,{x:starGate.x,y:starGate.y})
    Object.assign(g.save,{party:[0,1,2,3,5].map(i=>makeMon(i,26)),support:[1,2,3,5]})
    for(const [id] of homes){
      g.paneTo('starGate');g.startTrial('bond',id)
      if(!g.fight?.fighters.at(-1)?.celestial)throw Error('Missing guardian')
      for(let j=0;j<90*60&&g.fight;j++)g.update(1/60)
      if(!g.party.some(m=>m.id===id))throw Error('Missing recruitment for '+id)
    }
    g.paneTo()
    g.persist()
    const saved=JSON.parse(localStorage[saveKey])
    if(saved.party.length!==11)throw Error('Party not saved')
    g.save.party=species.map((_,i)=>makeMon(i,3))
    g.save.support=[16,17,18,19]
    Object.assign(g.hero,{x:0,y:0})
    g.resetPet()
    await document.fonts.ready
    r.resize();r.paint(.04);ui.draw()
    document.querySelector('#toast').className=''
    window.verify={g,r,ui}
    return {homes,gl:r.scene.gl.getError(),width:r.view.width,height:r.view.height}
  })
  console.log(result)
  assert.deepEqual(result.homes.map(a=>a[0]).sort(),[16,17,18,19,20,21])
  assert.deepEqual([result.width,result.height,result.gl],[2656,1220,0])
  const snap=async name=>{
    if(shots)await page.screenshot({path:shots+'/'+name+'.png'})
  }
  const tap=key=>page.locator('[data-do="'+key+'"]').last().tap()
  await snap('Xiaomi-town')
  await tap('journal')
  const strip=page.locator('.albumStrip')
  assert.equal(await strip.locator('button').count(),22)
  for(const id of [16,17,18,19,20,21]){
    await tap('detail'+id)
    assert.equal(await strip.locator('[aria-pressed=true]').getAttribute('data-do'),'detail'+id)
    assert.ok((await page.locator('.albumPortrait .name').innerText()).includes(result.homes.find(a=>a[0]===id)[1]))
    await snap('Xiaomi-mon'+id)
    await tap('album1')
    assert.equal(await page.locator('.albumMoves>div').count(),3)
    await tap('album0')
  }
  await tap('close')
  await tap('party')
  await tap('detail21')
  await snap('Xiaomi-team')
  await tap('lead')
  assert.equal(await page.evaluate(()=>verify.g.party[0].id),21)
  await page.evaluate(()=>verify.g.paneTo('profile'))
  await tap('talent1');await tap('learnTalent')
  assert.deepEqual(await page.evaluate(()=>verify.g.save.talents),[1])
  await snap('Xiaomi-talents')
  await tap('close')
  await tap('map')
  await page.locator('[data-map=in]').tap()
  await snap('Xiaomi-atlas')
  await tap('close')
  assert.deepEqual(errors,[])
  console.log('Six wild species discovered and recruited. Album, moves, leader, talent and map controls passed.')
}finally{await browser.close()}
