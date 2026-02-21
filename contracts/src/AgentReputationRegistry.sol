// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title AgentReputationRegistry
 * @author agent-trust-ledger
 * @notice ERC-8004 compliant on-chain Reputation Registry for autonomous AI agents.
 * @dev Stores a reputation score for each agent, scaled 0–10 000 (where 10 000 = 1.0).
 *      Only the designated `reputationUpdater` address (initially set at deploy time,
 *      later replaceable by the contract owner) may write scores. The updater is
 *      expected to be an off-chain TraceRank oracle service.
 */
contract AgentReputationRegistry is Ownable {
    // ──────────────────────────────────────────────
    //  Constants
    // ──────────────────────────────────────────────

    /// @notice Maximum score value (represents 1.0).
    uint256 public constant MAX_SCORE = 10_000;

    // ──────────────────────────────────────────────
    //  State
    // ──────────────────────────────────────────────

    /// @notice Address authorized to call `updateScore`. Typically an off-chain TraceRank service.
    address public reputationUpdater;

    /// @notice Maps agentId → reputation score (0–10 000).
    mapping(uint256 => uint256) private _scores;

    // ──────────────────────────────────────────────
    //  Events
    // ──────────────────────────────────────────────

    /**
     * @notice Emitted when a reputation score is updated.
     * @param agentId  The agent whose score changed.
     * @param oldScore The previous score value.
     * @param newScore The new score value.
     */
    event ScoreUpdated(
        uint256 indexed agentId,
        uint256 oldScore,
        uint256 newScore
    );

    /**
     * @notice Emitted when the reputationUpdater address is changed.
     * @param previousUpdater The old updater address.
     * @param newUpdater      The new updater address.
     */
    event ReputationUpdaterChanged(
        address indexed previousUpdater,
        address indexed newUpdater
    );

    // ──────────────────────────────────────────────
    //  Errors
    // ──────────────────────────────────────────────

    /// @notice Thrown when a caller other than `reputationUpdater` tries to update a score.
    error UnauthorizedUpdater(address caller);

    /// @notice Thrown when the provided score exceeds MAX_SCORE.
    error ScoreOutOfRange(uint256 score);

    /// @notice Thrown when an address of zero is provided for the updater.
    error ZeroAddress();

    // ──────────────────────────────────────────────
    //  Modifiers
    // ──────────────────────────────────────────────

    /// @dev Restricts a function to the authorized reputationUpdater.
    modifier onlyUpdater() {
        if (msg.sender != reputationUpdater) {
            revert UnauthorizedUpdater(msg.sender);
        }
        _;
    }

    // ──────────────────────────────────────────────
    //  Constructor
    // ──────────────────────────────────────────────

    /**
     * @notice Deploys the AgentReputationRegistry.
     * @param _reputationUpdater The initial address authorized to update scores.
     */
    constructor(address _reputationUpdater) Ownable(msg.sender) {
        if (_reputationUpdater == address(0)) revert ZeroAddress();
        reputationUpdater = _reputationUpdater;
    }

    // ──────────────────────────────────────────────
    //  External functions – Write
    // ──────────────────────────────────────────────

    /**
     * @notice Update the reputation score for a given agent.
     * @dev Only callable by the authorized `reputationUpdater`.
     *      The score must be in the range [0, MAX_SCORE].
     * @param agentId  The token ID of the agent (from AgentIdentityRegistry).
     * @param newScore The new reputation score (0–10 000).
     */
    function updateScore(
        uint256 agentId,
        uint256 newScore
    ) external onlyUpdater {
        if (newScore > MAX_SCORE) revert ScoreOutOfRange(newScore);

        uint256 oldScore = _scores[agentId];
        _scores[agentId] = newScore;

        emit ScoreUpdated(agentId, oldScore, newScore);
    }

    /**
     * @notice Replace the authorized reputationUpdater address.
     * @dev Only callable by the contract owner. Allows migrating from an EOA
     *      to the TraceRank oracle contract.
     * @param newUpdater The new updater address.
     */
    function setReputationUpdater(address newUpdater) external onlyOwner {
        if (newUpdater == address(0)) revert ZeroAddress();

        address previous = reputationUpdater;
        reputationUpdater = newUpdater;

        emit ReputationUpdaterChanged(previous, newUpdater);
    }

    // ──────────────────────────────────────────────
    //  External functions – Read
    // ──────────────────────────────────────────────

    /**
     * @notice Retrieve the current reputation score for a given agent.
     * @param agentId The token ID of the agent.
     * @return The reputation score (0–10 000).
     */
    function getScore(uint256 agentId) external view returns (uint256) {
        return _scores[agentId];
    }

    /**
     * @notice Check whether an agent's reputation meets a minimum threshold.
     * @param agentId  The token ID of the agent.
     * @param minScore The minimum acceptable score.
     * @return True if the agent's score is ≥ minScore, false otherwise.
     */
    function meetsThreshold(
        uint256 agentId,
        uint256 minScore
    ) external view returns (bool) {
        return _scores[agentId] >= minScore;
    }
}
