import { TinyFish } from "@tiny-fish/sdk";

export interface TinyFishConfig {
  apiKey: string;
}

export function createTinyFishOrchestrator(config: TinyFishConfig) {
  // Pass api key through env variable TINYFISH_API_KEY since the SDK automatically reads from it
  // We make sure it's set in the environment before instantiating
  if (config.apiKey && !process.env.TINYFISH_API_KEY) {
    process.env.TINYFISH_API_KEY = config.apiKey;
  }

  const client = new TinyFish();

  return {
    async orchestrate(intent: string, context: Record<string, unknown>) {
      if (!context.url) {
        throw new Error(
          "URL must be provided in context for TinyFish automation.",
        );
      }

      const stream = await client.agent.stream({
        url: context.url as string,
        goal: intent,
      });

      let finalResult = null;
      const progressSteps = [];

      for await (const event of stream) {
        if (event.type === "PROGRESS") {
          progressSteps.push(event.purpose);
        }
        if (event.type === "COMPLETE") {
          finalResult = event.result;
        }
      }

      return finalResult;
    },
  };
}
