import { plan, sample, catalog, bounds } from "./model.mjs";
const $ = (s) => document.querySelector(s),
  on = (id, fn) =>
    ($("#" + id).onclick = () => {
      try {
        fn();
      } catch (e) {
        note(e.message);
      }
    }),
  note = (t) => ($("#msg").textContent = t),
  uid = () => crypto.randomUUID();
let clips = [],
  revision = 0,
  id = "headline",
  f = 0,
  z = 3,
  running = false,
  busy = false,
  history = [],
  future = [],
  requests = new Map(),
  media = [],
  sources = new Map(),
  players = new Map(),
  ctx,
  mix;
const canvas = $("canvas"),
  g = canvas.getContext("2d"),
  end = () => Math.max(1, ...clips.map((c) => c.start + c.length)),
  selected = () => clips.find((c) => c.id === id),
  add = (clip) => ({ type: "add", clip }),
  set = (patch) => ({ type: "set", id, patch });
function pause() {
  running = false;
  for (let p of players.values()) p.pause();
  $("#play").textContent = "▶";
}
function commit(next) {
  if (busy) throw Error("Export active");
  pause();
  clips = next;
  revision++;
  note("");
  draw();
}
function apply(ops, rev, key) {
  if (typeof key !== "string" || !key) throw Error("Missing request key");
  let sig = JSON.stringify([ops, rev]),
    old = requests.get(key);
  if (old) {
    if (old.sig !== sig) throw Error("Key reused");
    return old.rev;
  }
  if (rev !== revision || busy)
    throw Error("Revision conflict or export active");
  let next = plan(clips, structuredClone(ops), media);
  history.push(clips);
  future = [];
  commit(next);
  requests.set(key, { sig, rev: revision });
  return revision;
}
const edit = (...ops) => apply(ops, revision, uid());
function undo(rev, from = history, to = future) {
  if (busy || rev !== revision || !from.length)
    throw Error("No matching revision");
  to.push(clips);
  commit(from.pop());
  return revision;
}
on("undo", () => undo(revision));
on("redo", () => undo(revision, future, history));
function landscape(t) {
  let gradient = g.createLinearGradient(0, 0, 0, 400);
  for (let [n, c] of [
    [0, "#434575"],
    [0.42, "#d47985"],
    [0.8, "#ffbd78"],
    [1, "#ffdfa0"],
  ])
    gradient.addColorStop(n, c);
  g.fillStyle = gradient;
  g.fillRect(0, 0, 960, 540);
  g.fillStyle = "#ffedb4";
  g.beginPath();
  g.arc(677, 208 - t * 0.035, 85, 0, 7);
  g.fill();
  ["#bd626e", "#944f67", "#633c59", "#382c49", "#171c32"].forEach(
    (color, j) => {
      g.fillStyle = color;
      g.beginPath();
      g.moveTo(0, 540);
      for (let x = 0; x <= 960; x++) {
        let a = x + t * (j + 1) * 0.02 + 310 * j;
        g.lineTo(
          x,
          258 +
            j * 54 +
            52 * Math.sin(a * 0.009) +
            18 * Math.cos(a * 0.032) +
            6 * Math.sin(a * 0.113) +
            3 * Math.cos(a * 0.34) +
            Math.sin(a * 1.6),
        );
      }
      g.lineTo(960, 540);
      g.fill();
    },
  );
}
function paint() {
  g.fillStyle = "#08090b";
  g.fillRect(0, 0, 960, 540);
  for (let c of [...clips].sort((a, b) => b.track - a.track)) {
    let t = f - c.start,
      p = players.get(c.id);
    if (t < 0 || t >= c.length) {
      p?.pause();
      continue;
    }
    let v = (k) => sample(c, k, f),
      x = v("x"),
      y = v("y"),
      s = v("size");
    g.save();
    g.globalAlpha = v("opacity") / 100;
    g.fillStyle = c.color;
    if (c.kind === "landscape") landscape(t + c.in);
    if (c.kind === "text") {
      g.font = s + "px " + c.font;
      g.fillText(c.text, x, y);
    }
    if (c.kind === "box") g.fillRect(x, y, s, s / 5);
    if (c.kind === "media") {
      let m = sources.get(c.source);
      if (m instanceof Image) p = m;
      else {
        if (!p) {
          p = m.cloneNode();
          players.set(c.id, p);
          p.onseeked = () => {
            if (!running) paint();
          };
          p.onloadeddata = () => paint();
          let node = ctx.createMediaElementSource(p);
          node.connect(ctx.destination);
          node.connect(mix);
        }
        let time = (t + c.in) / 30;
        if (Math.abs(p.currentTime - time) > (running ? 0.12 : 0.001))
          p.currentTime = time;
        p.volume = v("volume");
        if (running && p.paused && !p.ended)
          p.play().catch((e) => note(e.message));
      }
      let w = p.videoWidth || p.width,
        h = p.videoHeight || p.height;
      if (w && h) {
        let scale = (Math.min(960 / w, 540 / h) * s) / 100;
        g.drawImage(
          p,
          x - (w * scale) / 2,
          y - (h * scale) / 2,
          w * scale,
          h * scale,
        );
      }
    }
    g.restore();
  }
  $("time").textContent =
    String(Math.floor(f / 30)).padStart(2, "0") +
    ":" +
    String(f % 30).padStart(2, "0") +
    " · " +
    f +
    "f";
  $("#head").style.left = 60 + z * f + "px";
}
function seek(frame) {
  if (busy || !Number.isInteger(frame) || frame < 0 || frame > 216000)
    throw Error("Invalid seek or busy");
  pause();
  f = frame;
  draw();
}
function draw() {
  $("#status").textContent = "Local　·　rev " + revision;
  let grid = $("#grid"),
    n = Math.max(
      end() + 60,
      f + 30,
      Math.ceil((grid.parentElement.clientWidth - 60) / z),
    );
  grid.style.width = 60 + n * z + "px";
  grid.innerHTML =
    '<div style="height:28px"></div>' +
    [1, 2, 3, 4].map((i) => "<div class=row>L" + i + "</div>").join("") +
    '<div id=head style="z-index:2"></div>';
  for (let i = 0; i < n; i += 30 * Math.ceil(55 / (30 * z))) {
    let el = document.createElement("small");
    el.textContent = i / 30 + "s";
    el.style.left = 60 + i * z + "px";
    grid.append(el);
  }
  for (let c of clips) {
    let b = document.createElement("button");
    b.className = "clip " + c.kind + (id === c.id ? " active" : "");
    b.textContent = c.text + "　" + c.length + "f";
    b.style.cssText =
      "left:" +
      (60 + c.start * z) +
      "px;top:" +
      (32 + c.track * 46) +
      "px;width:" +
      c.length * z +
      "px;padding:0 4px";
    grid.append(b);
    b.onpointerdown = (e) => {
      e.stopPropagation();
      if (busy) return;
      pause();
      id = c.id;
      b.setPointerCapture(e.pointerId);
      let start = c.start,
        track = c.track;
      b.onpointermove = (a) => {
        start = Math.max(0, c.start + Math.round((a.clientX - e.clientX) / z));
        track = Math.max(
          0,
          Math.min(3, c.track + Math.round((a.clientY - e.clientY) / 46)),
        );
        b.style.left = 60 + start * z + "px";
        b.style.top = 32 + 46 * track + "px";
      };
      b.onpointerup = () => {
        if (start !== c.start || track !== c.track) edit(set({ start, track }));
        else draw();
      };
    };
  }
  let panel = $("#props"),
    c = selected();
  panel.innerHTML = "<h3>Inspector</h3>";
  if (c) {
    function field(k, name = k, options) {
      let l = document.createElement("label"),
        el = document.createElement(options ? "select" : "input");
      l.textContent = name;
      if (options) for (let o of options) el.add(new Option(o, o));
      else
        el.type =
          k === "color"
            ? "color"
            : typeof c[k] === "number"
              ? "number"
              : "text";
      let animated = c.keys[k],
        value = animated ? sample(c, k, f) : c[k];
      el.value = typeof value === "number" ? +value.toFixed(3) : value;
      el.dataset.field = k;
      let key = () =>
        edit({
          type: "key",
          id,
          property: k,
          frame: f - c.start,
          value: +el.value,
          easing: "linear",
        });
      el.onchange = () => {
        try {
          if (animated) key();
          else
            edit(
              set({ [k]: typeof value === "number" ? +el.value : el.value }),
            );
        } catch (e) {
          draw();
          note(e.message);
        }
      };
      l.append(el);
      if (Object.hasOwn(bounds, k)) {
        let b = document.createElement("button");
        b.textContent = animated?.some((a) => a.frame === f - c.start)
          ? "◆"
          : "◇";
        b.title = "Set local keyframe";
        b.onclick = () => {
          try {
            key();
          } catch (e) {
            note(e.message);
          }
        };
        l.append(b);
      }
      panel.append(l);
    }
    field("text", c.kind === "text" ? "Text" : "Name");
    if (c.kind === "text")
      field(
        "font",
        "Typeface",
        [
          "Georgia",
          "Arial",
          "Courier New",
          "Verdana",
          "Times New Roman",
          c.font,
        ].filter((a, i, b) => b.indexOf(a) === i),
      );
    if (["text", "box"].includes(c.kind)) field("color", "Fill");
    field("start", "Start (f)");
    field("length", "Length (f)");
    field("in", "Source (f)");
    if (c.kind !== "landscape") {
      field("x", "X");
      field("y", "Y");
      field("size", c.kind === "media" ? "Scale %" : "Size");
    }
    field("opacity", "Alpha %");
    if (c.kind === "media") field("volume", "Volume");
    for (let [p, a] of Object.entries(c.keys))
      for (let k of a) {
        let b = document.createElement("button");
        b.textContent = p + " +" + k.frame;
        b.onclick = () => seek(c.start + k.frame);
        panel.append(b);
      }
  } else panel.append("Select a timeline clip");
  paint();
}
$("#grid").onpointerdown = (e) =>
  seek(
    Math.max(
      0,
      Math.round(
        (e.clientX - $("#grid").getBoundingClientRect().left - 60) / z,
      ),
    ),
  );
on("plus", () => {
  z = Math.min(12, z * 2);
  draw();
});
on("minus", () => {
  z = Math.max(0.125, z / 2);
  draw();
});
on("home", () => seek(0));
on("back", () => seek(Math.max(0, f - 1)));
on("next", () => seek(f + 1));
on("split", () => edit({ type: "split", id, frame: f }));
on("remove", () => edit({ type: "remove", id }));
on("clear", () => {
  if (confirm("Clear timeline? Media stays available.")) {
    edit(...clips.map(({ id }) => ({ type: "remove", id })));
    seek(0);
  }
});
function insert(kind, opts = {}) {
  id = uid();
  edit(
    add({
      id,
      kind,
      start: f,
      track: kind === "text" ? 0 : kind === "box" ? 1 : 3,
      text: kind === "text" ? "Your title" : kind,
      ...opts,
    }),
  );
}
on("title", () => insert("text"));
on("box", () => insert("box", { size: 300, color: "#97ffcc" }));
on("scene", () => insert("landscape"));
function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    mix = ctx.createMediaStreamDestination();
  }
  return ctx.resume();
}
on("pick", () => $("#file").click());
$("#file").onchange = async (e) => {
  await audio();
  for (let file of e.target.files) {
    let m = document.createElement(
      file.type.startsWith("image")
        ? "img"
        : file.type.startsWith("audio")
          ? "audio"
          : "video",
    );
    m.onerror = () => note("Unsupported media");
    m.onload = m.onloadedmetadata = () => {
      let source = uid(),
        frames = m instanceof Image ? 108000 : Math.floor(m.duration * 30);
      sources.set(source, m);
      media.push({ id: source, name: file.name, frames, type: file.type });
      let b = document.createElement("button");
      b.textContent = "+ " + file.name;
      b.onclick = () =>
        insert("media", {
          source,
          text: file.name,
          length: m instanceof Image ? 150 : frames,
          x: 480,
          y: 270,
          size: 100,
          track: m instanceof Audio ? 2 : 3,
        });
      $("#bin").append(b);
    };
    m.src = URL.createObjectURL(file);
  }
  e.target.value = "";
};
function download(url, name) {
  let a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}
on("png", () => download(canvas.toDataURL(), "frame-" + f + ".png"));
function play(stop = end(), rec) {
  running = true;
  $("#play").textContent = "Ⅱ";
  let start = performance.now(),
    base = f;
  function tick() {
    if (!running) return;
    f = base + Math.floor((performance.now() - start) * 0.03);
    if (f >= stop) {
      f = stop - 1;
      pause();
      rec?.stop();
      draw();
      return;
    }
    paint();
    requestAnimationFrame(tick);
  }
  tick();
}
on("play", () => {
  if (busy) return;
  audio();
  if (running) {
    pause();
    draw();
  } else {
    if (f >= end() - 1) f = 0;
    play();
  }
});
on("output", async () => {
  if (busy) return;
  try {
    await audio();
    seek(0);
    busy = true;
    note("Preparing export…");
    await new Promise((r) => setTimeout(r, 350));
    let stream = canvas.captureStream(30);
    stream.addTrack(mix.stream.getAudioTracks()[0]);
    let rec = new MediaRecorder(stream, { mimeType: "video/webm" }),
      chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onstop = () => {
      download(
        URL.createObjectURL(new Blob(chunks, { type: "video/webm" })),
        "agent-edits.webm",
      );
      busy = false;
      note("Exported WebM");
    };
    rec.start();
    note("Recording in real time • keep tab visible");
    play(end(), rec);
  } catch (e) {
    busy = false;
    note(e.message);
  }
});
window.onkeydown = (e) => {
  if (e.target === document.body && e.code === "Space") {
    e.preventDefault();
    $("#play").click();
  }
};
const inspect = () =>
  structuredClone({ revision, fps: 30, frame: f, selection: id, clips, media });
window.agentEdits = {
  inspect,
  plan: (ops) => plan(clips, ops, media),
  apply,
  undo: (rev) => undo(rev),
  seek,
  catalog: structuredClone(catalog),
};
let dialog = $("dialog"),
  input = $("textarea"),
  rev;
on("agent", () => {
  rev = revision;
  $("#recipes").selectedIndex = 0;
  $("#tip").textContent = "";
  input.value = JSON.stringify([set({ opacity: 85 })], null, 2);
  $("pre").textContent = "Revision " + rev;
  dialog.showModal();
});
on("close", () => dialog.close());
for (let action of ["review", "apply"])
  on(action, () => {
    try {
      let ops = JSON.parse(input.value);
      if (action === "review")
        $("pre").textContent = JSON.stringify(plan(clips, ops, media), null, 2);
      else {
        apply(ops, rev, uid());
        dialog.close();
      }
    } catch (e) {
      $("pre").textContent = e.message;
    }
  });
clips = plan(
  [],
  [
    add({
      kind: "landscape",
      text: "Alpine dusk",
      id: "sky",
      track: 3,
      length: 300,
    }),
    add({
      kind: "text",
      text: "Afterglow",
      id,
      track: 0,
      length: 240,
      x: 65,
      y: 412,
      size: 108,
      keys: {
        opacity: [
          { frame: 0, value: 100, easing: "linear" },
          { frame: 239, value: 0, easing: "smooth" },
        ],
      },
    }),
    add({
      kind: "text",
      text: "A   F I E L D   J O U R N A L     /     0 1",
      font: "Arial",
      size: 16,
      x: 74,
      y: 466,
      id: "credit",
      track: 1,
      length: 240,
    }),
  ],
);
draw();
import { recipes } from "./recipes.mjs";
window.agentEdits.skills = () => recipes(inspect());
for (let [name] of recipes(inspect()))
  $("#recipes").add(new Option(name, name));
$("#recipes").onchange = (e) => {
  let item = recipes(inspect())[e.target.selectedIndex - 1];
  if (item) {
    $("#tip").textContent = item[1];
    input.value = JSON.stringify(item[2], null, 2);
  }
};
on("skills", () => {
  $("#agent").click();
  $("#recipes").focus();
});
on("generate", async () => {
  let p = prompt(
    "Describe an original image. Only this prompt goes to OpenAI. API charges apply.",
  );
  if (!p?.trim() || !confirm("Send prompt to OpenAI and pay for one image?"))
    return;
  try {
    note("Generating image…");
    let r = await fetch("/generate", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: p,
    });
    if (!r.ok) throw Error(await r.text());
    await $("#file").onchange({
      target: {
        files: [
          new File([await r.blob()], "Generated.png", { type: "image/png" }),
        ],
      },
    });
    note("Click Generated.png to place");
  } catch (e) {
    note(e.message);
  }
});
