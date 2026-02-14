import { buildModule } from "@nomicfoundation/hardhat-ignition/modules";

export default buildModule("EvidenceModule", (m) => {
  const evidence = m.contract("Evidence");
  return { evidence };
});
