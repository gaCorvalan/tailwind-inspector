import assert from "node:assert/strict";
import { test } from "node:test";
import { readClassTokens } from "../src/classTokens.ts";

test("empty and whitespace-only class attributes have no tokens", () => {
  assert.deepEqual(readClassTokens(""), []);
  assert.deepEqual(readClassTokens("   "), []);
  assert.deepEqual(readClassTokens(" \n\t "), []);
});

test("tokens keep order and duplicates", () => {
  assert.deepEqual(readClassTokens("flex p-4 flex"), ["flex", "p-4", "flex"]);
});

test("newlines and tabs split tokens the same way as spaces", () => {
  assert.deepEqual(readClassTokens("flex\tp-4\nflex"), ["flex", "p-4", "flex"]);
  assert.deepEqual(readClassTokens("flex\r\np-4\rflex"), ["flex", "p-4", "flex"]);
});
