// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {IAccessControl} from "@openzeppelin/contracts/access/IAccessControl.sol";
import {AgentValidationRegistry} from "../src/AgentValidationRegistry.sol";

/**
 * @title AgentValidationRegistryTest
 * @notice Comprehensive test suite for AgentValidationRegistry.
 */
contract AgentValidationRegistryTest is Test {
    AgentValidationRegistry public registry;

    address public deployer;
    address public verifier;
    address public alice;

    uint256 constant AGENT_1 = 1;
    uint256 constant AGENT_2 = 2;
    bytes32 constant TASK_HASH_A = keccak256("Summarize Q4 earnings report");
    bytes32 constant TASK_HASH_B = keccak256("Generate marketing copy");

    // ──────────────────────────────────────────────
    //  Setup
    // ──────────────────────────────────────────────

    function setUp() public {
        deployer = address(this);
        verifier = makeAddr("verifier");
        alice = makeAddr("alice");

        registry = new AgentValidationRegistry();

        // Grant VERIFIER_ROLE to the verifier address
        registry.grantRole(registry.VERIFIER_ROLE(), verifier);
    }

    // ──────────────────────────────────────────────
    //  Constructor & Roles
    // ──────────────────────────────────────────────

    /// @notice Deployer has DEFAULT_ADMIN_ROLE.
    function test_constructor_deployerIsAdmin() public view {
        assertTrue(registry.hasRole(registry.DEFAULT_ADMIN_ROLE(), deployer));
    }

    /// @notice Deployer also has VERIFIER_ROLE.
    function test_constructor_deployerIsVerifier() public view {
        assertTrue(registry.hasRole(registry.VERIFIER_ROLE(), deployer));
    }

    /// @notice The setup-granted verifier has the role.
    function test_verifier_hasRole() public view {
        assertTrue(registry.hasRole(registry.VERIFIER_ROLE(), verifier));
    }

    // ──────────────────────────────────────────────
    //  postValidation
    // ──────────────────────────────────────────────

    /// @notice Verifier can post a validation and event is emitted.
    function test_postValidation_emitsEvent() public {
        vm.prank(verifier);

        vm.expectEmit(true, true, false, true);
        emit AgentValidationRegistry.ValidationPosted(AGENT_1, TASK_HASH_A, 85);

        registry.postValidation(AGENT_1, TASK_HASH_A, 85, "human-review");
    }

    /// @notice Posted validation is stored and retrievable.
    function test_postValidation_storesResult() public {
        vm.prank(verifier);
        registry.postValidation(AGENT_1, TASK_HASH_A, 90, "tee-attestation");

        AgentValidationRegistry.ValidationResult[] memory results = registry
            .getValidations(AGENT_1);
        assertEq(results.length, 1);
        assertEq(results[0].agentId, AGENT_1);
        assertEq(results[0].taskHash, TASK_HASH_A);
        assertEq(results[0].score, 90);
        assertEq(
            keccak256(bytes(results[0].attestationType)),
            keccak256(bytes("tee-attestation"))
        );
        assertEq(results[0].timestamp, block.timestamp);
    }

    /// @notice Multiple validations for the same agent are stored in order.
    function test_postValidation_multipleForSameAgent() public {
        vm.startPrank(verifier);
        registry.postValidation(AGENT_1, TASK_HASH_A, 70, "human-review");
        registry.postValidation(AGENT_1, TASK_HASH_B, 95, "tee-attestation");
        vm.stopPrank();

        AgentValidationRegistry.ValidationResult[] memory results = registry
            .getValidations(AGENT_1);
        assertEq(results.length, 2);
        assertEq(results[0].score, 70);
        assertEq(results[1].score, 95);
    }

    /// @notice Validations for different agents are stored independently.
    function test_postValidation_differentAgents() public {
        vm.startPrank(verifier);
        registry.postValidation(AGENT_1, TASK_HASH_A, 80, "human-review");
        registry.postValidation(AGENT_2, TASK_HASH_B, 60, "tee-attestation");
        vm.stopPrank();

        assertEq(registry.getValidations(AGENT_1).length, 1);
        assertEq(registry.getValidations(AGENT_2).length, 1);
    }

    /// @notice Score of 0 is accepted.
    function test_postValidation_acceptsZeroScore() public {
        vm.prank(verifier);
        registry.postValidation(AGENT_1, TASK_HASH_A, 0, "human-review");

        AgentValidationRegistry.ValidationResult[] memory results = registry
            .getValidations(AGENT_1);
        assertEq(results[0].score, 0);
    }

    /// @notice Score of 100 (max) is accepted.
    function test_postValidation_acceptsMaxScore() public {
        vm.prank(verifier);
        registry.postValidation(AGENT_1, TASK_HASH_A, 100, "human-review");

        AgentValidationRegistry.ValidationResult[] memory results = registry
            .getValidations(AGENT_1);
        assertEq(results[0].score, 100);
    }

    /// @notice Score > 100 is impossible for uint8 (max 255), but we guard at 100.
    function test_postValidation_revertsIfScoreAbove100() public {
        vm.prank(verifier);
        vm.expectRevert(
            abi.encodeWithSelector(
                AgentValidationRegistry.ScoreOutOfRange.selector,
                uint8(101)
            )
        );
        registry.postValidation(AGENT_1, TASK_HASH_A, 101, "human-review");
    }

    /// @notice Non-verifier cannot post a validation.
    function test_postValidation_revertsForNonVerifier() public {
        bytes32 verifierRole = registry.VERIFIER_ROLE();

        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector,
                alice,
                verifierRole
            )
        );
        registry.postValidation(AGENT_1, TASK_HASH_A, 80, "human-review");
    }

    /// @notice Deployer (who has VERIFIER_ROLE) can also post.
    function test_postValidation_deployerCanPost() public {
        // deployer is this contract, which has VERIFIER_ROLE from constructor
        registry.postValidation(AGENT_1, TASK_HASH_A, 75, "automated");

        AgentValidationRegistry.ValidationResult[] memory results = registry
            .getValidations(AGENT_1);
        assertEq(results.length, 1);
        assertEq(results[0].score, 75);
    }

    // ──────────────────────────────────────────────
    //  getValidations
    // ──────────────────────────────────────────────

    /// @notice Returns empty array for agent with no validations.
    function test_getValidations_emptyForUnknownAgent() public view {
        AgentValidationRegistry.ValidationResult[] memory results = registry
            .getValidations(999);
        assertEq(results.length, 0);
    }

    // ──────────────────────────────────────────────
    //  getAverageValidationScore
    // ──────────────────────────────────────────────

    /// @notice Average of a single validation equals that score.
    function test_getAverageValidationScore_singleValidation() public {
        vm.prank(verifier);
        registry.postValidation(AGENT_1, TASK_HASH_A, 80, "human-review");

        assertEq(registry.getAverageValidationScore(AGENT_1), 80);
    }

    /// @notice Average is correctly calculated for multiple validations.
    function test_getAverageValidationScore_multipleValidations() public {
        vm.startPrank(verifier);
        registry.postValidation(AGENT_1, TASK_HASH_A, 60, "human-review");
        registry.postValidation(AGENT_1, TASK_HASH_B, 80, "tee-attestation");
        vm.stopPrank();

        // (60 + 80) / 2 = 70
        assertEq(registry.getAverageValidationScore(AGENT_1), 70);
    }

    /// @notice Average truncates (integer division).
    function test_getAverageValidationScore_truncates() public {
        vm.startPrank(verifier);
        registry.postValidation(AGENT_1, TASK_HASH_A, 33, "human-review");
        registry.postValidation(AGENT_1, TASK_HASH_B, 34, "tee-attestation");
        vm.stopPrank();

        // (33 + 34) / 2 = 33 (truncated)
        assertEq(registry.getAverageValidationScore(AGENT_1), 33);
    }

    /// @notice Reverts when no validations exist for the agent.
    function test_getAverageValidationScore_revertsIfNoValidations() public {
        vm.expectRevert(
            abi.encodeWithSelector(
                AgentValidationRegistry.NoValidationsFound.selector,
                AGENT_1
            )
        );
        registry.getAverageValidationScore(AGENT_1);
    }

    // ──────────────────────────────────────────────
    //  Role Management
    // ──────────────────────────────────────────────

    /// @notice Admin can revoke VERIFIER_ROLE and the revoked address can no longer post.
    function test_revokeVerifier_preventsPosting() public {
        bytes32 verifierRole = registry.VERIFIER_ROLE();
        registry.revokeRole(verifierRole, verifier);

        vm.prank(verifier);
        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector,
                verifier,
                verifierRole
            )
        );
        registry.postValidation(AGENT_1, TASK_HASH_A, 80, "human-review");
    }

    /// @notice Non-admin cannot grant VERIFIER_ROLE.
    function test_grantVerifier_revertsForNonAdmin() public {
        bytes32 verifierRole = registry.VERIFIER_ROLE();
        bytes32 adminRole = registry.DEFAULT_ADMIN_ROLE();

        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(
                IAccessControl.AccessControlUnauthorizedAccount.selector,
                alice,
                adminRole
            )
        );
        registry.grantRole(verifierRole, alice);
    }
}
