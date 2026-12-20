# Indie Hackers: Publishub is now Pearcrow

Post de troca de nome e de venda, em inglês (o idioma da comunidade). Todo link leva `utm_campaign=rename` para medir o que veio deste post.

Ordem: publicar o post (1 e 2), logo depois o primeiro comentário (3), usar as respostas prontas (4) nos comentários e mandar a mensagem privada (5) para quem testou.

---

## 1. Título

```
Publishub is now Pearcrow. Paste your URL and see what your AI agent broke (free, 60 seconds)
```

## 2. Texto do post

```
**Publishub is now Pearcrow.**

If you've seen Publishub here before: same product, same builder, new name. "Publishub" sounded like a content-publishing tool, and I had to explain it every single time. So on Dec 19 I renamed it to Pearcrow, a name with a stronger identity that's easier to remember. getpublishub.com redirects to pearcrow.com, so old links still work.

**What Pearcrow does**

If you built your app with Lovable, Bolt, Cursor or Claude Code, it probably has a bug your users found before you did.

Not because you're careless. Because nobody opened the app. The agent finished, the build passed, you deployed. Meanwhile:

- /pricing returns 500 because an env var is missing in production
- /dashboard throws "TypeError: plan is undefined" and shows a blank screen
- the footer links to a page that 404s

Your visitors see that and leave. They don't send a bug report.

**Paste your URL and see for yourself:** https://pearcrow.com/?utm_source=indiehackers&utm_medium=community&utm_campaign=rename

Pearcrow opens your app in a real browser (desktop and phone), visits every public page, and lists what's broken. It takes about a minute. No sign-up, no SDK, no access to your code. Read-only: it never logs in or changes anything.

On our demo app with planted bugs it finds 4 problems in 41 seconds.

**The free check shows the worst problems. $29 unlocks all of them**, each with:
- the exact request that failed and a screenshot
- steps to reproduce
- a ready prompt: paste it into Cursor or Claude Code and the agent fixes it without guessing
- re-checks to confirm the fix worked

One-time payment. No subscription. Refundable on request within 14 days.

**Want it watched every day?** $19/month checks your app daily and emails you only when something new breaks. Cancel anytime yourself: https://pearcrow.com/founding?utm_source=indiehackers&utm_medium=community&utm_campaign=rename

Covers public pages today. Login and checkout flows are next.

**Lesson from the rename:** if your product's name needs a sentence after it every time, the name is doing the wrong job.
```

## 3. Primeiro comentário (logo depois do post)

Promete que você olha o app de quem comentar: use só se puder responder no mesmo dia.

```
Builder here. Happy to run the check on your app myself and tell you what I see: drop your URL below.

Two things I'd love to know:
1. How do you check what your agent shipped today? Clicking around by hand?
2. Would you rather pay $29 once to see everything, or $19/month to have it watched?
```

## 4. Respostas prontas

**"Why not just Playwright / tests?"**
```
You can, and if you have tests, keep them. Pearcrow is for when you don't: no setup, no test files, nothing to maintain. You paste a URL and get evidence in a minute. If you want it in your own repo, stillworks is the free open-source version that runs locally.
```

**"Does it access my code or data?"**
```
No. It only opens the app you deployed, like a visitor would. It never logs in, submits forms or clicks anything that changes data, and it has no access to your repo.
```

**"What about login and checkout?"**
```
Not yet. Today it covers public pages only. Login and checkout are next, and I'd rather say that up front than promise it.
```

**"It found problems, now what?"**
```
The free report shows the worst ones. The $29 report has all of them with the failing request, screenshot and a prompt for your agent. Paste the prompt into Cursor or Claude Code and it fixes it. Re-checks are included to confirm.
```

**"It found zero problems"**
```
Good news: you found that out before your users did. If you ship often, the $19/month monitor re-runs it daily and only emails you when something new breaks.
```

**"Why the new name?"**
```
"Publishub" sounded like a blogging tool and needed a sentence after it every time. Pearcrow gives the product a stronger identity and is easier to remember. Same product, same prices, old links redirect.
```

## 5. Mensagem privada (para quem comentou e testou)

Troque `[APP]` e `[N]` pelo app da pessoa e pelo número de problemas.

```
Hey, saw you ran the check on [APP]. It found [N] problems: the free report shows the worst ones. Want me to walk you through the fix for the top one? If you want the full list with prompts for your agent, it's $29 one-time from the report page.
```

Para quem já decidiu assinar o Monitor, o link vai direto ao pagamento:
`https://pearcrow.com/founding/checkout?utm_source=indiehackers&utm_medium=dm&utm_campaign=rename`

---

## Antes de postar

- Confira se "I had to explain it every single time" é verdade; ajuste se não for.
- O Indie Hackers derruba posts que parecem só anúncio. Se cair, reposte com o começo em formato de história (por que você constrói isso sozinho) e o link só no fim.
- Nada aqui é inventado: os três erros são os do relatório de exemplo do site; "4 problems in 41 seconds" é o teste do app de demonstração da home. Sem depoimentos nem números de clientes até eles existirem.
