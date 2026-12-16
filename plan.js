const weekdays='Dushanba Seshanba Chorshanba Payshanba Juma Shanba Yakshanba'.split(' '),shift=(d,n)=>new Date(Date.parse(d)+86400000*n).toISOString().slice(0,10),wd=d=>(new Date(d).getUTCDay()+6)%7,stamp=d=>+d.slice(8)+' '+months[+d.slice(5,7)-1].toLowerCase(),nextMonth=m=>shift(m+'-28',4).slice(0,7),next=nextMonth(base),labelMonth=m=>months[+m.slice(5)-1]+' '+m.slice(0,4),mins=s=>60*Number(s.slice(0,2))+Number(s.slice(3)),clock=m=>pad(Math.floor(m/60))+':'+pad(m%60),id=()=>crypto.randomUUID(),key='tejimPlan2'
let P=JSON.parse(localStorage.getItem(key)||'null')||{events:[],tasks:[],goals:[],notes:{},ready:false},view=0,date=today,gm=next,rm=base
const btn=(text,action,cls='')=>'<button type="button" class="'+cls+'" onclick="'+action+'">'+text+'</button>',progress=(a,b)=>'<div class="bar"><div style="width:'+(b?100*a/b:0)+'%"></div></div>',count=r=>r.filter(t=>t.done).length,forDay=d=>P.tasks.filter(t=>t.d===d),routine=d=>P.events.filter(t=>t.days.includes(wd(d))),monthDays=m=>Array.from({length:+shift(nextMonth(m)+'-01',-1).slice(-2)},(_,i)=>m+'-'+pad(i+1)),titleRow=(t,b)=>'<div class="row between wrap"><h2>'+t+'</h2>'+b+'</div>'
function write(){
try{localStorage.setItem(key,JSON.stringify(P))}catch{alert('Brauzerda bo‘sh joy yetarli emas.');location.reload();return}
popup.close();draw()}
function show(v,keep=false){if(v===0&&!keep)date=today;view=v;draw();window.scrollTo(0,0)}
function draw(){
nav.innerHTML=['Bugun','Rejalar','Hisobot','Moliya'].map((s,i)=>btn(ic([4,0,1,6][i],18)+s,'show('+i+')',view===i?'active':'')).join('')
eye.style.display=view===3?'flex':'none'
if(view===3)return render()
app.innerHTML=(view===0?daily():view===1?plans():report())+'<footer class="muted">Tejim · Toshkent vaqti · Yozuvlar faqat shu brauzerda saqlanadi.</footer>'}
function schedule(){
modal('Oddiy haftang qanday o‘tadi?','<div class="stack"><p class="note">Masalan, dushanba kuni 08:30–12:00 maktab, keyin tushlik. Har bir mashg‘ulotni alohida qo‘sh. Bir nechta kunni tanlashing mumkin.</p>'+P.events.slice().sort((a,b)=>a.s-b.s).map((t,i)=>'<div class="item"><div class="grow"><b>'+esc(t.n)+'</b><small>'+clock(t.s)+' – '+clock(t.e)+' · '+t.days.map(j=>weekdays[j].slice(0,3)).join(', ')+'</small></div>'+btn(ic(10),'eventForm('+P.events.indexOf(t)+')','plain')+'</div>').join('')+btn('+ Mashg‘ulot qo‘shish','eventForm()')+btn(P.ready?'Saqlash':'Davom etish','finishSetup()','primary')+'</div>')}
function finishSetup(){let first=!P.ready;P.ready=true;write();if(first)goalForm(next)}
function times(s,e){return '<div class="pair"><label>Boshlanish<input type="time" name="startAt" required value="'+clock(s)+'"></label><label>Tugash<input type="time" name="endAt" required value="'+clock(e)+'"></label></div>'}
function entryForm(i,weekly){
let t=(weekly?P.events:P.tasks)[i],s=t?.s??(weekly?510:900),days=t?.days||[wd(date)]
modal(weekly?'Haftalik mashg‘ulot':'Kunlik vazifa','<form id="entry"><label>Nomi<input name="titleText" required maxlength="1000" placeholder="'+(weekly?'Maktab':'Masalan, 10 ta misol yechish')+'" value="'+esc(t?.n||'')+'"></label>'+(weekly?'<div class="days">'+weekdays.map((d,j)=>'<label>'+d.slice(0,3)+'<input name="days" type="checkbox" value="'+j+'" '+(days.includes(j)?'checked':'')+'></label>').join('')+'</div>':'<label>Sana<input type="date" name="when" required value="'+(t?.d||date)+'"></label>')+times(s,t?.e??(weekly?720:s+30))+'<p class="warn" id="err"></p><button class="primary">Saqlash</button>'+(t?btn('O‘chirish','removeEntry('+i+','+weekly+')','danger'):'')+(weekly?btn('Jadvalga qaytish','schedule()','plain'):'')+'</form>')
entry.onsubmit=ev=>{
ev.preventDefault();let f=new FormData(entry),v={...t,n:f.get('titleText').trim(),s:mins(f.get('startAt')),e:mins(f.get('endAt'))}
if(!v.n||v.e<=v.s)return err.textContent='Nom va vaqt oralig‘ini tekshir.'
let conflict=x=>x!==t&&x.s<v.e&&x.e>v.s
if(weekly){v.days=f.getAll('days').map(Number);if(!v.days.length)return err.textContent='Kamida bitta kunni tanla.'
if(P.events.some(x=>conflict(x)&&x.days.some(j=>v.days.includes(j)))||P.tasks.some(x=>x.d>=today&&v.days.includes(wd(x.d))&&conflict(x)))return err.textContent='Bu vaqt band. Boshqa vaqtni tanla.'
P.events[i??P.events.length]=v
}else{v.d=f.get('when');if([...routine(v.d),...forDay(v.d)].some(conflict))return err.textContent='Bu vaqt band. Boshqa vaqtni tanla.'
P.tasks[i??P.tasks.length]=v;date=v.d}
write();if(weekly)schedule()}}
function eventForm(i){entryForm(i,true)}
function removeEntry(i,w){if(confirm('Yozuv o‘chirilsinmi?')){(w?P.events:P.tasks).splice(i,1);write();if(w)schedule()}}
function toggle(i){P.tasks[i].done=!P.tasks[i].done;write()}
function taskItem(t){let i=P.tasks.indexOf(t);return '<div class="item '+(t.done?'done':'')+'">'+(i<0?'<span class="icon">'+ic(4,16)+'</span>':'<input type="checkbox" aria-label="'+esc(t.n)+'" onchange="toggle('+i+')" '+(t.done?'checked':'')+'>')+'<div class="grow"><b>'+esc(t.n)+'</b><small>'+clock(t.s)+' – '+clock(t.e)+(i<0?' · Haftalik jadval':'')+'</small></div>'+btn(ic(10,17),i<0?'eventForm('+P.events.indexOf(t)+')':'entryForm('+i+',false)','plain')+'</div>'}
function coach(q,p,b){return '<section class="ai">'+star+'<h2 class="row">'+ic(2)+'AI yordamchi</h2><h3>'+q+'</h3><p>'+p+'</p>'+b+'</section>'}
function daily(){
let r=forDay(date),all=[...routine(date),...r].sort((a,b)=>a.s-b.s),first=all.find(t=>!t.days&&!t.done),start=shift(date,-wd(date)),n=count(r),late=P.tasks.filter(t=>!t.done&&t.d<today)
return '<div class="row between head"><h1>'+(date===today?'Bugun':weekdays[wd(date)])+', '+stamp(date)+'</h1>'+btn(ic(5,17)+'Vazifa','entryForm(undefined,false)','primary')+'</div><div class="stack">'+(!P.ready?'<section class="intro stack">'+wave()+'<h2>Salom!</h2><p>Oddiy haftangni kirit. Keyin kelasi oy uchun maqsad tanlaymiz va bo‘sh vaqtlaringga mos kunlik reja tuzamiz.</p><div>'+btn('Haftamni sozlash','schedule()')+'</div></section>':'')+'<div class="board"><section>'+titleRow('Kun tartibi','<input type="date" aria-label="Kun tanlash" style="width:155px;padding:8px" value="'+date+'" onchange="if(this.value){date=this.value;draw()}">')+'<div class="week">'+weekdays.map((x,j)=>{let d=shift(start,j);return btn('<small>'+x.slice(0,3)+'</small>'+Number(d.slice(-2)),"date='"+d+"';draw()",date===d?'primary':'')}).join('')+'</div>'+ (all.map(taskItem).join('')||'<p class="empty muted">Bu kun uchun hali reja yo‘q.</p>')+'<div class="row between">'+btn('Haftalik jadval','schedule()','plain green')+(date!==today?btn('Bugunga qaytish','date=today;draw()','plain'):'')+'</div></section><div class="stack"><section class="summary stack">'+wave()+'<h2>Kunlik natija</h2><strong>'+n+' / '+r.length+'</strong>'+progress(n,r.length)+'<small>Vazifalar bajarildi · '+sumMinutes(r)+' daqiqa</small></section>'+ (first?coach('Birinchi navbatda',clock(first.s)+' da '+esc(first.n)+'. Bunga '+(first.e-first.s)+' daqiqa ajratilgan.',btn('Kun yakuni','journal()')):coach(r.length?'Hammasi bajarildi!':'Kelasi oyga rejang qanday?',r.length?'Bugun nima yaxshi chiqqanini yozib qo‘y.':'Maqsadingni yoz. Uni bo‘sh vaqtlaringga mos vazifalarga ajrataman.',r.length?btn('Kun yakuni','journal()'):btn('Reja tuzish','goalForm(next)')))+(late.length?'<section class="stack"><h2>Qolib ketgan vazifalar</h2>'+late.map(t=>btn(stamp(t.d)+' · '+esc(t.n),'entryForm('+P.tasks.indexOf(t)+',false)')).join('')+'</section>':'')+btn('Kunlik qayd','journal()')+'</div></div></div>'}
function journal(){modal(stamp(date)+' · Kun yakuni','<form id="journalForm"><label>Nima qilding? Ertaga nimani o‘zgartirasan?<textarea rows="5" maxlength="1500" name="log">'+esc(P.notes[date]||'')+'</textarea></label><button class="primary">Saqlash</button></form>');journalForm.onsubmit=e=>{e.preventDefault();P.notes[date]=journalForm.elements.log.value.trim();write()}}
function sumMinutes(r){return r.reduce((a,t)=>a+(t.done?t.e-t.s:0),0)}
// Beta-Bernoulli posterior means for completion by time of day and weekday.
function candidates(m,len){
let hist=P.tasks.filter(t=>t.d<today),rate=r=>(count(r)+2)/(r.length+4),buckets=Array.from({length:12},(_,i)=>rate(hist.filter(t=>Math.floor(t.s/120)===i)))
return monthDays(m).filter(d=>d>=today).map(d=>{
let busy=[...routine(d),...forDay(d)],best=null,weekday=rate(hist.filter(t=>wd(t.d)===wd(d))),now=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Tashkent',hour:'2-digit',minute:'2-digit'})
for(let s=480;s+len<=1260;s+=15){
if((d===today&&s<mins(now))||busy.some(t=>s<t.e+10&&s+len>t.s-10))continue
let score=buckets[Math.floor(s/120)]+weekday/2-Math.abs(960-s)/8000-forDay(d).length*.05
if(!best||score>best.score)best={d,s,e:s+len,score}}
return best}).filter(Boolean)}
function steps(name){
let n=name.toLowerCase()
return /ingliz|english|ielts|tili|vocab/.test(n)?['Yangi so‘zlarni misollar bilan yoz','Qisqa audio tingla va mazmunini ayt','Mavzu bo‘yicha matn yoz','O‘zingni sinab, xatolarni takrorla']:/matem|algebra|olimp|geomet/.test(n)?['Mavzu va formulalarni takrorla','Oson misollarni yech','Murakkab masalani mustaqil yech','Vaqt bilan test yechib, xatolarni tahlil qil']:/startup|sayt|app|ilova|tapora|loyiha|kod|mvp/.test(n)?['Foydalanuvchi muammosini yoz va bitta funksiyani tanla','Funksiyaning ishlaydigan qismini yarat','Sinovdan o‘tkaz va kamchiliklarni tuzat','Natijani ko‘rsat va fikr yig‘']:/kitob|o‘qi|o.qish/.test(n)?['Boblarni ajrat va birinchi qismini o‘qi','Keyingi qismni o‘qib, asosiy fikrni yoz','O‘qishni davom ettir va misol top','O‘qilganlarni xotiradan umumlashtir']:['Natija mezonini yoz va birinchi qadamni bajar','Maqsadning keyingi qismi ustida ishla','Natijani tekshir va qolgan ishni davom ettir','Natijani maqsad bilan solishtir va yakunla']}
function goalForm(m){
modal('AI bilan oylik reja','<form id="goal"><label>Qaysi oy uchun?<input name="mo" type="month" min="'+base+'" required value="'+(m<base?base:m)+'"></label><label>Shu oyda nimaga erishmoqchisan?<input required name="aim" maxlength="80" placeholder="Masalan, Tapora MVP tayyorlash"></label><div class="pair"><label>Necha kun?<input required name="times" type="number" min="1" max="31" value="12"></label><label>Har safar (daqiqa)<input required name="len" type="number" min="5" max="180" value="30"></label></div><label>Qadamlaring (ixtiyoriy)<textarea name="parts" rows="3" maxlength="800" placeholder="Har qadamni yangi qatordan yoz. Bo‘sh qoldirsang, yordamchi taklif qiladi."></textarea></label><p class="note">08:00–21:00 oralig‘ida band vaqtlardan tashqari, kuniga bitta mashg‘ulot rejalashtiraman.</p><p class="warn" id="msg"></p><button class="primary">Rejani ko‘rish</button></form>')
goal.onsubmit=ev=>{
ev.preventDefault();let f=new FormData(goal),m=f.get('mo'),n=f.get('aim').trim(),k=+f.get('times'),len=+f.get('len'),parts=f.get('parts').split('\n').map(x=>x.trim()).filter(Boolean)
if(!n)return msg.textContent='Maqsadni yoz.'
if(parts.length>k)return msg.textContent='Qadamlar soniga yetarli kun tanla.'
let options=candidates(m,len)
if(options.length<k)return msg.textContent='Bu oyda '+options.length+' ta kun mos keldi. Kun sonini yoki vaqtni kamaytir.'
let g={id:id(),n,m},r=[]
if(!parts.length&&k>=6&&/tapora|startup|sayt|ilova|loyiha|mvp/i.test(n))parts=['Kim uchun yaratishingni va muammoni yoz','Asosiy foydalanuvchi yo‘lini chiz','Birinchi versiyaga kiradigan funksiyalarni tanla','Asosiy ekran maketini tayyorla','Ma’lumotlar tuzilmasini belgilab chiq','Asosiy funksiyani ishga tushir','Ekran bilan ma’lumotlarni bog‘la','Oddiy va xato holatlarni sinab ko‘r','Telefon ekranida ishlashini tekshir','Eng muhim xatoni tuzat','Sinovchi fikrini yig‘','Natijani bahola va keyingi qadamni yoz'].filter((_,i)=>k>=12||Array.from({length:k},(_,j)=>Math.round(j*11/(k-1))).includes(i))
if(!parts.length)parts=k===1?['Maqsad ustida ishla va natijani tekshir']:steps(n)
for(let j=0;j<k;j++){
let slot=options.slice(Math.floor(j*options.length/k),Math.floor((j+1)*options.length/k)).sort((a,b)=>b.score-a.score)[0],step=parts[Math.round(j*(parts.length-1)/Math.max(k-1,1))]
if(k>parts.length)step=(j+1)+'-mashg‘ulot · '+step
r.push({...slot,g:g.id,n:n+' · '+step,done:false})}
goal.hidden=true;goal.style.display='none'
let preview=document.createElement('div');preview.className='stack';preview.innerHTML='<p>'+esc(n)+' · '+k+' kun · '+k*len+' daqiqa</p><p class="note">Vaqtlar haftalik jadval va oldingi kunlardagi bajarilish natijalariga qarab tanlandi.</p>'+r.map(t=>'<div><b>'+stamp(t.d)+' · '+clock(t.s)+' – '+clock(t.e)+'</b><p class="note">'+esc(t.n.slice(n.length+3))+'</p></div>').join('')+'<button class="primary" id="applyGoal">Rejani saqlash</button><button id="backGoal">O‘zgartirish</button>'
popup.append(preview);backGoal.onclick=()=>{preview.remove();goal.hidden=false;goal.style.display='grid'}
applyGoal.onclick=()=>{P.goals.push(g);P.tasks.push(...r);gm=m;view=1;write()}
}}
function selectMonth(v,m){return '<input style="width:190px" type="month" aria-label="Oy" value="'+m+'" onchange="if(this.value){'+v+'=this.value;draw()}">'}
function plans(){let goals=P.goals.filter(g=>g.m===gm)
return '<div class="head row between"><h1>Oylik rejalar</h1>'+selectMonth('gm',gm)+'</div><div class="board"><div class="stack">'+(goals.map(g=>{let r=P.tasks.filter(t=>t.g===g.id).sort((a,b)=>a.d.localeCompare(b.d));return '<section class="stack">'+titleRow(esc(g.n),count(r)+' / '+r.length)+progress(count(r),r.length)+r.map(t=>'<div class="item">'+btn(stamp(t.d),"date='"+t.d+"';show(0,true)",'plain green')+'<div class="grow '+(t.done?'done':'')+'"><b>'+esc(t.n.startsWith(g.n+' · ')?t.n.slice(g.n.length+3):t.n)+'</b><small>'+clock(t.s)+' – '+clock(t.e)+'</small></div>'+btn(ic(10,16),'entryForm('+P.tasks.indexOf(t)+',false)','plain')+'</div>').join('')+btn('Rejani bekor qilish','cancelPlan('+P.goals.indexOf(g)+')','plain danger')+'</section>'}).join('')||'<section class="stack"><h2>'+labelMonth(gm)+'</h2><p>Bu oyga hali maqsad belgilanmagan.</p>'+btn('Maqsad qo‘shish','goalForm(gm)','primary')+'</section>')+'</div><div class="stack">'+coach('Qanday natijaga erishmoqchisan?','Maqsad va qancha vaqt ajrata olishingni yoz. Haftalik jadvalingga mos vaqtlarni tanlayman.',btn('Reja tuzish','goalForm(gm)'))+btn('Haftalik jadval','schedule()')+btn('Joriy oy','gm=base;draw()')+btn('Kelasi oy','gm=next;draw()')+'</div></div>'}
function cancelPlan(i){if(confirm('Maqsad va uning bajarilmagan vazifalari o‘chirilsinmi? Bajarilganlari hisobotda qoladi.')){P.tasks=P.tasks.filter(t=>t.g!==P.goals[i].id||t.done);P.goals.splice(i,1);write()}}
function report(){
let r=P.tasks.filter(t=>t.d.startsWith(rm)),due=r.filter(t=>t.d<=today),n=count(due),late=due.filter(t=>!t.done&&t.d<today),days=monthDays(rm).filter(d=>forDay(d).length||P.notes[d])
return '<div class="row head between"><h1>Hisobot</h1>'+selectMonth('rm',rm)+'</div><div class="board"><div class="stack"><section class="summary stack">'+wave()+'<h2>Bugungacha bajarilgan vazifalar</h2><strong>'+n+' / '+due.length+'</strong>'+progress(n,due.length)+'<small>'+sumMinutes(due)+' daqiqa reja bajarildi · '+(r.length-due.length)+' ta kelgusi vazifa</small></section><section class="stack"><h2>Kunlar bo‘yicha</h2>'+ (days.map(d=>{let a=forDay(d);return '<div class="stack">'+titleRow(weekdays[wd(d)]+', '+stamp(d),btn(count(a)+' / '+a.length+' · Ochish',"date='"+d+"';show(0,true)",'plain green'))+progress(count(a),a.length)+(P.notes[d]?'<p>'+esc(P.notes[d])+'</p>':'')+'</div>'}).join('')||'<p>Hozircha yozuv yo‘q.</p>')+'</section></div>'+coach(late.length?'Qolib ketgan ishlar':due.length?'Oylik natija':'Hali natija yo‘q',late.length?late.length+' ta vazifa muddati o‘tgan. Eng avval «'+esc(late[0].n)+'» uchun yangi vaqt tanla.':due.length?'Shu kungacha rejalashtirilgan ishlarning '+Math.round(n*100/due.length)+' foizi bajarildi.':'Vazifalarni belgilaganingda natija shu yerda ko‘rinadi.',late.length?btn('Vaqtni o‘zgartirish','entryForm('+P.tasks.indexOf(late[0])+',false)'):btn('Kun tartibi','show(0)'))+'</div>'}
draw()
setInterval(()=>{if(new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Tashkent'})!==today&&!popup.open)location.reload()},60000)
