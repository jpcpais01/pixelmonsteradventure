// Run against the dev server to regenerate all install icons from the Link art.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 await page.goto('http://localhost:3000')
 for(const [name,size,margin] of [['icon-192',192,0.07],['icon-512',512,0.07],['maskable',512,0.16]]){
   const data=await page.evaluate(async({size,margin})=>{
     const {icon}=await import('/src/icons.ts')
     const c=document.createElement('canvas');c.width=c.height=size
     const p=c.getContext('2d')
     const grad=p.createLinearGradient(0,0,0,size)
     grad.addColorStop(0,'#2d7a82');grad.addColorStop(1,'#111627')
     p.fillStyle=grad;p.fillRect(0,0,size,size)
     p.imageSmoothingEnabled=false
     p.drawImage(icon('link'),size*margin,size*margin,size*(1-2*margin),size*(1-2*margin))
     return c.toDataURL()
   },{size,margin})
   writeFileSync('public/'+name+'.png',Buffer.from(data.split(',')[1],'base64'))
 }
}finally{await browser.close()}
