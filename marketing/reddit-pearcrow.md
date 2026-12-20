# Reddit: Pearcrow sem ser banido

Substitui `waitlist-launch/reddit-posts.md` (da fase Publishub e da lista de espera). Os textos estão em inglês e prontos para colar, com o link de cada sub já montado; as instruções estão em português.

A trajetória contada nos posts vem do histórico do repositório: análise de retenção de vídeos curtos para criadores (o primeiro produto; o README conta "Publishub has pivoted twice"), scanner de acessibilidade para lojas Shopify (novembro, desligado no dia 22), Publishub para apps feitos com IA (dezembro), checagem 100% automática (17/12), troca de nome para Pearcrow e correção automática no GitHub (19/12). Nenhuma venda até 20/12/2026.

## Regras (valem para todos os posts)

1. **Conta com histórico.** Antes do primeiro post: 1 a 2 semanas só comentando (seção 1), sem citar a Pearcrow.
2. **Um sub por dia, no máximo.** Cada post abaixo é diferente de propósito: nunca cole o mesmo texto em dois subs.
3. **Leia as regras do sub no dia** (barra lateral e post fixado). Se o sub tiver tópico semanal de autopromoção, poste lá em vez de criar um post.
4. **Sub rígido: mensagem aos moderadores antes** (seção 2). r/lovable e r/ClaudeAI sempre.
5. **Responda todo comentário no mesmo dia**, inclusive as críticas.
6. **Nunca:** conta extra, pedir votos, encurtador de link, apagar e repostar o mesmo post.
7. **Atualize a frase de vendas:** os posts dizem "zero paying customers". Quando a primeira venda entrar, troque por "my first paying customer came in on [data]" ou corte a frase.

Ordem (um por dia, depois das 2 semanas de comentários): r/SideProject → r/indiehackers → r/vibecoding → r/lovable → r/cursor → r/ClaudeAI → r/webdev (só no sábado).

---

## 1. Comentários de ajuda (semanas 1 e 2, sem link)

Procure posts com "app broke", "works locally but not in production", "blank screen", "500 error", "Lovable deploy". Responda só onde ajuda de verdade e mude algumas palavras a cada uso.

**Tela em branco depois do deploy**
```
Open DevTools (F12) → Console on the blank page. A white screen after deploy is almost always a JavaScript error thrown during render, often "Cannot read properties of undefined" because an API returned something different in production. The Network tab will show which request failed.
```

**Funciona local, quebra em produção**
```
Nine times out of ten it's an environment variable that exists in your local .env but was never added to your host (Vercel/Netlify/Lovable settings). Look in the Network tab for a request returning 500 or 401, then compare the env vars on both sides.
```

**O agente disse que terminou, mas não funciona**
```
The agent only knows the code compiled. It never opened the page. After every task, open the main pages with the console open before you deploy. Boring, but it catches most of it.
```

Só depois de 2 semanas, e só quando alguém pedir uma ferramenta:
```
I built a free tool that does this check for you: it opens your public pages in a real browser and lists the errors. https://pearcrow.com/?utm_source=reddit&utm_medium=comment&utm_campaign=launch (disclosure: it's mine)
```

---

## 2. Mensagem aos moderadores

```
Hi! I'm a solo builder and I made a free, read-only tool that opens apps built with AI (Lovable, Cursor, etc.) in a real browser and lists what's broken. The free check needs no sign-up.

I think it could help people here, but I don't want to break the self-promotion rules. Would a post about it be OK, or is there a better place or day for it?

Thanks either way!
```

---

## 3. r/SideProject

**Title:**
```
3 products, 2 pivots, $0 in sales. Here's the side project I finally think is right
```

**Body:**
```
First I built a video retention tool for short-form creators. Nobody needed it badly enough. Then, in November, I built an accessibility scanner for Shopify stores and shut it down after a few weeks for the same reason.

Then I noticed my own problem. I build with Cursor and Claude Code, and the agent always says "done". The build passes, I deploy, and something is broken in production: an env var that never made it to the host, a TypeError that leaves a blank screen, a link to a page the agent renamed. The agent never opened the app. Neither did I.

So now I'm building Pearcrow. You paste a URL, and it opens your app in a real browser on desktop and phone, visits the public pages and records console errors and failing requests. About a minute later you get a report with the failing request, a screenshot, the steps to reproduce and a prompt you can paste straight into your coding agent.

It's read-only (it never logs in or submits forms) and covers public pages only for now.

Still zero paying customers, so honest feedback is worth more to me than upvotes. The check is free, no sign-up: https://pearcrow.com/?utm_source=reddit&utm_medium=community&utm_campaign=launch&utm_content=SideProject
```

---

## 4. r/indiehackers

**Title:**
```
I renamed my product 2 days ago. Here's the whole path that got me here
```

**Body:**
```
Quick timeline, because the path matters more than the product right now:

- First: a video retention tool for short-form creators, already called Publishub. Nobody paid.
- November: an accessibility scanner for Shopify stores. Shut down after a few weeks.
- December: Publishub pivoted to checking apps built with AI agents. At first I did the checks by hand for early customers. On Dec 17 I made it fully automatic, because a service that depends on me doesn't scale.
- Dec 19: renamed to Pearcrow. "Publishub" sounded like a content-publishing tool and I had to explain it every time. Pearcrow gives it a stronger identity and is easier to remember.

What it does now: you paste the URL of an app built with Lovable, Bolt, Cursor or Claude Code. It opens the app in a real browser, visits the public pages and lists what's broken, with the failing request, a screenshot and a prompt for your agent.

Pricing: free check, $29 one-time for the full report, $19/month for a daily check. On that plan it can also open a pull request with the fix on your GitHub.

Revenue so far: $0. That's why I'm here.

Two questions:
1. How do you check what your AI agent shipped before your users see it?
2. Would you pay once to see everything that's broken, or only for ongoing monitoring?

Try it on your own app: https://pearcrow.com/?utm_source=reddit&utm_medium=community&utm_campaign=launch&utm_content=indiehackers
```

Atenção: este post diz que você fez checagens à mão para os primeiros clientes. Se nenhum cliente chegou a receber checagem manual, troque a frase por "At first I planned to do the checks by hand."

---

## 5. r/vibecoding

**Title:**
```
The 4 bugs your AI agent will never see (because it never opens the app)
```

**Body:**
```
I've spent the last month building a tool that opens AI-built apps in a browser, and these are the bugs that keep showing up. None of them fail the build:

1. **Missing env var in production.** Works locally, the API route returns 500 in prod. Compare your host's env settings with your .env.
2. **Render crash, blank screen.** "Cannot read properties of undefined" because the data looks different in production. Only visible in the browser console.
3. **Broken internal links.** The agent renamed a route and didn't update the nav or footer. 404.
4. **Mobile layout breaks.** The agent only "saw" desktop. Tables overflow, buttons end up off-screen.

How to catch them yourself: after each task, open every main page with DevTools open, on desktop and in a phone-size window. Check Console and Network.

If you'd rather automate it: the tool I'm building does exactly this check and writes each problem as a prompt for your agent. Free, no sign-up: https://pearcrow.com/?utm_source=reddit&utm_medium=community&utm_campaign=launch&utm_content=vibecoding (disclosure: it's mine)
```

---

## 6. r/lovable (só com OK dos moderadores)

**Title:**
```
Free way to check your Lovable app for broken pages before your users find them
```

**Body:**
```
Lovable apps can look fine in the preview and still break once deployed: a request that returns 401 in production, a page that crashes when real data comes in, a link to a page that no longer exists.

I built a free check for this. Paste your .lovable.app or custom domain URL, and it opens the app in a real browser, visits the public pages and lists what's broken, with a prompt you can paste back into Lovable to fix it. No sign-up, read-only.

https://pearcrow.com/?utm_source=reddit&utm_medium=community&utm_campaign=launch&utm_content=lovable

Disclosure: I built it (it's my third attempt at a product this year, so feedback really helps). Happy to go through the results with anyone who tries it.
```

---

## 7. r/cursor

**Title:**
```
Stop telling Cursor "it's broken, fix it". Give it this instead
```

**Body:**
```
"It's broken, fix it" makes Cursor guess. What works much better is handing it three things:

1. The console error, copied exactly.
2. The failing request: method, URL, status code and response body (DevTools → Network).
3. The steps to reproduce: which page, what you clicked, what you expected.

With those, Cursor usually fixes it on the first try instead of rewriting half the file.

I got tired of collecting that by hand after every deploy, so I built a tool that opens the deployed app in a real browser and writes each problem in that format. Free check, no sign-up: https://pearcrow.com/?utm_source=reddit&utm_medium=community&utm_campaign=launch&utm_content=cursor (disclosure: it's mine)

How do you feed bugs to Cursor?
```

---

## 8. r/ClaudeAI (só com OK dos moderadores ou no tópico permitido)

**Title:**
```
Claude Code writes the change but never opens the app. I built an open-source loop for that
```

**Body:**
```
Claude Code is great at writing the change and bad at knowing whether the app still works, because it never opens it.

I built stillworks, an open-source verification loop. It finds your dev server, runs your app's user journeys in a real browser after each change and hands the report back to the agent. Claude can also write the journeys itself through MCP.

It came out of my own product, a hosted check for deployed apps, but the open-source part is the point here: the agent checks its own work before you deploy.

https://github.com/valmirjunior2109-spec/stillworks

Feedback welcome, especially from people already doing something similar.
```

Antes deste post: confira se o repositório do stillworks está público, com README e instalação funcionando. O post depende disso.

---

## 9. r/webdev (só no Showoff Saturday)

**Title:**
```
[Showoff Saturday] A read-only browser check for apps built with AI agents
```

**Body:**
```
Pearcrow opens a deployed app in Chromium at desktop and phone sizes, visits the public pages, follows internal links and records console errors, failing requests and 404s. The report includes the failing request, a screenshot and the steps to reproduce, written so you can hand it to a coding agent.

Read-only, no SDK, no access to your code. Public pages only for now.

It's my third product this year after two that didn't work, so technical feedback is very welcome.

Free check: https://pearcrow.com/?utm_source=reddit&utm_medium=community&utm_campaign=launch&utm_content=webdev
```

---

## 9b. r/microsaas

**Title:**
```
Pricing my micro SaaS before the first sale: one-time report or monthly plan?
```

**Body:**
```
Solo builder here. Third product this year, after a video retention tool for creators and an accessibility scanner for Shopify stores. Neither got paid users, so this time I'm thinking about pricing before I write more features.

The product: Pearcrow. You paste the URL of an app built with Lovable, Bolt, Cursor or Claude Code. It opens the app in a real browser on desktop and phone, visits the public pages and lists what's broken: console errors, failing requests, 404s. Each problem comes with a screenshot, steps to reproduce and a prompt to paste into your coding agent.

Current pricing:
- Free check: how many problems it found, what kind, and the most serious one in full.
- $9 one-time: the full report for that app.
- $19/month: a daily check, alerts when something new breaks, and a pull request with the fix on your GitHub.

My reasoning: the free check proves it works, $9 is an impulse buy for someone who just shipped, and the monthly plan is for people who deploy every week.

What worries me: people who vibe-code often ship once and move on, so they may never need monitoring. And $9 might be too cheap to matter, or too cheap to be taken seriously.

Revenue so far: zero. Questions for people who've been here:
1. Did a one-time option help you convert to monthly, or just cannibalize it?
2. Would you charge more for the one-time report?

Not dropping a link so this stays a pricing discussion. If anyone wants to see the flow, ask and I'll share it in the comments.
```

Se alguém pedir o link, responda com:
```
Sure, it's my product: https://pearcrow.com/?utm_source=reddit&utm_medium=comment&utm_campaign=launch&utm_content=microsaas (free check, no sign-up)
```

Sem link no corpo de propósito: é o formato com menos risco. Antes de postar: confira se o r/microsaas tem tópico semanal de autopromoção. Se tiver, poste lá. O título não tem cifrão de propósito, para não cair no filtro como o r/SideProject.

---

## 10. Respostas prontas

**"Isso é propaganda"**
```
Fair, it's my product and I said so up front. I tried to make the post useful on its own. If it breaks the rules here, I'm happy to take it down.
```

**"Por que não Playwright?"**
```
If you already have tests, keep them. This is for when you don't: no test files, no setup. And stillworks, the engine, is open source if you'd rather own it.
```

**"Acessa meu código?"**
```
No. It only opens the deployed app like a visitor would: no login, no form submissions, no repo access.
```

**"Por que tantos pivôs?"**
```
Because I kept building things people didn't need badly enough. This time I started from a problem I have every week myself, which feels different. Ask me again in a few months.
```

**Alguém testou e achou problemas**
```
Thanks for trying it! Want me to go through the top one with you? Happy to help even if you never pay for anything.
```
