# SuperMood — naeemmood.com

Static site for Naeem Mahmood / SuperMood. Plain HTML/CSS/JS, no build step, no framework.

## Local preview

```
python3 -m http.server 8843
```

Then open http://localhost:8843/public/

## Structure

- `index.html` — Home
- `connect.html`: hidden contact card at `/connect` (business-card QR). Not in the nav, footer, or sitemap. `noindex, nofollow`.
- `sacred-union-egypt-2027/`: unlisted couples retreat invitation. Not in the nav, footer, sitemap, or robots.txt. `noindex, nofollow`.
- `work-with-me.html` — The SuperMood Standard
- `speaking.html` — Keynote Speaking
- `about.html` — About Naeem
- Apply and discovery-call buttons open https://tidycal.com/peakhumans/peakhuman-protocol-30. `/breakthrough-call` redirects there.
- `assets/css/styles.css` — all styles
- `assets/js/main.js` — mobile nav toggle + scroll-reveal animations
- `assets/img/naeem-mood-mark.svg` — header NM circle
- `assets/img/naeem-mood-wordmark-compact.svg` — header wordmark
- `favicon.ico`, `assets/img/favicon.svg`, `assets/img/favicon-32.png`, `assets/img/apple-touch-icon.png` — NM mark icons

## Blog posts

Links inside a blog post (the article body, sources, calls to action, and inline links) open in a new tab with `target="_blank"` and `rel="noopener"`. The renderer adds those attributes to anchors in post bodies and on the blog index cards. Leave site navigation, the footer, and the logo in the same tab.

## Signups

`/gift`, the gift pop-up, blog signups, and `/start` save a D1 backup, then add the person to the Beehiiv publication `pub_b9acb5d5-cfa2-4e4b-9406-817393940850`. The Worker needs the `BEEHIIV_API_KEY` secret. `BEEHIIV_PUBLICATION_ID` is set in `wrangler.jsonc`.

Each post ends with one topic CTA, then a quieter Daily Protocol signup. Static essays set `data-post-cta="coaching"` or `data-post-cta="speaking"` on the article. Worker-rendered posts use the `cta` column (`coaching` or `speaking`) and default to coaching when the value is empty. The signup posts to `/api/subscribe`, the same endpoint as `/gift`.

## Deploying (GitHub + Cloudflare)

This project deploys as a Cloudflare Workers static-assets site (see `wrangler.jsonc`). Push to `main` to deploy. Point the `naeemmood.com` custom domain at the Worker from the Cloudflare dashboard once ready to cut over DNS.
