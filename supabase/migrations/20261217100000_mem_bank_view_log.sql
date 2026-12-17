-- mem_bank_view_log — 회원 환급계좌 조회 감사 로그 (#791)
--
-- 운영진(admin)이 다른 회원의 환급계좌(은행·계좌번호·예금주)를 **볼 때마다** 남긴다.
-- "누가(actor_mem_id) 어느 팀(team_id)에서 언제(crt_at) 누구의 계좌(target_mem_id)를
--  어떤 경로(view_src_cd: admin_ui | mcp)·어떤 화면 단위(view_scope_cd: member | project)로 봤나".
--
-- 행 단위는 **조회된 회원 한 명**이다 — 프로젝트 화면에서 10명을 한 번에 펼치면 10행(같은 view_req_id).
-- 그래야 "내 계좌를 누가 봤나"를 회원 기준으로 바로 셀 수 있다.
--
-- 계좌 값 자체는 여기 담지 않는다(이 로그가 계좌 사본이 되지 않게).
-- 앱은 이 행을 **먼저** 쓰고 성공했을 때만 계좌를 돌려준다(fail-closed — lib/bank-account-core.ts).
--
-- 보안: service_role 전용. RLS 켜고 정책 없음 → anon/authenticated 는 어떤 행도 못 본다
--       (mcp_audit_log · chg_hist 와 같은 방식).
SET lock_timeout = '3s';

CREATE TABLE IF NOT EXISTS public.mem_bank_view_log (
  log_id         uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  view_req_id    uuid        NOT NULL,
  team_id        uuid        NOT NULL,
  actor_mem_id   uuid        NOT NULL REFERENCES public.mem_mst (mem_id),
  target_mem_id  uuid        NOT NULL REFERENCES public.mem_mst (mem_id),
  view_src_cd    text        NOT NULL CHECK (view_src_cd IN ('admin_ui', 'mcp')),
  view_scope_cd  text        NOT NULL CHECK (view_scope_cd IN ('member', 'project')),
  ref_id         uuid,
  crt_at         timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.mem_bank_view_log IS
  '회원 환급계좌 조회 감사 로그(#791). 조회된 회원 1명당 1행. 계좌 값은 담지 않는다. service_role 전용(RLS on, 정책 없음).';
COMMENT ON COLUMN public.mem_bank_view_log.view_req_id IS '한 번의 조회 요청 묶음 id — 프로젝트 화면에서 여러 명을 한 번에 보면 같은 값';
COMMENT ON COLUMN public.mem_bank_view_log.actor_mem_id IS '조회한 운영진 mem_id (관리자 화면 세션 또는 MCP 토큰 소유자)';
COMMENT ON COLUMN public.mem_bank_view_log.target_mem_id IS '계좌가 조회된 회원 mem_id';
COMMENT ON COLUMN public.mem_bank_view_log.view_src_cd IS 'admin_ui = 관리자 화면 / mcp = 운영 MCP 도구';
COMMENT ON COLUMN public.mem_bank_view_log.view_scope_cd IS 'member = 회원 한 명 / project = 회비 프로젝트 환급 대상 한꺼번에';
COMMENT ON COLUMN public.mem_bank_view_log.ref_id IS 'view_scope_cd=project 일 때 회비 프로젝트 id(fee_prj_mst.prj_id)';

-- 새 빈 테이블이라 일반 CREATE INDEX 로 둔다(락을 잡을 행이 없다 — CONCURRENTLY 규약은 기존 테이블용, chg_hist 선례).
CREATE INDEX IF NOT EXISTS ix_mem_bank_view_log_team_crt ON public.mem_bank_view_log (team_id, crt_at DESC);
CREATE INDEX IF NOT EXISTS ix_mem_bank_view_log_target ON public.mem_bank_view_log (target_mem_id, crt_at DESC);
CREATE INDEX IF NOT EXISTS ix_mem_bank_view_log_actor ON public.mem_bank_view_log (actor_mem_id, crt_at DESC);

ALTER TABLE public.mem_bank_view_log ENABLE ROW LEVEL SECURITY;
