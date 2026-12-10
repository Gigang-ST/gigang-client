/**
 * 운영 MCP 도구 annotations(#777) — `tools/list` 에 실려 클라이언트(에이전트)가 "어느 도구가 쓰기인가"를
 * 서버에게서 듣게 한다. 외부 자동화가 **읽기 전용으로만** 붙을 때, 도구 이름 허용 목록 말고도
 * "readOnlyHint=false 는 부르지 않는다" 같은 방어선을 세울 수 있게 하려는 것.
 *
 * 모든 도구는 셋 중 하나를 **반드시** 단다(`app/api/mcp/__tests__/tool-annotations.test.ts` 가 지킨다).
 * 힌트일 뿐 권한이 아니다 — 권한은 여전히 `ctx.is_admin` 판정이 서버에서 한다.
 *
 * MCP 규격상 `destructiveHint` 는 쓰기 도구에서 **기본값이 true** 라, 더하기만 하는 쓰기는 false 를 명시한다.
 */

/**
 * MCP `ToolAnnotations` 의 쓰는 부분만. SDK 는 `mcp-handler` 를 거쳐 들어와 직접 의존이 아니라 타입을 여기 둔다
 * (`registerTool` 설정에 구조적으로 맞는다).
 */
export type ToolAnnotations = {
  readOnlyHint?: boolean;
  destructiveHint?: boolean;
  idempotentHint?: boolean;
  openWorldHint?: boolean;
};

/** 읽기 — 아무것도 바꾸지 않는다(`whoami`·`list_*`·`get_*`). */
export const READ_ONLY: ToolAnnotations = { readOnlyHint: true };

/**
 * 쓰기 — 새로 더하기만 하고 기존 것을 지우거나 덮지 않는다. 회원에게 직접 알림·공지를 보내지 않는다
 * (기록 등록 뒤 칭호 획득 알림처럼 결과에 딸려 나가는 것은 있다).
 */
export const WRITE_ADDITIVE: ToolAnnotations = { readOnlyHint: false, destructiveHint: false };

/**
 * 쓰기 — 지우거나 덮어쓰거나(수정·삭제·확정·취소), **되돌리기 어려운** 것(회원에게 알림·공지가 나간다).
 * 이슈 #777: "지우거나 되돌리기 어려운 것은 destructiveHint: true".
 */
export const WRITE_DESTRUCTIVE: ToolAnnotations = { readOnlyHint: false, destructiveHint: true };
