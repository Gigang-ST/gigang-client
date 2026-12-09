import type { SupabaseClient } from "@supabase/supabase-js";

import { dayjs } from "@/lib/dayjs";
import type { OperatorContext } from "@/lib/mcp/auth";
import { ToolDeniedError, ToolInputError, kstDayRange } from "@/lib/mcp/queries";
import type { Database } from "@/lib/supabase/database.types";
import { fetchAllRows } from "@/lib/supabase/fetch-all";

/**
 * 기강 운영 MCP — `list_gatherings`(#776, 읽기, admin 전용).
 *
 * 기간(KST 날짜, 양끝 포함, 최대 31일) 안에 **시작하는** 팀 모임 전부를 시작 시각 오름차순으로 돌려준다.
 * 운영자 자동화가 읽기 도구만으로 팀 현황을 매일 동기화하는 용도라 **삭제·취소된 모임도 싣는다**(`del_yn`) —
 * 빠지면 "사라짐"을 알 길이 없다. 참석자는 id·신청 시각만(이름·연락처 없음). 그래도 누가 어느 모임에 왔는지라
 * admin 전용이다(`list_gathering_attendance_history` 와 같은 경계).
 *
 * `updated_since` 를 주면 그 시각 이후 **바뀐 모임만** 남긴다. 바뀜 = 모임 행 생성·수정·삭제(`crt_at`·`upd_at`)
 * 또는 참석 신청(`gthr_attd_rel.crt_at`) 또는 참석 취소(`gthr_attd_hist.evt_at`). 참석 취소는 참석 행을 지우므로
 * 모임 행만 보면 놓친다 — 그래서 취소 이력까지 본다.
 */

type Db = SupabaseClient<Database>;

/** 조회 기간 상한(일) — 매일 돌리는 동기화 용도라 한 달이면 충분하고, 참석자 명단이 커지는 걸 막는다. */
export const LIST_GATHERINGS_MAX_DAYS = 31;

export class ListGatheringsDeniedError extends ToolDeniedError {
  constructor(message = "팀 모임 목록(참석자 포함)은 운영진(admin)만 볼 수 있습니다.") {
    super(message);
    this.name = "ListGatheringsDeniedError";
  }
}

export type ListGatheringsInput = {
  from: string;
  to: string;
  include_attendees?: boolean;
  updated_since?: string;
};

export type GatheringListRow = {
  gthr_id: string;
  gthr_nm: string;
  gthr_type_enm: string;
  sprt_cd: string | null;
  stt_at: string;
  end_at: string | null;
  loc_txt: string | null;
  max_prt_cnt: number | null;
  crt_by: string;
  del_yn: boolean;
  /** 모임 행의 마지막 수정 시각(UTC ISO). */
  upd_at: string;
  attendee_cnt: number;
  /** `include_attendees` 일 때만. 신청 시각 오름차순. */
  attendees?: { mem_id: string; crt_at: string }[];
};

export type ListGatheringsResult = {
  from: string;
  to: string;
  updated_since: string | null;
  gatherings: GatheringListRow[];
};

type MstRow = Omit<GatheringListRow, "attendee_cnt" | "attendees"> & { crt_at: string };

export async function listGatherings(
  supabase: Db,
  ctx: OperatorContext,
  input: ListGatheringsInput,
): Promise<ListGatheringsResult> {
  if (!ctx.is_admin) throw new ListGatheringsDeniedError();

  const startIso = kstDayRange(input.from).startIso;
  const endIso = kstDayRange(input.to).endIso;
  if (endIso <= startIso) throw new ToolInputError("to 는 from 보다 같거나 늦은 날짜여야 합니다.");
  if (dayjs(endIso).diff(dayjs(startIso), "day") > LIST_GATHERINGS_MAX_DAYS) {
    throw new ToolInputError(`조회 기간은 최대 ${LIST_GATHERINGS_MAX_DAYS}일입니다(양끝 포함).`);
  }

  let sinceIso: string | null = null;
  if (input.updated_since) {
    const since = dayjs(input.updated_since);
    if (!since.isValid()) throw new ToolInputError("updated_since 는 ISO 시각이어야 합니다(예: 2026-12-01T00:00:00+09:00).");
    sinceIso = since.toISOString();
  }

  const msts = await fetchAllRows<MstRow>(
    () =>
      supabase
        .from("gthr_mst")
        .select("gthr_id, gthr_nm, gthr_type_enm, sprt_cd, stt_at, end_at, loc_txt, max_prt_cnt, crt_by, del_yn, crt_at, upd_at")
        .eq("team_id", ctx.team_id)
        .gte("stt_at", startIso)
        .lt("stt_at", endIso)
        .order("gthr_id", { ascending: true }) as never,
    { label: "mcp:list-gatherings" },
  );

  const ids = msts.map((g) => g.gthr_id);
  const attendees =
    ids.length === 0
      ? []
      : await fetchAllRows<{ attd_id: string; gthr_id: string; mem_id: string; crt_at: string }>(
          () =>
            supabase
              .from("gthr_attd_rel")
              .select("attd_id, gthr_id, mem_id, crt_at")
              .in("gthr_id", ids)
              .order("attd_id", { ascending: true }) as never,
          { label: "mcp:list-gatherings:attendees" },
        );

  const byGthr = new Map<string, { mem_id: string; crt_at: string }[]>();
  for (const a of attendees) {
    const list = byGthr.get(a.gthr_id) ?? [];
    list.push({ mem_id: a.mem_id, crt_at: a.crt_at });
    byGthr.set(a.gthr_id, list);
  }

  let changed: Set<string> | null = null;
  if (sinceIso) {
    const since = sinceIso;
    const sinceMs = dayjs(since).valueOf();
    // DB 가 돌려주는 시각 표기(+00:00)와 입력 표기(Z·+09:00)가 달라 문자열이 아니라 시각으로 견준다.
    const after = (iso: string | null | undefined) => !!iso && dayjs(iso).valueOf() >= sinceMs;
    changed = new Set(
      msts
        .filter((g) => after(g.crt_at) || after(g.upd_at) || (byGthr.get(g.gthr_id) ?? []).some((a) => after(a.crt_at)))
        .map((g) => g.gthr_id),
    );
    const rest = ids.filter((id) => !changed!.has(id));
    if (rest.length > 0) {
      // 참석 취소는 참석 행을 지운다 — 취소 이력으로만 보인다.
      const { data, error } = await supabase
        .from("gthr_attd_hist")
        .select("gthr_id")
        .in("gthr_id", rest)
        .gte("evt_at", since);
      if (error) throw error;
      for (const h of (data ?? []) as { gthr_id: string }[]) changed.add(h.gthr_id);
    }
  }

  const gatherings = msts
    .filter((g) => !changed || changed.has(g.gthr_id))
    .sort((a, b) => dayjs(a.stt_at).valueOf() - dayjs(b.stt_at).valueOf() || a.gthr_id.localeCompare(b.gthr_id))
    .map((g): GatheringListRow => {
      const list = (byGthr.get(g.gthr_id) ?? []).sort((a, b) => dayjs(a.crt_at).valueOf() - dayjs(b.crt_at).valueOf());
      const row: GatheringListRow = {
        gthr_id: g.gthr_id,
        gthr_nm: g.gthr_nm,
        gthr_type_enm: g.gthr_type_enm,
        sprt_cd: g.sprt_cd ?? null,
        stt_at: g.stt_at,
        end_at: g.end_at ?? null,
        loc_txt: g.loc_txt ?? null,
        max_prt_cnt: g.max_prt_cnt ?? null,
        crt_by: g.crt_by,
        del_yn: g.del_yn,
        upd_at: g.upd_at,
        attendee_cnt: list.length,
      };
      if (input.include_attendees !== false) row.attendees = list;
      return row;
    });

  return { from: input.from, to: input.to, updated_since: sinceIso, gatherings };
}
