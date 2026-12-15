export const ASK_QUESTION = "How do I plan a trip without overplanning it?";
export const FIND_WORDS = "a quick weeknight dinner";

const CITED: Record<string, string> = {
  ends: "Book the first night",
  walk: "Walk the neighborhood",
  desk: "Ask the person at the front desk",
  note: "Put the plan in one shared note",
  train: "Take the early train",
};

export function writeAnswer(prompt: string): unknown {
  const lines = prompt.split("\n").filter((line) => line.startsWith('{"ref"'));
  const ref = (key: string) => {
    const line = lines.find((entry) => entry.includes(`"text":"${CITED[key]}`));
    return line ? [JSON.parse(line).ref as string] : [];
  };
  return {
    lead: "Book the two ends, leave the middle open, and ask people instead of lists. Keep the few things you can't miss in one note.",
    steps: [
      { title: "Book the first and last night", body: "Heron leaves everything between them open. The trips worth talking about had a gap in them.", refs: ref("ends") },
      { title: "Walk before you open a map", body: "Go around the neighborhood the evening you arrive. You'll know where breakfast is.", refs: ref("walk") },
      { title: "Ask where they eat", body: "Kestrel asks the person at the front desk where they go on their day off, not where you should go.", refs: ref("desk") },
      { title: "Share one note", body: "Wren keeps addresses, booking numbers and the last train home in one place that everyone has.", refs: ref("note") },
    ],
    pitfalls: [{ text: "Carrying your bag around all day. Leave it at the station.", refs: ref("train") }],
    followUps: ["What did I save about packing light?", "Which of these posts mention trains?"],
  };
}
