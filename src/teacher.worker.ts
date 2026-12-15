import { env, pipeline, TextStreamer } from "@huggingface/transformers";
env.allowLocalModels = false;
async function load(cpu: boolean) {
  return pipeline(
    "text-generation",
    cpu
      ? "onnx-community/Qwen2.5-0.5B-Instruct"
      : "onnx-community/Qwen2.5-1.5B-Instruct",
    {
      device: cpu ? "wasm" : "webgpu",
      dtype: "q4",
      progress_callback: (p) => {
        if (p.status === "progress" && p.file.endsWith(".onnx"))
          self.postMessage({ progress: Math.floor(p.progress) });
      },
    },
  );
}
let model: Awaited<ReturnType<typeof load>>;
self.onmessage = async ({ data }) => {
  try {
    model ??= await load(data.cpu);
    self.postMessage({ progress: 100 });
    const streamer = new TextStreamer(model.tokenizer, {
      skip_prompt: true,
      skip_special_tokens: true,
      callback_function: (chunk: string) => self.postMessage({ chunk }),
    });
    const result = await model(data.messages, {
      streamer,
      max_new_tokens: data.tokens || (data.cpu ? 300 : 600),
      do_sample: false,
      return_full_text: false,
    });
    const answer = (result[0] as { generated_text: unknown }).generated_text;
    self.postMessage({
      answer:
        typeof answer === "string"
          ? answer
          : (answer as { content: string }[]).at(-1)?.content,
    });
  } catch (e) {
    self.postMessage({ error: String(e) });
  }
};
