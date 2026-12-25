import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { retiredAdventResponse } from "../lib/advent-offline.mjs";

const request = (path, method, headers) =>
  new Request("https://otto-druck.de" + path, { method, headers });

test("Cloudflare invokes the guarded Worker before assets on the exact live prefix", () => {
  const config = readFileSync(new URL("../vite.config.ts", import.meta.url), "utf8");
  assert.match(config, /main: "\.\/worker\/index\.ts"/);
  assert.match(config, /run_worker_first: \["\/weihnachten26", "\/weihnachten26\/\*"\]/);
  const worker = readFileSync(new URL("../worker/index.ts", import.meta.url), "utf8");
  assert.match(worker, /retiredAdventResponse\(args\[0\]\) \?\? vinext\.fetch\(\.\.\.args\)/);
});

test("Live root, redirects, asset, archive, and release API return empty 410 for all methods", async () => {
  for (const path of [
    "/weihnachten26", "/weihnachten26/", "/weihnachten26/index.html",
    "/weihnachten26/manifest.webmanifest?check=1", "/weihnachten26/edition/boot.mjs",
    "/weihnachten26/archiv/example/asset.bin", "/weihnachten26/tage/01/karte.bin",
    "/weihnachten26/freigaben", "/weihnachten26/freigaben/",
    "/%77eihnachten26/manifest.webmanifest", "/weihnachten26/%zz",
  ]) {
    for (const method of ["GET", "HEAD", "OPTIONS"]) {
      const response = retiredAdventResponse(request(path, method, { Range: "bytes=0-31" }));
      assert.equal(response?.status, 410, method + " " + path);
      assert.equal(response.headers.get("location"), null);
      assert.match(response.headers.get("cache-control"), /no-store/);
      assert.equal(await response.text(), "");
    }
  }
});

test("company pages and the separate test calendar are untouched", () => {
  for (const path of [
    "/", "/kontakt", "/produkte", "/api/kontakt", "/weihnachten26-test",
    "/weihnachten26-test/", "/weihnachten26-test/edition/calendar.bin",
    "/weihnachten260/", "/sonstiges/weihnachten26/",
  ]) assert.equal(retiredAdventResponse(request(path, "GET")), null, path);
});
