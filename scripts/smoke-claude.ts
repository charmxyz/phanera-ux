// Smoke test for the Claude API: one small structured call through the app's own helper,
// so it checks the key, the model in ANTHROPIC_MODEL, refusal fallbacks and structured output.
// Run: pnpm smoke:claude ["your prompt"]
import { z } from "zod";
import { generateStructured, ClaudeRefusalError } from "@/lib/claude/client";
import { env } from "@/lib/env";

const Answer = z.object({ answer: z.string(), confidence: z.number().min(0).max(1) });

async function main() {
  const prompt = process.argv[2] ?? "What is the capital of France?";
  const model = env.anthropicModel();
  console.log(`Model: ${model}\nPrompt: ${prompt}\n`);

  const t = Date.now();
  const out = await generateStructured({
    schema: Answer,
    system: "Answer briefly.",
    content: prompt,
    model,
    effort: "low",
    maxTokens: 1024,
    timeoutMs: 60_000,
  });
  console.log(`OK in ${Date.now() - t}ms:`, out);
}

main().catch((e) => {
  if (e instanceof ClaudeRefusalError) console.error("Refused:", e.message);
  else console.error(e);
  process.exit(1);
});
