import { agentRuntime } from "./src/server/agent/runtime";

async function run() {
  const sessionId = crypto.randomUUID();

  async function send(message: string) {
    console.log(`\nUser: ${message}`);
    try {
      const response = await agentRuntime.chat(
        { conversationId: sessionId, message },
        { sessionId }
      );
      console.log(`Agent:`, response.message);
    } catch (error) {
      console.error("Crash details:");
      console.error(error);
      process.exit(1);
    }
  }

  await send("tôi là Thái");
  await send("tôi muốn mua laptop cho mục đích chơi game");
  await send("20 triệu");
  await send("thế 30 triệu thì sao?");
  await send("tôi muốn hãng asus");
}

run().catch(console.error);
