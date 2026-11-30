# Tailwind Inspector

Tailwind Inspector is a Manifest V3 Chrome extension. It shows the class tokens on an element in the current tab.

Click **Toggle Tailwind inspect mode** in the toolbar to turn inspect mode on. Hover an element to draw an outline and a label with the tag name and up to three class tokens. Click the element to select it. The page does not receive that click. Press Escape to turn inspect mode off.

The panel at the bottom right lists the selected element's class tokens only. Each token is a text chip.

## Build the extension

Run these commands from the repository root.

1. Run `npm install`.
2. Run `npm test`.
3. Run `npm run build`.

The build writes the extension to `dist`.

## Load the unpacked extension

1. Open `chrome://extensions`.
2. Turn on **Developer mode**.
3. Click **Load unpacked**.
4. Select the `dist` folder.

Click the toolbar action again to turn inspect mode off. The panel stays open while a selection exists.
