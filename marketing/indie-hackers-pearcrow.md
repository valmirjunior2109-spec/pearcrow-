# Indie Hackers: Pearcrow Cloud

*Atualizado em 2027-01-02. Substitui o post da troca de nome, que vendia o relatório de US$ 29.*

Post em inglês (o idioma da comunidade). Todo link leva `utm_campaign=cloud`. O objetivo é começar conversas com quem já tem app no ar com usuários, não juntar visitas.

Ordem: publicar o post (1 e 2), logo depois o primeiro comentário (3), usar as respostas prontas (4) e mandar a mensagem privada (5) só para quem interagiu.

---

## 1. Título

```
Nobody signed up. Bad idea, or broken button?
```

Alternativa:
```
Your customer couldn't pay. Would you know?
```

## 2. Texto do post

```
If your sign-up broke this morning, how would you find out?

For many small apps, the answer is "a customer would tell me". Most won't. They leave, and you see a quiet day. Then you rewrite the landing page, or drop the idea, when the problem was a request returning 403.

I build with AI agents, and they make this easier to miss. The agent says "done", the build passes, you deploy. Nobody checks what happens for a visitor on another device, with a new account and no data.

**So I built Pearcrow Cloud.** You add one line to your app. When a visitor hits something new, you get an email with:

- what failed, for example "Sign-up: POST /rest/v1/profiles → 403"
- the likely cause, in plain words
- when it started and about how many visitors hit it
- a report to paste into Cursor, Lovable or Claude Code

**What it can't do:** read your server logs, see inside Stripe's card field, or fix the code for you. If you already use Sentry, you may not need it.

**Price:** $19/month for one app. Cancel yourself anytime, and the first payment is refundable within 14 days. There's also a free open-source script that shows the failures on your own screen, with no account.

**Where I am:** no paying customers yet. Over the next two weeks I'm not adding features. I'm looking for founders whose app already has users, and I'll install it with each of them.

You can see an example dashboard without signing up: https://pearcrow.com/cloud/example?utm_source=indiehackers&utm_medium=community&utm_campaign=cloud

How did you find out about the last bug that reached your customers?
```

## 3. Primeiro comentário (logo depois do post)

Promete instalar junto: use só se puder responder no mesmo dia.

```
Builder here. If your app is live and has users, comment what it does and what you built it with. I'll install this with you: about 10 minutes, and we trigger a test error so you can see the alert arrive.

If you don't have users yet, the free script is enough: https://pearcrow.com/?utm_source=indiehackers&utm_medium=comment&utm_campaign=cloud#install
```

## 4. Respostas prontas

**"How is this different from Sentry?"**
```
Sentry goes much deeper and is made for developers. If you have it set up and read it, keep it. Pearcrow is for founders without a dev team: one line, an email in plain words, and a report to paste into your AI.
```

**"Why not just write tests?"**
```
If you have tests, keep them. They check the paths you thought of, before you deploy. This tells you what failed for a real visitor afterwards.
```

**"What data do you collect?"**
```
The failures: the request and its status, the error message, the page and when it happened. Keys, tokens, emails and address parameters are filtered out by pattern before anything is sent, and IP addresses aren't stored. The free script sends nothing. Details: https://pearcrow.com/privacy
```

**"Does it slow down my app?"**
```
It's one small file, and your visitors don't see anything. The free version's code is public if you want to read it first: https://github.com/valmirjunior2109-spec/stillworks/tree/main/probe
```

**"Will I get flooded with emails?"**
```
No. You get an email when something new breaks or comes back, at most one an hour, plus one if it's checkout or sign-up. You can turn the emails off in the dashboard.
```

**"$19 is too much for my small app"**
```
Fair. If nobody is paying you yet, use the free script. Cloud makes sense when one lost customer costs you more than $19.
```

**"What happened to the $29 report?"**
```
It's gone. The check by URL and its full report are free now. The paid product is Cloud, which watches what your visitors hit.
```

## 5. Mensagem privada (só para quem comentou)

Troque `[APP]`.

**Primeira mensagem, sem link:**
```
Hey, thanks for the comment. Is [APP] live with users already? If so, how do you find out today when something fails for one of them?
```

**Se a pessoa sentir a dor:**
```
That's the case I built this for. Want to install it together? About 10 minutes: you add one line, we trigger a test error, and you see the email arrive. It's $19/month, and the first payment is refundable within 14 days if it isn't useful.
```

**Se disser sim, o link vai direto à assinatura:**
```
https://pearcrow.com/cloud?utm_source=indiehackers&utm_medium=dm&utm_campaign=cloud#subscribe
```

---

## Antes de postar

- Confira se "no paying customers yet" ainda é verdade.
- Confira se você pode mesmo instalar junto com quem responder e ficar duas semanas sem feature nova. O post promete as duas coisas.
- Teste o fluxo inteiro no seu próprio app: assinar, colar a linha, provocar um erro e receber o e-mail.
- O erro do post é do exemplo da home, não de um cliente. Não apresente como caso real.
- Sem depoimentos nem números de clientes até eles existirem.
