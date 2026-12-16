export type QuestState={index:number,progress:number,cleared?:number[]}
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
    title:'Two Replies',region:0,groups:[3,4],target:2,objective:'Quiet both trails',
    story:'A Cinder west of the inn and a Crag on the north road answer the bell with the same sharp cry. Let your companion trade calls with them.',
    outcome:'Your Link catches the rhythm behind the cries. Three beats, a pause, three beats. The ferryman used to whistle it when a boat went missing.',
    coins:40,xp:125,slot:3,tier:0
  },
  {
    title:'Upriver',region:4,groups:[5,6,37,38],target:4,objective:'Trace the reed beds',
    story:'At the bend, whole families of wild creatures are swimming upstream. They turn back as soon as they reach the shallows. Settle the commotion along the bank.',
    outcome:'A waterlogged postbag surfaces. Its last delivery slip bears the print of a bird’s foot and a ferry ticket stamped for the southern shore.',
    coins:50,xp:140,slot:7,tier:0
  },
  {
    title:'The Last Ferry',region:4,groups:[39,40,8],target:3,boss:'Crosswind',objective:'Find the ferry crew',
    story:'Crosswind, the old ferry bird, still guards the landing. Every time the bell rings it takes off to search the river. Settle the two crews in the reeds to draw Crosswind down to the southern landing.',
    outcome:'Crosswind lays a second bell at your feet. Played together, the bells give a clear distress call. A third voice answers from across the eastern bridge.',
    coins:65,xp:170,slot:1,tier:1
  },
  {
    title:'A Thread of Pollen',region:3,groups:[2,9,11,41],target:4,objective:'Trace the pollen',
    story:'Bloomfen’s flowers lean east, bent by a stream of passing wings. Trace the pollen on the creatures by the bridge and in the meadows.',
    outcome:'The yellow dust on their wings is powdered brass. Someone has been filing the teeth off a very large gear.',
    coins:70,xp:160,slot:4,tier:1
  },
  {
    title:'The Buried Clock',region:3,groups:[12,13,42,44],target:4,objective:'Follow the ticking',
    story:'There is a ticking beneath the paths. The old post clock is still turning under the roots, and the wild packs are trying to dig it out. Help them spend that frantic energy.',
    outcome:'A vine grows through the teeth of the gear. Each turn winds it tighter. You follow the trembling stem to the meadows beyond the fen.',
    coins:80,xp:175,slot:6,tier:1
  },
  {
    title:'A Crown of Thorns',region:3,groups:[43,45,14],target:3,boss:'Briarbell',objective:'Break the thorn guard',
    story:'Briarbell has spent all spring holding back the clock. Follow its sentries through the iris fields to the coast. Then meet Briarbell at the stone compass.',
    outcome:'The ticking stops. Inside the key is the third bell and a strip of copper with a message punched through it. “The fire has crossed the western road.”',
    coins:95,xp:200,slot:0,tier:1
  },
  {
    title:'Ash on the Wind',region:1,groups:[15,16,46,47,70],target:5,objective:'Check the lodge road',
    story:'Amberwood smells of sap and hot leaves. Follow the packs past the lodge into Copperwood and check their calls against the warning on the copper strip.',
    outcome:'There is no smoke in the woods. The lodge keeper turns the strip over and shows you the date. That fire went out forty years ago.',
    coins:100,xp:185,slot:2,tier:1
  },
  {
    title:'Mail on the Wing',region:1,groups:[48,49,17],target:3,boss:'Redwing',objective:'Catch the couriers',
    story:'The last courier still flies a loop over the amber trees. Catch the two scouts on the western loop. They will lead you to Redwing in the old orchard.',
    outcome:'Every letter in the satchel is addressed to the ridge. Every envelope is still sealed. You open the oldest one and read three words. “All safely home.”',
    coins:110,xp:215,slot:5,tier:2
  },
  {
    title:'The Empty Forge',region:1,groups:[18,50,51,52,66],target:5,objective:'Search the orchards',
    story:'The couriers needed a fourth bell to send the all-clear. The smith moved between the orchard posts. Follow the diminishing sound of a hammer through the southern foothills.',
    outcome:'Your Link sorts the blows into a tune. Somewhere in the northwest, a Cinder is still keeping the forge alight.',
    coins:115,xp:205,slot:3,tier:2
  },
  {
    title:'Fire in the Ashes',region:1,groups:[53,54,55,25],target:4,boss:'Kilnheart',objective:'Find the smiths',
    story:'Kilnheart guards a bell cast the night of the fire. Follow the three smiths along the copper road to Cinder Pass and earn the trust of the old smith’s companion.',
    outcome:'The fourth bell is warm. Inside its rim the smith scratched a sketch of a moth carrying a star between two stone pillars.',
    coins:125,xp:230,slot:4,tier:2
  },
  {
    title:'Mothlight',region:2,groups:[20,56,57,67],target:4,objective:'Trace the fire road',
    story:'On Starfall Ridge, the pillars shine with each cry from the wild creatures. Gather their echoes in your Link to find the source of the alarm.',
    outcome:'The echoes overlap until you can hear a single exhausted voice. Vesper, the night watch, has been calling the valley home since the fire.',
    coins:130,xp:220,slot:1,tier:2
  },
  {
    title:'The Missing Beat',region:2,groups:[68,58,22,23,71],target:5,objective:'Wake the ridge posts',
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
    title:'One Long Breath',region:2,groups:[72,59,60,61,26],target:5,objective:'Relay the reply',
    story:'The signal fades in the high wind. Let the packs on either side of the ridge take up the village tune and carry it to the last watchtower.',
    outcome:'The pillars light in sequence. For the first time, Vesper leaves the tower. Between its wings hangs the fifth bell.',
    coins:175,xp:265,slot:2,tier:3
  },
  {
    title:'All Safely Home',region:2,groups:[62,63,64,27],target:4,boss:'Vesper',objective:'Wake the night watch',
    story:'Vesper circles the last post, calling out the warning one more time. Bring the calls of three highland patrols back from Starwatch Head. Answer Vesper at the summit compass.',
    outcome:'Five notes roll down the ridge. Vesper folds its wings and sleeps through sunrise. In Willowbrook, a Gale taps once on your window, leaves a feather on the sill and flies south for the sheer pleasure of it.',
    coins:220,xp:320,slot:0,tier:3
  }
]

export function newQuests():QuestState{return {index:0,progress:0}}
export function active(q:QuestState):Quest|undefined{return quests[q.index]}
// Before 0.9 progress counted creatures. Preserve a pending reward and
// carry partial credit forward without counting a returning pack twice.
const previousTargets=[1,2,3,1,3,4,1,3,1,6,1,5,5,3,6,1]
export function loadQuests(value:unknown):QuestState{
  if(!value||typeof value!=='object')return newQuests()
  const {index,progress,cleared}=value as QuestState
  if(!Number.isInteger(index)||index<0||index>quests.length)return newQuests()
  const q=quests[index]
  if(!q||!Number.isInteger(progress)||progress<=0)return {index,progress:0}
  const ids=Array.isArray(cleared)?q.groups.filter(id=>cleared.includes(id)):
    q.groups.slice(0,progress>=previousTargets[index]?q.target:Math.min(q.target-1,progress))
  if(q.boss&&ids.length<q.target&&ids.at(-1)===q.groups.at(-1))ids.pop()
  return {index,progress:ids.length,cleared:ids}
}
export function ready(q:QuestState):boolean{
  const quest=active(q)
  return !!quest&&q.progress>=quest.target
}
export function bossReady(state:QuestState){
  const q=active(state)
  return !!q?.boss&&state.progress===q.target-1
}
export function needed(state:QuestState,id:number){
  const q=active(state)
  if(!q||state.progress>=q.target||!q.groups.includes(id)||state.cleared?.includes(id))return false
  return !q.boss||id!==q.groups.at(-1)||bossReady(state)
}
export function onVictory(state:QuestState,group:number,count:number){
  if(!needed(state,group)||!Number.isInteger(count)||count<=0)return false
  ;(state.cleared??=[]).push(group)
  state.progress=state.cleared.length
  return true
}
export function claim(q:QuestState):Quest|undefined{
  const completed=active(q)
  if(!completed||!ready(q))return
  q.index++
  q.progress=0
  delete q.cleared
  return completed
}
