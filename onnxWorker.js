importScripts('ort.min.js');

self.onmessage = async function(event) {
  const audioData = event.data;

  try {
    const modelPath = 'model.onnx';
    const session = await ort.InferenceSession.create(modelPath, {
      executionProviders: ['wasm'],
    });

    const audioBuffer = new Float32Array(audioData);
    
    const tensor = new ort.Tensor("float32", audioBuffer, [1, audioBuffer.length]);

    const outputs = await session.run({ input: tensor });

    

     // Process the output into windows and compute mean
    const outputData = outputs['output'].data;
    const windowSize = 1024;
    
    // Calculate how many complete windows we can form
    const numWindows = Math.floor(outputData.length / windowSize);
    
    // Initialize array to hold means (will be 1024 elements)
    const means = new Float32Array(windowSize).fill(0);
    
    // Sum values across windows
    for (let windowIdx = 0; windowIdx < numWindows; windowIdx++) {
      for (let i = 0; i < windowSize; i++) {
        means[i] += outputData[windowIdx * windowSize + i];
      }
    }
    
    // Divide by number of windows to get mean
    if (numWindows > 0) {
      for (let i = 0; i < windowSize; i++) {
        means[i] /= numWindows;
      }
    }
    

    
    // Second model - logistic regression
    const logregPath = 'logreg.onnx';
    const logregSession = await ort.InferenceSession.create(logregPath, {
      executionProviders: ['wasm'],
    });
    
    // Create tensor from means for logistic regression input
    // Assuming logreg expects a batch of 1 with 1024 features
    const logregTensor = new ort.Tensor("float32", means, [1, windowSize]);

    let dataB = new BigInt64Array([BigInt(0)]); // Use 0 as initial value
    let tensorB = new ort.Tensor('int64', dataB, [1]);
    let map1 = new Map();


    const feeds = { X: logregTensor };


    const fetches = { output_label: tensorB, output_probability: map1 };


    // Create tensor from means for logistic regression input
    const logregOutputs = await logregSession.run(feeds, fetches);
    

    
    // Extract the predicted label (already in tensorB)
    const predictedLabel = Number(tensorB.data[0]);

    
    // Convert numeric label to text
    const resultText = predictedLabel === 0 ? 'bonafide' : 'deepfake';

    
    // Send back the results
    self.postMessage({
      result: resultText
    });




  } catch (error) {
    console.error('ONNX processing error:', error);
    self.postMessage({ error: error.message });
  }
};
