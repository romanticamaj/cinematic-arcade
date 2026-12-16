// Only boundary predicates belong here. Physics and timers stay in each game.
export const locks={
  boost:({active,low})=>active?'加速中':low?'加速需要 30 電量':'',
  echo:({forward,focus,empty})=>forward?'回程時可慢放':focus?'慢放中':empty?'前壓接球補充慢放':'',
  launch:({cool,moving})=>cool?'發球冷卻中':moving?'換層中':'',
  parry:({recover,evading})=>recover||evading?'等待格擋或閃身結束':'',
  dodge:({cool,guarding})=>cool||guarding?'收招後才能閃身':'',
  burst:({low})=>low?'超載需要兩格能量':'',
  hit:({cool})=>cool?'收拳中':'',
  serve:({flying})=>flying?'球已發出':'',
  spin:({low})=>low?'蓄力不足':'',
  magnet:({cool})=>cool?'磁場冷卻中':'',
  freeze:({cool})=>cool?'凝時冷卻中':'',
  pulse:({cool})=>cool?'脈衝冷卻中':'',
  vault:({cool})=>cool?'越牆冷卻中':'',
  roll:({cool})=>cool?'翻滾冷卻中':'',
  thrust:({empty,exhausted})=>empty||exhausted?'衝刺充能中':''
}
export function blocked(api,kind,state){
  const reason=locks[kind](state)
  if(reason)api.feedback?.(reason)
  return !!reason
}
