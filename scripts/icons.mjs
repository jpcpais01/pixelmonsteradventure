// Run against the dev server to regenerate all install icons from the Link art.
import {chromium} from 'playwright'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 await page.route('**/src/main.ts*',r=>r.fulfill({contentType:'text/javascript',body:''}))
 await page.goto('http://localhost:3000')
 const android=process.argv.includes('--android')
 const targets=[]
 if(android){
   const res='android/app/src/main/res'
   for(const [dpi,factor] of [['mdpi',1],['hdpi',1.5],['xhdpi',2],['xxhdpi',3],['xxxhdpi',4]]){
     const dir=`${res}/mipmap-${dpi}`
     targets.push([dir+'/ic_launcher',48*factor,.08], [dir+'/ic_launcher_round',48*factor,.12,'round'],
       [dir+'/ic_launcher_foreground',108*factor,.21,'transparent'])
   }
 }else{
   targets.push(['public/icon-192',192,.07],['public/icon-512',512,.07],['public/maskable',512,.16])
 }
 for(const [name,size,margin,mode] of targets){
   const data=await page.evaluate(async({size,margin,mode})=>{
     const {icon}=await import('/src/icons.ts')
     const c=document.createElement('canvas');c.width=c.height=size
     const p=c.getContext('2d')
     const grad=p.createLinearGradient(0,0,0,size)
     grad.addColorStop(0,'#2d7a82');grad.addColorStop(1,'#111627')
     if(mode==='round'){
       p.beginPath();p.arc(size/2,size/2,size/2,0,Math.PI*2);p.clip()
     }
     if(mode!=='transparent'){p.fillStyle=grad;p.fillRect(0,0,size,size)}
     p.imageSmoothingEnabled=false
     p.drawImage(icon('link'),size*margin,size*margin,size*(1-2*margin),size*(1-2*margin))
     return c.toDataURL()
   },{size,margin,mode})
   writeFileSync(name+'.png',Buffer.from(data.split(',')[1],'base64'))
 }
}finally{await browser.close()}
