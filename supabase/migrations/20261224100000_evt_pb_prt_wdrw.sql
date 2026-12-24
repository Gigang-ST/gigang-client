-- PB 클래스 참가자 중도 이탈 (#794)
--
-- 클래스 중간에 모임을 나간 사람을 「승인 취소 / 삭제」로 처리하면 낸 보증금·참가비가 합계에서 같이 빠지고,
-- 「승인은 두고 게임팀만 없음」으로 돌려쓰면 개인 점수판·참가 인원·환급 예정액에 계속 남는다.
-- 이탈 상태를 따로 둔다: 낸 돈은 합계에 남기고 팀전·출석 분모·환급에서만 뺀다.
--
-- 행을 지우지 않고 컬럼 셋으로 표시한다 — 되돌리면(셋을 비우면) 게임팀·목표·기록이 그대로 살아 있어
-- 처리 전 값으로 돌아온다. 이탈은 승인된 참가자에게만 의미가 있다(대기자는 삭제하면 된다) — 앱이 막는다.
--
-- 전부 nullable / 기본값 있는 컬럼 추가라 옛 코드가 그대로 돈다(배포 전에 적용해도 안전).
SET lock_timeout = '3s';

ALTER TABLE public.evt_pb_prt_rel
  ADD COLUMN IF NOT EXISTS wdrw_dt date,
  ADD COLUMN IF NOT EXISTS wdrw_rsn_txt text
    CONSTRAINT ck_evt_pb_prt_rel_wdrw_rsn_len CHECK (wdrw_rsn_txt IS NULL OR char_length(wdrw_rsn_txt) <= 200),
  ADD COLUMN IF NOT EXISTS wdrw_rfnd_yn boolean NOT NULL DEFAULT false;

COMMENT ON COLUMN public.evt_pb_prt_rel.wdrw_dt IS
  '중도 이탈일(KST 날짜). null = 참가 중. 값이 있으면 팀 점수·전원 출석·개인 점수판·참가 인원·회차 참석 분모에서 빠지고, 낸 보증금·참가비는 합계에 남는다';
COMMENT ON COLUMN public.evt_pb_prt_rel.wdrw_rsn_txt IS
  '중도 이탈 사유(선택, 200자). 운영진 메모 — 앱은 관리자 화면에만 싣는다';
COMMENT ON COLUMN public.evt_pb_prt_rel.wdrw_rfnd_yn IS
  '이탈자 환급 예외 — false(기본)면 환급 0원·보증금 전액 미환급, true 면 출석만큼 환급(일반 참가자와 같은 계산)';
