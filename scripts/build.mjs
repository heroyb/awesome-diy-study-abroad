#!/usr/bin/env node
/**
 * 由 data/ 生成 README.md 与 site/（GitHub Pages）。零依赖，仅用 Node 内置模块。
 * 用法：node scripts/build.mjs          生成
 *       node scripts/build.mjs --check  只校验生成结果与仓库内容一致（CI 用）
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const CHECK = process.argv.includes('--check');

const facts = JSON.parse(fs.readFileSync(path.join(DATA, 'facts.json'), 'utf8'));
const countries = JSON.parse(fs.readFileSync(path.join(DATA, 'countries.json'), 'utf8'));
const scholarships = JSON.parse(fs.readFileSync(path.join(DATA, 'scholarships.json'), 'utf8'));
const programs = parseCsv(fs.readFileSync(path.join(DATA, 'programs.csv'), 'utf8').replace(/^\uFEFF/, ''));

const m = facts.metrics;
const syncedDate = facts.synced_at.slice(0, 10);
const utm = (url, campaign) => `${url}${url.includes('?') ? '&' : '?'}utm_source=github&utm_medium=awesome&utm_campaign=${campaign}`;

function parseCsv(text) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [header, ...body] = rows;
  return body.filter((r) => r.length === header.length).map((r) => Object.fromEntries(header.map((h, i) => [h, r[i]])));
}

const cell = (s) => String(s ?? '').replace(/\|/g, '／').replace(/\n/g, ' ');

// ---------- 计算型清单 ----------
const qs100Ielts = programs
  .filter((p) => p.qs_rank && Number(p.qs_rank) <= 100 && p.ielts_min && Number(p.ielts_min) <= 6.5)
  .sort((a, b) => Number(a.qs_rank) - Number(b.qs_rank) || Number(a.ielts_min) - Number(b.ielts_min));
const qs100Schools = new Map();
for (const p of qs100Ielts) if (!qs100Schools.has(p.school_name_zh)) qs100Schools.set(p.school_name_zh, p);

const lowBudget = programs.filter((p) => p.estimated_annual_cny && Number(p.estimated_annual_cny) <= 80000);
const autoSch = scholarships.filter((s) => s.apply_mode === '随网申自动评定');
const noSponsor = countries.filter((c) => !c.employer_sponsor_initially);

// ---------- README ----------
const readme = `<!-- 本文件由 scripts/build.mjs 自动生成，请修改 data/ 后运行 node scripts/build.mjs -->
# Awesome DIY Study Abroad · 出国留学 DIY 省钱攻略与免费工具清单

[![Data synced](https://img.shields.io/badge/data_synced-${syncedDate.replace(/-/g, '--')}-blue)](data/)
[![Countries](https://img.shields.io/badge/destinations-${m.countries}-success)](#23-国留学花费与毕业工签对比)
[![Scholarships](https://img.shields.io/badge/official_scholarships-${m.official_scholarships}-purple)](#40-项官方与高校奖学金)
[![License: CC BY 4.0](https://img.shields.io/badge/data-CC_BY_4.0-lightgrey)](LICENSE)

一份给 **自己 DIY 申请留学、想省下中介费** 的同学准备的开放清单：23 国真实花费、${m.official_scholarships} 项官方奖学金、雅思 6.5 可申的 QS 前 100 项目，以及一批**免登录即可使用**的免费工具。所有条目附官方出处，数据可直接下载复用（JSON / CSV）。

> 在线检索与工具主站：**[abroadsail.com](${utm(facts.site_url + '/', 'readme_top')})** · 中国内地网络直连 · 数据同步于 ${syncedDate}
>
> 平台不设顾问、不代填、不代交、不承诺录取结果。所有学费、语言门槛、截止日期与签证政策以学校及各国官方最新公告为准。

## 目录
- [5 个免登录 DIY 工具](#5-个免登录-diy-工具)
- [6 个省时选校专题](#6-个省时选校专题)
- [23 国留学花费与毕业工签对比](#23-国留学花费与毕业工签对比)
- [${autoSch.length} 项随网申自动评定的奖学金](#${autoSch.length}-项随网申自动评定的奖学金)
- [雅思 ≤ 6.5 可申的 QS 前 100 院校](#雅思--65-可申的-qs-前-100-院校)
- [40 项官方与高校奖学金](#40-项官方与高校奖学金)
- [下载数据](#下载数据)
- [求补充院校 / 报告错误](#求补充院校--报告错误)

## 5 个免登录 DIY 工具

| 工具 | 帮你省什么 | 入口 |
|---|---|---|
| 23 国留学总费用预算模拟器 | 不用自己查汇率搭 Excel：学费 + 生活费 − 奖学金 − 兼职，一键导出 PNG 预算单 | [打开](${utm(facts.key_urls.tool_budget, 'tool_budget')}) |
| 5 种公式 GPA 换算器 | 百分制一次换算标准 4.0 / 北大 4.0 / 德国巴伐利亚 / 英国学位等级 / 澳洲 7 分制 | [打开](${utm(facts.key_urls.tool_gpa, 'tool_gpa')}) |
| 多国联申倒推时间轴 | 自动标出德国 APS、英港新首轮、签证资金存款期，导出 \`.ics\` 进手机日历 | [打开](${utm(facts.key_urls.tool_timeline, 'tool_timeline')}) |
| 23 国毕业工签对比 | 一键筛出 ${noSponsor.length} 个初期免雇主担保的国家/地区，附移民局官网 | [打开](${utm(facts.key_urls.tool_psw, 'tool_psw')}) |
| 申请邮件与文书模板 | 推荐信邀请、博士套磁信、招生办问询、学术 CV 骨架，复制即用 | [打开](${utm(facts.key_urls.tool_templates, 'tool_templates')}) |

另有 **中留服 ${m.cscse_full_registry_schools.toLocaleString('en-US')} 所认证院校名单检索**：[abroadsail.com/registry](${utm(facts.key_urls.registry, 'registry')})（命中名单仅作院校资质参考，最终认证以留服中心个案审核为准）。

## 6 个省时选校专题

| 专题 | 说明 | 入口 |
|---|---|---|
| 欧洲免学费 / 超低学费英授硕士 | 德、瑞、法、意、西等公立高校，年学费约 4.5 万人民币以内 | [查看](${utm(facts.key_urls.collection_tuition_free_europe, 'col_eu_free')}) |
| 年学费 8 万以内项目 | 本仓库数据中共 ${lowBudget.length} 个项目估算年学费 ≤ ¥80,000 | [查看](${utm(facts.key_urls.collection_budget_under_150k, 'col_budget')}) |
| 雅思 ≤ 6.5 可申 QS 前 100 | ${qs100Schools.size} 所院校、${qs100Ielts.length} 个项目达到官方最低语言线 | [查看](${utm(facts.key_urls.collection_ielts_6_5_qs100, 'col_ielts65')}) |
| 一年制授课型硕士 | 英 / 港 / 新 / 爱 / 荷，省一年时间与生活费 | [查看](${utm(facts.key_urls.collection_one_year_masters, 'col_1yr')}) |
| 欧亚全英文授课项目 | 日韩、欧陆、东南亚，不必先学小语种 | [查看](${utm(facts.key_urls.collection_english_taught_asia_eu, 'col_en_taught')}) |
| 博士项目与全额资助通道 | RA/TA、北欧荷兰带薪博士、新西兰本国同价博士 | [查看](${utm(facts.key_urls.collection_phd_funded_tracks, 'col_phd')}) |

## 23 国留学花费与毕业工签对比

| 国家/地区 | 区域 | 常见年学费参考 | 常见年生活费 | 本/硕毕业工签 | 初期雇主担保 |
|---|---|---|---|---|---|
${countries.map((c) => `| ${cell(c.name_zh)} | ${cell(c.region)} | ${cell(c.tuition_ref_cny)} | ${cell(c.living_ref_cny)} | ${cell(c.post_study_work)} | ${c.employer_sponsor_initially ? '需要' : '不需要'} |`).join('\n')}

> 金额为人民币粗略参考区间，按站内汇率折算；实际费用随专业、城市与汇率变化。精确测算请用 [预算模拟器](${utm(facts.key_urls.tool_budget, 'table_countries')})。

## ${autoSch.length} 项随网申自动评定的奖学金

递交专业申请即自动进入评审，不用另外填奖学金表——DIY 最容易漏掉的一类省钱机会。

| 地区 | 奖学金 | 资助等级 | 常规截止窗口 | 资助内容 |
|---|---|---|---|---|
${autoSch.map((s) => `| ${cell(s.region)} | ${cell(s.name_zh)} | ${cell(s.coverage)} | ${cell(s.typical_deadline)} | ${cell(s.summary)} |`).join('\n')}

## 雅思 ≤ 6.5 可申的 QS 前 100 院校

每所院校列出一个代表项目（按 QS 排名）。完整 ${qs100Ielts.length} 个项目见 [data/programs.csv](data/programs.csv) 或 [在线专题](${utm(facts.key_urls.collection_ielts_6_5_qs100, 'table_ielts65')})。

| QS | 院校 | 代表项目 | 学位 | 雅思最低总分 | 详情 |
|---|---|---|---|---|---|
${[...qs100Schools.values()].map((p) => `| ${p.qs_rank} | ${cell(p.school_name_zh)} | ${cell(p.program_name_zh)} | ${p.degree_level} | ${p.ielts_min} | [官网](${p.source_url || p.program_url}) · [汇总](${utm(p.program_url, 'table_ielts65_row')}) |`).join('\n')}

> 达到官方最低总分不代表满足单项小分或专业背景要求，申请前请点「官网」核对当年细则。

## 40 项官方与高校奖学金

| 地区 | 奖学金 | 资助等级 | 申请方式 | 学历 | 常规截止窗口 |
|---|---|---|---|---|---|
${scholarships.map((s) => `| ${cell(s.region)} | ${cell(s.name_zh)} | ${cell(s.coverage)} | ${cell(s.apply_mode)} | ${s.degrees.join(', ')} | ${cell(s.typical_deadline)} |`).join('\n')}

完整资助说明与官方入口：[abroadsail.com/scholarships](${utm(facts.key_urls.scholarships, 'table_sch')})

## 下载数据

| 文件 | 内容 |
|---|---|
| [data/countries.json](data/countries.json) | 23 国学费、生活费、毕业工签、雇主担保 |
| [data/scholarships.json](data/scholarships.json) | 40 项奖学金：资助等级、申请方式、截止窗口 |
| [data/programs.csv](data/programs.csv) | ${programs.length} 个专业：学费、GPA / 雅思 / 托福门槛、官网链接、核对日期（UTF-8 BOM，Excel / WPS 直接打开） |
| [data/facts.json](data/facts.json) | 覆盖规模与公开入口 |

数据以 [CC BY 4.0](LICENSE) 授权，引用请注明来源 AbroadSail（abroadsail.com）。

## 求补充院校 / 报告错误

- 想看的院校或专业还没收录：[提交补充请求](../../issues/new?template=school-request.yml)
- 发现学费、门槛或链接有误：[提交数据纠错](../../issues/new?template=data-correction.yml)
- 不方便用 GitHub：发邮件到 hello@abroadsail.com

本仓库每周自动巡检全部官网链接，失效链接会自动开 issue 跟进。

---

<sub>本清单信息仅供 DIY 申请参考。AbroadSail 不设顾问、不代填、不代交、不承诺录取结果；所有要求以学校官网最新公告为准。</sub>
`;

// ---------- GitHub Pages 站点 ----------
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const jsonLd = {
  '@context': 'https://schema.org',
  '@type': 'Dataset',
  name: 'Awesome DIY Study Abroad · 23 国留学花费、奖学金与语言门槛开放数据',
  description: `23 国留学学费与生活费参考、${scholarships.length} 项官方与高校奖学金、${programs.length} 个专业的学费与语言门槛，附官方链接。`,
  url: facts.site_url,
  license: 'https://creativecommons.org/licenses/by/4.0/',
  dateModified: syncedDate,
  creator: { '@type': 'Organization', name: 'AbroadSail', url: facts.site_url, email: 'hello@abroadsail.com' },
  distribution: [
    { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: 'data/countries.json' },
    { '@type': 'DataDownload', encodingFormat: 'application/json', contentUrl: 'data/scholarships.json' },
    { '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: 'data/programs.csv' },
  ],
};
const site = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>出国留学 DIY 省钱攻略：23 国花费、${scholarships.length} 项奖学金与免费工具清单</title>
<meta name="description" content="自己 DIY 申请留学的开放清单：23 国学费与生活费参考、毕业工签对比、${autoSch.length} 项随网申自动评定奖学金、雅思 6.5 可申 QS 前 100 项目，数据可下载。">
<link rel="canonical" href="${esc(facts.site_url)}/">
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<style>
body{font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;max-width:980px;margin:0 auto;padding:24px;color:#0f172a;line-height:1.65}
h1{font-size:28px}h2{margin-top:36px;border-bottom:2px solid #10b981;padding-bottom:6px}
table{border-collapse:collapse;width:100%;font-size:14px;display:block;overflow-x:auto}
th,td{border:1px solid #e2e8f0;padding:6px 10px;text-align:left;vertical-align:top}th{background:#f1f5f9}
a{color:#0f766e}.note{background:#f8fafc;border-left:4px solid #94a3b8;padding:10px 14px;font-size:14px;color:#475569}
.cta{display:inline-block;background:#10b981;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:700}
</style>
</head>
<body>
<h1>出国留学 DIY 省钱攻略与免费工具清单</h1>
<p>23 国真实花费、${scholarships.length} 项官方奖学金、雅思 6.5 可申的 QS 前 100 项目。数据同步于 ${esc(syncedDate)}，可<a href="data/programs.csv">下载 CSV</a>复用。</p>
<p><a class="cta" href="${esc(utm(facts.site_url + '/', 'pages_cta'))}">打开 AbroadSail 免费工具</a></p>
<p class="note">平台不设顾问、不代填、不代交、不承诺录取结果。所有要求以学校官网最新公告为准。</p>
<h2>23 国留学花费与毕业工签</h2>
<table><thead><tr><th>国家/地区</th><th>年学费参考</th><th>年生活费</th><th>本/硕毕业工签</th><th>初期雇主担保</th></tr></thead><tbody>
${countries.map((c) => `<tr><td>${esc(c.name_zh)}</td><td>${esc(c.tuition_ref_cny)}</td><td>${esc(c.living_ref_cny)}</td><td>${esc(c.post_study_work)}</td><td>${c.employer_sponsor_initially ? '需要' : '不需要'}</td></tr>`).join('\n')}
</tbody></table>
<h2>${autoSch.length} 项随网申自动评定的奖学金</h2>
<table><thead><tr><th>地区</th><th>奖学金</th><th>截止窗口</th><th>资助内容</th></tr></thead><tbody>
${autoSch.map((s) => `<tr><td>${esc(s.region)}</td><td>${esc(s.name_zh)}</td><td>${esc(s.typical_deadline)}</td><td>${esc(s.summary)}</td></tr>`).join('\n')}
</tbody></table>
<h2>雅思 ≤ 6.5 可申的 QS 前 100 院校（${qs100Schools.size} 所）</h2>
<table><thead><tr><th>QS</th><th>院校</th><th>代表项目</th><th>雅思</th></tr></thead><tbody>
${[...qs100Schools.values()].map((p) => `<tr><td>${esc(p.qs_rank)}</td><td>${esc(p.school_name_zh)}</td><td><a href="${esc(p.source_url || p.program_url)}">${esc(p.program_name_zh)}</a></td><td>${esc(p.ielts_min)}</td></tr>`).join('\n')}
</tbody></table>
<h2>反馈</h2>
<p>求补充院校或报告错误：在 GitHub 仓库提交 issue，或发邮件到 hello@abroadsail.com。</p>
</body>
</html>
`;

// ---------- 写入 / 校验 ----------
const outputs = [
  ['README.md', readme],
  ['site/index.html', site],
];
let drift = false;
for (const [rel, content] of outputs) {
  const p = path.join(ROOT, rel);
  if (CHECK) {
    if (rel.startsWith('site/')) continue; // site/ 由 Pages 工作流现场生成，不入库
    const cur = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
    if (cur !== content) { console.error(`✗ ${rel} 与 data/ 不一致，请运行 node scripts/build.mjs`); drift = true; }
  } else {
    fs.mkdirSync(path.dirname(p), { recursive: true });
    fs.writeFileSync(p, content);
  }
}
if (!CHECK) {
  fs.mkdirSync(path.join(ROOT, 'site/data'), { recursive: true });
  for (const f of fs.readdirSync(DATA)) fs.copyFileSync(path.join(DATA, f), path.join(ROOT, 'site/data', f));
  console.log(`✅ README.md + site/ 已生成（${countries.length} 国 / ${scholarships.length} 奖学金 / ${programs.length} 专业 / QS100·雅思≤6.5: ${qs100Schools.size} 校 ${qs100Ielts.length} 项）`);
}
if (drift) process.exit(1);
