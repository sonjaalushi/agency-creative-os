# Layer · Platform

| Item | Design |
|---|---|
| Hosting | Cloudflare Pages project `agency-creative-os` (prod = `main`, preview per branch) |
| Headers | `public/_headers`: CSP (self + *.supabase.co), `Referrer-Policy: no-referrer` (token URLs never leak), X-Frame-Options DENY, nosniff |
| SPA | `public/_redirects` → index.html |
| Secrets | `.env.local` (git-ignored), GitHub secret `CLOUDFLARE_API_TOKEN`, Supabase function env (service role, auto). Frontend only has the publishable key. |
| Migrations | `supabase/migrations/*.sql` only; applied with Supabase CLI (`supabase db push`) or MCP |
