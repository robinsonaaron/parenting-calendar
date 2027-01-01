// Disposable UI study. Compare month ribbons, split days and timelines via ?variant=A/B/C.
// This demo uses fictional inputs only. It never reads a local Family file.
import {resolveCalendar} from 'parenting-calendar'
import {holidayWindows} from '../../dist/holidays.js'
import {mkdirSync,writeFileSync} from 'node:fs'

const output=new URL('../../output/calendar-editor-demo/',import.meta.url)
mkdirSync(output,{recursive:true})
const holiday=(name,type,parent,from,to)=>({
 name,date:{type},parent,start:{dayOffset:from,time:'18:00'},end:{dayOffset:to,time:'09:00'}
})
const holidays=[
 holiday('Easter','easter','A',-2,1),
 holiday('Mother’s Day','mothers-day','B',-2,1),
 holiday('Memorial Day','memorial-day','A',-3,1),
 holiday('Father’s Day','fathers-day','A',-2,1),
 holiday('Independence Day','independence-day','B',-1,1),
 holiday('Labor Day','labor-day','A',-3,1),
 holiday('Halloween','halloween','B',0,1)
]
// The engine rejects conflicting Holidays. Compare two resolved alternatives in memory.
const family={
 parents:[{id:'a',name:'Alex'},{id:'b',name:'Jordan'}],
 children:[{id:'demo-child'}],
 calendars:['A','B'].map(winner=>({
  id:'demo-'+winner,name:'Sample calendar '+winner,parentA:'a',parentB:'b',
  children:['demo-child'],timezone:'America/New_York',
  regularSchedule:{
   startDate:'2027-01-01',startingParent:'A',exchangeTimes:{default:'18:00'},
   rotation:{type:'custom',cycleDays:14,exchanges:[
    {dayOffset:0,time:'09:00',parent:'B'},
    {dayOffset:0,time:'17:00',parent:'A'},
    {dayOffset:3,parent:'B'},{dayOffset:5,parent:'A'},
    {dayOffset:7,parent:'B'},{dayOffset:10,parent:'A'}
   ]}
  },
  holidays:winner==='A'?holidays:holidays.slice(1),
  oneTimeChanges:[{name:'Spring Break',parent:'B',start:'2027-03-21T18:00',
   end:winner==='A'?'2027-03-26T18:00':'2027-03-29T09:00'}]
 }))
}
const range={startDate:'2027-01-01',endDate:'2027-12-31'}
const data=family.calendars.map(c=>{
 const specials=[...c.oneTimeChanges,...holidayWindows(family,c,range).map((w,i)=>({name:c.holidays[i].name,start:w.start.toISO(),end:w.end.toISO(),parent:w.stretches[0].parent}))]
 const regular=resolveCalendar({...family,calendars:[{...c,holidays:[],oneTimeChanges:[]}]},c.id,range).intervals
 return {specials,regular,periods:resolveCalendar(family,c.id,range).intervals}
})
// Future years are projections. School breaks have no source dates beyond this draft.
const draft=family.calendars[0]
const alternating=new Set(['easter','memorial-day','independence-day','labor-day','halloween'])
const projected={...draft,holidays:draft.holidays.map(h=>alternating.has(h.date.type)?
 {...h,parent:{odd:h.parent,even:h.parent==='A'?'B':'A'}}:h)}
const futureFamily={...family,calendars:[projected]}
const horizon={startDate:'2028-01-01',endDate:'2032-12-31'}
const nextRegular=resolveCalendar({...family,calendars:[{...draft,holidays:[],oneTimeChanges:[]}]},draft.id,horizon).intervals
const nextSchedule=resolveCalendar(futureFamily,draft.id,horizon).intervals
const futureHolidays=holidayWindows(futureFamily,projected,horizon).map(w=>({name:w.label.split('Holiday "').at(-1).slice(0,-1),start:w.start.toISO(),end:w.end.toISO(),parent:w.stretches[0].parent}))
for(const d of data){
 d.specials.push(...futureHolidays)
 for(const [arr,more] of [[d.regular,nextRegular],[d.periods,nextSchedule]]){
  if(arr.at(-1).parent===more[0].parent){arr.at(-1).end=more[0].end;arr.push(...more.slice(1))}
  else arr.push(...more)
 }
}
function editor(data){
const $=id=>document.getElementById(id),D=1440,totalDays=(Date.UTC(2033,0,1)-Date.UTC(2027,0,1))/86400000,N=totalDays*D,day=t=>Math.floor(t/D),date=d=>new Date(Date.UTC(2027,0,1+d)),iso=d=>date(d).toISOString().slice(0,10)
const toMin=s=>Date.parse(s.slice(0,16)+'Z')/60000-Date.UTC(2027,0,1)/60000
const fmt=(d,o={weekday:'short',month:'short',day:'numeric'})=>date(d).toLocaleDateString('en-US',{timeZone:'UTC',...o})
const digits=n=>String(n).padStart(2,'0'),hm=t=>digits(Math.floor(t/60)%24)+':'+digits(t%60),clock=t=>(Math.floor(t/60)%12||12)+':'+digits(t%60)+(t%D<720?' am':' pm')
const stamp=t=>iso(day(t))+'T'+hm(t),name={A:'Alex',B:'Jordan',X:'Undecided'},dot=p=>'<i style="background:var(--'+p+')"></i>',clamp=(t,l,h)=>Math.min(h,Math.max(l,t))
const special=data.map(d=>d.specials.map(s=>({...s,start:toMin(s.start),end:toMin(s.end)})))
const periods=ar=>ar.map(s=>({p:s.parent,l:toMin(s.start),r:toMin(s.end)}))
const regular=periods(data[0].regular),base=data.map(x=>periods(x.periods))
const variants={A:'Month ribbons',B:'Split days',C:'Timeline'}
let variant=new URLSearchParams(location.search).get('variant')||'B'
if(!Object.hasOwn(variants,variant))variant='B'
let preview=null,anchorDay=14,week=false,panel='',state={easter:null,edits:[],colors:['#30877e','#8666bf'],initials:false,nights:false},past=[],future=[],list,plan,marks,days,drag
const edge=toMin('2027-03-26T18:00'),finish=toMin('2027-03-29T09:00')
const overlapsEaster=(l,r)=>l<finish&&r>edge
const cross=(l,r)=>state.easter===null&&overlapsEaster(l,r)
function overlay(arr,{l,r,p}){
 let out=[]
 for(const x of arr){
 if(x.r<=l||x.l>=r)out.push(x)
 else {if(x.l<l)out.push({...x,r:l});if(x.r>r)out.push({...x,l:r})}
 }
 out.push({l,r,p});out.sort((a,b)=>a.l-b.l)
 const joined=[]
 for(const a of out)if(joined.at(-1)?.p===a.p)joined.at(-1).r=a.r;else joined.push({...a})
 return joined
}
function recalc(){
 let k=state.easter??0
 plan=base[k]
 marks=special[k].slice()
 if(state.easter===null){
 plan=overlay(plan,{l:edge,r:finish,p:'X'})
 marks=marks.filter(x=>x.name!=='Easter'||x.start!==edge).concat({start:edge,end:finish,name:'Easter · undecided'})
 }
 for(const e of state.edits)plan=overlay(plan,e)
 list=plan
}
function save(change){past.push(structuredClone(state));future=[];change();panel='';render()}
function historyStep(from,to){if(!from.length)return;to.push(state);state=from.pop();panel='';render()}
function switchTo(key){variant=key;const url=new URL(location.href);url.searchParams.set('variant',key);try{history.replaceState(null,'',url)}catch{}panel='';render()}
const cycle=n=>switchTo('ABC'[('ABC'.indexOf(variant)+n+3)%3])
const items=(d,a=list)=>a.filter(x=>x.l<(d+1)*D&&x.r>d*D)
const calendarLabel=e=>e.reason==='One-Time Change'?(e.name||''):e.reason
function displayAt(t){
 const edit=state.edits.findLast(e=>e.l<=t&&e.r>t)
 return edit?calendarLabel(edit):titleAt(t)
}
function titleAt(t){
 return state.edits.findLast(e=>e.l<=t&&e.r>t)?.reason||marks.find(e=>e.start<=t&&e.end>t)?.name||'Regular Schedule'
}
const descriptionField='<label id="descriptionField">Description (optional)<input type="text" id="description" placeholder="e.g. Agreed swap"></label>'
const escapeText=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function cell(d){
 if(d<0||d>=totalDays)return '<div class="blank"></div>'
 const start=d*D,parts=items(d),isC=variant==='C'&&!week
 const labels=marks.filter(e=>e.start<start+D&&e.end>start).map(e=>e.name.split(' · estimated')[0])
 if(overlapsEaster(start,start+D)){
 const button='<button class="easter" title="Review Easter weekend">Easter</button>'
 const rest=labels.filter(label=>!label.startsWith('Easter'))
 labels.splice(0,labels.length,button,...(state.easter===null?['undecided']:[]),...rest)
 }
 const changes=items(d,state.edits).map(calendarLabel).filter(Boolean)
 const description=escapeText([...new Set(changes)].join(' · '))
 if(description)labels.splice(overlapsEaster(start,start+D)?1:0,0,'<span title="'+description+'">'+description+'</span>')
 const axis=week?'top':'left',len=week?'height':'width'
 const percent=x=>100*clamp((x-start)/D,0,1)+'%'
 let bar='',times=''
 for(const x of parts){
 const label=displayAt(Math.max(x.l,start))
 const l=percent(x.l),w=percent(Math.min(x.r,start+D)-Math.max(x.l,start)+start)
 bar+='<div class="piece p'+x.p+'" style="'+axis+':'+l+';'+len+':'+w+'" title="'+escapeText(name[x.p]+(label?' · '+label:''))+'">'+(state.initials&&parseFloat(w)>14?name[x.p][0]:'')+'</div>'
 if(x.l>start){
 const desc=clock(x.l)
 bar+='<button aria-label="Exchange at '+desc+'" class="pin" data-t="'+x.l+'" style="'+axis+':'+l+'"><u></u>'+(week||isC?'<span>'+desc+'</span>':'')+'</button>'
 times+='<button data-t="'+x.l+'">'+desc+'</button>'
 }
 }
 return '<div class="cell '+(cross(start,start+D)?'conflict':'')+'" data-day="'+d+'" tabindex="0" role="group" aria-label="'+fmt(d)+'"><div class="date"><b>'+(week||isC?fmt(d,{weekday:'short',day:'numeric'}):date(d).getUTCDate())+'</b><small>'+[...new Set(labels)].join(' · ')+'</small></div><div class="track">'+bar+'</div><div class="times">'+times+'</div></div>'
}
function render(){
 preview=null;recalc()
 document.body.className='v'+variant+(week?' week':'')
 const root=document.documentElement.style
 root.setProperty('--A',state.colors[0]);root.setProperty('--B',state.colors[1])
 $('variant').textContent=variant+'  ·  '+variants[variant]
 $('undo').disabled=!past.length;$('redo').disabled=!future.length
 $('month').className=week?'':'on';$('week').className=week?'on':''
 const m=date(anchorDay).getUTCMonth(),year=date(anchorDay).getUTCFullYear()
 $('prevYear').disabled=year===date(0).getUTCFullYear()
 $('nextYear').disabled=year===date(totalDays-1).getUTCFullYear()
 $('decision').hidden=year!==2027||state.easter!==null
 $('projection').hidden=year===2027
 $('projection').textContent='Projected · school breaks incomplete'
 const lo=anchorDay-date(anchorDay).getUTCDate()+1
 const hi=lo+new Date(Date.UTC(year,m+1,0)).getUTCDate()
 const sun=anchorDay-date(anchorDay).getUTCDay(),a=week?Math.max(0,sun):lo,b=week?Math.min(totalDays,sun+7):hi
 days=Array.from({length:b-a},(_,i)=>a+i)
 $('period').textContent=week?fmt(a,{month:'short',day:'numeric'})+' – '+fmt(b-1,{month:'short',day:'numeric',year:'numeric'}):fmt(anchorDay,{month:'long',year:'numeric'})
 $('prev').disabled=a===0;$('next').disabled=b===totalDays
 $('prev').onclick=()=>navigateTo(week?Math.max(0,anchorDay-7):lo-1)
 $('next').onclick=()=>navigateTo(week?Math.min(totalDays-1,anchorDay+7):hi)
 $('guide').textContent='Drag days to assign time · Drag a divider to move it'
 const grid=$('grid')
 const hours=Array.from({length:8},(_,i)=>'<span>'+clock(i*180).replace(':00','')+'</span>').join('')
 let body=days.map(cell).join('')
 if(week){grid.style.setProperty('--cols',days.length);body='<div class="hours">'+hours+'</div>'+body}
 else if(variant==='C')body='<div class="ruler">'+hours+'</div>'+body
 else{
 const pad=date(lo).getUTCDay(),rows=Math.ceil((days.length+pad)/7)
 grid.style.setProperty('--rows',rows)
 body='Sun Mon Tue Wed Thu Fri Sat'.split(' ').map(x=>'<strong>'+x+'</strong>').join('')+'<div class="blank"></div>'.repeat(pad)+body+'<div class="blank"></div>'.repeat(rows*7-pad-days.length)
 }
 grid.innerHTML=body
 const counts=arr=>days.reduce((r,d)=>{r[(d===totalDays-1?arr.at(-1):items(d+1,arr)[0]).p]++;return r},{A:0,B:0,X:0})
 const countsText=x=>dot('A')+'Alex <b>'+x.A+'</b> '+dot('B')+'Jordan <b>'+x.B+'</b>'+(x.X?' · '+x.X+' undecided':'')
 $('stats').innerHTML=state.nights?'Overnights &nbsp; '+countsText(counts(list)):dot('A')+'Alex &nbsp; '+dot('B')+'Jordan'
 $('state').textContent=past.length+' temporary change'+(past.length===1?'':'s')
 $('work').classList.remove('side')
 $('inspector').innerHTML=''
 $('jump').value=iso(anchorDay)
 if(variant==='C'&&!week)grid.querySelector('[data-day="'+anchorDay+'"]')?.scrollIntoView({block:'nearest'})
}
function navigateTo(d){if(!Number.isInteger(d)||d<0||d>=totalDays)return;anchorDay=d;panel='';render()}
function openPanel(title,html){
 if(preview&&title!=='Move exchange')restorePreview()
 panel=title;$('work').classList.add('side')
 $('inspector').innerHTML='<div class="heading"><h2>'+title+'</h2><button id="close" aria-label="Close panel">×</button></div>'+html
 $('close').onclick=()=>{restorePreview();grid.querySelector('.chosen')?.classList.remove('chosen');panel='';$('work').classList.remove('side');$('inspector').innerHTML=''}
}
function changeSummary(e){
 const when=t=>fmt(day(t),{month:'short',day:'numeric',year:'numeric'})+' at '+clock(t)
 return '<b class="description">'+escapeText(e.name||e.reason)+'</b>'+'<p>'+dot(e.p)+name[e.p]+'<br>From '+when(e.l)+'<br>To '+when(e.r)+'</p>'
}
function changeCard(e){
 const i=state.edits.indexOf(e)
 const actions=e.reason==='One-Time Change'?'<div class="row"><button data-edit="'+i+'">Edit</button><button class="danger" data-delete="'+i+'">Delete</button></div>':''
 return '<div class="detail">'+changeSummary(e)+actions+'</div>'
}
function confirmDelete(i){
 const e=state.edits[i]
 openPanel('Delete entire change?',changeSummary(e)+'<p>This removes the full date range and restores the schedule underneath, including any holidays.</p><div class="row"><button id="cancel">Cancel</button><button id="remove" class="danger">Delete change</button></div>')
 $('cancel').onclick=details
 $('remove').onclick=()=>save(()=>state.edits.splice(i,1))
}
function details(){
 const d=anchorDay
 openPanel(fmt(d,{weekday:'short',month:'short',day:'numeric',year:'numeric'}),'<p>'+'Scheduled parenting time'+'</p>'+items(d).map(x=>{
 const t=Math.max(d*D,x.l),end=Math.min(x.r,(d+1)*D)
 const normal=regular.find(z=>z.l<=t&&t<z.r)?.p
 const why=escapeText(displayAt(t)||titleAt(t))+(normal!==x.p&&x.p!=='X'?' · Otherwise '+name[normal]:'')
 return '<div class="detail">'+dot(x.p)+'<b>'+name[x.p]+'</b><p>'+clock(t)+' – '+(end%D?clock(end):'midnight')+'</p><small>'+why+'</small></div>'
 }).join('')+items(d,state.edits).map(changeCard).join('')+marks.filter(e=>e.start<(d+1)*D&&e.end>d*D).map(e=>'<p>'+e.name+'<br>'+fmt(day(e.start),{month:'short',day:'numeric'})+' '+clock(e.start)+' – '+fmt(day(e.end),{month:'short',day:'numeric'})+' '+clock(e.end)+'</p>').join('')+
 (overlapsEaster(d*D,d*D+D)&&state.easter!==null?'<p><button id="choose">Review Easter weekend</button></p>':'')+
 (cross(d*D,d*D+D)?'<button id="choose">Resolve Easter</button>':'<button class="primary" id="new">'+"New One-Time Change"+'</button>'))
 for(const button of $('inspector').querySelectorAll('[data-edit]')){
 const i=+button.dataset.edit,e=state.edits[i]
 button.onclick=()=>range(e.l,e.r,i)
 }
 for(const button of $('inspector').querySelectorAll('[data-delete]'))button.onclick=()=>confirmDelete(+button.dataset.delete)
 if($('new'))$('new').onclick=()=>{range(d*D,(d+1)*D)}
 if($('choose'))$('choose').onclick=decision
}
function decision(){
 openPanel('Easter weekend','<p>March 26 at 6:00 pm through March 29 at 9:00 am</p><p>Spring Break gives Jordan this time. Easter gives Alex the same three nights. Who should have them?</p><button id="ea">'+dot('A')+'Alex · Easter</button> <button id="eb">'+dot('B')+'Jordan · Spring Break</button><p>Applies to 2027 only. Changes last until reload.</p><button id="later">Leave undecided</button>')
 if(state.easter!==null){
 $('inspector').querySelector('p').textContent+=' · Currently assigned to '+(state.easter?'Jordan':'Alex')
 $('later').textContent='Mark undecided'
 }
 for(const [id,k] of [['ea',0],['eb',1],['later',null]])$(id).onclick=()=>{anchorDay=day(edge);save(()=>state.easter=k)}
}
function settings(){
 openPanel('Display','<p>Choose parent colors and labels.</p>'+['Alex','Jordan'].map((s,i)=>'<label>'+s+' <input type="color" id="color'+i+'" value="'+state.colors[i]+'"></label>').join('')+'<label><input type="checkbox" id="initials" '+(state.initials?'checked':'')+'> Show initials on time blocks</label><label><input type="checkbox" id="nights" '+(state.nights?'checked':'')+'> Show overnight counts</label><button id="apply" class="primary">Apply settings</button>')
 $('apply').onclick=()=>save(()=>{state.colors=[$('color0').value,$('color1').value];state.initials=$('initials').checked;state.nights=$('nights').checked})
}
function range(l,r,index=-1){
 const existing=state.edits[index]
 if(cross(l,r))return decision()
 openPanel(existing?'Edit One-Time Change':'One-Time Change','<p>Assign this time without changing the rotation.</p><form id="form"><label>Start<input required type="datetime-local" id="start" value="'+stamp(l)+'"></label><label>End<input required type="datetime-local" id="end" value="'+stamp(r)+'"></label><label>Assign to<select required id="parent"><option value="">Choose a parent</option><option value="A">Alex</option><option value="B">Jordan</option></select></label>'+descriptionField+'<p id="err"></p><button class="primary">Apply change</button></form>')
 if(existing){
 $('parent').value=existing.p
 $('description').value=existing.name||''
 $('form').querySelector('button').textContent='Save changes'
 $('form').insertAdjacentHTML('beforeend','<button type="button" id="cancel">Cancel</button>')
 $('cancel').onclick=details
 }
 $('form').onsubmit=e=>{
 e.preventDefault();l=toMin($('start').value);r=toMin($('end').value)
 if(!(0<=l&&l<r&&r<=N))return $('err').textContent='Choose a positive interval between 2027 and 2032.'
 if(cross(l,r))return $('err').textContent='Resolve the Easter conflict first.'
 const p=$('parent').value
 if(anchorDay*D>=r||(anchorDay+1)*D<=l)anchorDay=day(l)
 save(()=>{state.edits[existing?index:state.edits.length]={l,r,p,name:$('description').value.trim(),reason:'One-Time Change'}})
 }
}
function exchange(t,value=t){
 if(cross(t-1,t+1))return decision()
 const i=list.findIndex(x=>x.l===t),prev=list[i-1],next=list[i]
 if(!prev||!next)return
 const matching=list.filter((x,j)=>j&&day(x.l)%7===day(t)%7&&x.l%D===t%D&&x.p===next.p&&titleAt(x.l)==='Regular Schedule'&&titleAt(x.l-1)==='Regular Schedule')
 const repeat=matching.includes(next)&&matching.length>1
 openPanel('Move exchange','<p>'+fmt(day(t))+' at '+clock(t)+'</p><h3>'+dot(prev.p)+name[prev.p]+' → '+dot(next.p)+name[next.p]+'</h3><form id="form"><label>New time<input type="time" id="time" required value="'+hm(value)+'"></label><label>Apply to<select id="scope"><option value="one">This exchange only</option>'+(repeat?'<option value="future">This and future matches</option><option value="all">All matches through 2032</option>':'')+'</select></label>'+descriptionField+'<p id="impact"></p><p id="err"></p><button class="primary">Apply time</button></form>')
 function targets(){return $('scope').value==='one'?[next]:matching.filter(x=>$('scope').value==='all'||x.l>=t)}
 function impact(){
 const a=targets()
 $('descriptionField').hidden=a.length>1
 $('impact').textContent=a.length===1?'Only '+fmt(day(t))+' changes.':a.length+' regular '+fmt(day(t),{weekday:'long'})+' exchanges at '+clock(t)+' through '+fmt(day(a.at(-1).l),{month:'short',day:'numeric',year:'numeric'})+'. Holidays and exceptions excluded.'
 }
 $('scope').onchange=impact;impact()
 const active=grid.querySelector('.cell[data-day="'+day(t)+'"]')
 preview=active?divider(active,t):null
 function showTime(){
 const nextTime=toMin(iso(day(t))+'T'+$('time').value)
 if(preview)paint(preview,Number.isFinite(nextTime)&&nextTime>prev.l&&nextTime<next.r?nextTime:t)
 }
 $('time').oninput=showTime;showTime()
 $('form').onsubmit=e=>{
 e.preventDefault()
 const diff=toMin(iso(day(t))+'T'+$('time').value)-t
 if(!diff)return $('err').textContent='Choose a different time.'
 const changes=[],affected=targets()
 for(const x of affected){
 const before=list[list.indexOf(x)-1],l=Math.min(x.l,x.l+diff),r=Math.max(x.l,x.l+diff)
 if(l<=before.l||r>=x.r||cross(l,r))return $('err').textContent='This would cross another exchange. Try a smaller move.'
 changes.push({l,r,name:affected.length===1?$('description').value.trim():'',p:diff>0?before.p:x.p,reason:affected.length>1?'Recurring edit':'One-Time Change'})
 }
 save(()=>state.edits.push(...changes))
 }
}
function locate(e,cell){
 const b=cell.querySelector('.track').getBoundingClientRect()
 const frac=week?(e.clientY-b.top)/b.height:(e.clientX-b.left)/b.width
 return +cell.dataset.day*D+15*clamp(Math.round(frac*96),0,95)
}
// Track the original boundary so a grab anywhere inside the handle doesn't jump.
function divider(cell,t){
 const track=cell.querySelector('.track'),pin=track.querySelector('[data-t="'+t+'"]')
 if(!pin)return null
 const parts=items(+cell.dataset.day),i=parts.findIndex(x=>x.l===t)
 if(i<1)return null
 const left=parts[i-1],right=parts[i],origin=day(t)*D
 const pieces=track.querySelectorAll('.piece')
 return {t,track,pin,first:pieces[i-1],second:pieces[i],left:Math.max(left.l,origin),right:Math.min(right.r,origin+D),
 label:pin.querySelector('span')||cell.querySelector('.times [data-t="'+t+'"]'),vertical:week}
}
function dragTime(h,dx,dy){
 const box=h.track.getBoundingClientRect()
 const change=(h.vertical?dy/box.height:dx/box.width)*D
 return clamp(Math.round((h.t+change)/15)*15,h.left+1,h.right-1)
}
function paint(h,value){
 const axis=h.vertical?'top':'left',size=h.vertical?'height':'width',pct=x=>(100*(x/D))+'%'
 const at=pct(value-day(h.t)*D)
 h.pin.style[axis]=at
 h.first.style[size]=pct(value-h.left)
 h.second.style[axis]=at
 h.second.style[size]=pct(h.right-value)
 if(h.label)h.label.textContent=clock(value)
 h.pin.setAttribute('aria-label','Exchange at '+clock(value))
}
function restorePreview(){if(preview){paint(preview,preview.t);preview=null}}
const grid=$('grid')
grid.onclick=e=>{
 if(!e.target.closest('.easter'))return
 selectCell(e.target.closest('.cell'))
 decision()
}
grid.onpointerdown=e=>{
 if(e.target.closest('.easter'))return
 const cell=e.target.closest('.cell')
 if(!cell||e.button!==0||drag)return
 const t=e.target.closest('[data-t]')?.dataset.t
 if(preview)restorePreview()

 drag={x:e.clientX,y:e.clientY,cell,t:t?Number(t):null,start:locate(e,cell),whole:!week&&!e.target.closest('.track')}
 drag.handle=t&&!cross(+t-1,+t+1)?divider(cell,+t):null
 drag.id=e.pointerId
 grid.setPointerCapture(e.pointerId)
}
function move(e){
 if(!drag||drag.id!==e.pointerId)return
 const g=drag
 if(g.t&&!g.handle)return
 const dx=e.clientX-g.x,dy=e.clientY-g.y
 if(!g.moved&&(g.handle?Math.abs(week?dy:dx)<2:Math.hypot(dx,dy)<4))return
 g.moved=true
 const target=g.t?g.cell:document.elementFromPoint(e.clientX,e.clientY)?.closest('.cell')
 if(!target)return
 const end=g.handle?dragTime(g.handle,dx,dy):locate(e,target)
 g.l=Math.min(end,g.start);g.r=Math.max(end,g.start)
 if(g.whole){g.l=day(g.l)*D;g.r=(day(g.r)+1)*D}
 if(g.r===g.l)g.r+=15
 if(g.handle){
 g.value=end
 g.handle.pin.classList.add('dragging')
 grid.classList.add('moving')
 paint(g.handle,end)
 }else grid.querySelectorAll('.cell').forEach(c=>{
 const start=c.dataset.day*D
 c.classList.toggle('picked',start<g.r&&start+D>g.l)
 })
 const tip=$('tip')
 tip.hidden=false;tip.style.left=clamp(e.clientX+12,4,innerWidth-265)+'px';tip.style.top=Math.max(0,e.clientY-49)+'px'
 const short=t=>fmt(day(t),{month:'short',day:'numeric'})+' '+clock(t)
 tip.textContent=g.t?clock(end):short(g.l)+' – '+short(g.r)
}
grid.onpointermove=move
function clearDrag(){
 if(drag?.handle){paint(drag.handle,drag.t);drag.handle.pin.classList.remove('dragging')}
 grid.classList.remove('moving')
 drag=null;$('tip').hidden=true;grid.querySelectorAll('.picked').forEach(c=>c.classList.remove('picked'))}
grid.onlostpointercapture=grid.onpointercancel=()=>{if(drag)clearDrag()}
grid.onpointerup=e=>{
 if(!drag||e.pointerId!==drag.id)return
 if(drag.handle)move(e)
 const g=drag;clearDrag()
 selectCell(g.cell)
 if(g.t)return exchange(g.t,g.value)
 if(g.moved&&g.r)return range(g.l,g.r)
 details()
}
function selectCell(cell){
 anchorDay=+cell.dataset.day
 $('jump').value=iso(anchorDay)
 grid.querySelector('.chosen')?.classList.remove('chosen')
 cell.classList.add('chosen')
}
grid.onkeydown=e=>{
 if(e.key!=='Enter'||e.target.closest('.easter'))return
 selectCell(e.target.closest('.cell'))
 if(e.target.dataset.t)exchange(+e.target.dataset.t)
 else details()
}
$('month').onclick=()=>{week=false;navigateTo(anchorDay)}
$('week').onclick=()=>{week=true;navigateTo(anchorDay)}
$('left').onclick=()=>cycle(-1);$('right').onclick=()=>cycle(1)
$('undo').onclick=()=>historyStep(past,future);$('redo').onclick=()=>historyStep(future,past)
$('decision').onclick=decision;$('settings').onclick=settings
$('add').onclick=()=>{range(anchorDay*D,(anchorDay+1)*D)}
$('prevYear').onclick=()=>shiftYear(-1)
$('nextYear').onclick=()=>shiftYear(1)
function shiftYear(delta){
 const y=date(anchorDay).getUTCFullYear()+delta,m=date(anchorDay).getUTCMonth(),n=Math.min(date(anchorDay).getUTCDate(),new Date(Date.UTC(y,m+1,0)).getUTCDate())
 navigateTo(day(toMin(y+'-'+digits(m+1)+'-'+digits(n)+'T00:00')))
}
$('projection').onclick=()=>openPanel('Projected schedule','<p>The rotation continues every 14 days. Easter, Mother’s Day, Memorial Day, Father’s Day, Independence Day, Labor Day and Halloween repeat using the demo rules.</p><p>Spring Break, Thanksgiving and winter school dates are missing for this year. The calendar shows the regular rotation in their place. Other exceptions and birthdays are not projected.</p><p>Conflicts should be reviewed once dates are known, for the year they occur.</p>')
$('jump').onchange=e=>navigateTo(day(toMin(e.target.value+'T00:00')))
document.onkeydown=e=>{
 if(e.key==='Escape'){if(drag){clearDrag();if(panel==='Move exchange')details()}else $('close')?.click();return}
 if(drag||e.target.closest('input,textarea,select,[contenteditable]'))return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')cycle(e.key==='ArrowLeft'?-1:1)
 if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click()}
}
render()
}
writeFileSync(new URL('editor-prototype.html',output),`<!DOCTYPE html>
<html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Parenting calendar · Editor prototype</title>
<style>
*{box-sizing:border-box}body{--X:#b18a42;--ink:#202e32;--line:#dce2e2;--muted:#617176;margin:0;color:var(--ink);background:#f7f8f7;font:14px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums}
header,.row,nav,.heading,footer,.group,#switch,.date,.times,.hours,.ruler{display:flex;align-items:center;gap:10px}
header,nav,footer,.heading{justify-content:space-between}
header{padding:13px 2%;border-bottom:1px solid var(--line);background:white}
.logo{display:flex;align-items:center;gap:10px;font-size:17px;font-weight:650;letter-spacing:-.5px}
.logo svg{background:#213f40;padding:6px;border-radius:10px}
small,.sub,p,label{color:var(--muted)}small,.sub{font-size:12px}
button,select,input{font:inherit;color:inherit;background:white;border:1px solid var(--line);border-radius:8px;padding:8px 12px;cursor:pointer}
button{white-space:nowrap;font-weight:550;font-size:13px}
button:hover:not(:disabled){background:#e9eeed}button:disabled{opacity:.36;cursor:default}
.primary,.primary:hover:not(:disabled){background:#204744;color:white;border-color:#204744}
.group{padding:3px;gap:0;background:#ebeeee;border-radius:10px}
.group button{border:0;background:transparent;padding:7px 14px;color:#506165}
.group .on{background:white;color:#1c3735}
.warn{color:#914b0b;background:#fff2dc;border-color:#f2dcbb}
.warn:before{content:'●';margin-right:7px;color:#cf790f}
main{padding:0 2% 65px}
nav{padding:16px 0 12px}
h1,h2,h3,p{margin:0}h1{font-size:clamp(23px,2vw,34px);letter-spacing:-1px;font-weight:620;line-height:1.1}
#prevYear,#prev,#next,#nextYear,#left,#right,#close{font:22px/1 sans-serif;padding:6px 11px}
nav .row{gap:5px}nav h1{margin:0 9px 0 6px;white-space:nowrap}nav{flex-wrap:wrap}
#jump{font-size:12px;width:128px}
i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:0}
#stats{display:flex;align-items:center;color:var(--muted);font-size:13px;gap:3px}#stats b{color:var(--ink);margin:0 7px 0 3px}
#stats i{margin-left:7px}
#work{display:grid;grid-template-columns:minmax(0,1fr);gap:14px}
#work.side{grid-template-columns:minmax(0,1fr) minmax(255px,22vw)}
#grid,#inspector{background:white;border:1px solid var(--line);border-radius:15px;overflow:hidden}
#inspector{display:none;padding:18px;max-height:calc(100dvh - 255px);overflow:auto}
.side #inspector{display:block}
#grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));grid-template-rows:32px repeat(var(--rows),minmax(84px,1fr));height:calc(100dvh - 248px);min-height:calc(var(--rows)*84px + 34px);user-select:none;touch-action:pan-y}
#grid{touch-action:none}
strong{padding:8px 14px;color:var(--muted);text-transform:uppercase;font-size:11px;letter-spacing:1.2px;background:#f1f4f3}
.cell,.blank{position:relative;min-width:0;border-top:1px solid var(--line);border-right:1px solid var(--line)}
.blank{background:#f5f7f6}
.cell{cursor:pointer;display:flex;flex-direction:column;justify-content:center}
.cell:hover{background:#f5f9fa}
.chosen{outline:2px solid #214746;outline-offset:-2px;background:#f4faf9;z-index:1}
.track{cursor:crosshair}
.picked:after{position:absolute;inset:0;content:'';background:#ffbd382d;outline:2px solid #d28813;outline-offset:-2px;pointer-events:none;z-index:4}
.date{padding:4px 10px;gap:6px;min-height:29px;flex:1}
.date button.easter{pointer-events:auto;padding:0;border:0;background:none;font:inherit;color:inherit;text-decoration:underline;text-underline-offset:2px}
.date b{font-size:15px;font-weight:600}
.date small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:11px;line-height:1.4}
.conflict .date small{color:#955007}
.track{position:relative;height:36%;min-height:26px}
.piece{height:100%;position:absolute;display:grid;place-items:center;color:var(--ink);font-weight:650}
.pA{background:color-mix(in srgb,var(--A) 26%,white)}.pB{background:color-mix(in srgb,var(--B) 32%,white)}.pX{background:#ffe4b5}
.pin{position:absolute;top:0;bottom:0;transform:translateX(-50%);background:transparent!important;border:0;width:14px;padding:0;z-index:2}
.pin:after{position:absolute;background:white;content:'';left:6px;top:0;bottom:0;width:2px}
.pin{cursor:ew-resize;touch-action:none}
.pin:focus-visible u,.pin.dragging u,.pin:hover u{position:absolute;left:3px;top:calc(50% - 8px);height:16px;width:8px;background:white;border:1px solid #d5dbdb;border-radius:6px;}
.times{justify-content:space-evenly;gap:0;flex:1;min-height:25px}
.times button{font-size:clamp(10px,.89vw,14px);font-weight:500;color:#46585b;background:none;border:0;padding:3px 2px}
.vB:not(.week) .track{position:absolute;inset:0;height:100%}
.vB:not(.week) .date,.vB:not(.week) .times{z-index:3;pointer-events:none;flex:0}
.vB:not(.week) .date,.vB:not(.week) .times button,.vB:not(.week) .date small{color:#243334}
.vB:not(.week) .times button{pointer-events:auto;font-weight:600}
.vB:not(.week) .times button:hover{background:none;text-decoration:underline}
.vB:not(.week) .conflict .date small{color:#774116}
.vB:not(.week) .pin:after{opacity:.55}
.vB:not(.week) .piece,.vB:not(.week) .date,.vB:not(.week) .times{overflow:hidden}
.vB:not(.week) .times button{margin-bottom:4px;padding:2px 4px}
.vB:not(.week) .pin.dragging:after{opacity:1}
.week .pin.dragging u,.week .pin:hover u{display:none}
#grid.moving{user-select:none}
#grid.moving .pin{pointer-events:none}
.vB:not(.week) .date b{font-size:16px}
.vB:not(.week) .piece.pX{color:#533d19}
.vB:not(.week) .cell.chosen{outline:2px solid #345954;outline-offset:-2px}
.pin.dragging{z-index:5}
.pin.dragging u,.pin:hover u{height:26px;top:calc(50% - 13px);width:10px;left:2px;border:1px solid #354650;}
.week .pin:hover u,.week .pin.dragging u{height:10px;width:24px;left:calc(50% - 12px);top:2px}
#prevYear,#nextYear{color:#345954}
#settings svg{display:block}
#settings{padding:8px}
#projection{white-space:normal}
#grid.moving .cell{cursor:ew-resize}
.week #grid.moving .cell{cursor:ns-resize}
.vB:not(.week) .cell{justify-content:space-between;border-color:white}

.vC:not(.week) #grid{display:block;overflow:auto;min-height:380px;scroll-padding-top:40px}
.vC:not(.week) .cell{display:grid;grid-template-columns:18% 1fr;height:59px;align-items:center}
.vC:not(.week) .date{flex-direction:column;align-items:start;gap:0;padding-left:18px;overflow:hidden}
.vC:not(.week) .track{height:65%;margin-right:4px}
.vC:not(.week) .piece{justify-content:start;padding-left:5px;overflow:hidden}
.ruler{padding:9px 4px 9px 18%;position:sticky;top:0;background:#f3f6f5;z-index:6;gap:0}
.ruler span,.hours span{flex:1;font-size:11px;color:var(--muted)}
.pin span{position:absolute;background:transparent;font-size:11px;color:#253334;top:50%;left:50%;z-index:3;transform:translate(-50%,-50%);padding:2px 5px}
.vC:not(.week) .times,.week .times{display:none}
.week #grid{grid-template-columns:52px repeat(var(--cols),minmax(0,1fr));grid-template-rows:1fr;min-height:500px}
.week .cell{justify-content:start}
.week .date{height:58px;flex:none;display:block;text-align:center}
.week .date small{display:block}
.week .track{flex:1;width:100%}
.week .piece{width:100%;border-top:1px solid #fff4}
.week .pin{width:100%;height:14px;bottom:auto;transform:translateY(-50%);cursor:ns-resize}
.week .pin:after{left:0;right:0;top:6px;height:2px;width:auto}
.hours{padding:55px 0 0 6px;flex-direction:column;align-items:start;gap:0}
h2{font-size:19px;letter-spacing:-.5px}h3{font-size:16px}
p,label{display:block;margin:14px 0;font-size:13px;line-height:1.55}
label input:not([type=checkbox]),select{display:block;margin-top:5px;width:100%;height:40px;padding:6px;color:var(--ink)}
.detail{padding:14px 0;border-top:1px solid var(--line)}.detail p{margin:4px 0}
#inspector .primary{width:100%;margin-bottom:8px}
#inspector .row{flex-wrap:wrap}
#descriptionField[hidden]{display:none}.description{overflow-wrap:anywhere;margin-top:5px}#description{cursor:text}
#inspector .danger{color:#a03019;border-color:#dbb4ae}
#inspector .danger:hover{background:#fff3f0}
#inspector .heading h2{line-height:1.2}#err{color:#a03019}
footer{padding:12px 0;font-size:12px;color:var(--muted)}
#switch,#tip{position:fixed;background:#1e3036;color:white;z-index:15;border-radius:30px;padding:4px 8px;font-size:13px}
#switch{left:50%;bottom:12px;transform:translateX(-50%);white-space:nowrap}
#switch button{background:none;color:white;border:none}
#switch button:hover{background:#ffffff22}#switch small{color:#b7ccce}
#tip{pointer-events:none;padding:7px 12px}
@media(max-width:1100px){.logo span,#jump{display:none}header,nav{gap:6px}.row{gap:5px}button,.group button{padding:7px 8px}#work.side{grid-template-columns:minmax(0,1fr)}.side #inspector{position:fixed;right:12px;top:120px;bottom:55px;width:290px;z-index:10;}#stats{font-size:12px}}
@media(max-width:800px){header,nav{flex-wrap:wrap}main{min-width:680px}.logo{display:none}#stats{order:3;width:100%}.sub{display:none}}
</style>
<header><div class="logo"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="white" stroke-width="1.7"><rect x="2" y="4" width="20" height="18" rx="4"/><path d="M7 1v6m10-6v6M2 10h20M6 15h5m2 3h5"/></svg><span>Parenting calendar</span></div>
<div class="row"><button id="projection" class="warn" hidden></button><button id="decision" class="warn" hidden>1 conflict</button><button id="undo" title="Undo" aria-label="Undo">↶</button><button id="redo" title="Redo" aria-label="Redo">↷</button><button id="settings" title="Settings" aria-label="Settings"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M10 2h4l.6 2.5 2 .85 2.2-1.3 2.8 3-1.4 2.2.8 2 2 .65v3l-2.6.6-.9 1.7.9 2.2-2.8 2.3-2-1.3-1.5.5-.6 2.1h-3L10 20.5l-2-.8-2 1.2-2.7-2.8 1.2-2.2-.9-2-2.1-.4v-3l2.3-.8.8-2-1.2-2 2.8-2.5 2 1.2 1.4-.5Z"/><circle cx="12" cy="12" r="3.6"/></svg></button><button class="primary" id="add">＋ One-Time Change</button></div></header>
<main><nav><div class="row"><button id="prevYear" aria-label="Previous year" title="Previous year">«</button><button id="prev" aria-label="Previous">‹</button><button id="next" aria-label="Next">›</button><button id="nextYear" aria-label="Next year" title="Next year">»</button><h1 id="period"></h1><input id="jump" type="date" min="2027-01-01" max="2032-12-31" aria-label="Jump to date"></div>
<div id="stats"></div><div class="group"><button id="month">Month</button><button id="week">Week</button></div></nav>
<div id="work"><div id="grid"></div><aside id="inspector"></aside></div>
<footer><span id="guide"></span><span id="state"></span><span class="sub">Eastern time · Reload to reset · Fictional data</span></footer></main>
<div id="switch"><button id="left" aria-label="Previous layout">‹</button><small>Prototype</small><b id="variant"></b><button id="right" aria-label="Next layout">›</button></div><div hidden id="tip"></div>
<script>(${editor.toString()})(${JSON.stringify(data)})</script></html>`)