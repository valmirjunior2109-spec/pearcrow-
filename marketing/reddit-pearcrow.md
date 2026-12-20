# Reddit: Pearcrow sem ser banido

Substitui `waitlist-launch/reddit-posts.md` (da fase Publishub e da lista de espera). Os textos estão em inglês; as instruções, em português.

## Regras (todas valem para todos os posts)

1. **Conta com histórico.** Antes do primeiro post: 1 a 2 semanas comentando de verdade (seção 1), sem citar a Pearcrow.
2. **Um sub por dia, no máximo.** Nunca o mesmo texto em dois subs: cada post abaixo é diferente de propósito.
3. **Leia as regras do sub no dia** (barra lateral e post fixado). Se o sub pedir, use o tópico semanal de autopromoção em vez de um post.
4. **Na dúvida, mensagem aos moderadores antes** (seção 2).
5. **Sempre diga que é seu:** "I built this". Nunca conta extra, nunca pedir votos, nunca encurtador de link.
6. **Responda todo comentário no mesmo dia**, inclusive as críticas. Quem some depois de postar parece spam.
7. **Nada inventado.** Os exemplos de erro vêm do relatório de exemplo e do app de demonstração do site (`pearcrow.com/demo/bugs`: 4 problemas em 41 s). Onde está `[YOUR STORY]`, escreva o que aconteceu com você de verdade, ou corte o trecho.

Links (troque `SUB` pelo nome do sub, sem o `r/`):
`https://pearcrow.com/?utm_source=reddit&utm_medium=community&utm_campaign=launch&utm_content=SUB`

Ordem sugerida (um por dia, depois das 2 semanas de comentários): r/SideProject → r/indiehackers → r/vibecoding → r/lovable → r/cursor → r/ClaudeAI → r/webdev (só no sábado).

---

## 1. Comentários de ajuda (semanas 1 e 2, sem link)

Procure posts com "app broke", "works locally but not in production", "blank screen", "500 error", "Lovable deploy". Responda só onde dá para ajudar de verdade. Adapte, nunca cole igual duas vezes.

**Tela em branco depois do deploy**
```
Open DevTools (F12) → Console on the blank page. A white screen after deploy is almost always a JavaScript error thrown during render, often something like "Cannot read properties of undefined" because an API returned something different in production. The Network tab will show which request failed.
```

**Funciona local, quebra em produção**
```
Nine times out of ten it's an environment variable that exists in your local .env but wasn't added to your host (Vercel/Netlify/Lovable settings). Check the Network tab for a request returning 500 or 401, then compare the env vars on both sides.
```

**O agente disse que terminou, mas não funciona**
```
The agent only knows the code compiled. It never opened the page. After every task I open the main pages with the console open before I deploy. Boring, but it catches most of it.
```

Só depois de 1 ou 2 semanas, e só quando alguém pedir uma ferramenta, dá para dizer:
```
I built a free tool that does this check for you (opens your public pages in a real browser and lists the errors): [LINK]. Disclosure: it's mine.
```

---

## 2. Mensagem aos moderadores (antes de postar em sub rígido)

```
Hi! I'm a solo builder and I made a free, read-only tool that opens apps built with AI (Lovable, Cursor, etc.) in a real browser and lists what's broken. No sign-up needed for the free check.

I think it could help people here, but I don't want to break the self-promotion rules. Would a post about it be OK, or is there a better place/day for it?

Thanks either way!
```

---

## 3. r/SideProject (o mais aberto; comece por ele)

**Title:**
```
I built a tool that opens your AI-built app in a real browser and tells you what's broken
```

**Body:**
```
I build with Cursor and Claude Code, and the same thing kept happening: the agent says "done", the build passes, I deploy, and a page is broken in production. A missing env var, a TypeError that leaves a blank screen, a link that 404s. [YOUR STORY]

So I built Pearcrow. You paste a URL, it opens the app in Chromium at desktop and phone sizes, visits the public pages, and records console errors and failing requests. About a minute later you get a report with the failing request, a screenshot and a prompt you can paste into your coding agent.

What it doesn't do: it's read-only (never logs in or submits forms) and only covers public pages for now.

The check is free, no sign-up: [LINK]

I'd love feedback, especially on false positives.
```

---

## 4. r/indiehackers (conte a história, inclusive a troca de nome)

**Title:**
```
I renamed my product after months of explaining what it does. Here's what I'm building now
```

**Body:**
```
For months my product was called Publishub. Every time I shared it I had to add a sentence explaining it wasn't a publishing tool. I renamed it to Pearcrow, a name with a stronger identity that's easier to remember.

What it does: apps built with Lovable, Bolt, Cursor or Claude Code often break in ways the agent never sees, because nobody opens the app after the build passes. Pearcrow opens your public pages in a real browser and lists what's broken, with evidence and a prompt for your agent.

Pricing so far: free check, $9 one-time for the full report, $19/month for a daily check. No paying customers yet, so I'm here to learn.

Questions for you:
1. How do you check what your agent shipped?
2. Would you pay once to see everything, or only for ongoing monitoring?

Link if you want to try it on your app: [LINK]
```

Atenção: "No paying customers yet" é verdade hoje. Apague a frase se isso mudar.

---

## 5. r/vibecoding (valor primeiro; link no fim)

**Title:**
```
The 4 bugs your AI agent will never see (because it never opens the app)
```

**Body:**
```
After a lot of "it's done!" from agents that turned out not to be done, these are the bugs I see over and over in vibe-coded apps. None of them fail the build:

1. **Missing env var in production.** Works locally, the API route returns 500 in prod. Check your host's env settings against your .env.
2. **Render crash → blank screen.** "Cannot read properties of undefined" because the data shape changed. Only visible in the browser console.
3. **Broken internal links.** The agent renamed a route and didn't update the footer/nav. 404.
4. **Mobile layout breaks.** The agent only "saw" desktop. Overflowing tables, buttons off-screen.

How to catch them yourself: after each task, open every main page with DevTools open, on desktop and on a phone-size window. Check Console and Network.

If you'd rather automate that: I built a free tool that does exactly this check and writes the result as a prompt for your agent: [LINK] (disclosure: it's mine).
```

---

## 6. r/lovable (só se as regras permitirem; mensagem aos mods antes)

**Title:**
```
Free way to check your Lovable app for broken pages before your users find them
```

**Body:**
```
Lovable apps can look fine in the preview and still break once deployed: a request that returns 401 in production, a page that crashes when real data comes in, a link to a page that no longer exists.

I built a free check for this: paste your .lovable.app (or custom domain) URL, and it opens it in a real browser, visits the public pages and lists what's broken, with a prompt you can paste back into Lovable to fix it. No sign-up, read-only.

[LINK]

Disclosure: I built it. Happy to look at results with anyone who tries it.
```

---

## 7. r/cursor (técnico; foco no prompt para o agente)

**Title:**
```
Giving Cursor a bug report it can actually act on (instead of "it's broken, fix it")
```

**Body:**
```
"It's broken, fix it" makes Cursor guess. What works much better is giving it the failing request, the console error and the steps to reproduce.

My manual version: open the page with DevTools, copy the console error and the failing request (method, URL, status, response body), add the steps, paste into Cursor.

I got tired of doing that by hand, so I built a tool that does it: it opens your deployed app in a real browser and writes each problem as a prompt for your agent. Free check, no sign-up: [LINK] (mine, disclosure).

Curious how others here feed bugs to Cursor.
```

---

## 8. r/ClaudeAI (rígido: só com OK dos mods ou no tópico permitido)

**Title:**
```
Letting Claude Code check its own work: an open-source verification loop
```

**Body:**
```
Claude Code is great at writing the change and bad at knowing whether the app still works, because it never opens it.

I built stillworks, an open-source loop for this: it finds your dev server, runs your app's journeys in a real browser after each change, and hands the report back to the agent. Claude can also write the journeys itself through MCP.

For the deployed app there's a hosted version (Pearcrow) with a free check, but the open-source part is the point here.

Feedback welcome, especially from people already doing something similar.
```

Antes de postar este: confira se o stillworks está público, com README e instalação funcionando. O post depende disso. Se for linkar, use o GitHub do stillworks, não a Pearcrow.

---

## 9. r/webdev (só no Showoff Saturday)

**Title:**
```
[Showoff Saturday] A read-only browser check for apps built with AI agents
```

**Body:**
```
Pearcrow opens a deployed app in Chromium (desktop and phone), visits the public pages, follows internal links and records console errors, failing requests and 404s. The report includes the failing request, a screenshot and steps to reproduce, written so you can hand it to a coding agent.

Read-only, no SDK, no access to your code. Public pages only for now.

Free check: [LINK]

Built solo. Technical feedback very welcome.
```

---

## 10. Respostas prontas

**"Isso é propaganda"**
```
Fair, it's my product and I said so. I tried to make the post useful on its own; if it breaks the rules here I'm happy to take it down.
```

**"Por que não Playwright?"**
```
If you already have tests, keep them. This is for when you don't: no test files, no setup. And stillworks, the engine, is open source if you'd rather own it.
```

**"Acessa meu código?"**
```
No. It only opens the deployed app like a visitor: no login, no form submissions, no repo access.
```

**Alguém testou e achou problemas**
```
Thanks for trying it! Want me to look at the top one with you? Happy to help even if you never pay for anything.
```
