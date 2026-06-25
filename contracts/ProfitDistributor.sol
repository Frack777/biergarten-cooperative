// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @title ProfitDistributor — automatic profit-sharing for cooperative members
/// @notice Distributes ETH proportionally to token holders based on snapshot balances
contract ProfitDistributor is Ownable, ReentrancyGuard {
    ERC20Votes public immutable governanceToken;

    uint256 public totalDistributed;
    mapping(uint256 => uint256) public distributionAmounts;
    mapping(uint256 => bool) public distributionExecuted;
    uint256 public distributionCount;

    event ProfitDeposited(uint256 indexed distributionId, uint256 amount);
    event ProfitDistributed(uint256 indexed distributionId, uint256 totalAmount, uint256 recipientCount);
    event Claimed(address indexed member, uint256 indexed distributionId, uint256 amount);

    constructor(address _governanceToken) Ownable(msg.sender) {
        governanceToken = ERC20Votes(_governanceToken);
    }

    /// @notice Deposit profits for a distribution round (callable after governance approval)
    function depositProfit() external payable onlyOwner {
        require(msg.value > 0, "No profit to deposit");
        distributionAmounts[distributionCount] = msg.value;
        emit ProfitDeposited(distributionCount, msg.value);
        distributionCount++;
    }

    /// @notice Execute profit distribution at a given snapshot block
    function executeDistribution(uint256 distributionId, address[] calldata recipients) external onlyOwner nonReentrant {
        require(!distributionExecuted[distributionId], "Already executed");
        uint256 pool = distributionAmounts[distributionId];
        require(pool > 0, "No pool for this distribution");

        uint256 totalSupply = governanceToken.getPastTotalSupply(block.number - 1);
        require(totalSupply > 0, "No token supply");

        uint256 distributed;
        for (uint256 i = 0; i < recipients.length; i++) {
            address recipient = recipients[i];
            uint256 balance = governanceToken.getPastVotes(recipient, block.number - 1);
            if (balance == 0) continue;

            uint256 share = (pool * balance) / totalSupply;
            if (share > 0) {
                (bool success, ) = recipient.call{value: share}("");
                require(success, "Transfer failed");
                distributed += share;
                emit Claimed(recipient, distributionId, share);
            }
        }

        distributionExecuted[distributionId] = true;
        totalDistributed += distributed;
        emit ProfitDistributed(distributionId, distributed, recipients.length);
    }

    receive() external payable {}
}
