// Shared campaign launched in 0.15. Keep this generation stable across patches.
export const saveKey='wildkin/3'
export const slotKey=(profile:string)=>profile?saveKey+'/'+profile:saveKey

// Keep the Firestore revision when resetting. Old clients cannot silently
// promote a guest save, and stale transactions still lose the revision race.
export function encodeCloud(state:string){
  return JSON.stringify({campaign:saveKey,keeper:JSON.parse(state)})
}
export function decodeCloud(value:string){
  const record=JSON.parse(value)
  if(record?.campaign===saveKey){
    if(!record.keeper?.created||!Array.isArray(record.keeper.party))throw Error('invalid')
    return JSON.stringify(record.keeper)
  }
  if(record?.created&&!record.campaign)return ''
  throw Error('invalid')
}

export function previousPreferences(){
  const old=JSON.parse(localStorage.getItem('wildkin/2')||localStorage.getItem('wildkin/1')||'null')
  const preferences=['close','low','slowBattle','music','ambience','sfx'] as const
  return Object.fromEntries(preferences.filter(k=>typeof old?.[k]==='boolean').map(k=>[k,old[k]]))
}
