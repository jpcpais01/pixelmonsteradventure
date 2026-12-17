import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium'})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  await page.goto((process.env.PREVIEW_URL||'http://localhost:4173')+'/firebase-setup.html')
  for(const [id,file] of [['firestore','firestore.rules'],['realtime','database.rules.json']])
    assert.equal(await page.locator('#'+id).textContent(),readFileSync(file,'utf8'))
  await page.fill('#web','const firebaseConfig = {projectId: "demo-valley", apiKey: "demo", appId:"1:32:web:abcd", authDomain:"demo-valley.firebaseapp.com"}')
  await page.fill('#client','123-test.apps.googleusercontent.com')
  assert.ok(await page.locator('#copy').isDisabled())
  await page.fill('#url','https://demo-valley-default-rtdb.europe-west1.firebasedatabase.app')
  const output=JSON.parse(await page.locator('#output').textContent())
  assert.equal(output.projectId,'demo-valley')
  assert.equal(output.webClientId,'123-test.apps.googleusercontent.com')
  assert.ok(await page.locator('#copy').isEnabled())
  await page.fill('#web',JSON.stringify({...output,private_key:'invalid'}))
  assert.ok(await page.locator('#copy').isDisabled())
  assert.deepEqual(errors,[])
  console.log('Setup generator, embedded rules and private credential warning passed')
}finally{await browser.close()}
