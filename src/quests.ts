export type QuestState={index:number,progress:number}
export type Quest={
  title:string,region:number,groups:number[],target:number,boss?:string,
  objective:string,story:string,outcome:string,
  coins:number,xp:number,slot:number,tier:number
}

export const campaign='Five Notes Home'
export const quests:Quest[]=[
  {
    title:'The Silent Bell',region:0,groups:[0],target:1,objective:'Meet the restless Gale',
    story:'A Gale has tapped on every window in Willowbrook since dawn. It has a little brass bell tangled in its claws. Give it a sparring partner so it will come down.',
    outcome:'The bell has no tongue. Even so, it rings once when your Link comes close. The smith remembers a set of five like it on the old post road.',
    coins:30,xp:110,slot:5,tier:0
  },
  {
    title:'Two Replies',region:0,groups:[3,4],target:2,objective:'Quiet the village trails',
    story:'A Cinder west of the inn and a Crag on the north road answer the bell with the same sharp cry. Let your companion trade calls with them.',
    outcome:'Your Link catches the rhythm behind the cries. Three beats, a pause, three beats. The ferryman used to whistle it when a boat went missing.',
    coins:40,xp:125,slot:3,tier:0
  },
  {
    title:'Upriver',region:4,groups:[5,6],target:3,objective:'Follow the reed beds',
    story:'At the bend, whole families of wild creatures are swimming upstream. They turn back as soon as they reach the shallows. Settle the commotion along the bank.',
    outcome:'A waterlogged postbag surfaces. Its last delivery slip bears the print of a bird’s foot and a ferry ticket stamped for the southern shore.',
    coins:50,xp:140,slot:7,tier:0
  },
  {
    title:'The Last Ferry',region:4,groups:[8],target:1,boss:'Crosswind',objective:'Face Crosswind',
    story:'Crosswind, the old ferry bird, still guards the landing. Every time the bell rings it takes off to search the river. Try to bring it to ground long enough to rest.',
    outcome:'Crosswind lays a second bell at your feet. Played together, the bells give a clear distress call. A third voice answers from across the eastern bridge.',
    coins:65,xp:170,slot:1,tier:1
  },
  {
    title:'A Thread of Pollen',region:3,groups:[2,9,11],target:3,objective:'Search the flower trails',
    story:'Bloomfen’s flowers lean east, bent by a stream of passing wings. Trace the pollen on the creatures by the bridge and in the meadows.',
    outcome:'The yellow dust on their wings is powdered brass. Someone has been filing the teeth off a very large gear.',
    coins:70,xp:160,slot:4,tier:1
  },
  {
    title:'The Buried Clock',region:3,groups:[12,13],target:4,objective:'Clear the eastern paths',
    story:'There is a ticking beneath the paths. The old post clock is still turning under the roots, and the wild packs are trying to dig it out. Help them spend that frantic energy.',
    outcome:'A fresh vine grows through the teeth of the gear. Each turn winds it tighter. You follow the trembling stem to the far corner of the fen.',
    coins:80,xp:175,slot:6,tier:1
  },
  {
    title:'A Crown of Thorns',region:3,groups:[14],target:1,boss:'Briarbell',objective:'Face Briarbell',
    story:'Briarbell has spent all spring holding back the clock. Break through its guard so you can pull the winding key.',
    outcome:'The ticking stops. Inside the key is the third bell and a strip of copper with a message punched through it. “The fire has crossed the western road.”',
    coins:95,xp:200,slot:0,tier:1
  },
  {
    title:'Ash on the Wind',region:1,groups:[15,16],target:3,objective:'Patrol the lodge road',
    story:'Amberwood smells of sap and hot leaves. Meet the packs along the lodge road and check their calls against the warning on the copper strip.',
    outcome:'There is no smoke in the woods. The lodge keeper turns the strip over and shows you the date. That fire went out forty years ago.',
    coins:100,xp:185,slot:2,tier:1
  },
  {
    title:'Mail on the Wing',region:1,groups:[17],target:1,boss:'Redwing',objective:'Face Redwing',
    story:'The last courier still flies a loop over the amber trees. Redwing will hand over its satchel only to a team that can match its pace.',
    outcome:'Every letter in the satchel is addressed to the ridge. Every envelope is still sealed. You open the oldest one and read three words. “All safely home.”',
    coins:110,xp:215,slot:5,tier:2
  },
  {
    title:'The Empty Forge',region:1,groups:[18,20],target:6,objective:'Search the forest posts',
    story:'The couriers needed a fourth bell to send the all-clear. Its maker worked at two forest posts, one north and one south of the lodge. Listen for a hammer beat among the packs.',
    outcome:'Your Link sorts the blows into a tune. Somewhere in the northwest, a Cinder is still keeping the forge alight.',
    coins:115,xp:205,slot:3,tier:2
  },
  {
    title:'Fire in the Ashes',region:1,groups:[25],target:1,boss:'Kilnheart',objective:'Face Kilnheart',
    story:'Kilnheart guards a bell cast the night of the fire. Show the old smith’s companion that another Keeper is ready to carry it.',
    outcome:'The fourth bell is warm. Inside its rim the smith scratched a sketch of a moth carrying a star between two stone pillars.',
    coins:125,xp:230,slot:4,tier:2
  },
  {
    title:'Mothlight',region:2,groups:[22,23],target:5,objective:'Trace the ridge calls',
    story:'On Starfall Ridge, the pillars shine with each cry from the wild creatures. Gather their echoes in your Link to find the source of the alarm.',
    outcome:'The echoes overlap until you can hear a single exhausted voice. Vesper, the night watch, has been calling the valley home since the fire.',
    coins:130,xp:220,slot:1,tier:2
  },
  {
    title:'The Missing Beat',region:2,groups:[22,23,26],target:5,objective:'Test the ridge relays',
    story:'Four bells should be enough to reach the watch. Try their notes against the calls of the ridge packs and listen for a reply.',
    outcome:'A fifth note comes back, faint and wrong. The village bell was tuned to the voices of the creatures who lived there forty years ago.',
    coins:145,xp:235,slot:6,tier:2
  },
  {
    title:'New Voices',region:0,groups:[0,3,4],target:3,objective:'Gather village calls',
    story:'A letter can travel forty years and still arrive in time. Go back to Willowbrook. Let the creatures who live there now sign the message with their voices.',
    outcome:'The little bell from the window rings clear. You play the village voices back through your Link. This time the pauses between them sound like breathing.',
    coins:155,xp:245,slot:7,tier:2
  },
  {
    title:'One Long Breath',region:2,groups:[22,26],target:6,objective:'Carry the reply uphill',
    story:'The signal fades in the high wind. Let the packs on either side of the ridge take up the village tune and carry it to the last watchtower.',
    outcome:'The pillars light in sequence. For the first time, Vesper leaves the tower. Between its wings hangs the fifth bell.',
    coins:175,xp:265,slot:2,tier:3
  },
  {
    title:'All Safely Home',region:2,groups:[27],target:1,boss:'Vesper',objective:'Face Vesper',
    story:'Vesper circles the last post, calling out the warning one more time. Meet the night watch with your companions and give it the answer it has waited so long to hear.',
    outcome:'Five notes roll down the ridge. Vesper folds its wings and sleeps through sunrise. In Willowbrook, a Gale taps once on your window, leaves a feather on the sill and flies south for the sheer pleasure of it.',
    coins:220,xp:320,slot:0,tier:3
  }
]

export function newQuests():QuestState{return {index:0,progress:0}}
export function active(q:QuestState):Quest|undefined{return quests[q.index]}
export function loadQuests(value:unknown):QuestState{
  if(!value||typeof value!=='object')return newQuests()
  const {index,progress}=value as QuestState
  if(!Number.isInteger(index)||index<0||index>quests.length)return newQuests()
  const target=quests[index]?.target??0
  return {index,progress:Number.isInteger(progress)?Math.min(target,Math.max(0,progress)):0}
}
export function ready(q:QuestState):boolean{
  const quest=active(q)
  return !!quest&&q.progress>=quest.target
}
// The winning encounter supplies its whole pack size, including successful
// links. Bosses count once regardless of how many escorts they brought.
export function onVictory(q:QuestState,group:number,count:number):void{
  const quest=active(q)
  if(!quest?.groups.includes(group)||!Number.isInteger(count)||count<=0)return
  q.progress=Math.min(quest.target,q.progress+(quest.boss?1:count))
}
export function claim(q:QuestState):Quest|undefined{
  const completed=active(q)
  if(!completed||!ready(q))return
  q.index++
  q.progress=0
  return completed
}
