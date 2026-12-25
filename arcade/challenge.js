// A challenge link carries one score between friends. The checksum only guards
// against mangled links. It is not proof, and the page says so.
import {modes,titles,modeIndex} from './pace.js'
export const site='https://romanticamaj.github.io/cinematic-arcade/'
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true})
function hash(text){
 let h=2166136261
 for(const byte of enc.encode(text)){h^=byte;h=Math.imul(h,16777619)}
 return (h>>>0).toString(36).padStart(7,'0').slice(-5)
}
const toUrl=bytes=>btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
function fromUrl(text){
 const raw=atob(text.replace(/-/g,'+').replace(/_/g,'/'))
 return Uint8Array.from(raw,c=>c.charCodeAt(0))
}
export const maxName=12
export function signature(value){
 if(typeof value!=='string')return ''
 // Strip controls, markup brackets and bidi overrides, then cap by code point.
 const clean=value.normalize('NFC').replace(/[\u0000-\u001f\u007f<>&"'`\u200e\u200f\u202a-\u202e\u2066-\u2069]/g,'').trim()
 return [...clean].slice(0,maxName).join('')
}
export function seal(game,{mode,score,name=''}){
 if(!modes.includes(mode)||!Number.isSafeInteger(score)||score<0||score>99999999)return null
 const body=toUrl(enc.encode(modes.indexOf(mode)+'.'+score.toString(36)+'.'+signature(name)))
 return body+'.'+hash(game+'/'+body)
}
export function unseal(game,token){
 if(typeof token!=='string'||token.length>120)return null
 const [body,sum,...rest]=token.split('.')
 if(!body||!sum||rest.length||hash(game+'/'+body)!==sum)return null
 try{
   const [m,points,...name]=dec.decode(fromUrl(body)).split('.')
   const mode=modes[Number(m)],score=parseInt(points,36)
   if(!mode||!/^[0-9a-z]+$/.test(points)||!Number.isSafeInteger(score)||score>99999999)return null
   const raw=name.join('.')
   if(signature(raw)!==raw)return null
   return {mode,score,name:raw}
 }catch{return null}
}
export const pageFor=game=>game==='starfall'?'starfall.html':'cabinet.html?game='+game
export function link(game,token,base=site){
 const page=pageFor(game)
 return base+page+(page.includes('?')?'&':'?')+'vs='+token
}
export function baseUrl(location=globalThis.location){
 if(!location||!/^https?:$/.test(location.protocol))return site
 return location.origin+location.pathname.replace(/[^/]*$/,'')
}
export function duel(target,score){
 if(!target||!Number.isFinite(score))return null
 const margin=score-target.score
 return {beaten:margin>0,tied:margin===0,margin}
}
const number=n=>n.toLocaleString('en-US')
export function caption({name,title,score,mode,tier,won,rival,result,day}){
 const who=signature(name)
 const lines=[(who?who+' 在':'我在')+'《'+title+'》'+titles[modeIndex(mode)]+'模式拿下 '+number(score)+' 分'+(tier>=0?'，獲得'+['銅章','銀章','金章'][tier]:won?'':'，還沒過關')+'。']
 if(rival&&result)lines.push(result.beaten?'超過'+(rival.name||'挑戰書')+'的 '+number(rival.score)+' 分，領先 '+number(result.margin)+' 分。':result.tied?'和'+(rival.name||'挑戰書')+'的 '+number(rival.score)+' 分打成平手。':'距離'+(rival.name||'挑戰書')+'的 '+number(rival.score)+' 分還差 '+number(-result.margin)+' 分。')
 if(day)lines.push(day+' 今日展品。')
 lines.push('換你來挑戰。')
 return lines.join('\n')
}
// One featured cabinet a day, the same for everyone in the same calendar date.
export const dayKey=(date=new Date())=>date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0')
export function dayNumber(key){
 const [y,m,d]=key.split('-').map(Number)
 return Math.round(Date.UTC(y,m-1,d)/864e5)
}
export function daily(order,key=dayKey()){
 const n=dayNumber(key)
 return {key,game:order[((n*7)%order.length+order.length)%order.length],mode:n%3===2?'expert':'arcade'}
}
// Consecutive calendar days ending today, or yesterday if today is still open.
export function streak(days,today=dayKey()){
 const played=new Set(days)
 let n=dayNumber(today),count=0
 const has=k=>[...played].some(key=>/^\d{4}-\d\d-\d\d$/.test(key)&&dayNumber(key)===k)
 if(!has(n))n--
 while(has(n)){count++;n--}
 return count
}
export function logDay(record,key,score){
 const next={days:Array.isArray(record?.days)?record.days.filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)).slice(-400):[],best:{...(record?.best||{})}}
 if(!next.days.includes(key))next.days.push(key)
 if(Number.isFinite(score))next.best[key]=Math.max(Number(next.best[key])||0,score)
 for(const k of Object.keys(next.best))if(!next.days.includes(k))delete next.best[k]
 return next
}
