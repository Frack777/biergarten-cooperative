const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying Biergarten Cooperative with account:", deployer.address);

  const cooperativeName = "Muenchner Biergarten eG";
  const maxSupply = hre.ethers.parseEther("1000000"); // 1M tokens max
  const maxFoundingMembers = 100;

  // 1. Deploy governance token
  const Token = await hre.ethers.getContractFactory("BiergartenToken");
  const token = await Token.deploy(cooperativeName, maxSupply);
  await token.waitForDeployment();
  const tokenAddress = await token.getAddress();
  console.log("BiergartenToken deployed to:", tokenAddress);

  // 2. Deploy founding member NFT
  const NFT = await hre.ethers.getContractFactory("BiergartenNFT");
  const nft = await NFT.deploy(
    "Muenchner Biergarten Pass",
    "MBGP",
    maxFoundingMembers,
    "https://api.biergarten.local/metadata/"
  );
  await nft.waitForDeployment();
  const nftAddress = await nft.getAddress();
  console.log("BiergartenNFT deployed to:", nftAddress);

  // 3. Deploy timelock (2-day delay for executed proposals)
  const minDelay = 2 * 24 * 60 * 60; // 2 days
  const proposers = [];
  const executors = [deployer.address];
  const admin = deployer.address;

  const Timelock = await hre.ethers.getContractFactory("TimelockController");
  const timelock = await Timelock.deploy(minDelay, proposers, executors, admin);
  await timelock.waitForDeployment();
  const timelockAddress = await timelock.getAddress();
  console.log("TimelockController deployed to:", timelockAddress);

  // 4. Deploy governor
  const Governor = await hre.ethers.getContractFactory("BiergartenGovernor");
  const governor = await Governor.deploy(tokenAddress, timelockAddress);
  await governor.waitForDeployment();
  const governorAddress = await governor.getAddress();
  console.log("BiergartenGovernor deployed to:", governorAddress);

  // 5. Deploy profit distributor
  const Distributor = await hre.ethers.getContractFactory("ProfitDistributor");
  const distributor = await Distributor.deploy(tokenAddress);
  await distributor.waitForDeployment();
  const distributorAddress = await distributor.getAddress();
  console.log("ProfitDistributor deployed to:", distributorAddress);

  // 6. Configure timelock roles — governor can propose, anyone can execute after delay
  const PROPOSER_ROLE = await timelock.PROPOSER_ROLE();
  const CANCELLER_ROLE = await timelock.CANCELLER_ROLE();
  const EXECUTOR_ROLE = await timelock.EXECUTOR_ROLE();

  await timelock.grantRole(PROPOSER_ROLE, governorAddress);
  await timelock.grantRole(CANCELLER_ROLE, governorAddress);
  await timelock.grantRole(EXECUTOR_ROLE, hre.ethers.ZeroAddress); // open execution

  // 7. Seed deployer with initial tokens for testing
  const seedAmount = hre.ethers.parseEther("10000");
  await token.mint(deployer.address, seedAmount);
  console.log("Seeded deployer with 10,000 MASS tokens");

  const deployment = {
    network: hre.network.name,
    cooperativeName,
    contracts: {
      BiergartenToken: tokenAddress,
      BiergartenNFT: nftAddress,
      TimelockController: timelockAddress,
      BiergartenGovernor: governorAddress,
      ProfitDistributor: distributorAddress,
    },
    deployedAt: new Date().toISOString(),
  };

  const fs = require("fs");
  fs.writeFileSync("deployment.json", JSON.stringify(deployment, null, 2));
  console.log("\nDeployment saved to deployment.json");
  console.log(JSON.stringify(deployment, null, 2));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
