import { dirname, posix, relative, resolve, sep } from "node:path";

const toRepoPath = (cwd, absolute) => relative(cwd, absolute).split(sep).join(posix.sep);

function importTarget(specifier, filename, cwd, aliases) {
  if (/^\.\.?(\/|$)/.test(specifier)) return toRepoPath(cwd, resolve(dirname(filename), specifier));
  const alias = Object.keys(aliases).find((prefix) => specifier.startsWith(prefix));
  return alias === undefined ? specifier : aliases[alias] + specifier.slice(alias.length);
}

const matchesAny = (patterns, text) => patterns.some((pattern) => new RegExp(pattern).test(text));

function zoneVerdict(zone, target, typeOnly, dynamic) {
  if (typeOnly && zone.allowTypeImports) return null;
  if (dynamic && zone.allowDynamicImports) return null;
  if (zone.allow && !matchesAny(zone.allow, target)) return zone.message;
  if (zone.deny && matchesAny(zone.deny, target)) return zone.message;
  return null;
}

const layerOf = (stack, path) => stack.order.findIndex((layer) => matchesAny(layer, path));

const isTypeOnly = (node) => node.importKind === "type" || node.exportKind === "type";

const patternList = { type: "array", items: { type: "string" }, minItems: 1 };

export default {
  meta: {
    type: "problem",
    docs: { description: "Hold the module boundaries recorded in docs/adr/0019-architecture.md." },
    messages: {
      boundary: "{{zone}}: this file must not import \"{{target}}\". {{message}}",
      unplaced: "{{stack}}: this file is in no layer. Add it to the order in eslint-rules/boundaries.mjs. {{message}}",
    },
    schema: [
      {
        type: "object",
        additionalProperties: false,
        required: ["zones"],
        properties: {
          aliases: { type: "object", additionalProperties: { type: "string" } },
          stacks: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "within", "order", "message"],
              properties: {
                name: { type: "string" },
                within: patternList,
                order: { type: "array", items: patternList, minItems: 2 },
                allowTypeImports: { type: "boolean" },
                message: { type: "string" },
              },
            },
          },
          zones: {
            type: "array",
            items: {
              type: "object",
              additionalProperties: false,
              required: ["name", "files", "message"],
              properties: {
                name: { type: "string" },
                files: patternList,
                except: patternList,
                allow: patternList,
                deny: patternList,
                allowTypeImports: { type: "boolean" },
                allowDynamicImports: { type: "boolean" },
                message: { type: "string" },
              },
            },
          },
        },
      },
    ],
  },
  create(context) {
    const { zones, stacks = [], aliases = {} } = context.options[0];
    const file = toRepoPath(context.cwd, context.filename);
    const applicable = zones.filter((zone) => matchesAny(zone.files, file) && !(zone.except && matchesAny(zone.except, file)));
    const stacked = stacks.filter((stack) => matchesAny(stack.within, file)).map((stack) => ({ stack, layer: layerOf(stack, file) }));
    if (applicable.length === 0 && stacked.length === 0) return {};
    const check = (node) => {
      const source = node.source;
      if (!source || source.type !== "Literal" || typeof source.value !== "string") return;
      const target = importTarget(source.value, context.filename, context.cwd, aliases);
      const typeOnly = isTypeOnly(node);
      for (const zone of applicable) {
        const message = zoneVerdict(zone, target, typeOnly, node.type === "ImportExpression");
        if (message !== null) context.report({ node: source, messageId: "boundary", data: { zone: zone.name, target, message } });
      }
      for (const { stack, layer } of stacked) {
        if ((typeOnly && stack.allowTypeImports) || layer === -1 || layerOf(stack, target) <= layer) continue;
        context.report({ node: source, messageId: "boundary", data: { zone: stack.name, target, message: stack.message } });
      }
    };
    return {
      Program(node) {
        for (const { stack, layer } of stacked) {
          if (layer === -1) context.report({ node, messageId: "unplaced", data: { stack: stack.name, message: stack.message } });
        }
      },
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
    };
  },
};
