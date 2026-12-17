"use server";

import { z } from "zod";

import type { MemberBankAccount, MemberBankStatus } from "@/lib/bank-account";
import {
  BankAccountError,
  getDuesProjectRefundTargets,
  getMemberBankStatuses,
  revealMemberBankAccounts,
} from "@/lib/bank-account-core";
import { withAdmin } from "@/lib/actions/auth";
import { getRequestTeamContext } from "@/lib/queries/request-team";
import { createUntypedAdminClient } from "@/lib/supabase/admin";
import { getTeamCfg } from "@/lib/team-cfg/read";

/**
 * 관리자 화면 — 회원 환급계좌 조회(#791).
 *
 * - 관문은 `withAdmin`(로그인 + admin/owner + **활동 중**). 화면을 감추는 건 안내일 뿐이고 액션은 직접 불릴 수 있어
 *   여기서 다시 판정한다. 팀은 요청 주소(`getRequestTeamContext`)로만 정한다 — 다른 팀 회원 id 를 넣어도 빠진다.
 * - 계좌 번호를 돌려주는 액션(`reveal*`)은 **조회 기록을 먼저 남긴다**(코어가 fail-closed). 등록 여부·수정 시각만
 *   돌려주는 `getMemberBankStatusAction` 은 번호가 없으므로 기록하지 않는다.
 * - 계좌는 페이지 렌더(RSC payload)에 싣지 않고 이 액션으로만 내려준다 — 링크 미리 받기(prefetch)로 계좌가 새거나
 *   조회 기록이 저절로 쌓이지 않게, 운영진이 「보기」를 누른 순간만 센다.
 */

const uuid = z.string().uuid();

type Fail = { ok: false; message: string };

function failOf(e: unknown, fallback: string): Fail {
  if (e instanceof BankAccountError) return { ok: false, message: e.message };
  console.error("[admin/bank-account]", e);
  return { ok: false, message: fallback };
}

/** 회원 한 명의 등록 여부·마지막 수정 시각(번호 없음). */
export async function getMemberBankStatusAction(
  memId: string,
): Promise<{ ok: true; status: MemberBankStatus | null } | Fail> {
  return withAdmin(async () => {
    if (!uuid.safeParse(memId).success) return { ok: false as const, message: "잘못된 회원입니다." };
    try {
      const { teamId } = await getRequestTeamContext();
      const [status] = await getMemberBankStatuses(createUntypedAdminClient(), teamId, [memId]);
      return { ok: true as const, status: status ?? null };
    } catch (e) {
      return failOf(e, "계좌 상태를 불러오지 못했어요.");
    }
  });
}

/** 회원 한 명의 환급계좌를 펼친다 — 조회 기록(admin_ui · member)을 남긴다. */
export async function revealMemberBankAccountAction(
  memId: string,
): Promise<{ ok: true; account: MemberBankAccount } | Fail> {
  return withAdmin(async ({ member }) => {
    if (!uuid.safeParse(memId).success) return { ok: false as const, message: "잘못된 회원입니다." };
    try {
      const { teamId } = await getRequestTeamContext();
      const [account] = await revealMemberBankAccounts(createUntypedAdminClient(), {
        teamId,
        actorMemId: member.id,
        memIds: [memId],
        source: "admin_ui",
        scope: "member",
      });
      if (!account) return { ok: false as const, message: "해당 회원을 찾을 수 없습니다." };
      return { ok: true as const, account };
    } catch (e) {
      return failOf(e, "계좌를 불러오지 못했어요.");
    }
  });
}

/**
 * 회비 프로젝트의 환급 대상(확정 입금한 회원) 전원의 계좌를 한 번에 펼친다 — 조회 기록(admin_ui · project)을
 * 대상 회원 수만큼 남긴다. 회비 기능이 꺼진 팀은 못 쓴다(회비 화면 레이아웃과 같은 경계).
 */
export async function revealDuesProjectBankAccountsAction(
  prjId: string,
): Promise<{ ok: true; accounts: MemberBankAccount[] } | Fail> {
  return withAdmin(async ({ member }) => {
    if (!uuid.safeParse(prjId).success) return { ok: false as const, message: "잘못된 프로젝트입니다." };
    try {
      const { teamId } = await getRequestTeamContext();
      if (!(await getTeamCfg(teamId, "feature.dues"))) {
        return { ok: false as const, message: "이 팀은 회비 기능을 쓰지 않아요." };
      }
      const db = createUntypedAdminClient();
      const targets = await getDuesProjectRefundTargets(db, teamId, prjId);
      if (targets.members.length === 0) return { ok: true as const, accounts: [] };
      const accounts = await revealMemberBankAccounts(db, {
        teamId,
        actorMemId: member.id,
        memIds: targets.members.map((m) => m.mem_id),
        source: "admin_ui",
        scope: "project",
        refId: prjId,
        allowEmpty: true,
      });
      return { ok: true as const, accounts };
    } catch (e) {
      return failOf(e, "계좌를 불러오지 못했어요.");
    }
  });
}
