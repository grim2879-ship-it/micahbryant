# Infrastructure: Micah Bryant Financial Strategy

Static site, no build step. GitHub is the source of truth; Cloudflare Pages deploys it; GitHub Actions tests it.
Netlify stays live until the Cloudflare version is verified. Nothing here changes DNS or deletes anything.

```mermaid
flowchart LR
  dev[VS Code] -->|push branch| gh[(GitHub: micahbryant)]
  gh -->|every push & PR| ci[GitHub Actions CI<br/>function tests · link check · browser smoke]
  gh -->|branch / PR| prev[Cloudflare Pages preview<br/>&lt;hash&gt;.micahbryant.pages.dev]
  gh -->|merge to main, CI required| prod[Cloudflare Pages production<br/>micahbryant.pages.dev]
  prod -->|POST /api/forms| fn[Pages Function<br/>functions/api/forms.js]
  fn -->|notification| resend[Resend free<br/>to your inbox]
  prod -.->|browser only| ext[Calendly · YouTube · Google Fonts · MailerLite]
  prod -.->|links| civic[Civic Currency on Railway]
  prod -.->|"Download plan → import"| lb[Life Backend]
  old[Netlify: micahbryant.netlify.app] -.->|kept until cutover| gh
```

## What the audit found

| Dependency | Where | On Cloudflare |
|---|---|---|
| Netlify Forms: `results` (shared tool results) | `shared.js` → `MB.send`, hidden forms in `index.html`, `my-plan.html` | Pages Function `/api/forms` → email via Resend |
| Netlify Forms: `careers` | `careers.html` | Same function |
| `netlify.toml` (publish `.`) | root | Pages: build command empty, output directory `/` |
| MailerLite (client copy) | `shared.js`, `stress-test.html`, browser → MailerLite | Unchanged. Not configured yet (`config.js` IDs blank) |
| Calendly, YouTube, Google Fonts | browser embeds | Unchanged |
| Civic Currency links | nav, homepage band | Unchanged |
| Saved plan (`mb_plan_v1`) | visitor's browser `localStorage` | Unchanged. Tied to the domain: a visitor's saved plan on `netlify.app` does not appear on `pages.dev`; they can move it with the backup download on My Plan. |
| Redirects, environment variables, functions, build | none | — |
| `/page.html` URLs | all links | Cloudflare answers with a 308 to `/page`; links keep working |

Consent is unchanged: results are only posted when the visitor ticks the sharing box. The function forwards only the
listed fields, drops anything else, refuses cross-site posts, and stores and logs nothing.

## One-time setup (account actions)

1. **Cloudflare** (free account): Workers & Pages → Create → Pages → Connect to Git → `grim2879-ship-it/micahbryant`.
   Production branch `main`. Framework preset None. Build command empty. Build output directory `/`.
   Preview deployments: all non-production branches.
2. **Resend** (free): sign up **with the inbox that should receive submissions**. API Keys → create a key with
   "Sending access" only.
3. **Cloudflare → the project → Settings → Variables and secrets**
   - Production: `RESEND_API_KEY` (type Secret), `NOTIFY_EMAIL` = that same inbox.
   - Preview: `FORMS_MODE` = `test` (previews accept and check forms but send nothing).
4. **GitHub → Settings → Branches → Add rule** for `main`: require a pull request and require the `CI / test` check.
5. Optional, later: own a domain → verify it in Resend and set `FROM_EMAIL`; add it as a custom domain in Pages.

No secret lives in the repository. CI fails if something that looks like an API key is committed.

## Everyday workflow

- `git switch -c my-change` → edit in VS Code → push → open a PR.
- CI runs; Cloudflare posts a preview link on the PR. Check it, then merge. `main` deploys to production.
- Run checks locally: `cd tests && npm ci && npm test` (needs Google Chrome; set `CHROME_PATH` if elsewhere).
- Run the real Cloudflare runtime locally: `npx wrangler pages dev .` with a `.dev.vars` file holding `FORMS_MODE=test`
  (`.dev.vars` is git-ignored).

## Rollback

- Cloudflare: project → Deployments → pick the last good production deployment → **Rollback to this deployment** (instant).
- Code: `git revert <merge commit>` → PR → merge.
- Forms only: set `FORMS_MODE=off` in Production; the pages show "didn't go through" instead of losing a submission.
- Whole platform: Netlify is untouched until cutover and keeps serving `micahbryant.netlify.app`.

## Cost: $0/month

| Service | Free allowance (checked Dec 2026) | Upgrade threshold |
|---|---|---|
| Cloudflare Pages | Unlimited sites, requests and bandwidth; 500 builds/month, 1 at a time; 20,000 files, 25 MiB each | Pro $25/mo above 500 builds/month |
| Pages Functions | Workers Free: 100,000 requests/day; static pages don't count (`_routes.json` limits the function to `/api/*`) | Workers Paid $5/mo |
| GitHub Actions | Free and unlimited on public repositories (this repo is public) | Private repo: included allowance, then per-minute |
| Resend | 3,000 emails/month, 100/day; test sender only delivers to your own address | Pro $20/mo, or verify a domain (still free) |
| Netlify (current) | Free plan: 300 credits/month; each production deploy costs 15 credits; projects pause when credits run out | — |

## Cutover checklist

- [ ] Cloudflare project connected; first production deploy green
- [ ] Every page loads on a phone and desktop (CI smoke test covers 26 pages × 2 widths)
- [ ] Careers form and "send my results" deliver to your inbox in Production
- [ ] Preview forms answer in test mode and send nothing
- [ ] Calendly loads on `/book`
- [ ] Download plan → import into Life Backend works from the new domain
- [ ] Decide the public address; update links on YouTube and in emails
- [ ] Only then: pause Netlify (do not delete until a month without issues)
