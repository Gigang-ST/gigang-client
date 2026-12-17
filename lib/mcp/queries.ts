import type { SupabaseClient } from "@supabase/supabase-js";

import { dayjs } from "@/lib/dayjs";
import type { Database } from "@/lib/supabase/database.types";
import { fetchAllRows } from "@/lib/supabase/fetch-all";
import { resolveTeamCfgValue } from "@/lib/team-cfg/registry";
import { JOIN_PURP_SHORT_LABELS, PACE_LABELS } from "@/lib/validations/member";
import {
  formatRecTime,
  RUN_CAREER_LABELS,
  START_INFO_SRC_LABELS,
  START_REC_DIST_CODES,
  START_REC_DIST_LABELS,
  WKLY_DIST_LABELS,
} from "@/lib/validations/start-info";

/**
 * 기강 운영 MCP — 6개 읽기 도구의 쿼리 로직(SG-04, 스펙 §4·§5).
 *
 * 설계 원칙
 * - **team_id 강제 스코프**: 모든 함수는 operator ctx의 `teamId`를 필수 인자로 받는다.
 *   도구는 절대 team 파라미터를 노출하지 않으며, 여기서도 team을 인자로만 받아 필터에 강제한다.
 * - **service-role 클라이언트 주입식 순수함수**: 클라이언트를 인자로 받아 이 모듈은
 *   `server-only` 체인(admin.ts 등)을 import 하지 않는다 → vitest server-only 함정 회피
 *   ([[troubleshooting/vitest-server-only-trap]]). 집계·정렬 등 순수 로직은 별도 export 해 단위 테스트한다.
 * - **민감정보 전면 차단(M-03 불변식)**: 어떤 select 목록에도 `phone_no·email_addr·bank_nm·
 *   bank_acct_no`를 포함하지 않는다. `get_member_profile`도 생일·성별·소개·아바타까지만 반환한다.
 *   (유일한 예외는 환급계좌 도구 — `lib/mcp/bank-account.ts`, #791. 계좌 칸은 `lib/bank-account-core.ts` 만 읽고
 *   이 파일은 계속 계좌·연락처를 select 하지 않는다.)
 * - **정본 행 규약(vers=0)**: `team_mem_rel`·`mem_mst`는 앱 전역과 동일하게 `vers=0 & del_yn=false`를
 *   현재 정본으로 본다(lib/queries/app-member.ts, lib/mcp/auth.ts 동일). 스펙 §5 baseline SQL 본문은
 *   `vers=0`을 생략했으나, dev 실데이터에는 `del_yn=false & vers>0`인 낡은 team_mem_rel 행이 존재해
 *   그대로 두면 동일 멤버가 중복되거나 'left' 멤버가 'active'로 되살아난다(중복·유령 행). 정확도 기준
 *   M-01은 이 정본 규약(vers=0)으로 보정한 baseline과 대조한다.
 */

/** 알려진 안전 에러(입력·미존재) — 라우트가 사용자에게 그대로 노출해도 무방한 메시지만 담는다. */
export class ToolInputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToolInputError";
  }
}

/**
 * 권한 부족 거부(스펙 §6 G-2 / §7 403). MCP 는 단일 200 채널이라 HTTP 403 대신 tool error 로
 * 반환하되, 사유는 안전 메시지만 노출한다.
 *
 * admin 게이트가 걸린 **모든** 도구가 이 타입을 공유한다 — `send_push` 의 `SendPushDeniedError`
 * 도 이 타입을 상속하므로, 라우트는 `ToolDeniedError` 하나만 잡으면 된다. 게이트가 늘 때마다
 * 라우트의 catch 목록을 손대야 하면 언젠가 한 곳을 빠뜨려 거부 사유가 일반 메시지로 마스킹된다.
 */
export class ToolDeniedError extends Error {
  constructor(message = "이 작업은 운영진(admin)만 실행할 수 있습니다.") {
    super(message);
    this.name = "ToolDeniedError";
  }
}

type Db = SupabaseClient<Database>;

const KST = "Asia/Seoul";

/** 임베디드 관계 결과를 to-one으로 정규화(타입 추론이 배열/객체로 갈릴 때 방어). */
function pickOne<T>(rel: T | T[] | null | undefined): T | null {
  if (rel == null) return null;
  return Array.isArray(rel) ? (rel[0] ?? null) : rel;
}

/**
 * PostgREST `ilike` 패턴에서 LIKE 메타문자를 리터럴로 이스케이프한다(PII 대량 열람 차단).
 *
 * baseline §5.4 는 `lower(mem_nm)=lower(name)`(대소문자 무시 **완전일치**)인데, 그냥
 * `ilike(name)` 을 쓰면 입력의 `%`·`_` 가 와일드카드로 해석돼 `name="%"` 한 번에 팀 전원
 * 프로필(생일·성별 포함)이 반환된다. 입력의 `\`·`%`·`_` 를 각각 `\\`·`\%`·`\_` 로 치환하면
 * PostgREST 기본 escape(백슬래시) 규칙에 따라 리터럴로만 매칭돼 완전일치와 동치가 된다.
 *
 * 하나의 정규식으로 한 번에 치환해 `\` 중복 이스케이프를 피한다(예: `%`→`\%`, `foo_bar`→`foo\_bar`).
 */
export function escapeLikePattern(input: string): string {
  return input.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

/**
 * KST 달력일(`date` 미지정 시 오늘) 하루의 UTC 반열림 구간을 계산한다.
 * baseline의 `(stt_at at time zone 'Asia/Seoul')::date = :day`와 동치인
 * `stt_at >= startIso and stt_at < endIso` 필터로 변환하기 위한 순수 함수.
 */
export function kstDayRange(date?: string): {
  day: string;
  startIso: string;
  endIso: string;
} {
  const day =
    typeof date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? date
      : dayjs().tz(KST).format("YYYY-MM-DD");
  const start = dayjs.tz(day, KST);
  return {
    day,
    startIso: start.toISOString(),
    endIso: start.add(1, "day").toISOString(),
  };
}

// ── 출력 행 타입 ────────────────────────────────────────────────────────────

export type TodayGatheringRow = {
  gthr_id: string;
  gthr_nm: string;
  gthr_type_enm: string;
  stt_at: string;
  end_at: string | null;
  loc_txt: string | null;
  max_prt_cnt: number | null;
  desc_txt: string | null;
  attendee_cnt: number;
};

/**
 * 가입 온보딩 러닝 프로필 — 역·거리·페이스는 사람 것(`mem_onbd_prf`), 가입 목적은 팀별(`team_mem_onbd_rel`).
 * 코드는 라벨로 디코딩해 노출한다.
 * 유입경로(join_src)·전화·이메일·계좌는 원천 테이블 어디에도 select 하지 않는다(M-03 불변식).
 */
export type RunningProfile = {
  near_stn: string | null;
  avg_run_dist_km: number | null;
  avg_pace: string | null;
  join_purposes: string[];
  /**
   * 시작 정보(이슈 #719) — 본인이 적은 경력·주간 거리·기록. **자기신고 기준선**이라 대회 기록이 아니다.
   * **admin 응답에만 키가 생긴다**(생일·성별과 같은 방식 — 비-admin 은 select 에서부터 뺀다).
   * 입력한 적 없으면 null. `entered_at`·`entered_via` 로 가입 때 적은 값과 나중에 채운 값을 가른다.
   */
  start_info?: StartInfoSummary | null;
};

export type StartInfoSummary = {
  run_career: string | null;
  weekly_distance: string | null;
  /** "아직 완주 못 해봄" */
  never_finished: boolean;
  /** 자기신고 기록 — 대회 기록(rec_race_hist)과 별개 */
  self_reported_records: { distance: string; time: string }[];
  entered_via: string | null;
  entered_at: string | null;
};

export type RecentMemberRow = {
  mem_id: string;
  mem_nm: string;
  join_dt: string | null;
  team_role_cd: string;
  mem_st_cd: string;
} & RunningProfile;

export type AttendanceRow = {
  mem_id: string;
  mem_nm: string;
  join_dt: string | null;
  attendance_cnt: number;
  last_attended_at: string | null;
};

/**
 * `list_gathering_non_attendees` 출력. 참석 통계 두 칸은 **admin 응답에만** 붙는다(#496) —
 * `list_members_attendance` 를 admin 으로 좁힌 것과 같은 데이터라서다. 비-admin 응답에는
 * 키 자체가 없고 정렬도 이름순이다(§listGatheringNonAttendees).
 */
export type NonAttendeeRow = {
  mem_id: string;
  mem_nm: string;
  join_dt: string | null;
  /** admin 전용(#496). */
  attendance_cnt?: number;
  /** admin 전용(#496). */
  last_attended_at?: string | null;
};

/**
 * `get_member_profile` 출력.
 *
 * `birth_dt`·`gdr_enm` 는 **admin 에게만** 실린다(#496). 이 둘은 공개 프로필 카드 RPC
 * (`get_public_member_card`)에 없는 값이고, 앱에서 보이는 곳은 관리자 화면
 * (`admin/members`·`admin/dues/exemptions`)과 본인 프로필 수정뿐이다. 나머지 필드는
 * 공개판 카드에 이미 나오므로 멤버 토큰에도 그대로 준다(뉴비↔모임 매칭이 이 MCP 의 주 용도).
 *
 * 비-admin 응답에는 **키 자체가 없다** — select 목록에서 빼기 때문에 응답 후처리 누락으로
 * 새어 나갈 여지가 구조적으로 없다.
 */
export type MemberProfileRow = {
  mem_id: string;
  mem_nm: string;
  /** admin 전용(#496). 비-admin 응답에는 키가 존재하지 않는다. */
  birth_dt?: string | null;
  /** admin 전용(#496). 비-admin 응답에는 키가 존재하지 않는다. */
  gdr_enm?: string | null;
  join_dt: string | null;
  team_role_cd: string;
  mem_st_cd: string;
  intro_txt: string | null;
  avatar_url: string | null;
} & RunningProfile;

/**
 * `getMemberProfile` 의 임베디드 `mem_mst` 형상. `birth_dt`·`gdr_enm` 은 admin select 에만
 * 들어가므로 선택 키다(#496) — 비-admin 경로에서는 애초에 뽑히지 않는다.
 */
type MemMstEmbedded = {
  mem_id: string;
  mem_nm: string;
  birth_dt?: string | null;
  gdr_enm?: string | null;
  avatar_url: string | null;
};

export type PushStatusRow = {
  mem_id: string;
  mem_nm: string;
  mem_st_cd: string;
  push_enabled: boolean;
};

/** 집계용 최소 멤버 형태. */
type MemberSeed = { mem_id: string; mem_nm: string; join_dt: string | null };
/** 집계용 참석 이벤트(과거 팀 모임 1건 참석 = 1행). */
type AttendanceEvent = { mem_id: string; stt_at: string | null };

// ── 순수 집계·정렬 로직(단위 테스트 대상) ─────────────────────────────────────

/**
 * baseline 정렬 규약: `last_attended_at asc nulls first, attendance_cnt asc`.
 * (전혀/오래 안 나온 멤버가 앞) — 최종 호출 판단은 AI가 하도록 사실만 정렬한다.
 * ISO timestamptz 문자열(모두 동일 +00:00 오프셋)의 사전식 비교 = 시간순.
 */
function compareAttendance(a: AttendanceRow, b: AttendanceRow): number {
  const al = a.last_attended_at;
  const bl = b.last_attended_at;
  if (al === null && bl !== null) return -1; // nulls first
  if (al !== null && bl === null) return 1;
  if (al !== null && bl !== null) {
    if (al < bl) return -1;
    if (al > bl) return 1;
  }
  return a.attendance_cnt - b.attendance_cnt;
}

/**
 * 멤버 목록에 각자의 과거 팀 모임 참석 횟수/마지막 참석시각을 left-merge 후 정렬한다.
 * baseline §5.3/§5.5의 `count(...) filter (where stt_at<=now)` / `max(...) filter (...)`와 동치:
 * `events`는 이미 "과거 & 팀 & 미삭제 모임" 참석으로 필터된 행만 담겨야 한다.
 */
export function aggregateAttendance(
  members: MemberSeed[],
  events: AttendanceEvent[],
  limit?: number,
): AttendanceRow[] {
  const byMem = new Map<string, { cnt: number; last: string | null }>();
  for (const e of events) {
    const cur = byMem.get(e.mem_id) ?? { cnt: 0, last: null };
    cur.cnt += 1;
    if (
      e.stt_at !== null &&
      (cur.last === null || dayjs(e.stt_at).isAfter(dayjs(cur.last)))
    ) {
      cur.last = e.stt_at;
    }
    byMem.set(e.mem_id, cur);
  }
  const rows: AttendanceRow[] = members.map((m) => {
    const agg = byMem.get(m.mem_id);
    return {
      mem_id: m.mem_id,
      mem_nm: m.mem_nm,
      join_dt: m.join_dt,
      attendance_cnt: agg?.cnt ?? 0,
      last_attended_at: agg?.last ?? null,
    };
  });
  rows.sort(compareAttendance);
  return typeof limit === "number" ? rows.slice(0, limit) : rows;
}

/**
 * 멤버별 푸시 구독 여부를 표시하고 baseline §5.6 정렬(`push_enabled asc, mem_nm`)로 정렬한다.
 * 이름 단위 정렬은 DB collation과 완전히 일치하지 않을 수 있어(핵심은 push_enabled 그룹핑) 참고.
 */
export function buildPushStatus(
  members: Array<{ mem_id: string; mem_nm: string; mem_st_cd: string }>,
  subscribedMemIds: ReadonlySet<string>,
): PushStatusRow[] {
  const rows: PushStatusRow[] = members.map((m) => ({
    mem_id: m.mem_id,
    mem_nm: m.mem_nm,
    mem_st_cd: m.mem_st_cd,
    push_enabled: subscribedMemIds.has(m.mem_id),
  }));
  rows.sort((a, b) => {
    if (a.push_enabled !== b.push_enabled) return a.push_enabled ? 1 : -1; // false first
    return a.mem_nm.localeCompare(b.mem_nm);
  });
  return rows;
}

/**
 * `avg_pace_cd` → 사람이 읽는 페이스 라벨(`lib/validations/member.ts` PACE_LABELS 재사용).
 * cmm코드가 아니므로 알 수 없는 코드가 들어와도 에러 없이 코드 원문을 그대로 반환한다.
 */
export function decodePaceLabel(code: string | null): string | null {
  if (!code) return null;
  return (PACE_LABELS as Record<string, string>)[code] ?? code;
}

/**
 * `join_purp_cds` → 짧은 가입 목적 라벨 배열(JOIN_PURP_SHORT_LABELS 재사용).
 * 알 수 없는 코드는 코드 원문을 유지, 데이터 없으면 빈 배열.
 */
export function decodeJoinPurposes(codes: string[] | null | undefined): string[] {
  if (!codes || codes.length === 0) return [];
  return codes.map((c) => (JOIN_PURP_SHORT_LABELS as Record<string, string>)[c] ?? c);
}

/**
 * 시작 정보 요약 — 코드를 라벨로 디코딩한다. 입력 시각이 없으면(= 한 번도 안 적음) null.
 * 유입경로(join_src)는 여기서도 읽지 않는다(M-03 불변식).
 */
export function buildStartInfoSummary(
  prf: {
    run_career_cd?: string | null;
    wkly_dist_cd?: string | null;
    start_rec_none_yn?: boolean | null;
    start_info_src_cd?: string | null;
    start_info_at?: string | null;
  },
  recs: { dist_cd: string; rec_sec: number }[],
): StartInfoSummary | null {
  if (!prf.start_info_at) return null;
  const order = START_REC_DIST_CODES as readonly string[];
  return {
    run_career: prf.run_career_cd ? (RUN_CAREER_LABELS as Record<string, string>)[prf.run_career_cd] ?? prf.run_career_cd : null,
    weekly_distance: prf.wkly_dist_cd ? (WKLY_DIST_LABELS as Record<string, string>)[prf.wkly_dist_cd] ?? prf.wkly_dist_cd : null,
    never_finished: prf.start_rec_none_yn === true,
    self_reported_records: [...recs]
      .sort((a, b) => order.indexOf(a.dist_cd) - order.indexOf(b.dist_cd))
      .map((r) => ({
        distance: (START_REC_DIST_LABELS as Record<string, string>)[r.dist_cd] ?? r.dist_cd,
        time: formatRecTime(r.rec_sec),
      })),
    entered_via: prf.start_info_src_cd
      ? (START_INFO_SRC_LABELS as Record<string, string>)[prf.start_info_src_cd] ?? prf.start_info_src_cd
      : null,
    entered_at: prf.start_info_at,
  };
}

// ── 쿼리 함수(supabase 주입) ─────────────────────────────────────────────────

/** 활성 팀 멤버(정본 vers=0) 시드 목록 — 5.3/5.5 공통 기반. */
async function fetchActiveMemberSeeds(
  supabase: Db,
  teamId: string,
): Promise<MemberSeed[]> {
  const { data, error } = await supabase
    .from("team_mem_rel")
    .select("mem_id, join_dt, mem_mst!inner(mem_nm)")
    .eq("team_id", teamId)
    .eq("del_yn", false)
    .eq("vers", 0)
    .eq("mem_st_cd", "active")
    .eq("mem_mst.del_yn", false);
  if (error) throw error;
  return (data ?? []).map((r) => {
    const mem = pickOne(r.mem_mst as { mem_nm: string } | { mem_nm: string }[]);
    return {
      mem_id: r.mem_id as string,
      mem_nm: mem?.mem_nm ?? "",
      join_dt: (r.join_dt as string | null) ?? null,
    };
  });
}

/**
 * mem_id 목록으로 가입 온보딩 러닝 프로필을 배치 조회한다(테이블마다 쿼리 1회, `.in`).
 * 역·거리·페이스(`mem_onbd_prf`)는 사람 것이라 호출측 mem_id 목록으로만 스코프하고,
 * 가입 목적(`team_mem_onbd_rel`)은 **이 팀 것만** 읽는다 — 다른 팀에 들어온 이유가 섞이지 않게.
 * 온보딩 개편 전 가입자 등 행이 없는 멤버는 Map에 없음 → 호출측에서 null/[] 기본값 처리.
 * 러닝 프로필을 안 쓰는 팀(팀 설정 `feature.running_profile` 끔 — 모비)은 역·거리·페이스·시작 정보를 읽지도 내보내지도 않는다
 * (화면과 같은 기준, 2026-11-26). 가입 목적만 싣는다.
 */
async function fetchRunningProfiles(
  supabase: Db,
  teamId: string,
  isAdmin: boolean,
  memIds: readonly string[],
): Promise<Map<string, RunningProfile>> {
  const map = new Map<string, RunningProfile>();
  if (memIds.length === 0) return map;
  const runningProfileOn = await readRunningProfileOn(supabase, teamId);
  // 시작 정보(경력·주간 거리·자기신고 기록)는 admin 에게만 — 비-admin 은 칸도 기록 테이블도 아예 안 읽는다.
  // select 문자열을 합치면 타입 파서가 못 읽어 리터럴 둘로 갈랐다.
  const prfQuery = !runningProfileOn
    ? Promise.resolve({ data: [], error: null })
    : isAdmin
    ? supabase
        .from("mem_onbd_prf")
        .select(
          "mem_id, near_stn_nm, avg_run_dist_km, avg_pace_cd, run_career_cd, wkly_dist_cd, start_rec_none_yn, start_info_src_cd, start_info_at",
        )
        .in("mem_id", memIds)
    : supabase
        .from("mem_onbd_prf")
        .select("mem_id, near_stn_nm, avg_run_dist_km, avg_pace_cd")
        .in("mem_id", memIds);
  const [prfRes, { data: purps, error: purpErr }, { data: recs, error: recErr }] = await Promise.all([
    prfQuery,
    supabase
      .from("team_mem_onbd_rel")
      .select("mem_id, join_purp_cds")
      .eq("team_id", teamId)
      .in("mem_id", memIds),
    isAdmin && runningProfileOn
      ? supabase.from("mem_start_rec_rel").select("mem_id, dist_cd, rec_sec").in("mem_id", memIds)
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (prfRes.error) throw prfRes.error;
  if (purpErr) throw purpErr;
  if (recErr) throw recErr;
  const data = prfRes.data as Array<{
    mem_id: string;
    near_stn_nm: string | null;
    avg_run_dist_km: number | string | null;
    avg_pace_cd: string | null;
    run_career_cd?: string | null;
    wkly_dist_cd?: string | null;
    start_rec_none_yn?: boolean | null;
    start_info_src_cd?: string | null;
    start_info_at?: string | null;
  }> | null;
  const recsByMem = new Map<string, { dist_cd: string; rec_sec: number }[]>();
  for (const r of recs ?? []) {
    const list = recsByMem.get(r.mem_id) ?? [];
    list.push({ dist_cd: r.dist_cd, rec_sec: Number(r.rec_sec) });
    recsByMem.set(r.mem_id, list);
  }
  const purpByMem = new Map((purps ?? []).map((r) => [r.mem_id, r.join_purp_cds]));
  for (const r of data ?? []) {
    map.set(r.mem_id, {
      near_stn: r.near_stn_nm ?? null,
      // numeric 컬럼은 드라이버가 문자열로 줄 수 있어 명시적으로 숫자화한다(lib/queries/onboarding-profile.ts 동일 패턴).
      avg_run_dist_km: r.avg_run_dist_km != null ? Number(r.avg_run_dist_km) : null,
      avg_pace: decodePaceLabel(r.avg_pace_cd ?? null),
      join_purposes: decodeJoinPurposes(purpByMem.get(r.mem_id) ?? null),
      ...(isAdmin ? { start_info: buildStartInfoSummary(r, recsByMem.get(r.mem_id) ?? []) } : {}),
    });
  }
  // 러닝 프로필 행이 없어도 이 팀 가입 목적이 있으면 싣는다 — 예전엔 행이 있는 사람만 돌아 가입 목적까지 빠졌다
  // (러닝 프로필을 안 쓰는 팀은 그 행을 만들지 않아 가입 목적이 통째로 사라졌다)
  for (const [memId, cds] of purpByMem) {
    if (map.has(memId)) continue;
    map.set(memId, {
      ...EMPTY_RUNNING_PROFILE,
      join_purposes: decodeJoinPurposes(cds ?? null),
      ...(isAdmin ? { start_info: null } : {}),
    });
  }
  return map;
}

/**
 * 팀 설정 `feature.running_profile` — 이 함수가 받은 클라이언트로 직접 읽는다(`lib/team-cfg/read` 는 server-only 라 MCP 코어가
 * 못 부른다). 행이 없거나 형식이 틀리면 사전 기본값(켬), 조회가 실패하면 끔 쪽으로(러닝 프로필을 안 쓰는 팀에 새지 않게).
 */
async function readRunningProfileOn(supabase: Db, teamId: string): Promise<boolean> {
  const { data, error } = await (supabase as unknown as SupabaseClient)
    .from("team_cfg")
    .select("cfg_val_json")
    .eq("team_id", teamId)
    .eq("cfg_cd", "feature.running_profile")
    .eq("vers", 0)
    .eq("del_yn", false)
    .maybeSingle();
  if (error) return false;
  return resolveTeamCfgValue("feature.running_profile", data ? (data as { cfg_val_json: unknown }).cfg_val_json : undefined);
}

const EMPTY_RUNNING_PROFILE: RunningProfile = {
  near_stn: null,
  avg_run_dist_km: null,
  avg_pace: null,
  join_purposes: [],
};

/** 과거(이미 시작된) 팀 모임 참석 이벤트 목록 — 5.3/5.5 공통 기반. */
async function fetchPastAttendanceEvents(
  supabase: Db,
  teamId: string,
): Promise<AttendanceEvent[]> {
  const nowIso = dayjs().toISOString();
  // 팀 전체·전 기간 참석이라 달마다 는다 — 1000행에서 잘리면 마지막 참석일이 틀리고
  // 멀쩡한 사람이 불참자로 뜬다. 끝까지 읽는다(실패하면 던진다).
  const data = await fetchAllRows(
    () =>
      supabase
        .from("gthr_attd_rel")
        .select("mem_id, gthr_mst!inner(stt_at)")
        .eq("gthr_mst.team_id", teamId)
        .eq("gthr_mst.del_yn", false)
        .lte("gthr_mst.stt_at", nowIso)
        .order("attd_id", { ascending: true }),
    { label: "mcp:past-attendance" },
  );
  return data.map((r) => {
    const g = pickOne(r.gthr_mst as { stt_at: string } | { stt_at: string }[]);
    return { mem_id: r.mem_id as string, stt_at: (g?.stt_at as string) ?? null };
  });
}

/** §5.1 오늘(또는 지정일, KST)의 팀 모임 + 참석자 수. */
export async function listTodayGatherings(
  supabase: Db,
  teamId: string,
  date?: string,
): Promise<TodayGatheringRow[]> {
  const { startIso, endIso } = kstDayRange(date);
  const { data, error } = await supabase
    .from("gthr_mst")
    .select(
      "gthr_id, gthr_nm, gthr_type_enm, stt_at, end_at, loc_txt, max_prt_cnt, desc_txt, gthr_attd_rel(count)",
    )
    .eq("team_id", teamId)
    .eq("del_yn", false)
    .gte("stt_at", startIso)
    .lt("stt_at", endIso)
    .order("stt_at", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((g) => {
    const countRel = g.gthr_attd_rel as Array<{ count: number }> | null;
    return {
      gthr_id: g.gthr_id as string,
      gthr_nm: g.gthr_nm as string,
      gthr_type_enm: g.gthr_type_enm as string,
      stt_at: g.stt_at as string,
      end_at: (g.end_at as string | null) ?? null,
      loc_txt: (g.loc_txt as string | null) ?? null,
      max_prt_cnt: (g.max_prt_cnt as number | null) ?? null,
      desc_txt: (g.desc_txt as string | null) ?? null,
      attendee_cnt: countRel?.[0]?.count ?? 0,
    };
  });
}

export type MyGatheringRow = {
  gthr_id: string;
  gthr_nm: string;
  gthr_type_enm: string;
  stt_at: string;
  end_at: string | null;
  loc_txt: string | null;
  attendee_cnt: number;
  /** 내 참석 신청 시각(`gthr_attd_rel.crt_at`). */
  applied_at: string | null;
};

/** `list_my_gatherings` 기본 조회 폭(일) — 오늘 ~ +30일. */
export const MY_GATHERINGS_DEFAULT_DAYS = 30;
/** 조회 기간 상한(일) — 실수로 수년치를 요청해 응답이 커지는 걸 막는다. */
export const MY_GATHERINGS_MAX_DAYS = 366;

/**
 * 내가 참석 신청한 팀 모임(KST 기간, 양끝 날짜 포함) — 시작 시각 오름차순.
 *
 * 대상 멤버를 인자로 받지 않고 호출자(`memId`)로만 스코프한다 — admin 이어도 남의 것은 못 본다.
 * 참석 취소는 `gthr_attd_rel` 행 삭제라 행이 있으면 곧 참석 중이고, 삭제·취소된 모임은
 * `gthr_mst.del_yn` 으로 걸러진다(모임 취소 = 소프트 삭제).
 */
export async function listMyGatherings(
  supabase: Db,
  teamId: string,
  memId: string,
  range: { from?: string; to?: string } = {},
): Promise<MyGatheringRow[]> {
  const fromDay = kstDayRange(range.from).day;
  const toDay =
    range.to ??
    dayjs.tz(fromDay, KST).add(MY_GATHERINGS_DEFAULT_DAYS, "day").format("YYYY-MM-DD");
  const startIso = kstDayRange(fromDay).startIso;
  const endIso = kstDayRange(toDay).endIso;
  if (endIso <= startIso) {
    throw new ToolInputError("to 는 from 보다 같거나 늦은 날짜여야 합니다.");
  }
  const spanDays = dayjs(endIso).diff(dayjs(startIso), "day");
  if (spanDays > MY_GATHERINGS_MAX_DAYS) {
    throw new ToolInputError(`조회 기간은 최대 ${MY_GATHERINGS_MAX_DAYS}일입니다.`);
  }

  const data = await fetchAllRows(
    () =>
      supabase
        .from("gthr_attd_rel")
        .select(
          "attd_id, crt_at, gthr_mst!inner(gthr_id, gthr_nm, gthr_type_enm, stt_at, end_at, loc_txt, gthr_attd_rel(count))",
        )
        .eq("mem_id", memId)
        .eq("gthr_mst.team_id", teamId)
        .eq("gthr_mst.del_yn", false)
        .gte("gthr_mst.stt_at", startIso)
        .lt("gthr_mst.stt_at", endIso)
        .order("attd_id", { ascending: true }),
    { label: "mcp:my-gatherings" },
  );

  type Mst = {
    gthr_id: string;
    gthr_nm: string;
    gthr_type_enm: string;
    stt_at: string;
    end_at: string | null;
    loc_txt: string | null;
    gthr_attd_rel: Array<{ count: number }> | null;
  };
  const rows: MyGatheringRow[] = [];
  for (const r of data) {
    const g = pickOne(r.gthr_mst as Mst | Mst[]);
    if (!g) continue;
    rows.push({
      gthr_id: g.gthr_id,
      gthr_nm: g.gthr_nm,
      gthr_type_enm: g.gthr_type_enm,
      stt_at: g.stt_at,
      end_at: g.end_at ?? null,
      loc_txt: g.loc_txt ?? null,
      attendee_cnt: g.gthr_attd_rel?.[0]?.count ?? 0,
      applied_at: (r.crt_at as string | null) ?? null,
    });
  }
  return rows.sort((a, b) => dayjs(a.stt_at).valueOf() - dayjs(b.stt_at).valueOf());
}

/** §5.2 최근 가입 멤버(join_dt desc nulls last, crt_at desc). */
export async function listRecentMembers(
  supabase: Db,
  teamId: string,
  isAdmin: boolean,
  limit = 10,
): Promise<RecentMemberRow[]> {
  const { data, error } = await supabase
    .from("team_mem_rel")
    .select("mem_id, join_dt, team_role_cd, mem_st_cd, crt_at, mem_mst!inner(mem_nm)")
    .eq("team_id", teamId)
    .eq("del_yn", false)
    .eq("vers", 0)
    .eq("mem_mst.del_yn", false)
    .order("join_dt", { ascending: false, nullsFirst: false })
    .order("crt_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  const rows = (data ?? []).map((r) => {
    const mem = pickOne(r.mem_mst as { mem_nm: string } | { mem_nm: string }[]);
    return {
      mem_id: r.mem_id as string,
      mem_nm: mem?.mem_nm ?? "",
      join_dt: (r.join_dt as string | null) ?? null,
      team_role_cd: r.team_role_cd as string,
      mem_st_cd: r.mem_st_cd as string,
    };
  });
  const profiles = await fetchRunningProfiles(
    supabase,
    teamId,
    isAdmin,
    rows.map((r) => r.mem_id),
  );
  return rows.map((r) => ({
    ...r,
    ...(profiles.get(r.mem_id) ?? EMPTY_RUNNING_PROFILE),
    ...(isAdmin && !profiles.has(r.mem_id) ? { start_info: null } : {}),
  }));
}

/**
 * §5.3 멤버별 참석 현황(오래/전혀 안 나온 순). **admin 전용**(#496).
 *
 * 앱에서 같은 통계가 있는 곳은 관리자 전용 화면
 * (`app/(info)/admin/members/participation-section.tsx`) 하나뿐이라, 멤버 토큰에 열어 두면
 * MCP 가 앱보다 넓은 창구가 된다. 거부는 쿼리 이전에 — 데이터를 뽑고 버리지 않는다.
 */
export async function listMembersAttendance(
  supabase: Db,
  teamId: string,
  isAdmin: boolean,
  limit?: number,
): Promise<AttendanceRow[]> {
  if (!isAdmin) {
    throw new ToolDeniedError(
      "멤버별 참석 현황은 운영진(admin)만 조회할 수 있습니다.",
    );
  }
  const [members, events] = await Promise.all([
    fetchActiveMemberSeeds(supabase, teamId),
    fetchPastAttendanceEvents(supabase, teamId),
  ]);
  return aggregateAttendance(members, events, limit);
}

/**
 * §5.4 멤버 프로필(연락처·계좌 절대 미포함). member_id 또는 name으로 조회.
 *
 * `isAdmin` 이 false 면 생년월일·성별을 **select 목록에서부터** 뺀다(#496) — 뽑지 않으면
 * 셀 수 없다. 응답에서 지우는 방식은 새 반환 경로가 생길 때마다 지우기를 빠뜨릴 수 있다.
 * 인자를 선택값으로 두지 않는 것도 같은 이유다: 기본값이 있으면 새 호출부가 조용히 새는 쪽으로 붙는다.
 */
export async function getMemberProfile(
  supabase: Db,
  teamId: string,
  isAdmin: boolean,
  params: { memberId?: string; name?: string },
): Promise<MemberProfileRow[]> {
  const { memberId, name } = params;
  if (!memberId && !name) {
    throw new ToolInputError("member_id 또는 name 중 하나는 필요합니다.");
  }
  const memColumns = isAdmin
    ? "mem_id, mem_nm, birth_dt, gdr_enm, avatar_url"
    : "mem_id, mem_nm, avatar_url";
  let query = supabase
    .from("team_mem_rel")
    .select(
      `join_dt, team_role_cd, mem_st_cd, intro_txt, mem_mst!inner(${memColumns})`,
    )
    .eq("team_id", teamId)
    .eq("del_yn", false)
    .eq("vers", 0)
    .eq("mem_mst.del_yn", false);
  if (memberId) {
    query = query.eq("mem_mst.mem_id", memberId);
  } else if (name) {
    // baseline lower(mem_nm)=lower(name) 동치. LIKE 메타문자를 이스케이프해 대소문자 무시
    // 완전일치를 강제한다(name="%" 같은 와일드카드로 인한 PII 대량 열람 차단, escapeLikePattern 참조).
    query = query.ilike("mem_mst.mem_nm", escapeLikePattern(name));
  }
  const { data, error } = await query;
  if (error) throw error;
  const rows = (data ?? []).map((r) => {
    const mem = pickOne(
      r.mem_mst as MemMstEmbedded | MemMstEmbedded[],
    );
    return {
      mem_id: mem?.mem_id ?? "",
      mem_nm: mem?.mem_nm ?? "",
      // admin 일 때만 키를 만든다. 비-admin 은 select 에서 이미 빠져 있어 undefined 이지만,
      // 키를 `birth_dt: undefined` 로 남기면 JSON.stringify 가 지우더라도 형상 검증이 흐려진다.
      ...(isAdmin
        ? { birth_dt: mem?.birth_dt ?? null, gdr_enm: mem?.gdr_enm ?? null }
        : {}),
      join_dt: (r.join_dt as string | null) ?? null,
      team_role_cd: r.team_role_cd as string,
      mem_st_cd: r.mem_st_cd as string,
      intro_txt: (r.intro_txt as string | null) ?? null,
      avatar_url: mem?.avatar_url ?? null,
    };
  });
  const profiles = await fetchRunningProfiles(
    supabase,
    teamId,
    isAdmin,
    rows.map((r) => r.mem_id).filter((id) => id !== ""),
  );
  return rows.map((r) => ({
    ...r,
    ...(profiles.get(r.mem_id) ?? EMPTY_RUNNING_PROFILE),
    ...(isAdmin && !profiles.has(r.mem_id) ? { start_info: null } : {}),
  }));
}

/**
 * §5.5 특정 모임 미참석 활성 멤버. **참석 통계는 admin 에게만**(#496).
 *
 * `list_members_attendance` 를 admin 으로 좁혀 놓고 이 도구를 그대로 두면, 같은 통계
 * (`attendance_cnt`·`last_attended_at`)가 미참석자 목록에 얹혀 그대로 새어 나간다 —
 * 막은 문 옆의 안 막은 창문이다. 그렇다고 도구째 막지는 않는다: **"이 벙에 누가 안 왔나"는
 * 앱에서 참석자 목록이 공개라 뒤집으면 나오는 정보**라 멤버가 알아도 되는 사실이다.
 * 그래서 `get_member_profile` 과 같은 방식으로 **필드만** 좁힌다.
 *
 * 비-admin 경로는 참석 이력을 **아예 조회하지 않는다**(뽑아서 버리지 않는다). 정렬도
 * 이름순으로 바꾼다 — `last_attended_at` 순으로 늘어놓으면 값이 없어도 **줄 순서가 곧
 * "누가 더 오래 안 나왔나"** 라서, 숫자만 지우는 건 가린 척일 뿐이다.
 */
export async function listGatheringNonAttendees(
  supabase: Db,
  teamId: string,
  isAdmin: boolean,
  gatheringId: string,
): Promise<NonAttendeeRow[]> {
  // 모임 존재·팀 스코프 검증(§7: 존재하지 않는 gathering_id → 안전 에러).
  const { data: gthr, error: gErr } = await supabase
    .from("gthr_mst")
    .select("gthr_id")
    .eq("gthr_id", gatheringId)
    .eq("team_id", teamId)
    .eq("del_yn", false)
    .maybeSingle();
  if (gErr) throw gErr;
  if (!gthr) throw new ToolInputError("해당 모임을 찾을 수 없습니다.");

  const fetchAttendeeIds = async () => {
    const { data, error } = await supabase
      .from("gthr_attd_rel")
      .select("mem_id")
      .eq("gthr_id", gatheringId);
    if (error) throw error;
    return new Set((data ?? []).map((a) => a.mem_id as string));
  };

  if (!isAdmin) {
    const [members, attendeeIds] = await Promise.all([
      fetchActiveMemberSeeds(supabase, teamId),
      fetchAttendeeIds(),
    ]);
    return members
      .filter((m) => !attendeeIds.has(m.mem_id))
      .sort((a, b) => a.mem_nm.localeCompare(b.mem_nm));
  }

  const [members, events, attendeeIds] = await Promise.all([
    fetchActiveMemberSeeds(supabase, teamId),
    fetchPastAttendanceEvents(supabase, teamId),
    fetchAttendeeIds(),
  ]);

  const nonAttendees = members.filter((m) => !attendeeIds.has(m.mem_id));
  return aggregateAttendance(nonAttendees, events);
}

/** §5.6 활성 멤버별 푸시 구독 여부. */
export async function listPushStatus(
  supabase: Db,
  teamId: string,
): Promise<PushStatusRow[]> {
  const { data: memberRows, error: mErr } = await supabase
    .from("team_mem_rel")
    .select("mem_id, mem_st_cd, mem_mst!inner(mem_nm)")
    .eq("team_id", teamId)
    .eq("del_yn", false)
    .eq("vers", 0)
    .eq("mem_st_cd", "active")
    .eq("mem_mst.del_yn", false);
  if (mErr) throw mErr;

  const { data: subs, error: sErr } = await supabase
    .from("push_sub_rel")
    .select("mem_id")
    .eq("team_id", teamId);
  if (sErr) throw sErr;

  const subscribed = new Set((subs ?? []).map((s) => s.mem_id as string));
  const members = (memberRows ?? []).map((r) => {
    const mem = pickOne(r.mem_mst as { mem_nm: string } | { mem_nm: string }[]);
    return {
      mem_id: r.mem_id as string,
      mem_nm: mem?.mem_nm ?? "",
      mem_st_cd: r.mem_st_cd as string,
    };
  });
  return buildPushStatus(members, subscribed);
}
