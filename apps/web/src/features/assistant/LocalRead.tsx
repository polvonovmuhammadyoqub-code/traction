import { useEffect, useRef, useState } from "react";
import { Volume2, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";

let voice: Worker | undefined;
let context: AudioContext | undefined;
let accepted = false;
export function LocalRead({text}:{text:string}) {
  const [status,setStatus]=useState("");
  const cancel=useRef<(() => void) | null>(null);
  useEffect(()=>{
    const stop=()=>cancel.current?.();
    const hide=()=>{if(document.hidden)stop()};
    window.addEventListener("nexora:stop-read",stop);
    document.addEventListener("visibilitychange",hide);
    return ()=>{
      stop();
      window.removeEventListener("nexora:stop-read",stop);
      document.removeEventListener("visibilitychange",hide);
    };
  },[text]);
  async function read(){
    if(cancel.current){cancel.current();return}
    if(!accepted && !confirm("O‘zbekcha ovoz birinchi safar taxminan 126 MB yuklaydi. Matn shu qurilmada o‘qiladi. Davom etilsinmi?"))return;
    accepted=true;
    window.dispatchEvent(new Event("nexora:stop-read"));
    let playing:AudioBufferSourceNode|undefined;
    let loading=true;
    const stop=()=>{
      if(cancel.current!==stop)return;
      cancel.current=null;
      clearTimeout(timer);
      if(loading){voice?.terminate();voice=undefined}
      if(playing){playing.onended=null;playing.stop()}
      setStatus("");
    };
    const fail=()=>{
      if(cancel.current!==stop)return;
      stop();
      toast.error("Ovoz tayyorlanmadi. Ulanishni tekshirib qayta urining.");
    };
    const timer=setTimeout(fail,180000);
    cancel.current=stop;
    setStatus("Tayyorlanmoqda");
    try{
      const ctx=context??=new AudioContext();
      await ctx.resume();
      if(cancel.current!==stop)return;
      const worker=voice??=new Worker("/ovoz/worker.mjs",{type:"module"});
      const parts:Float32Array[]=[];
      worker.onerror=fail;
      worker.onmessage=({data})=>{
        if(cancel.current!==stop)return;
        if(data.failed||data.invalid)return fail();
        if(data.progress)setStatus(Math.round(100*data.progress)+"%");
        if(data.audio){parts.push(data.audio);setStatus(data.index+" / "+data.total)}
        if(!data.done)return;
        try{
          clearTimeout(timer);
          loading=false;
          worker.onmessage=null;
          worker.onerror=null;
          const buffer=ctx.createBuffer(1,parts.reduce((n,x)=>n+x.length+3600,0),16000);
          let at=0;
          for(const part of parts){buffer.getChannelData(0).set(part,at);at+=part.length+3600}
          playing=ctx.createBufferSource();
          playing.buffer=buffer;
          playing.connect(ctx.destination);
          playing.onended=()=>{playing=undefined;stop()};
          playing.start();
          setStatus("To‘xtatish");
        }catch{fail()}
      };
      worker.postMessage(text.slice(0,420));
    }catch{fail()}
  }
  return <Button type="button" size="sm" variant="ghost" onClick={read}>
    {status?<Square size={14}/>:<Volume2 size={14}/>}
    {status||(text.length>420?"Boshini tinglash":"Tinglash")}
  </Button>
}
