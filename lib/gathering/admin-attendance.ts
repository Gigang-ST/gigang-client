import type { SupabaseClient } from "@supabase/supabase-js";

import { parseCancelResult } from "@/lib/gathering/cancel-result";

/**
 * 운영진 참석 취소·추가 코어 — 관리자 서버 액션(`removeGatheringAttendance`·`addGatheringAttendance`)과
 * 운영 MCP(`cancel_gathering_attendance`·`add_gathering_attendance`, #782)가 공유한다(ADR-0006).
 *
 * 클라이언트를 주입받는다(둘 다 service_role — RPC 가 service_role 전용). 팀 소속 확인·사유 검증·
 * `next/*` 부수효과(캐시 무효화·승급 알림)는 호출부가 맡는다.
 *
 * 노쇼(`lib/gathering/noshow.ts`)와 같은 취소 RPC 를 타지만 **노쇼 표시는 하지 않는다** — 그래서
 * 회원별 노쇼 횟수에 안 잡히고, 취소 이력에는 actor=admin · 처리자 · 사유로 남아 본인 취소와 갈린다.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type UntypedClient = SupabaseClient<any, any, any>;

export type AdminCancelResult =
  | { ok: true; promoted: string[]; notifyOpenSeat: boolean }
  | { ok: false; code: "not_found" | "not_attending" | "failed"; message: string };

/**
 * 운영진 참석 취소. 승인제 모임이면 `cancel_gthr_application`(신청 행까지 canceled — 유령 확정자 방지),
 * 아니면 `cancel_gthr_attendance`(참석 삭제 + 취소 이력 + 대기열 승급)를 부른다.
 */
export async function adminCancelGatheringAttendance(
  untyped: UntypedClient,
  input: { gthrId: string; memId: string; teamId: string; actorMemId: string; reason: string | null },
): Promise<AdminCancelResult> {
  const { data: gthr } = await untyped
    .from("gthr_mst")
    .select("aprv_req_yn")
    .eq("gthr_id", input.gthrId)
    .eq("team_id", input.teamId)
    .eq("del_yn", false)
    .maybeSingle();
  if (!gthr) return { ok: false, code: "not_found", message: "모임을 찾을 수 없습니다" };

  if ((gthr as { aprv_req_yn?: boolean }).aprv_req_yn) {
    const { data, error } = await untyped.rpc("cancel_gthr_application", {
      p_gthr_id: input.gthrId,
      p_mem_id: input.memId,
      p_team_id: input.teamId,
      p_actor_cd: "admin",
      p_actor_mem_id: input.actorMemId,
      p_reason: input.reason,
    });
    if (error) return { ok: false, code: "failed", message: "참석 취소에 실패했습니다" };
    if (data !== "ok") return { ok: false, code: "not_attending", message: "취소할 참석 내역이 없습니다" };
    return { ok: true, promoted: [], notifyOpenSeat: false };
  }

  const { data, error } = await untyped.rpc("cancel_gthr_attendance", {
    p_gthr_id: input.gthrId,
    p_mem_id: input.memId,
    p_actor_cd: "admin",
    p_actor_mem_id: input.actorMemId,
    p_reason: input.reason,
  });
  // 참석 행이 없으면 RPC 가 예외를 던진다 — 호출부가 미리 참석 여부를 보지만 그 사이 경합도 여기로 온다.
  if (error) return { ok: false, code: "failed", message: "참석 취소에 실패했습니다" };
  const { promoted, notifyOpenSeat } = parseCancelResult(data);
  return { ok: true, promoted, notifyOpenSeat };
}

export type AdminAddResult = { ok: true } | { ok: false; code: "not_found" | "failed"; message: string };

/**
 * 운영진 참석 추가(`admin_add_gthr_attendance`) — 정원·참여조건을 보지 않는다(조건 미달자의 유일한 구제 경로).
 * 승인제 모임이면 RPC 가 `gthr_aply_rel` approved 행(rvw_by=처리자)도 함께 만든다.
 * 활동 회원 확인은 호출부 몫이다(액션·MCP 가 각자 안내 문구가 다르다).
 */
export async function adminAddGatheringAttendance(
  untyped: UntypedClient,
  input: { gthrId: string; memId: string; teamId: string; actorMemId: string },
): Promise<AdminAddResult> {
  const { data, error } = await untyped.rpc("admin_add_gthr_attendance", {
    p_gthr_id: input.gthrId,
    p_mem_id: input.memId,
    p_team_id: input.teamId,
    p_actor_mem_id: input.actorMemId,
  });
  if (error) return { ok: false, code: "failed", message: "참석 추가에 실패했습니다" };
  if (data === "not_found") return { ok: false, code: "not_found", message: "모임을 찾을 수 없습니다" };
  if (data !== "ok") return { ok: false, code: "failed", message: "참석 추가에 실패했습니다" };
  return { ok: true };
}
