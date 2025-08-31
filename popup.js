document.getElementById("audioInput").addEventListener("change", function(event) {
    const file = event.target.files[0];
    if (file) {
      const audioContext = new AudioContext();
      const reader = new FileReader();
  
      reader.onload = async function(e) {
        const arrayBuffer = e.target.result;
        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);
  
        // Define the duration to extract (3 seconds)
        const desiredSampleRate = 16000;
        const channels = audioBuffer.numberOfChannels;
        const frameC = audioBuffer.length * desiredSampleRate / audioBuffer.sampleRate;

        const offlineContext = new OfflineAudioContext(channels, frameC, desiredSampleRate);
        const source = offlineContext.createBufferSource();
        source.buffer = audioBuffer;

        // Connect the source to the offline context's destination
        source.connect(offlineContext.destination);

        // Start rendering the audio
        source.start(0);
        const renderedBuffer = await offlineContext.startRendering();

        // Example: Convert the rendered buffer to a Float32Array
        const resampledData = renderedBuffer.getChannelData(0); // Assuming mono audio



        const duration = Math.min(5, renderedBuffer.duration);
        const sampleRate = renderedBuffer.sampleRate;
        const frameCount = sampleRate * duration;
  
        // Create a new buffer for the extracted segment
        const trimmedBuffer = audioContext.createBuffer(
            renderedBuffer.numberOfChannels,
          frameCount,
          sampleRate
        );
  
        // Copy data from the original buffer to the new buffer
        for (let channel = 0; channel < renderedBuffer.numberOfChannels; channel++) {
          const channelData = renderedBuffer.getChannelData(channel);
          trimmedBuffer.copyToChannel(channelData.subarray(0, frameCount), channel);
        }
  
        // Convert the trimmed buffer to a Float32Array
        const trimmedData = trimmedBuffer.getChannelData(0); // Assuming mono audio
        
        // Send the trimmed audio data to the background script for processing
        chrome.runtime.sendMessage({ action: "processAudio", data:Array.from(trimmedData) });
      };
  
      reader.readAsArrayBuffer(file);
    }
  });
  
  chrome.runtime.onMessage.addListener((message) => {
    if (message.action === "displayOutput") {
      document.getElementById("output").innerText = "Model Output: " + message.result;
    }
  });
  