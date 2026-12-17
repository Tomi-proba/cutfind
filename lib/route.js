// Shared wrapper used by Vercel functions and the local server.
import { handlers } from "./handlers.js";

export function route(name) {
  return async function handler(req, res) {
    if (req.method !== "POST") return send(res, 405, { error: "POST only" });
    try {
      const body = typeof req.body === "object" && req.body ? req.body : JSON.parse(req.body || "{}");
      send(res, 200, await handlers[name](body));
    } catch (e) {
      console.error(`[${name}]`, e.message);
      send(res, e.status || 500, { error: e.message || "Server error" });
    }
  };
}

function send(res, status, obj) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(obj));
}
