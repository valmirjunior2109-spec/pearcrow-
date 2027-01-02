# Reddit: Pearcrow Cloud sem ser banido

*Atualizado em 2027-01-02 para o Pearcrow Cloud. Substitui os posts que vendiam o relatório avulso e a checagem diária.*

Os textos estão em inglês e prontos para colar, com o link de cada sub já montado; as instruções estão em português.

**O que se vende:** o Pearcrow Cloud, US$ 19/mês por app. Um script avisa por e-mail quando um visitante encontra uma falha nova. **A porta de entrada grátis** é o script open source, que mostra as falhas só na tela de quem abre o app com `?pearcrow`.

**Para quem:** quem já tem app no ar com usuários ou pagamentos.

## Regras (valem para todos os posts)

1. **Conta com histórico.** Antes do primeiro post: 1 a 2 semanas só comentando (seção 1), sem citar a Pearcrow.
2. **Um sub por dia, no máximo.** Cada post é diferente de propósito: nunca cole o mesmo texto em dois subs.
3. **Leia as regras do sub no dia** (barra lateral e post fixado). Se houver tópico semanal de autopromoção, poste lá.
4. **Sub rígido: mensagem aos moderadores antes** (seção 2). r/lovable e r/ClaudeAI sempre.
5. **Responda todo comentário no mesmo dia**, inclusive as críticas.
6. **Nunca:** conta extra, pedir votos, encurtador de link, apagar e repostar o mesmo post.
7. **Confira a frase de vendas no dia.** Os posts dizem "no paying customers yet". Quando entrar a primeira venda, troque por "my first paying customer came in on [data]" ou corte a frase.
8. **Não prometa o que o Cloud não faz:** ele não lê logs do servidor, não corrige o código, não vê dentro do campo de cartão do Stripe e não pega falha que o servidor responde como sucesso.

Ordem (um por dia, depois das semanas de comentários): r/SideProject → r/indiehackers → r/microsaas → r/vibecoding → r/lovable → r/cursor → r/ClaudeAI → r/webdev (só no sábado).

---

## 1. Comentários de ajuda (semanas 1 e 2, sem link)

Procure "app broke", "works locally but not in production", "blank screen", "500 error", "users can't sign up", "checkout not working". Responda só onde ajuda de verdade e mude as palavras a cada uso.

**Tela em branco depois do deploy**
```
Open DevTools (F12) → Console on the blank page. A white screen after deploy is often a JavaScript error thrown during render, like "Cannot read properties of undefined" because an API returned something different in production. The Network tab will show which request failed.
```

**Funciona local, quebra em produção**
```
First thing I'd check is an environment variable that exists in your local .env but was never added to your host (Vercel/Netlify/Lovable settings). Look in the Network tab for a request returning 500 or 401, then compare the env vars on both sides.
```

**Cadastro falha no Supabase**
```
If the sign-up request works but the next one returns 401 or 403, look at your row-level security policies. A common case: the user is created, but no policy allows the insert into your profiles table. The response body in the Network tab usually names the table.
```

**Visitas, mas nenhum cadastro**
```
Before changing the landing page, sign up yourself on a phone, in a private window, with a new email. Keep the Network tab open if you can. It rules out a broken form before you start blaming the idea.
```

Só depois de 2 semanas, e só quando alguém pedir uma ferramenta:
```
I make a free open-source script for this: add one line, open your app with ?pearcrow, and it lists what fails while you use it. https://pearcrow.com/?utm_source=reddit&utm_medium=comment&utm_campaign=cloud (disclosure: it's mine, and there's a paid version)
```

---

## 2. Mensagem aos moderadores

```
Hi! I'm a solo builder. I made a free, open-source script that shows what fails in an app built with AI (Lovable, Cursor, etc.) while you use it. There's also a paid version that emails you when a visitor hits an error.

I think it could help people here, but I don't want to break the self-promotion rules. Would a post about it be OK, or is there a better place or day for it?

Thanks either way!
```

---

## 3. r/SideProject

**Title:**
```
Nobody signed up. Was it a bad idea, or a broken button? I built something to rule out the button
```

**Body:**
```
When someone hits an error in a small app, they usually don't write to you. They leave. From your side, a broken sign-up and a bad idea look the same: zero sign-ups.

That's easy to miss when an AI agent wrote the code. It says "done", the build passes, you deploy, and nobody checks what happens for a real visitor.

So I built Pearcrow. You add one line to your app. When a visitor hits a failed request, a crash or a file that doesn't load, you get an email with the likely cause and a report you can paste into Cursor, Lovable or Claude Code.

There are two versions:

- Free and open source: shows what fails on your own screen while you use your app. No account.
- Cloud, $19/month per app: covers all your visitors and emails you when something new breaks.

What it can't do: read your server logs or fix the code by itself.

This is my third product direction, after a video tool for creators and an accessibility scanner for Shopify stores. No paying customers yet, so blunt feedback helps me more than upvotes.

Example dashboard, no sign-up: https://pearcrow.com/cloud/example?utm_source=reddit&utm_medium=community&utm_campaign=cloud&utm_content=SideProject

If you have an app live: how would you find out today that your sign-up stopped working?
```

---

## 4. r/indiehackers

**Title:**
```
I changed my pricing 4 times in 2 weeks with zero customers. Here's what I'm doing instead
```

**Body:**
```
My product finds what breaks in apps built with AI. In the last two weeks of December I went through this:

- $29 one-time for a full report
- $19 for the same report
- $10 for the same report
- everything free, with a paid plan "coming soon"
- $19/month for something different

None of those changes came from a customer, because I didn't have any. I was editing the pricing page instead of talking to people.

So I've stopped. One offer for the next 14 days: $19/month, one app, and you get an email when a visitor hits an error, with the likely cause and a report for your coding agent.

And one job: find people whose app already has users, and install it with them.

If 3 people pay, I keep going. If nobody does, at least I'll know it wasn't for lack of asking.

Two questions for people with a live app:

1. When did you last learn about a bug from a customer, and what did it cost you?
2. Would you put a small script from a solo founder on your production app? If not, what would change your mind?

The product is Pearcrow. I'll leave the link out of the post and share it if anyone asks.
```

Publique só se você for mesmo cumprir os 14 dias. Os preços vêm do histórico do repositório (até 31/12). Confira também se é verdade que nenhuma mudança veio de um cliente.

Se pedirem o link:
```
Sure, it's mine: https://pearcrow.com/cloud?utm_source=reddit&utm_medium=comment&utm_campaign=cloud&utm_content=indiehackers
```

---

## 5. r/microsaas

**Title:**
```
Free open-source script, paid cloud version: where would you draw the line?
```

**Body:**
```
Solo builder here. I make a script that shows what fails in a web app: failed requests, crashes, files that don't load. Each one comes with a likely cause and a report you can paste into your coding agent.

Current split:

- Free, MIT license: you see the failures in your own browser while you use your app. No account, no limits.
- $19/month per app: you see the failures your visitors hit, with history, and get an email when something new breaks.

My reasoning is that seeing other people's errors needs a server, so that's where the cost and the value are.

What worries me: the free version may be enough for people without users, and people with plenty of users may already have Sentry. The paid plan is for the gap in between: a live app, some customers, no dev team.

No paying customers yet. Questions:

1. Is that gap real, or am I describing a segment that doesn't pay?
2. Would you price it per app, or by number of visitors?

Not dropping a link so this stays a pricing discussion.
```

Se pedirem o link:
```
Sure, it's my product: https://pearcrow.com/?utm_source=reddit&utm_medium=comment&utm_campaign=cloud&utm_content=microsaas
```

---

## 6. r/vibecoding

**Title:**
```
4 ways your app can lose a customer without you knowing (and how to check each one)
```

**Body:**
```
None of these fail the build, and you may not notice them on your own machine:

1. **The checkout gets rate limited.** The API returns 429 and the button does nothing. Check: in Stripe test mode, click pay several times quickly and watch the Network tab.
2. **Your AI provider runs out of credit.** Every AI call fails until you top up. Check: set a usage alert with your provider, and show a real message when the call fails.
3. **A database rule blocks new users.** Your account works because it already exists. A new one gets a 403. Check: sign up with a new email in a private window.
4. **A page crashes on empty data.** You have data, a new user doesn't. Check: open every page with a brand-new account.

Do all four after each big change, once on desktop and once on a phone.

The catch is that this only tells you about today, on your device. I'm building a tool for the rest: one line in your app, and you get an email when a visitor hits something like this. It's $19/month, and there's a free open-source version that shows failures on your own screen: https://pearcrow.com/?utm_source=reddit&utm_medium=community&utm_campaign=cloud&utm_content=vibecoding (disclosure: it's mine)

What's the worst one you found out about too late?
```

---

## 7. r/lovable (só com OK dos moderadores)

**Title:**
```
Free script that shows why something fails in your Lovable app, in plain words
```

**Body:**
```
When a button does nothing in a published Lovable app, the reason is usually in the browser's developer tools, which aren't much fun to read if you're not a developer.

I made a free, open-source script that puts it on the screen in plain words. Ask Lovable to add it, publish, and open your app with ?pearcrow at the end of the address. Then sign up, log in, pay. Each failure shows up with the likely cause and a report to paste back into Lovable.

Your visitors don't see the panel, and the free script doesn't send anything out of your browser.

The request to paste into Lovable is on the home page: https://pearcrow.com/?utm_source=reddit&utm_medium=community&utm_campaign=cloud&utm_content=lovable#install

Disclosure: I built it. There's also a $19/month version that emails you when a visitor hits an error, but you don't need it to use the script.

If you get stuck installing it, comment here and I'll help.
```

---

## 8. r/cursor

**Title:**
```
Stop telling Cursor "it's broken, fix it". Give it this instead
```

**Body:**
```
"It's broken, fix it" makes Cursor guess. Give it these instead:

1. The console error, copied exactly.
2. The failing request: method, URL, status code and response body (DevTools → Network). Remove tokens and personal data first.
3. The steps: which page, what you clicked, what you expected.

Here's a template:

    On /signup, after submitting the form, I expected to land on /dashboard.
    Instead nothing happened.
    Request: POST /rest/v1/profiles → 403
    Response: new row violates row-level security policy for table "profiles"
    Find the cause before changing code, and change as little as possible.

That works when you can reproduce the bug. When it only happens to a user, you get "it doesn't work" and nothing else.

I'm building a tool for that part: it catches failures in your visitors' browsers and writes them up as a report for your agent. Paid, with a free open-source version for your own screen: https://pearcrow.com/?utm_source=reddit&utm_medium=community&utm_campaign=cloud&utm_content=cursor (disclosure: it's mine)

How do you feed user-reported bugs to Cursor?
```

---

## 9. r/ClaudeAI (só com OK dos moderadores ou no tópico permitido)

**Title:**
```
I made an open-source script that turns browser failures into a report for Claude Code
```

**Body:**
```
Claude Code can read your code, but it doesn't see what happened in the browser unless you tell it. Copying errors out of DevTools by hand gets old, so I made a script for it.

Add one line to your app and open it with ?pearcrow. While you click around, a small panel lists failed requests, crashes and files that don't load. "Copy for my agent" gives you a report to paste into Claude Code.

A few details:

- MIT license, no account. The free script sends nothing out of your browser.
- It removes keys, tokens, emails and address parameters by pattern. Read the report before posting it in public.
- The likely cause comes from rules, not AI, and it can be wrong.

Code: https://github.com/valmirjunior2109-spec/stillworks/tree/main/probe

Disclosure: I also sell a hosted version that does this for all your visitors. The script works without it.

What else would you want in the report to help Claude fix the problem on the first try?
```

---

## 10. r/webdev (só no Showoff Saturday)

**Title:**
```
[Showoff Saturday] One-line script that explains failed requests and crashes on your own screen
```

**Body:**
```
Pearcrow is a small open-source script (MIT). Put it first in the <head>, open your site with ?pearcrow, and a panel lists failed requests, uncaught errors and files that don't load, each with a likely cause.

- Without ?pearcrow, the free script stops right away: no panel, nothing recorded.
- The free script makes no calls of its own. Findings stay in the tab.
- Causes come from rules over the status and the error message, so they can be wrong.
- It can't see the reason behind a plain 500, failures returned as a 200, or what happens inside cross-origin frames such as Stripe's card field.

There's a paid hosted version that collects failures from all visitors. If you already run Sentry, you probably don't need it.

Code: https://github.com/valmirjunior2109-spec/stillworks/tree/main/probe
Site: https://pearcrow.com/?utm_source=reddit&utm_medium=community&utm_campaign=cloud&utm_content=webdev

I'd like feedback on the detection rules: which failures would you add?
```

---

## 11. Respostas prontas

**"Isso é propaganda"**
```
Fair, it's my product and I said so in the post. I tried to make the post useful on its own. If it breaks the rules here, I'm happy to take it down.
```

**"Por que não Sentry?"**
```
If you already use Sentry, you may not need this. Sentry goes much deeper and is made for developers. This is for founders without a dev team: one line, an email in plain words, and a report to paste into your AI.
```

**"Por que eu colocaria seu script em produção?"**
```
Good question to ask. The free script is open source, so you can read it first, and it only runs when the address has ?pearcrow. Cloud does send failures to my server: address parameters and the keys, tokens and emails it recognizes are removed before that, and IP addresses aren't stored. Details: https://pearcrow.com/privacy
```

**"Dá para fazer de graça"**
```
True, and the script is free for that reason. You'd pay for the part that needs a server: seeing what fails for your visitors and getting an email about it.
```

**"Ele corrige o bug?"**
```
No. It tells you what failed and the likely cause, and gives you a report for your coding agent. The agent, or you, makes the fix.
```

**"Por que tantos pivôs?"**
```
Because I kept building things people didn't need badly enough. This time I'm trying to get people to pay before I build more.
```

**Alguém se interessou e tem usuários**
```
Happy to install it with you, it takes about 10 minutes. We can trigger a test error so you see the alert arrive. It's $19/month, and the first payment is refundable within 14 days if it isn't useful.
```

---

## 12. Como medir

Todos os links usam `utm_campaign=cloud`. O `utm_content` diz o sub, e `utm_medium=comment` marca os links enviados em comentários. Anote por post: comentários de quem tem app com usuários, conversas, instalações e assinaturas. Votos não contam.
