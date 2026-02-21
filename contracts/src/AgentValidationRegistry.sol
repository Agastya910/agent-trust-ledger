// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title AgentValidationRegistry
 * @author agent-trust-ledger
 * @notice ERC-8004 compliant on-chain Validation Registry for autonomous AI agents.
 * @dev Allows addresses with the VERIFIER_ROLE to post validation results for
 *      completed tasks. Each validation captures: the agent, a task content-hash,
 *      a quality score (0-100), the attestation type, and a timestamp.
 */
contract AgentValidationRegistry is AccessControl {
    // ──────────────────────────────────────────────
    //  Roles
    // ──────────────────────────────────────────────

    /// @notice Role identifier for addresses permitted to post validation results.
    bytes32 public constant VERIFIER_ROLE = keccak256("VERIFIER_ROLE");

    // ──────────────────────────────────────────────
    //  Types
    // ──────────────────────────────────────────────

    /**
     * @notice A single validation result for a completed task.
     * @param agentId         The token ID of the agent (from AgentIdentityRegistry).
     * @param taskHash        A keccak256 hash identifying the task.
     * @param score           Quality score, 0-100.
     * @param attestationType A human-readable label (e.g. "human-review", "tee-attestation").
     * @param timestamp       The block timestamp when the validation was posted.
     */
    struct ValidationResult {
        uint256 agentId;
        bytes32 taskHash;
        uint8 score;
        string attestationType;
        uint256 timestamp;
    }

    // ──────────────────────────────────────────────
    //  State
    // ──────────────────────────────────────────────

    /// @notice Maps agentId → array of ValidationResult structs.
    mapping(uint256 => ValidationResult[]) private _validations;

    // ──────────────────────────────────────────────
    //  Events
    // ──────────────────────────────────────────────

    /**
     * @notice Emitted when a new validation result is posted.
     * @param agentId  The agent that was validated.
     * @param taskHash The hash of the task description.
     * @param score    The quality score assigned (0-100).
     */
    event ValidationPosted(
        uint256 indexed agentId,
        bytes32 indexed taskHash,
        uint8 score
    );

    // ──────────────────────────────────────────────
    //  Errors
    // ──────────────────────────────────────────────

    /// @notice Thrown when the score exceeds the maximum value of 100.
    error ScoreOutOfRange(uint8 score);

    /// @notice Thrown when querying validations for an agent that has none.
    error NoValidationsFound(uint256 agentId);

    // ──────────────────────────────────────────────
    //  Constructor
    // ──────────────────────────────────────────────

    /**
     * @notice Deploys the AgentValidationRegistry.
     * @dev Grants the deployer DEFAULT_ADMIN_ROLE (so they can manage VERIFIER_ROLE)
     *      and VERIFIER_ROLE (so they can post validations immediately).
     */
    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(VERIFIER_ROLE, msg.sender);
    }

    // ──────────────────────────────────────────────
    //  External functions – Write
    // ──────────────────────────────────────────────

    /**
     * @notice Post a validation result for a completed task.
     * @dev Only callable by addresses with VERIFIER_ROLE.
     * @param agentId         The agent token ID.
     * @param taskHash        The keccak256 hash of the task description.
     * @param score           Quality score, 0-100.
     * @param attestationType Label describing how the validation was produced.
     */
    function postValidation(
        uint256 agentId,
        bytes32 taskHash,
        uint8 score,
        string calldata attestationType
    ) external onlyRole(VERIFIER_ROLE) {
        if (score > 100) revert ScoreOutOfRange(score);

        ValidationResult memory result = ValidationResult({
            agentId: agentId,
            taskHash: taskHash,
            score: score,
            attestationType: attestationType,
            timestamp: block.timestamp
        });

        _validations[agentId].push(result);

        emit ValidationPosted(agentId, taskHash, score);
    }

    // ──────────────────────────────────────────────
    //  External functions – Read
    // ──────────────────────────────────────────────

    /**
     * @notice Retrieve all validation results for a given agent.
     * @param agentId The agent token ID.
     * @return An array of ValidationResult structs.
     */
    function getValidations(
        uint256 agentId
    ) external view returns (ValidationResult[] memory) {
        return _validations[agentId];
    }

    /**
     * @notice Calculate the mean validation score for a given agent.
     * @dev Reverts if the agent has no validations.
     * @param agentId The agent token ID.
     * @return The arithmetic mean of all validation scores (truncated to uint256).
     */
    function getAverageValidationScore(
        uint256 agentId
    ) external view returns (uint256) {
        ValidationResult[] storage results = _validations[agentId];
        uint256 count = results.length;

        if (count == 0) revert NoValidationsFound(agentId);

        uint256 total = 0;
        for (uint256 i = 0; i < count; i++) {
            total += results[i].score;
        }

        return total / count;
    }
}
