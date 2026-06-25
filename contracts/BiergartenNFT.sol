// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/// @title BiergartenNFT — collectible membership pass for brewery cooperatives
/// @notice Each NFT represents a founding or premium membership tier
contract BiergartenNFT is ERC721, ERC721URIStorage, Ownable {
    using Strings for uint256;

    uint256 private _nextTokenId;
    uint256 public constant FOUNDING_PRICE = 0.05 ether;
    uint256 public maxFoundingMembers;
    string public baseURI;

    enum Tier {
        Stammtisch, // Regular table — standard member
        Gruender, // Founder — premium voting weight bonus off-chain
        Meister // Master brewer patron — exclusive events access
    }

    mapping(uint256 => Tier) public tokenTier;
    mapping(address => bool) public hasFoundingNFT;

    event FoundingMemberMinted(address indexed member, uint256 tokenId, Tier tier);

    constructor(
        string memory name,
        string memory symbol,
        uint256 _maxFoundingMembers,
        string memory _baseURI
    ) ERC721(name, symbol) Ownable(msg.sender) {
        maxFoundingMembers = _maxFoundingMembers;
        baseURI = _baseURI;
    }

    function mintFoundingMember(Tier tier) external payable returns (uint256) {
        require(msg.value >= FOUNDING_PRICE, "Insufficient payment");
        require(_nextTokenId < maxFoundingMembers, "All founding spots taken");
        require(!hasFoundingNFT[msg.sender], "Already a founding member");

        uint256 tokenId = _nextTokenId++;
        _safeMint(msg.sender, tokenId);
        tokenTier[tokenId] = tier;
        hasFoundingNFT[msg.sender] = true;

        emit FoundingMemberMinted(msg.sender, tokenId, tier);
        return tokenId;
    }

    function tokenURI(uint256 tokenId) public view override(ERC721, ERC721URIStorage) returns (string memory) {
        _requireOwned(tokenId);
        return string(abi.encodePacked(baseURI, tokenId.toString(), ".json"));
    }

    function getTierName(uint256 tokenId) external view returns (string memory) {
        Tier tier = tokenTier[tokenId];
        if (tier == Tier.Stammtisch) return "Stammtisch";
        if (tier == Tier.Gruender) return "Gruender";
        return "Meister";
    }

    function withdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }

    function supportsInterface(bytes4 interfaceId) public view override(ERC721, ERC721URIStorage) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
