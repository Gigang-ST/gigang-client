-- PB 클래스 중도 이탈 사유(wdrw_rsn_txt)를 회원 세션에서 못 읽게 한다 (#794 리뷰)
--
-- `evt_pb_prt_rel_select` 정책은 같은 팀 멤버에게 **행 전체** SELECT 를 연다. 그래서 앱이 관리자 화면에만
-- 싣더라도 로그인한 팀원은 PostgREST 로 사유를 직접 읽을 수 있었다 — 「운영진만 보는 메모」가 화면 기준으로만 참이었다.
-- RLS 는 행을 거르지 컬럼을 못 거르므로 컬럼 권한으로 막는다.
--
-- Postgres 는 테이블 권한이 있으면 컬럼 REVOKE 가 듣지 않는다 → 테이블 SELECT 를 걷고 **사유만 뺀 컬럼 목록**을 다시 준다.
-- service_role(관리자 액션·관리자 보드)은 건드리지 않는다 — 사유는 거기서만 읽는다.
-- anon 에도 같은 목록을 준다: 정책이 authenticated 전용이라 어차피 0행이지만, 권한을 걷기만 하면
-- 「0행」이 「permission denied」로 바뀐다.
--
-- ⚠️ 이 테이블에 컬럼을 더하는 마이그레이션은 **GRANT SELECT (새 컬럼)** 을 같이 넣어야 한다 —
--    빠뜨리면 회원 세션이 그 컬럼을 읽는 순간 permission denied 로 떨어진다(조용히 비지 않는다).
-- ⚠️ 회원 세션에서 `select("*")` 로 이 테이블을 읽으면 사유 컬럼 때문에 통째로 거절된다 — 컬럼을 적어서 읽는다.
--
-- 적용 순서: 20261224100000(컬럼 추가) 다음. 옛 코드는 회원 세션에서 이 컬럼을 읽지 않으므로 배포 전에 넣어도 안전하다.
SET lock_timeout = '3s';

REVOKE SELECT ON public.evt_pb_prt_rel FROM anon, authenticated;

GRANT SELECT (
  prt_id, evt_id, mem_id, join_wk_no, deposit_amt, entry_fee_amt, entry_fee_dc_amt,
  aprv_yn, aprv_at, trn_grp_cd, grp_id, goal_sec,
  wdrw_dt, wdrw_rfnd_yn, created_at, updated_at
) ON public.evt_pb_prt_rel TO anon, authenticated;

COMMENT ON COLUMN public.evt_pb_prt_rel.wdrw_rsn_txt IS
  '중도 이탈 사유(선택, 200자). 운영진 메모 — anon·authenticated 에 SELECT 권한이 없다(service role 로만 읽는다)';
