---
name: agent-edits
description: Edit a local Agent Edits timeline in Chrome, plan cuts, create graphics, review motion and export with Codex or Claude Code.
---

Use the existing editor tab. Never refresh an active session. Use browser controls or an authorized page scripting connection. If scripting is unavailable use Commands to review and apply JSON. Let the brief guide story, takes, timing and design. Watch the material before choosing cuts. Preserve meaningful pauses and verify names. Keep imported files local. Leave paid generation to the user.

## Interview example

Import a source at least 390 frames long via Import media. Start on an empty timeline. In page JavaScript run

```js
const a = window.agentEdits
const s = a.inspect()
const ops = [
 {type:"add",clip:{kind:"media",id:"take",source:s.media[0].id,in:90,length:300,track:3,x:480,y:270,size:100}},
 {type:"add",clip:{kind:"text",id:"name",text:"Sam Lee",start:30,keys:{opacity:[
 {frame:0,value:0,easing:"linear"},{frame:12,value:100,easing:"linear"}]}}}
]
a.plan(ops)
a.apply(ops,s.revision,crypto.randomUUID())
```

After a human moves the title to 45, read again. Inspect the diff before committing.

```js
const latest = a.inspect()
const font = [{type:"set",id:"name",patch:{font:"Arial"}}]
a.plan(font)
const result = a.apply(font,latest.revision,crypto.randomUUID())
a.seek(51)
```

Check 44, 45, 51 and 57 individually after decoding. Expect absent, transparent, half and full. Play across the cut, listen to sync and check for clipped lettering. Frame PNG downloads the canvas. Export video downloads a real-time WebM. Inspect the file before delivery. To reverse only the latest change use a.undo(result).

## Contract v0.1

- inspect() returns a copy of revision, fps, frame, selection, clips and media. Selection may be stale after removal. Resolve against clips. catalog maps operation names to required fields. skills() returns [name, guidance, ops] tuples using current selection and playhead. Example a.plan(a.skills()[0][2]). Check media and timing assumptions first.
- plan(ops) returns proposed clips without writes. apply(ops, revision, key) takes an array, current integer and unique nonempty string. Returns new revision. Retry identical arguments only. A stale revision or reused key with different content fails. Inspect again and rebuild only intended fields. One batch equals one undo. undo(currentRevision) returns a new revision or throws on stale or empty history. Use UI redo.
- seek(frame) pauses and changes preview only, returns undefined. Integer 0–216000. Replace negative values with 0. Wait for export to finish before seeking or editing.
- add requires clip with unique string id (letters, digits, underscore or dash) and kind text, box, landscape or media. Media requires source from inspect().media. Replace missing IDs with imported IDs. Defaults start 0, in 0, length 150, track 0 (0–3). Integer frames 0–108000, length positive, exclusive end within source. Linked sound follows picture. No ripple.
- set requires id and patch. Change timing, track, text string (Title), font string (Georgia), color (#ffffff) or numeric properties. X and Y use lowercase x (−960…1920, default 80) and y (−540…1080, default 400), pixels from top left to text baseline, box corner or media center. size 1–2000 (64) in pixels or media percent. opacity 0–100 (100), volume 0–1 (1). Replace invalid opacity 120 with 100.
- key requires id, property (numeric field above), local frame 0–108000, value in range and easing linear or smooth on arrival. Replaces matching time. Animated fields override base values. Replace unsupported easing with linear only when authoring new motion. Reject unreadable animation and retain original.
- split requires id and absolute frame strictly inside an unanimated clip. For take use 150 instead of 300. Inspect after apply for the new right ID. remove requires id, e.g. {type:"remove",id:"take"}. For missing IDs reread and verify intent before retrying. All operations use the same plan/apply errors and undo rules.
