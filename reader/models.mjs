// Check published Uzbek voice files and licenses before choosing a build.
await Promise.all(['mms-tts-uz','uzbek-tts','uzbek-vits','piper-uz','uzbek-onnx'].map(async q=>{
 const r=await fetch('https://huggingface.co/api/models?search='+q+'&limit=30&full=true');
 if (!r.ok) {console.log('Voice catalog', r.status);return}
 for (const m of await r.json()) {
 const files=m.siblings.map(f=>f.rfilename).filter(s=>/onnx$|vocab.json|tokens.txt/.test(s));
 if(files.length||q.startsWith('mms')) console.log('Voice catalog', m.id,m.sha,m.tags.find(t=>t.startsWith('license:')),files.join(' ').slice(0,150));
 }
}))
