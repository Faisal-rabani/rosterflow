import { workspace } from "./workspace/routes.ts";
import { sessions } from "./workspace/password.ts";
import express from "express";
import { generateRoster } from "./scheduling/generate-roster.ts";

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use("/session", sessions);
app.use("/workspace", workspace);
const port = Number(process.env.PORT ?? 4000);
app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});
app.get("/rosters", (request, response) => {
  const { month, includeLeave } = request.query;
  if (typeof month !== "string" || !/^20\d{2}-(0[1-9]|1[0-2])$/.test(month)) {
    response.status(400).json({ error: "Choose a valid month between 2000 and 2099." });
    return;
  }
  response.json(generateRoster(month, includeLeave === "true"));
});

app.listen(port, process.env.HOST ?? "127.0.0.1", () => console.log("RosterFlow API listening on port " + port));




