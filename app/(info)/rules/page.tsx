import type { Metadata } from "next";
import { getTeamPageDescription } from "@/lib/queries/team-copy";
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "회칙",
    // 검색 설명은 팀 기준(§lib/team-copy pageDescription) — 기강은 다듬어 둔 문장 그대로, 다른 팀은 크루 이름으로 만든 중립 문장
    description: await getTeamPageDescription("rules"),
    alternates: { canonical: "/rules" },
  };
}

export default function RulesPage() {
  const rules = {
    heading: "회칙",
    items: [
      {
        id: 1,
        title: "정보 공유 및 모임 개설",
        details: ["모임원 누구든 자유롭게 정보 공유 및 모임 개설 가능"],
      },
      {
        id: 2,
        title: "나이 제한",
        details: [
          "성인 ~ 86년생",
          "지인 소개 가입은 나이제한 없음",
        ],
      },
      {
        id: 3,
        title: "카카오톡 일정 참석 여부 표시",
        details: ["모임장을 위해 당일 변경 사항은 댓글 또는 태그로 알려 주세요."],
      },
      {
        id: 4,
        title: "Sport Team입니다.",
        details: [
          "런닝, 자전거, 수영, 등산, 트레일런, 클라이밍, 탁구, 배드민턴 외 다수 모임 가능",
        ],
      },
      {
        id: 5,
        title: "기타",
        details: [
          "지각시 스쿼트 50회, 연속지각시 +10 누적",
          "노쇼는 하지 말아 주세요 — 못 오면 모임 전에 앱에서 취소해 주세요.",
          "일정에 🔥 표시가 있으면 중요 일정입니다. (회비 사용가능)",
        ],
      },
    ],
  };

  return (
    <div className="mx-auto flex min-h-full max-w-3xl flex-col px-6 pb-16 pt-4">
      <h1 className="text-3xl font-bold md:text-4xl">{rules.heading}</h1>

      <ol className="mt-8 space-y-8 text-muted-foreground">
        {rules.items.map((item) => (
          <li key={item.id} className="space-y-3">
            <h2 className="text-lg font-semibold md:text-xl">
              {item.id}. {item.title}
            </h2>
            <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
              {item.details.map((detail) => (
                <li key={detail}>{detail}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}
