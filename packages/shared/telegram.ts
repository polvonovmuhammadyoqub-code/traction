import {z} from "zod";
export const telegramReply=z.strictObject({
  update:z.int().nonnegative(), text:z.string().trim().min(1).max(2000), confirmed:z.literal(true),
});
