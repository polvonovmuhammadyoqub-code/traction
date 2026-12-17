const el=id=>document.getElementById(id);
const box=el('words'),button=el('play'),status=el('status'),bar=el('progress'),save=el('save'),rate=el('rate');
const example=box.value;
let context,worker,source,active=false,clips=[],last='',generation=0;
function count(){el('count').textContent=box.value.length+' / 420'}
count();
function stop(msg='To‘xtatildi.'){
 generation++;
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
 source.onended=()=>{source=null;button.textContent='▶　Qayta tinglash';status.textContent='Audio tayyor.'};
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
