#!/usr/bin/env node
// Cloud Agent（GUIなしのリモート実行環境）からDaily NewsパッケージをNotebookLMへ投入するラッパー。
// auth-mode=storage-stateでnotebooklm_web_upload.mjsを呼び出す。
import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const args = parseArgs(process.argv.slice(2));

if (args.help || args.h) {
  console.log(`使い方:
  node daily_news_upload_cloud.mjs --date 2026-07-06

Daily Newsパッケージ（learning-output/<date>-news）をauth-mode=storage-stateで
NotebookLMへ投入します。認証にはstorage-state（--storage-state-file または
環境変数 NOTEBOOKLM_STORAGE_STATE_JSON）を使用します。

オプション:
  --date YYYY-MM-DD         対象日付。既定: 今日の日付
  --output-dir DIR          出力ディレクトリを直接指定（--dateより優先）
  --notebook-title TITLE    ノート名。既定: "Daily News <date>"
  --storage-state-file PATH storage-state JSONファイルのパス
  --files A.md,B.md         アップロード対象ファイル。既定: 00_overview.md,01_bbc.md,02_aljazeera.md,03_sources.md
  その他のオプションは notebooklm_web_upload.mjs にそのまま引き継がれます。
`);
  process.exit(0);
}

const date = args.date || new Date().toISOString().slice(0, 10);
const outputDir = args["output-dir"] || `learning-output/${date}-news`;
const notebookTitle = args["notebook-title"] || `Daily News ${date}`;
const files = args.files || "00_overview.md,01_bbc.md,02_aljazeera.md,03_sources.md";

const passthroughKeys = new Set([
  "date", "output-dir", "notebook-title", "files", "help", "h",
]);
const passthroughArgs = [];
for (const [key, value] of Object.entries(args)) {
  if (passthroughKeys.has(key)) continue;
  passthroughArgs.push(`--${key}`, value === "true" ? "true" : value);
}

const uploadArgs = [
  path.join(__dirname, "notebooklm_web_upload.mjs"),
  "--output-dir", outputDir,
  "--notebook-title", notebookTitle,
  "--files", files,
  "--auth-mode", "storage-state",
  "--auto-continue", "true",
  "--close-browser", "true",
  "--headless", "true",
  ...passthroughArgs,
];

console.log(`Cloud投入を開始します: ${outputDir} (auth-mode=storage-state)`);
const child = spawn(process.execPath, uploadArgs, { stdio: "inherit" });
child.on("exit", (code) => {
  process.exitCode = code === null ? 1 : code;
});
child.on("error", (error) => {
  console.error(`notebooklm_web_upload.mjs の起動に失敗しました: ${error.message}`);
  process.exitCode = 1;
});

function parseArgs(argv) {
  const parsed = {};
  for (let index = 0; index < argv.length; index += 1) {
    const current = argv[index];
    if (!current.startsWith("--")) continue;
    const key = current.slice(2);
    const next = argv[index + 1];
    if (!next || next.startsWith("--")) {
      parsed[key] = "true";
    } else {
      parsed[key] = next;
      index += 1;
    }
  }
  return parsed;
}
