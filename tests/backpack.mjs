import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {xiaomi17} from './xiaomi17.mjs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const shots=process.env.SHOTS
if(shots)mkdirSync(shots,{recursive:true})
try{
  for(const [device,options] of [['desktop',{viewport:{width:1440,height:900}}],['xiaomi17',xiaomi17]]){
    const page=await browser.newPage(options)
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
      const {awardGear}=await import('/src/gear.ts')
      const g=new Game()
      Object.assign(g.save,{created:true,party:[makeMon(0)],coins:2300,xp:5300})
      g.save.character.job=2
      measureDisplay()
      document.querySelector('#launch').remove()
      const ui=new UI(g,{screen:a=>a,scale:1})
      window.packState=()=>({gear:g.save.gear,coins:g.save.coins})
      window.fill=()=>{
        for(let i=0;i<32;i++)awardGear(g.save.gear,2,i%8,Math.floor(i/8))
        g.render()
      }
      window.openPack=()=>g.paneTo('equipment')
      g.paneTo('bag')
      await document.fonts.ready
    })
    const root=page.locator('.backpack')
    const gear=key=>root.locator('[data-gear="'+key+'"]')[device==='desktop'?'click':'tap']()
    const state=()=>page.evaluate(()=>packState())
    const shot=async label=>{if(shots)await page.screenshot({path:shots+'/'+device+'-'+label+'.png'})}
    const check=async()=>{
      const metrics=await root.evaluate(panel=>{
        const boxes=[panel,...panel.querySelectorAll('.packBody,.packBar,.packFrame,.packInfo,.packOutfit,.packInventory,header')]
        return boxes.map(e=>[e.className,e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]).filter(([,x,y])=>x>1||y>1)
      })
      assert.deepEqual(metrics,[])
    }
    await shot('starter')
    await check()
    assert.equal(await root.locator('.packSlot').count(),8)
    assert.equal(await root.locator('.packScene .g-model').count(),1)
    await gear('supplies')
    await root.locator('[data-do=party]').waitFor()
    await page.evaluate(()=>fill())
    await gear('pick24')
    const before=await state()
    await gear('tryOn')
    await root.locator('.g-rotate.left').click()
    const angle=Number(await root.getAttribute('data-turn'))
    await page.keyboard.press('ArrowRight')
    assert.equal(Number(await root.getAttribute('data-turn')),(angle+15)%16)
    await gear('tryOn')
    assert.deepEqual(await state(),before)
    assert.ok(await root.locator('.packGrid [aria-pressed=true]').evaluate(button=>{
      const tile=button.getBoundingClientRect(),grid=button.parentElement.getBoundingClientRect()
      return tile.top>=grid.top-1&&tile.bottom<=grid.bottom+1
    }), 'Selected item should be fully visible')
    await shot('inventory')
    await check()
    await gear('equip')
    const swapped=await state()
    assert.equal(swapped.gear.equipped[0],24)
    await gear('upgrade')
    assert.equal((await state()).gear.items[24].rank,1)
    assert.equal((await state()).coins,swapped.coins-35)
    await gear('remove')
    assert.equal((await state()).gear.equipped[0],-1)
    await gear('best')
    assert.ok((await state()).gear.equipped.every(i=>i>=24))
    await gear('list2')
    assert.equal(await root.locator('.packTile').count(),8)
    await gear('slot6')
    await shot('equipped')
    await check()
    await gear('list1')
    assert.equal(await root.locator('.packTile .worn').count(),0)
    for(const action of ['walkMarket','spells','quests','retinue']){
      assert.equal(await root.locator('[data-do='+action+']').count(),1)
    }
    await gear('close')
    await page.evaluate(()=>openPack())
    assert.equal((await state()).gear.items[24].rank,1)
    assert.deepEqual(errors,[])
    console.log(device,'outfit, rotation, inventory, swaps, upgrades, shortcuts and filters passed')
    await page.close()
  }
}finally{await browser.close()}
