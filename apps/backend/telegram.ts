import type { Request } from "express";
import { z } from "zod";
import { check, Fault, type Tx, audit } from "./domain";
import { telegramReply } from "../../packages/shared/telegram";

const entry = z.object({
  update: z.int(), chat: z.int().positive(), message: z.int().positive(),
  name: z.string(), text: z.string(), date: z.int(), reserved: z.boolean(),
});
const box = z.object({ offset: z.int(), messages: z.array(entry) });
const update = z.object({
  update_id: z.int(),
  message: z.object({
    message_id: z.int().positive(), date: z.int(),
    chat: z.object({ type: z.literal("private"), id: z.int().positive() }),
    from: z.object({ first_name: z.string(), is_bot: z.literal(false) }),
    text: z.string().max(4096),
  }).optional().catch(undefined),
});
async function call(token: string, action: "getUpdates" | "sendMessage", body: object) {
  try {
    const r = await fetch("https://api.telegram.org/bot" + token + "/" + action, {
      method:"POST", redirect:"error", headers:{"Content-Type":"application/json"},
      body:JSON.stringify(body), signal:AbortSignal.timeout(8000),
    });
    if (!r.ok) throw Error();
    const json = await r.json();
    if (json.ok !== true) throw Error();
    return json.result;
  } catch {
    throw new Fault(502, action === "getUpdates"
      ? "Botga ulanib bo‘lmadi. Token va boshqa ulanishlarni tekshiring."
      : "Yetkazilganini tasdiqlab bo‘lmadi. Telegramni tekshiring.");
  }
}
async function mailbox(t: Tx, userId: string) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const email = process.env.TELEGRAM_OWNER_EMAIL?.trim().toLowerCase();
  check(token && email && process.env.SINGLE_USER !== "false", 503, "Bot sozlanmagan.");
  check(await t.user.findFirst({where:{id:userId,email}, select:{id:true}}),403,"Kirish rad etildi.");
  const kind = "telegram:" + token.split(":")[0];
  check(/^telegram:\d+$/.test(kind) && /^\d+:[\w-]+$/.test(token),503,"Bot sozlanmagan.");
  const row = await t.recordItem.findFirst({where:{userId,kind}});
  const data=box.parse(row?.data ?? {offset:0,messages:[]});
  const save=async()=>{
    if(row) await t.recordItem.update({where:{userId,id:row.id},data:{data}});
    else await t.recordItem.create({data:{userId,kind,data}});
  };
  return {token,data,save};
}
export async function syncInbox(t:Tx,userId:string){
  const {token,data,save}=await mailbox(t,userId);
  const batch=z.array(update).parse(await call(token,"getUpdates",{
    offset:data.offset,limit:40,timeout:0,allowed_updates:["message"],
  }));
  for(const u of batch){
    if(u.update_id<data.offset)continue;
    data.offset=u.update_id+1;
    const m=u.message;
    if(!m)continue;
    data.messages.unshift({update:u.update_id,chat:m.chat.id,message:m.message_id,
      name:m.from.first_name,text:m.text,date:m.date,reserved:false});
  }
  data.messages=data.messages.slice(0,40);
  if(batch.length)await save();
  return {messages:data.messages.map(({update,name,text,date,reserved})=>({update,name,text,date,reserved}))};
}
// Reserve under the owner's lock before the external request. Never replay an uncertain send.
export async function reserveReply(t:Tx,userId:string,r:Request){
  const body=telegramReply.parse(r.body);
  const {token,data,save}=await mailbox(t,userId);
  const m=data.messages.find(x=>x.update===body.update);
  check(m&&!m.reserved,409,"Xabar topilmadi yoki javob allaqachon tasdiqlangan.");
  m.reserved=true;
  await save();
  await audit(t,userId,"telegram.confirm",String(m.update));
  return async()=>{
    await call(token,"sendMessage",{chat_id:m.chat,text:body.text,
      reply_parameters:{message_id:m.message},link_preview_options:{is_disabled:true}});
    return {sent:true};
  };
}
