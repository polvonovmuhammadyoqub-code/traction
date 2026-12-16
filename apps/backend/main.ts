import { app } from "./app";
import { tick } from "./automation";
import { db } from "./domain";
const server = app.listen(
  Number(process.env.PORT || 3000),
  process.env.HOST || "127.0.0.1",
  () => console.log("NEXORA listening"),
);
const timer = setInterval(
  () => tick().catch(() => console.error("Automation failed")),
  60000,
);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    clearInterval(timer);
    server.close(() => void db.$disconnect());
  });
