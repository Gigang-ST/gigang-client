import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  BANK_CHANGE_TRACKED_SINCE,
  isBankChange,
  isBankRegistered,
  maskAccountNo,
  resolveBankUpdatedAt,
} from "@/lib/bank-account";

describe("환급계좌 표시 규칙(#791)", () => {
  it("계좌번호가 있어야 등록이다 — 은행만 고른 건 미등록", () => {
    expect(isBankRegistered("3333123456789")).toBe(true);
    expect(isBankRegistered("")).toBe(false);
    expect(isBankRegistered(null)).toBe(false);
    expect(isBankRegistered("---")).toBe(false);
  });

  it("가리기는 끝 4자리만 남긴다", () => {
    expect(maskAccountNo("3333123456789")).toBe("•••• 6789");
    expect(maskAccountNo("123")).toBe("•••");
    expect(maskAccountNo(null)).toBe("");
  });

  it("변경 이력에서 계좌 칸 변경만 골라낸다(값이 masked 여도 키로 안다)", () => {
    expect(isBankChange({ bank_acct_no: { masked: true } })).toBe(true);
    expect(isBankChange({ bank_nm: { before: "국민", after: "신한" } })).toBe(true);
    expect(isBankChange({ mem_nm: { before: "a", after: "b" } })).toBe(false);
    expect(isBankChange(null)).toBe(false);
  });

  it("마지막 수정 시각 — 이력이 있으면 그중 최신", () => {
    expect(
      resolveBankUpdatedAt({
        registered: true,
        memCrtAt: "2026-01-01T00:00:00Z",
        bankChangeAts: ["2026-11-20T01:00:00Z", "2026-12-12T03:00:00Z", "2026-12-01T00:00:00Z"],
      }),
    ).toBe("2026-12-12T03:00:00Z");
  });

  it("이력이 없으면 추적 시작 뒤 가입자만 가입 시각으로, 그 전 가입자는 모른다(null)", () => {
    expect(resolveBankUpdatedAt({ registered: true, memCrtAt: "2026-12-01T00:00:00Z", bankChangeAts: [] })).toBe(
      "2026-12-01T00:00:00Z",
    );
    expect(resolveBankUpdatedAt({ registered: true, memCrtAt: "2026-05-01T00:00:00Z", bankChangeAts: [] })).toBeNull();
    // 미등록이면 가입 시각을 수정 시각으로 내세우지 않는다
    expect(resolveBankUpdatedAt({ registered: false, memCrtAt: "2026-12-01T00:00:00Z", bankChangeAts: [] })).toBeNull();
    expect(Date.parse(BANK_CHANGE_TRACKED_SINCE)).not.toBeNaN();
  });
});

describe("계좌 칸 권한 회귀 방지(#791)", () => {
  it("getCurrentMember 관문은 mem_mst 를 `*` 로 읽지 않고, 계좌 칸도 고르지 않는다", () => {
    // 계좌 칸은 로그인 세션에 SELECT 권한이 없다 — `*` 나 계좌 칸이 끼면 모든 인증 화면이 permission denied 로 떨어진다.
    const src = readFileSync(join(process.cwd(), "lib/queries/app-member.ts"), "utf8");
    const code = src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
    expect(code).not.toMatch(/\.select\(\s*["'`]\*/);
    const cols = /MEM_MST_SELF_COLUMNS\s*=\s*"([^"]+)"/.exec(code)?.[1] ?? "";
    expect(cols).toContain("mem_id");
    expect(cols).not.toContain("bank_");
  });

  it("마이그레이션은 계좌 두 칸만 빼고 다시 준다", () => {
    const sql = readFileSync(
      join(process.cwd(), "supabase/migrations/20261217100100_mem_mst_bank_cols_select_revoke.sql"),
      "utf8",
    );
    expect(sql.startsWith("--")).toBe(true);
    expect(sql).toContain("SET lock_timeout = '3s';");
    expect(sql).toContain("REVOKE SELECT ON TABLE public.mem_mst FROM anon, authenticated;");
    expect(sql).toContain("column_name NOT IN ('bank_nm', 'bank_acct_no')");
  });
});
