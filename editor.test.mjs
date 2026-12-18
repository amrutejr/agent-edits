import test from "node:test";
import assert from "node:assert/strict";
import { plan, sample } from "./model.mjs";
import { generate } from "./server.mjs";
import { recipes } from "./recipes.mjs";
const media = [{ id: "m", frames: 390 }],
  clip = { id: "take", kind: "media", source: "m", in: 90, length: 300 };
const base = plan([], [{ type: "add", clip }], media);
test("exclusive end and linked split", () => {
  let pair = plan(base, [{ type: "split", id: "take", frame: 155 }], media);
  assert.deepEqual(
    pair.map((c) => [c.start, c.in, c.length]),
    [
      [0, 90, 155],
      [155, 245, 145],
    ],
  );
  assert.throws(() =>
    plan(base, [{ type: "set", id: "take", patch: { length: 301 } }], media),
  );
});
test("local fade survives retime and type change", () => {
  let ops = recipes({ frame: 30, clips: [], media })[0][2],
    id = ops[0].clip.id;
  let [c] = plan(
    [],
    ops.concat([
      { type: "set", id, patch: { start: 45 } },
      { type: "set", id, patch: { font: "Georgia" } },
    ]),
  );
  assert.deepEqual(
    [57, 51, 45, 44].map((f) => sample(c, "opacity", f)),
    [100, 50, 0, 0],
  );
});
test("reject partial animation atomically", () => {
  assert.throws(() =>
    plan(
      base,
      [
        { type: "remove", id: "take" },
        { type: "add", clip: { ...clip, keys: { unknown: [] } } },
      ],
      media,
    ),
  );
  assert.equal(base.length, 1);
});
test("all recipes validate with suitable footage", () => {
  for (let [, , ops] of recipes({
    frame: 100,
    selection: "take",
    clips: base,
    media,
  }))
    plan(base, ops, media);
});
test("image API mock and missing key", async () => {
  await assert.rejects(generate("forest", ""));
  let bytes = await generate("forest", "mock", async (url, options) => {
    assert.equal(JSON.parse(options.body).prompt, "forest");
    assert.equal(options.headers.Authorization, "Bearer mock");
    return Response.json({ data: [{ b64_json: "YWJj" }] });
  });
  assert.equal(bytes.toString(), "abc");
});
