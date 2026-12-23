/**
 * Os guias (pearcrow.com/guides/<slug>): respostas completas às perguntas que quem constrói com IA faz
 * ao Google e ao ChatGPT. Cada um começa pela resposta direta (é o trecho que os assistentes citam), segue
 * com passos concretos e termina no teste grátis e no plano pago (Pearcrow Monitor). Só fatos gerais e verificáveis:
 * nada de estatística inventada, nada de promessa do produto que ainda não existe.
 */

export interface GuideStep {
  title: string;
  text: string;
  /** Um trecho de código ou comando, mostrado em bloco. */
  code?: string;
}

export interface GuideSection {
  heading: string;
  paragraphs?: string[];
  steps?: GuideStep[];
}

export interface Guide {
  slug: string;
  /** A pergunta, como a pessoa escreve. Vira o <h1> e o título da página. */
  title: string;
  description: string;
  /** A resposta curta, em 2 a 4 frases: o primeiro bloco da página. */
  answer: string;
  sections: GuideSection[];
  faq: { q: string; a: string }[];
  /** Para o formulário do teste grátis e os eventos do funil. */
  source: string;
  updated: string;
}

export const GUIDES: Guide[] = [
  {
    slug: "ai-says-it-works-but-app-is-broken",
    title: "My AI says the code works, but my app is broken. What should I check?",
    description:
      "Your coding agent said \"done\" and the app is broken anyway. Where AI-written changes usually break, and a 10-minute check to find the problem before your users do.",
    answer:
      "An AI coding agent judges its own work from the code it wrote, not from the running app, so \"done\" means the change compiles, not that users can still sign up or pay. Open the app the way a user does: load the main pages with the browser console open, submit each important form and reload to see if the data is really there, and check the pages the agent didn't mention, because that's where unexpected changes break things.",
    sections: [
      {
        heading: "Why it happens",
        paragraphs: [
          "Agents like Claude Code, Cursor, Codex, Lovable and Bolt check their work with what they can see: the code compiles, the types match, maybe a few tests pass. None of that proves a person can click through the app.",
          "Three patterns cause most of the surprises: the agent changes a file you didn't ask it to touch, it changes one side of a contract (a field name, an API route) without the other, or it writes a test that checks its own implementation instead of the behavior you wanted.",
        ],
      },
      {
        heading: "A 10-minute check after every AI change",
        steps: [
          { title: "Open the browser console first", text: "Load your home page and main screens with DevTools open (F12). Red errors in the Console tab usually mean a feature stopped working, even when the page looks fine." },
          { title: "Watch the Network tab", text: "Requests in red (4xx or 5xx) are calls to your API or database that failed. Click one to see the response: it often names the exact problem." },
          { title: "Submit every important form, then reload", text: "Sign up, log in, save something. Then reload the page. A success message doesn't prove the data was saved; seeing it after a reload does." },
          { title: "Check the pages the agent didn't mention", text: "Look at the diff and list every file it changed. Open the pages that use those files, not just the one you asked about." },
          { title: "Try it on a phone-sized screen", text: "In DevTools, switch to a mobile viewport. Layouts that scroll sideways or buttons pushed off screen are common after UI changes." },
          { title: "Test the deployed version, not only localhost", text: "Missing environment variables and API keys only show up in production. Open the real URL after each deploy." },
        ],
      },
      {
        heading: "Make it automatic",
        paragraphs: [
          "Doing this by hand after every prompt eats the time the AI saved. Two free tools run the same kind of check for you: Pearcrow's free app check opens your deployed app in a real browser and lists crashes, failed requests and broken pages; stillworks, its open-source counterpart, re-runs the check on your machine every time Claude Code or Cursor changes a file (npx stillworks dev).",
        ],
      },
    ],
    faq: [
      {
        q: "Can't I just ask the AI to test its own code?",
        a: "It helps, but the same system that wrote the change is grading it. Agents sometimes report tests they didn't run, or edit a failing test until it passes. An independent check of the running app is more reliable.",
      },
      {
        q: "Do unit tests catch this?",
        a: "Usually not. Unit tests check functions in isolation. The common breakages after an AI change, like a form that no longer submits or a page that 404s, only show up when you use the real app in a browser.",
      },
    ],
    source: "guide_ai_says_works",
    updated: "2026-11-25",
  },
  {
    slug: "supabase-form-says-saved-but-nothing-saved",
    title: "Supabase form says \"Saved!\" but nothing is saved: how to fix it",
    description:
      "Your app shows a success message after a Supabase insert, but the row never appears. The usual causes (row-level security, an ignored error, a wrong column) and how to fix each one.",
    answer:
      "supabase-js doesn't throw when an insert fails: it returns an error object, and if the code ignores it, the app shows \"Saved!\" anyway. The most common cause is row-level security (RLS): the table has RLS enabled but no policy that allows this user to insert, so Postgres rejects the row with \"new row violates row-level security policy\". Check the error, add an insert policy, and read the data back to confirm.",
    sections: [
      {
        heading: "Step 1: stop ignoring the error",
        steps: [
          {
            title: "Look at what the insert returns",
            text: "Every Supabase call returns { data, error }. Show the error instead of the success message when it's set. AI-generated code often skips this check.",
            code: `const { error } = await supabase.from("notes").insert({ title, user_id: user.id });
if (error) {
  console.error(error);
  showError("Couldn't save. Please try again.");
  return;
}
showSuccess("Saved!");`,
          },
          { title: "Read the message", text: "Open the browser console and the Network tab, save again and look at the failed request. The error message tells you which of the causes below you have." },
        ],
      },
      {
        heading: "Step 2: fix the cause",
        steps: [
          {
            title: "\"new row violates row-level security policy\" (RLS)",
            text: "RLS is on and no policy allows the insert. Add one that lets logged-in users insert rows they own, in the Supabase SQL editor:",
            code: `create policy "Users can insert their own notes"
on public.notes for insert
to authenticated
with check (auth.uid() = user_id);`,
          },
          {
            title: "The insert works but data comes back empty",
            text: "If the code calls .insert(...).select() and there's no select policy, the row is saved but can't be read back. Add a matching policy for select (using (auth.uid() = user_id)).",
          },
          { title: "\"Could not find the column\"", text: "The code sends a field name the table doesn't have, often after the AI renamed something on one side only. Make the names match the table in Supabase's Table Editor." },
          { title: "The user isn't logged in", text: "With RLS, a request without a session runs as the anon role and fails policies meant for authenticated users. Check that the session exists before saving." },
        ],
      },
      {
        heading: "Step 3: prove it saved",
        paragraphs: [
          "After the fix, save something, reload the page and confirm it's still there, or check the table in Supabase. Then test with a second account: it should not see the first account's rows. That last check catches the opposite mistake, a policy so open that everyone can read everything.",
          "To catch this automatically after every change, run a journey that saves something and reads it back. stillworks, a free open-source tool, has a ready-made \"read the data back\" recipe for exactly this case.",
        ],
      },
    ],
    faq: [
      {
        q: "Should I just disable RLS to make it work?",
        a: "No. Without RLS, anyone with your public anon key can read and change every row in that table. Keep RLS on and add policies that allow exactly what each user needs.",
      },
      {
        q: "Why does it work in the Supabase dashboard but not in my app?",
        a: "The dashboard's SQL editor runs with full privileges and skips RLS. Your app runs as the logged-in user (or anon), so the policies apply.",
      },
    ],
    source: "guide_supabase_saved",
    updated: "2026-11-25",
  },
  {
    slug: "test-lovable-app-before-launch",
    title: "How to test a Lovable app before launch",
    description:
      "A practical pre-launch checklist for apps built with Lovable (or Bolt): logins, data access, forms, broken pages, phones and the deployed version, plus how to check it automatically.",
    answer:
      "Before launching a Lovable app, test it the way a stranger would use it: logged out, on a phone, on the published URL. The checks that matter most are that private pages need a login, that one account can't see another's data, that forms really save, and that no page shows an error or a \"not found\" screen.",
    sections: [
      {
        heading: "The pre-launch checklist",
        steps: [
          { title: "Log out and open every private page", text: "Paste the URLs of your dashboard and settings pages into a private window. If you can see data without logging in, so can anyone." },
          { title: "Create two accounts", text: "Sign up twice. While logged in as the second account, try to see the first account's data. If you can, your Supabase row-level security policies are missing or too open." },
          { title: "Submit every form and reload", text: "A success toast isn't proof. Reload the page and confirm the data is there. If it isn't, see the guide on Supabase saves below." },
          { title: "Open every page from the menu", text: "Lovable apps are single-page apps: a broken route shows the app's own \"not found\" screen while the server still answers 200, so only opening the page reveals it." },
          { title: "Check the console for red errors", text: "Open DevTools on your main pages. Uncaught errors often mean a button or a whole screen silently stopped working." },
          { title: "Use a real phone", text: "Check that nothing scrolls sideways, buttons are reachable and forms are usable with the phone keyboard open." },
          { title: "Test the published URL", text: "Run the checklist on the published app, not just the editor preview. If you deploy elsewhere (Vercel, Netlify), check that refreshing a deep page doesn't 404." },
        ],
      },
      {
        heading: "After launch: every change is a new risk",
        paragraphs: [
          "Each prompt can touch files beyond the one you asked about, so a page that worked yesterday can break today. Re-run the important checks after every change, or automate them.",
          "Pearcrow's free checker opens your published Lovable app in a real browser and lists crashes, failed requests and broken pages in one to two minutes. If your Lovable project syncs to GitHub, the open-source stillworks GitHub Action can check every change automatically.",
        ],
      },
    ],
    faq: [
      {
        q: "Does Lovable test my app for me?",
        a: "Lovable can flag some security issues before you publish, but it doesn't click through your app as a user after each change. Testing the running app is still up to you.",
      },
      { q: "Does this work for Bolt and v0 apps too?", a: "Yes. The same checklist applies to any app built with an AI builder; only where you check the database rules and environment variables changes." },
    ],
    source: "guide_lovable_launch",
    updated: "2026-11-25",
  },
  {
    slug: "catch-regressions-cursor-claude-code",
    title: "How to catch what Cursor or Claude Code broke after a change",
    description:
      "Coding agents sometimes break a feature they weren't asked to touch. How to spot those regressions in the diff, protect yourself with checkpoints, and make the agent check the running app itself.",
    answer:
      "To catch regressions from Cursor or Claude Code, commit before every prompt, read the full diff (not the agent's summary), and run your key user flows in a real browser after each change. Better yet, give the agent a tool that opens the app and reports failures, so it checks its own work before saying \"done\".",
    sections: [
      {
        heading: "Before the prompt: make it easy to undo",
        steps: [
          { title: "Commit before every prompt", text: "A clean git state is your checkpoint. If the change breaks something, you can see exactly what changed and roll back.", code: `git add -A && git commit -m "checkpoint before AI change"` },
          { title: "Keep tasks small", text: "One feature or fix per prompt. Big multi-file requests make unrelated edits more likely and harder to review." },
        ],
      },
      {
        heading: "After the change: review what actually happened",
        steps: [
          { title: "Read the diff, not the summary", text: "The summary describes what the agent meant to do. The diff shows what it did. Look especially for files you didn't ask about.", code: "git diff --stat\ngit diff" },
          { title: "Watch for changed tests", text: "If the agent edited an existing test to make it pass, stop and check why. The old test may have been right." },
          { title: "Check both sides of every contract", text: "If an API field, route or prop was renamed, confirm every caller was updated too. TypeScript doesn't catch everything, especially across the client and server." },
        ],
      },
      {
        heading: "Make the agent check the running app",
        paragraphs: [
          "The most reliable fix is to test what users see. stillworks is a free, open-source verification loop with an MCP server: after a change, the agent opens your app in a real browser, gets a report of broken pages, JavaScript errors and failed requests, and fixes them before reporting back.",
          "It also lets the agent save a journey for each flow it builds (signup, login, checkout) with the save_journey tool. From then on those journeys run after every change, so a flow that worked can't break silently. To watch while you work, run npx stillworks dev in a second terminal: it finds your dev server and re-runs the journeys whenever a file changes.",
        ],
        steps: [
          { title: "Claude Code", text: "Add it as an MCP server once:", code: "claude mcp add stillworks -- npx -y stillworks mcp" },
          { title: "Cursor", text: "Add it to .cursor/mcp.json:", code: `{ "mcpServers": { "stillworks": { "command": "npx", "args": ["-y", "stillworks", "mcp"] } } }` },
        ],
      },
    ],
    faq: [
      { q: "Is reviewing the diff enough?", a: "It catches a lot, but some breakages only appear at runtime: a request that now returns 500, a component that crashes with real data. Running the app is the only way to see those." },
      { q: "Does this work with Codex, Windsurf or VS Code?", a: "Yes. Any MCP client can run stillworks with the command npx -y stillworks mcp." },
    ],
    source: "guide_regressions",
    updated: "2026-12-17",
  },
  {
    slug: "how-to-test-a-vibe-coded-app",
    title: "How to test a vibe-coded app without writing tests",
    description:
      "You built an app by prompting an AI and you don't have tests. A simple routine to know it still works after each change, from a 5-minute manual pass to free automatic checks.",
    answer:
      "You don't need a test suite to know a vibe-coded app works. Pick the 3 to 5 flows that would hurt most if they broke (usually signup, login, the main action and payment), run them by hand after every change in the deployed app, and add a free automatic check that opens the app in a real browser so the boring part runs itself.",
    sections: [
      {
        heading: "Step 1: choose the flows that matter",
        paragraphs: [
          "Write down the few things a user must be able to do. For most apps: sign up, log in, do the main thing the app is for (create a project, book a slot, send a message) and pay. If any of these break, you lose users. Everything else can wait.",
        ],
      },
      {
        heading: "Step 2: a 5-minute routine after each change",
        steps: [
          { title: "Run each flow once, in the deployed app", text: "Use the real URL, in a private window, as a new user. Note any step that fails or looks wrong." },
          { title: "Keep the console open", text: "Red errors in DevTools point to problems before users report them." },
          { title: "Reload after saving", text: "Confirm the data is still there. Success messages can appear even when nothing was saved." },
          { title: "Glance at a phone-sized screen", text: "Many vibe-coded layouts break on mobile after small UI changes." },
        ],
      },
      {
        heading: "Step 3: automate the boring part",
        paragraphs: [
          "Pearcrow's free app check opens your public URL in a real browser, visits your key pages and reports JavaScript crashes, failed requests, broken links and mobile layout problems in one to two minutes, with no setup. If you build in Claude Code or Cursor, stillworks (free, open source) re-runs that check on your machine after every change, and your agent can write your signup and login flows as journeys for it.",
        ],
      },
    ],
    faq: [
      { q: "Do I need to learn a testing framework?", a: "Not to start. A manual routine plus a zero-setup check covers the most common breakages. If you later want your flows automated, tools like stillworks let the AI write the steps for you." },
      { q: "How often should I test?", a: "After every change you deploy. AI edits can affect pages you didn't touch, so yesterday's test doesn't cover today's version." },
    ],
    source: "guide_vibe_testing",
    updated: "2026-11-25",
  },
  {
    slug: "works-on-localhost-not-in-production",
    title: "My app works on localhost but breaks after deploying to Vercel or Netlify. Why?",
    description:
      "Your app runs fine on your computer and breaks once it's deployed. The usual causes, from missing environment variables to case-sensitive imports, and how to find yours in a few minutes.",
    answer:
      "When an app works locally and breaks after deploy, the code is usually fine and the environment is different. The most common causes are environment variables that exist in your .env file but were never added to the hosting provider, URLs that still point to http://localhost, imports whose letter case doesn't match the file name (Linux build servers are case-sensitive), and auth or CORS settings that only allow your local address. Open the deployed app with the browser console and Network tab open: the first red error usually names the cause.",
    sections: [
      {
        heading: "Why production is different",
        paragraphs: [
          "Your laptop and your hosting provider run the same code in different conditions: different environment variables, a different operating system, a different domain and a production build instead of a dev server. AI coding agents test against your local setup, so they rarely notice these differences.",
        ],
      },
      {
        heading: "The usual causes, in order of how often they bite",
        steps: [
          {
            title: "Environment variables that only exist locally",
            text: "Values in .env or .env.local are not uploaded when you deploy. Add each one in your provider's settings (on Vercel: Project Settings, Environment Variables), then redeploy: variables exposed to the browser, like NEXT_PUBLIC_ or VITE_ ones, are baked in at build time, so changing them without a new build does nothing.",
          },
          {
            title: "URLs that still point to localhost",
            text: "A fetch to http://localhost:3000 works on your machine and nowhere else. Search the code for localhost and 127.0.0.1, and read API addresses from an environment variable instead.",
            code: "grep -rn \"localhost\\|127.0.0.1\" src",
          },
          {
            title: "Imports with the wrong letter case",
            text: "macOS and Windows treat Button.tsx and button.tsx as the same file; the Linux servers that build your app don't. The build fails with \"module not found\" even though the file exists. Make every import match the file name exactly.",
          },
          {
            title: "Auth redirect URLs and CORS that only allow localhost",
            text: "Login providers and APIs keep a list of allowed addresses. In Supabase, add your production domain under Authentication, URL Configuration; for Google or GitHub login, add the production callback URL in their console; for your own API, allow the production origin in its CORS settings.",
          },
          {
            title: "Deep links that 404 on refresh",
            text: "Single-page apps (Vite, Create React App, Lovable exports) handle routes in the browser. Opening /dashboard directly asks the server for a file that doesn't exist. Add a rewrite to index.html: a rewrites rule in vercel.json, or a _redirects file with /* /index.html 200 on Netlify.",
          },
          {
            title: "Calling an http API from an https page",
            text: "Browsers block requests from a secure page to an insecure address (mixed content). The request never leaves the browser, and the console says so. Use https for every API the page calls.",
          },
        ],
      },
      {
        heading: "Find yours in five minutes",
        paragraphs: [
          "Open the deployed URL in a private window with DevTools open. Check the Console for red errors and the Network tab for requests in red, then click the first failing request and read its response. If the build itself fails, the first error in the provider's build log is the one to fix; later errors are often consequences of it.",
          "Pearcrow's free app check does this pass for you: it opens your deployed app in a real browser on desktop and phone, visits key pages and lists crashes, failed requests and broken pages, with the evidence to paste into your coding agent.",
        ],
      },
    ],
    faq: [
      {
        q: "I added the environment variable on Vercel and it still doesn't work. Why?",
        a: "Most likely the app wasn't rebuilt. Variables used in the browser are inlined during the build, so redeploy after adding or changing them. Also check that the variable is enabled for the right environment (Production, Preview or both) and that the name matches exactly, prefix included.",
      },
      {
        q: "Why does the build pass locally but fail on the server?",
        a: "Production builds are stricter than the dev server: type errors and lint errors can fail them, and the Linux file system is case-sensitive. Run the same build command locally (for example npm run build) to see the same errors before you deploy.",
      },
    ],
    source: "guide_localhost_prod",
    updated: "2026-12-06",
  },
  {
    slug: "blank-white-screen-after-deploy",
    title: "Blank white screen after deploy: how to fix it (React, Vite, Next.js)",
    description:
      "Your app shows a blank white page after deploying. Why it happens, how to find the error in under a minute, and the fixes for the most common causes in React, Vite and Next.js apps.",
    answer:
      "A blank white screen almost always means JavaScript crashed before anything could render. Open the browser console (F12) on the blank page: the red error tells you why. The most common causes are a missing environment variable (for example \"supabaseUrl is required\"), JavaScript or CSS files that fail to load because of a wrong base path, a render error that unmounts the whole React app, and stale files after a new deploy (\"Failed to fetch dynamically imported module\").",
    sections: [
      {
        heading: "Why the page is empty instead of showing an error",
        paragraphs: [
          "Apps built with React, Vite and similar tools start as an almost empty HTML page; JavaScript builds everything you see. If that JavaScript throws an error early, or never loads, nothing gets drawn. React also removes the whole interface when a component throws during rendering and nothing catches it, so one broken component can blank the entire app.",
          "In Next.js the same crash shows as \"Application error: a client-side exception has occurred\" instead of a blank page; the fix is the same: read the console.",
        ],
      },
      {
        heading: "Match the console error to the fix",
        steps: [
          {
            title: "\"supabaseUrl is required\", \"Missing API key\" or undefined values",
            text: "An environment variable exists locally but not in production. Add it in your hosting provider's settings and redeploy, since browser variables are inlined at build time.",
          },
          {
            title: "404 errors for .js or .css files in the Network tab",
            text: "The page loads but its scripts don't. Usually the app is served from a sub-path (like GitHub Pages' /repo-name/) while it was built for the root. In Vite, set base in vite.config to that path; or deploy to the root of the domain.",
          },
          {
            title: "\"Failed to fetch dynamically imported module\" or \"ChunkLoadError\"",
            text: "The browser still has the previous version's page, which asks for files the new deploy removed. A hard reload fixes it for one user; for everyone, catch the error and reload the page once, or keep old assets available for a while after deploying.",
          },
          {
            title: "\"Cannot read properties of undefined\" during render",
            text: "A component received data in a shape it didn't expect, often after an AI change renamed a field on the API side only. Fix the data mismatch, and add an error boundary so one broken component shows a message instead of blanking the app.",
          },
          {
            title: "No error at all, but the page is blank",
            text: "Check that the root element exists (the id in index.html matches the one in main.tsx), that a redirect isn't looping, and that a CSS rule isn't hiding everything. Then look at the Network tab for a failed request the page waits on.",
          },
        ],
      },
      {
        heading: "Catch it before your users do",
        paragraphs: [
          "Blank screens are easy to miss because the deploy itself succeeds. Open the production URL after every deploy, on desktop and phone, with the console open. Pearcrow's free app check does exactly that in a real browser and reports JavaScript crashes and failed requests with the error text, so you see the blank page before a user tells you about it.",
        ],
      },
    ],
    faq: [
      {
        q: "It works when I refresh, but is blank for some users. Why?",
        a: "That pattern points to stale cached files after a deploy: users who still have the old page open request files that no longer exist. Handle chunk load errors by reloading once, and avoid long cache times on index.html.",
      },
      {
        q: "How do I see the error on a phone?",
        a: "Connect the phone to a computer and use remote debugging (Chrome for Android or Safari's Web Inspector for iPhone), or reproduce it in desktop DevTools with a phone-sized viewport. A tool that opens the page in a real browser and records errors also works without a cable.",
      },
    ],
    source: "guide_blank_screen",
    updated: "2026-12-06",
  },
  {
    slug: "how-to-test-an-ai-built-app-tools-compared",
    title: "How to test an app built with AI: what each check catches",
    description:
      "Asking the agent, testing by hand, checking in a real browser and checking every day: what each one catches in an AI-built app, what it misses, and the order that takes the least time.",
    answer:
      "Test an AI-built app in four layers, because each one catches what the others miss. Ask the agent to review its own change, to clear the obvious mistakes. Run a real-browser check on the live address, to find crashes, failed requests and broken pages. Test your most important tasks by hand, such as signing up and paying. After launch, repeat the check every day, because an app can break without you touching it.",
    sections: [
      {
        heading: "What each check catches, and what it misses",
        steps: [
          {
            title: "Asking the coding agent to review its work",
            text: "Catches typos, forgotten imports and one side of a change that wasn't updated. Misses anything that only shows up when the app runs. The system that wrote the change is grading it, so treat its \"done\" as a first filter and not as proof.",
          },
          {
            title: "A real-browser check of the live app",
            text: "Catches JavaScript crashes, failed requests, broken links, blank pages and layouts that don't fit a phone, including on pages you forgot about. Misses whether the result makes sense: a page can load perfectly and show the wrong price.",
          },
          {
            title: "Testing the main tasks by hand",
            text: "Catches what a person would notice: a confusing step, a total that is wrong, an email that never arrives. Misses errors that don't appear on the screen, and it tends to get skipped when you're in a hurry.",
          },
          {
            title: "Repeating the check every day",
            text: "Catches what breaks later: an expired key, an outside service that changed, a deploy that went wrong. It tells you soon after something breaks, so it doesn't replace testing before you publish.",
          },
        ],
      },
      {
        heading: "The order that takes the least time",
        steps: [
          { title: "After every AI change", text: "Ask the agent which files it changed and which screens use them. Open those screens with the browser console open (F12)." },
          { title: "After every deploy", text: "Check the live address, not localhost. Environment variables, login addresses and allowed origins only fail there." },
          { title: "Before you share the link", text: "In a private window, sign up as a new user, do the main task, reload to see if the data stayed, and sign in again. If your app takes payments, go through checkout yourself in test mode, then confirm one real payment." },
          { title: "Once people use it", text: "Have a check run every day, and test by hand again whenever you change login, payments or the database." },
        ],
      },
      {
        heading: "What to test first if you only have ten minutes",
        paragraphs: [
          "Start where a failure costs you a user: the home page, sign-up, the main task and payment. Then check that one user can't open another user's data, by signing in with a second account and pasting the address of a page from the first.",
          "Leave rare settings and old browsers for later. A small app with a sign-up that works beats a polished one that loses people at the first step.",
        ],
      },
      {
        heading: "Do the browser part now",
        paragraphs: [
          "The free Pearcrow Check covers the second layer. Paste your address, and an AI agent uses your public screens in a real browser, on desktop and phone, in one to two minutes. With a test account, it can also look at the area behind the login. It never really sends a form or changes data, so finishing a purchase is still yours to test by hand.",
          "For the last layer, Pearcrow Monitor (paid) repeats the check on your public pages every day and emails you only when something new breaks.",
        ],
      },
    ],
    faq: [
      {
        q: "What's the fastest way to test an app built with Lovable, Bolt or Cursor?",
        a: "Run a real-browser check on the live address, then do your main task once by hand as a new user. You don't need to write any code for either.",
      },
      {
        q: "Do I need to write automated tests?",
        a: "Not to launch a small app. They pay off when a task brings in money and you change the code often. Until then, a check after each deploy and a short pass by hand cover the most common breakages.",
      },
      {
        q: "Can the AI that built the app test it?",
        a: "It can help, and it's worth asking. But it judges the code it wrote, so confirm in the running app, preferably with something that didn't write the code.",
      },
    ],
    source: "guide_tools_compared",
    updated: "2026-12-23",
  },
  {
    slug: "supabase-signup-works-locally-fails-in-production",
    title: "Supabase sign-up works locally but fails in production: how to fix it",
    description:
      "New users can sign up on localhost, but in production the confirmation link opens localhost, the email never arrives, or the user lands logged out. The causes and the exact settings to change.",
    answer:
      "Supabase sends the confirmation link to your project's Site URL unless the code passes an allowed redirect, and a new project's Site URL is http://localhost:3000. So in production the link opens localhost, or it falls back to the wrong address. Set the Site URL to your real domain, add your production and preview URLs to Redirect URLs, pass emailRedirectTo when calling signUp, and use your own SMTP provider so confirmation emails actually reach new users.",
    sections: [
      {
        heading: "Find your symptom",
        steps: [
          { title: "The confirmation link opens localhost:3000", text: "The Site URL in Supabase is still the default. Every auth email falls back to it when no allowed redirect is given." },
          { title: "The link opens your production site, but the user isn't logged in", text: "The redirect worked, but the page it lands on doesn't finish the login. With the PKCE flow (the default in @supabase/ssr), the link carries a ?code= that a route has to exchange for a session." },
          { title: "The confirmation email never arrives", text: "Supabase's built-in email service is meant for development: it has a very low hourly limit, and on recent projects it only sends to members of your Supabase team. Real users get nothing." },
          { title: "Sign-up shows \"Email rate limit exceeded\"", text: "Same cause: the built-in email limit. It shows up as soon as a few people sign up in the same hour." },
          { title: "Login says \"Email not confirmed\"", text: "Email confirmation is on and the user never clicked the link, usually because of one of the problems above." },
        ],
      },
      {
        heading: "Fix the redirect",
        steps: [
          {
            title: "Set the Site URL to your real domain",
            text: "In the Supabase dashboard, open Authentication → URL Configuration and change Site URL from http://localhost:3000 to your production address, for example https://yourapp.com.",
          },
          {
            title: "Allow every address the link can return to",
            text: "In the same screen, add to Redirect URLs your production callback, your local one and, if you use Vercel or Netlify previews, a wildcard for them. Supabase ignores a redirect that isn't on this list and sends the user to the Site URL instead.",
            code: `https://yourapp.com/**
http://localhost:3000/**
https://*-yourteam.vercel.app/**`,
          },
          {
            title: "Pass the redirect in the code",
            text: "Tell signUp where the link should go, built from the current address so the same code works locally, in previews and in production. AI-generated code often leaves this out.",
            code: `const { error } = await supabase.auth.signUp({
  email,
  password,
  options: { emailRedirectTo: \`\${window.location.origin}/auth/callback\` },
});
if (error) showError(error.message);`,
          },
        ],
      },
      {
        heading: "Finish the login on the callback page",
        paragraphs: [
          "With the PKCE flow, the confirmation link arrives at your callback URL with a code. Exchange it for a session there, then send the user on. Without this step the email is confirmed but the user lands logged out. In a Next.js app with @supabase/ssr, a route handler like this does it (createClient is your project's server-side Supabase helper):",
        ],
        steps: [
          {
            title: "app/auth/callback/route.ts",
            text: "If you use the implicit flow (older supabase-js setups, many single-page apps), the session arrives in the URL hash instead, and supabase-js picks it up on its own when the page loads.",
            code: `import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL("/dashboard", url.origin));
  }
  return NextResponse.redirect(new URL("/login?error=confirm", url.origin));
}`,
          },
        ],
      },
      {
        heading: "Make sure the email arrives",
        steps: [
          {
            title: "Use your own SMTP provider",
            text: "In Authentication → Emails → SMTP Settings, connect a provider such as Resend, Postmark, Amazon SES or SendGrid, sending from your own domain. This removes the built-in limits and keeps confirmation emails out of spam.",
          },
          {
            title: "Or turn confirmation off while you test",
            text: "For a private beta you can disable \"Confirm email\" in the Email provider settings, so users are logged in right after signing up. Turn it back on before a public launch.",
          },
        ],
      },
      {
        heading: "Confirm the fix in production",
        paragraphs: [
          "Sign up on the deployed site with an email address you have never used there, open the confirmation email on a different device, click the link and check that you land logged in on the right page. Then log out and log back in. Testing on localhost doesn't prove anything here, because every one of these problems only exists in production.",
          "To repeat this after every deploy without burning a new email each time, Pearcrow's free sign-up test (pearcrow.com/check/signup) signs up on your live site like a real user and tells you the exact field or request where it broke.",
        ],
      },
    ],
    faq: [
      {
        q: "Why does it work on localhost?",
        a: "Because the defaults point to localhost. The Site URL of a new Supabase project is http://localhost:3000, so on your machine the confirmation link happens to open the right place, and the built-in email service sends to your own address because you're on the project team.",
      },
      {
        q: "Do I have to change the Supabase settings for every preview deploy?",
        a: "No. Add one wildcard to Redirect URLs that matches your preview addresses, such as https://*-yourteam.vercel.app/**, and build emailRedirectTo from window.location.origin so each preview sends users back to itself.",
      },
      {
        q: "Does this apply to apps built with Lovable or Bolt?",
        a: "Yes. They use the same Supabase Auth, so the Site URL, Redirect URLs and SMTP settings are the same. The fix is in the Supabase dashboard; in the code, check that the sign-up call passes emailRedirectTo.",
      },
    ],
    source: "guide_supabase_signup_prod",
    updated: "2026-12-08",
  },
  {
    slug: "google-login-redirect-uri-mismatch-supabase",
    title: "Google login works locally but fails in production (redirect_uri_mismatch): how to fix it",
    description:
      "\"Sign in with Google\" works on localhost, but in production Google shows Error 400: redirect_uri_mismatch, blocks the login, or sends the user back to localhost. The causes and the exact settings to change, with Supabase Auth.",
    answer:
      "Google only sends users back to addresses listed in your OAuth client's Authorized redirect URIs. With Supabase, that address is your project's callback, https://<project-ref>.supabase.co/auth/v1/callback, not your app. After Google, Supabase sends the user to your app only if that address is in its Redirect URLs list; otherwise it falls back to the Site URL, which is localhost on a new project. Fix the Google client, the Supabase URL settings and the redirectTo in your code, then test on the live site.",
    sections: [
      {
        heading: "Find your symptom",
        steps: [
          { title: "Google shows \"Error 400: redirect_uri_mismatch\"", text: "The callback address in the request isn't in the Authorized redirect URIs of your Google OAuth client. Google compares it character by character: http vs https, a trailing slash or a different project ref all count." },
          { title: "Google login works, then the user lands on localhost", text: "Supabase didn't accept the address your code asked to return to, so it used the Site URL, which is still http://localhost:3000." },
          { title: "\"Access blocked\" or \"403: access_denied\" for everyone except you", text: "The OAuth consent screen in Google Cloud is still in Testing, which only lets the test users you listed sign in." },
          { title: "The user comes back to your site but isn't logged in", text: "With the PKCE flow, the return URL carries a ?code= that your callback route has to exchange for a session. Without that route the login silently goes nowhere." },
        ],
      },
      {
        heading: "Fix the Google side",
        steps: [
          {
            title: "Copy the callback from Supabase",
            text: "In the Supabase dashboard, open Authentication → Sign In / Providers → Google. It shows the Callback URL for your project. Copy it exactly.",
            code: `https://<project-ref>.supabase.co/auth/v1/callback`,
          },
          {
            title: "Add it to the OAuth client",
            text: "In Google Cloud Console, open APIs & Services → Credentials, edit your OAuth 2.0 Client ID and add that address under Authorized redirect URIs. Add your site's address (https://yourapp.com) under Authorized JavaScript origins. If you use a custom domain for Supabase Auth, add that callback too.",
          },
          {
            title: "Publish the consent screen",
            text: "In the OAuth consent screen settings, move the app from Testing to In production. Basic sign-in scopes (email, profile, openid) don't need Google's full verification, though Google may ask you to confirm the app's details.",
          },
        ],
      },
      {
        heading: "Fix the Supabase side and the code",
        steps: [
          {
            title: "Set the Site URL and Redirect URLs",
            text: "In Authentication → URL Configuration, set Site URL to your production domain and add every address users can return to, including previews.",
            code: `https://yourapp.com/**
http://localhost:3000/**
https://*-yourteam.vercel.app/**`,
          },
          {
            title: "Pass redirectTo built from the current address",
            text: "So the same code works locally, in previews and in production. AI-generated code often hardcodes localhost here, or leaves it out.",
            code: `await supabase.auth.signInWithOAuth({
  provider: "google",
  options: { redirectTo: \`\${window.location.origin}/auth/callback\` },
});`,
          },
          {
            title: "Exchange the code on the callback route",
            text: "With @supabase/ssr (PKCE), the callback route must call exchangeCodeForSession(code) and then redirect to the app. It's the same route used for email confirmation links; see the guide on Supabase sign-up in production for a full example.",
          },
        ],
      },
      {
        heading: "Confirm the fix",
        paragraphs: [
          "Open the deployed site in a private window, sign in with a Google account that isn't on your test-user list, and check that you land logged in on the right page. Then log out and sign in again. Testing on localhost proves nothing here: every one of these problems only exists on the real domain.",
        ],
      },
    ],
    faq: [
      {
        q: "Which redirect URI goes in Google Cloud: my site or Supabase?",
        a: "Supabase's callback, https://<project-ref>.supabase.co/auth/v1/callback. Google returns the user to Supabase, and Supabase then sends them to your site using redirectTo, which must be in Supabase's Redirect URLs list.",
      },
      {
        q: "I changed the settings and still get redirect_uri_mismatch. Why?",
        a: "Check the exact address in the error details (click \"error details\" on Google's page) against the list: same scheme, same domain, no extra slash. Also check you edited the OAuth client whose Client ID is saved in Supabase. Changes in Google Cloud can take a few minutes to apply.",
      },
      {
        q: "Does this apply to apps built with Lovable or Bolt?",
        a: "Yes. They use Supabase Auth, so the Google Cloud and Supabase settings are the same. If you bring your own Google client, the callback to authorize is your Supabase project's.",
      },
    ],
    source: "guide_google_oauth_prod",
    updated: "2026-12-14",
  },
  {
    slug: "stripe-checkout-works-in-test-mode-fails-live",
    title: "Stripe checkout works in test mode but fails in live mode: how to fix it",
    description:
      "Payments worked with test cards, but after switching to live keys checkout errors out, the webhook never arrives, or customers pay and get nothing. The causes and what to change.",
    answer:
      "Stripe keeps test mode and live mode completely separate: products, prices, customers, webhook endpoints and signing secrets created in test mode don't exist in live mode. So after you swap in the live keys, the code still points to test price IDs, there is no live webhook endpoint, and the webhook secret no longer matches. Recreate the prices and the webhook endpoint in live mode, put the live values in your production environment variables, redeploy, and make one real payment to confirm.",
    sections: [
      {
        heading: "Find your symptom",
        steps: [
          { title: "\"No such price: 'price_...'\"", text: "The price ID in your code or environment was created in test mode. Live mode has different IDs, even for a product with the same name." },
          { title: "Checkout works, but the order, plan or access never updates", text: "Your app updates the database from a webhook, and there is no webhook endpoint in live mode, or it points to an old URL." },
          { title: "Webhook returns 400: \"No signatures found matching the expected signature\"", text: "The server still has the test mode signing secret, or the code parses the body as JSON before verifying it. The signature is computed over the raw request body." },
          { title: "\"Invalid API Key provided\" or a mode mismatch error", text: "The secret key (sk_live_) and the publishable key (pk_live_) come from different modes, or the production deploy still has the old values." },
        ],
      },
      {
        heading: "Fix it",
        steps: [
          {
            title: "Recreate products and prices in live mode",
            text: "Switch the Stripe dashboard out of test mode, create the products and prices (or copy them over from test mode where the dashboard offers it), and put the new price_ IDs in your production environment variables, not in the code.",
          },
          {
            title: "Create the live webhook endpoint",
            text: "In live mode, open Developers → Webhooks, add your production URL (for example https://yourapp.com/api/stripe/webhook) and select the same events you used in testing, such as checkout.session.completed and customer.subscription.updated.",
          },
          {
            title: "Use the live signing secret and the raw body",
            text: "Each endpoint has its own whsec_ secret. Put the live one in production. In a Next.js route handler, read the body with request.text(), not request.json(), before verifying.",
            code: `const body = await request.text();
const signature = request.headers.get("stripe-signature")!;
const event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!);`,
          },
          {
            title: "Set the variables for Production and redeploy",
            text: "On Vercel or Netlify, environment variables are set per environment (Production, Preview, Development), and a running deploy keeps the values it was built with. After changing them, redeploy production.",
          },
          {
            title: "Check the account can take live payments",
            text: "Stripe only accepts live payments once the account is activated: business details and a bank account for payouts. The dashboard shows what's missing.",
          },
        ],
      },
      {
        heading: "Confirm with one real payment",
        paragraphs: [
          "Buy your cheapest plan on the live site with a real card, then check three things: the payment shows in the live dashboard, the webhook delivery shows 200 in Developers → Webhooks, and your app gave the access it should. Refund the payment from the dashboard afterwards. Test cards don't work in live mode, so this is the only end-to-end proof.",
        ],
      },
    ],
    faq: [
      {
        q: "Can I keep test mode and live mode in the same code?",
        a: "Yes, if every mode-specific value comes from environment variables: the secret key, the publishable key, the price IDs and the webhook secret. Use the test values in Development and Preview and the live values in Production.",
      },
      {
        q: "Stripe says the webhook was delivered, but nothing changed in my app. Why?",
        a: "The handler answered 200 but failed after that, or ignored the event type. Look at your server logs for that request and check that the handler matches the event Stripe sent, and that it finds the user, for example by the metadata or customer ID you set at checkout.",
      },
      {
        q: "Does this apply to apps built with Lovable, Bolt or Cursor?",
        a: "Yes. The Stripe side is the same whatever wrote the code. AI-generated code often hardcodes test price IDs or parses the webhook body as JSON, so check those two first.",
      },
    ],
    source: "guide_stripe_live_mode",
    updated: "2026-12-14",
  },
  {
    slug: "is-my-supabase-database-exposed-rls",
    title: "Is my Supabase database exposed? How to check your tables and RLS",
    description:
      "The Supabase anon key is public by design: anyone can find it in your app. Whether that exposes your data depends on row-level security (RLS). How to check each table in five minutes, and how to fix it.",
    answer:
      "Your Supabase anon key ships to every visitor's browser, so anyone can call your database's API with it. What protects the data is row-level security (RLS): a table in the public schema without RLS can be read, and often changed, by anyone who has the key. Check that RLS is on for every table, that no policy uses true where it should check the user, and that the service_role key is never in your frontend. The Security Advisor in the Supabase dashboard flags the first problem for you.",
    sections: [
      {
        heading: "Check in five minutes",
        steps: [
          {
            title: "Open the Security Advisor",
            text: "In the Supabase dashboard, open Advisors → Security Advisor. A warning like \"RLS Disabled in Public\" names each table anyone with your anon key can read.",
          },
          {
            title: "List the tables without RLS",
            text: "In the SQL Editor, run this. Any row with rowsecurity = false is open to the API.",
            code: `select tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by rowsecurity, tablename;`,
          },
          {
            title: "Look for policies that let everyone in",
            text: "A policy whose condition is just true, for the anon or public role, opens the table even with RLS on. That's right for public content like blog posts and wrong for anything that belongs to a user.",
            code: `select tablename, policyname, cmd, roles, qual
from pg_policies
where schemaname = 'public'
order by tablename;`,
          },
          {
            title: "Try it as a stranger, on your own project",
            text: "Call the API with only the anon key, as anyone could. If it returns rows of private data, the table is exposed. Only do this on a project you own.",
            code: `curl "https://<project-ref>.supabase.co/rest/v1/<table>?select=*&limit=1" \\
  -H "apikey: <anon-key>" \\
  -H "Authorization: Bearer <anon-key>"`,
          },
          {
            title: "Search your frontend for the service_role key",
            text: "The service_role key bypasses RLS entirely. It must only live on the server. Search your code and your deployed JavaScript for it, and for environment variables starting with NEXT_PUBLIC_ or VITE_ that hold it.",
          },
        ],
      },
      {
        heading: "Fix it",
        steps: [
          {
            title: "Turn RLS on",
            text: "With RLS on and no policies, the anon and authenticated roles can't read or write anything, so your app may stop working until you add policies. That's the safe starting point.",
            code: `alter table public.notes enable row level security;`,
          },
          {
            title: "Add policies that check the user",
            text: "For data that belongs to a user, compare the row's owner with the logged-in user. Add one policy per action your app needs.",
            code: `create policy "Users read their own notes"
on public.notes for select
to authenticated
using ((select auth.uid()) = user_id);

create policy "Users add their own notes"
on public.notes for insert
to authenticated
with check ((select auth.uid()) = user_id);`,
          },
          {
            title: "Rotate a leaked service_role key",
            text: "If the service_role key was ever in your frontend or a public repository, generate new API keys in the dashboard's API settings and update your server's environment variables. Removing it from the code isn't enough: it may already be copied.",
          },
          {
            title: "Test with two accounts",
            text: "Sign up twice. Logged in as the second account, try to open the first account's data. If you can see it, a policy is still too open.",
          },
        ],
      },
    ],
    faq: [
      {
        q: "Isn't the anon key supposed to be secret?",
        a: "No. It's designed to be public and it's in every visitor's browser. It identifies your project; RLS policies decide what it can do. The key that must stay secret is service_role.",
      },
      {
        q: "Why didn't Supabase turn RLS on for my table?",
        a: "Tables created in the Table Editor get RLS on by default, but tables created with SQL (in the SQL Editor or a migration, which is how AI tools usually create them) don't, unless the SQL enables it.",
      },
      {
        q: "Does this apply to apps built with Lovable or Bolt?",
        a: "Yes. Their apps call Supabase from the browser with the anon key, so RLS is the only thing between your data and the internet. Run the checks above on the Supabase project behind the app.",
      },
      {
        q: "Does a passing check mean my app is secure?",
        a: "No. These checks cover the most common Supabase mistake in AI-built apps, not everything. They are not a full security audit.",
      },
    ],
    source: "guide_supabase_rls_exposed",
    updated: "2026-12-14",
  },
  {
    slug: "bolt-app-works-in-preview-not-after-deploy",
    title: "Bolt app works in the preview but not after deploying: what to check",
    description:
      "Your Bolt project runs fine in the preview, but the published or deployed site is blank, empty or broken. The usual causes: environment variables, old builds, and URLs that only worked in the preview.",
    answer:
      "The Bolt preview and the live site are two separate things: changes you make in Bolt don't reach a published site until you update it, and a site you deploy to another host (Netlify, Vercel) doesn't get the environment variables Bolt had. Open the live site with the browser console and the Network tab open, find the failing request or the \"undefined\" value, then check three things in order: did you publish the latest version, are the environment variables set where the site actually runs, and do your API, login and webhook settings allow the live URL.",
    sections: [
      {
        heading: "Find your symptom",
        steps: [
          { title: "The live site is missing your latest changes", text: "Bolt doesn't apply changes to a published site by itself. Use the Update option in the Publish menu to push the latest version." },
          { title: "Data doesn't load, or the page is blank, only on the live site", text: "Open DevTools (F12). Red requests in the Network tab, or errors in the Console tab that mention undefined values or a failed request, usually point to a missing environment variable or a blocked API call." },
          { title: "Login or payments fail only on the live site", text: "The login provider, the payment provider or your own API may only know the preview URL. The live URL has to be added there too." },
          { title: "Works after publishing in Bolt, breaks after moving to Netlify or Vercel", text: "The new host builds your code from scratch and has none of the values stored in Bolt. You have to add them to the new host." },
        ],
      },
      {
        heading: "Fix it",
        steps: [
          {
            title: "Publish the latest version",
            text: "In Bolt, open the Publish menu and use Update. Then reload the live URL with a hard refresh to skip the cached copy.",
          },
          {
            title: "Add the environment variables on the host that runs the site",
            text: "If you deployed to Netlify, add each value under Project configuration, then Environment variables. A change only applies after a new build and deploy, so trigger a redeploy afterwards. On Vercel, the same idea applies: set them in the project's environment variables and redeploy.",
          },
          {
            title: "Use the right name for browser code",
            text: "In a Vite project, only variables that start with VITE_ are exposed to code that runs in the browser, and their values are fixed at build time. A variable without the prefix is undefined in the browser, and changing a value later means rebuilding.",
            code: `// works in the browser (Vite)
const url = import.meta.env.VITE_SUPABASE_URL;

// undefined in the browser: no VITE_ prefix
const url2 = import.meta.env.SUPABASE_URL;`,
          },
          {
            title: "Keep secrets out of the browser",
            text: "Bolt separates secrets from environment variables. A secret is only read by server functions and is never written into your files or your published site. An environment variable that your browser code reads ends up in what every visitor receives, so use it only for values the browser needs, and keep things like a payment provider's secret key as secrets.",
          },
          {
            title: "Add the live URL everywhere it was preview-only",
            text: "Check the allowed origins or CORS list of your backend, the redirect URLs of your login provider, and the webhook URL of your payment provider. Replace or add the live address next to the preview one.",
          },
        ],
      },
      {
        heading: "Confirm it works",
        paragraphs: [
          "Open the live URL in a private window, so no old session or cache helps you. Load the home page, sign up with a new account, save something and reload to see it is still there. Then check the console and the Network tab one more time: no red errors means the live site matches the preview.",
          "Pearcrow tests web apps, not social media posts. Its free Pearcrow Check looks at public pages of your live site, and Pearcrow Monitor (paid) keeps checking them every day. With a test account, the free check can also look at the area behind the login.",
        ],
      },
    ],
    faq: [
      {
        q: "Why does the preview work if the live site doesn't?",
        a: "They run in different places. The preview is a hosted copy that Bolt manages, and the live site is a separate published (or deployed) copy with its own settings, its own variables and its own URL. Anything that depends on a setting, a URL or a value has to be set on the live one too.",
      },
      {
        q: "I changed an environment variable and nothing happened. Why?",
        a: "In a Vite app the value is baked in when the site is built, and Netlify applies variable changes only to new deploys. Redeploy, then hard refresh.",
      },
      {
        q: "Does this apply to Lovable, v0 or Replit apps too?",
        a: "The same habits do: check the console, the variables on the live host and the URLs registered with other services. The menu names differ from tool to tool.",
      },
    ],
    source: "guide_bolt_preview_live",
    updated: "2026-12-14",
  },
  {
    slug: "failed-to-fetch-error-how-to-fix",
    title: "\"Failed to fetch\" error in my app: what it means and how to fix it",
    description:
      "\"TypeError: Failed to fetch\" means the browser never got a usable response. How to find which request failed and fix the usual causes: a wrong URL, CORS, http on an https page, a blocked request or a server that is down.",
    answer:
      "\"Failed to fetch\" means the browser tried to call an API and got no response it was allowed to read. It isn't a 404 or a 500: those are responses, and fetch doesn't fail on them. Open DevTools (F12), go to the Network tab, reload and click the red request. The usual causes are a wrong or localhost URL, a CORS rule on the API, an http address called from an https page, a browser extension blocking the request, or a server that is down or paused.",
    sections: [
      {
        heading: "Find the request that failed",
        paragraphs: [
          "The error message is the same for every cause, so the message alone won't tell you what to fix. Firefox shows it as \"NetworkError when attempting to fetch resource\" and Safari as \"Load failed\", but it's the same problem.",
        ],
        steps: [
          { title: "Open the Network tab and repeat the action", text: "Press F12, open Network, then reload the page or click the button that fails. The failed request is in red." },
          { title: "Read the full address it called", text: "Look for localhost, a typo, the word undefined inside the URL, or an address that starts with http:// instead of https://." },
          { title: "Read the Console tab too", text: "The browser often explains the cause there, next to the error. If the message mentions CORS or \"Access-Control-Allow-Origin\", the API is refusing your site's address." },
          { title: "Try a private window with extensions off", text: "Ad blockers and privacy extensions can block requests. If it works there, your code may be fine." },
        ],
      },
      {
        heading: "Fix it by cause",
        steps: [
          {
            title: "The URL is wrong, undefined or points to localhost",
            text: "On your computer, localhost is your computer. On a visitor's phone, it's their phone. Put the API address in an environment variable, set it on the host that runs the live site, and redeploy. In browser code, Vite only exposes variables that start with VITE_, and Next.js only those that start with NEXT_PUBLIC_.",
            code: `// breaks for everyone except you
fetch("http://localhost:3000/api/notes");

// same site: a relative path works everywhere
fetch("/api/notes");`,
          },
          {
            title: "CORS: the API doesn't allow your site",
            text: "The fix goes in the API, not in your page. Add your live address, with https and without a slash at the end, to the list of allowed origins. If you use a preview address and a custom domain, add both. Setting mode: \"no-cors\" in fetch hides the error, but your code can't read the response, so it doesn't fix anything.",
          },
          {
            title: "An https page calling an http address",
            text: "Browsers can block insecure requests from a secure page. Serve the API over https and change the address in your code.",
          },
          {
            title: "The server is down, paused or crashed",
            text: "Open the API address directly in a new tab. If it doesn't load there either, the problem is the server. On Supabase, projects on the Free Plan are paused after a week without activity: open the dashboard and resume the project.",
          },
          {
            title: "The function crashes before it answers",
            text: "If your API runs, check its logs for the same moment. An error that happens before the CORS headers are added can look like a CORS problem in the browser.",
          },
        ],
      },
      {
        heading: "Handle the error so users aren't stuck",
        paragraphs: [
          "Networks fail even when your code is right, so the screen needs an answer for it. Catch the error, tell the person what happened and let them try again. Check response.ok as well, because a 404 or a 500 doesn't reach the catch block by itself.",
        ],
        steps: [
          {
            title: "Cover both kinds of failure",
            text: "The catch block handles requests with no response. The response.ok check handles responses that carry an error.",
            code: `try {
  const response = await fetch("/api/notes");
  if (!response.ok) throw new Error(\`HTTP \${response.status}\`);
  const notes = await response.json();
} catch (error) {
  // show a message and a "Try again" button
}`,
          },
        ],
      },
      {
        heading: "Confirm it works",
        paragraphs: [
          "Open the live site in a private window and on your phone using mobile data, not the Wi-Fi your computer is on. The request should show a 200 status in the Network tab.",
          "To check the other pages too, the free Pearcrow Check opens the public pages of your live app in a real browser and lists the requests that failed on each one.",
        ],
      },
    ],
    faq: [
      {
        q: "Why does it work on my computer but not on the live site?",
        a: "Most often the live site calls a localhost address, is missing an environment variable, or runs on an address the API doesn't allow yet. All three show up in the Network tab of the live site.",
      },
      {
        q: "Is \"Failed to fetch\" always a CORS error?",
        a: "No. CORS is one common cause, but a wrong address, a server that is down, a blocked insecure request and a browser extension give the same message. The Console tab names CORS when that is the reason.",
      },
      {
        q: "Why does the same API work in Postman or curl?",
        a: "Those tools aren't browsers, so they don't apply CORS or block http calls from an https page. If it works there and fails in the browser, look at the API's allowed origins and at the address your page calls.",
      },
    ],
    source: "guide_failed_to_fetch",
    updated: "2026-12-23",
  },
  {
    slug: "test-app-on-mobile-without-every-phone",
    title: "How to know if my app works on mobile without owning every phone",
    description:
      "You don't need a drawer full of phones. How to check a web app on small screens with your browser, what the simulation can't show, and which real devices are worth borrowing.",
    answer:
      "Check your main pages at three widths in your browser's device mode (320, 375 and 768 pixels), looking for sideways scrolling, cut-off buttons and text you can't read. Then open the live app on one real iPhone and one real Android phone and finish your most important task on each. The simulation catches most layout problems, but it doesn't run your app on a phone's hardware or in its browser, so the real devices are for typing, scrolling, speed and login.",
    sections: [
      {
        heading: "Check the layout in your browser",
        steps: [
          { title: "Open device mode", text: "In Chrome or Edge, press F12, then click the phone and tablet icon in the DevTools toolbar. Choose Responsive so you can type any width." },
          { title: "Test 320, 375 and 768 pixels wide", text: "320 is a very narrow phone, 375 is a common phone width and 768 is a small tablet. Tablets are easy to forget, and menus often break at that size." },
          { title: "Look for sideways scrolling", text: "If the page moves left and right, something is wider than the screen. Common culprits are tables, code blocks, long links, fixed widths in pixels and rows of buttons that don't wrap." },
          { title: "Open every menu, dialog and form", text: "A page can look fine until something opens. Check that you can reach the close button and the submit button without zooming." },
          { title: "Try your longest content", text: "Use a long name, a long email and a second language if you have one. A button that fits \"Save\" may not fit a longer label." },
        ],
      },
      {
        heading: "Fix the usual problems",
        steps: [
          {
            title: "The whole page looks tiny on a phone",
            text: "The viewport tag is probably missing. Without it, phones can draw the page as if the screen were wider and shrink it to fit. Add it inside <head>. Next.js adds this one for you.",
            code: `<meta name="viewport" content="width=device-width, initial-scale=1" />`,
          },
          {
            title: "Find what is wider than the screen",
            text: "Paste this into the Console at the narrow width. It lists the elements that go past the right edge.",
            code: `[...document.querySelectorAll("*")].filter(
  (el) => el.getBoundingClientRect().right > document.documentElement.clientWidth
);`,
          },
          {
            title: "Let wide things shrink or scroll on their own",
            text: "Give images a maximum width of 100%, let rows of buttons wrap, and put wide tables inside a container that scrolls sideways by itself.",
            code: `img { max-width: 100%; height: auto; }
.table-wrapper { overflow-x: auto; }
.button-row { display: flex; flex-wrap: wrap; gap: 8px; }`,
          },
          {
            title: "Things that only appear on hover",
            text: "Touch screens have no mouse to hover with. If a menu or an action only shows on hover, make it work with a tap too.",
          },
        ],
      },
      {
        heading: "What to check on a real phone",
        paragraphs: [
          "Chrome's own documentation calls device mode a first-order approximation: your code still runs on your computer, in your computer's browser. Borrow a phone of the other type from a friend for ten minutes and do these on the live address.",
        ],
        steps: [
          { title: "Fill in a form", text: "See whether the keyboard covers the field or the submit button, and whether email fields bring up the email keyboard." },
          { title: "Sign up and log in", text: "Include the confirmation email and the Google login, if you have them. Opening a link from an email app is a different path from clicking it on a computer." },
          { title: "Use mobile data", text: "Turn Wi-Fi off. You'll notice slow pages, large images and screens with no loading state." },
          { title: "Finish the one task that matters", text: "Buy, book, save or send. If a stranger can do it with one thumb, you're in good shape." },
        ],
      },
      {
        heading: "Repeat it after changes",
        paragraphs: [
          "Mobile layouts tend to break after changes made while looking at a large screen, so run the three widths again before each release.",
          "The free Pearcrow Check also opens your public page at a phone-sized width in a real browser and tells you if it scrolls sideways. It doesn't replace the real phone: it runs in Chromium, not in Safari on an iPhone.",
        ],
      },
    ],
    faq: [
      {
        q: "Is Chrome's device mode enough?",
        a: "It's enough to find most layout problems. It isn't enough for the on-screen keyboard, real speed, or differences between Safari and Chrome. Use one real iPhone and one real Android phone for those.",
      },
      {
        q: "Which screen sizes should I test?",
        a: "Start with 320, 375 and 768 pixels wide. Then drag the width slowly from narrow to wide: the sizes where the layout jumps are the ones worth a closer look.",
      },
      {
        q: "How do I see the console of a real phone?",
        a: "Connect an Android phone by USB and use remote debugging in Chrome on your computer, at chrome://inspect. For an iPhone you need a Mac, using Safari's Web Inspector.",
      },
    ],
    source: "guide_mobile_test",
    updated: "2026-12-23",
  },
  {
    slug: "404-when-refreshing-page-vercel-netlify",
    title: "404 when refreshing a page on Vercel or Netlify: how to fix it",
    description:
      "Your app works when you click around, but refreshing a page or opening its link shows a 404. Why it happens in single-page apps, and the exact file to add on Vercel and Netlify.",
    answer:
      "Your app is a single-page app: it has one real file, index.html, and the other addresses exist only inside the JavaScript. Clicking a link works because the JavaScript handles it, but refreshing asks the host for a file that doesn't exist, so it answers 404. The fix is a rule that sends every unknown address to index.html: a rewrite in vercel.json on Vercel, or a _redirects file on Netlify. Add it, redeploy and refresh the page again.",
    sections: [
      {
        heading: "Check that this is your problem",
        steps: [
          { title: "Go to an inner page by clicking", text: "Open the home page, then click through to something like /dashboard. It loads." },
          { title: "Refresh that same page", text: "If you now get a 404 from the host, with Vercel's or Netlify's look and not your own design, this is the problem." },
          { title: "Check what the app is built with", text: "It affects apps that route in the browser, such as React with Vite and React Router. In a Next.js app, routes are normally handled for you, so a 404 on refresh usually means that the route file is missing or named differently." },
        ],
      },
      {
        heading: "Fix it on Vercel",
        steps: [
          {
            title: "Add a rewrite to vercel.json",
            text: "Create vercel.json in your project's root folder, the one with package.json, and commit it.",
            code: `{
  "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
}`,
          },
          {
            title: "If you have API routes in the same project",
            text: "Leave them out of the rule, so a call to a missing API route doesn't get your home page back.",
            code: `{
  "rewrites": [{ "source": "/((?!api/).*)", "destination": "/index.html" }]
}`,
          },
          {
            title: "If it still shows a 404",
            text: "Check that the file is committed, that it sits in the root directory set in the Vercel project, and that the output directory is right (dist for Vite). If your vercel.json also has \"cleanUrls\": true, use \"/index\" as the destination instead of \"/index.html\".",
          },
        ],
      },
      {
        heading: "Fix it on Netlify",
        steps: [
          {
            title: "Add a _redirects file to the published folder",
            text: "In a Vite project, put it in the public folder, so the build copies it to the final site. The name has no extension. The 200 at the end keeps the address in the bar and serves your app.",
            code: `/*    /index.html   200`,
          },
          {
            title: "Or put the same rule in netlify.toml",
            text: "Use one or the other. If you have other rules, keep this one last, because it matches everything.",
            code: `[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200`,
          },
        ],
      },
      {
        heading: "Then add your own \"not found\" page",
        paragraphs: [
          "With this rule, the host stops answering 404 for wrong addresses, because every address now opens your app. Add a catch-all route in your router (path=\"*\" in React Router) that shows a clear message and a link home. Without it, a wrong address can show a blank screen.",
        ],
      },
      {
        heading: "Confirm it works",
        paragraphs: [
          "Redeploy, open an inner page in a private window by pasting its full address, and refresh it. Do the same with a link you send to people, such as a password reset or an invite, because those are the first to break.",
          "The free Pearcrow Check opens the internal links on your live page directly, the way a refresh does, and lists the ones that answer with an error or show a \"not found\" screen.",
        ],
      },
    ],
    faq: [
      {
        q: "Why does it work on localhost?",
        a: "The development server already sends unknown addresses to index.html. A static host only serves the files you published, unless you add the rule.",
      },
      {
        q: "Will the rule break my images and scripts?",
        a: "No, files that exist are still served as they are. On both hosts, this rule works as a fallback for addresses that don't match a file. The exception is on Netlify if you write 200! with an exclamation mark, which forces the rule.",
      },
      {
        q: "Should I switch to addresses with a # instead?",
        a: "It avoids the problem, because the host never sees what comes after the #, but the links look worse and search engines may not treat them as separate pages. The rule is a one-time fix.",
      },
    ],
    source: "guide_404_refresh",
    updated: "2026-12-23",
  },
  {
    slug: "how-to-test-a-replit-app-before-sharing",
    title: "How to test a Replit app before sharing it with users",
    description:
      "The Preview works, but your users get the published app, which has its own secrets, database and files. What to check on a Replit app before you send the link.",
    answer:
      "Test the published address, not the Preview. On Replit, the published app is a separate release with its own secrets and its own production database, and files it saves to disk are reset each time you publish. Publish it, open the link in a private window, sign up as a new user, save something and refresh, then try it on your phone. If something works in the Preview and fails there, check the deployment's secrets, the database and the logs, in that order.",
    sections: [
      {
        heading: "Know what changes when you publish",
        steps: [
          { title: "Your edits don't go live by themselves", text: "Changes in the editor stay there until you select Republish. Before testing, republish, so you test what your users will get." },
          { title: "The database is a different one", text: "A published app gets its own production database, separate from the one you used while building. Test accounts and sample data from the Preview may not be there. Some older apps still share one database, so check yours before deleting any test data." },
          { title: "Secrets are set per environment", text: "Open the settings in the Publishing pane and compare the deployment's secrets with the ones you use in development. A missing key is a common reason for a feature that only fails live." },
          { title: "Saved files disappear", text: "The file system of a published app isn't permanent: it resets every time you publish. Keep uploads and user data in a database or in storage, not in a folder of the project." },
        ],
      },
      {
        heading: "Test it like a new user",
        steps: [
          { title: "Open the published link in a private window", text: "You're signed out there, with no saved session, which is what a new user sees." },
          { title: "Do the whole path once", text: "Sign up, confirm the email if there is one, do the main task, refresh, sign out and sign in again. What you saved should still be there." },
          { title: "Republish, then look again", text: "Upload a file or save something, republish, and check that it's still there. This catches data kept on the disk by mistake." },
          { title: "Use a second account", text: "Sign in as another person and try to open the first account's page by its address. If you can see the data, fix that before you share anything." },
          { title: "Try the wrong things", text: "Submit an empty form, click the button twice, use a wrong password. You should see a clear message, not a blank screen." },
          { title: "Open it on your phone", text: "Use mobile data and finish the main task there too." },
        ],
      },
      {
        heading: "If it works in the Preview but not live",
        steps: [
          { title: "Read the deployment logs", text: "Find the first line marked ERROR or FAILED. The lines after it are usually consequences of that one." },
          {
            title: "Look for localhost in the code",
            text: "An address like localhost:3000 or 127.0.0.1 works while you build and fails for everyone else. Use a relative path, or a value that comes from an environment variable.",
          },
          {
            title: "Make the server listen on 0.0.0.0",
            text: "Replit's documentation says a server that listens only on localhost or 127.0.0.1 doesn't work in a published app. In Express, for example:",
            code: `app.listen(process.env.PORT || 3000, "0.0.0.0");`,
          },
          { title: "Check the ports in .replit", text: "Autoscale and Reserved VM deployments support a single external port. If the .replit file lists ports, keep only the one your server uses, with externalPort set to 80." },
          { title: "Check the services outside Replit", text: "Google login, payment webhooks and APIs with a list of allowed addresses need the published address, and your custom domain if you have one." },
        ],
      },
      {
        heading: "Before you send the link",
        paragraphs: [
          "Look once at the browser console (F12) on each main page of the published app. Red errors there are the ones users hit without telling you.",
          "The free Pearcrow Check does that pass for you: paste the published address, and it opens your public pages in a real browser and lists crashes, failed requests, broken links and common security mistakes, such as a secret key in the browser code.",
        ],
      },
    ],
    faq: [
      {
        q: "Why is my published Replit app empty when the Preview has data?",
        a: "The published app normally uses its own production database, so what you saved while building isn't in it. Check which database the published app uses, then add the starting data your app needs there.",
      },
      {
        q: "Why did the images my users uploaded disappear?",
        a: "They were probably saved to the app's own disk, which resets every time you publish. Move uploads to a storage service and keep only their addresses in the database.",
      },
      {
        q: "Can I ask Replit Agent to test the app?",
        a: "Yes, and it's worth doing, but still open the published address yourself. The settings that differ between the Preview and the live app are the part you need to see working.",
      },
    ],
    source: "guide_replit_launch",
    updated: "2026-12-23",
  },
  {
    slug: "how-to-test-a-v0-app-before-launch",
    title: "How to test a v0 app before launch",
    description:
      "The v0 preview looks finished, but it isn't your live app. What to check on a v0 app before you share it: the published version, environment variables, forms, mobile and login.",
    answer:
      "Publish the app and test the live address, not the v0 preview. The preview only reads the variables from the Development environment, while your live site uses the Production ones, so a feature can work in one and fail in the other. Open the live site in a private window, submit every form and reload to see if the data was saved, look for buttons that do nothing and sample data left on the page, and then repeat the main task on a phone.",
    sections: [
      {
        heading: "Make sure you're testing the real thing",
        steps: [
          { title: "Publish, then open the production address", text: "A preview deployment has its own address and doesn't change your live site. If your project is connected to GitHub, publishing merges your changes and waits for the production deployment, so let it finish before testing." },
          { title: "Compare the environment variables", text: "They live in the connected Vercel project. Check that each key your app needs exists for Production, and not only for Development. A key that is missing there is a common reason for a feature that works in v0 and fails live." },
          { title: "Deploy again after changing a variable", text: "Existing deployments keep the values they were built with. A new value only works after a new deployment." },
        ],
      },
      {
        heading: "Look for parts that only look finished",
        paragraphs: [
          "A generated screen can look complete before anything behind it works. Go through each page and ask what is real.",
        ],
        steps: [
          { title: "Click every button and link", text: "Watch for buttons that do nothing, links to \"#\" and pages that were never created. Check the menu and the footer too, because few people test those." },
          { title: "Submit each form, then reload", text: "A success message can appear without anything being saved. If the data is gone after a reload, the form isn't connected to a database yet." },
          { title: "Search for sample content", text: "Replace invented names, numbers, reviews, logos and images. Fake reviews and customer counts are a problem even when nobody complains." },
          { title: "Open the empty state", text: "Sign up as a new user with no data. Screens designed with sample data can look broken, or crash, when the list is empty." },
        ],
      },
      {
        heading: "Test it like a stranger",
        steps: [
          { title: "Use a private window", text: "Sign up, confirm the email if there is one, do the main task, sign out and sign in again." },
          { title: "Try a second account", text: "Copy the address of a page that belongs to the first account and open it while signed in as the second. If the data shows up, fix that before launch." },
          { title: "Make mistakes on purpose", text: "Send an empty form, a wrong password and a very long name. You should get a clear message each time." },
          { title: "Check it at phone size", text: "Look for sideways scrolling and cut-off buttons at 375 pixels wide, then open it on a real phone." },
        ],
      },
      {
        heading: "Check what users won't report",
        paragraphs: [
          "Open the browser console and the Network tab (F12) on each main page of the live site. Red lines there mean something failed, even if the page looks fine.",
          "The free Pearcrow Check does this on your public pages: paste the live address and it opens them in a real browser, then lists crashes, failed requests, broken links and sideways scrolling on a phone-sized screen. With a test account, it can also look at the area behind the login. It never really sends a form, so test saving and paying yourself.",
        ],
      },
    ],
    faq: [
      {
        q: "Why does my v0 app work in the preview but not after publishing?",
        a: "Start with the environment variables. The v0 preview reads the Development ones and the live site reads the Production ones. After that, check that your login provider and any outside API allow the live address.",
      },
      {
        q: "Can I ask v0 to test its own app?",
        a: "You can ask it to review the code and fix the problems you report. Still, open the live site yourself, because the variables, the domain and the real data are outside the chat.",
      },
      {
        q: "What should I send v0 when something fails?",
        a: "Send the exact error text from the console, the address of the page and the steps to repeat it. \"It doesn't work\" makes it guess, and a guess can change parts that were fine.",
      },
    ],
    source: "guide_v0_launch",
    updated: "2026-12-23",
  },
  {
    slug: "cors-error-after-deploying-how-to-fix",
    title: "CORS error after deploying: what it means and how to fix it",
    description:
      "\"Blocked by CORS policy: No 'Access-Control-Allow-Origin' header\" on your live site? What the browser is telling you, what to change on the API, and the fixes that make it worse.",
    answer:
      "A CORS error means your page called an API on a different address, and that API didn't say your site is allowed to read the answer. It often appears after deploying because the API only allows localhost. The fix goes in the API: add the exact address of your live site, such as https://myapp.com, to its allowed origins and answer the browser's OPTIONS request too. If you don't control the API, call it from your own server instead of from the browser.",
    sections: [
      {
        heading: "Read the message first",
        paragraphs: [
          "Open the Console tab (F12) on the live site. The message names your site's address (the origin), the address it called and the rule that failed. Each version has a different fix.",
        ],
        steps: [
          { title: "\"No 'Access-Control-Allow-Origin' header is present\"", text: "The API didn't allow anyone, or it crashed before adding the header. Check the status of the request in the Network tab: if it's a 500, fix the crash first." },
          { title: "The header has a value that isn't your site", text: "The API allows another address, often http://localhost:3000. Add the live one." },
          { title: "\"Response to preflight request doesn't pass access control check\"", text: "Before some requests, the browser sends an OPTIONS request to ask for permission. Your API isn't answering it correctly." },
          { title: "The value must not be the wildcard \"*\" when credentials are included", text: "Your request sends cookies. In that case the API has to name your address instead of using *." },
        ],
      },
      {
        heading: "Fix it in the API",
        steps: [
          {
            title: "Use the exact origin",
            text: "An origin is the protocol, the domain and the port, with no path and no slash at the end. https://myapp.com and https://www.myapp.com are two different origins, so add both if you use both.",
            code: `https://myapp.com        // right
https://myapp.com/       // wrong: slash at the end
myapp.com                // wrong: no https://`,
          },
          {
            title: "Express",
            text: "The cors package adds the headers and answers the OPTIONS request. Put it before your routes.",
            code: `import cors from "cors";

app.use(cors({
  origin: ["https://myapp.com", "http://localhost:3000"],
  credentials: true, // only if you send cookies
}));`,
          },
          {
            title: "Supabase Edge Functions",
            text: "Your function has to answer the OPTIONS request itself and add the headers to every response, including the error ones.",
            code: `const corsHeaders = {
  "Access-Control-Allow-Origin": "https://myapp.com",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  try {
    const data = { ok: true }; // your code here
    return Response.json(data, { headers: corsHeaders });
  } catch {
    return Response.json(
      { error: "Something went wrong" },
      { status: 500, headers: corsHeaders },
    );
  }
});`,
          },
          {
            title: "Check for a redirect",
            text: "Some browsers refuse a redirect after the OPTIONS request. Call the final address directly: https instead of http, with or without www, and with or without the last slash, exactly as the API answers.",
          },
        ],
      },
      {
        heading: "If the API isn't yours",
        paragraphs: [
          "You can't change its headers, and that may be on purpose: many APIs that need a secret key aren't meant to be called from a browser. Create a route on your own server that calls the API, and have your page call that route. It also keeps the key out of the browser.",
        ],
        steps: [
          {
            title: "A small route in Next.js",
            text: "The browser calls /api/weather on your own site, so there is no CORS check, and the key stays on the server.",
            code: `// app/api/weather/route.ts
export async function GET() {
  const response = await fetch("https://api.example.com/weather", {
    headers: { Authorization: \`Bearer \${process.env.WEATHER_API_KEY}\` },
  });
  if (!response.ok) {
    return Response.json({ error: "Weather is unavailable" }, { status: 502 });
  }
  return Response.json(await response.json());
}`,
          },
        ],
      },
      {
        heading: "Fixes to avoid",
        steps: [
          { title: "mode: \"no-cors\"", text: "The error goes away, but your code can't read the response. The feature is still broken, and now it's harder to notice." },
          { title: "Allowing every site with *", text: "It's fine for a public API with nothing private. For an API with user data, list your own addresses." },
          { title: "A browser extension that turns CORS off", text: "It only changes your browser. Your users still get the error." },
        ],
      },
      {
        heading: "Confirm it works",
        paragraphs: [
          "Reload the live site in a private window and repeat the action. In the Network tab, both the OPTIONS request and the real one should succeed. Test each address people use: with www, without www and your custom domain.",
          "The free Pearcrow Check opens your public pages in a real browser and lists the requests that failed, so you can see if another page has the same problem.",
        ],
      },
    ],
    faq: [
      {
        q: "Why did it work on localhost?",
        a: "Either the API had localhost on its list of allowed origins, or your development server was passing the calls along. The live site has a different address, so the API has to allow that one too.",
      },
      {
        q: "Does CORS protect my API?",
        a: "No. It only controls which websites can read the answer in a browser. Anyone can still call your API from a script, so you need login checks and permissions as well.",
      },
      {
        q: "Why does it work in Postman?",
        a: "Postman isn't a browser and doesn't apply CORS. It shows that the API answers, but not that your site is allowed to read the answer.",
      },
    ],
    source: "guide_cors_deploy",
    updated: "2026-12-23",
  },
  {
    slug: "exposed-api-keys-vibe-coded-app",
    title: "Exposed API keys in a vibe-coded app: how to check and fix",
    description:
      "Anyone can read the JavaScript your app sends to the browser. How to find out if a secret key is in there or in your Git history, which keys are safe to show, and what to do first if one leaked.",
    answer:
      "Everything your app sends to the browser can be read by anyone, so a secret key in there is public. Open your live site, press F12, search all the loaded files for sk_live_, sb_secret_, sk-proj- and service_role, and check your Git history too. If you find a secret key, replace it at the provider first, because deleting it from the code doesn't stop someone who already copied it. Then move the call that uses it to your server.",
    sections: [
      {
        heading: "Which keys are a problem",
        paragraphs: [
          "Some keys are made to be in the browser. Check the type before you panic.",
        ],
        steps: [
          { title: "Safe to show", text: "Stripe publishable keys (pk_live_) and Supabase publishable keys (sb_publishable_) or the older anon key. The Supabase ones depend on Row Level Security: without it, that public key can open your tables." },
          { title: "Never in the browser", text: "Stripe secret and restricted keys (sk_live_, rk_live_), webhook secrets (whsec_), Supabase secret keys (sb_secret_) or the older service_role key, OpenAI and Anthropic keys (sk-proj-, sk-ant-), and database addresses with a password inside." },
          {
            title: "Not sure which Supabase key you have",
            text: "The older anon and service_role keys look alike: both start with eyJ. Open the browser console on a blank tab and read the role inside the key. Don't paste a secret key into a website that decodes it for you.",
            code: `JSON.parse(atob("PASTE_THE_KEY_HERE".split(".")[1])).role
// "anon" is meant to be public
// "service_role" must never be in the browser`,
          },
        ],
      },
      {
        heading: "Check your app",
        steps: [
          { title: "Search the live site", text: "Open it, press F12, then press Ctrl+Shift+F (Cmd+Option+F on a Mac) to search inside every file the page loaded. Try sk_live_, sb_secret_, sk-proj-, sk-ant- and whsec_. Repeat on the main pages, because each one can load different files." },
          {
            title: "Search the build on your computer",
            text: "Build the app, then search the files that go to the browser: dist for Vite, .next/static for Next.js. No output means none of these were found.",
            code: `grep -rlE "sk_live_|rk_live_|sb_secret_|sk-proj-|sk-ant-|whsec_" dist
grep -rlE "sk_live_|rk_live_|sb_secret_|sk-proj-|sk-ant-|whsec_" .next/static`,
          },
          { title: "Look at the names of your variables", text: "Anything that starts with VITE_ or NEXT_PUBLIC_ can be copied into the browser code. A name like VITE_OPENAI_API_KEY is a leak, even if the key was never written in a file." },
          {
            title: "Search the Git history",
            text: "A key you deleted is still in the older commits. The first command shows whether a .env file was ever committed, and the second finds commits that added or removed a key.",
            code: `git log --all --oneline -- .env .env.local
git log --all --oneline -S "sk_live_"`,
          },
        ],
      },
      {
        heading: "Fix a leaked key, in this order",
        steps: [
          { title: "Replace the key at the provider", text: "Create a new key, put it on your server, and revoke the old one. Providers such as Stripe and OpenAI tell you to do this promptly even if you aren't sure anyone saw it. If the key was public, don't leave the old one working for days." },
          { title: "Check for use that isn't yours", text: "Look at the usage, logs or recent activity at that provider, and set a spending limit where there is one." },
          {
            title: "Move the call to your server",
            text: "The page asks your server, and your server uses the key. Rename the variable so it has no public prefix. Check who is calling as well: an open route lets strangers spend your credits without ever seeing the key.",
            code: `// app/api/summary/route.ts (runs on the server)
export async function POST(request: Request) {
  // 1. check that the user is signed in
  // 2. limit how many requests each user can make
  const key = process.env.OPENAI_API_KEY; // no NEXT_PUBLIC_
  // 3. call the provider here and return only the result
}`,
          },
          { title: "Redeploy and search again", text: "The old build still has the old key inside. Deploy, then repeat the search on the live site." },
          { title: "Then deal with Git", text: "Add .env files to .gitignore. GitHub's own guidance is to revoke the key first, and once it no longer works, you usually don't need to rewrite the history." },
        ],
      },
      {
        heading: "Keep it from happening again",
        paragraphs: [
          "Tell your coding agent the rule in its instructions file: secret keys are only read on the server and never in a variable with a public prefix. Then check anyway, because an agent fixing an \"undefined\" key may simply add the prefix to make the error go away.",
          "The free Pearcrow Check looks for known kinds of secret keys in the JavaScript that your own site sends on its public pages, and tells you the type and the file. It doesn't read your repository, so do the Git search yourself.",
        ],
      },
    ],
    faq: [
      {
        q: "Is it bad that people can see my Supabase anon or publishable key?",
        a: "No, it's designed to be public. What protects your data is Row Level Security on each table. If it's off, anyone with that key can reach the table, so check your policies.",
      },
      {
        q: "I put the key in a .env file. Isn't that safe?",
        a: "Only if the code that reads it runs on the server. If browser code reads it, the build copies the value into the JavaScript that every visitor downloads.",
      },
      {
        q: "Can I hide the key by encoding or splitting it?",
        a: "No. The browser needs the real key to make the call, so it shows up in the Network tab. The only fix is making the call from your server.",
      },
    ],
    source: "guide_exposed_keys",
    updated: "2026-12-23",
  },
  {
    slug: "cursor-broke-my-app-how-to-roll-back",
    title: "Cursor broke my app: how to find what changed and roll back",
    description:
      "Your app worked before the last prompt. How to undo it safely with Cursor checkpoints or Git, find the exact change that broke it, and what to do if you never committed.",
    answer:
      "Stop prompting and save a copy of the current state first. If the break came from the last message, use Restore Checkpoint in the Cursor chat. If you use Git, run git status and git diff to see what changed, then go back to the last commit that worked. Before you undo anything, commit or stash your current files, because a restore can also take away edits you want to keep.",
    sections: [
      {
        heading: "First: don't make it worse",
        steps: [
          { title: "Stop asking for fixes", text: "Each new attempt adds changes on top of the broken ones, and the original cause gets harder to find." },
          {
            title: "Save what you have now",
            text: "Even broken code is worth keeping for an hour. This puts it on its own branch. Check that your .env files are in .gitignore first, so no key goes into the commit.",
            code: `git switch -c broken-state
git add -A
git commit -m "broken state, before rolling back"`,
          },
          { title: "Check whether the live site is broken too", text: "If users are affected, put the last good version back first and look for the cause later. On Vercel you can roll production back to an earlier deployment. A rollback doesn't undo database changes, and the old version keeps the environment variables it was built with." },
        ],
      },
      {
        heading: "Roll back",
        steps: [
          { title: "The last prompt broke it: use a checkpoint", text: "In the Cursor chat, find the message before the change and choose Restore Checkpoint. Checkpoints are kept on your computer and are meant for undoing the agent's changes. They don't replace Git, so save your own edits before restoring." },
          {
            title: "You committed before the change: go back to that commit",
            text: "Find the last commit that worked and open it on a new branch. Nothing is deleted.",
            code: `git log --oneline
git switch -c back-to-working abc1234`,
          },
          {
            title: "Only one file is the problem",
            text: "Bring back that file from the good commit and keep the rest of the work.",
            code: `git restore --source=abc1234 src/components/Checkout.tsx`,
          },
          {
            title: "You already pushed the bad commit",
            text: "Undo it with a new commit. The history stays intact, which matters if someone else uses the repository.",
            code: `git revert abc1234`,
          },
          { title: "You never used Git", text: "Right-click the file in Cursor and choose Open Timeline to see its earlier versions on your computer. Your last deployment can also show you a version that worked. Then create a repository today, before the next prompt." },
        ],
      },
      {
        heading: "Find what broke it",
        steps: [
          {
            title: "Read the list of files first",
            text: "Compare the good commit with the broken one. Files you never asked about are the first suspects.",
            code: `git diff --stat abc1234 broken-state
git diff abc1234 broken-state -- src/lib`,
          },
          { title: "Look for the usual suspects", text: "A renamed field or route, a package that was added or updated, a changed environment variable name, a deleted \"unused\" file, or edited login and database rules." },
          {
            title: "Many commits and no idea which one: git bisect",
            text: "Git picks a commit in the middle, you test it and answer good or bad, and it narrows down to the first bad one. Commit or stash your work before starting.",
            code: `git bisect start
git bisect bad              # the current version is broken
git bisect good abc1234     # this one worked
# test the app, then answer: git bisect good  or  git bisect bad
git bisect reset            # when you're done`,
          },
          { title: "If the code is the same and it's still broken", text: "The change may be outside the code: a database migration, an environment variable, installed packages or an outside service. Rolling back files doesn't undo those. Reinstall the packages, then check each of the others." },
        ],
      },
      {
        heading: "Ask again, with a smaller request",
        paragraphs: [
          "From the working version, ask for one thing at a time. Say what must not change, name the files it can touch, and paste the exact error instead of describing it. Commit as soon as it works.",
          "Then check the pages you didn't ask about. The free Pearcrow Check opens the public pages of your live app in a real browser and lists what is failing, and running it before and after a change shows you what is new.",
        ],
      },
    ],
    faq: [
      {
        q: "Will Restore Checkpoint delete my own edits?",
        a: "It can: people have reported losing manual edits after restoring. Checkpoints are meant for the agent's changes, so commit or stash your work before you use one.",
      },
      {
        q: "Does this work for Claude Code, Codex or Windsurf?",
        a: "The Git steps work with any tool, because they only depend on your repository. The checkpoint button is Cursor's; other tools have their own way to undo.",
      },
      {
        q: "How often should I commit?",
        a: "Before every prompt that changes more than one file, and again when the result works. A commit takes a few seconds, and it gives you a version to go back to.",
      },
    ],
    source: "guide_cursor_rollback",
    updated: "2026-12-23",
  },
  {
    slug: "is-my-app-ready-to-launch-checklist",
    title: "Is my app ready to launch? A pre-launch checklist for AI-built apps",
    description:
      "What has to work before you launch an app built with AI, what can wait, and what to prepare for the first day: sign-up, saved data, privacy, payments, emails, backups and a way to hear about problems.",
    answer:
      "Your app is ready when a stranger can sign up on the live address, finish the main task, come back later and find their data there, and nobody else can see it. If you charge, one real payment also has to go through and give access to what was bought. Those are the reasons to delay a launch. A missing feature, a plain design or an unusual browser aren't. Before you announce it, also set up a backup, a contact address and a way to know when something breaks.",
    sections: [
      {
        heading: "Don't launch until these pass",
        paragraphs: [
          "Do all of them on the live address, in a private window. Each one is a yes or a no. If the answer is no, fix it first.",
        ],
        steps: [
          { title: "A new person can sign up", text: "Use an email that has never been in your app and isn't on your team. The confirmation email has to arrive, and its link has to open the live site, not localhost." },
          { title: "The main task works from start to finish", text: "Do the one thing people come for. Reload the page, sign out and sign in again: the result should still be there." },
          { title: "One user can't see another's data", text: "Create two accounts. Signed in as the second, open the address of a page that belongs to the first. Then open the same address signed out. Both should be refused." },
          { title: "No secret key reaches the browser", text: "Search the files your live site loads for secret keys. Publishable keys are fine there. Payment secret keys, AI provider keys and database passwords aren't." },
          { title: "A real payment works, if you charge", text: "Test mode and live mode have separate keys, prices and webhooks. Buy it yourself with a real card, check that access is granted, and then refund it." },
          { title: "It works on a phone", text: "Do the sign-up and the main task on a real phone, using mobile data." },
          { title: "The main pages have no errors", text: "Open each one with the browser console open (F12). Red errors and failed requests are worth fixing even if the page looks fine." },
        ],
      },
      {
        heading: "Set up these before you announce it",
        steps: [
          { title: "Emails that reach everyone", text: "If you use Supabase, its built-in email service only delivers to members of your own team and has a very low hourly limit. Connect your own email provider (custom SMTP) before strangers sign up, and check the limit for the number of people you expect." },
          { title: "A backup you made yourself", text: "Check what your database plan includes. Supabase, for example, doesn't back up Free Plan projects automatically and recommends exporting the data with its command-line tool. Keep the file private, because it has your users' data in it." },
          { title: "A spending limit", text: "If your app calls a paid API, such as an AI provider, set a limit there and limit how many requests each user can make. A launch, or one abusive visitor, can use it up quickly." },
          { title: "A version you can go back to", text: "Commit the code that passed this list and note which deployment it is. If a quick fix breaks the app on launch day, you go back instead of guessing." },
          { title: "A contact address and the legal pages", text: "Put an email people can write to where they can find it. If you collect personal data, you generally need a privacy policy that says what you collect and why. The rules depend on your country and your users, so check the ones that apply to you." },
          { title: "The link preview", text: "Send the address to yourself in a chat app. The title, description and image are what people see before deciding to click, and many generated apps still carry the default ones." },
        ],
      },
      {
        heading: "What can wait",
        paragraphs: [
          "Extra settings, a dark theme, perfect animations, a second language, an admin panel and features nobody has asked for yet. You can also wait to handle a large number of users: start by showing the app to a few people and watch what they do.",
          "If you keep adding to the list, use one question: would this stop someone from finishing the main task, lose their data or show it to someone else? If not, launch and do it later.",
        ],
      },
      {
        heading: "On launch day and after",
        steps: [
          { title: "Start with five to ten people", text: "Ask them to do the main task without help. Where they stop is your next fix. Announce it widely after that." },
          { title: "Freeze big changes", text: "Don't ask the AI to restructure anything on launch day. Make small fixes only, and check the live site after each one." },
          { title: "Repeat the first list after changes", text: "Run the yes or no list again whenever login, payments or the database change." },
          { title: "Check it every day", text: "An app can stop working without you touching it, because of an expired key or an outside service. Don't leave it to users to tell you." },
        ],
      },
      {
        heading: "Check part of this list now",
        paragraphs: [
          "The free Pearcrow Check covers the parts a browser can see. Paste the live address and it looks for crashes, failed requests, broken links, phone layout problems, a missing link preview and known kinds of secret keys, in one to two minutes. It never really sends a form or pays for anything, so sign-up, saved data and payments are still yours to test.",
          "After launch, Pearcrow Monitor (paid) repeats the check on your public pages every day and emails you when something new breaks.",
        ],
      },
    ],
    faq: [
      {
        q: "How long does this checklist take?",
        a: "It depends on the app, but the first list is short on purpose: seven things you can answer with yes or no. Fixing what fails usually takes longer than checking.",
      },
      {
        q: "Should I launch with known bugs?",
        a: "Yes, if they're small and don't block the main task, lose data, expose data or charge the wrong amount. Write them down and fix them after you see people use the app.",
      },
      {
        q: "Do I need a professional security review?",
        a: "For a small app without sensitive data, the two-account test, the key search and your database rules cover the most common mistakes. If you handle health, financial or children's data, or a lot of personal data, have a specialist look at it before launch.",
      },
    ],
    source: "guide_launch_checklist",
    updated: "2026-12-23",
  },
];

export function guideBySlug(slug: string): Guide | undefined {
  return GUIDES.find((g) => g.slug === slug);
}
