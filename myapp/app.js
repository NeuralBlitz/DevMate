import express from "express";

export const app = express();
app.disable("x-powered-by");

app.get("/healthz", (_req, res) => {
  res.set("Cache-Control", "no-store");
  res.json({ status: "ok" });
});

app.get("/", (_req, res) => {
  res.json({ ok: true });
});
