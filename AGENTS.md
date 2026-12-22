## Performance profile
- Tier: M (decided 2026-12-22)
- Expected users (6 months): >10,000
- Biggest growing tables: Product, Order, Review, Notification (~100k rows/year)
- Freshness needs: Instant for prices and stock (no shared/CDN caching on price/stock); 60s SWR cache acceptable for categories/brands/about-us
- Images: Many (product catalogs, banners, blogs) — Cloudinary auto WebP/quality/resize + next/image
- Infra budget: Stick to existing stack (no Redis/new paid services)
- Always use the `speed-engineer` skill when touching DB queries/schema, lists, data fetching, images or loading states.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
