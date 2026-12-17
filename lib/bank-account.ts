/**
 * 회원 환급계좌 — 화면·MCP 가 같이 쓰는 순수 규칙(#791). DB 는 `lib/bank-account-core.ts`.
 *
 * - 계좌는 `mem_mst.bank_nm` · `bank_acct_no`(숫자만 저장)에 있다. **예금주 칸은 없다** — 본인 계좌 화면이
 *   "프로필의 이름이 자동으로 적용"된다고 안내하므로 예금주 = 회원 이름(`mem_nm`)이다.
 * - "등록"은 계좌번호가 있을 때다. 은행만 고르고 번호를 비운 상태는 미등록으로 본다(돈을 보낼 수 없다).
 * - 마지막 수정 시각은 별도 칸이 없어 변경 이력(`chg_hist`)에서 읽는다 — 아래 `resolveBankUpdatedAt`.
 */

/**
 * 변경 이력(`chg_hist`)이 mem_mst 를 빠짐없이 쌓기 시작한 시점(KST 2026-11-12 0시, 운영 적용 뒤 여유를 둔 값).
 * 이보다 앞서 가입했고 그 뒤로 계좌를 안 바꾼 사람은 **언제 넣었는지 알 길이 없다** — 그때는 null.
 */
export const BANK_CHANGE_TRACKED_SINCE = "2026-11-11T15:00:00.000Z";

/** 계좌번호를 끝 4자리만 남기고 가린다. 4자리 이하면 전부 가린다. */
export function maskAccountNo(acctNo: string | null | undefined): string {
  const digits = (acctNo ?? "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length <= 4) return "•".repeat(digits.length);
  return `•••• ${digits.slice(-4)}`;
}

/** 계좌번호가 있으면 등록으로 본다. */
export function isBankRegistered(acctNo: string | null | undefined): boolean {
  return (acctNo ?? "").replace(/\D/g, "").length > 0;
}

/** 변경 이력 한 줄에 계좌 칸(은행·번호) 변경이 들어 있나. 값은 가려져(`masked`) 있어도 키는 남는다. */
export function isBankChange(chgColsJson: unknown): boolean {
  if (!chgColsJson || typeof chgColsJson !== "object") return false;
  const cols = chgColsJson as Record<string, unknown>;
  return "bank_nm" in cols || "bank_acct_no" in cols;
}

/**
 * 마지막 계좌 수정 시각.
 * 1) 변경 이력에 계좌 칸 변경이 있으면 그중 가장 최근.
 * 2) 없고, 등록돼 있고, 이력 추적 시작 뒤에 가입했으면 → 가입하며 넣은 것이라 회원 생성 시각.
 * 3) 그 밖은 모른다(null) — 이력 추적 전에 넣고 그 뒤로 안 바꾼 경우.
 */
export function resolveBankUpdatedAt(input: {
  registered: boolean;
  memCrtAt: string | null;
  bankChangeAts: string[];
}): string | null {
  if (input.bankChangeAts.length > 0) {
    return input.bankChangeAts.reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a));
  }
  if (input.registered && input.memCrtAt && Date.parse(input.memCrtAt) >= Date.parse(BANK_CHANGE_TRACKED_SINCE)) {
    return input.memCrtAt;
  }
  return null;
}

/** 감사 로그의 조회 경로. */
export type BankViewSource = "admin_ui" | "mcp";
/** 감사 로그의 조회 단위 — 회원 한 명 / 회비 프로젝트 환급 대상 한꺼번에. */
export type BankViewScope = "member" | "project";

/** 계좌 번호 없이 등록 상태만(감사 로그 없이 보여 줘도 되는 것). */
export type MemberBankStatus = {
  mem_id: string;
  mem_nm: string;
  registered: boolean;
  /** 마지막 계좌 수정 시각(timestamptz). 모르면 null */
  updated_at: string | null;
};

/** 계좌 전체 — 감사 로그를 남긴 뒤에만 만든다. */
export type MemberBankAccount = MemberBankStatus & {
  bank_nm: string | null;
  bank_acct_no: string | null;
  /** 예금주 = 회원 이름 */
  holder_nm: string;
};

/** MCP 응답 모양(영문 키). 계좌 칸 이름은 이 파일·코어에만 둔다 — `lib/mcp/` 는 칸 이름을 갖지 않는다(정적 스캔 테스트). */
export function bankAccountToJson(a: MemberBankAccount) {
  return {
    member_id: a.mem_id,
    member_name: a.mem_nm,
    registered: a.registered,
    bank_name: a.bank_nm,
    account_no: a.bank_acct_no,
    holder_name: a.holder_nm,
    updated_at: a.updated_at,
  };
}
