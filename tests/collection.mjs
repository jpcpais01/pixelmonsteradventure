import {chromium} from 'playwright'
import {xiaomi17} from './xiaomi17.mjs'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
const dest=process.env.SHOTS
if(dest)mkdirSync(dest,{recursive:true})
try{
  for(const [device,options] of [['Xiaomi',xiaomi17],['Desktop',{viewport:{width:1366,height:768}}]]){
    const p=await browser.newPage(options),errors=[],over=[]
    p.setDefaultTimeout(10000)
    p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
    await p.routeWebSocket('**/*',()=>{})
    await p.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:"import '/src/styles.css'"}))
    await p.goto(process.env.DEV_URL||'http://localhost:3000')
    await p.emulateMedia({reducedMotion:'reduce'})
    await p.evaluate(async()=>{
      const {Game,saveKey}=await import('/src/game.ts')
      const {UI}=await import('/src/ui.ts')
      const {Renderer}=await import('/src/render.ts')
      const {makeMon,totalXP}=await import('/src/combat.ts')
      // This is a real 0.11 schema with old mount selection, trained
      // creatures, an active support and no stored pet, aura or XP bank.
      const party=[16,17,3,9,4,0,1,2,6,7,8,11,12,13,14,15,18,19,20,21,5,10].map((id,i)=>makeMon(id,12+i))
      localStorage[saveKey]=JSON.stringify({created:true,party,support:[17],coins:1450,xp:80,mountId:9})
      const g=new Game(),r=new Renderer(g),ui=new UI(g,r)
      const total=()=>g.party.reduce((sum,m)=>sum+totalXP(m),g.save.xpBank)
      window.x={Game,g,r,ui,total,before:total(),saveKey}
      if(g.mount.name!=='Briarhorn'||g.mounts.length!==2||g.party.length!==22||g.save.petId!==0)throw Error('Legacy migration failed')
      document.querySelector('#launch').remove()
      await document.fonts.ready
      r.resize();r.paint(.04);ui.draw()
    })
    async function shot(key){
      const overflow=await p.evaluate(()=>Array.from(document.querySelectorAll('.collection,.collectionSheet,.bestiary,.albumPortrait,.keeperSheet,.talentMenu,.collectionBody')).map(n=>[n.className,n.scrollWidth-n.clientWidth,n.scrollHeight-n.clientHeight]).filter(([,w,h])=>w>2||h>2))
      if(overflow.length)over.push([key,overflow])
      if(dest)await p.screenshot({path:dest+'/'+device+'-'+key+'.png'})
    }
    const tap=key=>p.locator('[data-do="'+key+'"]').last()[device==='Xiaomi'?'tap':'click']()
    const act=key=>tap('collect:'+key)
    await shot('World')
    await tap('bag');await shot('Backpack')
    await tap('retinue');await shot('Pets');await act('pick1');await act('use')
    assert.deepEqual(await p.evaluate(()=>[x.g.save.coins,x.g.save.petId]),[1210,1])
    await act('tab1');await act('pick0');await act('use');await shot('Mounts')
    assert.equal(await p.evaluate(()=>x.g.mount.name),'Skycrest')
    await act('pick1');await shot('Stag')
    await tap('auras');await shot('Auras')
    await p.evaluate(()=>x.g.paneTo('profile'));await shot('Profile')
    await tap('close');await tap('party');await tap('companion');await shot('Details')
    await tap('enhance');await act('Moon');await act('skin1');await shot('Evolution')
    assert.deepEqual(await p.evaluate(()=>[x.g.party[0].skin,x.g.party[0].path]),[1,'Moon'])
    await act('tab1');await act('reset');await shot('Reset')
    await act('confirm')
    assert.equal(await p.evaluate(()=>x.g.party[0].level),1)
    await shot('Train');await act('invest')
    assert.equal(await p.evaluate(()=>x.g.party[0].level),12)
    await shot('Ascend')
    assert.ok(await p.locator('#levelUp').count())
    await p.evaluate(()=>document.querySelector('#levelUp')?.remove())
    await act('tab2')
    assert.equal(await p.locator('[data-do="collect:donor1"]').count(),0)
    await act('donor2');await act('donor3');await shot('Fusion')
    await act('fuse');await shot('Review')
    await act('cancel')
    assert.equal(await p.evaluate(()=>x.g.party.length),22)
    await act('fuse');await act('confirm')
    assert.equal(await p.evaluate(()=>x.g.party.length),20)
    assert.equal(await p.evaluate(()=>x.total()===x.before),true)
    assert.deepEqual(await p.evaluate(()=>{
      const g=new x.Game()
      return [g.party.length,g.mounts.length,g.mount.name,g.save.petId,g.party[0].skin,g.save.support,g.save.xpBank]
    }),[20,2,'Skycrest',1,1,[17],0])
    await tap('close');await tap('close');await tap('close')
    await p.evaluate(()=>{const {g,r,ui}=x;g.update(.02);r.paint(.04);ui.draw()})
    assert.equal(await p.evaluate(()=>x.r.scene.gl.getError()),0)
    await p.evaluate(()=>{
      const {g,Game}=x
      g.save.stable=[]
      g.save.xp=320
      if(g.mounts.length!==1)throw Error('Ground mount should still be locked at level five')
      g.startTrial('event')
      g.finish('win')
      if(!(new Game()).mounts.some(m=>m.id===9))throw Error('Boss mount did not persist')
    })
    console.log(device,'overflow',JSON.stringify(over))
    assert.deepEqual(errors,[])
    assert.deepEqual(over,[])
    await p.close()
  }
}finally{await browser.close()}
