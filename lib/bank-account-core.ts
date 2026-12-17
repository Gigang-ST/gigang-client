import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

import {
  isBankChange,
  isBankRegistered,
  resolveBankUpdatedAt,
  type BankViewScope,
  type BankViewSource,
  type MemberBankAccount,
  type MemberBankStatus,
} from "@/lib/bank-account";
import { fetchAllRows } from "@/lib/supabase/fetch-all";

/**
 * 회원 환급계좌 — 클라이언트 주입식 코어(#791). 관리자 화면 서버 액션과 운영 MCP 가 **같은 함수**를 쓴다.
 *
 * - 넘겨받는 클라이언트는 **service_role**(RLS 우회)이다. 계좌 칸은 로그인 세션이 못 읽게 막혀 있다
 *   (`20261217100100_mem_mst_bank_cols_select_revoke.sql`). 그래서 **권한(admin) 판정은 호출부 책임**이고,
 *   여기서는 팀 경계만 지킨다 — 대상이 `teamId` 소속(team_mem_rel vers=0·del_yn=false)이 아니면 없는 것처럼 뺀다.
 * - **감사 로그를 먼저 쓰고, 성공해야만 계좌를 읽어 돌려준다**(fail-closed). 기록 없이 계좌가 나가는 길이 없게.
 * - 이 모듈엔 `next/*` 를 넣지 않는다 — MCP 라우트와 서버 액션이 실행 컨텍스트가 달라서다.
 */

// 감사 로그·변경 이력 테이블은 생성 타입에 없다(또는 json 칸이라 느슨하게 읽는다).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type BankDb = SupabaseClient<any>;

/** 이 오류 메시지는 화면·MCP 응답에 그대로 보여도 된다(입력·대상 문제). */
export class BankAccountError extends Error {
  constructor(
    message: string,
    readonly code: "not_found" | "audit_failed" | "invalid",
  ) {
    super(message);
    this.name = "BankAccountError";
  }
}

/** 한 번에 펼칠 수 있는 최대 인원 — 프로젝트 하나의 참가자로 충분하고, 실수로 팀 전체를 긁지 않게. */
export const BANK_REVEAL_MAX = 200;

type MemRow = { mem_id: string; mem_nm: string; crt_at: string | null; bank_nm: string | null; bank_acct_no: string | null };

/** 넘겨받은 id 중 이 팀 소속만 남긴다(입력 순서 유지·중복 제거). */
async function filterTeamMemIds(db: BankDb, teamId: string, memIds: string[]): Promise<string[]> {
  const unique = [...new Set(memIds)];
  if (unique.length === 0) return [];
  const { data, error } = await db
    .from("team_mem_rel")
    .select("mem_id")
    .eq("team_id", teamId)
    .eq("vers", 0)
    .eq("del_yn", false)
    .in("mem_id", unique);
  if (error) throw new Error(`팀 소속 확인 실패: ${error.message}`);
  const inTeam = new Set(((data ?? []) as { mem_id: string }[]).map((r) => r.mem_id));
  return unique.filter((id) => inTeam.has(id));
}

async function readMemRows(db: BankDb, memIds: string[], withAccount: boolean): Promise<MemRow[]> {
  if (memIds.length === 0) return [];
  // 상태만 볼 때도 등록 판정에 번호가 필요하다(돌려주지는 않는다). 은행명은 펼칠 때만 읽는다.
  const { data, error } = withAccount
    ? await db.from("mem_mst").select("mem_id, mem_nm, crt_at, bank_nm, bank_acct_no").eq("vers", 0).in("mem_id", memIds)
    : await db.from("mem_mst").select("mem_id, mem_nm, crt_at, bank_acct_no").eq("vers", 0).in("mem_id", memIds);
  if (error) throw new Error(`회원 조회 실패: ${error.message}`);
  return ((data ?? []) as Partial<MemRow>[]).map((r) => ({ bank_nm: null, ...r }) as MemRow);
}

/** 회원별 계좌 칸 변경 시각들(변경 이력). 회원·기간이 늘수록 커지므로 끝까지 읽는다. */
async function readBankChangeAts(db: BankDb, memIds: string[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  if (memIds.length === 0) return out;
  const rows = await fetchAllRows<{ chg_id: string; row_id: string; chg_cols_json: unknown; crt_at: string }>(
    () =>
      db
        .from("chg_hist")
        .select("chg_id, row_id, chg_cols_json, crt_at")
        .eq("tbl_nm", "mem_mst")
        .eq("chg_tp_cd", "UPDATE")
        .in("row_id", memIds)
        .order("chg_id", { ascending: true }),
    { label: "bank-chg-hist" },
  );
  for (const r of rows) {
    if (!isBankChange(r.chg_cols_json)) continue;
    const list = out.get(r.row_id) ?? [];
    list.push(r.crt_at);
    out.set(r.row_id, list);
  }
  return out;
}

function toStatus(m: MemRow, changes: Map<string, string[]>): MemberBankStatus {
  const registered = isBankRegistered(m.bank_acct_no);
  return {
    mem_id: m.mem_id,
    mem_nm: m.mem_nm,
    registered,
    updated_at: resolveBankUpdatedAt({
      registered,
      memCrtAt: m.crt_at,
      bankChangeAts: changes.get(m.mem_id) ?? [],
    }),
  };
}

function orderBy<T extends { mem_id: string }>(rows: T[], ids: string[]): T[] {
  const byId = new Map(rows.map((r) => [r.mem_id, r]));
  return ids.map((id) => byId.get(id)).filter((r): r is T => !!r);
}

/**
 * 등록 여부·마지막 수정 시각만(계좌 번호·은행은 없음) — 감사 로그 없이 보여 줘도 되는 범위.
 * 팀 밖 회원은 결과에서 빠진다.
 */
export async function getMemberBankStatuses(db: BankDb, teamId: string, memIds: string[]): Promise<MemberBankStatus[]> {
  const ids = await filterTeamMemIds(db, teamId, memIds);
  const [mems, changes] = await Promise.all([readMemRows(db, ids, false), readBankChangeAts(db, ids)]);
  return orderBy(
    mems.map((m) => toStatus(m, changes)),
    ids,
  );
}

/**
 * 계좌 전체를 펼친다 — **감사 로그를 먼저 남기고**, 성공했을 때만 읽어 돌려준다.
 * 팀 밖 회원은 조용히 빠지고(로그도 안 남는다), 남는 사람이 없으면 not_found.
 */
export async function revealMemberBankAccounts(
  db: BankDb,
  input: {
    teamId: string;
    actorMemId: string;
    memIds: string[];
    source: BankViewSource;
    scope: BankViewScope;
    /** scope=project 일 때 회비 프로젝트 id */
    refId?: string | null;
    /** 팀 소속이 한 명도 없을 때 not_found 대신 빈 배열(기록도 없음) — 프로젝트 대상이 전원 탈퇴한 경우 */
    allowEmpty?: boolean;
  },
): Promise<MemberBankAccount[]> {
  if (input.memIds.length > BANK_REVEAL_MAX) {
    throw new BankAccountError(`한 번에 ${BANK_REVEAL_MAX}명까지만 볼 수 있어요.`, "invalid");
  }
  const ids = await filterTeamMemIds(db, input.teamId, input.memIds);
  if (ids.length === 0) {
    if (input.allowEmpty) return [];
    throw new BankAccountError("해당 회원을 찾을 수 없습니다.", "not_found");
  }

  const viewReqId = crypto.randomUUID();
  const { error: logErr } = await db.from("mem_bank_view_log").insert(
    ids.map((target) => ({
      view_req_id: viewReqId,
      team_id: input.teamId,
      actor_mem_id: input.actorMemId,
      target_mem_id: target,
      view_src_cd: input.source,
      view_scope_cd: input.scope,
      ref_id: input.refId ?? null,
    })),
  );
  if (logErr) {
    // 기록을 못 남기면 계좌도 안 보여 준다.
    console.error("[bank-account] 조회 기록 실패", logErr.message);
    throw new BankAccountError("조회 기록을 남기지 못해 계좌를 보여 줄 수 없어요. 잠시 뒤 다시 시도해 주세요.", "audit_failed");
  }

  const [mems, changes] = await Promise.all([readMemRows(db, ids, true), readBankChangeAts(db, ids)]);
  return orderBy(
    mems.map((m) => {
      const status = toStatus(m, changes);
      return {
        ...status,
        bank_nm: status.registered ? m.bank_nm : null,
        bank_acct_no: status.registered ? m.bank_acct_no : null,
        holder_nm: m.mem_nm,
      };
    }),
    ids,
  );
}

/** 회비 프로젝트의 환급 대상 = 그 프로젝트에 확정 입금한 회원(회원 매칭된 것만). */
export type DuesProjectRefundTargets = {
  prj_id: string;
  prj_nm: string;
  /** 입금 합계 큰 순 → 이름순 */
  members: { mem_id: string; mem_nm: string; deposit_amt: number }[];
  /** 회원과 매칭 안 된 입금 건수(입금자명만 있는 것) — 계좌를 알 수 없다 */
  unmatched_cnt: number;
};

/**
 * 회비 프로젝트(fee_prj_mst)의 환급 대상 회원. 프로젝트가 이 팀 것이 아니면 not_found.
 * 확정(is_cfm_yn)·미삭제 **입금**만 본다 — 프로젝트 상세 화면의 집계와 같은 기준.
 */
export async function getDuesProjectRefundTargets(
  db: BankDb,
  teamId: string,
  prjId: string,
): Promise<DuesProjectRefundTargets> {
  const { data: prj, error: prjErr } = await db
    .from("fee_prj_mst")
    .select("prj_id, prj_nm")
    .eq("team_id", teamId)
    .eq("prj_id", prjId)
    .eq("vers", 0)
    .eq("del_yn", false)
    .maybeSingle();
  if (prjErr) throw new Error(`프로젝트 조회 실패: ${prjErr.message}`);
  if (!prj) throw new BankAccountError("해당 프로젝트를 찾을 수 없습니다.", "not_found");

  const txns = await fetchAllRows<{ txn_id: string; mem_id: string | null; txn_amt: number }>(
    () =>
      db
        .from("fee_txn_hist")
        .select("txn_id, mem_id, txn_amt")
        .eq("team_id", teamId)
        .eq("project_id", prjId)
        .eq("is_cfm_yn", true)
        .eq("del_yn", false)
        .eq("txn_io_enm", "deposit")
        .order("txn_id", { ascending: true }),
    { label: "dues-project-refund-targets" },
  );

  const sum = new Map<string, number>();
  let unmatched = 0;
  for (const t of txns) {
    if (!t.mem_id) {
      unmatched += 1;
      continue;
    }
    sum.set(t.mem_id, (sum.get(t.mem_id) ?? 0) + (t.txn_amt ?? 0));
  }

  const ids = [...sum.keys()];
  const names = new Map<string, string>();
  if (ids.length > 0) {
    const { data: mems, error: memErr } = await db.from("mem_mst").select("mem_id, mem_nm").eq("vers", 0).in("mem_id", ids);
    if (memErr) throw new Error(`회원 조회 실패: ${memErr.message}`);
    for (const m of (mems ?? []) as { mem_id: string; mem_nm: string }[]) names.set(m.mem_id, m.mem_nm);
  }

  const members = ids
    .map((id) => ({ mem_id: id, mem_nm: names.get(id) ?? "(이름 없음)", deposit_amt: sum.get(id) ?? 0 }))
    .sort((a, b) => b.deposit_amt - a.deposit_amt || a.mem_nm.localeCompare(b.mem_nm, "ko"));

  return { prj_id: prj.prj_id as string, prj_nm: prj.prj_nm as string, members, unmatched_cnt: unmatched };
}
