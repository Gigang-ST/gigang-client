"use client";

import { useEffect, useState, useTransition } from "react";

import { Check, Copy, Eye, EyeOff } from "lucide-react";

import {
  getMemberBankStatusAction,
  revealDuesProjectBankAccountsAction,
  revealMemberBankAccountAction,
} from "@/app/actions/admin/bank-account";
import type { MemberBankAccount, MemberBankStatus } from "@/lib/bank-account";
import { formatKST } from "@/lib/dayjs";
import { cn } from "@/lib/utils";

import { Body, Caption, Micro } from "@/components/common/typography";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardItem } from "@/components/ui/card";

/**
 * 관리자 화면 — 회원 환급계좌 보기(#791).
 *
 * - 처음엔 **등록 여부·마지막 수정 시각만** 보인다. 계좌(은행·번호·예금주)는 「계좌 보기」를 눌렀을 때 서버 액션이
 *   조회 기록을 남기고 내려준다. 버튼 옆에 "조회 기록이 남아요"를 적어 누르기 전에 안다.
 * - 펼친 뒤엔 번호 옆 복사 버튼(숫자만 — 은행 앱 붙여넣기용)과 「은행 번호 예금주」 한 줄 복사를 둔다.
 *   「숨기기」는 화면에서만 다시 가린다(이미 본 기록은 남는다).
 */

/** 등록 상태 한 줄: "26.12.17 14:03 수정" / "수정 시각 기록 없음(2026-11 이전 등록)" / "미등록". */
export function bankStatusText(s: Pick<MemberBankStatus, "registered" | "updated_at">): string {
  if (!s.registered) return "미등록";
  return s.updated_at ? `${formatKST(s.updated_at, "YY.MM.DD HH:mm")} 수정` : "수정 시각 기록 없음(2026-11 이전 등록)";
}

/** 클립보드 복사 + 1.5초 「복사됨」 상태. 버튼 셋(번호·한 줄·전체)이 같은 피드백을 쓴다. */
function useCopy() {
  const [copied, setCopied] = useState(false);
  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      alert("복사에 실패했습니다.");
    }
  }
  return { copied, copy };
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const { copied, copy } = useCopy();
  const handleCopy = () => copy(text);
  return (
    <Button type="button" variant="ghost" size="icon-sm" onClick={handleCopy} aria-label={label} className="text-muted-foreground">
      {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
    </Button>
  );
}

/** 펼친 계좌 한 사람분 — 회원 상세·프로젝트 목록이 같이 쓴다. */
export function BankAccountLines({ account, showName = false }: { account: MemberBankAccount; showName?: boolean }) {
  if (!account.registered || !account.bank_acct_no) {
    return (
      <div className="flex items-center justify-between gap-2">
        {showName && <Body className="font-semibold">{account.mem_nm}</Body>}
        <Caption className="text-warning">계좌를 등록하지 않았어요</Caption>
      </div>
    );
  }
  return <RegisteredLines account={account} showName={showName} />;
}

function RegisteredLines({ account, showName }: { account: MemberBankAccount; showName: boolean }) {
  const { copied, copy } = useCopy();
  const oneLine = `${account.bank_nm ?? ""} ${account.bank_acct_no ?? ""} ${account.holder_nm}`.trim();
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 flex-col gap-0.5">
        {showName && <Body className="font-semibold">{account.mem_nm}</Body>}
        <div className="flex min-w-0 items-center gap-1">
          <Body className="truncate font-mono tabular-nums">
            {account.bank_nm ?? "은행 미입력"} {account.bank_acct_no}
          </Body>
          <CopyButton text={account.bank_acct_no ?? ""} label={`${account.mem_nm} 계좌번호 복사`} />
        </div>
        <Micro>
          예금주 {account.holder_nm} · {bankStatusText(account)}
        </Micro>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={() => copy(oneLine)} className="shrink-0">
        {copied ? (
          <>
            <Check className="size-3.5 text-success" /> 복사됨
          </>
        ) : (
          "한 줄 복사"
        )}
      </Button>
    </div>
  );
}

/**
 * 회원 한 명 — 관리자 회원 상세 시트·회비 회원 상세에 둔다.
 * `initialStatus` 를 안 주면(클라이언트 시트) 열릴 때 상태를 한 번 불러온다.
 */
export function MemberBankAccountPanel({
  memId,
  initialStatus,
  className,
}: {
  memId: string;
  initialStatus?: MemberBankStatus | null;
  className?: string;
}) {
  const [status, setStatus] = useState<MemberBankStatus | null | undefined>(initialStatus);
  const [account, setAccount] = useState<MemberBankAccount | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (initialStatus !== undefined) return;
    let alive = true;
    getMemberBankStatusAction(memId).then((res) => {
      if (!alive) return;
      if (res.ok) setStatus(res.status);
      else setError(res.message);
    });
    return () => {
      alive = false;
    };
  }, [memId, initialStatus]);

  function reveal() {
    setError(null);
    startTransition(async () => {
      const res = await revealMemberBankAccountAction(memId);
      if (res.ok) {
        setAccount(res.account);
        setStatus(res.account);
      } else setError(res.message);
    });
  }

  return (
    <CardItem className={cn("flex flex-col gap-2 p-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex items-center gap-2">
            <Caption className="text-foreground">환급계좌</Caption>
            {status && (
              <Badge variant={status.registered ? "default" : "outline"} className="text-[11px]">
                {status.registered ? "등록" : "미등록"}
              </Badge>
            )}
          </div>
          <Micro>{status === undefined ? "불러오는 중…" : status ? bankStatusText(status) : "정보 없음"}</Micro>
        </div>
        {account ? (
          <Button type="button" variant="ghost" size="sm" onClick={() => setAccount(null)} className="shrink-0 text-muted-foreground">
            <EyeOff className="size-3.5" /> 숨기기
          </Button>
        ) : (
          status?.registered && (
            <Button type="button" variant="outline" size="sm" onClick={reveal} disabled={isPending} className="shrink-0">
              <Eye className="size-3.5" /> {isPending ? "불러오는 중…" : "계좌 보기"}
            </Button>
          )
        )}
      </div>
      {account && <BankAccountLines account={account} />}
      {!account && status?.registered && <Micro>누르면 조회 기록(누가·언제)이 남아요.</Micro>}
      {error && <Micro className="text-destructive">{error}</Micro>}
    </CardItem>
  );
}

/** 계좌 카드 조회가 실패했을 때 — 페이지는 살리고 카드 자리만 안내로 물러난다. */
export function BankAccountUnavailable() {
  return (
    <CardItem className="flex flex-col gap-0.5 p-4">
      <Caption className="text-foreground">환급계좌</Caption>
      <Micro className="text-destructive">계좌 정보를 불러오지 못했어요. 잠시 뒤 새로고침해 주세요.</Micro>
    </CardItem>
  );
}

/** 프로젝트 환급 대상 한 사람(번호 없음). `in_team=false` 는 팀을 떠난 입금자 — 계좌를 볼 수 없다. */
export type RefundTargetView = MemberBankStatus & { deposit_amt: number; in_team: boolean };

/**
 * 회비 프로젝트 — 환급 대상(확정 입금한 회원) 전원의 계좌를 한 번에.
 * 목록(이름·입금액·등록 여부)은 서버가 그려 넘기고, 번호는 「모두 보기」로만 내려온다.
 */
export function ProjectBankAccountsPanel({
  prjId,
  targets,
  unmatchedCnt,
}: {
  prjId: string;
  targets: RefundTargetView[];
  unmatchedCnt: number;
}) {
  const [accounts, setAccounts] = useState<Map<string, MemberBankAccount> | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const { copied: allCopied, copy } = useCopy();
  const registeredCnt = targets.filter((t) => t.in_team && t.registered).length;
  const outsideCnt = targets.filter((t) => !t.in_team).length;

  function reveal() {
    setError(null);
    startTransition(async () => {
      const res = await revealDuesProjectBankAccountsAction(prjId);
      if (res.ok) setAccounts(new Map(res.accounts.map((a) => [a.mem_id, a])));
      else setError(res.message);
    });
  }

  function copyAll() {
    if (!accounts) return;
    const lines = targets
      .map((t) => accounts.get(t.mem_id))
      .filter((a): a is MemberBankAccount => !!a && a.registered && !!a.bank_acct_no)
      .map((a) => `${a.holder_nm}\t${a.bank_nm ?? ""}\t${a.bank_acct_no}`);
    copy(lines.join("\n"));
  }

  if (targets.length === 0) return null;

  return (
    <CardItem className="flex flex-col gap-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <Caption className="text-foreground">환급 대상 계좌</Caption>
          <Micro>
            입금한 회원 {targets.length}명 · 계좌 등록 {registeredCnt}명
            {outsideCnt > 0 ? ` · 팀 소속 아님 ${outsideCnt}명` : ""}
            {unmatchedCnt > 0 ? ` · 회원 미매칭 입금 ${unmatchedCnt}건(계좌 모름)` : ""}
          </Micro>
        </div>
        {accounts ? (
          <div className="flex shrink-0 items-center gap-1">
            <Button type="button" variant="outline" size="sm" onClick={copyAll}>
              {allCopied ? (
                <>
                  <Check className="size-3.5 text-success" /> 복사됨
                </>
              ) : (
                "전체 복사"
              )}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setAccounts(null)} className="text-muted-foreground">
              <EyeOff className="size-3.5" /> 숨기기
            </Button>
          </div>
        ) : (
          registeredCnt > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={reveal} disabled={isPending} className="shrink-0">
              <Eye className="size-3.5" /> {isPending ? "불러오는 중…" : "모두 보기"}
            </Button>
          )
        )}
      </div>
      {!accounts && registeredCnt > 0 && (
        <Micro>「모두 보기」를 누르면 {targets.length}명 각각에 조회 기록(누가·언제)이 남아요.</Micro>
      )}
      {error && <Micro className="text-destructive">{error}</Micro>}
      <div className="flex flex-col divide-y divide-border">
        {targets.map((t) => {
          const acct = accounts?.get(t.mem_id);
          return (
            <div key={t.mem_id} className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0">
              {acct ? (
                <BankAccountLines account={acct} showName />
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <Body className="truncate font-semibold">{t.mem_nm}</Body>
                    <Micro>{t.in_team ? bankStatusText(t) : "팀을 떠난 회원이라 계좌를 볼 수 없어요"}</Micro>
                  </div>
                  {t.in_team ? (
                    <Badge variant={t.registered ? "secondary" : "outline"} className={cn("shrink-0 text-[11px]", !t.registered && "text-warning")}>
                      {t.registered ? "등록" : "미등록"}
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="shrink-0 text-[11px] text-muted-foreground">
                      팀 소속 아님
                    </Badge>
                  )}
                </div>
              )}
              <Micro>입금 {t.deposit_amt.toLocaleString()}원</Micro>
            </div>
          );
        })}
      </div>
    </CardItem>
  );
}
