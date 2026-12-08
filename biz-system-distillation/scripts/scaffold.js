#!/usr/bin/env node
/**
 * scaffold.js — 生成 distilled/ 目录骨架与待填写文件
 *
 * 模板正文来自 references/templates/*.md；`<!-- guidance -->` 之后的填写说明
 * 只给人和模型看，不会写进目标文件（避免污染 AI 要读的成品文档）。
 *
 * 用法:
 *   node scaffold.js <targetDir> [--system "系统名"]              基础骨架（7 个固定文件）
 *   node scaffold.js <targetDir> --domain <slug...>              domain/<slug>.md
 *   node scaffold.js <targetDir> --api <域>/<用例>...            api/<域>/<用例>.md
 *   node scaffold.js <targetDir> --table <表名...>               reference/schema/<表名>.md
 *   node scaffold.js --list                                     列出可用模板
 *   通用开关: --force 覆盖已存在文件 | --dry-run 只打印不写
 */

'use strict';

const fs = require('fs');
const path = require('path');

const TEMPLATE_DIR = path.join(__dirname, '..', 'references', 'templates');
const GUIDANCE_MARKER = '<!-- guidance -->';

const BASE_FILES = [
  { tpl: 'tpl-README.md', out: 'README.md' },
  { tpl: 'tpl-00-overview.md', out: '00-overview.md' },
  { tpl: 'tpl-01-glossary.md', out: '01-glossary.md' },
  { tpl: 'tpl-domain-index.md', out: 'domain/_index.md' },
  { tpl: 'tpl-api-index.md', out: 'api/_index.md' },
  { tpl: 'tpl-enums.md', out: 'reference/enums.md' },
  { tpl: 'tpl-error-codes.md', out: 'reference/error-codes.md' },
  { tpl: 'tpl-model-code-conflicts.md', out: 'reference/model-code-conflicts.md' },
  { tpl: 'tpl-requirements-index.md', out: 'requirements/_index.md' },
];

const EMPTY_DIRS = ['domain', 'api', 'reference', 'reference/schema', 'requirements'];

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function usage() {
  console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0].replace(/^\/\*\*?/, '').replace(/^ \* ?/gm, ''));
}

function listTemplates() {
  const files = fs.readdirSync(TEMPLATE_DIR).filter((f) => f.endsWith('.md')).sort();
  console.log('可用模板（references/templates/）:\n');
  for (const f of files) {
    const mapped = BASE_FILES.find((b) => b.tpl === f);
    const use = mapped
      ? `→ ${mapped.out}`
      : f === 'tpl-domain-object.md' ? '→ domain/<对象>.md  (--domain)'
      : f === 'tpl-api-usecase.md' ? '→ api/<域>/<用例>.md  (--api)'
      : f === 'tpl-schema-table.md' ? '→ reference/schema/<表>.md  (--table)'
      : '(未映射)';
    console.log(`  ${f.padEnd(30)} ${use}`);
  }
}

function readTemplate(tplName) {
  const p = path.join(TEMPLATE_DIR, tplName);
  if (!fs.existsSync(p)) {
    console.error(`✗ 找不到模板: ${p}`);
    process.exit(1);
  }
  const raw = fs.readFileSync(p, 'utf8');
  const cut = raw.indexOf(GUIDANCE_MARKER);
  const body = (cut === -1 ? raw : raw.slice(0, cut)).replace(/\s+$/, '\n');
  return body;
}

function writeOut(targetDir, relPath, tplName, opts, created, skipped) {
  const abs = path.join(targetDir, relPath);
  if (fs.existsSync(abs) && !opts.force) {
    skipped.push(relPath);
    return;
  }
  let body = readTemplate(tplName);
  if (opts.system) body = body.split('<系统名>').join(opts.system);
  // 提醒行写成自包含的：不能把技能目录的路径留进交付物（产物里会出现悬空引用）
  const banner = `<!-- ⬇ 待填写：替换全部 <占位符>，完成后删除本行 -->\n\n`;
  if (!opts.dryRun) {
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, banner + body, 'utf8');
  }
  created.push(relPath);
}

function parseArgs(argv) {
  const opts = { targetDir: null, system: null, force: false, dryRun: false, list: false, domains: [], apis: [], tables: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    switch (a) {
      case '--list': opts.list = true; break;
      case '-h': case '--help': usage(); process.exit(0); break;
      case '--force': opts.force = true; break;
      case '--dry-run': opts.dryRun = true; break;
      case '--system': opts.system = next(); break;
      case '--domain': while (argv[i + 1] && !argv[i + 1].startsWith('--')) opts.domains.push(next()); break;
      case '--api': while (argv[i + 1] && !argv[i + 1].startsWith('--')) opts.apis.push(next()); break;
      case '--table': while (argv[i + 1] && !argv[i + 1].startsWith('--')) opts.tables.push(next()); break;
      default:
        if (a.startsWith('-')) { console.error(`✗ 未知参数: ${a}`); process.exit(1); }
        opts.targetDir = a;
    }
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.list) return listTemplates();
  if (!opts.targetDir) { usage(); process.exit(1); }

  // 文件名规范：小写 kebab-case（与 SKILL.md 的命名约定一致，早失败好过生成一堆非法名）
  // --api 传的是 `<域>/<用例>`，按段分别校验
  const bad = [
    ...opts.domains.map((d) => ['--domain', d]),
    ...opts.apis.map((p) => ['--api', p]),
    ...opts.tables.map((t) => ['--table', t]),
  ].filter(([, v]) => v.split('/').some((seg) => !KEBAB.test(seg)));
  if (bad.length) {
    console.error('✗ 以下名字不是小写 kebab-case，请先改名:\n' + bad.map(([f, v]) => `    ${f} ${v}`).join('\n'));
    process.exit(1);
  }

  const created = [];
  const skipped = [];

  if (!opts.dryRun) {
    for (const d of EMPTY_DIRS) fs.mkdirSync(path.join(opts.targetDir, d), { recursive: true });
  }

  // 基础骨架始终幂等生成（已存在的跳过），这样一条命令带上任意细节参数
  // 也能得到完整目录，而不是只有 detail 文件的残缺结构
  for (const f of BASE_FILES) writeOut(opts.targetDir, f.out, f.tpl, opts, created, skipped);
  for (const slug of opts.domains) writeOut(opts.targetDir, path.join('domain', `${slug}.md`), 'tpl-domain-object.md', opts, created, skipped);
  for (const p of opts.apis) writeOut(opts.targetDir, path.join('api', ...p.split('/')) + '.md', 'tpl-api-usecase.md', opts, created, skipped);
  for (const t of opts.tables) writeOut(opts.targetDir, path.join('reference', 'schema', `${t}.md`), 'tpl-schema-table.md', opts, created, skipped);

  const verb = opts.dryRun ? '[dry-run] 将生成' : '已生成';
  console.log(`${verb} ${created.length} 个文件于 ${opts.targetDir}/:`);
  for (const f of created) console.log(`  + ${f}`);
  if (skipped.length) console.log(`\n跳过 ${skipped.length} 个已存在文件（要覆盖加 --force）:\n  · ${skipped.join('\n  · ')}`);
  if (created.length) console.log('\n下一步：读 references/templates/<对应模板> 里的填写说明，逐个替换 <占位符>。');
}

main();
