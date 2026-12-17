export const spire={x:1540,y:-110}
export const mill={x:1190,y:245}
export const signals=[
  {x:1080,y:-285,group:34,name:'Thunder Rise',color:'#ffd461'},
  {x:1460,y:350,group:35,name:'Shell Cove',color:'#50ffdc'},
  {x:1460,y:-467,group:36,name:'Starwatch',color:'#c09aff'}
]
export const coastPacks=[
  [28,986,105,2,6],[29,1490,123,3,7],[30,1222,-170,3,8],
  [31,1280,501,4,6,7],[32,1124,-529,4,8,6],[33,1662,-161,5,7,8],
  [34,1076,-214,3,6,6],[35,1430,410,4,7,7],[36,1402,-423,5,8,6,7],
  [95,1540,320,3,21]
]
export const coastLoot=[[1044,233],[950,-340],[1145,-447],[1274,-80],[1370,155],[1335,460],[1550,-310],[1520,288],[1030,503],[1700,-161],[1100,-90],[1454,-551]]
export const nextSignal=(lit:number)=>signals.findIndex((_,i)=>!(lit&(1<<i)))
export const signalCount=(lit:number)=>signals.filter((_,i)=>lit&(1<<i)).length
export const prize={xp:275,coins:360,slot:6,tier:3}
