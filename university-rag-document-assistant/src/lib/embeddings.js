let extractorPromise;

export async function embedTexts(texts, onStatus = () => {}) {
  const { env, pipeline } = await import("@huggingface/transformers");
  env.allowLocalModels = false;
  env.useBrowserCache = true;

  if (!extractorPromise) {
    extractorPromise = pipeline(
      "feature-extraction",
      "Xenova/all-MiniLM-L6-v2",
      {
        device: "wasm",
        progress_callback: (progress) => {
          if (progress.status === "downloading") onStatus("Downloading the local embedding model…");
          else if (progress.status === "progress") onStatus("Preparing semantic search…");
        },
      },
    ).catch((error) => {
      extractorPromise = undefined;
      throw error;
    });
  }

  onStatus("Loading semantic search model…");
  const extractor = await extractorPromise;
  const vectors = [];
  const batchSize = 8;

  for (let offset = 0; offset < texts.length; offset += batchSize) {
    const batch = texts.slice(offset, offset + batchSize);
    const output = await extractor(batch, { pooling: "mean", normalize: true });
    vectors.push(...output.tolist());
    onStatus(`Embedding passages ${Math.min(offset + batch.length, texts.length)} of ${texts.length}…`);
  }

  return vectors;
}