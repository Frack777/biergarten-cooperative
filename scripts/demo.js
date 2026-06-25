#!/usr/bin/env node
const { spawn } = require("child_process");
const http = require("http");

const root = __dirname.replace(/\/scripts$/, "");
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function run(cmd, args, opts = {}) {
  return spawn(cmd, args, { cwd: root, stdio: "inherit", shell: true, ...opts });
}

async function waitForRpc(max = 30) {
  for (let i = 0; i < max; i++) {
    try {
      await new Promise((resolve, reject) => {
        const req = http.request(
          { hostname: "127.0.0.1", port: 8545, method: "POST", headers: { "Content-Type": "application/json" } },
          (res) => (res.statusCode === 200 ? resolve() : reject())
        );
        req.on("error", reject);
        req.write(JSON.stringify({ jsonrpc: "2.0", method: "eth_chainId", params: [], id: 1 }));
        req.end();
      });
      return;
    } catch {
      await sleep(1000);
    }
  }
  throw new Error("Hardhat node did not start");
}

async function main() {
  console.log("\n🍺 Biergarten Hackathon Demo\n");
  console.log("1/3 Starting local blockchain…");
  const node = run("npx", ["hardhat", "node"]);

  await waitForRpc();
  console.log("2/3 Deploying contracts…");
  const deploy = run("npx", ["hardhat", "run", "scripts/deploy.js", "--network", "localhost"]);
  await new Promise((resolve, reject) => deploy.on("close", (c) => (c === 0 ? resolve() : reject())));

  console.log("3/3 Starting web app → http://localhost:3000\n");
  console.log("MetaMask: localhost:8545 · Chain 31337\n");
  const web = run("npm", ["run", "dev"], { cwd: `${root}/web` });

  const stop = () => {
    node.kill();
    web.kill();
    process.exit();
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
