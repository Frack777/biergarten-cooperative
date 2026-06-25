const { expect } = require("chai");
const { ethers } = require("hardhat");
const { time, mine } = require("@nomicfoundation/hardhat-network-helpers");

describe("Biergarten Cooperative", function () {
  let token, nft, governor, timelock, distributor;
  let owner, member1, member2;

  beforeEach(async function () {
    [owner, member1, member2] = await ethers.getSigners();

    const Token = await ethers.getContractFactory("BiergartenToken");
    token = await Token.deploy("Test Biergarten eG", ethers.parseEther("1000000"));

    const NFT = await ethers.getContractFactory("BiergartenNFT");
    nft = await NFT.deploy("Test Pass", "TBP", 50, "https://test.local/");

    const minDelay = 3600;
    const Timelock = await ethers.getContractFactory("TimelockController");
    timelock = await Timelock.deploy(minDelay, [], [owner.address], owner.address);

    const Governor = await ethers.getContractFactory("BiergartenGovernor");
    governor = await Governor.deploy(await token.getAddress(), await timelock.getAddress());

    const Distributor = await ethers.getContractFactory("ProfitDistributor");
    distributor = await Distributor.deploy(await token.getAddress());

    const PROPOSER_ROLE = await timelock.PROPOSER_ROLE();
    const CANCELLER_ROLE = await timelock.CANCELLER_ROLE();
    await timelock.grantRole(PROPOSER_ROLE, await governor.getAddress());
    await timelock.grantRole(CANCELLER_ROLE, await governor.getAddress());
  });

  describe("BiergartenToken", function () {
    it("allows buying membership with ETH", async function () {
      const price = await token.MEMBERSHIP_PRICE();
      await token.connect(member1).buyMembership({ value: price });

      const balance = await token.balanceOf(member1.address);
      expect(balance).to.equal(ethers.parseEther("1000"));
    });

    it("rejects insufficient payment", async function () {
      await expect(
        token.connect(member1).buyMembership({ value: ethers.parseEther("0.001") })
      ).to.be.revertedWith("Insufficient payment");
    });
  });

  describe("BiergartenNFT", function () {
    it("mints founding member NFT", async function () {
      const price = await nft.FOUNDING_PRICE();
      await nft.connect(member1).mintFoundingMember(1, { value: price }); // Gruender tier

      expect(await nft.ownerOf(0)).to.equal(member1.address);
      expect(await nft.hasFoundingNFT(member1.address)).to.be.true;
    });

    it("prevents duplicate founding membership", async function () {
      const price = await nft.FOUNDING_PRICE();
      await nft.connect(member1).mintFoundingMember(0, { value: price });
      await expect(
        nft.connect(member1).mintFoundingMember(0, { value: price })
      ).to.be.revertedWith("Already a founding member");
    });
  });

  describe("Governance", function () {
    beforeEach(async function () {
      const price = await token.MEMBERSHIP_PRICE();
      await token.connect(member1).buyMembership({ value: price });
      await token.connect(member2).buyMembership({ value: price });
      await time.increase(1); // allow votes to activate
    });

    it("creates and votes on a beer recipe proposal", async function () {
      const targets = [await token.getAddress()];
      const values = [0];
      const calldatas = [token.interface.encodeFunctionData("withdraw")];
      const description = "Proposal #1: Approve Maibock seasonal recipe";

      const tx = await governor
        .connect(member1)
        .propose(targets, values, calldatas, description);
      const receipt = await tx.wait();
      const proposalId = receipt.logs[0].args[0];

      await governor.categorizeProposal(proposalId, 0); // BeerRecipe
      expect(await governor.getCategoryName(proposalId)).to.equal("Beer Recipe");

      await time.increase(2);
      await governor.connect(member1).castVote(proposalId, 1); // For
      await governor.connect(member2).castVote(proposalId, 1); // For

      await mine(101); // voting period ends

      const state = await governor.state(proposalId);
      expect(state).to.equal(4n); // Succeeded
    });
  });

  describe("ProfitDistributor", function () {
    it("deposits and tracks profit distributions", async function () {
      await distributor.depositProfit({ value: ethers.parseEther("1") });
      expect(await distributor.distributionAmounts(0)).to.equal(ethers.parseEther("1"));
      expect(await distributor.distributionCount()).to.equal(1n);
    });
  });
});
