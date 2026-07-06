#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const args = parseArgs(process.argv.slice(2));
if (args.help || args.h) {
  console.log(`使い方:
  node notebooklm_export_session.mjs

ローカルPCの永続Playwrightプロファイル（.notebooklm-playwright-profile、NotebookLMログイン済み）を使って
NotebookLMのセッション（storage-state）をエクスポートし、Cloud Agentのauth-mode=storage-stateで
使えるJSONファイルを生成します。

オプション:
  --user-data-dir DIR       永続化するPlaywrightプロファイルのディレクトリ。既定: .notebooklm-playwright-profile
  --browser-channel CHANNEL 通常ブラウザのチャンネル。既定: auto。例: chrome, msedge
  --executable-path PATH    使用するChrome/Edge実行ファイルのパス
  --output-file PATH        書き出し先。既定: .secrets/notebooklm-storage-state.json
  --headless true           ブラウザをヘッドレスで実行
`);
  process.exit(0);
}

const defaultUserDataDir = path.resolve(".notebooklm-playwright-profile");
const userDataDir = path.resolve(args["user-data-dir"] || defaultUserDataDir);
const requestedBrowserChannel = args["browser-channel"] || args.channel || process.env.NOTEBOOKLM_BROWSER_CHANNEL || "auto";
const executablePath = args["executable-path"] ? path.resolve(args["executable-path"]) : "";
const headless = args.headless === "true";
const outputFile = path.resolve(args["output-file"] || path.join(".secrets", "notebooklm-storage-state.json"));

let browserContext;

try {
  const { chromium } = await import("playwright").catch(() => {
    throw new Error("Playwrightがインストールされていません。次を実行してください: npm install -D playwright && npx playwright install chrome");
  });

  browserContext = await launchPersistentContext(chromium);
  const page = browserContext.pages()[0] || await browserContext.newPage();

  console.log("NotebookLMへアクセスし、ログイン状態を確認しています...");
  await page.goto("https://notebooklm.google.com/", { waitUntil: "domcontentloaded", timeout: 60000 });

  const bodyText = await page.locator("body").innerText({ timeout: 5000 }).catch(() => "");
  const isRejected = /Couldn't sign you in|Couldn.t sign you in|This browser or app may not be secure|このブラウザまたはアプリは安全でない可能性があります|安全でないブラウザ/i.test(bodyText);
  if (isRejected) {
    throw new Error("Googleログインがブラウザを安全でないものとして拒否しました。通常のGoogle ChromeまたはMicrosoft Edgeで実行してください。");
  }

  if (await looksLikeLoginRequired(page)) {
    throw new Error([
      `プロファイル(${userDataDir})はNotebookLMに未ログインです。`,
      "通常のGoogle ChromeまたはMicrosoft Edgeでこのプロファイルを使い、先にNotebookLMへログインしてから再実行してください。",
      `例: npx playwright open --browser=chromium --user-data-dir="${userDataDir}" https://notebooklm.google.com/`,
    ].join("\n"));
  }

  const storageState = await browserContext.storageState();
  fs.mkdirSync(path.dirname(outputFile), { recursive: true });
  fs.writeFileSync(outputFile, JSON.stringify(storageState), "utf8");

  console.log(`\nセッションをエクスポートしました: ${outputFile}`);
  console.log("\n次の手順でCursor Automation Secretへ登録してください（docs/CLOUD-NOTEBOOKLM.md 参照）:");
  console.log("1. Cursorダッシュボード → Automations → 対象ワークフロー → Secrets");
  console.log("2. キー名 `NOTEBOOKLM_STORAGE_STATE_JSON` に、次のファイルの中身（1行のJSON文字列）を貼り付ける:");
  console.log(`   ${outputFile}`);
  console.log("\n⚠ このファイルにはログインCookieが含まれます。gitにコミットしないでください（.gitignore設定済み）。");

  await browserContext.close();
  browserContext = undefined;
} catch (error) {
  console.error(`\nセッションエクスポートに失敗しました: ${error instanceof Error ? error.message : String(error)}`);
  if (browserContext) {
    await browserContext.close().catch(() => {});
  }
  process.exitCode = 1;
}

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

async function looksLikeLoginRequired(page) {
  const url = page.url();
  if (/accounts\.google\.com|ServiceLogin|signin/i.test(url)) return true;

  const loginEntryPoints = [
    page.getByRole("button", { name: /sign in|ログイン/i }).first(),
    page.getByRole("link", { name: /sign in|ログイン/i }).first(),
    page.locator("input[type='email']").first(),
  ];

  for (const locator of loginEntryPoints) {
    if (await locator.count().catch(() => 0)) return true;
  }

  return false;
}

function normalizeBrowserChannels(value) {
  const normalized = String(value || "auto").trim().toLowerCase();
  const supportedChannels = [
    "chrome",
    "chrome-beta",
    "chrome-dev",
    "chrome-canary",
    "msedge",
    "msedge-beta",
    "msedge-dev",
    "msedge-canary",
  ];

  if (normalized === "auto") return ["chrome", "msedge"];
  if (supportedChannels.includes(normalized)) return [normalized];
  throw new Error(`未対応のbrowser channelです: ${value}`);
}

async function launchPersistentContext(chromium) {
  const baseOptions = {
    headless,
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
  };

  if (executablePath) {
    if (!fs.existsSync(executablePath)) {
      throw new Error(`指定されたブラウザ実行ファイルが見つかりません: ${executablePath}`);
    }
    return chromium.launchPersistentContext(userDataDir, { ...baseOptions, executablePath });
  }

  const channels = normalizeBrowserChannels(requestedBrowserChannel);
  const requestedChannelIsAuto = String(requestedBrowserChannel || "auto").trim().toLowerCase() === "auto";
  const launchErrors = [];

  for (const channel of channels) {
    try {
      return await chromium.launchPersistentContext(userDataDir, { ...baseOptions, channel });
    } catch (error) {
      launchErrors.push(`${channel}: ${error instanceof Error ? error.message : String(error)}`);
      if (!requestedChannelIsAuto) break;
    }
  }

  throw new Error([
    "通常のGoogle ChromeまたはMicrosoft Edgeを起動できませんでした。",
    "Chrome/Edgeをインストールして再実行するか、`--executable-path` でブラウザ実行ファイルを指定してください。",
    "",
    "起動エラー:",
    ...launchErrors.map((item) => `- ${item}`),
  ].join("\n"));
}
