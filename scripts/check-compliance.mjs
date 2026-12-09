#!/usr/bin/env node
/**
 * 发布前风控扫描：禁用词、非品牌邮箱、疑似密钥。CI 必跑，命中即失败。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BANNED = ['保录取', '包过', '稳进', '百分百', '冲刺', '保底', '录取概率', '已核验', '取证', '无需注册', '不用先注册', '不采集手机号', '翻墙'];
const ALLOWED_EMAILS = new Set(['hello@abroadsail.com']);
const SECRET_PATTERNS = [/ghp_[A-Za-z0-9]{20,}/, /github_pat_[A-Za-z0-9_]{20,}/, /sk-[A-Za-z0-9]{20,}/, /eyJhbGciOi[A-Za-z0-9._-]{40,}/, /SUPABASE_SERVICE_ROLE/i];
const SKIP_DIRS = new Set(['.git', 'node_modules', 'site']);
const SELF = path.relative(ROOT, fileURLToPath(import.meta.url));

const problems = [];
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!/\.(md|json|csv|ya?ml|mjs|html|txt)$/.test(e.name)) continue;
    const rel = path.relative(ROOT, p);
    if (rel === SELF) continue;
    const text = fs.readFileSync(p, 'utf8');
    for (const w of BANNED) if (text.includes(w)) problems.push(`${rel}: 禁用词「${w}」`);
    for (const em of text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) || []) {
      if (!ALLOWED_EMAILS.has(em.toLowerCase()) && !em.endsWith('@users.noreply.github.com')) problems.push(`${rel}: 非品牌邮箱 ${em}`);
    }
    for (const re of SECRET_PATTERNS) if (re.test(text)) problems.push(`${rel}: 疑似密钥 ${re}`);
  }
}
walk(ROOT);
if (problems.length) {
  console.error(`✗ 风控扫描未通过（${problems.length} 处）：\n` + problems.map((p) => '  - ' + p).join('\n'));
  process.exit(1);
}
console.log('✅ 风控扫描通过：无禁用词、无非品牌邮箱、无疑似密钥');
