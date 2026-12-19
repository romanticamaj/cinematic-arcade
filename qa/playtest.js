import {archive} from '../arcade/archive.js'
import {cases,checksFor} from './cases.js'
import {modes,titles,plan} from '../arcade/pace.js'

const $=id=>document.getElementById(id)
const devices=['keys','touch']
const marks={todo:'未測',ok:'通過',issue:'有問題'}
const key=(device,id)=>'playtest.1.'+device+'.'+id
let current,rows
const cache=new Map()
function notes(device,id){
 const k=key(device,id)
 if(!cache.has(k)){
   let result=[]
   try{
     const saved=JSON.parse(localStorage.getItem(k))
     if(Array.isArray(saved))result=saved
   }catch{}
   cache.set(k,checksFor(device,id).map((_,i)=>{
     const item=result[i]
     return {mark:Object.hasOwn(marks,item?.mark)?item.mark:'todo',note:typeof item?.note==='string'?item.note:''}
   }))
 }
 return cache.get(k)
}
function record(){
 try{localStorage.setItem(key($('device').value,current.id),JSON.stringify(rows))}
 catch{$('storage').textContent='瀏覽器未允許儲存。關閉前請匯出紀錄。'}
}
function filter(){
 const todo=rows.filter(r=>r.mark==='todo').length
 const issues=rows.filter(r=>r.mark==='issue').length
 $('count').textContent='已測 '+(rows.length-todo)+' / '+rows.length+'　通過 '+(rows.length-todo-issues)+'　有問題 '+issues
 $('progress').max=rows.length
 $('progress').value=rows.length-todo
 const selected=$('filter').value
 for(const [i,row] of rows.entries()){
   $('list').children[i].hidden=selected!=='all'&&selected!==row.mark
 }
 $('empty').hidden=selected==='all'||rows.some(r=>r.mark===selected)
}
function render(){
 rows=notes($('device').value,current.id)
 $('list').replaceChildren()
 const checks=checksFor($('device').value,current.id)
 checks.forEach(([label,step,expected],i)=>{
   const row=rows[i]
   const article=document.createElement('article')
   article.innerHTML=`<h3><span>${String(i+1).padStart(2,'0')} / ${i<cases[current.id].length?'專屬':'共用'}</span>${label}</h3>
     <p>${step}</p><div class="expected">${expected}</div>
     <fieldset aria-label="${label}測試結果"></fieldset>
     <textarea maxlength="1200" rows="2" aria-label="${label}的試玩筆記" placeholder="哪個難度、哪個動作？實際發生了什麼？"></textarea>`
   const group=article.querySelector('fieldset')
   const area=article.querySelector('textarea')
   area.value=row.note
   area.oninput=()=>{row.note=area.value;record()}
   function paint(){
     for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset.mark===row.mark))
     area.hidden=row.mark!=='issue'&&!row.note
   }
   for(const [mark,title] of Object.entries(marks)){
     const b=document.createElement('button')
     b.textContent=title;b.dataset.mark=mark
     b.onclick=()=>{
       row.mark=mark;paint();record()
       if(mark==='issue'&&$('filter').value==='todo')$('filter').value='all'
       filter()
       if(mark==='issue')area.focus()
     }
     group.append(b)
   }
   paint();$('list').append(article)
 })
 const empty=document.createElement('p')
 empty.id='empty';empty.textContent='沒有符合篩選條件的項目。'
 $('list').append(empty)
 filter()
}
function choose(){
 current=archive.find(e=>e.id===location.hash.slice(1))||archive[0]
 $('game').value=current.id
 document.querySelector('aside').style.setProperty('--cover','url(exhibition/'+current.id+'.webp)')
 document.querySelector('h1').textContent=current.title
 $('plate').textContent=current.year+'　／　'+current.genre
 $('launch').href=current.href
 $('rules').replaceChildren(...modes.map((m,i)=>{
   const line=document.createElement('span')
   line.textContent=titles[i]+' · '+plan(current.id,m)
   return line
 }))
 $('next').textContent='下一款　'+archive[(archive.indexOf(current)+1)%archive.length].name+' →'
 $('filter').value='all'
 render();window.scrollTo(0,0)
}
for(const item of archive)$('game').add(new Option(item.year+' '+item.name,item.id))
$('game').onchange=()=>location.hash=$('game').value
$('device').value=matchMedia('(any-pointer:coarse)').matches?'touch':'keys'
try{
 const saved=localStorage.getItem('playtest.device')
 if(devices.includes(saved))$('device').value=saved
}catch{}
$('device').onchange=()=>{
 try{localStorage.setItem('playtest.device',$('device').value)}catch{}
 render()
}
$('filter').onchange=filter
$('next').onclick=()=>location.hash=archive[(archive.indexOf(current)+1)%archive.length].id
$('save').onclick=()=>{
 const records=[]
 for(const device of devices)for(const {id} of archive){
   const labels=checksFor(device,id)
   notes(device,id).forEach(({mark,note},i)=>{
     if(mark!=='todo'||note)records.push({device,id,item:i+1,label:labels[i][0],mark,note})
   })
 }
 const blob=new Blob([JSON.stringify({version:1,records},null,2)],{type:'application/json'})
 const link=document.createElement('a')
 link.download='cinematic-arcade-playtest.json';link.href=URL.createObjectURL(blob)
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),2000)
}
addEventListener('hashchange',choose)
choose()
