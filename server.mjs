import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
export async function generate(prompt, key, send = fetch) {
  if (!key) throw Error("Set OPENAI_API_KEY and restart");
  let r = await send("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + key,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_IMAGE_MODEL || "gpt-image-2",
      prompt,
      n: 1,
      size: "1536x1024",
    }),
  });
  if (!r.ok) throw Error("Image API HTTP " + r.status);
  return Buffer.from((await r.json()).data[0].b64_json, "base64");
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  createServer(async (req, res) => {
    res.setHeader("X-Frame-Options", "DENY");
    try {
      if (!["localhost:4173", "127.0.0.1:4173"].includes(req.headers.host))
        throw Error();
      if (
        req.method === "POST" &&
        req.url === "/generate" &&
        req.headers.origin === "http://" + req.headers.host &&
        req.headers["content-type"] === "text/plain"
      ) {
        let prompt = "";
        req.setEncoding("utf8");
        for await (let part of req) {
          prompt += part;
          if (prompt.length > 4000) throw Error();
        }
        let data = await generate(prompt, process.env.OPENAI_API_KEY);
        res.writeHead(200, { "Content-Type": "image/png" });
        return res.end(data);
      }
      if (!["/", "/app.mjs", "/model.mjs", "/recipes.mjs"].includes(req.url))
        throw Error();
      res.setHeader(
        "Content-Type",
        req.url === "/" ? "text/html" : "text/javascript",
      );
      res.end(
        await readFile(
          new URL(
            "." + (req.url === "/" ? "/index.html" : req.url),
            import.meta.url,
          ),
        ),
      );
    } catch (e) {
      res.writeHead(400, { "Content-Type": "text/plain" });
      res.end(
        /^(Set OPENAI|Image API)/.test(e.message)
          ? e.message
          : "Request failed",
      );
    }
  }).listen(4173, "127.0.0.1");
