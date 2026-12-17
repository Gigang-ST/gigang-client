import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

/**
 * 본인 환급계좌(은행·계좌번호) — `/profile/bank` 화면 전용.
 *
 * 계좌 칸은 로그인 세션이 SELECT 할 수 없다(#791 — 같은 팀 회원끼리 행 전체를 읽는 RLS 정책 탓에 남의 계좌가
 * PostgREST 로 새던 걸 칸 권한으로 막았다). 그래서 본인 것도 **서버가 service_role 로** 읽는다.
 * `memId` 는 반드시 `getCurrentMember()` 가 확인한 본인 id 를 넘긴다 — 입력값을 받지 않는다.
 * 저장은 지금처럼 본인 세션 UPDATE(`BankInfoForm`)라 이 함수와 무관하다.
 */
export async function getMyBankAccount(memId: string): Promise<{ bank_nm: string | null; bank_acct_no: string | null }> {
  const { data, error } = await createAdminClient()
    .from("mem_mst")
    .select("bank_nm, bank_acct_no")
    .eq("mem_id", memId)
    .eq("vers", 0)
    .eq("del_yn", false)
    .maybeSingle();
  if (error) throw new Error(`계좌 조회 실패: ${error.message}`);
  return { bank_nm: data?.bank_nm ?? null, bank_acct_no: data?.bank_acct_no ?? null };
}
