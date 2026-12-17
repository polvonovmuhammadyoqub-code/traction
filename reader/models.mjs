import {mkdir,cp,readdir,writeFile,copyFile} from 'node:fs/promises';
const url='https://huggingface.co/davron112/mms-tts-uzb-cyrl-onnx/resolve/6c407c05fa87c2e2783acf684227cec4966c63fd/';
await mkdir('dist',{recursive:true});
await cp('public','dist',{recursive:true});
import {build} from 'esbuild';
await build({stdin:{contents:"export * from 'onnxruntime-web/wasm'",resolveDir:process.cwd()},outfile:'dist/ort.wasm.min.mjs',format:'esm',platform:'browser',bundle:true,minify:true});
for(const f of (await readdir('node_modules/onnxruntime-web/dist')).filter(n=>/^ort-wasm-simd-threaded\.(mjs|wasm)$/.test(n)))await copyFile('node_modules/onnxruntime-web/dist/'+f,'dist/'+f);
async function download(path){
 for(let attempt=1;attempt<=3;attempt++){
 try {
 const r=await fetch(url+path,{signal:AbortSignal.timeout(90000)});
 if(!r.ok)throw Error('HTTP '+r.status);
 return Buffer.from(await r.arrayBuffer());
 }catch(e){if(attempt===3)throw e;}
 }
}
await writeFile('dist/vocab.json',await download('vocab.json'));
const bytes=await download('onnx/model.onnx');
if(bytes.length!==114291987)throw Error('Unexpected voice length');
for(let i=0;i<bytes.length;i+=8000000)await writeFile('dist/voice-'+i+'.bin',bytes.subarray(i,i+8000000));
console.log('verified voice file length',bytes.length);
