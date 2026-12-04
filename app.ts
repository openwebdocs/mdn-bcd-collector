import https from "node:https";
import http from "node:http";
import querystring from "node:querystring";

import fs from "fs-extra";
import bcd from "@mdn/browser-compat-data" with {type: "json"};
const bcdBrowsers = bcd.browsers;
import esMain from "es-main";
import express, {Request, Response, NextFunction} from "express";
import {expressCspHeader, INLINE, SELF, EVAL} from "express-csp-header";
import cookieParser from "cookie-parser";
import expressSession from "express-session";
import expressLayouts from "express-ejs-layouts";
import yargs from "yargs";
import {hideBin} from "yargs/helpers";
import {Octokit} from "@octokit/rest";

import logger from "./lib/logger.js";
import * as exporter from "./lib/exporter.js";
import {getStorage} from "./lib/storage.js";
import {parseUA} from "./lib/ua-parser.js";
import Tests from "./lib/tests.js";
import appVersion from "./lib/app-version.js";
import parseResults from "./lib/results.js";
import getSecrets from "./lib/secrets.js";
import {Report, ReportStore, Extensions, Exposure} from "./types/types.js";
import {coverageData} from "./scripts/release-stats.js";
import {FlagStatement} from "@mdn/browser-compat-data/types";

type RequestWithSession = Request & {
  session: expressSession.Session;
  sessionID: string;
};

/* node:coverage disable */
const browserExtensions = await fs.readJson(
  new URL("./browser-extensions.json", import.meta.url),
);
const flagList = await fs.readJson(
  new URL("./custom/flags.json", import.meta.url),
);
/* node:coverage enable */

const secrets = await getSecrets();
const storage = getStorage(appVersion);

const tests = new Tests({
  tests: await fs.readJson(new URL("./tests.json", import.meta.url)),
  httpOnly: process.env.NODE_ENV !== "production",
});

/**
 * Creates a report object based on the provided results and request.
 * @param results - The test results.
 * @param req - The request object.
 * @returns - The report object.
 */
const createReport = (results: ReportStore, req: Request): Report => {
  const {extensions, ...testResults} = results;
  return {
    __version: appVersion,
    results: testResults,
    extensions: extensions || [],
    userAgent: req.get("User-Agent") || "",
    preview: !!req?.body?.preview,
    flags: JSON.parse(decodeURIComponent(req?.body?.flags || "[]")) || [],
  };
};

const app = express();

// Cross-Origin policies
const headers: Record<string, string> = {
  "Cross-Origin-Embedder-Policy": "require-corp",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Cross-Origin-Opener-Policy": "same-origin",
};

/**
 * Options for setting static headers in the response.
 * setHeaders - A function that sets the headers in the response.
 */
const staticOptions = {
  /**
   * Sets headers in the response.
   * @param res - The response object.
   */
  setHeaders: (res: Response) => {
    for (const h of Object.keys(headers)) {
      res.set(h, headers[h]);
    }
  },
};

// Layout config
app.set("views", "./views");
app.set("view engine", "ejs");
app.use(expressLayouts);
app.set("layout extractScripts", true);

// Additional config
app.use(cookieParser(secrets.cookies));
app.use(
  expressSession({
    secret: secrets.cookies,
    resave: true,
    saveUninitialized: true,
    cookies: {secure: true},
  }),
);
app.use(express.urlencoded({extended: true}));
app.use(express.json({limit: "32mb"}));
app.use(express.static("static", staticOptions));
app.use(express.static("generated", staticOptions));

app.locals.appVersion = appVersion;
app.locals.dev = process.env.NODE_ENV !== "production";
app.locals.bcdVersion = bcd.__meta.version;
app.locals.browserExtensions = browserExtensions;

// Get user agent
app.use((req: Request, res: Response, next: NextFunction) => {
  const ua = req.get("User-Agent");
  res.locals.browser = ua ? parseUA(ua, bcdBrowsers) : null;
  next();
});

// Set Content Security Policy
app.use(
  expressCspHeader({
    directives: {
      "script-src": [SELF, INLINE, EVAL, "http://cdnjs.cloudflare.com"],
    },
  }),
);

// Set COOP/COEP
app.use((req: Request, res: Response, next: NextFunction) => {
  for (const h of Object.keys(headers)) {
    res.setHeader(h, headers[h]);
  }
  next();
});

// Backend API

app.post("/api/get", (req: Request, res: Response) => {
  const testSelection = (req.body.testSelection || "").replace(/\./g, "/");
  const queryParams = {
    selenium: req.body.selenium,
    ignore: req.body.ignore,
    exposure: req.body.limitExposure,
    preview: req.body.preview,
    flag1_type: req.body.flag1_type,
    flag1_name: req.body.flag1_name,
    flag1_value_to_set: req.body.flag1_value_to_set,
    flag2_type: req.body.flag2_type,
    flag2_name: req.body.flag2_name,
    flag2_value_to_set: req.body.flag2_value_to_set,
  };

  const query = querystring.encode(
    Object.fromEntries(Object.entries(queryParams).filter(([, v]) => !!v)),
  );
  res.redirect(`/tests/${testSelection}${query ? `?${query}` : ""}`);
});

app.post(
  "/api/results",
  async (req: Request, res: Response, next: NextFunction) => {
    if (!req.is("json")) {
      res.status(400).send("body should be JSON");
      return;
    }

    if (Array.isArray(req.query.for) || req.query.for === undefined) {
      res.status(400).send("for should be a single string");
      return;
    }

    let url;
    let results;
    try {
      [url, results] = parseResults(req.query.for as string, req.body);
    } catch (error) {
      res.status(400).send((error as Error).message);
      return;
    }

    try {
      await storage.put((req as RequestWithSession).session.id, url, results);
      res.status(201).end();
    } catch (e) {
      next(e);
    }
  },
);

app.get("/api/results", async (req: Request, res: Response) => {
  const results = await storage.getAll((req as RequestWithSession).session.id);
  res.status(200).json(createReport(results, req));
});

app.post("/api/browserExtensions", async (req: Request, res: Response) => {
  if (!req.is("json")) {
    res.status(400).send("body should be JSON");
    return;
  }

  let extData: string[] = [];

  try {
    extData =
      ((await storage.get(
        (req as RequestWithSession).session.id,
        "extensions",
      )) as Extensions) || [];
  } catch (e) {
    // We probably don't have any extension data yet
  }

  if (!Array.isArray(req.body)) {
    res.status(400).send("body should be an array of strings");
    return;
  }

  extData.push(...req.body);
  await storage.put(
    (req as RequestWithSession).session.id,
    "extensions",
    extData,
  );
  res.status(201).end();
});

// Test Resources

// api.EventSource
app.get("/eventstream", (req: Request, res: Response) => {
  res.header("Content-Type", "text/event-stream");
  res.send(
    'event: ping\ndata: Hello world!\ndata: {"foo": "bar"}\ndata: Goodbye world!',
  );
});

// Views

app.get("/", (req: Request, res: Response) => {
  res.render("index", {
    tests: tests.listEndpoints(),
    // Only suggest flags for the current browser or suggest none
    flags: flagList[res.locals.browser.browser.id] || [],
    selenium: req.query.selenium,
    ignore: req.query.ignore,
  });
});

app.get("/stats", async (req: Request, res: Response) => {
  res.render("stats", {coverageData});
});

app.get("/stats.json", async (req: Request, res: Response) => {
  res.status(200).json(coverageData);
});

/* node:coverage disable */
app.get(
  "/download/:filename",
  async (req: Request, res: Response, next: NextFunction) => {
    const data = await storage.readFile(req.params.filename);

    try {
      res.setHeader("content-type", "application/json;charset=UTF-8");
      res.setHeader("content-disposition", "attachment");
      res.send(data);
    } catch (e) {
      next(e);
    }
  },
);

// Accept both GET and POST requests. The form uses POST, but selenium.ts
// instead simply navigates to /export.
app.all("/export", async (req: Request, res: Response, next: NextFunction) => {
  const github = !!req.body?.github;
  const results = await storage.getAll((req as RequestWithSession).session.id);

  if (!results) {
    res.status(400).render("export", {
      title: "Export Failed",
      description:
        "Export failed because there were no results for your session.",
      url: null,
    });
  }

  try {
    const report = createReport(results, req);
    if (github) {
      const token = secrets.github.token;
      if (token) {
        try {
          const octokit = new Octokit({auth: `token ${token}`});
          const {url} = await exporter.exportAsPR(report, octokit);
          res.render("export", {
            title: "Exported to GitHub",
            description: url,
            url,
          });
        } catch (e) {
          logger.error(e);
          res.status(500).render("export", {
            title: "GitHub Export Failed",
            description: "[GitHub Export Failed]",
            url: null,
          });
        }
      } else {
        res.render("export", {
          title: "GitHub Export Disabled",
          description: "[No GitHub Token, GitHub Export Disabled]",
          url: null,
        });
      }
    } else {
      const {filename, buffer} = exporter.getReportMeta(report);
      await storage.saveFile(filename, buffer);
      res.render("export", {
        title: "Exported for download",
        description: filename,
        url: `/download/${filename}`,
      });
    }
  } catch (e) {
    next(e);
  }
});
/* node:coverage disable */

app.all(/\/tests\/(.*)/, (req: Request, res: Response) => {
  const ident = req.params["0"].replace(/\//g, ".");
  const ignoreIdents = req.query.ignore
    ? typeof req.query.ignore === "string"
      ? req.query.ignore.split(",").filter((s) => s)
      : req.query.ignore
    : [];
  const foundTests = tests.getTests(
    ident,
    req.query.exposure as Exposure | undefined,
    ignoreIdents as string[],
  );

  const flags: FlagStatement[] = [];

  if (req.query.flag1_name) {
    flags.push({
      type: req.query.flag1_type as "preference" | "runtime_flag",
      name: String(req.query.flag1_name).trim(),
      value_to_set: String(req.query.flag1_value_to_set).trim(),
    });
  }

  if (req.query.flag2_name) {
    flags.push({
      type: req.query.flag2_type as "preference" | "runtime_flag",
      name: String(req.query.flag2_name).trim(),
      value_to_set: String(req.query.flag2_value_to_set).trim(),
    });
  }

  if (foundTests && foundTests.length) {
    res.render("tests", {
      title: `${ident || "All Tests"}`,
      ident,
      tests: foundTests,
      resources: tests.resources,
      selenium: req.query.selenium,
      github: !!secrets.github.token,
      isPreview: req.query.preview,
      flags: encodeURIComponent(JSON.stringify(flags)),
    });
  } else {
    res.status(404).render("testnotfound", {
      ident,
      suggestion: tests.didYouMean(ident),
      query: querystring.encode(req.query as any),
      queryNoExposure: querystring.encode({
        ...req.query,
        exposure: undefined,
      } as any),
      exposure: req.query.exposure,
    });
  }
});

// Page Not Found Handler
app.use((req: Request, res: Response) => {
  res.status(404).render("error", {
    title: `Page Not Found`,
    message: "The requested page was not found.",
    url: req.url,
  });
});

/* node:coverage disable */
if (esMain(import.meta)) {
  const {argv}: {argv: any} = yargs(hideBin(process.argv)).command(
    "$0",
    "Run the mdn-bcd-collector server",
    (yargs) => {
      yargs
        .option("https-cert", {
          describe: "HTTPS cert chains in PEM format",
          type: "string",
        })
        .option("https-key", {
          describe: "HTTPS private keys in PEM format",
          type: "string",
        })
        .option("https-port", {
          describe: "HTTPS port (requires cert and key)",
          type: "number",
          default: 8443,
        })
        .option("port", {
          describe: "HTTP port",
          type: "number",
          default: process.env.PORT ? +process.env.PORT : 8080,
        });
    },
  );

  http.createServer(app).listen(argv.port);
  logger.info(`Listening on port ${argv.port} (HTTP)`);
  if (argv.httpsCert && argv.httpsKey) {
    const options = {
      cert: fs.readFileSync(argv.httpsCert),
      key: fs.readFileSync(argv.httpsKey),
    };
    https.createServer(options, app).listen(argv.httpsPort);
    logger.info(`Listening on port ${argv.httpsPort} (HTTPS)`);
  }
  logger.info("Press Ctrl+C to quit.");
}
/* node:coverage enable */

export {app, appVersion as version};
