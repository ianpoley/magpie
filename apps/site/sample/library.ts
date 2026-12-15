export const LIBRARY_SIZE = 1600;

export type Author = { name: string; handle: string; ink: string; sky: string };

export const AUTHORS: Record<string, Author> = {
  wren: { name: "Wren Okafor", handle: "wren_writes_shaders", ink: "#7a3b2e", sky: "#ffd9b8" },
  finch: { name: "Finch Aldana", handle: "finch_ships_on_friday", ink: "#2f5d3a", sky: "#d6efc9" },
  robin: { name: "Robin Vale", handle: "robin_reads_the_docs", ink: "#b1422f", sky: "#dceaf7" },
  heron: { name: "Heron Castellano", handle: "heron_waits_for_ci", ink: "#4b6584", sky: "#e3ecf5" },
  lark: { name: "Lark Nakamura", handle: "lark_at_four_thirty", ink: "#8a6a1f", sky: "#fff0bf" },
  jay: { name: "Jay Bluth", handle: "jay_collects_fonts", ink: "#2f6fb0", sky: "#d4e8fb" },
  swift: { name: "Swift Amari", handle: "swift_not_the_language", ink: "#3a3550", sky: "#e4ddf6" },
  plover: { name: "Plover Nyström", handle: "plover_plays_with_sql", ink: "#6b5a45", sky: "#f1e5d3" },
  kestrel: { name: "Kestrel Mbeki", handle: "kestrel_hovers_states", ink: "#a0522d", sky: "#f9dfcd" },
  starling: { name: "Starling Reyes", handle: "starling_in_a_swarm", ink: "#334b4a", sky: "#cfeeea" },
  puffin: { name: "Puffin Larsen", handle: "puffin_cooks_at_home", ink: "#d1602b", sky: "#dff2f5" },
  ibis: { name: "Ibis Haddad", handle: "ibis_indexes_everything", ink: "#8b2f4f", sky: "#fbdde6" },
};

export type Topic = { key: string; area: string; name: string; definition: string; size: number };

export const AREAS = ["Frontend & Design", "Coding Agents", "Data & Backend", "Graphics", "Everything Else"] as const;

export const TOPICS: Topic[] = [
  { key: "scroll", area: "Frontend & Design", name: "Scroll Animations", definition: "Motion tied to scroll position: timelines, pinned scenes and reveals.", size: 148 },
  { key: "css", area: "Frontend & Design", name: "Modern CSS", definition: "New CSS features and techniques that replace JavaScript.", size: 173 },
  { key: "type", area: "Frontend & Design", name: "Typography", definition: "Choosing, pairing and setting type on screens.", size: 92 },
  { key: "agents", area: "Coding Agents", name: "Agent Workflows", definition: "How people run coding agents day to day.", size: 214 },
  { key: "mcp", area: "Coding Agents", name: "MCP & Skills", definition: "Tools, servers and skills that give agents more to work with.", size: 137 },
  { key: "prompts", area: "Coding Agents", name: "Prompts Worth Keeping", definition: "Prompts saved to be used again.", size: 86 },
  { key: "sqlite", area: "Data & Backend", name: "SQLite", definition: "SQLite in production, on the device and at the edge.", size: 121 },
  { key: "postgres", area: "Data & Backend", name: "Postgres", definition: "Queries, indexes and operations for Postgres.", size: 109 },
  { key: "selfhost", area: "Data & Backend", name: "Self-hosting", definition: "Running your own services on your own hardware.", size: 98 },
  { key: "webgl", area: "Graphics", name: "WebGL & Shaders", definition: "Shaders, particles and real-time graphics in the browser.", size: 132 },
  { key: "pixel", area: "Graphics", name: "Pixel Art", definition: "Sprites, palettes and small canvases.", size: 74 },
  { key: "side", area: "Everything Else", name: "Side Projects", definition: "Small things people built and what they learned.", size: 117 },
  { key: "food", area: "Everything Else", name: "Recipes", definition: "Dinner, mostly.", size: 61 },
];

export type SamplePost = {
  by: keyof typeof AUTHORS;
  topics: string[];
  text: string;
  likes: number;
  link?: { url: string; title: string };
  art?: "bars" | "waves" | "code" | "type" | "grid" | "bird" | "bowl" | "orbit";
  liked?: boolean;
  bookmarked?: boolean;
};

export const POSTS: SamplePost[] = [
  { by: "wren", topics: ["scroll", "css"], text: "You can tie an animation to scroll position with two lines of CSS now. animation-timeline: view() and an animation-range. No observer, no library, and it runs off the main thread.", likes: 4120, art: "waves", link: { url: "https://developer.mozilla.org/en-US/docs/Web/CSS/animation-timeline", title: "animation-timeline - CSS | MDN" }, liked: true },
  { by: "starling", topics: ["agents", "prompts"], text: "The prompt I paste before every refactor:\n\nList every caller of this function first. Show me the list. Change nothing until I say go.\n\nIt has saved me from three bad afternoons this month.", likes: 2870, liked: true },
  { by: "plover", topics: ["sqlite"], text: "Turn on WAL mode, set busy_timeout, keep write transactions short. That is 90% of running SQLite in production. The other 10% is backups.", likes: 3310, art: "code", link: { url: "https://www.sqlite.org/wal.html", title: "Write-Ahead Logging" } },
  { by: "jay", topics: ["type"], text: "Large headings need tighter tracking, small text needs looser. If you change one thing about your type today, change that.", likes: 1980, art: "type", liked: true },
  { by: "kestrel", topics: ["css", "scroll"], text: "Fade the edge of a scroll container only where there is more to see. The mask grows as you leave the top and shrinks as you reach the end. A list that fits gets no fade at all.", likes: 1640, art: "grid" },
  { by: "ibis", topics: ["mcp", "agents"], text: "Give your agent a source you already trust. Mine reads the things I saved, not the open web, and the answers got better overnight.", likes: 2240, link: { url: "https://modelcontextprotocol.io/", title: "Model Context Protocol" } },
  { by: "wren", topics: ["webgl"], text: "Instancing is the cheapest trick in real-time graphics. One mesh, one draw call, two thousand birds.", likes: 5210, art: "orbit", liked: true },
  { by: "puffin", topics: ["food"], text: "Miso butter noodles for one: 1 tbsp butter, 1 tsp white miso, a splash of pasta water, black pepper. Stir off the heat or the miso turns grainy.", likes: 890, art: "bowl", liked: true, bookmarked: false },
  { by: "finch", topics: ["side", "agents"], text: "Shipped a weekend project on a Friday and nothing broke. Wrote the rollback before the feature. That was the whole trick.", likes: 760 },
  { by: "heron", topics: ["agents"], text: "Two agents in one checkout will overwrite each other. Give each one its own git worktree and the problem goes away.", likes: 3050, art: "code" },
  { by: "robin", topics: ["postgres"], text: "If a query is slow, read the plan before you add an index. EXPLAIN (ANALYZE, BUFFERS) tells you whether you are short on an index or short on memory.", likes: 1425, link: { url: "https://www.postgresql.org/docs/current/using-explain.html", title: "PostgreSQL: Using EXPLAIN" } },
  { by: "lark", topics: ["pixel"], text: "Limit yourself to nine colours and one light source. Pixel art gets easier the moment you take options away.", likes: 1190, art: "bird", liked: true },
  { by: "swift", topics: ["css"], text: "@starting-style finally lets an element animate in from display: none. Delete the double requestAnimationFrame hack.", likes: 2075, link: { url: "https://developer.mozilla.org/en-US/docs/Web/CSS/@starting-style", title: "@starting-style - CSS | MDN" } },
  { by: "starling", topics: ["webgl", "scroll"], text: "Murmuration rules are tiny. Match your seven nearest neighbours, keep a little distance, turn instead of braking. Everything else you see is emergent.", likes: 6140, art: "orbit", liked: true },
  { by: "ibis", topics: ["sqlite", "selfhost"], text: "Moved a side project from a hosted database to one SQLite file on a Mac Mini. Faster, and I can copy the whole thing with cp.", likes: 1710, liked: true },
  { by: "kestrel", topics: ["scroll"], text: "Pinned sections work when the scroll drives the scene one to one. The moment you smooth it or steal the wheel, people feel it and leave.", likes: 2390, art: "waves" },
  { by: "robin", topics: ["prompts"], text: "Ask for the smallest change that could work, then ask what it would break. Two prompts, in that order.", likes: 1330 },
  { by: "jay", topics: ["type", "css"], text: "text-wrap: balance for headings, text-wrap: pretty for paragraphs. Two declarations and your orphans are gone.", likes: 2940, art: "type", link: { url: "https://developer.mozilla.org/en-US/docs/Web/CSS/text-wrap", title: "text-wrap - CSS | MDN" }, liked: true },
  { by: "plover", topics: ["postgres"], text: "A partial index on the rows you query beats a full index on rows you never read. WHERE status = 'pending' is four words that cut mine from 2 GB to 40 MB.", likes: 1885, art: "bars" },
  { by: "heron", topics: ["selfhost"], text: "Put the box on a private network, expose one port to it, and sleep. Most home servers do not need to be on the internet at all.", likes: 1240 },
  { by: "wren", topics: ["webgl"], text: "Fake the light. A single warm key and a cool fill baked into the vertex colours looks better than three real lights, and it costs nothing.", likes: 980, art: "orbit" },
  { by: "finch", topics: ["side"], text: "Write the README first. If the first paragraph is hard to write, the project is not ready to be built.", likes: 2210, liked: true },
  { by: "swift", topics: ["scroll", "type"], text: "Scrubbed type is underrated. Let the weight of a headline follow the scroll and people slow down to play with it.", likes: 1115, art: "type" },
  { by: "puffin", topics: ["food"], text: "Salt the onions at the start, not the end. They give up water sooner and you get brown instead of beige.", likes: 640, bookmarked: false, liked: true },
  { by: "ibis", topics: ["mcp"], text: "A good tool description says when not to use the tool. Agents read it every time, so spend an hour on it.", likes: 1560 },
  { by: "lark", topics: ["pixel", "side"], text: "Redrew my app icon on a 24 by 24 grid. It took eleven tries and now it reads at every size.", likes: 870, art: "bird" },
  { by: "starling", topics: ["agents"], text: "Make the agent show you a screenshot before it says done. Half of my bugs were things it could have seen.", likes: 4480, liked: true },
  { by: "robin", topics: ["css"], text: "Container queries changed how I build cards. The card asks how much room it has, and the page stops caring.", likes: 1270, art: "grid" },
  { by: "plover", topics: ["sqlite"], text: "FTS5 ships with SQLite. Before you add a search service, try one virtual table and bm25().", likes: 2630, link: { url: "https://www.sqlite.org/fts5.html", title: "SQLite FTS5 Extension" }, liked: true },
  { by: "kestrel", topics: ["css"], text: "Small movement where a row lands beats a spinner. People forgive a wait when the result arrives from somewhere.", likes: 930 },
];

export type MeaningQuery = { words: string; matches: number[]; library: number };

export const MEANING: MeaningQuery[] = [
  { words: "make a page feel alive", matches: [13, 15, 22, 0, 29, 4], library: 211 },
  { words: "stop my agent breaking things", matches: [1, 9, 26, 16, 5], library: 96 },
  { words: "run it on my own box", matches: [14, 19, 2, 28], library: 143 },
];

const FILLER: Record<string, string[]> = {
  scroll: ["A scroll-linked progress bar in pure CSS", "Why your parallax feels wrong", "Pin the scene, scrub the detail", "Scroll snapping without the fight"],
  css: ["Nesting, layers and scope in one small file", "The case for logical properties", "color-mix() replaced half my tokens", "Anchor positioning for menus"],
  type: ["Three pairings that always work", "Optical sizes are not a luxury", "How I pick a text face", "Numerals that line up"],
  agents: ["Plan first, then let it run", "Keep the diff small enough to read", "One task, one branch, one agent", "What I put in my project rules"],
  mcp: ["A server with four read-only tools is plenty", "Skills are just good notes", "Name tools the way people ask", "Return less, page more"],
  prompts: ["The review prompt I use before every merge", "Ask for three options and a pick", "Make it argue against itself", "The one-line bug report"],
  sqlite: ["Backups with VACUUM INTO", "JSON columns, used carefully", "One writer, many readers", "Strict tables by default"],
  postgres: ["Connection pools, sized honestly", "Row locks without tears", "When to reach for a materialized view", "Vacuum is not optional"],
  selfhost: ["My whole rack is one Mac Mini", "Backups you have restored once", "A private network beats a firewall rule", "Let the service manager do it"],
  webgl: ["A water shader in forty lines", "Noise, then less noise", "Batch first, optimise later", "Reading a frame capture"],
  pixel: ["A wingbeat in six frames", "Dither only where it helps", "Palettes borrowed from birds", "Readable at sixteen pixels"],
  side: ["Launch notes from a very small app", "What forty users taught me", "Charge for it or call it a hobby", "Finish the boring tenth"],
  food: ["Weeknight dal, one pot", "Crisp potatoes, no tricks", "A salad that travels", "Rice, finally"],
};

export function fillerText(topic: string, n: number): string {
  const lines = FILLER[topic];
  return `${lines[n % lines.length]}. Part ${Math.floor(n / lines.length) + 1} of my notes.`;
}

export type LinkedResource = { url: string; title: string; kind: "repo" | "page" | "video"; topic: string; saves: number };

export const RESOURCES: LinkedResource[] = [
  { url: "https://github.com/modelcontextprotocol/servers", title: "modelcontextprotocol/servers", kind: "repo", topic: "mcp", saves: 14 },
  { url: "https://github.com/mrdoob/three.js", title: "mrdoob/three.js", kind: "repo", topic: "webgl", saves: 11 },
  { url: "https://github.com/tailwindlabs/tailwindcss", title: "tailwindlabs/tailwindcss", kind: "repo", topic: "css", saves: 9 },
  { url: "https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_scroll-driven_animations", title: "CSS scroll-driven animations - CSS | MDN", kind: "page", topic: "scroll", saves: 8 },
  { url: "https://github.com/pgvector/pgvector", title: "pgvector/pgvector", kind: "repo", topic: "postgres", saves: 7 },
  { url: "https://github.com/simonw/sqlite-utils", title: "simonw/sqlite-utils", kind: "repo", topic: "sqlite", saves: 6 },
  { url: "https://thebookofshaders.com/", title: "The Book of Shaders", kind: "page", topic: "webgl", saves: 6 },
  { url: "https://github.com/caddyserver/caddy", title: "caddyserver/caddy", kind: "repo", topic: "selfhost", saves: 5 },
  { url: "https://practicaltypography.com/", title: "Practical Typography", kind: "page", topic: "type", saves: 4 },
  { url: "https://github.com/aseprite/aseprite", title: "aseprite/aseprite", kind: "repo", topic: "pixel", saves: 3 },
];
