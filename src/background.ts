chrome.action.onClicked.addListener((tab) => {
  const tabId = tab.id;
  if (tabId === undefined) return;
  void toggleInspectMode(tabId);
});

async function toggleInspectMode(tabId: number): Promise<void> {
  try {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"],
    });
    await chrome.tabs.sendMessage(tabId, { type: "toggle-inspect" });
  } catch (error: unknown) {
    console.error(error instanceof Error ? error : new Error(String(error)));
  }
}
