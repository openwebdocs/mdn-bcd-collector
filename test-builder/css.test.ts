import {describe, it} from "node:test";
import assert from "node:assert/strict";

import {build} from "./css.js";

describe("build (CSS)", () => {
  it("valid input", async () => {
    const webrefCSS = {
      properties: [
        {name: "font-family", href: "https://foo.bar"},
        {
          name: "font-weight",
          href: "https://foo.bar",
          syntax: "<font-weight-absolute> | bolder | lighter",
        },
        {name: "grid", href: "https://foo.bar"},
      ],
      selectors: [
        {name: "+", href: "https://foo.bar"},
        {name: ":nth-of-type()", href: "https://foo.bar"},
      ],
      types: [],
      atrules: [],
    };

    const customCSS = {
      properties: {
        "font-family": {
          __values: ["emoji", "system-ui"],
          __additional_values: {
            historic: ["sans-serif", "serif"],
          },
        },
        zoom: {},
      },
      selectors: {
        "::-webkit-progress-bar": {},
      },
      types: {},
      "at-rules": {},
    };

    assert.deepEqual(await build(webrefCSS, customCSS), {
      "css.properties.font-family": {
        code: 'bcd.testCSSProperty("font-family")',
        exposure: ["Window"],
      },
      "css.properties.font-family.emoji": {
        code: 'bcd.testCSSProperty("font-family", "emoji")',
        exposure: ["Window"],
      },
      "css.properties.font-family.historic": {
        code: 'bcd.testCSSProperty("font-family", "sans-serif") && bcd.testCSSProperty("font-family", "serif")',
        exposure: ["Window"],
      },
      "css.properties.font-family.system-ui": {
        code: 'bcd.testCSSProperty("font-family", "system-ui")',
        exposure: ["Window"],
      },
      "css.properties.font-weight": {
        code: 'bcd.testCSSProperty("font-weight")',
        exposure: ["Window"],
      },
      "css.properties.font-weight.bolder": {
        code: 'bcd.testCSSProperty("font-weight", "bolder")',
        exposure: ["Window"],
      },
      "css.properties.font-weight.lighter": {
        code: 'bcd.testCSSProperty("font-weight", "lighter")',
        exposure: ["Window"],
      },
      "css.properties.grid": {
        code: 'bcd.testCSSProperty("grid")',
        exposure: ["Window"],
      },
      "css.properties.zoom": {
        code: 'bcd.testCSSProperty("zoom")',
        exposure: ["Window"],
      },
      "css.selectors.-webkit-progress-bar": {
        code: 'bcd.testCSSSelector("::-webkit-progress-bar")',
        exposure: ["Window"],
      },
      "css.selectors.next-sibling": {
        code: 'bcd.testCSSSelector("+")',
        exposure: ["Window"],
      },
      "css.selectors.nth-of-type": {
        code: 'bcd.testCSSSelector(":nth-of-type()")',
        exposure: ["Window"],
      },
    });
  });

  it("with custom test", async () => {
    const css = {
      properties: [{name: "foo", href: "https://foo.bar"}],
      selectors: [],
      types: [],
      atrules: [],
    };

    assert.deepEqual(
      await build(css, {
        properties: {},
        selectors: {},
        types: {},
        "at-rules": {},
      }),
      {
        "css.properties.foo": {
          code: `(function () {
  return 1;
})();
`,
          exposure: ["Window"],
        },
      },
    );
  });

  it("double-defined property", async () => {
    const css = {
      properties: [{name: "foo", href: "https://foo.bar"}],
      selectors: [],
      types: [],
      "at-rules": [],
    };

    await assert.rejects(
      build(css, {properties: {foo: {}}, selectors: {}}),
      /Custom CSS property already known: foo$/,
    );
  });

  it("double-defined property value", async () => {
    const css = {
      properties: [
        {
          name: "foo",
          href: "https://foo.bar",
          syntax: "bar",
        },
      ],
      selectors: [],
      types: [],
      atrules: [],
    };

    await assert.rejects(
      build(css, {properties: {foo: {_values: ["bar"]}}, selectors: {}}),
      /Custom CSS property already known: foo$/,
    );

    const customCSS = {
      properties: {
        foo: {
          __values: ["bar"],
          __additional_values: {bar: "bar"},
        },
      },
      selectors: {},
      types: {},
      "at-rules": {},
    };

    await assert.rejects(
      build({properties: [], selectors: [], types: []}, customCSS),
      /CSS property value is double-defined in custom CSS: foo.bar$/,
    );
  });

  it("double-defined property value", async () => {
    const webrefCSS = {
      properties: [
        {
          name: "foo",
          href: "https://foo.bar",
          syntax: "bar",
        },
      ],
      selectors: [],
      types: [],
      atrules: [],
    };

    const customCSS = {
      properties: {foo: {_values: ["bar"]}},
      selectors: {},
      types: {},
      atRules: {},
    };

    await assert.rejects(
      build(webrefCSS, customCSS),
      /Custom CSS property already known: foo$/,
    );
  });

  it("__additional_values overwrites spec value", async () => {
    const webrefCSS = {
      properties: [
        {
          name: "one",
          href: "https://foo.bar",
          syntax: "two",
        },
      ],
      selectors: [],
      types: [],
      atrules: [],
    };

    const customCSS = {
      properties: {one: {__additional_values: {two: "1em two"}}},
      selectors: {},
      types: {},
      "at-rules": {},
    };

    assert.deepEqual(await build(webrefCSS, customCSS), {
      "css.properties.one": {
        code: 'bcd.testCSSProperty("one")',
        exposure: ["Window"],
      },
      "css.properties.one.two": {
        code: 'bcd.testCSSProperty("one", "1em two")',
        exposure: ["Window"],
      },
    });
  });

  it("double-defined selector", async () => {
    const css = {
      properties: [],
      selectors: [{name: "foo", href: "https://foo.bar"}],
      types: [],
      "at-rules": [],
    };

    await assert.rejects(
      build(css, {properties: {}, selectors: {foo: {}}}),
      /Custom CSS selector already known: foo$/,
    );
  });

  it("invalid import", async (t) => {
    const mockedLog = t.mock.method(console, "error", () => {});
    const css = {
      properties: [{name: "bar", href: "https://foo.bar"}],
      selectors: [],
      types: [],
      atrules: [],
    };

    const error =
      "Test is malformed: <%css.properties.foo:a%> is an invalid import reference";

    assert.deepEqual(
      await build(css, {
        properties: {},
        selectors: {},
        types: {},
        "at-rules": {},
      }),
      {
        "css.properties.bar": {
          code: `(function () {
  throw "${error}";
})();
`,
          exposure: ["Window"],
        },
      },
    );
    assert.equal(mockedLog.mock.callCount(), 1);
    assert.deepEqual(mockedLog.mock.calls[0].arguments, [
      "css.properties.foo",
      error,
    ]);
  });

  describe("types generated from Webref", () => {
    const webrefCSS = {
      properties: [
        {
          name: "corner-shape",
          href: "https://foo.bar",
          syntax: "<corner-shape-value>{1,4}",
        },
        {
          name: "background-image",
          href: "https://foo.bar",
          syntax: "<bg-image>#",
        },
      ],
      selectors: [],
      types: [
        {
          name: "corner-shape-value",
          href: "https://foo.bar",
          syntax: "round | bevel | <superellipse()>",
        },
        {name: "bg-image", href: "https://foo.bar", syntax: "none | <image>"},
        {
          name: "image",
          href: "https://foo.bar",
          syntax: "<url> | <gradient>",
        },
        {
          name: "gradient",
          href: "https://foo.bar",
          syntax: "<linear-gradient()>",
        },
      ],
      functions: [
        {
          name: "superellipse()",
          href: "https://foo.bar",
          syntax: "superellipse( <number> | infinity )",
        },
        {
          name: "linear-gradient()",
          href: "https://foo.bar",
          syntax: "linear-gradient( [ <angle> , ]? <color># )",
        },
      ],
      atrules: [],
    };
    const customCSS = {
      properties: {},
      selectors: {},
      types: {},
      "at-rules": {},
    };
    const getHosts = (test) =>
      JSON.parse(test.code.match(/var hosts = (.*);/)[1]);

    it("generates tests for types and their values", async () => {
      const tests = await build(webrefCSS, customCSS);

      assert.deepEqual(getHosts(tests["css.types.corner-shape-value"]), [
        ["corner-shape", "round"],
      ]);
      assert.deepEqual(getHosts(tests["css.types.corner-shape-value.bevel"]), [
        ["corner-shape", "bevel"],
      ]);
      assert.deepEqual(getHosts(tests["css.types.superellipse"]), [
        ["corner-shape", "superellipse(1)"],
      ]);
      assert.deepEqual(getHosts(tests["css.types.gradient.linear-gradient"]), [
        ["background-image", "linear-gradient(red)"],
      ]);
    });

    it("returns null if no host property is supported", async () => {
      const tests = await build(webrefCSS, customCSS);
      const bcd = {
        testCSSProperty: (name: string, value?: string) => ({
          result: name === "corner-shape" && value === undefined ? false : true,
        }),
      };
      const run = (code: string) => new Function("bcd", `return ${code}`)(bcd);

      assert.equal(
        run(tests["css.types.corner-shape-value"].code).result,
        null,
      );
    });

    it("prefers custom/css.json and filters by BCD identifiers", async () => {
      const tests = await build(
        webrefCSS,
        {
          ...customCSS,
          types: {
            "corner-shape-value": {property: "corner-shape", value: "scoop"},
          },
        },
        new Set(["corner-shape-value", "corner-shape-value.bevel"]),
      );

      assert.equal(
        tests["css.types.corner-shape-value"].code,
        'bcd.testCSSProperty("corner-shape", "scoop")',
      );
      assert.deepEqual(getHosts(tests["css.types.corner-shape-value.bevel"]), [
        ["corner-shape", "bevel"],
      ]);
      assert.equal(tests["css.types.corner-shape-value.round"], undefined);
      assert.equal(tests["css.types.superellipse"], undefined);
    });
  });
});
