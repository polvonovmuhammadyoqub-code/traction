import {chromium,webkit} from 'playwright';
import assert from 'node:assert/strict';
import {convert} from './public/convert.mjs';
assert.equal(convert("O‘zbekcha g‘alaba 15"),'ўзбекча ғалаба ўн беш');
const live=process.env.READER_LIVE==='1';
for(const engine of [chromium,webkit]){
const browser=await engine.launch();
try{
const p=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
p.on('console',m=>console.log('smoke',m.text().slice(0,190)));
p.on('pageerror',e=>console.log('smoke',e.message));
p.on('requestfailed', r=>console.log('smoke request failed', new URL(r.url()).pathname.slice(0,70)));
await p.goto(live?'https://nexora-ovoz.onrender.com/':'http://localhost:8080');
await p.tap('#mode');
await p.waitForSelector('#new');
await p.tap('#new');
await p.fill('#title','Kitob o‘qish');
await p.tap('#task button');
await p.reload();
await p.waitForSelector('#items li');
assert.equal(await p.textContent('#items li'),'Kitob o‘qish');
await p.tap('#plan');
assert.match(await p.inputValue('#words'),/Kitob/);
await p.waitForFunction(()=>document.querySelector('#save').href||document.querySelector('#status').textContent.includes('tayyorlanmadi'),null,{timeout:90000});
console.log('smoke',await p.textContent('#status'));
if(!(await p.locator('#save').isVisible())){process.exitCode=1;continue}
const size=await p.evaluate(async()=>{const b=await(await fetch(document.querySelector('#save').href)).arrayBuffer();const samples=new Int16Array(b,44);return samples.filter(n=>Math.abs(n)>200).length});
assert(size>4000);
assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth));
await p.tap('#play');

console.log('verified',live?'public':'local',engine.name(),size);
}finally{await browser.close()}
}