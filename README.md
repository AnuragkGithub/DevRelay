# University Knowledge Desk

A browser-first document assistant for searching university PDFs, TXT files, and Markdown. The Vercel deployment is a React/Vite static app; document extraction, chunking, embeddings, and semantic retrieval run in the user's browser. Uploaded files and the index are not sent to a server. Optional Amazon Bedrock answer generation sends only the question and retrieved passages to a protected serverless API route.

## Features

- Upload multiple PDF, TXT, and Markdown documents.
- Extract selectable PDF text and split it into overlapping passages.
- Run semantic embeddings in the browser with Transformers.js and the `all-MiniLM-L6-v2` model.
- Rank matching passages and inspect their source filenames and similarity scores.
- Keep document content and the search index in browser memory for the current page session.
- Optionally generate grounded answers with Amazon Bedrock through a server-side Vercel function.
- Deploy the frontend as a static Vercel site.

Scanned PDFs are not OCR-processed. The first index operation downloads the embedding model to the browser cache and may take a little while. A modern browser and an internet connection are required for that first model download.

## Run locally

Requirements: Node.js 20.19+ or 22.12+.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite. To verify the production bundle:

```bash
npm test
npm run build
npm run preview
```

## Deploy to Vercel

1. Push this project to a Git provider and import it in Vercel.
2. Keep the project root set to this repository's root directory.
3. Vercel uses `npm install`, `npm run build`, and the `dist` output directory from `vercel.json`.
4. Deploy. The public page is served by Vercel's static hosting; no Python or Streamlit server is required.

The local semantic-search model downloads from Hugging Face on the first use. Documents remain in the browser; the model files are cached by the browser for later visits.

## Optional Amazon Bedrock answers

The local mode works without AWS credentials and shows ranked evidence rather than synthesizing an answer. To enable Bedrock on Vercel, add these environment variables in the Vercel project settings and redeploy:

- `AWS_ACCESS_KEY_ID`
- `AWS_SECRET_ACCESS_KEY`
- `AWS_DEFAULT_REGION` (optional; defaults to `us-east-1`)
- `BEDROCK_MODEL_ID` (optional; defaults to `amazon.nova-lite-v1:0`)
- `BEDROCK_API_TOKEN` (a long random value shared only with intended users)

The Bedrock route requires this token and keeps AWS credentials server-side. Users enter the token in the app's Bedrock settings. Do not make the token public or commit AWS credentials. Use an AWS IAM identity with only the required Bedrock permissions, and rotate the token if it is shared beyond its intended audience. Bedrock usage may incur AWS charges.

## Project layout

- `src/App.jsx`: React interface and upload/search flow.
- `src/lib/documents.js`: browser-side PDF, TXT, and Markdown extraction.
- `src/lib/embeddings.js`: browser-side embedding model loader.
- `src/lib/retrieval.js`: passage chunking and similarity ranking.
- `api/answer.js`: optional protected Vercel function for Bedrock.
- `tests/retrieval.test.js`: focused tests for passage chunking and ranking.

## Limitations

- Uploaded documents and embeddings are held only in browser memory and are lost on refresh or when the page is closed.
- No OCR is included for scanned PDFs.
- Local mode retrieves passages but does not generate a synthesized answer.
- The Bedrock function is protected by a shared token, not per-user authentication or rate limiting. For a public service, add identity-based access control and request quotas before enabling paid model access.
- Similarity scores are ranking signals, not probabilities or guarantees of correctness.
- This educational prototype has no multi-user document storage or access control.
- Verify consequential academic or administrative decisions against official sources.

## Disclaimer

Educational prototype only. It is not an official university service and should not be used as the sole authority for consequential decisions.
