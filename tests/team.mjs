import {chromium} from 'playwright'
import assert from 'node:assert/strict'

// Start from a keeper save with three recruits at a wild pack's spawn.
// The encounter, casting, targeting, resolution and reward screens are live.
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
 const page=await browser.newPage({viewport:{width:1152,height:720}})
 const errors=[]
 page.on('pageerror',e=>errors.push(String(e)))
 await page.addInitScript(()=>localStorage.setItem('wildkin/1',JSON.stringify({
  pos:{x:-649,y:305},wins:7,party:[0,1,2].map((id,i)=>({id,level:3,hp:[134,146,138][i],xp:65}))
 })))
 await page.goto(process.env.GAME_URL||'http://localhost:4173')
 const click=a=>page.locator('[data-do="'+a+'"]').last().click({timeout:8000})
 await click('create')
 await page.locator('[data-do=fight]').waitFor({timeout:10000})
 assert.equal(await page.locator('.foes button').count(),3)
 await click('team1');await click('team2')
 assert.equal(await page.locator('.roster .chosen').count(),3)
 await click('equip3');await click('equip1')
 await click('target1');await click('fight')
 assert.equal(await page.locator('[data-spell=buff]').count(),1)
 assert.equal(await page.locator('[data-spell=link]').count(),0)
 await page.waitForTimeout(1400)
 if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS+'/Team.png'})
 await page.locator('.result').waitFor({timeout:65000})
 const result=await page.locator('.result').innerText()
 console.log('Three-on-three result',result)
 const save=await page.evaluate(()=>JSON.parse(localStorage['wildkin/1']))
 if(save.wins===8){
  assert.equal(save.party.length,3)
  assert.ok(save.party.every(m=>m.level>=4))
  assert.match(result,/evolved/)
 }else{
  assert.equal(save.wins,7)
  assert.match(result,/recovered/)
 }
 assert.deepEqual(errors,[])
} finally{await browser.close()}
