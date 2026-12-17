const el=id=>document.getElementById(id);
const box=el('words'),button=el('play'),status=el('status'),bar=el('progress'),save=el('save'),rate=el('rate');
const example=box.value;
let context,worker,source,active=false,clips=[],last='',generation=0;
function count(){el('count').textContent=box.value.length+' / 420'}
count();
let onComplete=()=>{}, onStop=()=>{};
function stop(msg='To‘xtatildi.'){
 onStop(); generation++;
 if(source){source.onended=null;source.stop();source=null}
 if(active&&worker){worker.terminate();worker=null}
 active=false;bar.hidden=true;button.textContent='▶　Tinglash';status.textContent=msg;
}
function clear(){
 stop('Matnni kiritib, tinglash tugmasini bosing.');
 if(save.href)URL.revokeObjectURL(save.href);
 save.removeAttribute('href');save.hidden=true;last='';clips=[];count();
}
box.oninput=clear;
el('clear').onclick=()=>{box.value='';clear();box.focus()};
el('example').onclick=()=>{box.value=example;clear()};
rate.oninput=()=>{
 el('speed').textContent=Number(rate.value).toLocaleString('uz')+'×';
 if(source)source.playbackRate.value=Number(rate.value);
};
function wav(samples){
 const b=new ArrayBuffer(44+samples.length*2),v=new DataView(b);
 const label=(i,t)=>[...t].forEach((c,j)=>v.setUint8(i+j,c.charCodeAt(0)));
 label(0,'RIFF');v.setUint32(4,b.byteLength-8,true);label(8,'WAVEfmt ');
 v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
 v.setUint32(24,16000,true);v.setUint32(28,32000,true);v.setUint16(32,2,true);
 v.setUint16(34,16,true);label(36,'data');v.setUint32(40,b.byteLength-44,true);
 samples.forEach((x,i)=>v.setInt16(44+i*2,Math.max(-1,Math.min(1,x))*32767,true));
 return URL.createObjectURL(new Blob([b],{type:'audio/wav'}));
}
function play(){
 const buffer=context.createBuffer(1,clips.reduce((n,c)=>n+c.length+3600,0),16000);
 let offset=0;
 for(const clip of clips){buffer.copyToChannel(clip,0,offset);offset+=clip.length+3600}
 if(save.hidden){save.href=wav(buffer.getChannelData(0));save.hidden=false}
 active=false;bar.hidden=true;
 source=context.createBufferSource();source.buffer=buffer;source.connect(context.destination);
 source.playbackRate.value=Number(rate.value);
 source.onended=()=>{source=null;button.textContent='▶　Qayta tinglash';status.textContent='Audio tayyor.';onComplete()};
 source.start();status.textContent='O‘qilmoqda…';
}
function failed(){stop('Ovoz tayyorlanmadi. Internetni tekshirib, qisqaroq matn bilan qayta urining.')}
button.onclick=async()=>{
 if(source||active)return stop();
 if(!box.value.trim()){status.textContent='Avval matn kiriting.';box.focus();return}
 const id=++generation;
 active=true;button.textContent='■　To‘xtatish';
 try{
 context??=new AudioContext();
 await context.resume();
 if(id!==generation)return;
 if(last===box.value&&clips.length)return play();
 clips=[];last='';
 status.textContent=worker?'Ovoz tayyorlanmoqda…':'Ovoz modeli yuklanmoqda…';
 worker??=new Worker('./worker.mjs',{type:'module'});
 worker.onerror=failed;
 worker.onmessage=({data})=>{
 if(id!==generation)return;
 if(data.failed)return failed();
 if(data.invalid)return stop('O‘zbekcha matn kiriting yoki jumlalar sonini kamaytiring.');
 if(data.progress){bar.hidden=false;bar.value=data.progress;status.textContent=data.progress===1?'Ovoz tayyorlanmoqda…':'Model yuklanmoqda · '+Math.round(data.progress*100)+'%'}
 if(data.audio){clips.push(data.audio);bar.hidden=false;bar.value=data.index/data.total;status.textContent='Tayyorlangan qismlar · '+data.index+' / '+data.total}
 if(data.done){last=box.value;try{play()}catch{failed()}}
 };
 worker.postMessage(box.value);
 }catch{failed()}
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(source||active))stop()});

if(new URLSearchParams(location.search).get('voice')==='1'){
 const mode=el('mode'), notice=el('notice'), listen=el('listen'), question=el('question');
 const Engine=window.SpeechRecognition||window.webkitSpeechRecognition;
 mode.href='./';mode.textContent='← Matn o‘quvchi';
 el('heading').textContent='Ovozli yordamchi';
 el('intro').textContent='“Soat necha?”, “Bugun qaysi kun?”, “Vazifa qo‘sh” yoki “Rejam” deb ayting.';
 el('dialogue').hidden=false;
 box.value='Assalomu alaykum! Sizni eshitaman.';count();
 let mic,loop=false,approved=false,seq=0,tasks=[];
 try{
  const saved=JSON.parse(localStorage.getItem('ovoz.tasks')||'[]');
  if(Array.isArray(saved))tasks=saved.filter(t=>typeof t==='string');
 }catch{}
 function draw(){
  el('items').replaceChildren(...tasks.map(t=>{const li=document.createElement('li');li.textContent=t;return li}));
 }
 draw();
 function end(reason='Suhbat tugadi.'){
   loop=false;seq++;const old=mic;mic=null;
   if(old)old.abort();
   listen.textContent='🎙 Boshlash';listen.setAttribute('aria-pressed','false');
   notice.textContent=reason;
 }
 function say(sentence){
   const resume=loop;
   clear();box.value=sentence;count();
   loop=resume;
   if(loop){listen.textContent='■ Yakunlash';listen.setAttribute('aria-pressed','true');notice.textContent='Javob o‘qilmoqda…'}
   button.click();
 }
 function newTask(name=''){
   end('Vazifa nomini tekshirib, saqlang.');
   el('task').hidden=false;el('title').value=name.slice(0,150);el('title').focus();
 }
 function answer(raw){
   const q=raw.trim().toLowerCase().replace(/[.!?]+$/,'');
   if(!q){end();return}
   if(/^(tamom|bas|to.xtat|yakunla|xayr)$/.test(q)){stop();end();return}
   if(/^(vazifa (qo.sh|yarat)|yangi vazifa)/.test(q)){
     stop();newTask(raw.replace(/^(vazifa (qo.sh|yarat)|yangi vazifa)[: ,]*/i,''));return
   }
   const now=new Date();
   if(/soat|vaqt/.test(q))return say('Hozir soat '+now.getHours()+' dan '+now.getMinutes()+' daqiqa o‘tdi.');
   if(/bugun.*(kun|sana)|qaysi kun/.test(q))return say('Bugun '+['yakshanba','dushanba','seshanba','chorshanba','payshanba','juma','shanba'][now.getDay()]+'.');
   if(/reja|vazifa/.test(q))return say(tasks.length?('Rejangizda '+tasks.length+' ta vazifa bor. '+tasks.join('. ')).slice(0,420):'Hozircha vazifa yo‘q.');
   if(/salom|assalom/.test(q))return say('Assalomu alaykum! Rejangizni o‘qib beraymi?');
   say('Men vaqt va kunni aytaman, rejangizni o‘qiyman. Yangi vazifa uchun, vazifa qo‘sh, deb ayting.');
 }
 function hear(){
   if(!loop||document.hidden||!Engine)return;
   const id=++seq;
   try{
     const rec=mic=new Engine();
     rec.lang='uz-UZ';rec.continuous=false;rec.interimResults=false;
     let result='';
     rec.onresult=e=>{if(id===seq)result=e.results[0]?.[0]?.transcript?.trim()||''};
     rec.onerror=e=>{
      if(id!==seq)return;
      end(({'not-allowed':'Mikrofon ruxsati berilmadi.','audio-capture':'Mikrofon mavjud emas yoki band.','no-speech':'Ovoz eshitilmadi.','network':'Nutq xizmatiga ulanish uzildi.','language-not-supported':'Brauzer o‘zbekcha nutqni tanimaydi.','service-not-allowed':'Brauzer nutq xizmatini cheklagan.'}[e.error]||'Ovozni tanib bo‘lmadi.')+' Matn bilan davom etishingiz mumkin.');
     };
     rec.onend=()=>{
       if(id!==seq)return;
       mic=null;
       if(!result)return end('Nutq eshitilmadi. Qayta boshlang yoki yozing.');
       question.value=result.slice(0,180);answer(question.value);
     };
     notice.textContent='Eshityapman…';rec.start();
   }catch{end('Mikrofonni ochib bo‘lmadi. Buyruqni yozing.')}
 }
 onComplete=()=>{if(loop)hear()};
 onStop=()=>{if(loop)end()};
 button.addEventListener('click',e=>{if(e.isTrusted&&mic)end()},true);
 el('example').addEventListener('click',()=>{if(loop)end()},true);
 listen.onclick=()=>{
   if(loop){stop();end();return}
   if(!Engine)return end('Brauzerda nutqni tanish yo‘q. Buyruqni yozing.');
   if(!approved&&!confirm('Javobdan so‘ng mikrofon yana yoqiladi. Brauzer ovozni o‘z nutq xizmatiga yuborishi mumkin. Yakunlash tugmasi suhbatni to‘xtatadi. Boshlaymizmi?'))return;
   approved=true;loop=true;say('Sizni eshitaman.');
 };
 el('command').onsubmit=e=>{e.preventDefault();if(question.value.trim()){stop();answer(question.value);question.value=''}};
 el('plan').onclick=()=>{stop();answer('rejam')};
 el('new').onclick=()=>{stop();newTask()};
 el('cancel').onclick=()=>{el('task').hidden=true};
 el('task').onsubmit=e=>{
   e.preventDefault();const name=el('title').value.trim();
   if(!name){notice.textContent='Vazifa nomini kiriting.';return}
   try{localStorage.setItem('ovoz.tasks',JSON.stringify([...tasks,name]))}
   catch{notice.textContent='Saqlab bo‘lmadi. Brauzer xotirasini tekshiring.';return}
   tasks.push(name);draw();el('task').hidden=true;notice.textContent='Vazifa saqlandi.';
 };
 el('share').onclick=async()=>{
   const text=box.value.trim();if(!text)return;
   stop();
   try{
     if(navigator.share)await navigator.share({text});
     else{await navigator.clipboard.writeText(text);notice.textContent='Matn nusxalandi.'}
   }catch(e){if(e.name!=='AbortError')notice.textContent='Matnni qo‘lda nusxalang.'}
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)end()});
 window.addEventListener('pagehide',()=>{stop();end()});
}
