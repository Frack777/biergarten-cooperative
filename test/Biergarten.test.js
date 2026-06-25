const { expect } = require("chai");
const { ethers } = require("hardhat");
const { mine } = require("@nomicfoundation/hardhat-network-helpers");

describe("Biergarten hackathon demo", function () {
  it("buy membership and vote on a proposal", async function () {
    const [member1, member2] = await ethers.getSigners();

    const Token = await ethers.getContractFactory("BiergartenToken");
    const token = await Token.deploy("Test eG", ethers.parseEther("1000000"));

    const Governor = await ethers.getContractFactory("BiergartenGovernor");
    const governor = await Governor.deploy(await token.getAddress());

    const price = await token.MEMBERSHIP_PRICE();
    await token.connect(member1).buyMembership({ value: price });
    await token.connect(member2).buyMembership({ value: price });

    const calldata = token.interface.encodeFunctionData("withdraw");
    const tx = await governor
      .connect(member1)
      .propose([await token.getAddress()], [0], [calldata], "Maibock Rezept 2026");
    const proposalId = (await tx.wait()).logs[0].args[0];

    await governor.connect(member1).castVote(proposalId, 1);
    await governor.connect(member2).castVote(proposalId, 1);
    await mine(101);

    expect(await governor.state(proposalId)).to.equal(4n);
  });
});
