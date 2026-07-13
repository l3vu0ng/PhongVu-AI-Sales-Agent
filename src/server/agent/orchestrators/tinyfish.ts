import { TinyFish } from "@tiny-fish/sdk";
import type { OrchestrationContext, TaskOrchestrator } from "./types";

export interface TinyFishConfig {
  apiKey: string;
}

export function createTinyFishOrchestrator(
  config: TinyFishConfig,
): TaskOrchestrator {
  // Pass api key through env variable TINYFISH_API_KEY since the SDK automatically reads from it
  // We make sure it's set in the environment before instantiating
  if (config.apiKey && !process.env.TINYFISH_API_KEY) {
    process.env.TINYFISH_API_KEY = config.apiKey;
  }

  const client = new TinyFish();

  return {
    provider: "tinyfish",

    async orchestrate(intent: string, context: OrchestrationContext) {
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
