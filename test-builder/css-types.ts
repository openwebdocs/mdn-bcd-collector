import {definitionSyntax as cssSyntaxParser} from "css-tree";

/**
 * Automatic generation of tests for CSS types (`css.types.*`).
 *
 * A CSS type cannot be tested on its own: it must be used in the value of a
 * property. For each type defined in Webref, this module finds a "host"
 * property whose syntax references the type (directly or through other types),
 * and generates a minimal valid value for that property which contains the
 * type. Each keyword alternative of the type gets its own subtest.
 */

// Sample values for primitive types (mostly from css-values-4, which is not
// included in the type definitions we resolve)
const primitiveValues: Record<string, string> = {
  number: "1",
  integer: "1",
  "number-token": "1",
  zero: "0",
  dimension: "1px",
  length: "1px",
  percentage: "1%",
  "length-percentage": "1px",
  "number-percentage": "1",
  "angle-percentage": "1deg",
  "time-percentage": "1s",
  "frequency-percentage": "1Hz",
  angle: "1deg",
  time: "1s",
  frequency: "1Hz",
  resolution: "1dppx",
  flex: "1fr",
  ratio: "1 / 1",
  string: '"a"',
  "custom-ident": "foo",
  ident: "foo",
  "dashed-ident": "--foo",
  url: 'url("a.png")',
  image: 'url("a.png")',
  color: "red",
  position: "center",
  "declaration-value": "1",
  "any-value": "1",
  "custom-property-name": "--foo",
  // Math expressions are mostly used for lengths, where a unitless number
  // would be invalid
  "calc-sum": "1px",
};

const unitFor: Record<string, string> = {
  number: "",
  integer: "",
  length: "px",
  percentage: "%",
  angle: "deg",
  time: "s",
};

type Definitions = {
  types: Map<string, string>;
  properties: Map<string, string>;
};

type Context = {
  target: string | null;
  sample: string;
  depth: number;
  visiting: Set<string>;
};

const MAX_DEPTH = 20;

const parseCache = new Map<string, any>();

/**
 * Parse a syntax string, returning null if it cannot be parsed.
 * @param syntax - The CSS value definition syntax.
 * @returns The css-tree AST, or null.
 */
const parse = (syntax: string) => {
  if (!parseCache.has(syntax)) {
    try {
      parseCache.set(syntax, cssSyntaxParser.parse(syntax));
    } catch {
      parseCache.set(syntax, null);
    }
  }
  return parseCache.get(syntax);
};

/**
 * Get the syntax of a referenced type or property.
 * @param node - A css-tree Type or Property node.
 * @param defs - The type and property definitions.
 * @returns The syntax string, or undefined.
 */
const getRefSyntax = (node, defs: Definitions): string | undefined =>
  node.type === "Property"
    ? defs.properties.get(node.name)
    : defs.types.get(node.name);

/**
 * Compute the minimal number of references to follow from a syntax node to
 * reach the target type.
 * @param node - The css-tree node.
 * @param target - The name of the target type (e.g. "foo" or "foo()").
 * @param defs - The type and property definitions.
 * @param memo - Memoization of the distance per referenced name.
 * @param visiting - The names being visited, to avoid cycles.
 * @returns The distance, or Infinity if the target cannot be reached.
 */
const distanceTo = (
  node,
  target: string,
  defs: Definitions,
  memo: Map<string, number>,
  visiting: Set<string>,
): number => {
  if (!node) {
    return Infinity;
  }
  switch (node.type) {
    case "Group":
      return Math.min(
        Infinity,
        ...node.terms.map((t) => distanceTo(t, target, defs, memo, visiting)),
      );
    case "Multiplier":
      return distanceTo(node.term, target, defs, memo, visiting);
    case "Type":
    case "Property": {
      if (node.type === "Type" && node.name === target) {
        return 0;
      }
      const key = `${node.type}:${node.name}`;
      if (memo.has(key)) {
        return memo.get(key) as number;
      }
      if (visiting.has(key)) {
        return Infinity;
      }
      const syntax = getRefSyntax(node, defs);
      if (!syntax) {
        return Infinity;
      }
      visiting.add(key);
      const d = 1 + distanceTo(parse(syntax), target, defs, memo, visiting);
      visiting.delete(key);
      memo.set(key, d);
      return d;
    }
    default:
      return Infinity;
  }
};

/**
 * Generate a sample value for a primitive type.
 * @param node - A css-tree Type node.
 * @returns The value, or undefined if the type is not a known primitive.
 */
const getPrimitiveValue = (node): string | undefined => {
  if (!(node.name in primitiveValues)) {
    return undefined;
  }
  if (node.opts?.type === "Range" && node.name in unitFor) {
    const min = node.opts.min ?? -Infinity;
    const max = node.opts.max ?? Infinity;
    const n = Math.min(Math.max(1, min), max);
    return `${n}${unitFor[node.name]}`;
  }
  return primitiveValues[node.name];
};

/**
 * Generate a minimal valid value matching a syntax node. If a target type is
 * set in the context, the value is guaranteed to contain the sample value
 * for the target type.
 * @param node - The css-tree node.
 * @param defs - The type and property definitions.
 * @param ctx - The generation context.
 * @param memo - Memoization of the distance to the target.
 * @returns The generated value, or null if none could be generated.
 */
const generate = (
  node,
  defs: Definitions,
  ctx: Context,
  memo: Map<string, number>,
): string | null => {
  if (ctx.depth > MAX_DEPTH) {
    return null;
  }
  const reaches = (n) =>
    ctx.target !== null &&
    distanceTo(n, ctx.target, defs, memo, new Set()) < Infinity;
  const sub = (n, target = ctx.target) =>
    generate(n, defs, {...ctx, target, depth: ctx.depth + 1}, memo);

  switch (node.type) {
    case "Keyword":
      return node.name;
    case "Comma":
      return ",";
    case "Token":
      return node.value;
    case "String":
      return node.value.replace(/^'(.*)'$/, "$1");
    case "AtKeyword":
      return `@${node.name}`;
    case "Function":
      return `${node.name}(`;
    case "Group": {
      if (node.combinator === "|" || node.combinator === "||") {
        // Pick one alternative: the one leading to the target (if any), or
        // the simplest one (keywords first)
        const terms = [...node.terms];
        if (ctx.target !== null) {
          terms.sort(
            (a, b) =>
              distanceTo(a, ctx.target as string, defs, memo, new Set()) -
              distanceTo(b, ctx.target as string, defs, memo, new Set()),
          );
          if (!reaches(terms[0])) {
            return null;
          }
          return sub(terms[0]);
        }
        // Pick the first alternative which gives a value; specs usually list
        // the most common alternative first
        for (const term of node.terms) {
          const value = sub(term, null);
          if (value !== null) {
            return value;
          }
        }
        return null;
      }

      // Juxtaposition or "&&": all terms are needed, but only one of them
      // has to contain the target
      const targetTerm = ctx.target
        ? node.terms.find((t) => reaches(t))
        : undefined;
      if (ctx.target !== null && !targetTerm) {
        return null;
      }
      const parts: string[] = [];
      for (const term of node.terms) {
        const value = sub(term, term === targetTerm ? ctx.target : null);
        if (value === null) {
          return null;
        }
        if (value !== "") {
          parts.push(value);
        }
      }
      // Commas next to omitted terms must be omitted too
      return parts
        .filter(
          (p, i) =>
            p !== "," ||
            (i > 0 &&
              i < parts.length - 1 &&
              !parts[i - 1].endsWith("(") &&
              parts[i - 1] !== "," &&
              parts[i + 1] !== ")"),
        )
        .join(" ");
    }
    case "Multiplier": {
      const containsTarget = reaches(node.term);
      // Lists ("*", "#", "+"...) get at least one item, because empty or
      // single-item lists are sometimes recent additions to a syntax (e.g.
      // gradients with a single color stop)
      const isList = node.max === 0 || node.max > 1;
      const count = Math.max(node.min, containsTarget || isList ? 1 : 0);
      const parts: string[] = [];
      for (let i = 0; i < count; i++) {
        const value = sub(node.term, i === 0 ? ctx.target : null);
        if (value === null) {
          return null;
        }
        parts.push(value);
      }
      return parts.join(node.comma ? ", " : " ");
    }
    case "Type":
    case "Property": {
      if (node.type === "Type" && node.name === ctx.target) {
        return ctx.sample;
      }
      if (node.type === "Type" && !reaches(node)) {
        const primitive = getPrimitiveValue(node);
        if (primitive !== undefined) {
          return primitive;
        }
      }
      const key = `${node.type}:${node.name}`;
      const syntax = getRefSyntax(node, defs);
      if (!syntax || ctx.visiting.has(key)) {
        return null;
      }
      const ast = parse(syntax);
      if (!ast) {
        return null;
      }
      ctx.visiting.add(key);
      const value = sub(ast);
      ctx.visiting.delete(key);
      return value;
    }
    default:
      return null;
  }
};

/**
 * Clean up whitespace in a generated value.
 * @param value - The generated value.
 * @returns The cleaned value.
 */
const tidy = (value: string): string =>
  value
    .replace(/\s+/g, " ")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .replace(/\s+,/g, ",")
    .trim();

// A type is considered supported if any of these host properties accepts it,
// so that a type is not reported as unsupported only because its first host
// property is not supported
const MAX_HOSTS = 3;

type HostValue = {property: string; value: string};

/**
 * Find host properties for a type and generate values containing a sample.
 * @param target - The name of the target type (e.g. "foo" or "foo()").
 * @param sample - The value to use for the target type.
 * @param defs - The type and property definitions.
 * @returns Up to MAX_HOSTS property/value pairs (empty if none was found).
 */
const findHostValues = (
  target: string,
  sample: string,
  defs: Definitions,
): HostValue[] => {
  const memo = new Map<string, number>();
  const candidates: {property: string; distance: number; ast}[] = [];

  for (const [property, syntax] of defs.properties.entries()) {
    if (property.startsWith("-")) {
      continue;
    }
    const ast = parse(syntax);
    const distance = distanceTo(ast, target, defs, memo, new Set());
    if (distance < Infinity) {
      candidates.push({property, distance, ast});
    }
  }

  // Prefer properties which reference the type most directly
  candidates.sort(
    (a, b) => a.distance - b.distance || a.property.localeCompare(b.property),
  );

  const hosts: HostValue[] = [];
  for (const {property, ast} of candidates) {
    const value = generate(
      ast,
      defs,
      {target, sample, depth: 0, visiting: new Set()},
      memo,
    );
    if (value !== null && tidy(value).includes(sample)) {
      hosts.push({property, value: tidy(value)});
      if (hosts.length === MAX_HOSTS) {
        break;
      }
    }
  }

  return hosts;
};

/**
 * Get the keyword and function alternatives at the top level of a type
 * syntax (e.g. "round | scoop | <superellipse()>").
 * @param syntax - The type syntax.
 * @returns The names of the alternatives (functions are suffixed with "()").
 */
const getAlternatives = (syntax: string): string[] => {
  const names = new Set<string>();
  const visit = (node) => {
    if (node?.type !== "Group") {
      return;
    }
    if (node.terms.length === 1 || node.combinator === "|") {
      for (const t of node.terms) {
        if (
          t.type === "Keyword" ||
          (t.type === "Type" && t.name.endsWith("()"))
        ) {
          names.add(t.name);
        } else {
          visit(t);
        }
      }
    }
  };
  visit(parse(syntax));
  return [...names];
};

/**
 * Generate tests data for the CSS types defined in Webref.
 * @param specCSS - The specification CSS data from Webref.
 * @param ignoredSpecs - The URLs of the specs whose types should not be tested.
 * @param include - Optional filter: the BCD names of the types to test.
 * @returns A map of BCD identifiers (without "css.types.") to host property/value pairs.
 */
const getAutoTypeTests = (
  specCSS,
  ignoredSpecs: string[],
  include?: Set<string>,
): Map<string, HostValue[]> => {
  const defs: Definitions = {types: new Map(), properties: new Map()};
  for (const t of [...(specCSS.types || []), ...(specCSS.functions || [])]) {
    if (t.syntax && !defs.types.has(t.name)) {
      defs.types.set(t.name, t.syntax);
    }
  }
  for (const p of specCSS.properties || []) {
    if (p.syntax && !defs.properties.has(p.name)) {
      defs.properties.set(p.name, p.syntax);
    }
  }

  const tests = new Map<string, HostValue[]>();

  for (const t of [...(specCSS.types || []), ...(specCSS.functions || [])]) {
    if (ignoredSpecs.some((u) => t.href?.startsWith(u))) {
      continue;
    }
    const bcdName = t.name.replace(/\(\)$/, "");
    if (tests.has(bcdName) || (include && !include.has(bcdName))) {
      continue;
    }
    const syntax = defs.types.get(t.name);
    const ast = syntax && parse(syntax);
    if (!ast) {
      continue;
    }

    // Test for the type itself, using a minimal value of the type
    const sample = generate(
      ast,
      defs,
      {
        target: null,
        sample: "",
        depth: 0,
        visiting: new Set([`Type:${t.name}`]),
      },
      new Map(),
    );
    if (sample === null) {
      continue;
    }
    const hosts = findHostValues(t.name, tidy(sample), defs);
    if (!hosts.length) {
      continue;
    }
    tests.set(bcdName, hosts);

    // Tests for each keyword or function alternative of the type
    for (const alt of getAlternatives(syntax)) {
      const altName = alt.replace(/\(\)$/, "");
      if (include && !include.has(`${bcdName}.${altName}`)) {
        continue;
      }
      let altSample: string | null = alt;
      if (alt.endsWith("()")) {
        const altSyntax = defs.types.get(alt);
        altSample = altSyntax
          ? generate(
              parse(altSyntax),
              defs,
              {target: null, sample: "", depth: 0, visiting: new Set()},
              new Map(),
            )
          : null;
      }
      if (altSample === null) {
        continue;
      }
      const altHosts = findHostValues(t.name, tidy(altSample), defs);
      if (altHosts.length) {
        tests.set(`${bcdName}.${altName}`, altHosts);
      }
    }
  }

  return tests;
};

export {getAutoTypeTests};
