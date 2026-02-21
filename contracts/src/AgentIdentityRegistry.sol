// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title AgentIdentityRegistry
 * @author agent-trust-ledger
 * @notice ERC-8004 compliant on-chain Identity Registry for autonomous AI agents.
 * @dev Each agent identity is represented as an ERC-721 token whose tokenURI points to
 *      an off-chain Agent Card JSON file (typically hosted on IPFS) containing:
 *
 *      {
 *          "name":         "<string>",
 *          "capabilities": ["<string>", ...],
 *          "mcpEndpoint":  "<URL>",
 *          "owner":        "<wallet address>",
 *          "createdAt":    <unix timestamp>
 *      }
 *
 *      The contract extends ERC721URIStorage (for per-token URI storage) and Ownable
 *      (for administrative capabilities such as future governance hooks).
 */
contract AgentIdentityRegistry is ERC721URIStorage, Ownable {
    // ──────────────────────────────────────────────
    //  State
    // ──────────────────────────────────────────────

    /// @notice The next token ID to be minted. Starts at 1 (token ID 0 is never used).
    uint256 private _nextTokenId;

    /// @notice Running count of agents that have been registered.
    uint256 private _totalAgents;

    // ──────────────────────────────────────────────
    //  Events
    // ──────────────────────────────────────────────

    /**
     * @notice Emitted every time a new agent is registered.
     * @param agentId      The ERC-721 token ID assigned to the agent.
     * @param owner        The address that registered (and owns) the agent.
     * @param agentCardURI The IPFS URI of the Agent Card JSON metadata.
     */
    event AgentRegistered(
        uint256 indexed agentId,
        address indexed owner,
        string agentCardURI
    );

    // ──────────────────────────────────────────────
    //  Constructor
    // ──────────────────────────────────────────────

    /**
     * @notice Deploys the AgentIdentityRegistry.
     * @dev Sets the ERC-721 name/symbol and assigns contract ownership to the deployer.
     *      Token IDs begin at 1.
     */
    constructor() ERC721("AgentIdentity", "AGENTID") Ownable(msg.sender) {
        _nextTokenId = 1;
    }

    // ──────────────────────────────────────────────
    //  Public / External functions
    // ──────────────────────────────────────────────

    /**
     * @notice Register a new AI agent on-chain.
     * @dev Mints an ERC-721 token to `msg.sender` and stores `agentCardURI` as the
     *      token's URI. Any address may call this function.
     * @param agentCardURI The IPFS URI pointing to the Agent Card JSON metadata.
     * @return agentId The token ID assigned to the newly registered agent.
     */
    function registerAgent(
        string memory agentCardURI
    ) external returns (uint256 agentId) {
        agentId = _nextTokenId;
        _nextTokenId++;
        _totalAgents++;

        _safeMint(msg.sender, agentId);
        _setTokenURI(agentId, agentCardURI);

        emit AgentRegistered(agentId, msg.sender, agentCardURI);
    }

    /**
     * @notice Retrieve the Agent Card URI for a given agent.
     * @dev Delegates to the inherited `tokenURI` function from ERC721URIStorage.
     *      Reverts if `agentId` does not exist.
     * @param agentId The token ID of the agent to query.
     * @return The IPFS URI of the Agent Card JSON metadata.
     */
    function getAgentCard(
        uint256 agentId
    ) external view returns (string memory) {
        return tokenURI(agentId);
    }

    /**
     * @notice Returns the total number of agents registered so far.
     * @return The count of registered agents.
     */
    function totalAgents() external view returns (uint256) {
        return _totalAgents;
    }

    // ──────────────────────────────────────────────
    //  Overrides required by Solidity
    // ──────────────────────────────────────────────

    /**
     * @dev See {ERC721URIStorage-tokenURI}.
     */
    function tokenURI(
        uint256 tokenId
    ) public view override(ERC721URIStorage) returns (string memory) {
        return super.tokenURI(tokenId);
    }

    /**
     * @dev See {IERC165-supportsInterface}.
     */
    function supportsInterface(
        bytes4 interfaceId
    ) public view override(ERC721URIStorage) returns (bool) {
        return super.supportsInterface(interfaceId);
    }
}
