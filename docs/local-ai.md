# Optional local AI: semantic module discovery

## Purpose

The product includes a deliberately narrow, real neural inference feature: sentence-embedding retrieval over the local Utility Fabric module catalogue. It maps natural-language descriptions to relevant utilities without an inference server or paid API.

## Model and runtime

- Runtime: Transformers.js 4.3.2, Apache-2.0.
- Model: `Xenova/all-MiniLM-L6-v2`, Apache-2.0.
- Model revision: `751bff37182d3f1213fa05d7196b954e230abad9`.
- Task: feature extraction / sentence embeddings.
- Inference: q8 quantized ONNX model, CPU/WASM baseline.
- Expected quantized model file: approximately 23 MB, plus tokenizer/runtime/WASM assets.
- Similarity: mean-pooled normalized 384-dimensional vectors and cosine similarity.

Official references:
- https://huggingface.co/docs/transformers.js/index
- https://huggingface.co/docs/transformers.js/pipelines
- https://huggingface.co/Xenova/all-MiniLM-L6-v2
- https://www.npmjs.com/package/@huggingface/transformers

## Privacy and network behavior

The feature is opt-in. The runtime and model weights are not fetched until the user selects **Load local AI model**. The browser downloads public runtime/model artifacts from jsDelivr and Hugging Face. Search queries and module text are embedded in the browser and are not sent to an inference API. Do not enter secrets or personal data into search.

The model may be cached by the browser/runtime, but Utility Fabric does not promise first-run offline use or guaranteed persistence of model files. Network access is required for the initial runtime/model download. Core utilities and Pi Sandbox diagnostics remain usable if model loading is blocked.

## Capability boundaries

This is AI/ML inference, but it is not a generative LLM, chatbot, code generator, security auditor, Pi policy decision engine, or engineering verifier. It ranks catalogue text by semantic similarity. Scores are not probabilities, truth values, or correctness scores.

The model is English-first and may perform poorly on Urdu, Roman Urdu, multilingual queries, specialized Pi terminology, or sparse catalogue descriptions. Pi Browser devices with limited memory/CPU may be slow or unable to load the model. No WebGPU dependency is imposed; q8 CPU/WASM is the compatibility baseline.

## Evaluation gates before wider claims

1. Create a labelled query-to-module benchmark from real Pioneer/developer queries.
2. Measure Recall@1, Recall@3, MRR, latency and memory on representative Pi Browser devices.
3. Compare against keyword search and a multilingual embedding model.
4. Keep model/revision/license pinned and add model integrity checks.
5. Add a clear fallback to deterministic keyword discovery.
6. Do not use semantic similarity to approve security, identity, payments or app listing decisions.
