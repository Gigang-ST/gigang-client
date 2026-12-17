import { describe, expect, it, vi } from "vitest";

import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("server-only", () => ({}));

import type { OperatorContext } from "@/lib/mcp/auth";
import { getMemberBankAccountViaMcp, listDuesProjectBankAccountsViaMcp } from "@/lib/mcp/bank-account";
import { ToolDeniedError, ToolInputError } from "@/lib/mcp/queries";
import type { Database } from "@/lib/supabase/database.types";

import { FakeSupabase } from "./fake-supabase";

const TEAM = "22222222-2222-4222-8222-222222222222";
const OTHER_TEAM = "33333333-3333-4333-8333-333333333333";
const ADMIN = "11111111-1111-4111-8111-111111111111";
const M1 = "aaaaaaaa-0000-4000-8000-000000000001";
const M2 = "aaaaaaaa-0000-4000-8000-000000000002";
const M3 = "aaaaaaaa-0000-4000-8000-000000000003";
const PRJ = "bbbbbbbb-0000-4000-8000-000000000001";
const OTHER_PRJ = "bbbbbbbb-0000-4000-8000-000000000002";

const ctx = (o: Partial<OperatorContext> = {}): OperatorContext => ({
  mem_id: ADMIN,
  team_id: TEAM,
  is_admin: true,
  mem_nm: "관리자",
  ...o,
});

function setup() {
  const fake = new FakeSupabase({
    mem_mst: [
      { mem_id: M1, mem_nm: "홍길동", vers: 0, del_yn: false, crt_at: "2026-03-01T00:00:00Z", bank_nm: "국민", bank_acct_no: "123456789012", phone_no: "01012345678", email_addr: "a@b.c" },
      { mem_id: M2, mem_nm: "김미등록", vers: 0, del_yn: false, crt_at: "2026-12-01T00:00:00Z", bank_nm: "신한", bank_acct_no: null },
      { mem_id: M3, mem_nm: "다른팀", vers: 0, del_yn: false, crt_at: "2026-03-01T00:00:00Z", bank_nm: "우리", bank_acct_no: "999" },
    ],
    team_mem_rel: [
      { mem_id: M1, team_id: TEAM, vers: 0, del_yn: false },
      { mem_id: M2, team_id: TEAM, vers: 0, del_yn: false },
      { mem_id: M3, team_id: OTHER_TEAM, vers: 0, del_yn: false },
    ],
    chg_hist: [
      { chg_id: "c1", tbl_nm: "mem_mst", chg_tp_cd: "UPDATE", row_id: M1, chg_cols_json: { bank_acct_no: { masked: true } }, crt_at: "2026-12-12T03:00:00Z" },
      { chg_id: "c2", tbl_nm: "mem_mst", chg_tp_cd: "UPDATE", row_id: M1, chg_cols_json: { mem_nm: { before: "a", after: "b" } }, crt_at: "2026-12-15T03:00:00Z" },
    ],
    fee_prj_mst: [
      { prj_id: PRJ, team_id: TEAM, prj_nm: "기강의밤", vers: 0, del_yn: false },
      { prj_id: OTHER_PRJ, team_id: OTHER_TEAM, prj_nm: "남의행사", vers: 0, del_yn: false },
    ],
    fee_txn_hist: [
      { txn_id: "t1", team_id: TEAM, project_id: PRJ, is_cfm_yn: true, del_yn: false, txn_io_enm: "deposit", mem_id: M1, txn_amt: 30000 },
      { txn_id: "t2", team_id: TEAM, project_id: PRJ, is_cfm_yn: true, del_yn: false, txn_io_enm: "deposit", mem_id: M2, txn_amt: 50000 },
      { txn_id: "t3", team_id: TEAM, project_id: PRJ, is_cfm_yn: true, del_yn: false, txn_io_enm: "deposit", mem_id: null, txn_amt: 10000 },
      { txn_id: "t4", team_id: TEAM, project_id: PRJ, is_cfm_yn: true, del_yn: false, txn_io_enm: "withdrawal", mem_id: null, txn_amt: 70000 },
      { txn_id: "t5", team_id: TEAM, project_id: PRJ, is_cfm_yn: false, del_yn: false, txn_io_enm: "deposit", mem_id: M1, txn_amt: 99999 },
    ],
    mem_bank_view_log: [],
  });
  return { fake, db: fake as unknown as SupabaseClient<Database> };
}

describe("get_member_bank_account (#791)", () => {
  it("admin 이 아니면 거부하고, 조회 기록·계좌 쿼리를 아예 하지 않는다", async () => {
    const { fake, db } = setup();
    await expect(getMemberBankAccountViaMcp(db, ctx({ is_admin: false }), { memberId: M1 })).rejects.toBeInstanceOf(
      ToolDeniedError,
    );
    expect(fake.ops).toHaveLength(0);
    expect(fake.tables.mem_bank_view_log).toHaveLength(0);
  });

  it("계좌·예금주·수정 시각을 주고, 조회 기록(mcp·member)을 1행 남긴다 — 연락처는 없다", async () => {
    const { fake, db } = setup();
    const res = await getMemberBankAccountViaMcp(db, ctx(), { name: "홍길동" });
    expect(res).toMatchObject({
      member_id: M1,
      registered: true,
      bank_name: "국민",
      account_no: "123456789012",
      holder_name: "홍길동",
      updated_at: "2026-12-12T03:00:00Z",
      audit_logged: true,
    });
    const json = JSON.stringify(res);
    expect(json).not.toContain("01012345678");
    expect(json).not.toContain("a@b.c");
    expect(fake.tables.mem_bank_view_log).toEqual([
      expect.objectContaining({ actor_mem_id: ADMIN, target_mem_id: M1, team_id: TEAM, view_src_cd: "mcp", view_scope_cd: "member", ref_id: null }),
    ]);
  });

  it("조회 기록을 못 남기면 계좌를 주지 않는다(fail-closed)", async () => {
    const { fake, db } = setup();
    fake.errors["mem_bank_view_log:insert"] = { message: "boom" };
    await expect(getMemberBankAccountViaMcp(db, ctx(), { memberId: M1 })).rejects.toBeInstanceOf(ToolInputError);
    expect(fake.ops.some((o) => o.table === "mem_mst" && o.op === "select" && o.filters.some((f) => f.col === "mem_id" && f.kind === "in"))).toBe(false);
  });

  it("다른 팀 회원은 없는 것처럼 답하고 기록도 안 남긴다", async () => {
    const { fake, db } = setup();
    await expect(getMemberBankAccountViaMcp(db, ctx(), { memberId: M3 })).rejects.toThrow("찾을 수 없습니다");
    expect(fake.tables.mem_bank_view_log).toHaveLength(0);
  });

  it("미등록 회원은 registered=false, 은행만 골라 둔 값도 내보내지 않는다", async () => {
    const { db } = setup();
    const res = await getMemberBankAccountViaMcp(db, ctx(), { memberId: M2 });
    expect(res).toMatchObject({ registered: false, bank_name: null, account_no: null });
  });
});

describe("list_dues_project_bank_accounts (#791)", () => {
  it("admin 이 아니면 거부", async () => {
    const { fake, db } = setup();
    await expect(listDuesProjectBankAccountsViaMcp(db, ctx({ is_admin: false }), { projectId: PRJ })).rejects.toBeInstanceOf(
      ToolDeniedError,
    );
    expect(fake.ops).toHaveLength(0);
  });

  it("확정 입금한 회원만 입금액 큰 순으로, 대상마다 조회 기록(project·ref_id)", async () => {
    const { fake, db } = setup();
    const res = await listDuesProjectBankAccountsViaMcp(db, ctx(), { projectName: "기강의밤" });
    expect(res.project_id).toBe(PRJ);
    expect(res.members.map((m) => [m.member_id, m.deposit_amt])).toEqual([
      [M2, 50000],
      [M1, 30000],
    ]);
    expect(res.registered_count).toBe(1);
    expect(res.unmatched_deposit_count).toBe(1);
    expect(fake.tables.mem_bank_view_log).toHaveLength(2);
    expect(fake.tables.mem_bank_view_log.every((r) => r.view_scope_cd === "project" && r.ref_id === PRJ && r.view_src_cd === "mcp")).toBe(true);
    // 한 번의 조회는 같은 묶음 id
    expect(new Set(fake.tables.mem_bank_view_log.map((r) => r.view_req_id)).size).toBe(1);
  });

  it("입금자 전원이 팀을 떠났어도 실패하지 않고 사람마다 note 로 답한다(기록·계좌 없음)", async () => {
    const { fake, db } = setup();
    fake.tables.team_mem_rel = fake.tables.team_mem_rel.filter((r) => r.team_id !== TEAM);
    const res = await listDuesProjectBankAccountsViaMcp(db, ctx(), { projectId: PRJ });
    expect(res.count).toBe(2);
    expect(res.registered_count).toBe(0);
    expect(res.audit_logged).toBe(false);
    expect(res.members.every((m) => "note" in m && m.registered === null)).toBe(true);
    expect(JSON.stringify(res)).not.toContain("123456789012");
    expect(fake.tables.mem_bank_view_log).toHaveLength(0);
  });

  it("일부만 떠났으면 남은 사람만 계좌·기록, 떠난 사람은 note", async () => {
    const { fake, db } = setup();
    fake.tables.team_mem_rel = fake.tables.team_mem_rel.filter((r) => r.mem_id !== M2);
    const res = await listDuesProjectBankAccountsViaMcp(db, ctx(), { projectId: PRJ });
    const m2 = res.members.find((m) => m.member_id === M2)!;
    const m1 = res.members.find((m) => m.member_id === M1)!;
    expect("note" in m2).toBe(true);
    expect(m1).toMatchObject({ account_no: "123456789012" });
    expect(fake.tables.mem_bank_view_log.map((r) => r.target_mem_id)).toEqual([M1]);
  });

  it("다른 팀 프로젝트는 없는 것처럼", async () => {
    const { fake, db } = setup();
    await expect(listDuesProjectBankAccountsViaMcp(db, ctx(), { projectId: OTHER_PRJ })).rejects.toThrow("찾을 수 없습니다");
    expect(fake.tables.mem_bank_view_log).toHaveLength(0);
  });
});
