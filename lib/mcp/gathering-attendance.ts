import type { SupabaseClient } from "@supabase/supabase-js";

import { dayjs } from "@/lib/dayjs";
import { adminAddGatheringAttendance, adminCancelGatheringAttendance } from "@/lib/gathering/admin-attendance";
import { validateCancelReason } from "@/lib/gathering/cancel-reason";
import { runPromotionFollowups } from "@/lib/gathering/promotion-followup";
import type { OperatorContext } from "@/lib/mcp/auth";
import { toKstLabel } from "@/lib/mcp/kst-datetime";
import { ToolDeniedError, ToolInputError } from "@/lib/mcp/queries";
import { insertNoti } from "@/lib/notifications/insert-noti";
import type { Database } from "@/lib/supabase/database.types";

/**
 * 기강 운영 MCP — 운영진 참석 정정 도구 2종(#782).
 *
 * - `cancel_gathering_attendance`(쓰기): 회원의 참석을 **노쇼 없이** 뺀다. 관리자 화면의 참석 취소와 같은 코어
 *   (`lib/gathering/admin-attendance.ts`) — 취소 이력에 actor=admin · 처리자 · 사유가 남아 본인 취소와 갈리고,
 *   노쇼 표시(`noshow_yn`)는 켜지 않아 회원별 노쇼 횟수에 안 잡힌다. 참석 행이 지워지므로 출석·PB클래스 집계도 빠진다.
 * - `add_gathering_attendance`(쓰기): 회원을 참석으로 넣는다. 관리자 화면의 참석 추가와 같은 RPC(정원·참여조건 무시,
 *   승인제면 신청 행도 approved). 참석 이력 테이블은 취소만 쌓으므로 처리자·사유는 감사행(`mcp_audit_log`)에 남는다.
 *
 * 둘 다 **admin 전용**이고 거부는 조회·쓰기 이전에 일어난다. **dry_run 기본값이 true** 다 — 지난 모임 출석을 정정하는
 * 도구라 실수로 부르면 포인트·환급이 바로 움직인다. 실제로 바꾸려면 dry_run=false 를 명시한다.
 * 쓰기는 감사행을 남긴다. 캐시 무효화(`next/*`)는 라우트가 맡는다.
 */

type Db = SupabaseClient<Database>;

export class GatheringAttendanceDeniedError extends ToolDeniedError {
  constructor(message = "모임 참석 취소·추가는 운영진(admin)만 할 수 있습니다.") {
    super(message);
    this.name = "GatheringAttendanceDeniedError";
  }
}

type GatheringInfo = { gthr_id: string; gthr_nm: string; start_at: string | null; started: boolean };
type MemberInfo = { mem_id: string; mem_nm: string | null };

async function loadGathering(supabase: Db, ctx: OperatorContext, gathering_id: string) {
  const { data } = await supabase
    .from("gthr_mst")
    .select("gthr_id, gthr_nm, stt_at, max_prt_cnt")
    .eq("gthr_id", gathering_id)
    .eq("team_id", ctx.team_id)
    .eq("del_yn", false)
    .maybeSingle();
  if (!data) throw new ToolInputError("모임을 찾을 수 없습니다.");
  const info: GatheringInfo = {
    gthr_id: data.gthr_id,
    gthr_nm: data.gthr_nm,
    start_at: toKstLabel(data.stt_at),
    started: !dayjs(data.stt_at).isAfter(dayjs()),
  };
  return { info, maxPrtCnt: (data as { max_prt_cnt?: number | null }).max_prt_cnt ?? null };
}

async function loadMemberName(supabase: Db, memId: string): Promise<string | null> {
  const { data } = await supabase.from("mem_mst").select("mem_nm").eq("mem_id", memId).maybeSingle();
  return (data as { mem_nm?: string } | null)?.mem_nm ?? null;
}

async function writeAudit(
  supabase: Db,
  ctx: OperatorContext,
  tool: string,
  params: Record<string, unknown>,
  summary: string,
): Promise<string> {
  const auditId = crypto.randomUUID();
  const { error } = await supabase.from("mcp_audit_log").insert({
    audit_id: auditId,
    actor_mem_id: ctx.mem_id,
    team_id: ctx.team_id,
    tool_nm: tool,
    params_json: params as never,
    result_summary: summary,
  });
  if (error) console.error(`[mcp] ${tool} 감사 기록 실패`, error.message);
  return auditId;
}

// ── cancel_gathering_attendance ──────────────────────────────────────────────

export type CancelAttendanceInput = {
  gathering_id: string;
  member_id: string;
  reason: string;
  notify_member?: boolean;
  notify?: boolean;
  dry_run?: boolean;
};

export type CancelAttendanceResult =
  | {
      status: "not_attending";
      note: string;
      gathering: GatheringInfo;
      member: MemberInfo;
    }
  | {
      status: "dry_run" | "canceled";
      gathering: GatheringInfo;
      member: MemberInfo & { applied_at: string | null };
      reason: string;
      /** 노쇼로 남지 않는다는 걸 응답에서도 분명히 한다. */
      noshow: false;
      notify_member: boolean;
      notify: boolean;
      /** 이 취소로 대기에서 참석이 된 회원 수. dry_run 이면 0. */
      promoted_cnt: number;
      audit_id: string | null;
    };

export async function cancelGatheringAttendanceViaMcp(
  supabase: Db,
  ctx: OperatorContext,
  input: CancelAttendanceInput,
): Promise<CancelAttendanceResult> {
  if (!ctx.is_admin) throw new GatheringAttendanceDeniedError();

  const checked = validateCancelReason(input.reason);
  if (!checked.ok) throw new ToolInputError(checked.message);
  if (!checked.value) throw new ToolInputError("취소 사유(reason)를 입력하세요. 예: '본인 요청 취소'");
  const reason = checked.value;

  const { info: gathering } = await loadGathering(supabase, ctx, input.gathering_id);

  const { data: rel } = await supabase
    .from("gthr_attd_rel")
    .select("mem_id, crt_at")
    .eq("gthr_id", input.gathering_id)
    .eq("mem_id", input.member_id)
    .maybeSingle();
  const memNm = await loadMemberName(supabase, input.member_id);

  if (!rel) {
    return {
      status: "not_attending",
      note: "이 회원은 지금 이 모임 참석자가 아닙니다(이미 취소했거나 참석한 적이 없습니다). 바꾼 것은 없습니다.",
      gathering,
      member: { mem_id: input.member_id, mem_nm: memNm },
    };
  }

  const base = {
    gathering,
    member: { mem_id: input.member_id, mem_nm: memNm, applied_at: toKstLabel(rel.crt_at) },
    reason,
    noshow: false as const,
    notify_member: input.notify_member === true,
    notify: input.notify === true,
  };

  if (input.dry_run !== false) {
    return { status: "dry_run", ...base, promoted_cnt: 0, audit_id: null };
  }

  const untyped = supabase as unknown as SupabaseClient;
  const result = await adminCancelGatheringAttendance(untyped, {
    gthrId: gathering.gthr_id,
    memId: input.member_id,
    teamId: ctx.team_id,
    actorMemId: ctx.mem_id,
    reason,
  });
  if (!result.ok) throw new ToolInputError(result.message);

  // 알림은 켤 때만. 대기열 승급·빈 자리(notify)와 당사자 통보(notify_member)는 따로 고른다.
  if (input.notify && (result.promoted.length > 0 || result.notifyOpenSeat)) {
    try {
      await runPromotionFollowups(untyped as never, {
        teamId: ctx.team_id,
        gthrId: gathering.gthr_id,
        gthrNm: gathering.gthr_nm,
        cause: "cancel",
        promoted: result.promoted,
        notifyOpenSeat: result.notifyOpenSeat,
      });
    } catch (e) {
      console.error("[mcp] cancel_gathering_attendance 승급 알림 실패", e);
    }
  }
  if (input.notify_member) {
    // 모임 변경 알림(gthr_upd) 갈래로 보낸다 — 수신거부도 그 설정을 따른다.
    await insertNoti({
      teamId: ctx.team_id,
      memId: input.member_id,
      notiTypeEnm: "gthr_upd",
      notiNm: `운영진이 '${gathering.gthr_nm}' 참석을 취소했어요`,
      notiCont: `사유: ${reason}`,
      refId: gathering.gthr_id,
      refTypeEnm: "gathering",
    }).catch((e) => console.error("[mcp] cancel_gathering_attendance 당사자 알림 실패", e));
  }

  const auditId = await writeAudit(
    supabase,
    ctx,
    "cancel_gathering_attendance",
    {
      gthr_id: gathering.gthr_id,
      mem_id: input.member_id,
      reason,
      notify: input.notify === true,
      notify_member: input.notify_member === true,
      promoted_cnt: result.promoted.length,
    },
    `cancel_gathering_attendance ok: gthr_id=${gathering.gthr_id} mem_id=${input.member_id}`,
  );

  return { status: "canceled", ...base, promoted_cnt: result.promoted.length, audit_id: auditId };
}

// ── add_gathering_attendance ─────────────────────────────────────────────────

export type AddAttendanceInput = {
  gathering_id: string;
  member_id: string;
  reason?: string | null;
  dry_run?: boolean;
};

export type AddAttendanceResult =
  | {
      status: "already_attending";
      note: string;
      gathering: GatheringInfo;
      member: MemberInfo & { applied_at: string | null };
    }
  | {
      status: "dry_run" | "added";
      gathering: GatheringInfo;
      member: MemberInfo;
      reason: string | null;
      /** 지금 참석자 수(추가 전). */
      attendee_cnt_before: number;
      warnings: string[];
      audit_id: string | null;
    };

export async function addGatheringAttendanceViaMcp(
  supabase: Db,
  ctx: OperatorContext,
  input: AddAttendanceInput,
): Promise<AddAttendanceResult> {
  if (!ctx.is_admin) throw new GatheringAttendanceDeniedError();

  const checked = validateCancelReason(input.reason ?? null);
  if (!checked.ok) throw new ToolInputError(checked.message.replace("취소 사유", "사유"));
  const reason = checked.value;

  const { info: gathering, maxPrtCnt } = await loadGathering(supabase, ctx, input.gathering_id);

  // 활동 회원만 — 관리자 화면의 참석 추가와 같은 경계.
  const { data: memRel } = await supabase
    .from("team_mem_rel")
    .select("team_mem_id")
    .eq("mem_id", input.member_id)
    .eq("team_id", ctx.team_id)
    .eq("vers", 0)
    .eq("del_yn", false)
    .eq("mem_st_cd", "active")
    .maybeSingle();
  if (!memRel) throw new ToolInputError("우리 팀 활동 회원이 아닙니다(탈퇴·비활성이거나 다른 팀 회원).");

  const memNm = await loadMemberName(supabase, input.member_id);

  const { data: attendees } = await supabase
    .from("gthr_attd_rel")
    .select("mem_id, crt_at")
    .eq("gthr_id", input.gathering_id);
  const rows = (attendees ?? []) as { mem_id: string; crt_at: string }[];
  const existing = rows.find((r) => r.mem_id === input.member_id);
  if (existing) {
    return {
      status: "already_attending",
      note: "이미 이 모임 참석자입니다. 바꾼 것은 없습니다.",
      gathering,
      member: { mem_id: input.member_id, mem_nm: memNm, applied_at: toKstLabel(existing.crt_at) },
    };
  }

  const warnings: string[] = [];
  if (maxPrtCnt != null && rows.length >= maxPrtCnt) {
    warnings.push(`정원(${maxPrtCnt}명)이 이미 찼습니다. 운영진 추가는 정원을 넘겨 넣습니다.`);
  }

  const base = {
    gathering,
    member: { mem_id: input.member_id, mem_nm: memNm },
    reason,
    attendee_cnt_before: rows.length,
    warnings,
  };

  if (input.dry_run !== false) return { status: "dry_run", ...base, audit_id: null };

  const result = await adminAddGatheringAttendance(supabase as unknown as SupabaseClient, {
    gthrId: gathering.gthr_id,
    memId: input.member_id,
    teamId: ctx.team_id,
    actorMemId: ctx.mem_id,
  });
  if (!result.ok) throw new ToolInputError(result.message);

  const auditId = await writeAudit(
    supabase,
    ctx,
    "add_gathering_attendance",
    { gthr_id: gathering.gthr_id, mem_id: input.member_id, reason },
    `add_gathering_attendance ok: gthr_id=${gathering.gthr_id} mem_id=${input.member_id}`,
  );

  return { status: "added", ...base, audit_id: auditId };
}
