# Publishub · posicionamento, nome e voz

O documento de referência da marca: o que a Publishub é, para quem, como os nomes se organizam e como ela fala. Vale para o site, o produto, os e-mails, o README do stillworks e as redes.

*Atualizado em 2027-01-02 (noite): **grátis para começar, Pro quando fizer falta.** O Cloud passa a ter plano grátis: 1 projeto, 2.000 falhas por mês, 7 dias de histórico e o prompt de correção completo, sem cartão e sem cadastro para abrir o painel. O Pro custa US$ 19/mês para todos os projetos, com 50.000 falhas, 90 dias de histórico e alertas na hora (e-mail, Discord, Slack e webhook). A ação principal da home é digitar o endereço do app. O botão que define o produto é **"Copiar contexto para IA corrigir"**. O convite para o Pro só aparece num limite de verdade: o 2º projeto, o alerta na hora e perto do limite do mês. Isto substitui "pago desde o primeiro dia" e "por app" nos parágrafos abaixo.*

*Atualizado em 2027-01-02: **o founder que descobre primeiro.** O público é o founder que lançou um MVP feito com IA e já recebe visitas. A home compara com o que ele já usa (Claude e Sentry), sempre dizendo também o que a Pearcrow não faz. O `/cloud` abre com **"Ninguém se cadastrou. A ideia é ruim ou o botão estava quebrado?"**. Nunca prometer que a Pearcrow diz se a ideia é boa: ela só ajuda a descartar que estava quebrado. O Cloud é o plano em destaque. É uma hipótese a validar com pagantes.*

*Atualizado em 2027-01-01: **o cliente que não conseguiu pagar.** A promessa da home é **"Seu cliente não conseguiu pagar. Você ficou sabendo?"** (em inglês: *"A customer couldn't pay. Did you know?"*), porque o que se vende é ver as falhas dos outros. A ação principal do topo é o Cloud, **pago desde o primeiro dia** (US$ 19/mês, sem período grátis: o grátis é o script, e o que se valida é quem paga). O script grátis vem logo abaixo, com um pedido pronto para a IA da pessoa instalar. Isto substitui a promessa e a ordem do parágrafo abaixo; o resto continua valendo.*

*Atualizado em 2026-12-31: **open source primeiro.** A promessa é **"Descubra onde seu app feito com IA está quebrando em produção."** (em inglês: *"Find where your AI-built app is breaking in production."*). O núcleo é o script da Pearcrow (MIT, em `probe/` no repositório stillworks): a pessoa cola uma linha, abre o próprio app com `?pearcrow` e vê as falhas com a causa provável. Ele só enxerga a aba de quem abriu: nunca escrever que pega erros de clientes. O teste por URL e o Monitor diário continuam grátis, como segundo caminho. O pago é o **Pearcrow Cloud** (US$ 19/mês por app, à venda em `/cloud`): o mesmo script com uma chave, que manda as falhas de todos os visitantes para um painel com histórico e avisa por e-mail quando algo novo quebra. O script grátis e o Cloud convivem: nenhum substitui o outro. A home não tem mais roadmap, ecossistema nem Plano Fundador.*

*Cores (2026-12-31): as da própria logo. **Pera** `#C8FF48` (heros e botão principal, sempre com texto escuro por cima), **corvo** `#15171C` (texto, código, imagens de prévia, tema escuro), **verde do cabinho** `#285E0C` (links) e **vermelho** `#B8200F` (só o que quebrou). O índigo e o roxo da Publishub e o creme de antes não se usam mais. A fonte é `frontend/src/app/globals.css`. A pasta `logo/` guarda só as logos históricas da Publishub.*

*Atualizado em 2026-12-30: **monitoramento contínuo sem configurar nada.** A promessa da home é **"A IA fez o seu app. A gente vigia todo dia para ele seguir no ar."** (em inglês: *"Your AI built the app. We watch it every day so it stays alive."*). O teste e o relatório completo são grátis, e o Monitor diário é grátis para um app por e-mail, com alerta por e-mail e prompt de correção. A venda avulsa do relatório acabou. O **Pearcrow Pro** (US$ 19/mês: de hora em hora, com login, histórico, Slack e webhook) aparece como "em breve", com um botão que só conta o interesse. Enquanto o monitor for diário, não escrever "24/7" nem "de hora em hora" como algo que já existe. As chaves são `REPORT_FREE`, `MONITOR_FREE` e `PRO_PRICE` em `frontend/src/lib/founding.ts`. Isto substitui a oferta e os preços citados abaixo.*

*Atualizado em 2026-12-23 (noite): **uma oferta só até a ideia validar.** O teste é grátis e o relatório completo custa US$ 10 (R$ 50 no site; até 2026-12-27, US$ 19 e R$ 99 em português), em pagamento único. O plano mensal saiu de venda (`FOUNDING_PLAN_ON_SALE = false` em `frontend/src/lib/founding.ts`); os preços ficam em `frontend/src/lib/check/price.ts`. Isto substitui os preços e o monitor citados abaixo.*

*Atualizado em 2026-12-23 (a marca já é **Pearcrow**; os nomes "Publishub" abaixo são históricos): a promessa da home é **"A IA fez o seu app. Veja o que ela quebrou."** (em inglês: *"Your AI built the app. See what it broke."*). O topo tem uma ação só, o teste grátis, e um link para o relatório de exemplo (`/check/example`), que mostra pelo que se paga. No relatório trancado, a decisão é desbloquear ou ligar o monitor; a correção no GitHub aparece só com o relatório aberto e sempre com a regra de liberação (30 dias e segunda mensalidade) no texto principal. Preços: relatório completo US$ 29 (R$ 149), Plano Fundador US$ 19/mês.*

*Atualizado em 2026-12-18: **uma oferta só durante a validação.** O site vende uma coisa: o Publishub Check (teste grátis) com o relatório completo pago (US$ 9, ou R$ 49 no site em português). O Monitor, o teste de cadastro e o stillworks saem das páginas de venda enquanto `MONITOR_ON_SALE` (`frontend/src/lib/founding.ts`) for `false`; o código e as rotas continuam no ar. A trajetória aparece só na seção Roadmap da home: **Publishub Check** (hoje) → **Publishub Monitor** (próximo) → **Publishub Cloud** (jornadas de cadastro, login e checkout na nuvem, em desenvolvimento) → **Publishub Workbench** (um espaço de trabalho para todos os apps, relatórios e histórico, planejado) → **Publishub Agent** (planejado). O stillworks é o motor open source por baixo.*

*Atualizado em 2026-12-17 (fim do dia): **o stillworks vem na frente.** Ele é o loop de verificação open source para agentes de IA, no ecossistema Node.js/TypeScript: `npx stillworks dev` encontra o servidor de desenvolvimento, roda as jornadas a cada mudança e devolve o relatório ao agente, e o próprio agente escreve as jornadas pelo MCP (`save_journey`). A Publishub constrói o ecossistema em volta dele: **stillworks** (open source, na máquina do dev), **Publishub Cloud** (o mesmo motor no app publicado, sem terminal: o Check grátis, o relatório completo de US$ 9 e o Monitor de US$ 19/mês) e **Publishub Agent** (planejado: corrige o bug a partir do relatório e prova a correção com o stillworks). A home abre com o stillworks; o formulário do Check continua no hero, para quem não usa terminal. O texto abaixo continua valendo para o Cloud.*

*Antes, ainda em 2026-12-17: a proposta era **saber que o app feito com IA quebrou antes dos usuários**. O Publishub Check (grátis) é a porta de entrada; o que se vende é o Publishub Monitor (US$ 19/mês), o mesmo teste todo dia, com e-mail quando algo novo quebra. Tudo é entregue pelo produto, sem trabalho manual: não existe mais serviço feito à mão pelo fundador. O produto e o MVP estão em [`../produto/proposta-de-valor-e-mvp.md`](../produto/proposta-de-valor-e-mvp.md).*

---

## 1. Em uma frase

**Saiba que seu app feito com IA quebrou antes dos seus usuários.** Teste grátis em um minuto; por US$ 19/mês, a Publishub verifica todo dia e te avisa por e-mail quando algo novo quebra.

A visão de longo prazo é uma plataforma de qualidade e confiabilidade para apps feitos com IA (fluxos com login, segurança, correção). Ela aparece no site só como "em desenvolvimento" ou "roadmap", nunca como algo que já existe.

> *Know your AI-built app broke before your users do. Free check in a minute; daily monitoring for US$ 19/month.*

**Por que US$ 19 com o produto ainda no começo** (a mesma lista do site, em `frontend/src/lib/founding.ts`, `FOUNDING_PRICE_WHY`): menos de US$ 6,50 por app (até 3 apps); substitui abrir cada página no computador e no celular depois de cada deploy; o preço fica travado enquanto a assinatura seguir ativa, inclusive quando entrarem os fluxos com login; a primeira mensalidade é reembolsável em até 14 dias. Assinaturas ativas nunca migram para um preço novo do Stripe.

## 2. O nome e a frase da marca

"Publishub", sozinho, não diz o que o produto faz: lembra "publicar conteúdo". Por isso **o nome nunca aparece sozinho onde a pessoa ainda não conhece a marca** (rodapé, prévias de link, perfis, posts de lançamento, README). Ele vem sempre com a frase:

| Idioma | Frase da marca |
| --- | --- |
| Inglês | **Publishub: know your AI-built app broke before your users do.** |
| Português | **Publishub: saiba que seu app feito com IA quebrou antes dos seus usuários.** |

**O sentido do nome:** *publish* é o momento de publicar, de dar deploy. A Publishub é o ponto de checagem antes, e depois, de cada publicação.

No código, a frase está em `SITE_TAGLINE` (`frontend/src/lib/site.ts`).

## 3. A família de nomes

Um nome por coisa que a pessoa usa. Todos levam "Publishub", menos o motor open source, que já tem nome próprio no npm e no GitHub.

| Nome | O que é | Estado |
| --- | --- | --- |
| **Publishub Check** | O teste grátis (`/check`): abre as páginas públicas num navegador real e lista crashes, requisições que falham e páginas quebradas. Só leitura. A porta de entrada. | Disponível, grátis |
| **Publishub Monitor** | O que se vende: repete o Check todo dia e manda e-mail só quando aparece um problema novo. Ligado no relatório do Check; o Stripe cobra, o webhook liga o monitor e o cliente cancela sozinho em `/billing`. Até 3 apps por e-mail. | Disponível, US$ 19/mês (preço travado enquanto a assinatura seguir ativa) |
| **stillworks** | O loop de verificação open source (MIT) para agentes de IA: `stillworks dev` (modo watch, detecção do servidor), jornadas em `journeys/*.journey.ts`, servidor MCP em que o agente escreve e roda jornadas, hook do Claude Code e GitHub Action. É o produto que vem na frente no site. | Disponível |
| **Publishub Cloud** | O nome do conjunto que roda o motor no app publicado, sem terminal: hoje, o Check e o Monitor. | Disponível para páginas públicas |
| **Publishub Agent** | Corrige o bug a partir do relatório e prova a correção com o stillworks; a pessoa revisa antes de aplicar. | Planejado |

Em código (`PRODUCT_NAMES` em `site.ts`). Regras de escrita:
- **Publishub** com P maiúsculo e o resto em minúsculas, nunca "PublisHub" ou "PUBLISHUB".
- **stillworks** sempre em minúsculas, como o pacote no npm. Para apresentar: *"stillworks, o loop de verificação open source para agentes de IA"* (em inglês: *"the open-source verification loop for AI coding agents"*).
- Em português, "a Publishub" (a marca, a plataforma). "O Publishub Check" e "o Publishub Monitor" (as ferramentas).

## 4. O problema

Ferramentas como Claude Code, Cursor, Codex, Lovable, Bolt e v0 escrevem código rápido. Mas uma mudança pode compilar, passar no lint e nos testes, e ainda quebrar o cadastro, o login, um formulário ou o checkout, muitas vezes num arquivo que a IA nem devia ter mexido.

Quem decide se a mudança funcionou costuma ser o mesmo agente que a escreveu, e ele sempre diz "pronto". No fim, quem descobre o problema é o usuário.

E tem o que a IA nem tenta fazer: a segurança. Chave secreta no JavaScript, banco sem RLS, rota de admin sem login. Esse é um problema real, mas a Publishub ainda não verifica segurança: enquanto não existir, o site fala dele só como "em desenvolvimento".

**O argumento central:** a verificação precisa ser **independente de quem escreveu o código**, tanto para ver se funciona quanto para ver se está seguro.

## 5. Para quem

- **Principal:** fundadores solo e times pequenos cujo app feito com IA **já está no ar, com usuários**. Eles perdem usuários ou dinheiro quando algo quebra e não têm QA para olhar o app depois de cada mudança.
- **Também:** indie hackers, quem faz vibe coding e quem usa Lovable, Bolt ou v0 sem terminal nem CI.
- **Para o stillworks:** devs que usam Claude Code ou Cursor e preferem rodar no próprio ambiente.

## 6. O que a Publishub não é

- Não é uma auditoria completa de segurança: procura as falhas mais comuns em apps feitos com IA, não todas. Nunca prometa "100% seguro" nem "protegido contra hackers".
- Não testa app de quem não é dono: os testes de segurança só rodam em domínios verificados.
- Não mexe no projeto da pessoa por conta própria: não acessa repositório, servidor nem banco. A pessoa envia o arquivo, recebe ele corrigido (só a parte com problema) e decide se aplica.
- Não substitui testes automatizados: é uma camada externa e independente.
- Não promete "zero bugs", "QA completo" nem "monitoramento 24/7".

## 7. O que existe e o que não existe

| Disponível hoje | Em desenvolvimento | Roadmap |
| --- | --- | --- |
| Publishub Check (páginas públicas, só leitura, e-mail opcional) | Teste automático de fluxos com login (cadastro, login, checkout) | Publishub Agent: corrige o bug a partir do relatório e prova com o stillworks |
| Publishub Monitor (diário, páginas públicas, US$ 19/mês) | Comparação com a última versão que funcionava | Acesso sem login: paga, recebe uma chave e usa |
| Relatório para o agente de IA e "testar de novo" com comparação | Verificação frequente desses fluxos, com alerta só depois de falha repetida | Fluxos mais amplos de qualidade e confiabilidade |
| Teste de cadastro (beta, grátis) | Verificação das falhas de segurança mais comuns (não é auditoria) | Painel do cliente |
| stillworks (open source): `dev` com detecção do servidor, jornadas por arquivo, MCP com `save_journey` | | |

**Regra:** nunca escreva como se o que está nas colunas "Em desenvolvimento" e "Roadmap" já existisse. Use "em desenvolvimento" ou "no roadmap". A home tem uma seção com essas três colunas (`frontend/src/content/home.tsx`, `status`); mantenha as duas em sincronia.

## 8. Voz

- **Uma pessoa, não uma empresa.** Fale como Valmir, não como "nossa equipe". Mas nunca prometa trabalho feito à mão: quem testa, verifica e avisa é o produto.
- **Honesta sobre o estágio.** "Beta", "pré-lançamento", "em desenvolvimento".
- **Concreta.** "Seu cadastro quebrou" em vez de "regressões funcionais".
- **Sem atacar ferramentas.** O problema é de qualquer ferramenta de IA, não de uma.
- **Sem expor ninguém.** Nunca mostre o app, a URL ou o print de outra pessoa sem permissão.

**Mensagem principal do site:** *Saiba que seu app quebrou antes dos seus usuários.* A ação principal é o teste grátis; a venda é o Monitor.

## 9. Identidade visual

O "P" em pixel art com a tela `</>` em índigo, Pixelify Sans no nome, Geist no texto e fundo quase preto. Arquivos, cores e regras em [`logo/README.md`](logo/README.md).
