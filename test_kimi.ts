import { createKimiProvider } from "./src/server/ai/kimiProvider.js";
import 'dotenv/config';

async function test() {
  const provider = createKimiProvider();
  try {
    const res = await provider.chat({
      messages: [{ role: "user", content: "Say hello!" }],
      temperature: 1,
      model: "kimi-k2.6"
    });
    console.log("SUCCESS:", res);
  } catch (e) {
    console.error("ERROR:", e);
  }
}
test();
