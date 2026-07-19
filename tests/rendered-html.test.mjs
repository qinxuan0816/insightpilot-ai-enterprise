import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

test("renders development preview metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  assert.match(await response.text(), developmentPreviewMeta);
});

test("maps every visible workspace record to a dedicated analysis profile", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const expectedRecords = ["enterprise expansion", "emea services", "new logo revenue", "north america enterprise", "emea enterprise", "apac commercial", "q3 base case", "q3 upside case", "q3 risk case", "week 28 business review", "q3 forecast pack", "emea margin deep dive", "net revenue", "gross margin", "pipeline coverage", "forecast accuracy"];
  for (const record of expectedRecords) assert.match(source, new RegExp("[\"']"+record+"[\"']", "i"));
  assert.match(source, /recordProfiles\[title\.toLowerCase\(\)\]/);
});

test("record profiles expose distinct KPI and driver values", async () => {
  const source = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  for (const value of ["+$840K", "-$310K", "108%", "86%", "$41.2M", "$35.9M", "67.2%", "3.4×", "94.6%"]) assert.equal(source.includes(value), true, "missing distinct profile value: "+value);
});
