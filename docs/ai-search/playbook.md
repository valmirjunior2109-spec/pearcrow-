# Motor de conteúdo para buscas com IA (ChatGPT, Perplexity, Google)

O chatgpt.com é a maior fonte de visitantes do site depois do tráfego direto. Este documento é o roteiro do
agente que, toda semana, escreve um guia novo e abre um PR para revisão. Nada vai ao ar sem merge humano.

## Toda semana, o agente

1. Lê `docs/ai-search/queue.md` e pega a primeira pergunta marcada `[ ]`.
2. Escreve o guia em `frontend/src/lib/guides.ts`, no fim da lista `GUIDES`, seguindo as regras abaixo e o
   formato dos guias que já existem.
3. Marca a pergunta como `[x]` na fila, com o slug.
4. Se algum guia tem `updated` com mais de 90 dias, revisa os fatos dele e atualiza a data (só se mudou algo real).
5. Roda `npm run typecheck` e `npm run lint` em `frontend/` e corrige o que quebrar.
6. Abre um PR "Guia: <pergunta>" com o resumo do guia e as fontes que conferiu.

## Regras de escrita (o que faz um assistente citar a página)

- **O título é a pergunta, como a pessoa digita** no ChatGPT ou no Google, em inglês.
- **`answer` responde de cara, em 2 a 4 frases**, sem rodeio e sem vender. É o trecho que os assistentes citam.
- **Passos concretos**: o nome exato da mensagem de erro, o menu exato, o comando exato. Mensagens de erro
  entre aspas, como aparecem na tela: é assim que as pessoas buscam.
- **Só fatos verificáveis.** Nada de estatística inventada, nada de citação inventada. Mensagem de erro ou nome
  de menu de outra ferramenta: confira na documentação oficial antes de escrever.
- **O Pearcrow aparece uma vez, no fim**, e só pelo que existe hoje: o teste grátis (páginas públicas e, com uma
  conta de teste, a área com login) e o Monitor pago (páginas públicas, todo dia). Nenhum dos dois envia
  formulários de verdade nem conclui uma compra: nunca diga que fazem isso.
- **Não indique outras ferramentas de teste ou monitoramento**, grátis ou pagas: divide a atenção do leitor. Fale
  do tipo de verificação, com o que ela pega e o que deixa passar, sem citar marcas. Diga também os limites do
  Pearcrow: assistentes evitam citar páginas que parecem propaganda.
- **2 ou 3 perguntas no FAQ**, as que a pessoa faria em seguida.
- `source`: `guide_<palavra>` (até 25 caracteres, a-z, 0-9 e _). `updated`: a data de hoje.
- Inglês simples, frases curtas, sem travessão longo.

## O que o Publishub NÃO é

Não é ferramenta de redes sociais, de publicação ou de criador de conteúdo. Parte de quem chega pelo ChatGPT
acha que é (testam links do Instagram e do TikTok). Todo guia deixa claro, pelo assunto, que o Publishub
testa apps web.

## Como medir

As visitas registram a página (`waitlist_events.detail` dos eventos `page_view`, ex.: `guides-blank-white-screen-after-deploy`).
Visitas por página vindas do ChatGPT:

```sql
select detail as page, count(distinct ip_hash) as visitors
from waitlist_events
where event = 'page_view' and coalesce(nullif(utm_source, ''), referrer) ilike '%chatgpt%'
  and created_at > now() - interval '30 days'
group by 1 order by 2 desc;
```

Guia que traz visita do ChatGPT: escreva mais perguntas parecidas (adicione na fila). Guia com 60 dias e nenhuma
visita de assistente: reescreva o `answer` para responder mais direto.
