import { writeAnswer } from "./answer.ts";

let prompt = "";
for await (const chunk of process.stdin) prompt += chunk;
const events = [
  { type: "system", subtype: "init", tools: [], mcp_servers: [] },
  { type: "result", subtype: "success", is_error: false, result: "", structured_output: writeAnswer(prompt) },
];
console.log(events.map((event) => JSON.stringify(event)).join("\n"));
