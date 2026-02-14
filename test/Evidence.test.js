import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { keccak256 as viemKeccak256, stringToHex } from "viem";
import { network } from "hardhat";

/** bytes32 as 0x-prefixed hex for ABI encoding */
function roleHash(str) {
  return viemKeccak256(stringToHex(str));
}

describe("Evidence", async function () {
  const { viem } = await network.connect();
  const publicClient = await viem.getPublicClient();
  const [deployer, investigator, other] = await viem.getWalletClients();

  const DEFAULT_ADMIN_ROLE =
    "0x0000000000000000000000000000000000000000000000000000000000000000";
  const ADMIN_ROLE = roleHash("ADMIN_ROLE");
  const INVESTIGATOR_ROLE = roleHash("INVESTIGATOR_ROLE");
  const AUDITOR_ROLE = roleHash("AUDITOR_ROLE");

  async function deployEvidence() {
    const evidence = await viem.deployContract("Evidence");
    await evidence.write.grantRole([INVESTIGATOR_ROLE, investigator.account.address]);
    return evidence;
  }

  describe("deployment and roles", function () {
    it("deploys with deployer as default admin and admin role", async function () {
      const evidence = await viem.deployContract("Evidence");
      const hasDefaultAdmin = await evidence.read.hasRole([
        DEFAULT_ADMIN_ROLE,
        deployer.account.address,
      ]);
      const hasAdmin = await evidence.read.hasRole([
        ADMIN_ROLE,
        deployer.account.address,
      ]);
      assert.equal(hasDefaultAdmin, true);
      assert.equal(hasAdmin, true);
    });

    it("exposes ADMIN_ROLE constant", async function () {
      const evidence = await viem.deployContract("Evidence");
      const role = await evidence.read.ADMIN_ROLE();
      assert.equal(role, ADMIN_ROLE);
    });

    it("exposes INVESTIGATOR_ROLE constant", async function () {
      const evidence = await viem.deployContract("Evidence");
      const role = await evidence.read.INVESTIGATOR_ROLE();
      assert.equal(role, INVESTIGATOR_ROLE);
    });

    it("exposes AUDITOR_ROLE constant", async function () {
      const evidence = await viem.deployContract("Evidence");
      const role = await evidence.read.AUDITOR_ROLE();
      assert.equal(role, AUDITOR_ROLE);
    });

    it("exposes REVIEWER_ROLE constant", async function () {
      const evidence = await viem.deployContract("Evidence");
      const role = await evidence.read.REVIEWER_ROLE();
      assert.equal(role, roleHash("REVIEWER_ROLE"));
    });

    it("exposes VIEWER_ROLE constant", async function () {
      const evidence = await viem.deployContract("Evidence");
      const role = await evidence.read.VIEWER_ROLE();
      assert.equal(role, roleHash("VIEWER_ROLE"));
    });

    it("exposes OPERATOR_ROLE constant", async function () {
      const evidence = await viem.deployContract("Evidence");
      const role = await evidence.read.OPERATOR_ROLE();
      assert.equal(role, roleHash("OPERATOR_ROLE"));
    });

    it("exposes GUARDIAN_ROLE constant", async function () {
      const evidence = await viem.deployContract("Evidence");
      const role = await evidence.read.GUARDIAN_ROLE();
      assert.equal(role, roleHash("GUARDIAN_ROLE"));
    });
  });

  describe("storeEvidence", function () {
    it("allows account with INVESTIGATOR_ROLE to store evidence", async function () {
      const evidence = await deployEvidence();
      const caseId = 1n;
      const hash = "0xabcd1234";
      const cid = "QmTest";
      await evidence.write.storeEvidence([caseId, hash, cid], {
        account: investigator.account.address,
      });
      const [storedHash, storedCid, timestamp, exists] =
        await evidence.read.getEvidence([caseId]);
      assert.equal(storedHash, hash);
      assert.equal(storedCid, cid);
      assert.equal(exists, true);
      assert.ok(timestamp > 0n);
    });

    it("reverts when caller does not have INVESTIGATOR_ROLE", async function () {
      const evidence = await deployEvidence();
      await assert.rejects(
        () =>
          evidence.write.storeEvidence(
            [1n, "0xhash", "QmCid"],
            { account: other.account.address }
          ),
        (err) =>
          err.message?.includes("AccessControlUnauthorizedAccount") ||
          err.message?.includes("unauthorized") ||
          err.shortMessage?.includes("AccessControl")
      );
    });

    it("reverts when deployer has not granted INVESTIGATOR_ROLE to caller", async function () {
      const evidence = await viem.deployContract("Evidence");
      await assert.rejects(
        () =>
          evidence.write.storeEvidence(
            [1n, "0xhash", "QmCid"],
            { account: other.account.address }
          ),
        (err) =>
          err.message?.includes("AccessControlUnauthorizedAccount") ||
          err.message?.includes("unauthorized") ||
          err.shortMessage?.includes("AccessControl")
      );
    });

    it("allows storing evidence for multiple case IDs", async function () {
      const evidence = await deployEvidence();
      await evidence.write.storeEvidence(
        [1n, "hash1", "Qm1"],
        { account: investigator.account.address }
      );
      await evidence.write.storeEvidence(
        [2n, "hash2", "Qm2"],
        { account: investigator.account.address }
      );
      const [, , , exists1] = await evidence.read.getEvidence([1n]);
      const [, , , exists2] = await evidence.read.getEvidence([2n]);
      assert.equal(exists1, true);
      assert.equal(exists2, true);
    });

    it("overwrites evidence when storing again for same caseId", async function () {
      const evidence = await deployEvidence();
      await evidence.write.storeEvidence(
        [1n, "oldHash", "QmOld"],
        { account: investigator.account.address }
      );
      await evidence.write.storeEvidence(
        [1n, "newHash", "QmNew"],
        { account: investigator.account.address }
      );
      const [hash, cid] = await evidence.read.getEvidence([1n]);
      assert.equal(hash, "newHash");
      assert.equal(cid, "QmNew");
    });
  });

  describe("getEvidence", function () {
    it("returns empty record for non-existent case", async function () {
      const evidence = await deployEvidence();
      const [hash, cid, timestamp, exists] =
        await evidence.read.getEvidence([999n]);
      assert.equal(hash, "");
      assert.equal(cid, "");
      assert.equal(timestamp, 0n);
      assert.equal(exists, false);
    });

    it("returns stored evidence after storeEvidence", async function () {
      const evidence = await deployEvidence();
      const caseId = 42n;
      const hash = "sha256hex";
      const ipfsCid = "QmXyz";
      await evidence.write.storeEvidence([caseId, hash, ipfsCid], {
        account: investigator.account.address,
      });
      const [h, c, ts, exists] = await evidence.read.getEvidence([caseId]);
      assert.equal(h, hash);
      assert.equal(c, ipfsCid);
      assert.equal(exists, true);
      assert.ok(ts > 0n);
    });

    it("getEvidence is view and callable by any account", async function () {
      const evidence = await deployEvidence();
      await evidence.write.storeEvidence([1n, "h", "c"], {
        account: investigator.account.address,
      });
      const [, , , exists] = await evidence.read.getEvidence([1n], {
        account: other.account.address,
      });
      assert.equal(exists, true);
    });
  });

  describe("verifyEvidence", function () {
    it("returns false for non-existent case", async function () {
      const evidence = await deployEvidence();
      const ok = await evidence.read.verifyEvidence([999n, "any"]);
      assert.equal(ok, false);
    });

    it("returns false when hash does not match", async function () {
      const evidence = await deployEvidence();
      await evidence.write.storeEvidence([1n, "correctHash", "Qm"], {
        account: investigator.account.address,
      });
      const ok = await evidence.read.verifyEvidence([1n, "wrongHash"]);
      assert.equal(ok, false);
    });

    it("returns true when hash matches stored", async function () {
      const evidence = await deployEvidence();
      const hash = "matchingHash";
      await evidence.write.storeEvidence([1n, hash, "Qm"], {
        account: investigator.account.address,
      });
      const ok = await evidence.read.verifyEvidence([1n, hash]);
      assert.equal(ok, true);
    });

    it("returns false for empty string hash when stored is non-empty", async function () {
      const evidence = await deployEvidence();
      await evidence.write.storeEvidence([1n, "nonEmpty", "Qm"], {
        account: investigator.account.address,
      });
      const ok = await evidence.read.verifyEvidence([1n, ""]);
      assert.equal(ok, false);
    });

    it("returns true when both stored and provided hashes are empty", async function () {
      const evidence = await deployEvidence();
      await evidence.write.storeEvidence([1n, "", "Qm"], {
        account: investigator.account.address,
      });
      const ok = await evidence.read.verifyEvidence([1n, ""]);
      assert.equal(ok, true);
    });
  });

  describe("hasEvidence", function () {
    it("returns false for case with no evidence", async function () {
      const evidence = await deployEvidence();
      const has = await evidence.read.hasEvidence([100n]);
      assert.equal(has, false);
    });

    it("returns true after storeEvidence", async function () {
      const evidence = await deployEvidence();
      await evidence.write.storeEvidence([1n, "h", "c"], {
        account: investigator.account.address,
      });
      const has = await evidence.read.hasEvidence([1n]);
      assert.equal(has, true);
    });
  });

  describe("EvidenceStored event", function () {
    it("emits EvidenceStored with caseId, hash, ipfsCid, timestamp", async function () {
      const evidence = await deployEvidence();
      const caseId = 7n;
      const hash = "eventHash";
      const cid = "QmEvent";
      const tx = await evidence.write.storeEvidence([caseId, hash, cid], {
        account: investigator.account.address,
      });
      const receipt = await publicClient.waitForTransactionReceipt({
        hash: tx,
      });
      const block = await publicClient.getBlock({
        blockNumber: receipt.blockNumber,
      });
      await viem.assertions.emitWithArgs(
        Promise.resolve(tx),
        evidence,
        "EvidenceStored",
        [caseId, hash, cid, block.timestamp]
      );
    });

    it("EvidenceStored caseId is indexed and queryable", async function () {
      const evidence = await deployEvidence();
      const deploymentBlock = await publicClient.getBlockNumber();
      await evidence.write.storeEvidence([11n, "a", "b"], {
        account: investigator.account.address,
      });
      const events = await publicClient.getContractEvents({
        address: evidence.address,
        abi: evidence.abi,
        eventName: "EvidenceStored",
        fromBlock: deploymentBlock,
        strict: true,
      });
      assert.ok(events.length >= 1);
      const last = events[events.length - 1];
      assert.equal(last.args.caseId, 11n);
      assert.equal(last.args.evidenceHash, "a");
      assert.equal(last.args.ipfsCid, "b");
    });
  });

  describe("RBAC grant and revoke", function () {
    it("admin can grant INVESTIGATOR_ROLE to an account", async function () {
      const evidence = await viem.deployContract("Evidence");
      await evidence.write.grantRole([
        INVESTIGATOR_ROLE,
        other.account.address,
      ]);
      const has = await evidence.read.hasRole([
        INVESTIGATOR_ROLE,
        other.account.address,
      ]);
      assert.equal(has, true);
    });

    it("admin can revoke INVESTIGATOR_ROLE", async function () {
      const evidence = await deployEvidence();
      await evidence.write.revokeRole([
        INVESTIGATOR_ROLE,
        investigator.account.address,
      ]);
      const has = await evidence.read.hasRole([
        INVESTIGATOR_ROLE,
        investigator.account.address,
      ]);
      assert.equal(has, false);
    });

    it("non-admin cannot grant INVESTIGATOR_ROLE", async function () {
      const evidence = await deployEvidence();
      await assert.rejects(
        () =>
          evidence.write.grantRole([INVESTIGATOR_ROLE, other.account.address], {
            account: other.account.address,
          }),
        (err) =>
          err.message?.includes("AccessControlUnauthorizedAccount") ||
          err.shortMessage?.includes("AccessControl")
      );
    });

    it("investigator without admin role cannot grant role", async function () {
      const evidence = await deployEvidence();
      const [,, third] = await viem.getWalletClients();
      await assert.rejects(
        () =>
          evidence.write.grantRole([INVESTIGATOR_ROLE, third.account.address], {
            account: investigator.account.address,
          }),
        (err) =>
          err.message?.includes("AccessControlUnauthorizedAccount") ||
          err.shortMessage?.includes("AccessControl")
      );
    });
  });

  describe("role admin hierarchy", function () {
    it("INVESTIGATOR_ROLE admin is ADMIN_ROLE", async function () {
      const evidence = await viem.deployContract("Evidence");
      const adminRole = await evidence.read.getRoleAdmin([INVESTIGATOR_ROLE]);
      assert.equal(adminRole, ADMIN_ROLE);
    });

    it("DEFAULT_ADMIN_ROLE is admin for ADMIN_ROLE", async function () {
      const evidence = await viem.deployContract("Evidence");
      const adminRole = await evidence.read.getRoleAdmin([ADMIN_ROLE]);
      assert.equal(adminRole, DEFAULT_ADMIN_ROLE);
    });
  });

  describe("edge cases", function () {
    it("storeEvidence accepts long hash and ipfsCid strings", async function () {
      const evidence = await deployEvidence();
      const longHash =
        "0x" + "a".repeat(60) + "b".repeat(4);
      const longCid = "Qm" + "z".repeat(40);
      await evidence.write.storeEvidence([100n, longHash, longCid], {
        account: investigator.account.address,
      });
      const [h, c, , exists] = await evidence.read.getEvidence([100n]);
      assert.equal(exists, true);
      assert.equal(h, longHash);
      assert.equal(c, longCid);
    });

    it("verifyEvidence is callable by any account", async function () {
      const evidence = await deployEvidence();
      await evidence.write.storeEvidence([1n, "h", "c"], {
        account: investigator.account.address,
      });
      const ok = await evidence.read.verifyEvidence([1n, "h"], {
        account: other.account.address,
      });
      assert.equal(ok, true);
    });
  });
});
