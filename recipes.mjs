export function recipes({ frame: start, selection: id, clips, media }) {
  let c = clips.find((a) => a.id === id),
    inPoint = c?.in || 0,
    len = c?.length || 0;
  let put = (patch) => ({ type: "set", id, patch }),
    add = (clip) => ({
      type: "add",
      clip: { id: crypto.randomUUID(), start, ...clip },
    }),
    title = (text, size, y, length) =>
      add({ kind: "text", text, size, y, length, font: "Arial" }),
    pair = (a, b, d) => [
      { frame: 0, value: a, easing: "linear" },
      { frame: d, value: b, easing: "smooth" },
    ],
    curve = (property, a, b, d) =>
      pair(a, b, d).map((k) => ({ type: "key", id, property, ...k }));
  return [
    [
      "Speaker ID",
      "Replace the name and place at first speech. Check contrast on both sides of the fade.",
      [
        add({
          kind: "text",
          text: "Sam Lee",
          y: 450,
          size: 44,
          keys: { opacity: pair(0, 100, 12) },
        }),
      ],
    ],
    [
      "Hook",
      "Open with a specific question. Reveal the outcome after two seconds.",
      [title("What changed?", 74, 260, 60)],
    ],
    [
      "Caption",
      "Use a short verified phrase at the spoken word. Adjust length to the next breath.",
      [title("One step at a time.", 34, 485, 72)],
    ],
    [
      "Chapter",
      "Insert at a topic boundary. Replace the label and check the slide clears the edge.",
      [
        add({
          kind: "text",
          text: "02   The process",
          keys: { x: pair(-500, 80, 18) },
        }),
      ],
    ],
    [
      "Contrast strip",
      "Place behind captions on a free track. Check face clearance.",
      [
        add({
          kind: "box",
          track: 1,
          x: 48,
          y: 415,
          size: 600,
          color: "#101010",
          opacity: 75,
        }),
      ],
    ],
    [
      "Remove lead",
      "Select a take with one second of setup. Keep its out point and check the first consonant.",
      [put({ in: inPoint + 30, length: len - 30 })],
    ],
    [
      "Tighten pause",
      "Split at silence first. Select the left part to shorten by six frames. Move later clips left six to close the gap.",
      [put({ length: len - 6 })],
    ],
    [
      "Cut on action",
      "Seek mid gesture. Split before animation and match the next shot to the hand position.",
      [{ type: "split", id, frame: start }],
    ],
    [
      "Cutaway",
      "Uses first import above main footage for two seconds. Choose a relevant source and mute location sound.",
      [
        add({
          kind: "media",
          source: media[0]?.id,
          x: 480,
          y: 270,
          size: 100,
          length: 60,
          track: 1,
          volume: 0,
          text: "Detail",
        }),
      ],
    ],
    [
      "Picture in picture",
      "Select a camera clip. Check the corner against interface controls.",
      [put({ track: 1, size: 28, x: 790, y: 120 })],
    ],
    [
      "Push in",
      "Select centered footage. Emphasize the payoff without cropping eyes.",
      curve("size", 100, 116, 45),
    ],
    [
      "Music dip",
      "Select music beginning just before speech. Check dialogue intelligibility.",
      curve("volume", 0.6, 0.12, 15),
    ],
    [
      "Fade up",
      "Select a layer. Check local frames 0, 9 and 18 for a soft reveal.",
      curve("opacity", 0, 100, 18),
    ],
    [
      "End card",
      "Place over the final held shot. Leave one readable action.",
      [title("Watch the next chapter", 48, 290, 105)],
    ],
  ];
}
