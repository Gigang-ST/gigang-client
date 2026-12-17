"use client";

import { useEffect, useRef, useState, useCallback, useTransition } from "react";

import {
  Search,
  Shield,
  ShieldOff,
  UserX,
  UserMinus,
  UserCheck,
  X,
  ChevronDown,
  LogOut,
  Loader2,
  Pencil,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
} from "lucide-react";

import { dayjs, formatKST } from "@/lib/dayjs";
import type { ReactivationRequest } from "@/lib/reactivation-request";
import { createClient } from "@/lib/supabase/client";
import {
  PACE_LABELS,
  JOIN_SRC_LABELS,
  JOIN_PURP_SHORT_LABELS,
} from "@/lib/validations/member";

import { grantTitle } from "@/app/actions/admin/grant-title";
import {
  toggleAdmin,
  deleteMember,
  reactivateMember,
  leaveMemberFromDues,
  deactivateMember,
  batchDeactivateMembers,
  batchReactivateMembers,
  updateMemberName,
} from "@/app/actions/admin/manage-member";
import { revokeTitle } from "@/app/actions/admin/revoke-title";

import {
  DEFAULT_MEMBER_SORT,
  nextMemberSort,
  sortMembers,
  type MemberSort,
  type MemberSortKey,
} from "./member-sort";
import { ParticipationSection } from "./participation-section";
import { ParticipationTab } from "./participation-tab";

import { Avatar } from "@/components/common/avatar";
import { EmptyState } from "@/components/common/empty-state";
import { InfoRow } from "@/components/common/info-row";
import {
  ResponsiveDrawer,
  ResponsiveDrawerClose,
  ResponsiveDrawerContent,
  ResponsiveDrawerHeader,
  ResponsiveDrawerTitle,
  ResponsiveDrawerDescription,
} from "@/components/common/responsive-drawer";
import { MemberBankAccountPanel } from "@/components/admin/bank-account-view";
import { SegmentControl } from "@/components/common/segment-control";
import { H2, Body, Caption, Micro, SectionLabel } from "@/components/common/typography";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardItem } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingSpinner } from "@/components/ui/loading-spinner";
import { Skeleton } from "@/components/ui/skeleton";
import {
  formatStatusSince,
  getMemberStatusSince,
  statusSinceLabel,
  type MemberStatusRow,
  type MemberStatusSince,
} from "@/lib/member-status-since";
import { memberRemovalBlockReason, type ManageActor } from "@/lib/member-manage-guard";
import type { CachedCmmCdRow } from "@/lib/queries/cmm-cd-cached";
import { fetchAllRows } from "@/lib/supabase/fetch-all";
import { cn } from "@/lib/utils";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";


// ---------------------------------------------------------------------------
// 타입
// ---------------------------------------------------------------------------

type Member = {
  id: string;
  team_mem_id: string;
  full_name: string | null;
  phone: string | null;
  email: string | null;
  gender: string | null;
  birthday: string | null;
  avatar_url: string | null;
  status: string | null;
  admin: boolean | null;
  /** 크루장(owner) — 누구도 비활성·탈퇴·삭제할 수 없다 */
  owner: boolean;
  joined_at: string | null;
  inact_rsn_txt: string | null;
  bal_amt: number | null;
  /**
   * 지금 상태가 언제 시작됐나(비활성·탈퇴만, 그 밖은 null).
   *
   * 재가입 요청을 받은 운영진이 가장 먼저 묻는 게 "언제 나갔느냐"인데, 그 답이 한 컬럼에
   * 없어 이력을 거슬러야 나온다 — 계산은 `lib/member-status-since.ts` 한 곳이다.
   */
  status_since: MemberStatusSince | null;
};

type MemberTitle = {
  mem_ttl_id: string;
  ttl_nm: string;
  grnt_at: string;
  grnt_by_mem_id: string | null;
};

type AwardableTitle = {
  ttl_id: string;
  ttl_nm: string;
};

// ---------------------------------------------------------------------------
// 상태 배지
// ---------------------------------------------------------------------------

/** 상태 코드 → 표시 라벨 + 색 토큰. 상태 배지·전환 시트가 공유. */
const STATUS_META: Record<
  string,
  { label: string; dot: string; text: string; badgeClass: string }
> = {
  active: { label: "활성", dot: "bg-success", text: "text-success", badgeClass: "bg-success/10 text-success border-success/20" },
  inactive: { label: "비활성", dot: "bg-warning", text: "text-warning", badgeClass: "bg-warning/10 text-warning border-warning/20" },
  left: { label: "탈퇴", dot: "bg-destructive", text: "text-destructive", badgeClass: "bg-destructive/10 text-destructive border-destructive/20" },
};

const DEFAULT_STATUS_META = {
  label: "-",
  dot: "bg-muted-foreground",
  text: "text-muted-foreground",
  badgeClass: "bg-muted text-muted-foreground border-border",
};

function statusMeta(status: string | null) {
  if (!status) return DEFAULT_STATUS_META;
  return STATUS_META[status] ?? { ...DEFAULT_STATUS_META, label: status };
}

function StatusBadge({ status }: { status: string | null }) {
  const meta = statusMeta(status);
  return <Badge variant="outline" className={cn("text-[10px] px-1.5 py-0", meta.badgeClass)}>{meta.label}</Badge>;
}

/**
 * 클릭 가능한 상태 배지. active/inactive/left 만 전환 시트를 연다(그 밖의 값은 클릭 불가 —
 * 배지만 표시). 승인 대기(`pending`)는 만드는 경로가 없어(2026-10 승인 흐름 제거) 라벨도 두지 않는다.
 */
function StatusBadgeButton({
  status,
  onClick,
}: {
  status: string | null;
  onClick: () => void;
}) {
  const meta = statusMeta(status);
  if (status !== "active" && status !== "inactive" && status !== "left") {
    return <StatusBadge status={status} />;
  }
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-label={`${meta.label} 상태 변경`}
      className={cn(
        "inline-flex items-center gap-0.5 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold transition-colors",
        "hover:brightness-95 active:brightness-90",
        meta.badgeClass,
      )}
    >
      <span className={cn("size-1.5 rounded-full", meta.dot)} />
      {meta.label}
      <ChevronDown className="size-3" />
    </button>
  );
}

// ---------------------------------------------------------------------------
// 수여 패널 — 검색 필터 + 선택
// ---------------------------------------------------------------------------

function GrantPanel({
  awardableTitles,
  loadingAwardable,
  selectedTtlId,
  onSelect,
  granting,
  onGrant,
  onCancel,
}: {
  awardableTitles: AwardableTitle[];
  loadingAwardable: boolean;
  selectedTtlId: string;
  onSelect: (id: string) => void;
  granting: boolean;
  onGrant: () => void;
  onCancel: () => void;
}) {
  const [query, setQuery] = useState("");

  const filtered = awardableTitles.filter((t) =>
    t.ttl_nm.toLowerCase().includes(query.toLowerCase()),
  );

  return (
    <CardItem className="flex flex-col gap-3 p-4">
      {loadingAwardable ? (
        <Skeleton className="h-10 w-full rounded-lg" />
      ) : awardableTitles.length === 0 ? (
        <Caption>수여 가능한 칭호가 없습니다.</Caption>
      ) : (
        <>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="칭호명 검색"
              className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-[13px] outline-none focus:border-primary"
            />
          </div>
          <div className="flex max-h-40 flex-col gap-1 overflow-y-auto">
            {filtered.length === 0 ? (
              <Caption className="py-2 text-center">검색 결과 없음</Caption>
            ) : (
              filtered.map((t) => (
                <button
                  key={t.ttl_id}
                  onClick={() => onSelect(t.ttl_id)}
                  className={
                    "rounded-lg px-3 py-2 text-left text-[13px] transition-colors " +
                    (selectedTtlId === t.ttl_id
                      ? "bg-primary/10 font-semibold text-primary"
                      : "text-foreground hover:bg-secondary")
                  }
                >
                  {t.ttl_nm}
                </button>
              ))
            )}
          </div>
        </>
      )}
      <div className="flex gap-2">
        <Button variant="outline" size="sm" className="flex-1" onClick={onCancel}>
          취소
        </Button>
        <Button
          size="sm"
          className="flex-1"
          disabled={!selectedTtlId || granting}
          onClick={onGrant}
        >
          {granting ? "수여 중..." : "확인"}
        </Button>
      </div>
    </CardItem>
  );
}

// ---------------------------------------------------------------------------
// 온보딩(러닝 프로필) 섹션 — 가입 시점 스냅샷을 컴팩트하게 표시
// ---------------------------------------------------------------------------

type OnboardingProfile = {
  near_stn_nm: string | null;
  avg_run_dist_km: number | null;
  avg_pace_cd: string | null;
  join_purp_cds: string[] | null;
  join_purp_txt: string | null;
  join_src_cd: string | null;
  join_src_txt: string | null;
};

/** 라벨-값 미니 pill (역·거리·페이스처럼 짧은 항목 한 줄 나열용) */
function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-2 py-1">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="text-[12px] font-medium text-foreground">{value}</span>
    </span>
  );
}

function OnboardingSection({
  memId,
  teamId,
  runningProfileEnabled,
}: {
  memId: string;
  teamId: string;
  /** 팀이 러닝 프로필을 쓰는가(팀 설정 feature.running_profile) — 끈 팀은 역·거리·페이스를 읽지도 그리지도 않는다 */
  runningProfileEnabled: boolean;
}) {
  const [profile, setProfile] = useState<OnboardingProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // memId별 remount(호출부 key)라 loading 초기값(true)이 그대로 적용된다 —
    // effect 안에서 동기 setState를 부르지 않는다.
    let alive = true;
    const supabase = createClient();
    // RLS(mem_onbd_prf_select_team_admin · team_mem_onbd_rel_select_team_admin)가 팀 관리자에게
    // 팀원 온보딩 조회를 허용한다. 러닝 프로필은 사람 것, 가입 목적·유입 경로는 **이 팀 것**만 읽는다.
    Promise.all([
      runningProfileEnabled
        ? supabase
            .from("mem_onbd_prf")
            .select("near_stn_nm, avg_run_dist_km, avg_pace_cd")
            .eq("mem_id", memId)
            .maybeSingle()
        : Promise.resolve({ data: null }),
      supabase
        .from("team_mem_onbd_rel")
        .select("join_purp_cds, join_purp_txt, join_src_cd, join_src_txt")
        .eq("team_id", teamId)
        .eq("mem_id", memId)
        .maybeSingle(),
    ])
      .then(
        ([{ data: run }, { data: join }]) => {
          if (!alive) return;
          setProfile(run || join ? ({ ...run, ...join } as OnboardingProfile) : null);
          setLoading(false);
        },
        // 네트워크 실패 등으로 reject 되면 스켈레톤이 영영 안 걷히므로 로딩만 해제
        () => {
          if (!alive) return;
          setLoading(false);
        },
      );
    return () => {
      alive = false;
    };
  }, [memId, teamId, runningProfileEnabled]);

  const paceLabel = profile?.avg_pace_cd
    ? (PACE_LABELS[profile.avg_pace_cd as keyof typeof PACE_LABELS] ??
      profile.avg_pace_cd)
    : null;
  const srcLabel = profile?.join_src_cd
    ? profile.join_src_cd === "ETC" && profile.join_src_txt
      ? profile.join_src_txt
      : (JOIN_SRC_LABELS[profile.join_src_cd as keyof typeof JOIN_SRC_LABELS] ??
        profile.join_src_cd)
    : null;
  const purpLabels = (profile?.join_purp_cds ?? []).map(
    (c) => JOIN_PURP_SHORT_LABELS[c as keyof typeof JOIN_PURP_SHORT_LABELS] ?? c,
  );

  return (
    <div className="flex flex-col gap-3">
      <SectionLabel>{runningProfileEnabled ? "러닝 프로필" : "가입 정보"}</SectionLabel>
      {loading ? (
        <Skeleton className="h-20 w-full rounded-2xl" />
      ) : !profile ? (
        <EmptyState variant="inline" message="온보딩 정보 없음" />
      ) : (
        <CardItem className="flex flex-col gap-2.5 p-3.5">
          {/* 역 · 거리 · 페이스 — 한 줄 미니 스탯(러닝 프로필을 쓰는 팀만) */}
          {runningProfileEnabled && (
          <div className="flex flex-wrap gap-1.5">
            <MiniStat label="역" value={profile.near_stn_nm || "-"} />
            <MiniStat
              label="거리"
              value={
                profile.avg_run_dist_km != null
                  ? `${profile.avg_run_dist_km}km`
                  : "-"
              }
            />
            <MiniStat label="페이스" value={paceLabel ?? "-"} />
          </div>
          )}

          {/* 유입 경로 */}
          {srcLabel && (
            <div className="flex items-center gap-1.5">
              <Caption className="text-[11px]">유입</Caption>
              <Badge variant="secondary" className="text-[11px] px-1.5 py-0">
                {srcLabel}
              </Badge>
            </div>
          )}

          {/* 가입 목적 */}
          {purpLabels.length > 0 && (
            <div className="flex items-start gap-1.5">
              <Caption className="text-[11px] shrink-0 pt-0.5">목적</Caption>
              <div className="flex flex-wrap gap-1">
                {purpLabels.map((label) => (
                  <span
                    key={label}
                    className="rounded-md border border-border px-1.5 py-0.5 text-[11px] font-medium text-foreground"
                  >
                    {label}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 자유 한마디 */}
          {profile.join_purp_txt && (
            <p className="rounded-lg bg-secondary/50 px-2.5 py-1.5 text-[12px] leading-snug text-muted-foreground">
              &ldquo;{profile.join_purp_txt}&rdquo;
            </p>
          )}
        </CardItem>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 칭호 섹션 컴포넌트
// ---------------------------------------------------------------------------

function TitleSection({
  member,
  teamId,
}: {
  member: Member;
  teamId: string;
}) {
  const [titles, setTitles] = useState<MemberTitle[]>([]);
  const [loadingTitles, setLoadingTitles] = useState(true);
  const [showGrantPanel, setShowGrantPanel] = useState(false);
  const [awardableTitles, setAwardableTitles] = useState<AwardableTitle[]>([]);
  const [loadingAwardable, setLoadingAwardable] = useState(false);
  const [selectedTtlId, setSelectedTtlId] = useState<string>("");
  const [granting, setGranting] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);

  const loadTitles = useCallback(async () => {
    setLoadingTitles(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("mem_ttl_rel")
      .select(
        "mem_ttl_id, grnt_at, grnt_by_mem_id, ttl_mst!inner(ttl_nm)",
      )
      .eq("team_mem_id", member.team_mem_id)
      .eq("vers", 0)
      .eq("del_yn", false)
      .order("grnt_at", { ascending: false });

    type TtlMst = { ttl_nm: string };
    setTitles(
      (data ?? []).map((r) => ({
        mem_ttl_id: r.mem_ttl_id,
        ttl_nm: (r.ttl_mst as unknown as TtlMst).ttl_nm,
        grnt_at: r.grnt_at,
        grnt_by_mem_id: r.grnt_by_mem_id,
      })),
    );
    setLoadingTitles(false);
  }, [member.team_mem_id]);

  const loadAwardableTitles = useCallback(async () => {
    setLoadingAwardable(true);
    const supabase = createClient();
    const { data } = await supabase
      .from("ttl_mst")
      .select("ttl_id, ttl_nm")
      .eq("team_id", teamId)
      .eq("ttl_kind_enm", "awarded")
      .eq("use_yn", true)
      .eq("vers", 0)
      .eq("del_yn", false)
      .order("sort_ord", { ascending: true });

    setAwardableTitles(data ?? []);
    setLoadingAwardable(false);
  }, [teamId]);

  useEffect(() => {
    // 마운트 시 칭호 fetch — 외부(네트워크) 동기화 effect라 set-state-in-effect는 오탐
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadTitles();
  }, [loadTitles]);

  const handleOpenGrantPanel = () => {
    setShowGrantPanel(true);
    setSelectedTtlId("");
    loadAwardableTitles();
  };

  const handleGrant = async () => {
    if (!selectedTtlId) return;
    setGranting(true);
    const result = await grantTitle(member.team_mem_id, selectedTtlId);
    if (result.ok) {
      setShowGrantPanel(false);
      await loadTitles();
    } else {
      alert(result.message);
    }
    setGranting(false);
  };

  const handleRevoke = async (memTtlId: string, ttlNm: string) => {
    if (!confirm(`"${ttlNm}" 칭호를 회수하시겠습니까?`)) return;
    setRevoking(memTtlId);
    const result = await revokeTitle(memTtlId);
    if (result.ok) {
      setTitles((prev) => prev.filter((t) => t.mem_ttl_id !== memTtlId));
    } else {
      alert(result.message);
    }
    setRevoking(null);
  };

  return (
    <div className="flex flex-col gap-3">
      {/* 섹션 헤더 */}
      <div className="flex items-center justify-between">
        <SectionLabel>보유 칭호</SectionLabel>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-primary"
          onClick={handleOpenGrantPanel}
        >
          수여
        </Button>
      </div>

      {/* 수여 패널 */}
      {showGrantPanel && (
        <GrantPanel
          awardableTitles={awardableTitles}
          loadingAwardable={loadingAwardable}
          selectedTtlId={selectedTtlId}
          onSelect={setSelectedTtlId}
          granting={granting}
          onGrant={handleGrant}
          onCancel={() => setShowGrantPanel(false)}
        />
      )}

      {/* 칭호 목록 — 배지 형태로 가로 나열 */}
      {loadingTitles ? (
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-7 w-20 rounded-full" />
          ))}
        </div>
      ) : titles.length === 0 ? (
        <EmptyState variant="inline" message="보유 칭호 없음" />
      ) : (
        <div className="flex flex-wrap gap-2">
          {titles.map((t) => (
            <div
              key={t.mem_ttl_id}
              className="flex items-center gap-1 rounded-full border border-border bg-secondary px-3 py-1"
            >
              <span className="text-[12px] font-medium text-foreground">{t.ttl_nm}</span>
              <button
                onClick={() => handleRevoke(t.mem_ttl_id, t.ttl_nm)}
                disabled={revoking === t.mem_ttl_id}
                className="ml-0.5 rounded-full text-muted-foreground transition-colors hover:text-destructive disabled:opacity-40"
                aria-label={`"${t.ttl_nm}" 회수`}
              >
                <X className="size-3" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// 상태 전환 시트 — 목록 배지 클릭 / 상세 시트 "상태 변경" 버튼이 공유하는 단일 진입점.
// 서버 액션은 호출부(AdminMembersClient)의 기존 핸들러를 그대로 위임받는다.
// ---------------------------------------------------------------------------

type StatusAction = "activate" | "deactivate" | "leave";

function StatusChangeSheet({
  member,
  open,
  busy,
  onOpenChange,
  onDeactivate,
  onLeave,
  onReactivate,
  duesEnabled,
  blockReason,
}: {
  member: Member;
  open: boolean;
  busy: boolean;
  /** 비활성·탈퇴를 못 하는 대상이면 그 이유(운영진 보호 등) — 재활성화는 그대로 연다 */
  blockReason: string | null;
  /** 이 팀이 회비를 쓰는가 — 안 쓰면 재활성화의 「회비 잔액 처리」를 묻지 않는다 */
  duesEnabled: boolean;
  onOpenChange: (open: boolean) => void;
  onDeactivate: (memberId: string, reason: string) => void;
  onLeave: (memberId: string, reason: string) => void;
  onReactivate: (memberId: string, resetBalance: boolean) => void;
}) {
  const [pendingAction, setPendingAction] = useState<StatusAction | null>(null);
  const [reason, setReason] = useState("");
  const [resetBalance, setResetBalance] = useState(false);

  const meta = statusMeta(member.status);

  // 안내 문구의 「회비」는 회비를 쓰는 팀에서만 말한다 — 울산 관리자에게 없는 회비를 약속하지 않게
  const options: {
    action: StatusAction;
    label: string;
    desc: string;
    icon: typeof UserCheck;
    tone: string;
  }[] = [];

  if (member.status === "active") {
    options.push({
      action: "deactivate",
      label: "비활성으로",
      desc: duesEnabled
        ? "회비 자동 제외·참여 차단. 언제든 되돌릴 수 있어요."
        : "참여 차단. 언제든 되돌릴 수 있어요.",
      icon: UserMinus,
      tone: "text-warning",
    });
    options.push({
      action: "leave",
      label: "탈퇴 처리",
      desc: duesEnabled
        ? "크루를 나감으로 기록. 탈퇴일 저장 + 회비 제외."
        : "크루를 나감으로 기록. 탈퇴일 저장.",
      icon: LogOut,
      tone: "text-destructive",
    });
  } else if (member.status === "inactive") {
    options.push({
      action: "activate",
      label: "활성으로",
      desc: duesEnabled
        ? "회비 부과·참여 재개. 비활성 기간은 회비에서 자동 제외."
        : "참여 재개.",
      icon: UserCheck,
      tone: "text-success",
    });
    options.push({
      action: "leave",
      label: "탈퇴 처리",
      desc: duesEnabled
        ? "크루를 나감으로 기록. 탈퇴일 저장 + 회비 제외."
        : "크루를 나감으로 기록. 탈퇴일 저장.",
      icon: LogOut,
      tone: "text-destructive",
    });
  } else if (member.status === "left") {
    options.push({
      action: "activate",
      label: "활성으로",
      desc: duesEnabled
        ? "회비 부과·참여 재개. 비활성 기간은 회비에서 자동 제외."
        : "참여 재개.",
      icon: UserCheck,
      tone: "text-success",
    });
  }

  // 못 하는 처리는 선택지째 빼고 이유를 한 줄로 말한다 — 눌러 보고 나서야 막히지 않게
  const visibleOptions = blockReason ? options.filter((o) => o.action === "activate") : options;
  const hiddenByBlock = !!blockReason && visibleOptions.length < options.length;

  const handleSelect = (action: StatusAction) => {
    setPendingAction(action);
    setReason("");
    setResetBalance(false);
  };

  const handleConfirm = () => {
    if (!pendingAction) return;
    if (pendingAction === "activate") {
      onReactivate(member.id, resetBalance);
    } else if (pendingAction === "deactivate") {
      onDeactivate(member.id, reason.trim());
    } else if (pendingAction === "leave") {
      onLeave(member.id, reason.trim());
    }
  };

  const needsReason = pendingAction === "deactivate" || pendingAction === "leave";
  const confirmDisabled = busy || (needsReason && !reason.trim());

  return (
    <ResponsiveDrawer open={open} onOpenChange={onOpenChange}>
      <ResponsiveDrawerContent
        dialogClassName="max-w-sm max-h-[85dvh] flex flex-col gap-0 p-0 overflow-hidden"
        drawerClassName="max-h-[85dvh]"
      >
        <ResponsiveDrawerHeader className="shrink-0 px-6 pt-4 pb-0 text-left">
          <ResponsiveDrawerTitle className="sr-only">상태 변경</ResponsiveDrawerTitle>
          <ResponsiveDrawerDescription className="sr-only">
            회원 상태 전환
          </ResponsiveDrawerDescription>
        </ResponsiveDrawerHeader>

        <div className="flex flex-col gap-5 overflow-y-auto px-6 pb-8 pt-3">
          {/* 대상 + 현재 상태 */}
          <div className="flex flex-col gap-0.5">
            <Body className="font-semibold">{member.full_name ?? "이름 없음"}</Body>
            <div className="flex items-center gap-1.5">
              <Caption>현재</Caption>
              <span className={cn("inline-flex items-center gap-1 text-[13px] font-medium", meta.text)}>
                <span className={cn("size-1.5 rounded-full", meta.dot)} />
                {meta.label}
              </span>
              {member.inact_rsn_txt && (
                <Micro className="truncate">· {member.inact_rsn_txt}</Micro>
              )}
            </div>
            {/* 날짜는 사유와 **다른 줄**에 둔다 — 같은 줄에 붙이면 자유 입력 사유가 긴
                경우 truncate 에 먹혀 정작 판단에 필요한 날짜가 먼저 잘린다. */}
            {member.status_since && (
              <Micro>
                {statusSinceLabel(member.status_since.status)}{" "}
                {formatStatusSince(member.status_since)}
              </Micro>
            )}
          </div>

          {hiddenByBlock && (
            <Caption className="text-[12px] leading-snug">{blockReason}</Caption>
          )}

          {/* 전환 옵션 */}
          <div className="flex flex-col gap-2">
            {visibleOptions.map((opt) => {
              const Icon = opt.icon;
              const isSelected = pendingAction === opt.action;
              return (
                <div key={opt.action} className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelect(opt.action)}
                    disabled={busy}
                    className={cn(
                      "flex items-start gap-3 rounded-xl border px-4 py-3.5 text-left transition-colors",
                      isSelected ? "border-primary bg-primary/5" : "border-border hover:bg-secondary",
                    )}
                  >
                    <Icon className={cn("size-4 shrink-0 mt-0.5", opt.tone)} />
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[15px] font-medium text-foreground">{opt.label}</span>
                      <Caption className="text-[12px] leading-snug">{opt.desc}</Caption>
                    </div>
                  </button>

                  {/* 인라인 확장: 사유 입력(비활성·탈퇴) / 잔액 선택(활성화) */}
                  {isSelected && needsReason && (
                    <div className="flex flex-col gap-1.5 pl-4">
                      <Label className="text-[12px]">
                        {opt.action === "leave" ? "탈퇴 사유" : "비활성화 사유"}
                      </Label>
                      <Input
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="예: 장기 미참여, 자진 탈퇴 요청 등"
                        autoFocus
                      />
                      {/* 비활성·탈퇴 **둘 다** 본인에게 그대로 보인다 — 누르기 전에 알린다.
                          예전엔 탈퇴 사유만 감췄고 그래서 이 경고도 비활성에만 붙어 있었는데,
                          사유를 모르면 재가입 요청조차 못 한다는 이유로 2026-10 에 함께
                          열었다(§lib/inactive-notice). 경고가 한쪽에만 남으면 운영진은 탈퇴
                          사유를 여전히 안 보이는 메모로 알고 적는다. */}
                      <Caption className="text-[12px] leading-snug text-primary">
                        적은 사유는 본인이 참여를 시도할 때 그대로 보여요.
                      </Caption>
                    </div>
                  )}
                  {isSelected && opt.action === "activate" && duesEnabled && (
                    <div className="flex flex-col gap-1.5 pl-4">
                      <Label className="text-[12px]">회비 잔액 처리</Label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setResetBalance(false)}
                          className={cn(
                            "flex-1 rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors",
                            !resetBalance ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground",
                          )}
                        >
                          잔액 유지
                        </button>
                        <button
                          type="button"
                          onClick={() => setResetBalance(true)}
                          className={cn(
                            "flex-1 rounded-lg border px-3 py-2 text-[13px] font-medium transition-colors",
                            resetBalance ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground",
                          )}
                        >
                          0원으로 초기화
                        </button>
                      </div>
                      <Micro>
                        {resetBalance
                          ? "기존 예치금·미납을 청산하고 0원부터 다시 시작합니다."
                          : "기존 잔액(예치금·미납)을 그대로 유지합니다."}
                      </Micro>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {pendingAction && (
            <Button
              onClick={handleConfirm}
              disabled={confirmDisabled}
              variant={pendingAction === "leave" ? "destructive" : "default"}
              className="w-full"
            >
              {busy ? <Loader2 className="size-4 animate-spin" /> : "확인"}
            </Button>
          )}

          <ResponsiveDrawerClose asChild>
            <Button variant="ghost" className="w-full text-muted-foreground" disabled={busy}>
              닫기
            </Button>
          </ResponsiveDrawerClose>
        </div>
      </ResponsiveDrawerContent>
    </ResponsiveDrawer>
  );
}

// ---------------------------------------------------------------------------
// 메인 컴포넌트
// ---------------------------------------------------------------------------

export function AdminMembersClient({
  teamId,
  initialTeamMemId,
  reactivationRequests,
  duesEnabled,
  titlesEnabled,
  runningProfileEnabled,
  viewer,
  cmmCdRows,
  participationDataStart,
}: {
  teamId: string;
  initialTeamMemId?: string;
  /** 대기 중인 재가입·활동 재개 요청(#767) — 상단 「재가입 요청 N건」 목록 */
  reactivationRequests: ReactivationRequest[];
  /** 이 팀이 회비를 쓰는가(팀 설정 `feature.dues`) — 안 쓰면 회비잔액 열·잔액 처리를 안 그린다 */
  duesEnabled: boolean;
  /** 이 팀이 칭호를 쓰는가(팀 설정 `feature.titles`) — 안 쓰면 멤버 상세의 칭호 수여 칸을 안 그린다 */
  titlesEnabled: boolean;
  /** 팀 설정 feature.running_profile — 끈 팀은 멤버 상세에 러닝 프로필(역·거리·페이스)을 안 그린다 */
  runningProfileEnabled: boolean;
  /** 지금 화면을 보는 관리자 — 운영진 보호 판정(크루장만 운영진을 처리) */
  viewer: ManageActor;
  /** 공통코드 — 대회 신청 줄 스포츠 이름 */
  cmmCdRows: CachedCmmCdRow[];
  /** 참여 탭 「전체」 기간 시작일(팀별, YYYY-MM-DD) */
  participationDataStart: string;
}) {
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  // 명단 조회 실패 — 빈 목록("회원이 없습니다")과 구분해 다시 시도를 세운다
  const [loadError, setLoadError] = useState(false);
  const [tab, setTab] = useState<"members" | "participation">("members");
  const [search, setSearch] = useState("");
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [actioning, setActioning] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive" | "left">("all");
  // 헤더 정렬 — 기본은 가입일 최신순(예전 목록 순서). 검색·상태 필터를 거친 결과에 건다
  const [sort, setSort] = useState<MemberSort>(DEFAULT_MEMBER_SORT);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deactivateTarget, setDeactivateTarget] = useState<{ ids: string[] } | null>(null);
  const [deactivateReason, setDeactivateReason] = useState("");
  const [statusChangeMember, setStatusChangeMember] = useState<Member | null>(null);
  // 이름 변경 — 상세 시트 이름 옆 연필로 연다
  const [nameEditMember, setNameEditMember] = useState<Member | null>(null);
  const [nameDraft, setNameDraft] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  const loadMembers = useCallback(async () => {
    const supabase = createClient();
    try {
      // 회원 명단·잔액은 탈퇴자까지 쌓여 **시간이 갈수록 는다** — 1000행에서 에러 없이
      // 잘리면 뒤쪽(가입이 오래된) 회원이 목록에서 조용히 사라지므로 끝까지 읽는다(§CLAUDE.md 대량 조회).
      // 실패하면 던진다 — 예전엔 에러를 버려 "회원이 없습니다"로 보였다.
      const [membersData, snapsData, historyRows] = await Promise.all([
        fetchAllRows(
          () =>
            supabase
              .from("team_mem_rel")
              .select(
                "team_mem_id, mem_id, team_role_cd, mem_st_cd, join_dt, leave_dt, eff_at, inact_rsn_txt, mem_mst!inner(mem_nm, phone_no, email_addr, gdr_enm, birth_dt, avatar_url)",
              )
              .eq("team_id", teamId)
              .eq("vers", 0)
              .eq("del_yn", false)
              .eq("mem_mst.vers", 0)
              .eq("mem_mst.del_yn", false)
              .order("join_dt", { ascending: false })
              .order("team_mem_id", { ascending: true }),
          { label: "admin-members-list" },
        ),
        fetchAllRows(
          () =>
            supabase
              .from("fee_mem_bal_snap")
              .select("mem_id, bal_amt")
              .eq("team_id", teamId)
              .eq("vers", 0)
              .eq("del_yn", false)
              .order("bal_snap_id", { ascending: true }),
          { label: "admin-members-balance" },
        ),
        // 상태 이력(vers>0) — 전환일 계산에 쓴다. 상태·역할이 바뀔 때마다 한 행씩 쌓여
        // **시간이 갈수록 느는 조회**라 끝까지 읽는다(§CLAUDE.md 대량 조회).
        // 정렬은 PK(team_mem_id) — 이력 행은 저마다 새 PK라 유일하다.
        fetchAllRows<{
          mem_id: string;
          vers: number;
          mem_st_cd: string;
          eff_at: string;
          del_yn: boolean;
          leave_dt: string | null;
        }>(
          () =>
            supabase
              .from("team_mem_rel")
              .select("mem_id, vers, mem_st_cd, eff_at, del_yn, leave_dt")
              .eq("team_id", teamId)
              .gt("vers", 0)
              .order("team_mem_id"),
          { label: "admin-members-history" },
        ).catch((e) => {
          // 이력 조회가 실패해도 **목록은 떠야 한다** — 날짜 한 줄 때문에 회원관리가
          // 통째로 비면 그게 더 큰 고장이다. 그 줄만 빠진다.
          console.error("[admin-members] 상태 이력 조회 실패", e);
          return [];
        }),
      ]);

      const snapMap = new Map(snapsData.map((s) => [s.mem_id, s.bal_amt]));

      // 사람별 타임라인으로 묶는다 — `getMemberStatusSince` 가 정본 + 이력을 한 배열로 받는다.
      const historyByMem = new Map<string, MemberStatusRow[]>();
      for (const h of historyRows) {
        const list = historyByMem.get(h.mem_id);
        if (list) list.push(h);
        else historyByMem.set(h.mem_id, [h]);
      }

      type Mst = {
        mem_nm: string;
        phone_no: string | null;
        email_addr: string | null;
        gdr_enm: string | null;
        birth_dt: string | null;
        avatar_url: string | null;
      };

      setMembers(
        membersData.map((r) => {
          const m = r.mem_mst as unknown as Mst;
          const timeline: MemberStatusRow[] = [
            {
              vers: 0,
              mem_st_cd: r.mem_st_cd,
              eff_at: r.eff_at,
              del_yn: false,
              leave_dt: r.leave_dt,
            },
            ...(historyByMem.get(r.mem_id) ?? []),
          ];
          return {
            id: r.mem_id,
            team_mem_id: r.team_mem_id,
            full_name: m.mem_nm,
            phone: m.phone_no,
            email: m.email_addr,
            gender: m.gdr_enm,
            birthday: m.birth_dt,
            avatar_url: m.avatar_url,
            status: r.mem_st_cd,
            admin: r.team_role_cd === "admin" || r.team_role_cd === "owner",
            owner: r.team_role_cd === "owner",
            joined_at: r.join_dt,
            inact_rsn_txt: r.inact_rsn_txt ?? null,
            bal_amt: snapMap.get(r.mem_id) ?? null,
            status_since: getMemberStatusSince(timeline),
          };
        }),
      );
      setLoadError(false);
    } catch (e) {
      console.error("[admin-members] 회원 목록 조회 실패", e);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, [teamId]);

  useEffect(() => {
    // 마운트 시 명단 fetch — 외부(네트워크) 동기화 effect라 set-state-in-effect는 오탐
    // (setState는 전부 await 뒤에서 일어난다)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMembers();
  }, [loadMembers]);

  // 이미 연 딥링크 id — **id 가 바뀌면 다시 연다.** 예전엔 불리언 하나라 이 화면이 마운트된 채로
  // 다른 알림(?member=다른 id)을 누르면 두 번째부터 상세가 안 열렸다(#767).
  const handledDeepLink = useRef<string | null>(null);
  useEffect(() => {
    if (!initialTeamMemId || loading || handledDeepLink.current === initialTeamMemId) return;
    const found = members.find((m) => m.team_mem_id === initialTeamMemId);
    if (found) {
      // 딥링크(?memId) 도착 시 목록 로드 완료 후 상세 시트 1회 자동 오픈 — URL 파라미터
      // 동기화 effect라 set-state-in-effect는 오탐
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedMember(found);
      handledDeepLink.current = initialTeamMemId;
    }
  }, [initialTeamMemId, loading, members]);

  // 재가입 요청 — 아직 활성이 아닌 사람의 대기 요청만(방금 활성으로 바꾼 줄은 목록 새로고침 전에도 사라진다)
  const pendingRequests = reactivationRequests.flatMap((r) => {
    const m = members.find((x) => x.id === r.memId);
    return m && m.status !== "active" ? [{ ...r, member: m }] : [];
  });

  const filtered = members.filter((m) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return m.full_name?.toLowerCase().includes(q) || m.phone?.includes(q);
  });

  const statusFiltered = filtered.filter((m) => {
    if (statusFilter === "active") return m.status === "active";
    if (statusFilter === "inactive") return m.status === "inactive";
    if (statusFilter === "left") return m.status === "left";
    return true;
  });

  /** 이 회원을 비활성·탈퇴·삭제할 수 없으면 그 이유 — 서버 액션과 같은 판정(lib/member-manage-guard) */
  const blockReasonFor = (m: Member) =>
    memberRemovalBlockReason(viewer, {
      memId: m.id,
      roleCd: m.owner ? "owner" : m.admin ? "admin" : "member",
    });

  const sortedMembers = sortMembers(statusFiltered, sort);

  const selectedActive = statusFiltered.filter(
    (m) => selectedIds.has(m.id) && m.status === "active",
  );
  const activeSelectedIds = selectedActive.filter((m) => !blockReasonFor(m)).map((m) => m.id);
  // 선택했지만 일괄 비활성에서 빠지는 사람(운영진·크루장·본인) — 빠진다는 걸 말해 준다
  const skippedActiveCnt = selectedActive.length - activeSelectedIds.length;
  const reactivatableSelectedIds = [...selectedIds].filter((id) => {
    const status = statusFiltered.find((m) => m.id === id)?.status;
    return status === "inactive" || status === "left";
  });

  const displayedIds = statusFiltered.map((m) => m.id);
  const isAllSelected = displayedIds.length > 0 && displayedIds.every((id) => selectedIds.has(id));
  const isIndeterminate = !isAllSelected && displayedIds.some((id) => selectedIds.has(id));

  function toggleMember(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelectedIds((prev) => {
      const allSelected = displayedIds.every((id) => prev.has(id));
      const next = new Set(prev);
      if (allSelected) displayedIds.forEach((id) => next.delete(id));
      else displayedIds.forEach((id) => next.add(id));
      return next;
    });
  }

  const handleDeleteMember = async (memberId: string, name: string) => {
    if (!confirm(`${name} 회원을 삭제하시겠습니까?`)) return;
    setActioning(true);
    const result = await deleteMember(memberId);
    if (result.ok) {
      setSelectedMember(null);
      await loadMembers();
    } else {
      alert(result.message);
    }
    setActioning(false);
  };

  function openNameEdit(member: Member) {
    setNameEditMember(member);
    setNameDraft(member.full_name ?? "");
    setNameError(null);
  }

  const handleRenameMember = async () => {
    if (!nameEditMember) return;
    const next = nameDraft.trim();
    // 안 바뀌었으면 서버까지 갈 이유가 없다 — 그냥 닫는다.
    if (next === (nameEditMember.full_name ?? "")) {
      setNameEditMember(null);
      return;
    }
    setSavingName(true);
    setNameError(null);
    const result = await updateMemberName(nameEditMember.id, next);
    if (result.ok) {
      const memberId = nameEditMember.id;
      setNameEditMember(null);
      // 열려 있는 상세 시트도 같이 갱신 — loadMembers는 목록만 새로 만든다.
      setSelectedMember((prev) =>
        prev?.id === memberId ? { ...prev, full_name: result.name } : prev,
      );
      await loadMembers();
    } else {
      setNameError(result.message);
    }
    setSavingName(false);
  };

  const handleToggleAdmin = async (memberId: string, isAdmin: boolean) => {
    const label = isAdmin ? "관리자로 지정" : "관리자 해제";
    if (!confirm(`${label}하시겠습니까?`)) return;
    setActioning(true);
    const result = await toggleAdmin(memberId, isAdmin);
    if (result.ok) {
      await loadMembers();
      setSelectedMember((prev) =>
        prev?.id === memberId ? { ...prev, admin: isAdmin } : prev,
      );
    } else {
      alert(result.message);
    }
    setActioning(false);
  };

  function handleBatchDeactivate(reason: string) {
    const ids = deactivateTarget?.ids ?? [];
    startTransition(async () => {
      const res = await batchDeactivateMembers(ids, reason);
      if (res.ok) {
        setDeactivateTarget(null);
        setDeactivateReason("");
        setSelectedIds(new Set());
        await loadMembers();
      } else {
        alert(res.message);
      }
    });
  }

  function handleBatchReactivate(memberIds: string[]) {
    if (!confirm(`${memberIds.length}명을 활성화하시겠습니까?`)) return;
    startTransition(async () => {
      const res = await batchReactivateMembers(memberIds);
      if (res.ok) {
        setSelectedIds(new Set());
        await loadMembers();
      } else {
        alert(res.message);
      }
    });
  }

  // 상태 전환 시트(StatusChangeSheet)가 잔액 유지/초기화를 인라인 선택으로 이미
  // 받으므로 여기서는 추가 확인창 없이 바로 호출한다.
  function handleSheetReactivate(memberId: string, resetBalance: boolean) {
    startTransition(async () => {
      const res = await reactivateMember(memberId, resetBalance);
      if (res.ok) {
        setStatusChangeMember(null);
        setSelectedMember(null);
        await loadMembers();
      } else {
        alert(res.message);
      }
    });
  }

  function handleSheetDeactivate(memberId: string, reason: string) {
    startTransition(async () => {
      const res = await deactivateMember(memberId, reason);
      if (res.ok) {
        setStatusChangeMember(null);
        setSelectedMember(null);
        await loadMembers();
      } else {
        alert(res.message);
      }
    });
  }

  function handleSheetLeave(memberId: string, reason: string) {
    startTransition(async () => {
      const res = await leaveMemberFromDues(memberId, reason);
      if (res.ok) {
        setStatusChangeMember(null);
        setSelectedMember(null);
        await loadMembers();
      } else {
        alert(res.message);
      }
    });
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4 px-6 pt-4">
        <Skeleton className="h-8 w-32 rounded" />
        <Skeleton className="h-12 w-full rounded-xl" />
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 px-6 pb-6 pt-4">
      <H2>회원 관리</H2>

      {pendingRequests.length > 0 && (
        <section
          aria-label="재가입 요청"
          className="flex flex-col gap-2 rounded-2xl border border-warning/40 bg-warning/5 p-4"
        >
          <Body className="font-semibold">재가입 요청 {pendingRequests.length}건</Body>
          <ul className="flex flex-col divide-y divide-border">
            {pendingRequests.map((r) => (
              <li key={r.reactvReqId} className="flex items-center gap-2 py-2">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 flex-col items-start text-left"
                  onClick={() => setSelectedMember(r.member)}
                >
                  <Caption className="truncate font-semibold text-foreground">
                    {r.member.full_name ?? "이름 없음"}
                    {r.reqMemStCd === "inactive" ? " · 활동 재개 문의" : ""}
                  </Caption>
                  <Micro>{formatKST(r.crtAt, "M.DD HH:mm")} 요청</Micro>
                  {(r.member.status === "left" || r.member.status === "inactive") &&
                    r.member.inact_rsn_txt && (
                      <Micro className="max-w-full truncate">사유 · {r.member.inact_rsn_txt}</Micro>
                    )}
                </button>
                <Button
                  size="sm"
                  disabled={isPending}
                  onClick={() => handleSheetReactivate(r.member.id, false)}
                >
                  활성으로
                </Button>
              </li>
            ))}
          </ul>
          {duesEnabled && (
            <Micro>잔액은 그대로 두고 활성으로 바꿔요. 잔액 초기화는 회원을 열어 상태 변경에서 해요.</Micro>
          )}
        </section>
      )}

      {loadError && (
        <div className="flex flex-col gap-3">
          <EmptyState variant="card" message="회원 목록을 불러오지 못했습니다." />
          <Button
            variant="outline"
            size="sm"
            className="self-center"
            onClick={() => {
              setLoading(true);
              loadMembers();
            }}
          >
            다시 시도
          </Button>
        </div>
      )}

      {/* 회원 목록 ↔ 참여 통계 탭 */}
      <SegmentControl
        segments={[
          { value: "members", label: "회원" },
          { value: "participation", label: "참여" },
        ]}
        value={tab}
        onValueChange={(v) => {
          setTab(v as "members" | "participation");
          // 참여 탭에선 배치 액션 바가 안 보이므로, 보이지 않는 선택 상태가 남지 않게 해제
          setSelectedIds(new Set());
        }}
      />

      {tab === "participation" && (
        <ParticipationTab
          dataStart={participationDataStart}
          members={members}
          onSelectMember={(memId) => {
            const found = members.find((m) => m.id === memId);
            if (found) setSelectedMember(found);
          }}
        />
      )}

      {tab === "members" && (
        <>
      {/* 검색 */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="이름 또는 전화번호 검색"
          className="h-12 rounded-xl border-[1.5px] pl-10 text-[15px]"
        />
      </div>

      {/* 상태 필터 */}
      <SegmentControl
        segments={[
          { value: "all", label: `전체 ${members.length}` },
          {
            value: "active",
            label: (
              <span className="inline-flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-success" />
                활성 {members.filter((m) => m.status === "active").length}
              </span>
            ),
          },
          {
            value: "inactive",
            label: (
              <span className="inline-flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-warning" />
                비활성 {members.filter((m) => m.status === "inactive").length}
              </span>
            ),
          },
          {
            value: "left",
            label: (
              <span className="inline-flex items-center gap-1">
                <span className="size-1.5 rounded-full bg-destructive" />
                탈퇴 {members.filter((m) => m.status === "left").length}
              </span>
            ),
          },
        ]}
        value={statusFilter}
        onValueChange={(v) => {
          setStatusFilter(v as "all" | "active" | "inactive" | "left");
          setSelectedIds(new Set());
        }}
      />

      {/* 배치 액션 */}
      {selectedIds.size > 0 && (
        <div className="flex flex-wrap gap-2">
          {activeSelectedIds.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setDeactivateTarget({ ids: activeSelectedIds })}
              disabled={isPending}
            >
              <UserMinus className="size-3.5 mr-1" />
              비활성 설정 ({activeSelectedIds.length}명)
            </Button>
          )}
          {reactivatableSelectedIds.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleBatchReactivate(reactivatableSelectedIds)}
              disabled={isPending}
            >
              <UserCheck className="size-3.5 mr-1" />
              활성화 ({reactivatableSelectedIds.length}명)
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setSelectedIds(new Set())}>
            선택 해제
          </Button>
          {skippedActiveCnt > 0 && (
            <Caption className="w-full text-[12px]">
              {viewer.isOwner
                ? `크루장·본인 ${skippedActiveCnt}명은 비활성 설정에서 빠져요.`
                : `운영진·크루장·본인 ${skippedActiveCnt}명은 비활성 설정에서 빠져요 — 운영진은 크루장만 처리할 수 있어요.`}
            </Caption>
          )}
        </div>
      )}

      {/* 테이블 */}
      <div className="overflow-x-auto rounded-2xl border border-border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10 text-center">
                <div className="flex justify-center">
                  <Checkbox
                    checked={isIndeterminate ? "indeterminate" : isAllSelected}
                    onCheckedChange={toggleAll}
                  />
                </div>
              </TableHead>
              {(
                [
                  ["name", "이름"],
                  ["gender", "성별"],
                  ["birthday", "생년월일"],
                  ["joined", "가입일자"],
                  ["phone", "연락처"],
                  ["status", "회원상태"],
                  ...(duesEnabled ? ([["balance", "회비잔액"]] as const) : []),
                ] as const satisfies readonly (readonly [MemberSortKey, string])[]
              ).map(([key, label]) => {
                const active = sort.key === key;
                const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
                return (
                  <TableHead
                    key={key}
                    className="p-0 text-center text-xs whitespace-nowrap"
                    aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                  >
                    {/* 헤더 칸 전체가 버튼 — 휴대폰에서 글자만 겨냥하지 않게 높이·좌우를 넉넉히 잡는다.
                        정렬 안 된 열에도 흐린 화살표를 둬서 "눌러서 정렬된다"는 걸 보여 준다 */}
                    <button
                      type="button"
                      onClick={() => setSort((prev) => nextMemberSort(prev, key))}
                      className={cn(
                        "inline-flex h-11 w-full items-center justify-center gap-0.5 px-2.5 transition-colors active:bg-muted",
                        active ? "font-semibold text-foreground" : "text-muted-foreground",
                      )}
                    >
                      {label}
                      <Icon className={cn("size-3 shrink-0", !active && "opacity-40")} />
                    </button>
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>
          <TableBody>
            {statusFiltered.length === 0 && (
              <TableRow>
                <TableCell colSpan={duesEnabled ? 8 : 7} className="py-10 text-center">
                  <Caption className="text-muted-foreground">회원이 없습니다.</Caption>
                </TableCell>
              </TableRow>
            )}
            {sortedMembers.map((member) => {
              const isChecked = selectedIds.has(member.id);
              return (
                <TableRow
                  key={member.id}
                  className={`cursor-pointer ${isChecked ? "bg-muted/40" : ""} ${member.status === "inactive" || member.status === "left" ? "opacity-60" : ""}`}
                  onClick={() => setSelectedMember(member)}
                >
                  <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                    <div className="flex justify-center">
                      <Checkbox
                        checked={isChecked}
                        onCheckedChange={() => toggleMember(member.id)}
                      />
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    <Caption className="text-xs font-semibold whitespace-nowrap">{member.full_name ?? "-"}</Caption>
                  </TableCell>
                  <TableCell className="text-center">
                    <Caption className="text-xs whitespace-nowrap">
                      {member.gender === "male" ? "남" : member.gender === "female" ? "여" : "-"}
                    </Caption>
                  </TableCell>
                  <TableCell className="text-center">
                    <Caption className="text-xs whitespace-nowrap">{member.birthday ?? "-"}</Caption>
                  </TableCell>
                  <TableCell className="text-center">
                    <Caption className="text-xs whitespace-nowrap">
                      {member.joined_at ? dayjs(member.joined_at).format("YYYY.MM.DD") : "-"}
                    </Caption>
                  </TableCell>
                  <TableCell className="text-center">
                    <Caption className="text-xs whitespace-nowrap">{member.phone ?? "-"}</Caption>
                  </TableCell>
                  <TableCell className="text-center" onClick={(e) => e.stopPropagation()}>
                    <div className="flex flex-col items-center gap-0.5">
                      <StatusBadgeButton
                        status={member.status}
                        onClick={() => setStatusChangeMember(member)}
                      />
                      {(member.status === "inactive" || member.status === "left") &&
                        member.inact_rsn_txt && (
                          <Micro className="max-w-24 truncate">{member.inact_rsn_txt}</Micro>
                        )}
                    </div>
                  </TableCell>
                  {duesEnabled && (
                  <TableCell className="text-center">
                    {member.bal_amt === null ? (
                      <Caption className="text-xs text-muted-foreground">-</Caption>
                    ) : (
                      <Caption
                        className={`text-xs font-semibold whitespace-nowrap ${
                          member.bal_amt < 0 ? "text-destructive" : member.bal_amt > 0 ? "text-primary" : ""
                        }`}
                      >
                        {member.bal_amt > 0 && "+"}{member.bal_amt.toLocaleString()}원
                      </Caption>
                    )}
                  </TableCell>
                  )}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
        </>
      )}

      {/* 회원 상세 시트 */}
      {selectedMember && (
        <div className="fixed inset-0 z-50 flex flex-col">
          <div className="flex-1 bg-black/40" onClick={() => setSelectedMember(null)} />
          <div className="flex max-h-[85vh] flex-col overflow-y-auto rounded-t-3xl bg-background pb-8">
            <div className="flex justify-center py-3">
              <div className="h-1 w-10 rounded-full bg-border" />
            </div>
            <div className="flex flex-col gap-6 px-6">
              {/* 헤더 */}
              <div className="flex items-center gap-4">
                <Avatar src={selectedMember.avatar_url} seed={selectedMember.id} size="lg" />
                <div className="flex flex-1 flex-col gap-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-lg font-bold text-foreground">
                      {selectedMember.full_name ?? "이름 없음"}
                    </span>
                    {/* 이름 옆 연필 — 앱 공통 편집 어포던스(§DESIGN 프로필 카드)와 같은 어법 */}
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => openNameEdit(selectedMember)}
                      disabled={actioning || isPending}
                      aria-label="이름 변경"
                      className="text-muted-foreground"
                    >
                      <Pencil className="size-3.5" />
                    </Button>
                    {selectedMember.admin && (
                      <Badge variant="default" className="text-[11px]">관리자</Badge>
                    )}
                    <StatusBadge status={selectedMember.status} />
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setSelectedMember(null)}
                  className="text-muted-foreground"
                >
                  <X className="size-5" />
                </Button>
              </div>

              {/* 정보 */}
              <div className="flex flex-col gap-0">
                <InfoRow label="연락처" value={selectedMember.phone} />
                <InfoRow label="이메일" value={selectedMember.email} />
                <InfoRow
                  label="성별"
                  value={
                    selectedMember.gender === "male"
                      ? "남성"
                      : selectedMember.gender === "female"
                        ? "여성"
                        : null
                  }
                />
                <InfoRow label="생년월일" value={selectedMember.birthday} />
                <InfoRow
                  label="가입일"
                  value={
                    selectedMember.joined_at
                      ? dayjs(selectedMember.joined_at).format("YYYY.MM.DD")
                      : null
                  }
                />
                {/* 회비를 안 쓰는 팀(울산)은 목록 열처럼 상세에서도 뺀다 — 늘 "-"인 줄만 남는다 */}
                {duesEnabled && (
                  <InfoRow
                    label="회비잔액"
                    value={
                      selectedMember.bal_amt !== null
                        ? `${selectedMember.bal_amt > 0 ? "+" : ""}${selectedMember.bal_amt.toLocaleString()}원`
                        : null
                    }
                  />
                )}
                {/* 언제 나갔는지 — 재가입 요청을 받았을 때 가장 먼저 묻는 것이다.
                    사유 바로 위에 둬서 "언제·왜"가 한 번에 읽히게 한다. */}
                {selectedMember.status_since && (
                  <InfoRow
                    label={statusSinceLabel(selectedMember.status_since.status)}
                    value={formatStatusSince(selectedMember.status_since)}
                  />
                )}
                {(selectedMember.status === "inactive" || selectedMember.status === "left") && (
                  <InfoRow
                    label={selectedMember.status === "left" ? "탈퇴 사유" : "비활성 사유"}
                    value={selectedMember.inact_rsn_txt || "사유 없음"}
                  />
                )}
              </div>

              {/* 환급계좌(#791) — 등록 여부만 먼저, 번호는 「계좌 보기」(조회 기록 남김). 회원별 remount */}
              <MemberBankAccountPanel key={`bank-${selectedMember.id}`} memId={selectedMember.id} />

              {/* 온보딩 러닝 프로필 — 회원별 remount로 이전 회원 값 잔상 방지 */}
              <OnboardingSection
                key={selectedMember.id}
                memId={selectedMember.id}
                teamId={teamId}
                runningProfileEnabled={runningProfileEnabled}
              />

              {/* 참여 현황 — 모임·대회 참여 요약/월별/최근 활동 */}
              <ParticipationSection
                cmmCdRows={cmmCdRows}
                key={`participation-${selectedMember.id}`}
                memId={selectedMember.id}
                teamId={teamId}
              />

              {/* 칭호 관리 */}
              {titlesEnabled && <TitleSection member={selectedMember} teamId={teamId} />}

              {/* 액션 버튼 */}
              <div className="flex flex-col gap-2">
                {selectedMember.admin ? (
                  <Button
                    variant="outline"
                    onClick={() => handleToggleAdmin(selectedMember.id, false)}
                    disabled={actioning || isPending}
                    className="h-auto justify-start gap-3 rounded-xl px-4 py-3.5 text-left"
                  >
                    <ShieldOff className="size-4 text-muted-foreground" />
                    <span className="text-[15px] font-medium text-foreground">관리자 해제</span>
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => handleToggleAdmin(selectedMember.id, true)}
                    disabled={actioning || isPending}
                    className="h-auto justify-start gap-3 rounded-xl px-4 py-3.5 text-left"
                  >
                    <Shield className="size-4 text-primary" />
                    <span className="text-[15px] font-medium text-foreground">관리자 지정</span>
                  </Button>
                )}

                {(selectedMember.status === "active" ||
                  selectedMember.status === "inactive" ||
                  selectedMember.status === "left") && (
                  <Button
                    variant="outline"
                    onClick={() => setStatusChangeMember(selectedMember)}
                    disabled={actioning || isPending}
                    className="h-auto justify-start gap-3 rounded-xl px-4 py-3.5 text-left"
                  >
                    <UserCheck className="size-4 text-primary" />
                    <span className="text-[15px] font-medium text-foreground">상태 변경</span>
                  </Button>
                )}

                {/* 삭제는 시각적으로 분리 — 구분선 + 간격을 두어 실수 클릭 방지.
                    못 하는 대상(운영진·크루장·본인)이면 버튼 대신 이유를 보인다 */}
                <div className="mt-2 border-t border-border pt-2">
                  {blockReasonFor(selectedMember) ? (
                    <Caption className="block px-1 py-2 text-[12px]">
                      {blockReasonFor(selectedMember)}
                    </Caption>
                  ) : (
                  <Button
                    variant="outline"
                    onClick={() =>
                      handleDeleteMember(
                        selectedMember.id,
                        selectedMember.full_name ?? "이름 없음",
                      )
                    }
                    disabled={actioning || isPending}
                    className="h-auto w-full justify-start gap-3 rounded-xl px-4 py-3.5 text-left"
                  >
                    <UserX className="size-4 text-destructive" />
                    <span className="text-[15px] font-medium text-destructive">회원 삭제</span>
                  </Button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 이름 변경 다이얼로그 */}
      <Dialog
        open={!!nameEditMember}
        onOpenChange={(o) => {
          if (!o) {
            setNameEditMember(null);
            setNameError(null);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>이름 변경</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 pt-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="member-name-input">이름</Label>
              <Input
                id="member-name-input"
                value={nameDraft}
                onChange={(e) => {
                  setNameDraft(e.target.value);
                  setNameError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !savingName) handleRenameMember();
                }}
                placeholder="한글 2~5자"
                maxLength={5}
                autoFocus
              />
              {nameError && (
                <Micro className="text-destructive">{nameError}</Micro>
              )}
            </div>
            {/* 회비 매칭이 이름을 보므로 미리 알린다 — 누른 뒤에 알면 늦다 */}
            <Micro className="leading-relaxed">
              아직 확정하지 않은 회비 입금의 이름 매칭이 새 이름 기준으로 다시
              계산됩니다. 확정된 내역과 학습된 입금자 별칭은 그대로예요.
            </Micro>
            <Button
              onClick={handleRenameMember}
              disabled={savingName || !nameDraft.trim()}
            >
              {savingName ? <LoadingSpinner /> : "변경"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 비활성 설정 다이얼로그 */}
      <Dialog
        open={!!deactivateTarget}
        onOpenChange={(o) => {
          if (!o) {
            setDeactivateTarget(null);
            setDeactivateReason("");
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              비활성 설정 ({deactivateTarget?.ids.length ?? 0}명)
            </DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-4 pt-2">
            <div className="flex flex-col gap-1.5">
              <Label>비활성화 사유</Label>
              <Input
                value={deactivateReason}
                onChange={(e) => setDeactivateReason(e.target.value)}
                placeholder="예: 장기 미참여, 자진 탈퇴 요청 등"
              />
              {/* 일괄 처리라 여러 명이 같은 문장을 보게 된다 — 인라인 입력칸과 같은 경고를 세운다 */}
              <Caption className="text-[12px] leading-snug text-primary">
                적은 사유는 본인이 참여를 시도할 때 그대로 보여요.
              </Caption>
            </div>
            <Button
              onClick={() => {
                if (deactivateTarget) {
                  handleBatchDeactivate(deactivateReason.trim());
                }
              }}
              disabled={isPending || !deactivateReason.trim()}
              variant="destructive"
            >
              {isPending ? <LoadingSpinner /> : "비활성 설정"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* 상태 전환 시트 — 목록 배지 클릭 / 상세 시트 "상태 변경" 버튼 공통 진입점 */}
      {statusChangeMember && (
        <StatusChangeSheet
          key={statusChangeMember.id}
          member={statusChangeMember}
          open={!!statusChangeMember}
          busy={isPending}
          onOpenChange={(open) => {
            if (!open) setStatusChangeMember(null);
          }}
          onDeactivate={handleSheetDeactivate}
          onLeave={handleSheetLeave}
          onReactivate={handleSheetReactivate}
          duesEnabled={duesEnabled}
          blockReason={blockReasonFor(statusChangeMember)}
        />
      )}
    </div>
  );
}
