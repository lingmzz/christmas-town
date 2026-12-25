const NAME_PREFIX = '__snow_town__:'

function readWindowMap(win) {
  try {
    if (win && typeof win.name === 'string' && win.name.startsWith(NAME_PREFIX)) {
      const parsed = JSON.parse(win.name.slice(NAME_PREFIX.length))
      if (parsed && typeof parsed === 'object') return parsed
    }
  } catch {}
  return {}
}

function writeWindowMap(win, key, raw) {
  try {
    if (!win) return false
    const map = readWindowMap(win)
    map[key] = raw
    win.name = NAME_PREFIX + JSON.stringify(map)
    return true
  } catch {
    return false
  }
}

export function loadProgress(key, env = globalThis) {
  const win = env.window ?? env
  const readers = [
    () => env.localStorage?.getItem(key),
    () => env.sessionStorage?.getItem(key),
    () => readWindowMap(win)[key]
  ]
  for (const read of readers) {
    try {
      const raw = read()
      if (raw) return JSON.parse(raw)
    } catch {}
  }
  return null
}

export function saveProgress(key, data, env = globalThis) {
  const raw = JSON.stringify(data)
  const win = env.window ?? env
  try {
    if (env.localStorage) {
      env.localStorage.setItem(key, raw)
      return 'local'
    }
  } catch {}
  let tier = 'memory'
  try {
    if (env.sessionStorage) {
      env.sessionStorage.setItem(key, raw)
      tier = 'session'
    }
  } catch {}
  if (writeWindowMap(win, key, raw) && tier === 'memory') {
    tier = 'window'
  }
  return tier
}
