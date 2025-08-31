// Listen for messages from the service worker
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'processAudio') {
      // Initialize the Worker
      
      const worker = new Worker('onnxWorker.js');
      worker.postMessage(message.data);
  
      worker.onmessage = (e) => {
        // Extract the result property from the worker's message
        const result = e.data.result;
        
        // Log the result for debugging
        console.log('Worker result:', result);
        
        // Send the result back to the service worker or popup
        chrome.runtime.sendMessage({ 
          action: 'workerResult', 
          result: result 
        });
      };
  
      worker.onerror = (error) => {
        console.error('Worker error:', error);
        chrome.runtime.sendMessage({ 
          action: 'workerResult', 
          result: 'Error: ' + error.message 
        });
      };
    }
  });