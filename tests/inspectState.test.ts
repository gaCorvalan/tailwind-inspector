import assert from "node:assert/strict";
import { test } from "node:test";
import {
  initialInspectState,
  reduceInspect,
  type ElementSnapshot,
  type InspectState,
} from "../src/inspectState.ts";

const button: ElementSnapshot = { tagName: "button", classTokens: ["px-2", "px-2"] };
const link: ElementSnapshot = { tagName: "a", classTokens: ["underline"] };

test("toggle enters and leaves inspecting and keeps the selection", () => {
  const off: InspectState = { mode: "off", selection: button };
  const inspecting = reduceInspect(off, { type: "toggle" });
  assert.notEqual(inspecting, off);
  assert.deepEqual(off, { mode: "off", selection: button });
  assert.deepEqual(inspecting, {
    mode: "inspecting",
    hover: null,
    selection: button,
  });
  assert.equal(inspecting.selection, button);

  const closed = reduceInspect(inspecting, { type: "toggle" });
  assert.notEqual(closed, inspecting);
  assert.deepEqual(inspecting, {
    mode: "inspecting",
    hover: null,
    selection: button,
  });
  assert.deepEqual(closed, { mode: "off", selection: button });
  assert.equal(closed.selection, button);

  const opened = reduceInspect(initialInspectState, { type: "toggle" });
  assert.deepEqual(opened, { mode: "inspecting", hover: null, selection: null });
});

test("hover and select do nothing while inspect mode is off", () => {
  const off: InspectState = { mode: "off", selection: button };
  const hovered = reduceInspect(off, { type: "hover", snapshot: link });
  const selected = reduceInspect(off, { type: "select", snapshot: link });

  assert.notEqual(hovered, off);
  assert.notEqual(selected, off);
  assert.deepEqual(off, { mode: "off", selection: button });
  assert.deepEqual(hovered, { mode: "off", selection: button });
  assert.deepEqual(selected, { mode: "off", selection: button });
  assert.equal(hovered.selection, button);
  assert.equal(selected.selection, button);
});

test("hover while inspecting updates hover and leaves the selection", () => {
  const inspecting: InspectState = {
    mode: "inspecting",
    hover: null,
    selection: button,
  };
  const hovered = reduceInspect(inspecting, { type: "hover", snapshot: link });
  assert.notEqual(hovered, inspecting);
  assert.deepEqual(inspecting, {
    mode: "inspecting",
    hover: null,
    selection: button,
  });
  assert.deepEqual(hovered, {
    mode: "inspecting",
    hover: link,
    selection: button,
  });
  if (hovered.mode !== "inspecting") return;
  assert.equal(hovered.hover, link);
  assert.equal(hovered.selection, button);

  const cleared = reduceInspect(hovered, { type: "hover", snapshot: null });
  assert.deepEqual(cleared, {
    mode: "inspecting",
    hover: null,
    selection: button,
  });
});

test("select while inspecting stores that snapshot as selection and hover", () => {
  const inspecting: InspectState = {
    mode: "inspecting",
    hover: button,
    selection: null,
  };
  const selected = reduceInspect(inspecting, { type: "select", snapshot: link });
  assert.notEqual(selected, inspecting);
  assert.deepEqual(inspecting, {
    mode: "inspecting",
    hover: button,
    selection: null,
  });
  assert.deepEqual(selected, {
    mode: "inspecting",
    hover: link,
    selection: link,
  });
  if (selected.mode !== "inspecting") return;
  assert.equal(selected.hover, link);
  assert.equal(selected.selection, link);
});

test("escape leaves inspecting and keeps the selection", () => {
  const inspecting: InspectState = {
    mode: "inspecting",
    hover: link,
    selection: button,
  };
  const closed = reduceInspect(inspecting, { type: "escape" });
  assert.notEqual(closed, inspecting);
  assert.deepEqual(inspecting, {
    mode: "inspecting",
    hover: link,
    selection: button,
  });
  assert.deepEqual(closed, { mode: "off", selection: button });
  assert.equal(closed.selection, button);

  const off: InspectState = { mode: "off", selection: button };
  const stillOff = reduceInspect(off, { type: "escape" });
  assert.notEqual(stillOff, off);
  assert.deepEqual(off, { mode: "off", selection: button });
  assert.deepEqual(stillOff, { mode: "off", selection: button });
  assert.equal(stillOff.selection, button);
});
