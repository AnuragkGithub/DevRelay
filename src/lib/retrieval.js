export function chunkText(text, source, chunkSize = 850, overlap = 140) {
  const cleaned = text
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  const chunks = [];
  let start = 0;

  while (start < cleaned.length) {
    let end = Math.min(start + chunkSize, cleaned.length);
    if (end < cleaned.length) {
      const sentenceBoundary = cleaned.lastIndexOf(". ", end);
      const lineBoundary = cleaned.lastIndexOf("\n", end);
      const boundary = Math.max(sentenceBoundary, lineBoundary);
      if (boundary > start + Math.floor(chunkSize * 0.6)) end = boundary + 1;
    }

    const piece = cleaned.slice(start, end).trim();
    if (piece) chunks.push({ text: piece, source, chunkId: chunks.length });
    if (end >= cleaned.length) break;
    start = Math.max(end - overlap, start + 1);
  }

  return chunks;
}

export function rankChunks(chunks, vectors, queryVector, topK = 4) {
  return chunks
    .map((chunk, index) => {
      const vector = vectors[index];
      let score = 0;
      for (let dimension = 0; dimension < queryVector.length; dimension += 1) {
        score += vector[dimension] * queryVector[dimension];
      }
      return { ...chunk, score };
    })
    .sort((left, right) => right.score - left.score)
    .slice(0, topK);
}