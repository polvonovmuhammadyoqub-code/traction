import * as tf from "@tensorflow/tfjs-core";
import { loadLayersModel } from "@tensorflow/tfjs-layers";
import "@tensorflow/tfjs-backend-cpu";
import { suggestion } from "./photo";

// One short-lived worker per photo. Only static model files are fetched.
self.onmessage = async ({ data }: MessageEvent<Uint8ClampedArray>) => {
  try {
    await tf.setBackend("cpu");
    const [topology, weights] = await Promise.all([
      fetch("/vision/mobilenet.json"),
      fetch("/vision/weights.txt"),
    ]);
    if (!topology.ok || !weights.ok) throw Error();
    const weightData = Uint8Array.from(
      atob((await weights.text()).trim()),
      (ch) => ch.charCodeAt(0),
    ).buffer;
    const model = await loadLayersModel(
      tf.io.fromMemory({ ...(await topology.json()), weightData }),
    );
    const pixels = new Float32Array(224 * 224 * 3);
    for (let i = 0, j = 0; i < data.length; i++)
      if (i % 4 !== 3) pixels[j++] = data[i] / 127.5 - 1;
    const scores = tf.tidy(() => {
      const result = model.predict(
        tf.tensor4d(pixels, [1, 224, 224, 3]),
      ) as tf.Tensor;
      return result.dataSync() as Float32Array;
    });
    self.postMessage({ id: suggestion(scores) });
  } catch {
    self.postMessage({ error: true });
  }
};
