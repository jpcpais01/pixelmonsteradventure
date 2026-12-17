// A new slot starts the 0.11 campaign once, even if an old tab keeps saving.
// Future updates keep using this slot independently of the app version.
export const saveKey='wildkin/2'

export function previousPreferences(){
  const old=JSON.parse(localStorage.getItem('wildkin/1')||'null')
  const preferences=['close','low','slowBattle','music','ambience','sfx'] as const
  return Object.fromEntries(preferences.filter(k=>typeof old?.[k]==='boolean').map(k=>[k,old[k]]))
}

// Guest and account saves never share a storage slot, including on sign-out.
export const profileKey=saveKey+'/active'
export function currentProfile(){
  try{return localStorage.getItem(profileKey)||''}catch{return ''}
}
export const slotKey=(profile:string)=>profile?saveKey+'/'+profile:saveKey
