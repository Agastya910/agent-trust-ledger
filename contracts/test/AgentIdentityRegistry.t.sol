// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Test, console} from "forge-std/Test.sol";
import {AgentIdentityRegistry} from "../src/AgentIdentityRegistry.sol";

/**
 * @title AgentIdentityRegistryTest
 * @notice Comprehensive test suite for the AgentIdentityRegistry contract.
 */
contract AgentIdentityRegistryTest is Test {
    AgentIdentityRegistry public registry;

    address public deployer;
    address public alice;
    address public bob;

    string constant ALICE_URI = "ipfs://QmAliceAgentCardHash123456789";
    string constant BOB_URI = "ipfs://QmBobAgentCardHash987654321";

    // ──────────────────────────────────────────────
    //  Setup
    // ──────────────────────────────────────────────

    function setUp() public {
        deployer = address(this);
        alice = makeAddr("alice");
        bob = makeAddr("bob");

        registry = new AgentIdentityRegistry();
    }

    // ──────────────────────────────────────────────
    //  Registration
    // ──────────────────────────────────────────────

    /// @notice Test that an agent can be registered and the correct event is emitted.
    function test_registerAgent_mintsTokenAndEmitsEvent() public {
        vm.prank(alice);

        // Expect the AgentRegistered event with the correct args
        vm.expectEmit(true, true, false, true);
        emit AgentIdentityRegistry.AgentRegistered(1, alice, ALICE_URI);

        uint256 agentId = registry.registerAgent(ALICE_URI);

        assertEq(agentId, 1, "First agent ID should be 1");
        assertEq(registry.ownerOf(agentId), alice, "Alice should own agent 1");
    }

    /// @notice Test that multiple agents can be registered sequentially.
    function test_registerAgent_incrementsTokenId() public {
        vm.prank(alice);
        uint256 id1 = registry.registerAgent(ALICE_URI);

        vm.prank(bob);
        uint256 id2 = registry.registerAgent(BOB_URI);

        assertEq(id1, 1, "First agent ID should be 1");
        assertEq(id2, 2, "Second agent ID should be 2");
    }

    /// @notice Test that the same address can register multiple agents.
    function test_registerAgent_sameOwnerMultipleAgents() public {
        vm.startPrank(alice);
        uint256 id1 = registry.registerAgent(ALICE_URI);
        uint256 id2 = registry.registerAgent("ipfs://QmSecondAgentCard");
        vm.stopPrank();

        assertEq(id1, 1);
        assertEq(id2, 2);
        assertEq(registry.ownerOf(id1), alice);
        assertEq(registry.ownerOf(id2), alice);
    }

    // ──────────────────────────────────────────────
    //  URI Retrieval
    // ──────────────────────────────────────────────

    /// @notice Test that getAgentCard returns the correct URI.
    function test_getAgentCard_returnsCorrectURI() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent(ALICE_URI);

        string memory uri = registry.getAgentCard(agentId);
        assertEq(
            uri,
            ALICE_URI,
            "URI should match the one set at registration"
        );
    }

    /// @notice Test that getAgentCard reverts for non-existent token IDs.
    function test_getAgentCard_revertsForNonExistentToken() public {
        vm.expectRevert();
        registry.getAgentCard(999);
    }

    /// @notice Test that tokenURI also returns the correct URI (ERC-721 standard).
    function test_tokenURI_returnsCorrectURI() public {
        vm.prank(bob);
        uint256 agentId = registry.registerAgent(BOB_URI);

        string memory uri = registry.tokenURI(agentId);
        assertEq(
            uri,
            BOB_URI,
            "tokenURI should match the registered Agent Card URI"
        );
    }

    // ──────────────────────────────────────────────
    //  Total Agents Count
    // ──────────────────────────────────────────────

    /// @notice Test that totalAgents starts at zero.
    function test_totalAgents_startsAtZero() public view {
        assertEq(registry.totalAgents(), 0, "totalAgents should start at 0");
    }

    /// @notice Test that totalAgents increments correctly after registrations.
    function test_totalAgents_incrementsOnRegistration() public {
        vm.prank(alice);
        registry.registerAgent(ALICE_URI);
        assertEq(
            registry.totalAgents(),
            1,
            "totalAgents should be 1 after first registration"
        );

        vm.prank(bob);
        registry.registerAgent(BOB_URI);
        assertEq(
            registry.totalAgents(),
            2,
            "totalAgents should be 2 after second registration"
        );
    }

    // ──────────────────────────────────────────────
    //  Transfer Restrictions (Non-owner cannot transfer)
    // ──────────────────────────────────────────────

    /// @notice Test that a non-owner cannot transfer a token they do not own.
    function test_transferFrom_revertsForNonOwner() public {
        // Alice registers an agent
        vm.prank(alice);
        uint256 agentId = registry.registerAgent(ALICE_URI);

        // Bob (not the owner or approved) tries to transfer Alice's token
        vm.prank(bob);
        vm.expectRevert();
        registry.transferFrom(alice, bob, agentId);
    }

    /// @notice Test that a non-owner cannot safeTransferFrom a token they do not own.
    function test_safeTransferFrom_revertsForNonOwner() public {
        // Alice registers an agent
        vm.prank(alice);
        uint256 agentId = registry.registerAgent(ALICE_URI);

        // Bob (not the owner or approved) tries to safeTransfer Alice's token
        vm.prank(bob);
        vm.expectRevert();
        registry.safeTransferFrom(alice, bob, agentId);
    }

    /// @notice Test that the actual owner CAN transfer their own token.
    function test_transferFrom_succeedsForOwner() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent(ALICE_URI);

        // Alice transfers her token to Bob
        vm.prank(alice);
        registry.transferFrom(alice, bob, agentId);

        assertEq(
            registry.ownerOf(agentId),
            bob,
            "Bob should now own the agent"
        );
    }

    /// @notice Test that an approved operator can transfer a token.
    function test_transferFrom_succeedsForApproved() public {
        vm.prank(alice);
        uint256 agentId = registry.registerAgent(ALICE_URI);

        // Alice approves Bob
        vm.prank(alice);
        registry.approve(bob, agentId);

        // Bob transfers as approved operator
        vm.prank(bob);
        registry.transferFrom(alice, bob, agentId);

        assertEq(
            registry.ownerOf(agentId),
            bob,
            "Bob should now own the agent"
        );
    }

    // ──────────────────────────────────────────────
    //  ERC-721 Metadata
    // ──────────────────────────────────────────────

    /// @notice Test that the ERC-721 name is correct.
    function test_name() public view {
        assertEq(registry.name(), "AgentIdentity");
    }

    /// @notice Test that the ERC-721 symbol is correct.
    function test_symbol() public view {
        assertEq(registry.symbol(), "AGENTID");
    }

    // ──────────────────────────────────────────────
    //  Ownership
    // ──────────────────────────────────────────────

    /// @notice Test that the deployer is the contract owner.
    function test_owner_isDeployer() public view {
        assertEq(
            registry.owner(),
            deployer,
            "Deployer should be the contract owner"
        );
    }
}
