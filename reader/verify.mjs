import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const path of [...Array.from({length:15},(_,i)=>'voice-'+i*8000000+'.bin'),'ort-wasm-simd-threaded.wasm']){
 const local=await readFile('dist/'+path);
 const r=await fetch('https://nexora-ovoz.onrender.com/'+path);
 const bytes=new Uint8Array(await r.arrayBuffer());
 console.log('verified',path,r.status,bytes.length,hash(bytes)===hash(local));
}
