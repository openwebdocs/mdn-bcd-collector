import bcd from "@mdn/browser-compat-data" with {type: "json"};
import esMain from "es-main";
import fs from "fs-extra";
import idl from "@webref/idl";
import css from "@webref/css";
import elements from "@webref/elements";
import {getIntrinsics} from "es-scraper";
import * as wasmFeatures from "wasm-feature-detect";

import customIDL from "../custom/idl/index.js";

import {build as buildAPI} from "./api.js";
import {build as buildCSS} from "./css.js";
import {build as buildElements} from "./elements.js";
import {build as buildJS} from "./javascript.js";
import {build as buildWasm} from "./webassembly.js";
import {customTests} from "./common.js";

import type {IDLFiles} from "../types/types.js";
import appVersion from "../lib/app-version.js";

const customCSS = await fs.readJson(
  new URL("../custom/css.json", import.meta.url),
);
const customElements = await fs.readJson(
  new URL("../custom/elements.json", import.meta.url),
);
const customJS = await fs.readJson(
  new URL("../custom/js.json", import.meta.url),
);

/**
 * Get the identifiers of all the CSS types in BCD.
 * @returns The identifiers, without the "css.types." prefix.
 */
const getBCDTypes = (): Set<string> => {
  const keys = new Set<string>();
  const walk = (data, path: string[]) => {
    for (const [key, value] of Object.entries(data)) {
      if (key === "__compat" || !value || typeof value !== "object") {
        continue;
      }
      keys.add([...path, key].join("."));
      walk(value, [...path, key]);
    }
  };
  walk(bcd.css.types, []);
  return keys;
};

/* node:coverage disable */
/**
 * Builds the tests.
 */
const build = async () => {
  const specIDLs: IDLFiles = await idl.parseAll();
  const specCSS = await css.listAll();
  const specElements = await elements.listAll();
  const specJS = await getIntrinsics();

  const tests = Object.assign(
    {
      __version: appVersion,
      __resources: customTests.__resources,
    },
    await buildAPI(specIDLs, customIDL, specElements),
    await buildCSS(specCSS, customCSS, getBCDTypes()),
    await buildElements(specElements, customElements),
    await buildJS(specJS, customJS),
    await buildWasm(wasmFeatures),
  );

  await fs.writeJson(new URL("../tests.json", import.meta.url), tests);
};

if (esMain(import.meta)) {
  await build();
}
/* node:coverage enable */
