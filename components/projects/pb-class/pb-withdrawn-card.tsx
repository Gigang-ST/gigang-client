import { parseEventTime } from "@/lib/dayjs";
import type { PbParticipant } from "@/lib/queries/pb-class";

import { InfoRow } from "@/components/common/info-row";
import { Caption } from "@/components/common/typography";
import { CardItem } from "@/components/ui/card";
import { PbZone } from "./pb-zone";

/**
 * 중도 이탈 안내(#794) — 클래스 도중에 나간 참가자 본인에게 지금 상태를 말한다.
 *
 * 이탈자는 팀전·출석 집계에서 빠져 「내 현황」 탭이 없다. 아무 말 없이 탭만 사라지면 고장으로 읽히므로
 * 안내 탭 맨 위에 이 카드가 선다. 사유는 운영진 메모라 싣지 않는다(조회 코어가 회원 화면엔 내려 주지도 않는다).
 * 환급액은 서버가 `summarizeRefund`로 낸 값 그대로다 — 기본 0원, 운영진이 예외로 정하면 출석만큼.
 * 보증금 없이 참가한 늦은 합류자에겐 환급 줄을 세우지 않는다(0원을 세우면 못 받은 것처럼 읽힌다).
 */
export function PbWithdrawnCard({ me }: { me: Pick<PbParticipant, "withdrawal" | "depositAmt" | "summary"> }) {
  if (!me.withdrawal) return null;
  return (
    <PbZone label="Withdrawn" lead="중도 이탈로 처리됐어요">
      <CardItem className="flex flex-col gap-1">
        {/* wdrw_dt 는 date 컬럼(KST 날짜)이라 그대로 찍어도 하루 밀리지 않는다 */}
        <InfoRow label="이탈일" value={parseEventTime(me.withdrawal.dt).format("YYYY.M.D")} />
        {me.depositAmt > 0 && <InfoRow label="보증금 환급 예정" value={`${me.summary.refund.toLocaleString()}원`} />}
      </CardItem>
      <Caption className="break-keep leading-relaxed">
        팀 점수와 출석 집계에서는 빠졌어요. 잘못 처리됐거나 궁금한 점이 있으면 운영진에게 알려 주세요.
      </Caption>
    </PbZone>
  );
}
