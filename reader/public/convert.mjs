const units = ['nol','bir','ikki','uch','to‘rt','besh','olti','yetti','sakkiz','to‘qqiz'];
const tens = ['','o‘n','yigirma','o‘ttiz','qirq','ellik','oltmish','yetmish','sakson','to‘qson'];
function number(n) {
  if(n<10) return units[n];
  if(n<100) return tens[Math.floor(n/10)] + (n%10?' '+units[n%10]:'');
  for(const [base,name] of [[1000000,'million'],[1000,'ming'],[100,'yuz']]){
    if(n>=base) return number(Math.floor(n/base))+' '+name+(n%base?' '+number(n%base):'');
  }
}
const letters = Object.fromEntries([... 'abcdefghijklmnopqrstuvwxyz'].map((c,i)=>[c,'абкдефгҳижклмнопқрстуввхйз'[i]]));
export function convert(raw){
  return raw.toLowerCase().normalize('NFC')
    .replace(/\d+/g, s=>s.length>9||s.startsWith('0')?[...s].map(x=>units[+x]).join(' '):number(+s))
    .replace(/[’‘ʻʼ`´ʽ]/g,"'")
    .replace(/o'/g,'ў').replace(/g'/g,'ғ').replace(/sh/g,'ш').replace(/ch/g,'ч')
    .replace(/ye/g,'е').replace(/yo(?!')/g,'ё').replace(/ya/g,'я').replace(/yu/g,'ю')
    .replace(/(^|[\sаоуўaeiou])e/g,'$1э').replace(/'/g,'ъ')
    .replace(/[a-z]/g, c=>letters[c]).replace(/[ \t]+/g,' ').trim();
}
export function chunks(raw,vocab){
  const lines=[];
  for (let part of convert(raw).split(/[.!?;:,\n…]+/)){
    let line='';
    for(let word of part.replace(/./gu,c=>Object.hasOwn(vocab,c)?c:' ').split(/\s+/).filter(Boolean)){
      if(line && line.length+1+word.length>82){lines.push(line);line=''}
      while(word.length>82){lines.push(word.slice(0,82));word=word.slice(82)}
      line+=(line?' ':'')+word;
    }
    if(line) lines.push(line);
  }
  return lines;
}
