// Global flag to prevent concurrent creation attempts
let creatingOffscreen = null;

async function ensureOffscreenDocument() {
  const offscreenUrl = chrome.runtime.getURL('offscreen.html');

  // Check for existing offscreen document
  const contexts = await chrome.runtime.getContexts({ contextTypes: ['OFFSCREEN_DOCUMENT'] });
  const offscreenExists = contexts.some(context => context.documentUrl === offscreenUrl);

  if (offscreenExists) {
    return;
  }

  // If an offscreen document is not already being created, create one
  if (!creatingOffscreen) {
    creatingOffscreen = chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: ['WORKERS'],
      justification: 'Need to perform audio processing in a dedicated worker.'
    });
    await creatingOffscreen;
    creatingOffscreen = null;
  } else {
    // Wait for the ongoing creation to complete
    await creatingOffscreen;
  }
}

// Listener for messages from the popup or content scripts
chrome.runtime.onMessage.addListener(async (message, sender, sendResponse) => {
  if (message.action === 'processAudio') {
    await ensureOffscreenDocument();
    // Forward the message to the offscreen document
    chrome.runtime.sendMessage(message);
  }
  
  // Handle results from offscreen/worker
  if (message.action === 'workerResult') {
    // Forward the result to the popup
    chrome.runtime.sendMessage({
      action: "displayOutput",
      result: message.result  // Correctly access the result property
    });
  }
});
