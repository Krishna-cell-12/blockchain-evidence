// SPDX-License-Identifier: Apache-2.0
pragma solidity ^0.8.28;

import "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title Evidence
 * @notice Blockchain notarization layer for EVID-DGC evidence storage with RBAC.
 * @dev Uses OpenZeppelin AccessControl for ADMIN_ROLE, INVESTIGATOR_ROLE, and extended roles.
 */
contract Evidence is AccessControl {
    /// @notice Role identifiers for the 8-role EVID-DGC system
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");
    bytes32 public constant INVESTIGATOR_ROLE = keccak256("INVESTIGATOR_ROLE");
    bytes32 public constant AUDITOR_ROLE = keccak256("AUDITOR_ROLE");
    bytes32 public constant REVIEWER_ROLE = keccak256("REVIEWER_ROLE");
    bytes32 public constant VIEWER_ROLE = keccak256("VIEWER_ROLE");
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");
    bytes32 public constant GUARDIAN_ROLE = keccak256("GUARDIAN_ROLE");

    struct EvidenceRecord {
        string evidenceHash;
        string ipfsCid;
        uint256 timestamp;
        bool exists;
    }

    /// @notice caseId => evidence record (one record per case; last store wins)
    mapping(uint256 => EvidenceRecord) private _evidenceByCase;

    /// @notice Emitted when evidence is stored for a case.
    /// @param caseId Indexed case identifier
    /// @param evidenceHash Hash of the evidence
    /// @param ipfsCid IPFS content identifier
    /// @param timestamp Block timestamp at storage time
    event EvidenceStored(
        uint256 indexed caseId,
        string evidenceHash,
        string ipfsCid,
        uint256 timestamp
    );

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
        _setRoleAdmin(INVESTIGATOR_ROLE, ADMIN_ROLE);
        _setRoleAdmin(AUDITOR_ROLE, ADMIN_ROLE);
        _setRoleAdmin(REVIEWER_ROLE, ADMIN_ROLE);
        _setRoleAdmin(VIEWER_ROLE, ADMIN_ROLE);
        _setRoleAdmin(OPERATOR_ROLE, ADMIN_ROLE);
        _setRoleAdmin(GUARDIAN_ROLE, ADMIN_ROLE);
    }

    /**
     * @notice Store evidence for a case. Restricted to INVESTIGATOR_ROLE.
     * @param caseId Case identifier
     * @param evidenceHash Hash of the evidence (e.g. SHA-256 hex)
     * @param ipfsCid IPFS content identifier for the asset
     */
    function storeEvidence(
        uint256 caseId,
        string calldata evidenceHash,
        string calldata ipfsCid
    ) external onlyRole(INVESTIGATOR_ROLE) {
        uint256 ts = block.timestamp;
        _evidenceByCase[caseId] = EvidenceRecord({
            evidenceHash: evidenceHash,
            ipfsCid: ipfsCid,
            timestamp: ts,
            exists: true
        });
        emit EvidenceStored(caseId, evidenceHash, ipfsCid, ts);
    }

    /**
     * @notice Get the stored evidence for a case.
     * @param caseId Case identifier
     * @return evidenceHash Stored hash
     * @return ipfsCid Stored IPFS CID
     * @return timestamp Storage timestamp
     * @return exists Whether a record exists for this case
     */
    function getEvidence(
        uint256 caseId
    )
        external
        view
        returns (string memory evidenceHash, string memory ipfsCid, uint256 timestamp, bool exists)
    {
        EvidenceRecord storage r = _evidenceByCase[caseId];
        return (r.evidenceHash, r.ipfsCid, r.timestamp, r.exists);
    }

    /**
     * @notice Verify that the given hash matches the stored evidence for the case.
     * @param caseId Case identifier
     * @param evidenceHash Hash to verify
     * @return True if a record exists and the hash matches
     */
    function verifyEvidence(
        uint256 caseId,
        string calldata evidenceHash
    ) external view returns (bool) {
        EvidenceRecord storage r = _evidenceByCase[caseId];
        if (!r.exists) return false;
        return keccak256(bytes(r.evidenceHash)) == keccak256(bytes(evidenceHash));
    }

    /**
     * @notice Check if evidence exists for a case.
     * @param caseId Case identifier
     */
    function hasEvidence(uint256 caseId) external view returns (bool) {
        return _evidenceByCase[caseId].exists;
    }
}
