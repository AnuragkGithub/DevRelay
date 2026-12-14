import { timingSafeEqual } from "node:crypto";
import { BedrockRuntimeClient, ConverseCommand } from "@aws-sdk/client-bedrock-runtime";

function equalToken(left, right) {
  const leftBuffer = Buffer.from(left || "");
  const rightBuffer = Buffer.from(right || "");
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export default async function handler(request, response) {
  if (request.method !== "POST") {
    response.setHeader("Allow", "POST");
    return response.status(405).json({ error: "Method not allowed." });
  }

  const expectedToken = process.env.BEDROCK_API_TOKEN;
  if (!expectedToken) return response.status(503).json({ error: "Bedrock answering is not configured for this deployment." });
  const providedToken = request.headers.authorization?.replace(/^Bearer\s+/i, "") || "";
  if (!equalToken(providedToken, expectedToken)) return response.status(401).json({ error: "Invalid deployment access token." });

  const body = request.body || {};
  if (JSON.stringify(body).length > 64_000) return response.status(413).json({ error: "The request is too large." });
  const question = typeof body.question === "string" ? body.question.trim() : "";
  const sources = Array.isArray(body.sources) ? body.sources.slice(0, 8) : [];
  if (!question || question.length > 2_000 || !sources.length) {
    return response.status(400).json({ error: "A question and retrieved source passages are required." });
  }

  const context = sources.map((source) => {
    const name = String(source.source || "Unknown source").slice(0, 180);
    const passage = String(source.text || "").slice(0, 5_000);
    return `SOURCE: ${name}\nPASSAGE: ${passage}`;
  }).join("\n\n");
  const prompt = `You are a careful university document assistant. Answer using ONLY the supplied context. If it does not contain the answer, say that the documents do not provide enough information. Do not invent policies, dates, fees, or requirements. Cite source filenames in the answer.\n\nCONTEXT:\n${context}\n\nQUESTION: ${question}\n\nAnswer with a concise, clear response and source references.`;

  try {
    const client = new BedrockRuntimeClient({ region: process.env.AWS_DEFAULT_REGION || "us-east-1" });
    const result = await client.send(new ConverseCommand({
      modelId: process.env.BEDROCK_MODEL_ID || "amazon.nova-lite-v1:0",
      messages: [{ role: "user", content: [{ text: prompt }] }],
      inferenceConfig: { temperature: 0.1, maxTokens: 700 },
    }));
    const answer = result.output?.message?.content?.find((item) => item.text)?.text;
    if (!answer) throw new Error("No text returned from the model.");
    return response.status(200).json({ answer });
  } catch {
    return response.status(502).json({ error: "Bedrock could not answer this question. Check the deployment's AWS access and model configuration." });
  }
}