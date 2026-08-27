chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === "openOptions") {
    chrome.runtime.openOptionsPage();
  }
});
