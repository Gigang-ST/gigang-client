-- mem_mst 의 계좌 칸(bank_nm · bank_acct_no)을 로그인 세션이 읽지 못하게 막는다 (#791)
--
-- ⚠️ **앱 배포 뒤에 적용한다.** 배포 전 코드는 getCurrentMember 가 mem_mst 를 `select("*")` 로 읽어서,
--    이걸 먼저 넣으면 그 조회가 permission denied 로 떨어져 **모든 화면이 로그인 안 된 것처럼** 보인다.
--    새 코드는 칸을 골라 읽고(lib/queries/app-member.ts MEM_MST_SELF_COLUMNS) 본인 계좌는 서버가 service_role 로 읽는다.
--
-- 배경
--   · mem_mst_select_same_team 정책은 **같은 팀 회원끼리 행 전체**를 SELECT 하게 연다. RLS 는 행만 거르고 칸은 못 거른다.
--     그래서 아무 회원이나 브라우저에서 PostgREST 로 `mem_mst?select=mem_nm,bank_nm,bank_acct_no` 를 부르면
--     같은 팀 전원의 계좌가 나왔다. 화면에 안 그렸을 뿐 열려 있었다.
--   · #791 로 운영진이 계좌를 보는 길을 새로 열면서, "일반 회원은 타인 계좌를 절대 못 본다"를 DB 에서 못박는다.
--
-- 방식 — 칸 단위 권한
--   · 표 전체 SELECT 를 거두고, 계좌 두 칸을 **뺀 나머지 칸만** SELECT 를 다시 준다(anon · authenticated).
--   · UPDATE/INSERT 권한은 그대로다 — 본인이 /profile/bank 에서 계좌를 저장하는 건 계속 된다
--     (supabase-js `.update()` 는 return=minimal 이라 계좌 칸을 다시 읽지 않는다).
--   · 운영진 화면·운영 MCP·본인 계좌 화면은 전부 서버의 service_role 로 읽는다 — 이 변경과 무관하다.
--   · 트리거(chg_hist_capture · 보호칸 가드)는 OLD/NEW 레코드를 쓰므로 칸 권한과 무관하다.
--
-- ⚠️ 함정: 이제 mem_mst 에 **새 칸을 더하면 로그인 세션은 그 칸을 못 읽는다**(칸 권한은 자동으로 따라오지 않는다).
--    새 칸을 앱(사용자 세션)이 읽어야 하면 같은 마이그레이션에 `GRANT SELECT (<칸>) ON public.mem_mst TO anon, authenticated;` 를 넣는다.
--
-- 되돌리기(문제 시): GRANT SELECT ON public.mem_mst TO anon, authenticated;
-- ⚠️ 이 파일 적용 뒤 그 이전 배포로 Instant Rollback 하려면 **반드시 위 GRANT 를 먼저** 돌린다(옛 코드는 select("*")).
-- ⚠️ 일괄 `GRANT ALL ON ALL TABLES IN SCHEMA public TO authenticated` 는 이 차단을 조용히 푼다 — 그 뒤엔 이 파일을 다시 돌린다.
SET lock_timeout = '3s';

REVOKE SELECT ON TABLE public.mem_mst FROM anon, authenticated;

DO $$
DECLARE
  v_cols text;
BEGIN
  SELECT string_agg(quote_ident(column_name), ', ' ORDER BY ordinal_position)
    INTO v_cols
    FROM information_schema.columns
   WHERE table_schema = 'public'
     AND table_name = 'mem_mst'
     AND column_name NOT IN ('bank_nm', 'bank_acct_no');

  EXECUTE format('GRANT SELECT (%s) ON public.mem_mst TO anon, authenticated', v_cols);
END;
$$;

COMMENT ON COLUMN public.mem_mst.bank_acct_no IS
  '환급 계좌번호(숫자만). 로그인 세션(anon/authenticated)은 SELECT 불가(#791) — 본인·운영진 조회는 서버 service_role 로만.';
COMMENT ON COLUMN public.mem_mst.bank_nm IS
  '환급 은행명. 로그인 세션(anon/authenticated)은 SELECT 불가(#791) — 본인·운영진 조회는 서버 service_role 로만.';
