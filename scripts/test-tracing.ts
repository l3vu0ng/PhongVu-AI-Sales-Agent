import { mimoProvider } from "../src/server/ai/mimoProvider";
import { langfuse } from "../src/lib/langfuse";

async function main() {
  console.log("Generating trace for Mimo...");

  try {
    const response = await mimoProvider.chat({
      model: "mimo-v2.5pr",
      systemPrompt: "You are a helpful assistant.",
      messages: [
        {
          role: "user",
          content: "Say 'Hello Langfuse!' and give me a random fun fact.",
        },
      ],
      temperature: 0.7,
      maxTokens: 100,
    });

    console.log("Mimo Response:", response.content);
    console.log("Tokens used:", response.usage);
  } catch (error) {
    console.error("Error generating trace:", error);
  } finally {
    console.log("Flushing Langfuse traces...");
    await langfuse.flushAsync();
    console.log("Done! Check your Langfuse dashboard.");
  }
}

main();
