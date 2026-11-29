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
- 2026-11-29 · Maker chose write_prd: Fix the internal contradiction that holds launch on frozen D18 (需求交付 s4 卡关时查任务攻略): the route table marks /missions/ and /missions/{slug}/ as build_phase post_la — why: The PRD is internally contradictory and the contradiction blocks launch: frozen done-criterion D18 (core step s4 "卡关时查任务攻略 → 找到该任务的逐步打法") holds launch, and PRD §2.1 item 6 explicitly declares /missions/ + /missions/{slug}/ the "首版最小集" (firs (from run_45cb044e-a2d-infra-qa)
- 2026-11-29 · 任务攻略页 /missions/ 和 /missions/{slug}/ 属于首版必建（需求交付 s4，冻结验收 D18）：清单里每个任务都要有带来源和核对日期的逐步打法页，并从清单的任务行链接过去；3 个任务数据点不足 30，{slug} 页按反垃圾规则先 noindex。进度追踪器导入框必须带真实示例文件（data-shipsite-example，站点自己的 14 项导出 schema，data-shipsite-example- — why: 首版 PRD 路由表曾把这两条路由排到 post_launch，与冻结的 D18 自相矛盾，质检 run_45cb044e-a2d-infra-qa 据此拦下上线；home.json FAQ 曾自己承认攻略不在首版，已随重规划删除。 (from run_45cb044e-a2d-infra-qa)

## Open issues
_(none yet)_

## Lessons
_(none yet)_
