import { readClassTokens } from "./classTokens.js";
import {
  initialInspectState,
  reduceInspect,
  type ElementSnapshot,
  type InspectState,
} from "./inspectState.js";

(() => {
const INSTALL_FLAG = "__tailwindInspectorInstalled";
const HOVER_LABEL_TOKEN_LIMIT = 3;

const INSPECTOR_STYLES = `
.highlight {
  position: fixed;
  box-sizing: border-box;
  z-index: 2147483646;
  pointer-events: none;
  outline: 2px solid #7c3aed;
  outline-offset: 0;
}

.highlight[hidden] {
  display: none;
}

.label {
  position: absolute;
  left: 0;
  top: 0;
  transform: translateY(-100%);
  margin: 0;
  max-width: 320px;
  overflow: hidden;
  padding: 2px 6px;
  border-radius: 4px 4px 0 0;
  background: #7c3aed;
  color: #ffffff;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  text-overflow: ellipsis;
  pointer-events: none;
}

.label.inside {
  transform: none;
  border-radius: 0 0 4px 4px;
}

.panel {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 2147483647;
  box-sizing: border-box;
  min-width: 240px;
  max-width: 360px;
  margin: 0;
  padding: 12px 14px;
  border: 1px solid #a1a1aa;
  border-radius: 10px;
  background: #ffffff;
  color: #18181b;
  box-shadow: 0 12px 32px rgb(24 24 27 / 18%);
  pointer-events: auto;
  font-family: ui-sans-serif, system-ui, sans-serif;
  font-size: 13px;
  line-height: 1.4;
}

.panel[hidden] {
  display: none;
}

.title {
  margin: 0 0 8px;
  font-size: 14px;
  font-weight: 600;
  line-height: 1.3;
}

.message,
.tag {
  margin: 0;
}

.tag:not([hidden]) + .message {
  margin-top: 8px;
}

.tag {
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-weight: 600;
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.chips:empty {
  display: none;
}

.chip {
  display: inline-block;
  max-width: 100%;
  box-sizing: border-box;
  padding: 2px 8px;
  border: 1px solid #e4e4e7;
  border-radius: 999px;
  background: #f4f4f5;
  color: #18181b;
  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
`;

install();

function install(): void {
  if (inspectorIsInstalled()) return;
  const root = document.documentElement;
  if (root === null) {
    console.error(new Error("Tailwind Inspector could not find the document element."));
    return;
  }

  markInspectorInstalled();
  startInspector(root);
}

function startInspector(root: HTMLElement): void {
  let state: InspectState = initialInspectState;
  let hoveredElement: WeakRef<Element> | null = null;
  let shownMode: InspectState["mode"] | null = null;
  let shownSelection: ElementSnapshot | null = null;

  const host = document.createElement("tailwind-inspector-root");
  sealHost(host);
  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = INSPECTOR_STYLES;

  const highlight = document.createElement("div");
  highlight.className = "highlight";
  highlight.hidden = true;
  highlight.setAttribute("aria-hidden", "true");
  const label = document.createElement("p");
  label.className = "label";
  highlight.append(label);

  const panel = document.createElement("section");
  panel.className = "panel";
  panel.hidden = true;
  const title = document.createElement("p");
  title.id = "title";
  title.className = "title";
  title.textContent = "Tailwind Inspector";
  panel.setAttribute("aria-labelledby", title.id);
  const details = document.createElement("div");
  details.setAttribute("aria-live", "polite");
  const tagLine = document.createElement("p");
  tagLine.className = "tag";
  tagLine.hidden = true;
  const message = document.createElement("p");
  message.className = "message";
  message.textContent = "No element selected";
  const chips = document.createElement("div");
  chips.className = "chips";
  details.append(tagLine, message, chips);
  panel.append(title, details);
  shadow.append(style, highlight, panel);
  root.append(host);

  function isInspectorElement(element: Element): boolean {
    return element === host || element.getRootNode() === shadow;
  }

  function pageElementAt(x: number, y: number): Element | null {
    const stack = document.elementsFromPoint(x, y);
    for (const element of stack) {
      if (isInspectorElement(element)) continue;
      return element;
    }
    return null;
  }

  function snapshotFromElement(element: Element): ElementSnapshot {
    const classAttribute = element.getAttribute("class") ?? "";
    return {
      tagName: element.tagName.toLowerCase(),
      classTokens: readClassTokens(classAttribute),
    };
  }

  function placeHighlight(element: Element, snapshot: ElementSnapshot): void {
    const rect = element.getBoundingClientRect();
    highlight.hidden = false;
    highlight.style.left = `${rect.left}px`;
    highlight.style.top = `${rect.top}px`;
    highlight.style.width = `${Math.max(rect.width, 0)}px`;
    highlight.style.height = `${Math.max(rect.height, 0)}px`;
    label.textContent = formatHoverLabel(snapshot);
    label.classList.toggle("inside", rect.top < label.offsetHeight + 4);
  }

  function renderHighlight(): void {
    if (state.mode !== "inspecting" || state.hover === null) {
      highlight.hidden = true;
      return;
    }
    const element = hoveredElement?.deref();
    if (element === undefined || !element.isConnected) {
      highlight.hidden = true;
      return;
    }
    placeHighlight(element, state.hover);
  }

  function renderPanel(): void {
    const visible = state.mode === "inspecting" || state.selection !== null;
    panel.hidden = !visible;
    if (shownMode === state.mode && shownSelection === state.selection) return;
    shownMode = state.mode;
    shownSelection = state.selection;

    const selection = state.selection;
    chips.replaceChildren();
    if (selection === null) {
      tagLine.hidden = true;
      tagLine.textContent = "";
      message.hidden = false;
      message.textContent = "No element selected";
      return;
    }

    tagLine.hidden = false;
    tagLine.textContent = selection.tagName;
    if (selection.classTokens.length === 0) {
      message.hidden = false;
      message.textContent = "No classes";
      return;
    }

    message.hidden = true;
    message.textContent = "";
    const fragment = document.createDocumentFragment();
    for (const token of selection.classTokens) {
      const chip = document.createElement("span");
      chip.className = "chip";
      chip.textContent = token;
      fragment.append(chip);
    }
    chips.append(fragment);
  }

  function render(): void {
    renderHighlight();
    renderPanel();
  }

  function repositionHighlight(): void {
    if (state.mode !== "inspecting") return;
    const element = hoveredElement?.deref();
    if (element === undefined || !element.isConnected) {
      hoveredElement = null;
      state = reduceInspect(state, { type: "hover", snapshot: null });
      render();
      return;
    }
    if (state.hover === null) return;
    placeHighlight(element, state.hover);
  }

  document.addEventListener("mousemove", (event) => {
    if (state.mode !== "inspecting") return;
    const target = pageElementAt(event.clientX, event.clientY);
    hoveredElement = target === null ? null : new WeakRef(target);
    state = reduceInspect(state, {
      type: "hover",
      snapshot: target === null ? null : snapshotFromElement(target),
    });
    render();
  });

  document.addEventListener(
    "click",
    (event) => {
      if (state.mode !== "inspecting") return;
      if (event.composedPath().includes(host)) return;
      event.preventDefault();
      event.stopPropagation();
      const target = pageElementAt(event.clientX, event.clientY);
      if (target === null) return;
      hoveredElement = new WeakRef(target);
      state = reduceInspect(state, {
        type: "select",
        snapshot: snapshotFromElement(target),
      });
      render();
    },
    true,
  );

  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape") return;
      const wasInspecting = state.mode === "inspecting";
      state = reduceInspect(state, { type: "escape" });
      if (!wasInspecting) return;
      event.preventDefault();
      event.stopPropagation();
      render();
    },
    true,
  );

  document.addEventListener("scroll", repositionHighlight, true);
  window.addEventListener("resize", repositionHighlight);

  chrome.runtime.onMessage.addListener((message: unknown) => {
    if (!isToggleInspectMessage(message)) return;
    state = reduceInspect(state, { type: "toggle" });
    render();
  });

  render();
}

function formatHoverLabel(snapshot: ElementSnapshot): string {
  const visibleTokens = snapshot.classTokens.slice(0, HOVER_LABEL_TOKEN_LIMIT);
  const label = [snapshot.tagName, ...visibleTokens].join(" ");
  if (snapshot.classTokens.length > HOVER_LABEL_TOKEN_LIMIT) return `${label} …`;
  return label;
}

function sealHost(host: HTMLElement): void {
  const declarations: ReadonlyArray<readonly [string, string]> = [
    ["all", "initial"],
    ["display", "block"],
    ["position", "absolute"],
    ["inset", "auto"],
    ["top", "0"],
    ["left", "0"],
    ["width", "0"],
    ["height", "0"],
    ["margin", "0"],
    ["padding", "0"],
    ["border", "0"],
    ["overflow", "visible"],
    ["pointer-events", "none"],
    ["transform", "none"],
    ["filter", "none"],
    ["perspective", "none"],
    ["will-change", "auto"],
    ["contain", "none"],
  ];
  for (const [property, value] of declarations) {
    host.style.setProperty(property, value, "important");
  }
}

function inspectorIsInstalled(): boolean {
  return Object.prototype.hasOwnProperty.call(globalThis, INSTALL_FLAG);
}

function markInspectorInstalled(): void {
  Object.defineProperty(globalThis, INSTALL_FLAG, {
    value: true,
    configurable: false,
    enumerable: false,
    writable: false,
  });
}

function isToggleInspectMessage(message: unknown): boolean {
  return (
    typeof message === "object" &&
    message !== null &&
    "type" in message &&
    message.type === "toggle-inspect"
  );
}

})();
