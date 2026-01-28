const { spawn } = require("node:child_process");
const readline = require("node:readline");

const commands = [
  { name: "server", cmd: "npm", args: ["--prefix", "server", "run", "dev"] },
  { name: "web", cmd: "npm", args: ["--prefix", "web", "run", "dev"] }
];

let children = [];

function startAll() {
  children = commands.map(({ name, cmd, args }) => {
    const child = spawn(cmd, args, { stdio: "inherit", shell: false });
    child.on("exit", (code, signal) => {
      if (signal) return;
      if (code !== 0) {
        console.log(`[dev] ${name} exited with code ${code}`);
      }
    });
    return child;
  });
}

function stopAll() {
  for (const child of children) {
    if (!child || child.killed) continue;
    child.kill("SIGINT");
  }
  children = [];
}

function restartAll() {
  console.log("[dev] Restarting...");
  stopAll();
  startAll();
}

function setupKeypress() {
  if (!process.stdin.isTTY) return;
  readline.emitKeypressEvents(process.stdin);
  process.stdin.setRawMode(true);
  process.stdin.on("keypress", (_str, key) => {
    if (key?.name === "r") {
      restartAll();
      return;
    }
    if (key?.sequence === "\u0003") {
      stopAll();
      process.exit(0);
    }
  });
  console.log("[dev] Press R to restart both servers. Ctrl+C to quit.");
}

process.on("SIGINT", () => {
  stopAll();
  process.exit(0);
});

process.on("SIGTERM", () => {
  stopAll();
  process.exit(0);
});

startAll();
setupKeypress();
