const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with:", deployer.address);

  const Token = await hre.ethers.getContractFactory("BiergartenToken");
  const token = await Token.deploy("Muenchner Biergarten eG", hre.ethers.parseEther("1000000"));
  await token.waitForDeployment();

  const Governor = await hre.ethers.getContractFactory("BiergartenGovernor");
  const governor = await Governor.deploy(await token.getAddress());
  await governor.waitForDeployment();

  const deployment = {
    cooperativeName: "Muenchner Biergarten eG",
    token: await token.getAddress(),
    governor: await governor.getAddress(),
  };

  const json = JSON.stringify(deployment, null, 2);
  fs.mkdirSync(path.join("web", "public"), { recursive: true });
  fs.writeFileSync(path.join("web", "public", "deployment.json"), json);
  console.log(json);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
