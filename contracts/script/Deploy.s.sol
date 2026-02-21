// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {Script, console} from "forge-std/Script.sol";
import {AgentIdentityRegistry} from "../src/AgentIdentityRegistry.sol";
import {AgentReputationRegistry} from "../src/AgentReputationRegistry.sol";
import {AgentValidationRegistry} from "../src/AgentValidationRegistry.sol";

/**
 * @title Deploy
 * @notice Foundry deployment script for the full ERC-8004 trust-layer stack.
 * @dev Deploys AgentIdentityRegistry, AgentReputationRegistry, and
 *      AgentValidationRegistry in sequence and logs their addresses.
 *
 *      Usage:
 *        forge script script/Deploy.s.sol --rpc-url <RPC_URL> --broadcast
 *
 *      Environment variables:
 *        REPUTATION_UPDATER – address authorized to update reputation scores.
 *                             Defaults to the deployer if not set.
 */
contract Deploy is Script {
    function run() external {
        // Read the reputation updater from env, defaulting to the deployer.
        address reputationUpdater = vm.envOr("REPUTATION_UPDATER", msg.sender);

        vm.startBroadcast();

        // 1. Identity Registry
        AgentIdentityRegistry identity = new AgentIdentityRegistry();
        console.log("AgentIdentityRegistry deployed at:", address(identity));

        // 2. Reputation Registry
        AgentReputationRegistry reputation = new AgentReputationRegistry(
            reputationUpdater
        );
        console.log(
            "AgentReputationRegistry deployed at:",
            address(reputation)
        );
        console.log("  reputationUpdater:", reputationUpdater);

        // 3. Validation Registry
        AgentValidationRegistry validation = new AgentValidationRegistry();
        console.log(
            "AgentValidationRegistry deployed at:",
            address(validation)
        );

        vm.stopBroadcast();
    }
}
