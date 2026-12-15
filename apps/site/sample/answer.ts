export const ASK_QUESTION = "How do I use scroll animation without annoying people?";
export const FIND_WORDS = "make a page feel alive";

const CITED: Record<string, string> = {
  pinned: "Pinned sections work",
  timeline: "You can tie an animation",
  fade: "Fade the edge",
  land: "Small movement where",
  type: "Scrubbed type",
  neighbours: "Murmuration rules",
};

export function writeAnswer(prompt: string): unknown {
  const lines = prompt.split("\n").filter((line) => line.startsWith('{"ref"'));
  const ref = (key: string) => {
    const line = lines.find((entry) => entry.includes(`"text":"${CITED[key]}`));
    return line ? [JSON.parse(line).ref as string] : [];
  };
  return {
    lead: "Let the scroll drive the motion one to one, keep it in CSS, and move small things. People leave when a page takes over the wheel.",
    steps: [
      { title: "Tie motion to scroll position", body: "Use animation-timeline: view() with an animation-range. Wren says it needs no observer and no library, and it runs off the main thread.", refs: ref("timeline") },
      { title: "Pin the scene, never the wheel", body: "Kestrel pins a section and lets the scroll drive it one to one. Smoothing the scroll is what people notice and dislike.", refs: ref("pinned") },
      { title: "Fade only where there is more", body: "Grow the edge mask as the list leaves the top and shrink it at the end. A list that fits gets no fade.", refs: ref("fade") },
      { title: "Give the headline something to do", body: "Swift lets the weight of a headline follow the scroll. People slow down to play with it.", refs: ref("type") },
    ],
    pitfalls: [{ text: "A spinner where a small landing movement would do.", refs: ref("land") }],
    followUps: ["Which browsers support view timelines?", "What did I save about reduced motion?"],
  };
}
