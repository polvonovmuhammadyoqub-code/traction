import {useState} from "react";
import {Card, CardTitle} from "@/components/ui/Card";
import {Button} from "@/components/ui/Button";
import {apiRequest} from "@/services/api";
import {useAuthStore} from "@/stores/authStore";

type Message={update:number;name:string;text:string;date:number;reserved:boolean};
export function Inbox(){
 const demo=useAuthStore(s=>s.isDemoMode);
 const [messages,list]=useState<Message[]>([]);
 const [status,show]=useState("");
 const [busy,setBusy]=useState(false);
 const [active,select]=useState<number>();
 const [draft,write]=useState("");
 async function run(message?:Message){
   if(busy||demo)return;
   const text=draft.trim();
   if(message&&(!text||message.reserved||!confirm(message.name+" ga ushbu javob yuborilsinmi?\n"+text)))return;
   setBusy(true);
   show(message?"Yuborilmoqda…":"Tekshirilmoqda…");
   try{
     if(message){
       await apiRequest("/telegram/reply",{method:"POST",body:JSON.stringify({update:message.update,text,confirmed:true})});
       list(rows=>rows.map(m=>m.update===message.update?{...m,reserved:true}:m));
       select(undefined);write("");show("Javob yuborildi.");
     }else{
       const result=await apiRequest<{messages:Message[]}>("/telegram/inbox",{method:"POST"});
       list(result.messages);
       show(result.messages.length?"Xabarlar yangilandi.":"Matnli xabarlar yo‘q.");
     }
   }catch(e){show(e instanceof Error?e.message:"Ulanish xatosi.")}
   finally{setBusy(false)}
 }
 return <Card className="space-y-3 text-sm">
  <CardTitle>Telegram · Bot xabarlari</CardTitle>
  <p>Faqat botga bevosita yuborilgan oxirgi 40 ta matn. Shaxsiy akkaunt chatlari olinmaydi.</p>
  <Button disabled={busy||demo||active!==undefined} onClick={()=>run()}>Xabarlarni tekshirish</Button>
  <p role="status">{status}</p>
  {messages.map(m=><article key={m.update} className="space-y-2 border-t border-border py-3 break-words">
    <strong>{m.name}</strong> · {new Date(m.date*1000).toLocaleString()}
    <p className="whitespace-pre-wrap">{m.text}</p>
    {m.reserved?<small>Javob tasdiqlangan. Holatini Telegramda tekshiring.</small>:
    active===m.update?<div className="space-y-2">
     <textarea className="block w-full rounded-xl bg-bg p-3" aria-label="Javob" value={draft} disabled={busy}
      maxLength={2000} onChange={e=>write(e.target.value)} />
     <Button disabled={busy||!draft.trim()} onClick={()=>run(m)}>Tasdiqlab yuborish</Button>
     <Button disabled={busy} variant="ghost" onClick={()=>{select(undefined);write("")}}>Bekor qilish</Button>
    </div>:<Button variant="secondary" disabled={busy||active!==undefined} onClick={()=>select(m.update)}>Javob yozish</Button>}
  </article>)}
 </Card>
}
