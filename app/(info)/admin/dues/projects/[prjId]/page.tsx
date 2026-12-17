import Link from "next/link";
import { notFound } from "next/navigation";

import { getDuesProjectRefundTargets, getMemberBankStatuses } from "@/lib/bank-account-core";
import { dayjs } from "@/lib/dayjs";
import { getProjectDetail } from "@/lib/queries/dues";
import { getRequestTeamContext } from "@/lib/queries/request-team";
import { createUntypedAdminClient } from "@/lib/supabase/admin";
import { cn } from "@/lib/utils";

import { BankAccountUnavailable, ProjectBankAccountsPanel, type RefundTargetView } from "@/components/admin/bank-account-view";
import { EmptyState } from "@/components/common/empty-state";
import { Body, Caption, H2, Micro } from "@/components/common/typography";
import { Button } from "@/components/ui/button";
import { CardItem } from "@/components/ui/card";

import { ProjectCancelButton } from "./project-cancel-button";
import { ProjectStatusButton } from "./project-status-button";

/**
 * 프로젝트(모금) 상세 — 참여자 명단·모금·지출·남은 돈 (SP2, #707).
 * 귀속된 확정 거래만 집계한다(인박스에 남은 미확정 귀속은 제외).
 * 개별 건 정정은 처리 화면의 '처리됨'에서.
 */
export default async function DuesProjectDetailPage({
  params,
}: {
  params: Promise<{ prjId: string }>;
}) {
  const { prjId } = await params;
  const detail = await getProjectDetail(prjId);
  if (!detail) notFound();

  // 환급 대상 계좌(#791) — 입금한 회원 명단·등록 여부만 서버에서. 번호는 「모두 보기」가 조회 기록을 남기고 내려받는다.
  // (레이아웃이 이미 admin·회비 기능을 확인했다.)
  // 부가 카드라 **실패해도 회비 페이지 전체를 죽이지 않는다** — 카드만 오류 안내로 물러난다.
  const { teamId } = await getRequestTeamContext();
  let refundView: { targets: RefundTargetView[]; unmatchedCnt: number } | null = null;
  try {
    const bankDb = createUntypedAdminClient();
    const refund = await getDuesProjectRefundTargets(bankDb, teamId, prjId);
    const bankStatuses = new Map(
      (await getMemberBankStatuses(bankDb, teamId, refund.members.map((m) => m.mem_id))).map((s) => [s.mem_id, s]),
    );
    refundView = {
      unmatchedCnt: refund.unmatched_cnt,
      // 상태 조회에서 빠진 사람 = 팀 소속이 아님(탈퇴 등) — 「미등록」과 구분해 보여 준다
      targets: refund.members.map((m) => {
        const st = bankStatuses.get(m.mem_id);
        return {
          mem_id: m.mem_id,
          mem_nm: m.mem_nm,
          deposit_amt: m.deposit_amt,
          in_team: !!st,
          registered: st?.registered ?? false,
          updated_at: st?.updated_at ?? null,
        };
      }),
    };
  } catch (e) {
    console.error("[admin/dues/projects] 환급 대상 계좌 조회 실패", e);
  }

  return (
    <div className="flex flex-col gap-4 px-6 pb-6 pt-4">
      <div className="flex items-center justify-between">
        <H2>{detail.name}</H2>
        <div className="flex items-center gap-2">
          <ProjectStatusButton prjId={detail.prjId} stCd={detail.stCd} />
          <Button asChild size="sm" variant="outline">
            <Link href="/admin/dues/projects">목록</Link>
          </Button>
        </div>
      </div>
      {detail.memo && <Caption>{detail.memo}</Caption>}

      <CardItem className="flex flex-col gap-2 p-4">
        <div className="flex items-center justify-between">
          <Caption>모금 (확정 기준)</Caption>
          <Body className="font-semibold">+{detail.raisedAmt.toLocaleString()}원</Body>
        </div>
        <div className="flex items-center justify-between">
          <Caption>지출</Caption>
          <Body className="font-semibold">-{detail.spentAmt.toLocaleString()}원</Body>
        </div>
        <div className="flex items-center justify-between border-t border-border pt-2">
          <div className="flex flex-col gap-0.5">
            <Caption className="text-foreground">남은 돈</Caption>
            <Micro>
              {detail.stCd === "active"
                ? "모금 중 — 거래 처리에서 입금(프로젝트)·출금(지출) 귀속 가능"
                : "마감됨 — 정산 완료로 보고 통장 보유액은 0으로 잡아요"}{" "}
              · {detail.rows.length}건
            </Micro>
          </div>
          <Body className="text-lg font-bold">{detail.remainingAmt.toLocaleString()}원</Body>
        </div>
        {detail.stCd === "closed" && detail.remainingAmt !== 0 && (
          <Micro className="text-warning">
            마감했는데 남은 돈이 {detail.remainingAmt.toLocaleString()}원이에요. 이 돈은 자유 회비에 섞여 계산돼요.
          </Micro>
        )}
      </CardItem>

      {refundView ? (
        <ProjectBankAccountsPanel prjId={detail.prjId} targets={refundView.targets} unmatchedCnt={refundView.unmatchedCnt} />
      ) : (
        <BankAccountUnavailable />
      )}

      {detail.rows.length === 0 ? (
        <EmptyState
          variant="card"
          message="아직 귀속된 거래가 없습니다. 거래내역 처리에서 입금은 '프로젝트', 출금은 '지출'로 분류하고 이 프로젝트를 골라 보세요."
        />
      ) : (
        <CardItem className="flex flex-col divide-y divide-border p-0 overflow-hidden">
          {detail.rows.map((r) => (
            <div key={r.txnId} className="flex items-center justify-between gap-3 px-4 py-3">
              <div className="flex min-w-0 flex-col gap-0.5">
                <Body className="truncate font-semibold">{r.memName ?? r.rawName}</Body>
                <Micro>
                  {dayjs(r.txnDt).format("YY.MM.DD")}
                  {r.memName && r.memName !== r.rawName ? ` · 입금자명 ${r.rawName}` : ""}
                  {r.io === "withdrawal" ? " · 지출" : !r.memName ? " · 회원 미매칭" : ""}
                </Micro>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Body
                  className={cn("font-semibold", r.io === "withdrawal" && "text-destructive")}
                >
                  {r.io === "withdrawal" ? "-" : "+"}
                  {r.amt.toLocaleString()}원
                </Body>
                <ProjectCancelButton txnId={r.txnId} rawName={r.rawName} amt={r.amt} />
              </div>
            </div>
          ))}
        </CardItem>
      )}

      <Caption className="text-muted-foreground">
        취소하면 거래가 처리 대기(인박스)로 돌아가고, 분류·회원은 그대로 남아 다시 처리할 수 있습니다.
      </Caption>
    </div>
  );
}
