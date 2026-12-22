import { app } from "./app";
import { tick } from "./automation";
import { daily } from "./daily";
import { db } from "./domain";
import { ensureOwner } from "./owner";

async function start() {
  await ensureOwner(process.env.OWNER_EMAIL, process.env.OWNER_PASSWORD);
  delete process.env.OWNER_PASSWORD;
  const server = app.listen(
    Number(process.env.PORT || 3000),
    process.env.HOST || "127.0.0.1",
    () => console.log("NEXORA listening"),
  );
  const timer = setInterval(
    () => {
      tick().catch(() => console.error("Automation failed"));
      daily().catch(() => console.error("Daily report failed"));
    },
    60000,
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.on(signal, () => {
      clearInterval(timer);
      server.close(() => void db.$disconnect());
    });
}

start().catch(async () => {
  console.error("Startup failed. Check database and owner configuration.");
  process.exitCode = 1;
  await db.$disconnect();
});
