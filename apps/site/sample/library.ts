export const LIBRARY_SIZE = 2347;

export type Author = { name: string; handle: string; ink: string; sky: string };

export const AUTHORS: Record<string, Author> = {
  puffin: { name: "Puffin Larsen", handle: "puffin_cooks_at_home", ink: "#d1602b", sky: "#dff2f5" },
  heron: { name: "Heron Castellano", handle: "heron_waits_for_trains", ink: "#4b6584", sky: "#e3ecf5" },
  plover: { name: "Plover Nyström", handle: "plover_counts_pennies", ink: "#6b5a45", sky: "#f1e5d3" },
  jay: { name: "Jay Bluth", handle: "jay_collects_fonts", ink: "#2f6fb0", sky: "#d4e8fb" },
  kestrel: { name: "Kestrel Mbeki", handle: "kestrel_takes_the_hill", ink: "#a0522d", sky: "#f9dfcd" },
  starling: { name: "Starling Reyes", handle: "starling_in_a_swarm", ink: "#334b4a", sky: "#cfeeea" },
  robin: { name: "Robin Vale", handle: "robin_runs_before_work", ink: "#b1422f", sky: "#dceaf7" },
  ibis: { name: "Ibis Haddad", handle: "ibis_indexes_everything", ink: "#8b2f4f", sky: "#fbdde6" },
  lark: { name: "Lark Nakamura", handle: "lark_at_four_thirty", ink: "#8a6a1f", sky: "#fff0bf" },
  swift: { name: "Swift Amari", handle: "swift_second_drafts", ink: "#3a3550", sky: "#e4ddf6" },
  wren: { name: "Wren Okafor", handle: "wren_packs_too_light", ink: "#7a3b2e", sky: "#ffd9b8" },
  finch: { name: "Finch Aldana", handle: "finch_has_one_good_pan", ink: "#2f5d3a", sky: "#d6efc9" },
};

export type Topic = { key: string; area: string; name: string; definition: string; size: number };

export const AREAS = ["Food", "Travel", "Work & Money", "Making Things", "Health"] as const;

export const TOPICS: Topic[] = [
  { key: "dinner", area: "Food", name: "Weeknight Dinners", definition: "Quick things to cook after work.", size: 173 },
  { key: "baking", area: "Food", name: "Bread & Baking", definition: "Loaves, cakes and what to do with ripe bananas.", size: 121 },
  { key: "coffee", area: "Food", name: "Coffee", definition: "Beans, ratios and brewing at home.", size: 61 },
  { key: "trips", area: "Travel", name: "Trip Planning", definition: "Where to go, how to get there and what to leave open.", size: 214 },
  { key: "hikes", area: "Travel", name: "Hikes", definition: "Trails, maps and staying safe on a hill.", size: 109 },
  { key: "packing", area: "Travel", name: "Packing Light", definition: "Fewer bags and what goes in them.", size: 74 },
  { key: "money", area: "Work & Money", name: "Money Basics", definition: "Saving, budgets and bills.", size: 148 },
  { key: "jobs", area: "Work & Money", name: "Job Hunting", definition: "Interviews, applications and choosing a job.", size: 137 },
  { key: "writing", area: "Work & Money", name: "Writing Better", definition: "Drafts, edits and emails people answer.", size: 98 },
  { key: "design", area: "Making Things", name: "Design Ideas", definition: "Color, type and layout worth borrowing.", size: 132 },
  { key: "ai", area: "Making Things", name: "AI Tools", definition: "Prompts, agents and how people use them.", size: 117 },
  { key: "running", area: "Health", name: "Running", definition: "Starting, slowing down and keeping at it.", size: 92 },
  { key: "sleep", area: "Health", name: "Sleep", definition: "Falling asleep and waking up.", size: 86 },
];

export type SamplePost = {
  id?: string;
  by: keyof typeof AUTHORS;
  topics: string[];
  text: string;
  likes: number;
  link?: { url: string; title: string };
  art?: "bars" | "waves" | "code" | "type" | "grid" | "bird" | "bowl" | "orbit" | "peaks" | "loaf" | "moon";
  liked?: boolean;
  bookmarked?: boolean;
};

export const POSTS: SamplePost[] = [
  { id: "miso-noodles", by: "puffin", topics: ["dinner"], text: "Miso butter noodles for one: 1 tbsp butter, 1 tsp white miso, a splash of pasta water, black pepper. Stir off the heat or the miso turns grainy.", likes: 4120, art: "bowl", liked: true },
  { id: "open-middle", by: "heron", topics: ["trips"], text: "Book the first night and the last night. Leave the middle open. Every trip I still talk about had a gap in it.", likes: 3310, art: "waves", liked: true },
  { by: "plover", topics: ["money"], text: "Move money to savings the morning you get paid, not at the end of the month. You don't miss what you never saw.", likes: 2870, art: "bars" },
  { by: "jay", topics: ["design"], text: "Pick one loud color and let everything else be quiet. It works for a slide, a room and an outfit.", likes: 1980, art: "type", liked: true },
  { by: "kestrel", topics: ["hikes"], text: "Turn back at the time you picked, not at the top. The summit will still be there next month.", likes: 1640, art: "peaks" },
  { by: "starling", topics: ["ai"], text: "The prompt I paste before every refactor:\n\nList every caller of this function first. Show me the list. Change nothing until I say go.\n\nIt has saved me from three bad afternoons this month.", likes: 2240, liked: true },
  { id: "early-train", by: "heron", topics: ["trips", "packing"], text: "Take the early train, leave your bag at the station, and you get a whole extra day in the city.", likes: 1710, link: { url: "https://www.seat61.com/", title: "The Man in Seat 61" } },
  { by: "robin", topics: ["running"], text: "Slow down. If you can't chat while you run, you're going too fast to get faster.", likes: 3050, liked: true },
  { by: "ibis", topics: ["jobs"], text: "Before an interview, write down five stories from your last job. Almost every question is asking for one of them.", likes: 5210, liked: true },
  { by: "puffin", topics: ["baking"], text: "No-knead bread is mostly waiting. Flour, water, salt, a pinch of yeast, twelve hours on the counter, then a very hot pot.", likes: 2390, art: "loaf" },
  { id: "same-alarm", by: "lark", topics: ["sleep"], text: "Same alarm every day, weekends too. It did more for my sleep than any gadget I bought.", likes: 2075, art: "moon", liked: true },
  { by: "swift", topics: ["writing"], text: "Cut your first paragraph. The second one is usually where you started saying something.", likes: 2940, art: "type" },
  { by: "wren", topics: ["packing", "trips"], text: "Pack for one week, however long the trip is. Every city has a laundromat.", likes: 1885, art: "grid", liked: true },
  { id: "double-rice", by: "plover", topics: ["dinner", "money"], text: "Cook twice as much rice as you need. Tomorrow it's fried rice in ten minutes, and you didn't order in.", likes: 1425, art: "bowl" },
  { by: "finch", topics: ["coffee"], text: "Weigh the beans and the water, 1 to 16. A kitchen scale fixed my coffee before any machine did.", likes: 1240 },
  { id: "evening-walk", by: "heron", topics: ["trips"], text: "Walk the neighborhood the evening you arrive, before you open a map. You'll know where breakfast is.", likes: 1560, art: "waves", liked: true },
  { by: "starling", topics: ["ai"], text: "Make the agent show you a screenshot before it says done. Half of my bugs were things it could have seen.", likes: 4480, art: "code", liked: true },
  { id: "salt-onions", by: "puffin", topics: ["dinner"], text: "Salt the onions at the start, not the end. They give up water sooner and you get brown instead of beige.", likes: 640, bookmarked: false, liked: true },
  { by: "ibis", topics: ["ai"], text: "Give your assistant a source you already trust. Mine reads the things I saved, not the open web, and the answers got better overnight.", likes: 2630, link: { url: "https://modelcontextprotocol.io/", title: "Model Context Protocol" } },
  { id: "front-desk", by: "kestrel", topics: ["trips"], text: "Ask the person at the front desk where they eat on their day off. Never ask where you should eat.", likes: 6140, liked: true },
  { by: "jay", topics: ["design"], text: "Limit yourself to three colors and one light source. Drawing gets easier the moment you take options away.", likes: 1190, art: "bird" },
  { by: "plover", topics: ["money"], text: "Write down every subscription you pay for. I found four I'd forgotten, and one for an app I deleted years ago.", likes: 2210, art: "bars", liked: true },
  { by: "wren", topics: ["trips"], text: "Put the plan in one shared note: addresses, booking numbers, the last train home. One note, and everyone has it.", likes: 1330 },
  { id: "running-clothes", by: "robin", topics: ["running", "sleep"], text: "Lay out your running clothes the night before. Morning you is tired and bad at decisions.", likes: 980 },
  { by: "ibis", topics: ["jobs"], text: "Ask what the last person in this role went on to do. The pause tells you more than the answer.", likes: 3870, liked: true },
  { by: "swift", topics: ["writing", "jobs"], text: "The best cover letter I ever read was four sentences. What they'd noticed, what they'd do, why them, thanks.", likes: 1115 },
  { id: "sheet-pan", by: "finch", topics: ["dinner"], text: "Sheet pan sausages, grapes and red onion in a hot oven. 25 minutes, one pan to wash, and it looks like you tried.", likes: 1270, art: "bowl", liked: true },
  { id: "drift-off", by: "lark", topics: ["sleep"], text: "Can't drift off? Get up, sit somewhere dim, read something dull. Go back when your eyes do.", likes: 870, art: "moon" },
  { by: "kestrel", topics: ["packing", "hikes"], text: "Wear the boots on the plane. They're the heaviest thing you own and they never fit in the bag.", likes: 930, art: "peaks" },
  { id: "ripe-bananas", by: "puffin", topics: ["baking"], text: "Ripe bananas go in the freezer, peel off. Now banana bread is something you can decide on a Tuesday.", likes: 760, art: "loaf", liked: true },
];

export function positionOf(id: string): number {
  const position = POSTS.findIndex((post) => post.id === id);
  if (position < 0) throw new Error(`No sample post is named ${id}`);
  return position;
}

export type MeaningQuery = { words: string; matches: number[] };

export const MEANING: MeaningQuery[] = [
  { words: "a quick weeknight dinner", matches: ["sheet-pan", "miso-noodles", "double-rice", "salt-onions"].map(positionOf) },
  { words: "get to know a new city", matches: ["evening-walk", "front-desk", "early-train", "open-middle"].map(positionOf) },
  { words: "stop waking up exhausted", matches: ["same-alarm", "drift-off", "running-clothes"].map(positionOf) },
];

const FILLER: Record<string, string[]> = {
  dinner: ["Weeknight dal, one pot", "Crisp potatoes, no tricks", "Eggs count as dinner", "Rice, finally"],
  baking: ["Focaccia for people with no patience", "Why your loaf is flat", "A cake you can make in one bowl", "Feeding a starter without guilt"],
  coffee: ["A better cup with the gear you have", "Grind size, explained once", "Iced, without the sour", "Beans keep longer than you think"],
  trips: ["A long weekend by train", "Three towns worth the detour", "Off season is the season", "What I'd skip next time"],
  hikes: ["Read the contour lines first", "Good trails an hour from a station", "Start before the car park fills", "Layers, and when to take them off"],
  packing: ["One bag, nine days", "Shoes are the whole problem", "Things I never unpacked", "Roll it or fold it"],
  money: ["A budget with four lines", "The boring account that works", "Ask for the bill to be lower", "What an emergency fund is for"],
  jobs: ["Questions I ask at the end", "How to read a job ad", "Say the number first", "Leaving well"],
  writing: ["Shorter emails get answers", "Read it out loud once", "Put the ask in the first line", "How I edit the next morning"],
  design: ["Three pairings that always work", "Palettes borrowed from birds", "White space is not wasted", "Posters I keep going back to"],
  ai: ["Plan first, then let it run", "Ask for three options and a pick", "Make it argue against itself", "What I stopped using it for"],
  running: ["Week one is mostly walking", "The easy run is the hard part", "Rest days are training", "Run the same loop on purpose"],
  sleep: ["Dim the lights an hour early", "Coffee has a closing time", "Naps, used carefully", "The phone sleeps in the kitchen"],
};

export function fillerText(topic: string, n: number): string {
  const lines = FILLER[topic];
  return `${lines[n % lines.length]}. Part ${Math.floor(n / lines.length) + 1} of my notes.`;
}

export type LinkedResource = { url: string; title: string; kind: "repo" | "page" | "video"; topic: string; saves: number };

export const RESOURCES: LinkedResource[] = [
  { url: "https://www.seriouseats.com/", title: "Serious Eats", kind: "page", topic: "dinner", saves: 14 },
  { url: "https://www.alltrails.com/", title: "AllTrails", kind: "page", topic: "hikes", saves: 11 },
  { url: "https://www.kingarthurbaking.com/recipes", title: "King Arthur Baking recipes", kind: "page", topic: "baking", saves: 9 },
  { url: "https://www.seat61.com/", title: "The Man in Seat 61", kind: "page", topic: "trips", saves: 8 },
  { url: "https://github.com/modelcontextprotocol/servers", title: "modelcontextprotocol/servers", kind: "repo", topic: "ai", saves: 7 },
  { url: "https://www.openstreetmap.org/", title: "OpenStreetMap", kind: "page", topic: "trips", saves: 6 },
  { url: "https://practicaltypography.com/", title: "Practical Typography", kind: "page", topic: "design", saves: 6 },
  { url: "https://www.ifixit.com/", title: "iFixit", kind: "page", topic: "money", saves: 5 },
  { url: "https://github.com/mrdoob/three.js", title: "mrdoob/three.js", kind: "repo", topic: "design", saves: 4 },
  { url: "https://www.gutenberg.org/", title: "Project Gutenberg", kind: "page", topic: "writing", saves: 3 },
];
