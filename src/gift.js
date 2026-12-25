import {resolveGift,buildPreset} from './custom.js'

// 修改 recipient 设置收件人，留空 '' 就不署名；执行 npm run build 重新生成单页和部署版。
export const recipient=''

const buildDefault=friend=>buildPreset('christmas',friend)

const resolved=resolveGift({
  presetId:'christmas',
  recipient,
  savePrefix:'snow-town-v3-',
  legacyPrefix:'snow-town-',
  build:buildDefault
})

export const {friend,saveId,legacySaveId,title,intro,townName,gateLabel,greetings,gifts,letter,presetId,customSource}=resolved
export const getDefaultGift=buildDefault
