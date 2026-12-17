import * as ort from './ort.wasm.min.mjs';
import {chunks} from './convert.mjs';
ort.env.wasm.numThreads=1;
ort.env.wasm.wasmPaths=new URL('./',location.href).href;
let model, vocab;
async function resource(path){
 const r=await fetch(path,{cache:'force-cache'});
 if(!r.ok)throw Error('download failed');
 return r;
}
async function boot(){
 vocab=await (await resource('vocab.json')).json();
 const bytes=new Uint8Array(114291987);
 for(let offset=0;offset<bytes.length;offset+=8000000){
   const part=await (await resource('voice-'+offset+'.bin')).arrayBuffer();
   if(part.byteLength!==Math.min(8000000,bytes.length-offset))throw Error('size');
   bytes.set(new Uint8Array(part),offset);
   postMessage({progress:(offset+part.byteLength)/bytes.length});
 }
 model=await ort.InferenceSession.create(bytes,{executionProviders:['wasm'],enableCpuMemArena:false});
}
onmessage=async ({data})=>{
 try{
   if(!model)await boot();
   const lines=chunks(data,vocab);
   if(!lines.length||lines.length>30)return postMessage({invalid:true});
   for(const [i,line] of lines.entries()){
     const ids=[0,...[...line].flatMap(c=>[vocab[c],0])];
     const tensor=a=>new ort.Tensor('int64',BigInt64Array.from(a,BigInt),[1,a.length]);
     const result=await model.run({input_ids:tensor(ids),attention_mask:tensor(ids.map(()=>1))},['waveform']);
     const audio=result.waveform.data.slice();
     result.waveform.dispose();
     if(!audio.length||!audio.every(Number.isFinite))throw Error('empty');
     postMessage({audio,index:i+1,total:lines.length},[audio.buffer]);
   }
   postMessage({done:true});
 }catch(e){console.error(e.name,e.message.slice(0,150));postMessage({failed:true})}
};
