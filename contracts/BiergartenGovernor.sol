// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import "@openzeppelin/contracts/governance/Governor.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorSettings.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorCountingSimple.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotes.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorVotesQuorumFraction.sol";
import "@openzeppelin/contracts/governance/extensions/GovernorTimelockControl.sol";
import "@openzeppelin/contracts/governance/TimelockController.sol";

/// @title BiergartenGovernor — on-chain voting for recipes, events, and profit distributions
/// @notice Proposal types: seasonal beer recipes, exclusive events, profit-sharing schedules
contract BiergartenGovernor is
    Governor,
    GovernorSettings,
    GovernorCountingSimple,
    GovernorVotes,
    GovernorVotesQuorumFraction,
    GovernorTimelockControl
{
    enum ProposalCategory {
        BeerRecipe,
        Event,
        ProfitSharing,
        General
    }

    mapping(uint256 => ProposalCategory) public proposalCategory;

    event ProposalCategorized(uint256 indexed proposalId, ProposalCategory category);

    constructor(
        IVotes _token,
        TimelockController _timelock
    )
        Governor("BiergartenGovernor")
        GovernorSettings(1, 100, 0) // 1 block delay, 100 blocks voting, no proposal threshold
        GovernorVotes(_token)
        GovernorVotesQuorumFraction(4) // 4% quorum
        GovernorTimelockControl(_timelock)
    {
        // solhint-disable-previous-line no-empty-blocks
    }

    function categorizeProposal(uint256 proposalId, ProposalCategory category) external {
        require(proposalCategory[proposalId] == ProposalCategory.General || proposalCategory[proposalId] == category, "Already categorized");
        proposalCategory[proposalId] = category;
        emit ProposalCategorized(proposalId, category);
    }

    function getCategoryName(uint256 proposalId) external view returns (string memory) {
        ProposalCategory cat = proposalCategory[proposalId];
        if (cat == ProposalCategory.BeerRecipe) return "Beer Recipe";
        if (cat == ProposalCategory.Event) return "Event";
        if (cat == ProposalCategory.ProfitSharing) return "Profit Sharing";
        return "General";
    }

    function votingDelay() public view override(Governor, GovernorSettings) returns (uint256) {
        return super.votingDelay();
    }

    function votingPeriod() public view override(Governor, GovernorSettings) returns (uint256) {
        return super.votingPeriod();
    }

    function quorum(uint256 blockNumber) public view override(Governor, GovernorVotesQuorumFraction) returns (uint256) {
        return super.quorum(blockNumber);
    }

    function state(uint256 proposalId) public view override(Governor, GovernorTimelockControl) returns (ProposalState) {
        return super.state(proposalId);
    }

    function proposalNeedsQueuing(uint256 proposalId) public view override(Governor, GovernorTimelockControl) returns (bool) {
        return super.proposalNeedsQueuing(proposalId);
    }

    function proposalThreshold() public view override(Governor, GovernorSettings) returns (uint256) {
        return super.proposalThreshold();
    }

    function _queueOperations(
        uint256 proposalId,
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    ) internal override(Governor, GovernorTimelockControl) returns (uint48) {
        return super._queueOperations(proposalId, targets, values, calldatas, descriptionHash);
    }

    function _executeOperations(
        uint256 proposalId,
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    ) internal override(Governor, GovernorTimelockControl) {
        super._executeOperations(proposalId, targets, values, calldatas, descriptionHash);
    }

    function _cancel(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    ) internal override(Governor, GovernorTimelockControl) returns (uint256) {
        return super._cancel(targets, values, calldatas, descriptionHash);
    }

    function _executor() internal view override(Governor, GovernorTimelockControl) returns (address) {
        return super._executor();
    }
}
