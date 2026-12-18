# Agent Edits

A local four-track editor for people and coding agents. Node 22+ and desktop Chrome. No runtime dependencies.

Run `npm start` and open http://localhost:4173. Run `npm test` for the model, recipes and mocked image API tests.

1. Explore the procedural Alpine dusk demo or click New sequence. Import local media and click a bin item to place it at the playhead.
2. Drag clips horizontally or between tracks. L1 is on top. Later additions cover earlier clips on the same track. Use separate rows for overlaps. Set Source and Length in frames to trim. Space plays. Click the ruler to seek.
3. Add text or a rectangle. Click a diamond at the first position, seek, then change that value to create another key. Editing skills opens 14 editable command recipes. Review the resulting clip list before applying.
4. Wait for seeks to settle before Frame PNG. Export video records in real time. Keep the tab visible. Save exports before closing. Reload discards the entire project.

## Optional images

Save a PNG from ChatGPT or Codex and use Import media. For direct generation, set OPENAI_API_KEY in the server environment via your secret manager and restart. Generate image asks for confirmation before sending the prompt to OpenAI. The result appears in the bin. No footage is sent. Each request may incur separate API charges. Check [pricing](https://openai.com/api/pricing/) and [Images API](https://developers.openai.com/api/reference/resources/images/methods/generate). Default gpt-image-2, override with OPENAI_IMAGE_MODEL for a compatible PNG model. Run only on a trusted machine. Local processes can invoke the server.

## Scope

Fixed 960×540, 30 fps project clock. Browser decoding still uses full source files. Prefer short downscaled clips. Real-time WebM may drop frames or drift. No MP4, persistent project storage, transcription, timeline locks, ripple, nested compositions or HTML animation import. Native Canvas keeps keyframes directly editable. No external renderer required.

See [agent guide](agent-edits/SKILL.md). Copy the agent-edits skill folder into .agents/skills or .claude/skills in your working project, or point the agent to the guide. A browser connection to the same tab is required for direct control.

Original recipes informed by public workflows for [take selection and pacing](https://github.com/appariciojunior/video-editor-skills) and [screen recording and captions](https://github.com/zinolang-cell/claudevideo). No third-party skill code bundled.
