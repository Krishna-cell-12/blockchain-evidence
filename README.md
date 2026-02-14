# EVID-DGC Blockchain Evidence (Hardhat 3 + Viem)

Blockchain notarization layer for the EVID-DGC system (Phase 2: True Blockchain Integration). Uses Hardhat 3 with the native Node.js test runner (`node:test`) and `viem`.

## Project Overview

- **Evidence.sol**: RBAC-protected evidence storage with OpenZeppelin `AccessControl`. Roles: `ADMIN_ROLE`, `INVESTIGATOR_ROLE`, `AUDITOR_ROLE`, `REVIEWER_ROLE`, `VIEWER_ROLE`, `OPERATOR_ROLE`, `GUARDIAN_ROLE`. Only accounts with `INVESTIGATOR_ROLE` may call `storeEvidence(caseId, evidenceHash, ipfsCid)`; anyone can call `getEvidence(caseId)` and `verifyEvidence(caseId, evidenceHash)`.
- Hardhat config (TypeScript, ESM) with Sepolia network using `PRIVATE_KEY` and `POLYGON_RPC_URL` (see [Environment](#environment)).
- Ignition deployment modules for Counter and Evidence.
- CI runs tests on every PR (`.github/workflows/blockchain-ci.yml`).

## Usage

### Running Tests

Run all tests (Solidity + Node.js):

```shell
npm test
```

or explicitly:

```shell
npx hardhat test
```

Run only Solidity or only Node.js tests:

```shell
npx hardhat test solidity
npx hardhat test nodejs
```

### Code Coverage

To generate and view coverage (Hardhat 3 built-in):

```shell
npx hardhat test --coverage
```

Reports are written to `coverage/html` and `coverage/lcov.info`. The Evidence contract suite is written for >80% coverage (Evidence.sol achieves full line coverage).

### Environment

For Sepolia (and deployment), create a `.env` file (do not commit it) with:

- `PRIVATE_KEY` – deployer/signer private key (with `0x` prefix).
- `POLYGON_RPC_URL` – RPC URL for Sepolia (e.g. Alchemy: `https://eth-sepolia.g.alchemy.com/v2/YOUR_KEY`, or `https://rpc.sepolia.org`).
- `ETHERSCAN_API_KEY` – for contract verification on [Etherscan](https://etherscan.io/myapikey).

Copy `.env.example` to `.env` and fill in values.

### Deployment

Deploy the Evidence contract to a local simulated chain:

```shell
npx hardhat ignition deploy ignition/modules/Evidence.js
```

Deploy to Sepolia (ensure `.env` has `PRIVATE_KEY` and `POLYGON_RPC_URL`):

```shell
npx hardhat ignition deploy --network sepolia ignition/modules/Evidence.js
```

**Deploy and verify on Etherscan in one step** (set `ETHERSCAN_API_KEY` in `.env`):

```shell
npx hardhat ignition deploy --network sepolia --verify ignition/modules/Evidence.js
```

Optional: use `hardhat-keystore` for the key:

```shell
npx hardhat keystore set SEPOLIA_PRIVATE_KEY
```

Then use the same network and module path as above.

---

## Phase 2 Verification

### 1. Test Alchemy Sepolia RPC connection

Verifies that `POLYGON_RPC_URL` (e.g. Alchemy Sepolia) is reachable and avoids 522/connection errors:

```shell
npx hardhat run scripts/testConnection.js --network sepolia
```

You should see the current Sepolia block number and "Connection test passed."

### 2. Deploy and verify Evidence on Sepolia

One-line command to deploy the Evidence contract and submit verification to Etherscan:

```shell
npx hardhat ignition deploy --network sepolia --verify ignition/modules/Evidence.js
```

Requires in `.env`: `PRIVATE_KEY`, `POLYGON_RPC_URL`, and `ETHERSCAN_API_KEY` (from [Etherscan API Keys](https://etherscan.io/myapikey)).

### 3. Check the verified contract on Etherscan

1. After deployment, note the **Deployed Address** printed by Ignition (e.g. `EvidenceModule#Evidence - 0x...`).
2. Open **Sepolia Etherscan**: [https://sepolia.etherscan.io](https://sepolia.etherscan.io).
3. Paste the contract address into the search bar and press Enter.
4. On the contract page, confirm:
   - **Contract** tab shows a green checkmark and "Contract Source Code Verified".
   - You can read **Read Contract** (e.g. `getEvidence`, `hasRole`) and **Write Contract** (with a connected wallet).

If verification failed, run the verify task manually (replace `DEPLOYED_ADDRESS` with the contract address):

```shell
npx hardhat verify --network sepolia DEPLOYED_ADDRESS
```

---

Counter example (local and Sepolia):

```shell
npx hardhat ignition deploy ignition/modules/Counter.ts
npx hardhat ignition deploy --network sepolia ignition/modules/Counter.ts
```
