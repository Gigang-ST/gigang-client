import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { followupsMock, insertNotiMock } = vi.hoisted(() => ({
  followupsMock: vi.fn(),
  insertNotiMock: vi.fn(async () => {}),
}));
vi.mock("@/lib/gathering/promotion-followup", () => ({ runPromotionFollowups: followupsMock }));
vi.mock("@/lib/notifications/insert-noti", () => ({ insertNoti: insertNotiMock }));

import type { OperatorContext } from "@/lib/mcp/auth";
import { addGatheringAttendanceViaMcp, cancelGatheringAttendanceViaMcp } from "@/lib/mcp/gathering-attendance";
import { ToolDeniedError, ToolInputError } from "@/lib/mcp/queries";
import type { Database } from "@/lib/supabase/database.types";

import { FakeSupabase } from "./fake-supabase";

class RpcFake extends FakeSupabase {
  rpcLog: { name: string; args: Record<string, unknown> }[] = [];
  rpcResults: Record<string, { data: unknown; error: unknown }> = {};
  rpc(name: string, args: Record<string, unknown>): Promise<{ data: unknown; error: unknown }> {
    this.rpcLog.push({ name, args });
    return Promise.resolve(this.rpcResults[name] ?? { data: null, error: null });
  }
}

const TEAM = "tttttttt-0000-4000-8000-000000000001";
const GTHR = "gggggggg-0000-4000-8000-000000000001";
const ADMIN = "aaaaaaaa-0000-4000-8000-000000000000";
const M1 = "aaaaaaaa-0000-4000-8000-000000000001";
const M2 = "aaaaaaaa-0000-4000-8000-000000000002";
const M3 = "aaaaaaaa-0000-4000-8000-000000000003";

const ctx = (o: Partial<OperatorContext> = {}): OperatorContext => ({
  mem_id: ADMIN,
  team_id: TEAM,
  is_admin: true,
  mem_nm: "운영진",
  ...o,
});

function setup(opts: { aprv?: boolean; max?: number | null; m3Status?: string } = {}) {
  const fake = new RpcFake({
    gthr_mst: [
      {
        gthr_id: GTHR, gthr_nm: "PB 클래스 5주차", stt_at: "2026-12-02T11:00:00Z", team_id: TEAM, del_yn: false,
        aprv_req_yn: opts.aprv ?? false, max_prt_cnt: opts.max ?? null,
      },
    ],
    gthr_attd_rel: [
      { gthr_id: GTHR, mem_id: M1, crt_at: "2026-12-01T01:00:00Z" },
      { gthr_id: GTHR, mem_id: M2, crt_at: "2026-12-01T02:00:00Z" },
    ],
    mem_mst: [
      { mem_id: ADMIN, mem_nm: "운영진" },
      { mem_id: M1, mem_nm: "김하나" },
      { mem_id: M2, mem_nm: "이둘" },
      { mem_id: M3, mem_nm: "박셋" },
    ],
    team_mem_rel: [
      { team_mem_id: "tm3", mem_id: M3, team_id: TEAM, vers: 0, del_yn: false, mem_st_cd: opts.m3Status ?? "active" },
      { team_mem_id: "tm1", mem_id: M1, team_id: TEAM, vers: 0, del_yn: false, mem_st_cd: "active" },
    ],
    mcp_audit_log: [],
  });
  fake.rpcResults.cancel_gthr_attendance = { data: { promoted: [], notify_open_seat: false }, error: null };
  fake.rpcResults.cancel_gthr_application = { data: "ok", error: null };
  fake.rpcResults.admin_add_gthr_attendance = { data: "ok", error: null };
  return { fake, db: fake as unknown as SupabaseClient<Database> };
}

beforeEach(() => {
  followupsMock.mockReset();
  insertNotiMock.mockClear();
});

describe("cancel_gathering_attendance", () => {
  it("admin 이 아니면 거부(아무것도 부르지 않음)", async () => {
    const { fake, db } = setup();
    await expect(
      cancelGatheringAttendanceViaMcp(db, ctx({ is_admin: false }), { gathering_id: GTHR, member_id: M1, reason: "본인 요청" }),
    ).rejects.toBeInstanceOf(ToolDeniedError);
    expect(fake.rpcLog).toEqual([]);
  });

  it("사유가 비면 거부", async () => {
    const { fake, db } = setup();
    await expect(
      cancelGatheringAttendanceViaMcp(db, ctx(), { gathering_id: GTHR, member_id: M1, reason: "  ", dry_run: false }),
    ).rejects.toBeInstanceOf(ToolInputError);
    expect(fake.rpcLog).toEqual([]);
  });

  it("dry_run 을 안 주면 미리보기만 — RPC·감사행 없음(기본 true)", async () => {
    const { fake, db } = setup();
    const r = await cancelGatheringAttendanceViaMcp(db, ctx(), { gathering_id: GTHR, member_id: M1, reason: "본인 요청" });
    expect(r).toMatchObject({
      status: "dry_run",
      member: { mem_id: M1, mem_nm: "김하나" },
      reason: "본인 요청",
      noshow: false,
    });
    expect(fake.rpcLog).toEqual([]);
    expect(fake.opsOn("mcp_audit_log", "insert")).toEqual([]);
  });

  it("참석자가 아니면 오류 대신 not_attending", async () => {
    const { fake, db } = setup();
    const r = await cancelGatheringAttendanceViaMcp(db, ctx(), {
      gathering_id: GTHR, member_id: M3, reason: "본인 요청", dry_run: false,
    });
    expect(r).toMatchObject({ status: "not_attending", member: { mem_id: M3, mem_nm: "박셋" } });
    expect(fake.rpcLog).toEqual([]);
  });

  it("다른 팀 모임은 찾을 수 없음", async () => {
    const { db } = setup();
    await expect(
      cancelGatheringAttendanceViaMcp(db, ctx({ team_id: "other" }), { gathering_id: GTHR, member_id: M1, reason: "x" }),
    ).rejects.toBeInstanceOf(ToolInputError);
  });

  it("실행하면 노쇼가 아닌 일반 취소 RPC(actor=admin·처리자·사유)를 부르고 감사행을 남긴다 — 알림은 기본 없음", async () => {
    const { fake, db } = setup();
    fake.rpcResults.cancel_gthr_attendance = { data: { promoted: [M3], notify_open_seat: false }, error: null };
    const r = await cancelGatheringAttendanceViaMcp(db, ctx(), {
      gathering_id: GTHR, member_id: M1, reason: "본인 요청 취소", dry_run: false,
    });
    expect(r).toMatchObject({ status: "canceled", promoted_cnt: 1, noshow: false });
    expect(fake.rpcLog).toEqual([
      {
        name: "cancel_gthr_attendance",
        args: { p_gthr_id: GTHR, p_mem_id: M1, p_actor_cd: "admin", p_actor_mem_id: ADMIN, p_reason: "본인 요청 취소" },
      },
    ]);
    expect(fake.rpcLog.some((c) => c.name === "noshow_gthr_attendance")).toBe(false);
    expect(fake.opsOn("mcp_audit_log", "insert")).toHaveLength(1);
    expect(followupsMock).not.toHaveBeenCalled();
    expect(insertNotiMock).not.toHaveBeenCalled();
  });

  it("승인제 모임은 신청 행까지 정리하는 RPC 로 간다", async () => {
    const { fake, db } = setup({ aprv: true });
    await cancelGatheringAttendanceViaMcp(db, ctx(), { gathering_id: GTHR, member_id: M1, reason: "본인 요청", dry_run: false });
    expect(fake.rpcLog.map((c) => c.name)).toEqual(["cancel_gthr_application"]);
    expect(fake.rpcLog[0].args).toMatchObject({ p_actor_cd: "admin", p_actor_mem_id: ADMIN, p_team_id: TEAM });
  });

  it("notify_member·notify 를 켜면 당사자 알림과 승급 알림이 나간다", async () => {
    const { fake, db } = setup();
    fake.rpcResults.cancel_gthr_attendance = { data: { promoted: [M3], notify_open_seat: false }, error: null };
    await cancelGatheringAttendanceViaMcp(db, ctx(), {
      gathering_id: GTHR, member_id: M1, reason: "본인 요청", dry_run: false, notify_member: true, notify: true,
    });
    expect(followupsMock).toHaveBeenCalledTimes(1);
    expect(insertNotiMock).toHaveBeenCalledWith(
      expect.objectContaining({ memId: M1, notiTypeEnm: "gthr_upd", notiCont: "사유: 본인 요청", refId: GTHR }),
    );
  });

  it("RPC 가 실패하면 입력 오류", async () => {
    const { fake, db } = setup();
    fake.rpcResults.cancel_gthr_attendance = { data: null, error: { message: "참석 기록이 없습니다" } };
    await expect(
      cancelGatheringAttendanceViaMcp(db, ctx(), { gathering_id: GTHR, member_id: M1, reason: "x", dry_run: false }),
    ).rejects.toBeInstanceOf(ToolInputError);
  });
});

describe("add_gathering_attendance", () => {
  it("admin 이 아니면 거부", async () => {
    const { fake, db } = setup();
    await expect(
      addGatheringAttendanceViaMcp(db, ctx({ is_admin: false }), { gathering_id: GTHR, member_id: M3 }),
    ).rejects.toBeInstanceOf(ToolDeniedError);
    expect(fake.rpcLog).toEqual([]);
  });

  it("활동 회원이 아니면 거부", async () => {
    const { fake, db } = setup({ m3Status: "inactive" });
    await expect(
      addGatheringAttendanceViaMcp(db, ctx(), { gathering_id: GTHR, member_id: M3, dry_run: false }),
    ).rejects.toBeInstanceOf(ToolInputError);
    expect(fake.rpcLog).toEqual([]);
  });

  it("이미 참석이면 오류 대신 already_attending", async () => {
    const { fake, db } = setup();
    const r = await addGatheringAttendanceViaMcp(db, ctx(), { gathering_id: GTHR, member_id: M1, dry_run: false });
    expect(r).toMatchObject({ status: "already_attending", member: { mem_id: M1 } });
    expect(fake.rpcLog).toEqual([]);
  });

  it("dry_run 기본 true — 정원이 찼으면 경고만", async () => {
    const { fake, db } = setup({ max: 2 });
    const r = await addGatheringAttendanceViaMcp(db, ctx(), { gathering_id: GTHR, member_id: M3, reason: "현장 참석 확인" });
    expect(r).toMatchObject({ status: "dry_run", attendee_cnt_before: 2, reason: "현장 참석 확인" });
    expect((r as { warnings: string[] }).warnings).toHaveLength(1);
    expect(fake.rpcLog).toEqual([]);
  });

  it("실행하면 관리자 추가 RPC 를 처리자와 함께 부르고 감사행에 사유를 남긴다", async () => {
    const { fake, db } = setup();
    const r = await addGatheringAttendanceViaMcp(db, ctx(), {
      gathering_id: GTHR, member_id: M3, reason: "현장 참석 확인", dry_run: false,
    });
    expect(r).toMatchObject({ status: "added", member: { mem_id: M3, mem_nm: "박셋" } });
    expect(fake.rpcLog).toEqual([
      {
        name: "admin_add_gthr_attendance",
        args: { p_gthr_id: GTHR, p_mem_id: M3, p_team_id: TEAM, p_actor_mem_id: ADMIN },
      },
    ]);
    const audit = fake.opsOn("mcp_audit_log", "insert");
    expect(audit).toHaveLength(1);
    expect(JSON.stringify(audit[0])).toContain("현장 참석 확인");
  });
});
