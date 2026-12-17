import * as ort from 'onnxruntime-web/wasm'
const root='https://huggingface.co/davron112/mms-tts-uzb-cyrl-onnx/resolve/6c407c05fa87c2e2783acf684227cec4966c63fd/'
const vocab=await (await fetch(root+'vocab.json')).json()
console.log('model data',JSON.stringify(vocab))
ort.env.wasm.numThreads=1
for(const name of ['model_fp16','model']){
try{
const r=await fetch(root+'onnx/'+name+'.onnx')
console.log('model data',name,r.status,r.headers.get('content-length'))
if(!r.ok)continue
const m=await ort.InferenceSession.create(new Uint8Array(await r.arrayBuffer()))
console.log('model data',JSON.stringify(m.inputMetadata),JSON.stringify(m.outputMetadata))
const ids=[0,...[...'салом бугун ҳаво яхши'].flatMap(x=>[vocab[x]??1,0])]
const t=await m.run(Object.fromEntries(m.inputNames.map(n=>[n,new ort.Tensor('int64',BigInt64Array.from(n==='input_ids'?ids:ids.map(()=>1),BigInt),[1,ids.length])])))
for(let [k,v] of Object.entries(t))console.log('verified',k,v.dims, v.data.slice(0,30).some(x=>x!==0),v.data.every(Number.isFinite))
}catch(e){console.log('model data',String(e).slice(0,400))}
}