// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test} from "forge-std/Test.sol";
import {AgentReputationRegistry} from "../src/AgentReputationRegistry.sol";

/**
 * @title AgentReputationRegistryTest
 * @notice Comprehensive test suite for AgentReputationRegistry.
 */
contract AgentReputationRegistryTest is Test {
    AgentReputationRegistry public registry;

    address public deployer;
    address public updater;
    address public alice;

    uint256 constant AGENT_1 = 1;
    uint256 constant AGENT_2 = 2;

    // ──────────────────────────────────────────────
    //  Setup
    // ──────────────────────────────────────────────

    function setUp() public {
        deployer = address(this);
        updater = makeAddr("updater");
        alice = makeAddr("alice");

        registry = new AgentReputationRegistry(updater);
    }

    // ──────────────────────────────────────────────
    //  Constructor
    // ──────────────────────────────────────────────

    /// @notice The updater is set correctly at deploy time.
    function test_constructor_setsUpdater() public view {
        assertEq(registry.reputationUpdater(), updater);
    }

    /// @notice The deployer is the contract owner.
    function test_constructor_setsOwner() public view {
        assertEq(registry.owner(), deployer);
    }

    /// @notice Deploying with address(0) reverts.
    function test_constructor_revertsOnZeroAddress() public {
        vm.expectRevert(AgentReputationRegistry.ZeroAddress.selector);
        new AgentReputationRegistry(address(0));
    }

    // ──────────────────────────────────────────────
    //  updateScore
    // ──────────────────────────────────────────────

    /// @notice Updater can set a score and the event is emitted.
    function test_updateScore_setsScoreAndEmits() public {
        vm.prank(updater);

        vm.expectEmit(true, false, false, true);
        emit AgentReputationRegistry.ScoreUpdated(AGENT_1, 0, 7500);

        registry.updateScore(AGENT_1, 7500);

        assertEq(registry.getScore(AGENT_1), 7500);
    }

    /// @notice Updating an existing score emits correct oldScore.
    function test_updateScore_updatesExistingScore() public {
        vm.startPrank(updater);
        registry.updateScore(AGENT_1, 5000);

        vm.expectEmit(true, false, false, true);
        emit AgentReputationRegistry.ScoreUpdated(AGENT_1, 5000, 8000);

        registry.updateScore(AGENT_1, 8000);
        vm.stopPrank();

        assertEq(registry.getScore(AGENT_1), 8000);
    }

    /// @notice Score at the MAX boundary (10000) is accepted.
    function test_updateScore_acceptsMaxScore() public {
        vm.prank(updater);
        registry.updateScore(AGENT_1, 10_000);
        assertEq(registry.getScore(AGENT_1), 10_000);
    }

    /// @notice Score of 0 is accepted.
    function test_updateScore_acceptsZeroScore() public {
        vm.startPrank(updater);
        registry.updateScore(AGENT_1, 5000);
        registry.updateScore(AGENT_1, 0);
        vm.stopPrank();

        assertEq(registry.getScore(AGENT_1), 0);
    }

    /// @notice Score exceeding MAX_SCORE reverts.
    function test_updateScore_revertsIfScoreOutOfRange() public {
        vm.prank(updater);
        vm.expectRevert(
            abi.encodeWithSelector(
                AgentReputationRegistry.ScoreOutOfRange.selector,
                10_001
            )
        );
        registry.updateScore(AGENT_1, 10_001);
    }

    /// @notice Non-updater address cannot update a score.
    function test_updateScore_revertsForNonUpdater() public {
        vm.prank(alice);
        vm.expectRevert(
            abi.encodeWithSelector(
                AgentReputationRegistry.UnauthorizedUpdater.selector,
                alice
            )
        );
        registry.updateScore(AGENT_1, 5000);
    }

    /// @notice Even the owner cannot update if they are not the updater.
    function test_updateScore_revertsForOwner() public {
        // deployer is the owner but not the updater
        vm.expectRevert(
            abi.encodeWithSelector(
                AgentReputationRegistry.UnauthorizedUpdater.selector,
                deployer
            )
        );
        registry.updateScore(AGENT_1, 5000);
    }

    // ──────────────────────────────────────────────
    //  setReputationUpdater
    // ──────────────────────────────────────────────

    /// @notice Owner can change the updater and event is emitted.
    function test_setReputationUpdater_changesUpdater() public {
        address newUpdater = makeAddr("newUpdater");

        vm.expectEmit(true, true, false, false);
        emit AgentReputationRegistry.ReputationUpdaterChanged(
            updater,
            newUpdater
        );

        registry.setReputationUpdater(newUpdater);

        assertEq(registry.reputationUpdater(), newUpdater);
    }

    /// @notice New updater can update scores after rotation.
    function test_setReputationUpdater_newUpdaterCanUpdateScore() public {
        address newUpdater = makeAddr("newUpdater");
        registry.setReputationUpdater(newUpdater);

        vm.prank(newUpdater);
        registry.updateScore(AGENT_1, 9000);
        assertEq(registry.getScore(AGENT_1), 9000);
    }

    /// @notice Old updater loses access after rotation.
    function test_setReputationUpdater_oldUpdaterReverts() public {
        address newUpdater = makeAddr("newUpdater");
        registry.setReputationUpdater(newUpdater);

        vm.prank(updater);
        vm.expectRevert(
            abi.encodeWithSelector(
                AgentReputationRegistry.UnauthorizedUpdater.selector,
                updater
            )
        );
        registry.updateScore(AGENT_1, 5000);
    }

    /// @notice Setting updater to address(0) reverts.
    function test_setReputationUpdater_revertsOnZeroAddress() public {
        vm.expectRevert(AgentReputationRegistry.ZeroAddress.selector);
        registry.setReputationUpdater(address(0));
    }

    /// @notice Non-owner cannot change the updater.
    function test_setReputationUpdater_revertsForNonOwner() public {
        vm.prank(alice);
        vm.expectRevert();
        registry.setReputationUpdater(alice);
    }

    // ──────────────────────────────────────────────
    //  getScore
    // ──────────────────────────────────────────────

    /// @notice Default score for an unregistered agent is 0.
    function test_getScore_defaultsToZero() public view {
        assertEq(registry.getScore(999), 0);
    }

    // ──────────────────────────────────────────────
    //  meetsThreshold
    // ──────────────────────────────────────────────

    /// @notice Returns true when score >= minScore.
    function test_meetsThreshold_trueWhenAbove() public {
        vm.prank(updater);
        registry.updateScore(AGENT_1, 7500);

        assertTrue(registry.meetsThreshold(AGENT_1, 7500));
        assertTrue(registry.meetsThreshold(AGENT_1, 5000));
    }

    /// @notice Returns false when score < minScore.
    function test_meetsThreshold_falseWhenBelow() public {
        vm.prank(updater);
        registry.updateScore(AGENT_1, 3000);

        assertFalse(registry.meetsThreshold(AGENT_1, 3001));
        assertFalse(registry.meetsThreshold(AGENT_1, 10_000));
    }

    /// @notice An unscored agent does not meet any non-zero threshold.
    function test_meetsThreshold_unscoredAgentFailsNonZero() public view {
        assertFalse(registry.meetsThreshold(AGENT_1, 1));
    }

    /// @notice An unscored agent meets a threshold of 0.
    function test_meetsThreshold_unscoredAgentPassesZero() public view {
        assertTrue(registry.meetsThreshold(AGENT_1, 0));
    }

    // ──────────────────────────────────────────────
    //  MAX_SCORE constant
    // ──────────────────────────────────────────────

    /// @notice MAX_SCORE is exposed and equals 10 000.
    function test_maxScore() public view {
        assertEq(registry.MAX_SCORE(), 10_000);
    }
}
