import {chromium} from 'playwright'
import {writeFileSync,mkdirSync} from 'node:fs'
import {join} from 'node:path'

const browser=await chromium.launch({executablePath:process.env.CHROMIUM || '/usr/bin/chromium'})
try{
 const page=await browser.newPage()
 await page.goto(process.env.DEV_URL||'http://localhost:3000')
 await page.locator('[data-do=create]').click()
 await page.locator('.choice').waitFor()
 const data=await page.evaluate(async()=>{
  const {sprite}=await import('/src/sprites.ts')
  const {icon}=await import('/src/icons.ts')
  const {portrait}=await import('/src/render.ts')
  const {species}=await import('/src/combat.ts')
  await document.fonts.ready
  const c=document.createElement('canvas')
  c.width=3840;c.height=2160
  const p=c.getContext('2d')
  p.imageSmoothingEnabled=false
  const gold='#f5cb83',ivory='#fff4d8'
  function block(x,y,w,h,tone){p.fillStyle=tone;p.fillRect(x,y,w,h)}
  function write(txt,x,y,size,color=ivory,font='Crimson Pro',align='center'){
   p.textAlign=align
   p.fillStyle=color
   p.font=(font==='Crimson Pro'?'600 ':'700 ')+size+'px "'+font+'"'
   p.fillText(txt,x,y)
  }
  block(0,0,c.width,c.height,'#121c27')
  block(84,205,3672,2,'#907c55')
  p.drawImage(icon('book'),104,59,112,112)
  write('Wildlands',249,147,108,gold,'Crimson Pro','left')
  write('Companions of Willow Vale',1920,141,83)
  write('FIELD GUIDE',3716,131,39,gold,'Nunito Sans','right')
  for(let id=0;id<species.length;id++){
   const mon=species[id],x=277+411*id
   const color=['#f27b48','#93dc8c','#65bdfa','#ffcb63','#eb8cfb','#75d2e6','#ffe48e','#70ffeb','#cdacfd'][id]
   for(let j=0;j<2;j++){
    const y=248+j*932
    const grad=p.createRadialGradient(x,y+265,10,x,y+340,570)
    grad.addColorStop(0,color+'40');grad.addColorStop(1,color+'00')
    block(x-199,y,398,912,grad)
    p.drawImage(portrait(id,!!j),x-186,y+25,372,372)
    block(x-171,y+409,342,2,color+'80')
    write(j?mon.evolution:mon.name,x,y+484,75)
    if(!j){
      const size=35
      p.font='700 '+size+'px "Nunito Sans"'
      const w=p.measureText(mon.type).width
      p.drawImage(icon(mon.type.toLowerCase()),x-w/2-31,y+502,48,48)
      write(mon.type,x+27,y+538,size,color,'Nunito Sans')
    }else{
      write('Level 4',x,y+538,35,color,'Nunito Sans')
    }
    p.fillStyle='#061521a0';p.beginPath();p.ellipse(x,y+879,129,20,0,0,Math.PI*2);p.fill()
    sprite(p,id,x,y+877,5,id<3?Math.PI/4:Math.PI/2,0,'idle',!!j)
   }
   if(id!==species.length-1)block(x+205,254,2,1790,'#2c3b48')
  }
  block(84,2094,3672,2,'#907c55')
  return c.toDataURL('image/png')
 })
 const out=process.env.SHOTS||'test-results'
 mkdirSync(out,{recursive:true})
 writeFileSync(join(out,'Wildlands-Field-Guide-4K.png'),Buffer.from(data.split(',')[1],'base64'))
}finally{await browser.close()}
