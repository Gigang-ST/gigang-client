import { redirect } from "next/navigation";
import { getCurrentMember } from "@/lib/queries/member";
import { getMyBankAccount } from "@/lib/queries/my-bank-account";
import { BankInfoForm } from "@/components/profile/bank-info-form";

export default async function BankInfoPage() {
  const { user, member } = await getCurrentMember();

  if (!user) redirect("/auth/login");
  if (!member) redirect("/onboarding");

  // 계좌 칸은 로그인 세션이 못 읽어(#791) 서버가 본인 것만 따로 읽는다.
  const bank = await getMyBankAccount(member.id);

  return (
    <BankInfoForm
      member={{
        id: member.id,
        full_name: member.full_name,
        bank_name: bank.bank_nm ?? "",
        bank_account: bank.bank_acct_no ?? "",
      }}
    />
  );
}
