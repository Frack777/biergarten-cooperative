// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title BiergartenToken — governance stake in a local brewery cooperative
/// @notice ERC20Votes token representing fractional ownership (Maß-Anteil)
contract BiergartenToken is ERC20, ERC20Permit, ERC20Votes, Ownable {
    uint256 public constant MEMBERSHIP_PRICE = 0.01 ether;
    uint256 public constant TOKENS_PER_MEMBERSHIP = 1000 * 10 ** 18;
    uint256 public maxSupply;

    event MembershipPurchased(address indexed member, uint256 amount, uint256 tokens);

    constructor(
        string memory cooperativeName,
        uint256 _maxSupply
    ) ERC20(cooperativeName, "MASS") ERC20Permit(cooperativeName) Ownable(msg.sender) {
        maxSupply = _maxSupply;
    }

    /// @notice Buy cooperative membership — mints governance tokens
    function buyMembership() external payable {
        require(msg.value >= MEMBERSHIP_PRICE, "Insufficient payment");
        require(totalSupply() + TOKENS_PER_MEMBERSHIP <= maxSupply, "Max supply reached");

        _mint(msg.sender, TOKENS_PER_MEMBERSHIP);
        emit MembershipPurchased(msg.sender, msg.value, TOKENS_PER_MEMBERSHIP);
    }

    /// @notice Owner can seed initial treasury allocation
    function mint(address to, uint256 amount) external onlyOwner {
        require(totalSupply() + amount <= maxSupply, "Max supply exceeded");
        _mint(to, amount);
    }

    function withdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }

    function _update(address from, address to, uint256 value) internal override(ERC20, ERC20Votes) {
        super._update(from, to, value);
        if (to != address(0) && delegates(to) == address(0)) {
            _delegate(to, to);
        }
    }

    function nonces(address owner) public view override(ERC20Permit, Nonces) returns (uint256) {
        return super.nonces(owner);
    }
}
