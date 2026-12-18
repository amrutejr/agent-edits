export const catalog = {
  add: "clip",
  set: "id patch",
  split: "id frame",
  remove: "id",
  key: "id property frame value easing",
};
export const bounds = {
  x: [-960, 1920],
  y: [-540, 1080],
  opacity: [0, 100],
  size: [1, 2000],
  volume: [0, 1],
};
export function sample(c, p, f) {
  let a = c.keys[p] || [],
    t = f - c.start;
  if (!a.length) return c[p];
  if (t <= a[0].frame) return a[0].value;
  for (let [i, b] of a.entries())
    if (t <= b.frame) {
      let l = a[i - 1],
        u = (t - l.frame) / (b.frame - l.frame);
      return (
        l.value +
        (b.value - l.value) * (b.easing === "smooth" ? u * u * (3 - 2 * u) : u)
      );
    }
  return a.at(-1).value;
}
function check(ok) {
  if (!ok)
    throw Error("Invalid edit, unknown animation or source outside range");
}
const uint = (n) => Number.isSafeInteger(n) && n >= 0 && n <= 108000;
const valid = (p, v) =>
  Object.hasOwn(bounds, p) &&
  Number.isFinite(v) &&
  v >= bounds[p][0] &&
  v <= bounds[p][1];
export function plan(state, ops, media = []) {
  let list = structuredClone(state);
  for (let op of ops) {
    check(Object.hasOwn(catalog, op.type));
    let c = list.find((x) => x.id === op.id);
    if (op.type === "add") {
      c = {
        start: 0,
        in: 0,
        length: 150,
        track: 0,
        x: 80,
        y: 400,
        size: 64,
        color: "#ffffff",
        font: "Georgia",
        opacity: 100,
        volume: 1,
        keys: {},
        text: "Title",
        ...structuredClone(op.clip),
      };
      check(!list.some((x) => x.id === c.id));
      list.push(c);
    } else {
      check(c);
      if (op.type === "remove") {
        list.splice(list.indexOf(c), 1);
        continue;
      }
      if (op.type === "set") {
        check(
          Object.keys(op.patch).every((p) =>
            [
              "start",
              "in",
              "length",
              "track",
              "text",
              "color",
              "font",
              ...Object.keys(bounds),
            ].includes(p),
          ),
        );
        Object.assign(c, op.patch);
      }
      if (op.type === "key") {
        check(Object.hasOwn(bounds, op.property));
        let a = (c.keys[op.property] ??= []);
        c.keys[op.property] = a
          .filter((k) => k.frame !== op.frame)
          .concat({ frame: op.frame, value: op.value, easing: op.easing })
          .sort((a, b) => a.frame - b.frame);
      }
      if (op.type === "split") {
        let d = op.frame - c.start;
        check(uint(d) && d > 0 && d < c.length && !Object.keys(c.keys).length);
        list.push({
          ...structuredClone(c),
          id: crypto.randomUUID(),
          start: op.frame,
          in: c.in + d,
          length: c.length - d,
        });
        c.length = d;
      }
    }
    check(
      Object.keys(c).every((p) =>
        "id kind start in length track x y size color font opacity volume keys text source"
          .split(" ")
          .includes(p),
      ),
    );
    check(
      typeof c.id === "string" &&
        /^[\w-]+$/.test(c.id) &&
        ["landscape", "text", "box", "media"].includes(c.kind) &&
        typeof c.text === "string" &&
        typeof c.font === "string" &&
        /^#[a-f0-9]{6}$/i.test(c.color),
    );
    check(
      uint(c.start) &&
        uint(c.in) &&
        uint(c.length) &&
        c.length &&
        uint(c.track) &&
        c.track < 4,
    );
    if (c.kind === "media")
      check(
        media.some((m) => m.id === c.source && m.frames >= c.in + c.length),
      );
    for (let p in bounds) check(valid(p, c[p]));
    check(c.keys && c.keys.constructor === Object);
    for (let [p, a] of Object.entries(c.keys))
      check(
        Object.hasOwn(bounds, p) &&
          Array.isArray(a) &&
          a.every(
            (k, i) =>
              uint(k.frame) &&
              (!i || k.frame > a[i - 1].frame) &&
              valid(p, k.value) &&
              ["linear", "smooth"].includes(k.easing) &&
              Object.keys(k).length === 3,
          ),
      );
  }
  return list;
}
