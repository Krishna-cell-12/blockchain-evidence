/**
 * Phase 2: Test Alchemy Sepolia RPC connection.
 * Run: npx hardhat run scripts/testConnection.js --network sepolia
 * Ensures POLYGON_RPC_URL (e.g. Alchemy Sepolia) is reachable and 522 is resolved.
 */
import { network } from "hardhat";

const { viem, networkName } = await network.connect();
const publicClient = await viem.getPublicClient();

console.log(`Testing RPC connection to ${networkName}...`);
const blockNumber = await publicClient.getBlockNumber();
console.log(`Current block number: ${blockNumber}`);
console.log("Connection test passed.");
