// Мини-скрипт: открывает страницу в headless Chrome через CDP и находит
// элементы, которые шире окна. Нужен только для отладки вёрстки.
const { spawn } = require("child_process");
const http = require("http");

const CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const url = process.argv[2] || "http://localhost:3111/uk/";
const width = Number(process.argv[3] || 375);
const height = Number(process.argv[4] || 812);

const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--remote-debugging-port=9333",
  "--user-data-dir=" + require("path").join(__dirname, "profile"),
  "--window-size=" + width + "," + height,
  "about:blank",
]);

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getJson(path) {
  return new Promise((resolve, reject) => {
    http.get({ host: "127.0.0.1", port: 9333, path }, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => {
        try {
          resolve(JSON.parse(data));
        } catch (error) {
          reject(error);
        }
      });
    }).on("error", reject);
  });
}

async function main() {
  let target;
  for (let i = 0; i < 40; i += 1) {
    try {
      const list = await getJson("/json/list");
      target = list.find((item) => item.type === "page");
      if (target) break;
    } catch (error) {
      // Chrome ещё не поднялся.
    }
    await wait(200);
  }
  if (!target) throw new Error("no target");
  const WebSocket = require("ws");
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve) => socket.on("open", resolve));
  let id = 0;
  const pending = new Map();
  socket.on("message", (raw) => {
    const message = JSON.parse(raw.toString());
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message.result);
      pending.delete(message.id);
    }
  });
  function send(method, params) {
    id += 1;
    const messageId = id;
    socket.send(JSON.stringify({ id: messageId, method, params }));
    return new Promise((resolve) => pending.set(messageId, resolve));
  }
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 500,
  });
  await send("Page.navigate", { url });
  await wait(6000);
  const expression = process.env.EXPR || `(() => {
    const docWidth = document.documentElement.clientWidth;
    const rows = [];
    document.querySelectorAll("body *").forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.right > docWidth + 1 && rect.width > 0) {
        rows.push({ tag: el.tagName, cls: (el.className && el.className.toString().slice(0, 90)) || "", right: Math.round(rect.right), width: Math.round(rect.width) });
      }
    });
    return JSON.stringify({ docWidth, scrollWidth: document.documentElement.scrollWidth, count: rows.length, rows: rows.slice(0, 25) }, null, 1);
  })()`;
  const result = await send("Runtime.evaluate", { expression, returnByValue: true });
  console.log(result.result.value);
  if (process.env.SHOT) {
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    require("fs").writeFileSync(process.env.SHOT, Buffer.from(shot.data, "base64"));
    const full = await send("Page.getLayoutMetrics", {});
    const contentHeight = Math.ceil(full.cssContentSize.height);
    await send("Emulation.setDeviceMetricsOverride", { width, height: Math.min(contentHeight, 12000), deviceScaleFactor: 1, mobile: width < 500 });
    await wait(600);
    const tall = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    require("fs").writeFileSync(process.env.SHOT.replace(/\.png$/, "-full.png"), Buffer.from(tall.data, "base64"));
  }
  socket.close();
  chrome.kill();
}

main().catch((error) => {
  console.error(error);
  chrome.kill();
  process.exit(1);
});
