import { describe, expect, it, vi } from "vitest";

/**
 * #777 — 모든 운영 MCP 도구가 annotations(readOnlyHint)를 단다.
 *
 * 라우트가 `createMcpHandler` 에 넘기는 등록 콜백을 가로채 가짜 server 에 돌린다 — `tools/list` 가 돌려주는 것과
 * 같은 등록 설정(이름·annotations)을 그대로 본다. 새 도구를 넣으며 annotations 를 빠뜨리면 여기서 깨진다.
 */
const h = vi.hoisted(() => ({
  register: null as null | ((server: unknown) => void),
}));

vi.mock("server-only", () => ({}));
// 라우트 import 체인이 t3-env 를 읽는다 — 등록 설정만 볼 것이라 값은 아무거나.
vi.mock("@/lib/env", () => ({ env: new Proxy({}, { get: () => "test" }) }));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  updateTag: vi.fn(),
  unstable_cache: (fn: unknown) => fn,
  cacheTag: vi.fn(),
  cacheLife: vi.fn(),
}));
vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));
vi.mock("mcp-handler", () => ({
  createMcpHandler: (register: (server: unknown) => void) => {
    h.register = register;
    return () => new Response();
  },
  withMcpAuth: (handler: unknown) => handler,
}));

type Annotations = { readOnlyHint?: boolean; destructiveHint?: boolean };
type Registered = { name: string; annotations?: Annotations };

async function registeredTools(): Promise<Registered[]> {
  await import("@/app/api/mcp/[transport]/route");
  const tools: Registered[] = [];
  const server = {
    registerTool: (name: string, config: { annotations?: Annotations }) => {
      tools.push({ name, annotations: config.annotations });
    },
  };
  h.register!(server);
  return tools;
}

/** 이름 접두사로 본 읽기/쓰기 — 이슈 #777 의 분류. 새 접두사가 생기면 여기에 넣는다. */
const READ_PREFIXES = ["whoami", "list_", "get_"];
const WRITE_PREFIXES = [
  "send_", "create_", "update_", "mark_", "upload_", "confirm_", "cancel_", "reclassify_",
  "issue_", "register_", "log_", "delete_", "add_",
];

describe("MCP 도구 annotations", () => {
  it("모든 도구에 readOnlyHint 가 있다", async () => {
    const tools = await registeredTools();
    expect(tools.length).toBeGreaterThan(30);
    const missing = tools.filter((t) => typeof t.annotations?.readOnlyHint !== "boolean").map((t) => t.name);
    expect(missing).toEqual([]);
  });

  it("이름이 말하는 읽기/쓰기와 readOnlyHint 가 맞는다 — 쓰기는 destructiveHint 도 명시", async () => {
    const tools = await registeredTools();
    const wrong: string[] = [];
    for (const t of tools) {
      const isRead = READ_PREFIXES.some((p) => t.name.startsWith(p));
      const isWrite = WRITE_PREFIXES.some((p) => t.name.startsWith(p));
      if (isRead === isWrite) {
        wrong.push(`${t.name}: 읽기/쓰기 접두사로 분류되지 않음 — 이 테스트의 접두사 목록에 넣으세요`);
        continue;
      }
      if (t.annotations?.readOnlyHint !== isRead) wrong.push(`${t.name}: readOnlyHint 가 ${isRead} 여야 함`);
      if (isWrite && typeof t.annotations?.destructiveHint !== "boolean") {
        wrong.push(`${t.name}: 쓰기 도구는 destructiveHint 를 명시해야 함`);
      }
    }
    expect(wrong).toEqual([]);
  });

  it("지우거나 되돌리기 어려운 쓰기는 destructiveHint=true", async () => {
    const tools = new Map((await registeredTools()).map((t) => [t.name, t.annotations]));
    for (const name of [
      "send_push", "send_kakao_notice", "mark_gathering_noshow", "cancel_gathering_attendance",
      "create_gathering", "create_sch_post", "update_gathering", "delete_my_activity",
      "confirm_dues_txns", "cancel_dues_txn", "reclassify_dues_txn",
    ]) {
      expect(tools.get(name), name).toMatchObject({ readOnlyHint: false, destructiveHint: true });
    }
  });
});
