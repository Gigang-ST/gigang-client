import type { OperatorContext } from "@/lib/mcp/auth";
import { resolveTeamMember } from "@/lib/mcp/intervals";
import { ToolDeniedError, ToolInputError, escapeLikePattern } from "@/lib/mcp/queries";
import {
  BankAccountError,
  getDuesProjectRefundTargets,
  revealMemberBankAccounts,
  type BankDb,
} from "@/lib/bank-account-core";
import { bankAccountToJson } from "@/lib/bank-account";
import type { Database } from "@/lib/supabase/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * 기강 운영 MCP — 회원 환급계좌 조회(#791). **M-03 불변식의 유일한 명시적 예외다.**
 *
 * M-03 은 "연락처·계좌는 어떤 도구·어떤 권한으로도 반환하지 않는다"였다. 대표님 지시(#791)로 환급 업무에 한해
 * 계좌만 연다 — 조건은 셋이고 셋 다 이 파일이 지킨다:
 *   1. **admin 전용** — `ctx.is_admin` 이 아니면 쿼리 전에 거부(ToolDeniedError).
 *   2. **조회 기록 필수** — 코어(`revealMemberBankAccounts`)가 `mem_bank_view_log` 에 먼저 쓰고, 실패하면 계좌를 안 준다.
 *   3. **이 두 도구만** — 계좌 칸은 여기와 `lib/bank-account-core.ts` 에서만 읽는다. 연락처(phone/email)는 여전히 영구 제외이고,
 *      `lib/mcp/queries.ts` 의 다른 조회 도구는 계좌 칸을 계속 select 하지 않는다(정적 스캔 테스트가 지킨다).
 *
 * 팀은 토큰 컨텍스트(`ctx.team_id`)로만 정해진다 — 다른 팀 회원·프로젝트는 없는 것처럼 답한다.
 */

type Db = SupabaseClient<Database>;

function toToolError(e: unknown): never {
  if (e instanceof BankAccountError) throw new ToolInputError(e.message);
  throw e;
}

/** `get_member_bank_account` — 회원 한 명. */
export async function getMemberBankAccountViaMcp(
  db: Db,
  ctx: OperatorContext,
  input: { memberId?: string; name?: string },
) {
  if (!ctx.is_admin) throw new ToolDeniedError();
  const member = await resolveTeamMember(db, ctx.team_id, input);
  try {
    const [account] = await revealMemberBankAccounts(db as unknown as BankDb, {
      teamId: ctx.team_id,
      actorMemId: ctx.mem_id,
      memIds: [member.mem_id],
      source: "mcp",
      scope: "member",
    });
    if (!account) throw new ToolInputError("해당 회원을 찾을 수 없습니다.");
    return { ...bankAccountToJson(account), audit_logged: true };
  } catch (e) {
    return toToolError(e);
  }
}

/** 회비 프로젝트를 id 또는 이름(완전일치, 대소문자 무시)으로 찾는다. 이 팀 것만. */
async function resolveDuesProjectId(db: Db, teamId: string, input: { projectId?: string; projectName?: string }) {
  if (input.projectId) return input.projectId;
  if (!input.projectName) throw new ToolInputError("project_id 또는 project_name 중 하나는 필요합니다.");
  const { data, error } = await db
    .from("fee_prj_mst")
    .select("prj_id, prj_nm")
    .eq("team_id", teamId)
    .eq("vers", 0)
    .eq("del_yn", false)
    .ilike("prj_nm", escapeLikePattern(input.projectName));
  if (error) throw error;
  const rows = (data ?? []) as { prj_id: string; prj_nm: string }[];
  if (rows.length === 0) throw new ToolInputError("해당 프로젝트를 찾을 수 없습니다.");
  if (rows.length > 1) {
    throw new ToolInputError(
      `같은 이름의 프로젝트가 ${rows.length}개입니다. project_id 로 다시 불러 주세요: ` +
        rows.map((r) => `${r.prj_nm}(${r.prj_id})`).join(", "),
    );
  }
  return rows[0].prj_id;
}

/**
 * `list_dues_project_bank_accounts` — 회비 프로젝트의 환급 대상(확정 입금한 회원) 전원.
 * 회비 기능 게이트는 라우트의 `runDuesTool` 이 한다.
 */
export async function listDuesProjectBankAccountsViaMcp(
  db: Db,
  ctx: OperatorContext,
  input: { projectId?: string; projectName?: string },
) {
  if (!ctx.is_admin) throw new ToolDeniedError();
  const loose = db as unknown as BankDb;
  try {
    const prjId = await resolveDuesProjectId(db, ctx.team_id, input);
    const targets = await getDuesProjectRefundTargets(loose, ctx.team_id, prjId);
    const accounts =
      targets.members.length === 0
        ? []
        : await revealMemberBankAccounts(loose, {
            teamId: ctx.team_id,
            actorMemId: ctx.mem_id,
            memIds: targets.members.map((m) => m.mem_id),
            source: "mcp",
            scope: "project",
            refId: prjId,
            // 전원이 팀을 떠났어도 실패시키지 않는다 — 아래에서 사람마다 note 로 답한다
            allowEmpty: true,
          });
    const byId = new Map(accounts.map((a) => [a.mem_id, a]));
    const members = targets.members.map((m) => {
      const a = byId.get(m.mem_id);
      return a
        ? { ...bankAccountToJson(a), deposit_amt: m.deposit_amt }
        : // 팀을 떠나 소속이 없는 회원 — 계좌는 주지 않는다(팀 경계)
          { member_id: m.mem_id, member_name: m.mem_nm, registered: null, deposit_amt: m.deposit_amt, note: "우리 팀 소속이 아니라 계좌를 볼 수 없어요" };
    });
    return {
      project_id: targets.prj_id,
      project_name: targets.prj_nm,
      count: members.length,
      registered_count: accounts.filter((a) => a.registered).length,
      unmatched_deposit_count: targets.unmatched_cnt,
      members,
      audit_logged: accounts.length > 0,
    };
  } catch (e) {
    return toToolError(e);
  }
}
