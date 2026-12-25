const PREFIX='__snow_town__:'

function readWin(win){
  try{
    if(typeof win?.name==='string'&&win.name.startsWith(PREFIX)){
      const parsed=JSON.parse(win.name.slice(PREFIX.length))
      if(parsed&&typeof parsed==='object')return parsed
    }
  }catch{}
  return {}
}
export function loadProgress(key,env=globalThis){
  const win=env.window??env
  for(const get of [()=>env.localStorage?.getItem(key),()=>env.sessionStorage?.getItem(key),()=>readWin(win)[key]]){
    try{const raw=get();if(raw)return JSON.parse(raw)}catch{}
  }
  return null
}
export function saveProgress(key,data,env=globalThis){
  const raw=JSON.stringify(data), win=env.window??env
  try{if(env.localStorage){env.localStorage.setItem(key,raw);return 'local'}}catch{}
  let tier='memory'
  try{if(env.sessionStorage){env.sessionStorage.setItem(key,raw);tier='session'}}catch{}
  try{
    if(win){const map=readWin(win);map[key]=raw;win.name=PREFIX+JSON.stringify(map);if(tier==='memory')tier='window'}
  }catch{}
  return tier
}
