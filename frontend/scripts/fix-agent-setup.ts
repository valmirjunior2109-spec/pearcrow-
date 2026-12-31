/**
 * Opcional (o servidor já cria os dois no primeiro pedido). Cria (uma vez) o ambiente e o agente do Pearcrow Fix no Claude Managed Agents e imprime os ids para a Vercel.
 * Rodar de novo ATUALIZA o agente existente (nova versão) em vez de criar outro, quando PEARCROW_FIX_AGENT_ID existe.
 *
 *   ANTHROPIC_API_KEY=sk-ant-... npx tsx scripts/fix-agent-setup.ts
 *   (ou depois de `ant auth login`, sem a chave)
 *
 * Saída: PEARCROW_FIX_ENVIRONMENT_ID e PEARCROW_FIX_AGENT_ID, para colar nas variáveis do projeto na Vercel.
 */
import Anthropic from "@anthropic-ai/sdk";
import { FIX_AGENT_MODEL, FIX_AGENT_SYSTEM, FIX_AGENT_TOOLS as tools, FIX_ENVIRONMENT_CONFIG } from "../src/lib/server/fix-agent";

const client = new Anthropic();

async function main() {
  let environmentId = process.env.PEARCROW_FIX_ENVIRONMENT_ID?.trim();
  if (!environmentId) {
    const environment = await client.beta.environments.create({
      name: "pearcrow-fix",
      // rede fechada: só os registros de pacotes (npm, PyPI...); o git push passa pelo proxy de git da Anthropic
      config: FIX_ENVIRONMENT_CONFIG,
    });
    environmentId = environment.id;
  }

  const existing = process.env.PEARCROW_FIX_AGENT_ID?.trim();
  let agentId: string;
  if (existing) {
    const current = await client.beta.agents.retrieve(existing);
    const updated = await client.beta.agents.update(existing, { version: current.version, model: FIX_AGENT_MODEL, system: FIX_AGENT_SYSTEM, tools });
    agentId = updated.id;
    console.log(`Updated agent to version ${updated.version}`);
  } else {
    const agent = await client.beta.agents.create({ name: "Pearcrow Fix", description: "Fixes production problems found by the Pearcrow check and pushes a branch.", model: FIX_AGENT_MODEL, system: FIX_AGENT_SYSTEM, tools });
    agentId = agent.id;
  }

  console.log(`PEARCROW_FIX_ENVIRONMENT_ID=${environmentId}`);
  console.log(`PEARCROW_FIX_AGENT_ID=${agentId}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
