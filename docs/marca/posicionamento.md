# Pearcrow · posicionamento e voz

*Atualizado em 2026-12-31: a Pearcrow passou a ser um monitor de margem para agências digitais. As versões anteriores deste documento estão no histórico do git.*

## Em uma frase

**Pearcrow — Know which clients actually make your agency money.**

No código: `SITE_TAGLINE` e `SITE_DESCRIPTION` (`frontend/src/lib/site.ts`). Todo o conteúdo público é em inglês.

## Para quem

Donos de agências digitais (marketing, design, desenvolvimento) que vendem contratos mensais, projetos de preço fechado ou horas.

## O problema

O dono sabe quanto cada cliente paga, mas não quanto cada um deixa. Horas a mais, revisões e freelancers não aparecem na fatura; aparecem na margem. O maior cliente pode ser o que menos dá lucro.

## O que entregamos

- A margem real de cada cliente e projeto, com uma conta que dá para conferir.
- Contratos mensais: horas usadas contra horas vendidas e renovações.
- Aviso quando a margem cai abaixo do limite.

## O que não somos

Não é contabilidade, emissão de fatura nem gestão de tarefas. Não prometer integrações nem vários usuários por agência enquanto não existirem.

## Preço

Um plano só: US$ 49 por mês, tudo incluído. 14 dias de teste com cartão; a cobrança começa sozinha no fim do teste. Dizer isso sempre junto do botão de teste. No código: `frontend/src/lib/billing.ts`.

## Voz

- Concreta: "leaves $1,440" em vez de "optimize profitability".
- Honesta. Sem depoimentos, logos ou números inventados; exemplos sempre marcados como "Sample data".
- Palavras do dono da agência: fee, hours, retainer, margin.
