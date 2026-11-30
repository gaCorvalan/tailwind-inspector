export type ElementSnapshot = {
  tagName: string;
  classTokens: readonly string[];
};

export type InspectState =
  | { mode: "off"; selection: ElementSnapshot | null }
  | {
      mode: "inspecting";
      hover: ElementSnapshot | null;
      selection: ElementSnapshot | null;
    };

export type InspectEvent =
  | { type: "toggle" }
  | { type: "escape" }
  | { type: "hover"; snapshot: ElementSnapshot | null }
  | { type: "select"; snapshot: ElementSnapshot };

export const initialInspectState: InspectState = { mode: "off", selection: null };

export function reduceInspect(state: InspectState, event: InspectEvent): InspectState {
  switch (event.type) {
    case "toggle":
      if (state.mode === "off") {
        return { mode: "inspecting", hover: null, selection: state.selection };
      }
      return { mode: "off", selection: state.selection };
    case "escape":
      return { mode: "off", selection: state.selection };
    case "hover":
      if (state.mode === "off") {
        return { mode: "off", selection: state.selection };
      }
      return {
        mode: "inspecting",
        hover: event.snapshot,
        selection: state.selection,
      };
    case "select":
      if (state.mode === "off") {
        return { mode: "off", selection: state.selection };
      }
      return {
        mode: "inspecting",
        hover: event.snapshot,
        selection: event.snapshot,
      };
    default: {
      const unexpected: never = event;
      return unexpected;
    }
  }
}
