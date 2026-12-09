import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

import type { OperatorContext } from "@/lib/mcp/auth";
import { listGatherings } from "@/lib/mcp/list-gatherings";
import { ToolDeniedError, ToolInputError } from "@/lib/mcp/queries";
import type { Database } from "@/lib/supabase/database.types";

import { FakeSupabase, type Row } from "./fake-supabase";

/** #776 list_gatherings — 기간 팀 모임 전부(삭제 포함) + 참석자 id, admin 전용. */
const TEAM = "22222222-2222-4222-8222-222222222222";
const OTHER_TEAM = "22222222-2222-4222-8222-999999999999";
const ADMIN = "11111111-1111-4111-8111-111111111111";
const M1 = "aaaaaaaa-0000-4000-8000-000000000001";
const M2 = "aaaaaaaa-0000-4000-8000-000000000002";

const ctx = (o: Partial<OperatorContext> = {}): OperatorContext => ({
  mem_id: ADMIN,
  team_id: TEAM,
  is_admin: true,
  mem_nm: "운영진",
  ...o,
});

function gthr(id: string, sttAt: string, over: Row = {}): Row {
  return {
    gthr_id: id,
    gthr_nm: `모임 ${id}`,
    gthr_type_enm: "regular",
    sprt_cd: "road_run",
    stt_at: sttAt,
    end_at: null,
    loc_txt: "잠수교",
    max_prt_cnt: null,
    crt_by: ADMIN,
    del_yn: false,
    team_id: TEAM,
    crt_at: "2026-11-01T00:00:00+00:00",
    upd_at: "2026-11-01T00:00:00+00:00",
    desc_txt: "본문은 싣지 않는다",
    ...over,
  };
}

function seed() {
  return new FakeSupabase({
    gthr_mst: [
      gthr("g2", "2026-12-03T10:00:00+00:00"),
      gthr("g1", "2026-12-01T10:00:00+00:00"),
      gthr("gdel", "2026-12-02T10:00:00+00:00", { del_yn: true, upd_at: "2026-12-05T00:00:00+00:00" }),
      // KST 12-01 00:30 = UTC 11-30 15:30 → from=12-01 에 들어온다
      gthr("gkst", "2026-11-30T15:30:00+00:00"),
      // KST 11-30 23:30 → 빠진다
      gthr("gprev", "2026-11-30T14:30:00+00:00"),
      gthr("gother", "2026-12-01T10:00:00+00:00", { team_id: OTHER_TEAM }),
    ],
    gthr_attd_rel: [
      { attd_id: "a2", gthr_id: "g1", mem_id: M2, crt_at: "2026-11-29T00:00:00+00:00" },
      { attd_id: "a1", gthr_id: "g1", mem_id: M1, crt_at: "2026-11-28T00:00:00+00:00" },
      { attd_id: "a3", gthr_id: "g2", mem_id: M1, crt_at: "2026-12-04T00:00:00+00:00" },
      { attd_id: "a4", gthr_id: "gother", mem_id: M1, crt_at: "2026-12-04T00:00:00+00:00" },
    ],
    gthr_attd_hist: [{ hist_id: "h1", gthr_id: "gkst", mem_id: M2, evt_cd: "cancel", evt_at: "2026-12-04T09:00:00+00:00" }],
  });
}

const run = (fake: FakeSupabase, input: Parameters<typeof listGatherings>[2], c = ctx()) =>
  listGatherings(fake as unknown as SupabaseClient<Database>, c, input);

describe("listGatherings", () => {
  it("admin 이 아니면 거부", async () => {
    await expect(run(seed(), { from: "2026-12-01", to: "2026-12-07" }, ctx({ is_admin: false }))).rejects.toBeInstanceOf(
      ToolDeniedError,
    );
  });

  it("KST 기간·우리 팀·삭제 포함, 시작 시각 오름차순, 참석자 id(신청순)", async () => {
    const out = await run(seed(), { from: "2026-12-01", to: "2026-12-07" });
    expect(out.gatherings.map((g) => g.gthr_id)).toEqual(["gkst", "g1", "gdel", "g2"]);
    const g1 = out.gatherings[1];
    expect(g1).toEqual({
      gthr_id: "g1",
      gthr_nm: "모임 g1",
      gthr_type_enm: "regular",
      sprt_cd: "road_run",
      stt_at: "2026-12-01T10:00:00+00:00",
      end_at: null,
      loc_txt: "잠수교",
      max_prt_cnt: null,
      crt_by: ADMIN,
      del_yn: false,
      upd_at: "2026-11-01T00:00:00+00:00",
      attendee_cnt: 2,
      attendees: [
        { mem_id: M1, crt_at: "2026-11-28T00:00:00+00:00" },
        { mem_id: M2, crt_at: "2026-11-29T00:00:00+00:00" },
      ],
    });
    expect(out.gatherings[2]).toMatchObject({ gthr_id: "gdel", del_yn: true, attendee_cnt: 0 });
  });

  it("include_attendees=false 면 수만", async () => {
    const out = await run(seed(), { from: "2026-12-01", to: "2026-12-07", include_attendees: false });
    expect(out.gatherings[1]).toMatchObject({ gthr_id: "g1", attendee_cnt: 2 });
    expect(out.gatherings[1]).not.toHaveProperty("attendees");
  });

  it("updated_since — 수정·삭제·참석 신청·참석 취소가 있던 모임만", async () => {
    const out = await run(seed(), { from: "2026-12-01", to: "2026-12-07", updated_since: "2026-12-04T00:00:00+09:00" });
    // gdel(삭제 upd_at) · g2(참석 신청) · gkst(취소 이력). g1 은 변화 없음.
    expect(out.gatherings.map((g) => g.gthr_id)).toEqual(["gkst", "gdel", "g2"]);
    expect(out.updated_since).toBe("2026-12-03T15:00:00.000Z");
  });

  it("기간 검증 — 거꾸로·31일 초과·잘못된 updated_since 는 거부", async () => {
    await expect(run(seed(), { from: "2026-12-07", to: "2026-12-01" })).rejects.toBeInstanceOf(ToolInputError);
    await expect(run(seed(), { from: "2026-12-01", to: "2027-01-01" })).rejects.toBeInstanceOf(ToolInputError);
    await expect(run(seed(), { from: "2026-12-01", to: "2026-12-31" })).resolves.toBeDefined();
    await expect(run(seed(), { from: "2026-12-01", to: "2026-12-07", updated_since: "어제" })).rejects.toBeInstanceOf(
      ToolInputError,
    );
  });
});
