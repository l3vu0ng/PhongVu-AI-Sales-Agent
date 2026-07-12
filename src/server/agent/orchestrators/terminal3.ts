import {
  T3nClient,
  TenantClient,
  setEnvironment,
  loadWasmComponent,
  eth_get_address,
  metamask_sign,
  createEthAuthInput,
  getNodeUrl,
} from "@terminal3/t3n-sdk";

export interface Terminal3Config {
  apiKey: string;
  did: string;
  environment?: "testnet" | "production";
}

export function createTerminal3Orchestrator(config: Terminal3Config) {
  let tenantClient: InstanceType<typeof TenantClient> | null = null;

  return {
    async init() {
      setEnvironment(config.environment || "testnet");

      const wasmComponent = await loadWasmComponent();
      const address = eth_get_address(config.apiKey);

      const t3n = new T3nClient({
        wasmComponent,
        handlers: {
          EthSign: metamask_sign(address, undefined, config.apiKey),
        },
      });

      await t3n.handshake();
      await t3n.authenticate(createEthAuthInput(address));

      tenantClient = new TenantClient({
        t3n,
        baseUrl: getNodeUrl(),
        tenantDid: config.did,
      });
    },

    async orchestrate(intent: string, context: Record<string, unknown>) {
      if (!tenantClient) {
        throw new Error(
          "Terminal3 Orchestrator not initialized. Call init() first.",
        );
      }

      // Placeholder for actual task execution using tenantClient
      // e.g. return await tenantClient.executeTask({ intent, context })

      return {
        status: "success",
        message: `Task orchestrated by Terminal 3: ${intent}`,
        data: context,
      };
    },
  };
}
