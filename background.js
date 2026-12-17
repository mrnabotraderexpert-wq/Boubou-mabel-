chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
chrome.runtime.onMessage.addListener((msg, sender) => {
  if (msg === "bm-open" && sender.tab) chrome.sidePanel.open({ tabId: sender.tab.id });
});
