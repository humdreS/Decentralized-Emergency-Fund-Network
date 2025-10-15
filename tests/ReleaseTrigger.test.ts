import { describe, it, expect, beforeEach } from "vitest";
import { stringUtf8CV, uintCV } from "@stacks/transactions";

const ERR_NOT_VERIFIED = 100;
const ERR_INSUFFICIENT_FUNDS = 101;
const ERR_INVALID_BENEFICIARY = 102;
const ERR_INVALID_SEVERITY = 103;
const ERR_INVALID_ALERT_ID = 104;
const ERR_INVALID_AMOUNT = 105;
const ERR_INVALID_REGION = 106;
const ERR_INVALID_THRESHOLD = 107;
const ERR_RELEASE_ALREADY_EXECUTED = 108;
const ERR_NOT_AUTHORIZED = 109;
const ERR_INVALID_TIMESTAMP = 110;
const ERR_INVALID_SCALE_FACTOR = 111;
const ERR_INVALID_MAX_RELEASE = 112;
const ERR_INVALID_MIN_RELEASE = 113;
const ERR_INVALID_BENEFICIARY_COUNT = 114;
const ERR_INVALID_DISASTER_TYPE = 115;
const ERR_INVALID_VERIFICATION_COUNT = 116;
const ERR_INVALID_POOL_BALANCE = 117;
const ERR_INVALID_RELEASE_PERCENT = 118;
const ERR_INVALID_GRACE_PERIOD = 119;
const ERR_INVALID_LOCATION = 120;
const ERR_INVALID_CURRENCY = 121;
const ERR_INVALID_STATUS = 122;
const ERR_MAX_RELEASES_EXCEEDED = 123;
const ERR_INVALID_UPDATE_PARAM = 124;
const ERR_AUTHORITY_NOT_VERIFIED = 125;

interface Release {
  alertId: number;
  severity: number;
  region: string;
  amountReleased: number;
  timestamp: number;
  executor: string;
  disasterType: string;
  verificationCount: number;
  status: boolean;
  beneficiaryCount: number;
}

interface ReleaseUpdate {
  updateSeverity: number;
  updateAmount: number;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

interface VerifiedAlert {
  severity: number;
  region: string;
  disasterType: string;
  verificationCount: number;
}

class ReleaseTriggerMock {
  state: {
    nextReleaseId: number;
    maxReleases: number;
    releaseFee: number;
    authorityContract: string | null;
    oracleVerificationContract: string;
    fundPoolContract: string;
    beneficiaryRegistryContract: string;
    releases: Map<number, Release>;
    releaseUpdates: Map<number, ReleaseUpdate>;
    releasesByAlert: Map<number, number>;
  } = {
    nextReleaseId: 0,
    maxReleases: 1000,
    releaseFee: 100,
    authorityContract: null,
    oracleVerificationContract: "SP000000000000000000002Q6VF78.bogus-oracle",
    fundPoolContract: "SP000000000000000000002Q6VF78.bogus-pool",
    beneficiaryRegistryContract: "SP000000000000000000002Q6VF78.bogus-registry",
    releases: new Map(),
    releaseUpdates: new Map(),
    releasesByAlert: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  authorities: Set<string> = new Set(["ST1TEST"]);
  stxTransfers: Array<{ amount: number; from: string; to: string | null }> = [];
  mockedAlerts: Map<number, VerifiedAlert> = new Map();
  mockedPoolBalance: number = 10000;
  mockedBeneficiaries: Map<string, string[]> = new Map();

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextReleaseId: 0,
      maxReleases: 1000,
      releaseFee: 100,
      authorityContract: null,
      oracleVerificationContract: "SP000000000000000000002Q6VF78.bogus-oracle",
      fundPoolContract: "SP000000000000000000002Q6VF78.bogus-pool",
      beneficiaryRegistryContract: "SP000000000000000000002Q6VF78.bogus-registry",
      releases: new Map(),
      releaseUpdates: new Map(),
      releasesByAlert: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.authorities = new Set(["ST1TEST"]);
    this.stxTransfers = [];
    this.mockedAlerts = new Map();
    this.mockedPoolBalance = 10000;
    this.mockedBeneficiaries = new Map();
  }

  setAuthorityContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.authorityContract !== null) {
      return { ok: false, value: false };
    }
    this.state.authorityContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setReleaseFee(newFee: number): Result<boolean> {
    if (!this.state.authorityContract) return { ok: false, value: false };
    this.state.releaseFee = newFee;
    return { ok: true, value: true };
  }

  mockAlert(alertId: number, alert: VerifiedAlert) {
    this.mockedAlerts.set(alertId, alert);
  }

  mockPoolBalance(balance: number) {
    this.mockedPoolBalance = balance;
  }

  mockBeneficiaries(region: string, beneficiaries: string[]) {
    this.mockedBeneficiaries.set(region, beneficiaries);
  }

  getVerifiedAlert(alertId: number): Result<VerifiedAlert> {
    const alert = this.mockedAlerts.get(alertId);
    if (!alert) return { ok: false, value: {} as VerifiedAlert };
    return { ok: true, value: alert };
  }

  getPoolBalance(): Result<number> {
    return { ok: true, value: this.mockedPoolBalance };
  }

  withdrawFromPool(amount: number, recipient: string): Result<boolean> {
    if (amount > this.mockedPoolBalance) return { ok: false, value: false };
    this.mockedPoolBalance -= amount;
    return { ok: true, value: true };
  }

  getBeneficiariesForRegion(region: string): Result<string[]> {
    const bens = this.mockedBeneficiaries.get(region) || [];
    return { ok: true, value: bens };
  }

  executeRelease(alertId: number, scaleFactor: number): Result<number> {
    if (this.state.nextReleaseId >= this.state.maxReleases) return { ok: false, value: ERR_MAX_RELEASES_EXCEEDED };
    if (alertId <= 0) return { ok: false, value: ERR_INVALID_ALERT_ID };
    const verifiedAlertResult = this.getVerifiedAlert(alertId);
    if (!verifiedAlertResult.ok) return { ok: false, value: ERR_NOT_VERIFIED };
    const verifiedAlert = verifiedAlertResult.value;
    const severity = verifiedAlert.severity;
    if (severity < 5 || severity > 10) return { ok: false, value: ERR_INVALID_SEVERITY };
    const region = verifiedAlert.region;
    if (!region || region.length > 100) return { ok: false, value: ERR_INVALID_REGION };
    if (scaleFactor <= 0 || scaleFactor > 1000) return { ok: false, value: ERR_INVALID_SCALE_FACTOR };
    const disasterType = verifiedAlert.disasterType;
    if (!["earthquake", "flood", "wildfire", "hurricane"].includes(disasterType)) return { ok: false, value: ERR_INVALID_DISASTER_TYPE };
    const verificationCount = verifiedAlert.verificationCount;
    if (verificationCount <= 0) return { ok: false, value: ERR_INVALID_VERIFICATION_COUNT };
    const poolBalanceResult = this.getPoolBalance();
    if (!poolBalanceResult.ok) return { ok: false, value: ERR_INSUFFICIENT_FUNDS };
    const poolBalance = poolBalanceResult.value;
    if (poolBalance <= 0) return { ok: false, value: ERR_INVALID_POOL_BALANCE };
    const beneficiariesResult = this.getBeneficiariesForRegion(region);
    if (!beneficiariesResult.ok) return { ok: false, value: ERR_INVALID_BENEFICIARY };
    const beneficiaries = beneficiariesResult.value;
    const beneficiaryCount = beneficiaries.length;
    if (beneficiaryCount <= 0 || beneficiaryCount > 50) return { ok: false, value: ERR_INVALID_BENEFICIARY_COUNT };
    if (this.state.releasesByAlert.has(alertId)) return { ok: false, value: ERR_RELEASE_ALREADY_EXECUTED };
    if (!this.state.authorityContract) return { ok: false, value: ERR_AUTHORITY_NOT_VERIFIED };

    this.stxTransfers.push({ amount: this.state.releaseFee, from: this.caller, to: this.state.authorityContract });

    const releaseAmount = Math.floor((poolBalance * severity * scaleFactor) / 1000);
    const amountPerBen = Math.floor(releaseAmount / beneficiaryCount);
    for (const ben of beneficiaries) {
      this.withdrawFromPool(amountPerBen, ben);
    }

    const id = this.state.nextReleaseId;
    const release: Release = {
      alertId,
      severity,
      region,
      amountReleased: releaseAmount,
      timestamp: this.blockHeight,
      executor: this.caller,
      disasterType,
      verificationCount,
      status: true,
      beneficiaryCount,
    };
    this.state.releases.set(id, release);
    this.state.releasesByAlert.set(alertId, id);
    this.state.nextReleaseId++;
    return { ok: true, value: id };
  }

  getRelease(id: number): Release | null {
    return this.state.releases.get(id) || null;
  }

  updateRelease(id: number, updateSeverity: number, updateAmount: number): Result<boolean> {
    const release = this.state.releases.get(id);
    if (!release) return { ok: false, value: false };
    if (release.executor !== this.caller) return { ok: false, value: false };
    if (updateSeverity < 5 || updateSeverity > 10) return { ok: false, value: false };
    if (updateAmount <= 0) return { ok: false, value: false };

    const updated: Release = {
      ...release,
      severity: updateSeverity,
      amountReleased: updateAmount,
      timestamp: this.blockHeight,
    };
    this.state.releases.set(id, updated);
    this.state.releaseUpdates.set(id, {
      updateSeverity,
      updateAmount,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  getReleaseCount(): Result<number> {
    return { ok: true, value: this.state.nextReleaseId };
  }

  checkReleaseExistence(alertId: number): Result<boolean> {
    return { ok: true, value: this.state.releasesByAlert.has(alertId) };
  }
}

describe("ReleaseTrigger", () => {
  let contract: ReleaseTriggerMock;

  beforeEach(() => {
    contract = new ReleaseTriggerMock();
    contract.reset();
  });

  it("executes release successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.mockAlert(1, { severity: 7, region: "RegionA", disasterType: "earthquake", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", ["ST3BEN1", "ST4BEN2"]);
    const result = contract.executeRelease(1, 100);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);

    const release = contract.getRelease(0);
    expect(release?.alertId).toBe(1);
    expect(release?.severity).toBe(7);
    expect(release?.region).toBe("RegionA");
    expect(release?.disasterType).toBe("earthquake");
    expect(release?.verificationCount).toBe(5);
    expect(release?.beneficiaryCount).toBe(2);
    expect(release?.status).toBe(true);
    expect(contract.stxTransfers).toEqual([{ amount: 100, from: "ST1TEST", to: "ST2TEST" }]);
    expect(contract.mockedPoolBalance).toBeLessThan(10000);
  });

  it("rejects duplicate release for same alert", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.mockAlert(1, { severity: 7, region: "RegionA", disasterType: "earthquake", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", ["ST3BEN1"]);
    contract.executeRelease(1, 100);
    const result = contract.executeRelease(1, 100);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_RELEASE_ALREADY_EXECUTED);
  });

  it("rejects invalid severity", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.mockAlert(1, { severity: 3, region: "RegionA", disasterType: "earthquake", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", ["ST3BEN1"]);
    const result = contract.executeRelease(1, 100);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_SEVERITY);
  });

  it("rejects without authority contract", () => {
    contract.mockAlert(1, { severity: 7, region: "RegionA", disasterType: "earthquake", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", ["ST3BEN1"]);
    const result = contract.executeRelease(1, 100);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_AUTHORITY_NOT_VERIFIED);
  });

  it("rejects invalid disaster type", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.mockAlert(1, { severity: 7, region: "RegionA", disasterType: "invalid", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", ["ST3BEN1"]);
    const result = contract.executeRelease(1, 100);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_DISASTER_TYPE);
  });

  it("updates release successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.mockAlert(1, { severity: 7, region: "RegionA", disasterType: "earthquake", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", ["ST3BEN1"]);
    contract.executeRelease(1, 100);
    const result = contract.updateRelease(0, 8, 5000);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const release = contract.getRelease(0);
    expect(release?.severity).toBe(8);
    expect(release?.amountReleased).toBe(5000);
    const update = contract.state.releaseUpdates.get(0);
    expect(update?.updateSeverity).toBe(8);
    expect(update?.updateAmount).toBe(5000);
    expect(update?.updater).toBe("ST1TEST");
  });

  it("rejects update for non-existent release", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.updateRelease(99, 8, 5000);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("rejects update by non-executor", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.mockAlert(1, { severity: 7, region: "RegionA", disasterType: "earthquake", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", ["ST3BEN1"]);
    contract.executeRelease(1, 100);
    contract.caller = "ST3FAKE";
    const result = contract.updateRelease(0, 8, 5000);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets release fee successfully", () => {
    contract.setAuthorityContract("ST2TEST");
    const result = contract.setReleaseFee(200);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.releaseFee).toBe(200);
    contract.mockAlert(1, { severity: 7, region: "RegionA", disasterType: "earthquake", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", ["ST3BEN1"]);
    contract.executeRelease(1, 100);
    expect(contract.stxTransfers).toEqual([{ amount: 200, from: "ST1TEST", to: "ST2TEST" }]);
  });

  it("rejects release fee change without authority", () => {
    const result = contract.setReleaseFee(200);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("returns correct release count", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.mockAlert(1, { severity: 7, region: "RegionA", disasterType: "earthquake", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", ["ST3BEN1"]);
    contract.executeRelease(1, 100);
    contract.mockAlert(2, { severity: 8, region: "RegionB", disasterType: "flood", verificationCount: 6 });
    contract.mockBeneficiaries("RegionB", ["ST4BEN2"]);
    contract.executeRelease(2, 200);
    const result = contract.getReleaseCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });

  it("checks release existence correctly", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.mockAlert(1, { severity: 7, region: "RegionA", disasterType: "earthquake", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", ["ST3BEN1"]);
    contract.executeRelease(1, 100);
    const result = contract.checkReleaseExistence(1);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    const result2 = contract.checkReleaseExistence(99);
    expect(result2.ok).toBe(true);
    expect(result2.value).toBe(false);
  });

  it("rejects release with zero beneficiaries", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.mockAlert(1, { severity: 7, region: "RegionA", disasterType: "earthquake", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", []);
    const result = contract.executeRelease(1, 100);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INVALID_BENEFICIARY_COUNT);
  });

  it("rejects release with max releases exceeded", () => {
    contract.setAuthorityContract("ST2TEST");
    contract.state.maxReleases = 1;
    contract.mockAlert(1, { severity: 7, region: "RegionA", disasterType: "earthquake", verificationCount: 5 });
    contract.mockBeneficiaries("RegionA", ["ST3BEN1"]);
    contract.executeRelease(1, 100);
    contract.mockAlert(2, { severity: 8, region: "RegionB", disasterType: "flood", verificationCount: 6 });
    contract.mockBeneficiaries("RegionB", ["ST4BEN2"]);
    const result = contract.executeRelease(2, 200);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_MAX_RELEASES_EXCEEDED);
  });

  it("sets authority contract successfully", () => {
    const result = contract.setAuthorityContract("ST2TEST");
    expect(result.ok).toBe(true);
    expect(result.value).toBe(true);
    expect(contract.state.authorityContract).toBe("ST2TEST");
  });

  it("rejects invalid authority contract", () => {
    const result = contract.setAuthorityContract("SP000000000000000000002Q6VF78");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });
});