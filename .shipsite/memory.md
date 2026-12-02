# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-02 · gta-6.online already has a Cloudflare zone in the owner's account (id 24e5d2195585ac9681af21f815a894b7, status pending, 0 DNS records); its nameservers are cass.ns.cloudflare.com and toby.ns.cloudflare.com — the owner mu — why: Repair run_c03233f3-620 created the zone; a later run that searches for it will find it and must not re-create it. Until the zone reads "active", the standing rule applies: no DNS records, Workers route or custom domain, no Email Routing, no NEXT_PUBLIC_SITE_U (from run_c03233f3-620)
- 2026-11-29 · Maker chose build: Both D02 blockers on the progress tracker are gone. (1) The data-shipsite-example-credit element on / explicitly declares an open licence — e.g. "Example progre — why: QA run run_141aed3a-6af-infra-qa blocked launch on two frontend defects in the progress tracker (D02): the example-file credit names no open licence, and the damaged-export salvage recovers 0 of the 3 ticks its own sample promises. Both too (from run_141aed3a-6af-infra-qa)
- 2026-11-29 · Maker chose build: Both tools expose the platform's real-use output hook so the run steps return output: the Leonida map's result/status panel ("Showing N of M" + selected-marker — why: QA run run_6b1aa102-0ee-infra-qa blocked launch on D01/D02: both tools work in real browsers but render no output container the platform's real-use harness reads. Zero occurrences of the output-hook attributes in app/, components/, lib/, co (from run_6b1aa102-0ee-infra-qa)
- 2026-11-29 · Maker chose write_prd: Fix the internal contradiction that holds launch on frozen D18 (需求交付 s4 卡关时查任务攻略): the route table marks /missions/ and /missions/{slug}/ as build_phase post_la — why: The PRD is internally contradictory and the contradiction blocks launch: frozen done-criterion D18 (core step s4 "卡关时查任务攻略 → 找到该任务的逐步打法") holds launch, and PRD §2.1 item 6 explicitly declares /missions/ + /missions/{slug}/ the "首版最小集" (firs (from run_45cb044e-a2d-infra-qa)
- 2026-11-29 · 任务攻略页 /missions/ 和 /missions/{slug}/ 属于首版必建（需求交付 s4，冻结验收 D18）：清单里每个任务都要有带来源和核对日期的逐步打法页，并从清单的任务行链接过去；3 个任务数据点不足 30，{slug} 页按反垃圾规则先 noindex。进度追踪器导入框必须带真实示例文件（data-shipsite-example，站点自己的 14 项导出 schema，data-shipsite-example- — why: 首版 PRD 路由表曾把这两条路由排到 post_launch，与冻结的 D18 自相矛盾，质检 run_45cb044e-a2d-infra-qa 据此拦下上线；home.json FAQ 曾自己承认攻略不在首版，已随重规划删除。 (from run_45cb044e-a2d-infra-qa)

## Open issues
_(none yet)_

## Lessons
- 2026-12-01 · In-prose links need the shared underline rule in app/globals.css (.missions-sourced a, .prose-body a, .legal-body a, .contact-grid a, .not-covered-grid a, .lead a and the matching :hover block): accent #ff7a2e on cream a — why: run_d91e79e8-f1a: the /missions/ lead's new link to /100-completion/ relied on colour alone; adding .lead a to the existing in-prose rule (not a new style) cleared the axe probe. (from run_2ed4fa96-48c)
- 2026-12-01 · Internal cross-links between pages must live in the page's content copy (content/*.json, e.g. missions.json heroText): a link added only in the page component's JSX still failed add_page_link_missing; nav/footer/hero-CTA — why: run_d91e79e8-f1a: /missions/ → /100-completion/ passed the build check only after the sentence moved from MissionsIndexPage.tsx JSX into content/missions.json heroText; two checks had failed with the JSX version in place. (from run_2ed4fa96-48c)
- 2026-11-30 · Copy hrefs in content/*.json must point at routes that exist: cheat-codes.json's CTA pointed at /checklists/, which has no route (the checklists live on /). Check every href in newly written content against lib/site-conf — why: The copy agent wrote /checklists/ into the approved copy; rendering it as-is would have shipped a dead link on /cheat-codes/. (from run_d91e79e8-f1a)
- 2026-11-29 · Every example asset the site ships (data-shipsite-example with its credit element) must name an open licence in the credit text — CC0 for anything we wrote ourselves, e.g. "released under CC0" — not just a byline. — why: QA run_141aed3a-6af-infra-qa blocked launch twice on the progress tracker's example credit: it credited "the Gta6 map team" but named no CC0/CC BY/public-domain licence, failing the platform real-use-example step in both Chromium and WebKit. (from run_141aed3a-6af-infra-qa)
- 2026-11-29 · Every interactive tool surface must render its answer inside the platform's standard output hook — an element with data-tool-output, capability-output or data-jtbd-output — not just data-capability/data-operation. The re — why: QA run_6b1aa102-0ee-infra-qa blocked launch on D01/D02: the Leonida map and the progress tracker both worked end-to-end in real browsers but timed out the harness's run step because the served code had zero output-hook occurrences (components/native/LeonidaCar (from run_6b1aa102-0ee-infra-qa)
