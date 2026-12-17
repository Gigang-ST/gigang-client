# 기강 운영 MCP — 연결·사용 가이드

운영진이 **자기 AI 비서(Claude Code / Cursor / Claude Desktop)**에 붙여, 기강 운영 현황을 조회하고 알림을 보내는 MCP 서버입니다. 설치 파일을 "다운로드"하는 게 아니라, **엔드포인트 URL + 개인 토큰**을 AI 클라이언트에 등록하면 됩니다.

- 설계 정본: [`docs/superpowers/specs/2026-07-24-gigang-ops-mcp-design.md`](../../../docs/superpowers/specs/2026-07-24-gigang-ops-mcp-design.md)
- 전송 방식: Streamable HTTP (`mcp-handler`)

---

## 1. 접속 정보

| 환경 | 엔드포인트 URL | 토큰 발급 화면 |
|------|----------------|----------------|
| 로컬 | `http://localhost:3000/api/mcp/mcp` | `http://localhost:3000/mcp-tokens` |
| 개발(dev) | `https://dev.gigang.team/api/mcp/mcp` | `https://dev.gigang.team/mcp-tokens` |
| 운영(prod) | `https://gigang.team/api/mcp/mcp` | `https://gigang.team/mcp-tokens` |

> 라우트가 `app/api/mcp/[transport]/route.ts`라 basePath가 `/api/mcp`이고, 접속 URL은 끝에 `/mcp`가 한 번 더 붙어 **`/api/mcp/mcp`**입니다.

각 환경은 자기 Supabase를 쓰므로, 그 환경에 **마이그레이션 2건이 적용돼 있어야** 동작합니다(§5 참고).

---

## 2. 개인 토큰 발급

1. 위 표의 **토큰 발급 화면**(`/mcp-tokens`)에 로그인 상태로 접속. (설정 화면의 "MCP 토큰" 링크로도 이동 가능)
2. 라벨 입력(예: `내 노트북`) → **발급**.
3. `gmcp_...` 토큰이 **딱 한 번만** 표시됩니다. 즉시 복사하세요 — 다시 볼 수 없습니다.
4. 안 쓰는 토큰은 같은 화면에서 **폐기**할 수 있습니다. 폐기 즉시 접속이 차단됩니다.

- 토큰은 **본인 것만** 보이고 폐기할 수 있습니다.
- 조회는 대체로 팀 멤버면 누구나. **알림 발송(`send_push`)·단톡방 공지(`send_kakao_notice`)·단톡방 참여자 대조(`list_kakao_room_members`)·기간 팀 모임 목록(`list_gatherings`)·모임 참석 신청·취소 이력(`list_gathering_attendance_history`)·노쇼 처리·이력(`mark_gathering_noshow`·`list_member_noshows`)·운영진 참석 취소·추가(`cancel_gathering_attendance`·`add_gathering_attendance`)·멤버 참석 현황(`list_members_attendance`)은 owner/admin 역할만** 됩니다(§4 권한 경계).

---

## 3. AI 클라이언트에 등록

> ⚠️ 토큰은 **비밀**입니다. git에 커밋되는 공용 파일(`.mcp.json` 등)에 넣지 말고, 사용자 스코프나 git 미추적 위치에 두세요.

### Claude Code (CLI)
```bash
claude mcp add --transport http --scope user gigang-ops \
  https://dev.gigang.team/api/mcp/mcp \
  --header "Authorization: Bearer gmcp_여기에붙여넣기"
```
- 등록 후 **새 세션**을 시작하고 `/mcp`에서 `gigang-ops ✔ Connected` 확인 → `whoami`로 신원 확인.
- `--scope user`: 모든 프로젝트에서 사용. 특정 프로젝트만이면 생략.

### Cursor — `.cursor/mcp.json`
```json
{
  "mcpServers": {
    "gigang-ops": {
      "url": "https://dev.gigang.team/api/mcp/mcp",
      "headers": { "Authorization": "Bearer gmcp_여기에붙여넣기" }
    }
  }
}
```

### Claude Desktop
설정 → Connectors에 원격 MCP로 같은 URL + `Authorization` 헤더 추가. (HTTP+헤더 인증 미지원 구버전은 `mcp-remote` 브릿지 사용.)

---

## 4. 사용 예시 · 도구 목록

AI에게 자연어로 물으면 아래 도구를 알아서 호출합니다. **"누구를 부를지" 같은 판단은 AI가** 하고, 도구는 사실만 돌려줍니다.

| 도구 | 입력 | 하는 일 | 권한 |
|------|------|---------|------|
| `whoami` | — | 내 신원(mem_id·team·admin 여부) 확인 | 멤버 |
| `list_today_gatherings` | `date?`(YYYY-MM-DD, 기본 오늘) | 오늘(또는 지정일) 모임 + **모임 설명(난이도)** + 각 참석자 수 | 멤버 |
| `list_my_gatherings` | `from?`·`to?`(YYYY-MM-DD, KST, 기본 오늘 ~ +30일) | **내가 참석 신청한** 모임(시작 시각 오름차순) — 모임 id·이름·종류·시작/종료·장소·참석자 수·내 신청 시각. 삭제·취소된 모임과 참석 취소한 모임은 빠짐. **본인 것만**(admin 이어도) | 멤버 |
| `list_gatherings` | `from`·`to`(YYYY-MM-DD, KST, 양끝 포함, 최대 31일), `include_attendees?`(기본 true), `updated_since?`(ISO 시각) | 기간 **팀 모임 전부**(시작 시각 오름차순) — id·이름·종류·종목·시작/종료·장소·정원·작성자·`upd_at`·`del_yn`(삭제·취소도 포함)·참석자 수 + `attendees`[{`mem_id`, `crt_at`}](이름 없음). `updated_since` 면 그 뒤 생성·수정·삭제·참석 신청·취소가 있던 모임만(#776). 읽기 전용 | **admin** |
| `list_recent_members` | `limit?`(기본 10) | 최근 가입 멤버 + **러닝 프로필(가까운 역·평균 거리·페이스·가입 목적)** + **시작 정보(경력·주간 거리·자기신고 기록·입력 시각)는 admin 만** | 멤버 |
| `list_members_attendance` | `limit?` | 멤버별 참석 횟수·마지막 참석일(오래 안 나온 순) | **admin** |
| `get_member_profile` | `member_id`(uuid) 또는 `name` | 멤버 프로필(이름·가입일·역할·소개·아바타 + **생일·성별은 admin 만**) + **러닝 프로필(가까운 역·평균 거리·페이스·가입 목적)** + **시작 정보(경력·주간 거리·자기신고 기록·입력 시각)는 admin 만** | 멤버 |
| `list_gathering_non_attendees` | `gathering_id`(uuid) | 특정 모임 미참석자 명단 (+ **참석 현황은 admin 만**) | 멤버 |
| `list_push_status` | — | 멤버별 웹푸시 구독 여부 | 멤버 |
| `send_push` | `member_ids`(uuid[]), `title`, `message` | 지정 멤버에게 인앱+웹푸시 발송 | **admin** |
| `send_kakao_notice` | `message`(최대 4000자), `mentions?`(이름[]), `request_id?`, `dry_run?` | 크루 카톡 단톡방에 노티봇 공지(자유 문구) — 방은 서버 설정으로 고정, 어드민 발송 이력에 남음 | **admin** |
| `list_kakao_room_members` | — | 크루 단톡방 참여자와 사이트 활성 회원을 **이름으로 대조** — `in_room`(둘 다)·`not_in_room`(사이트엔 있고 단톡엔 없음)·`ambiguous`(동명이인)·`room_only`(단톡에만) + 목록 완전성(`known`·`total`·`synced_at`). 읽기 전용, 이름은 응답에만 실리고 로그·감사엔 건수만 | **admin** |
| `list_gathering_attendance_history` | `gathering_id` | 모임 하나의 **현재 참석자(신청 시각)** 와 **취소 이력**(누가·취소 시각·주체·사유)을 돌려줍니다. 각 취소에 `timing`(`before_start` 시작 전 / `after_start` 시작 뒤)과 `minutes_from_start`가 붙어 **노쇼 후보**(시작 뒤 취소)를 바로 가릴 수 있습니다(#758). 읽기 전용 | **admin** |
| `mark_gathering_noshow` | `gathering_id`, `member_id`/`member_name`, `reason`(필수), `dry_run`, `notify` | 노쇼 회원을 **참석에서 빼고 사유를 남깁니다**(#759). 참석 행이 지워져 출석·PB클래스 집계에서 빠지고, 처리자·시각·사유가 취소 이력에 남습니다. **먼저 `dry_run=true`** 로 대상·처리 후 노쇼 횟수를 확인하세요. 알림은 기본 없음(`notify=true` 일 때만 대기열 승급·빈 자리 알림, 당사자에겐 안 감). 시작 전 모임이면 `warnings` | **admin** |
| `list_member_noshows` | `member_id`(선택) | 회원별 노쇼 횟수·내역(모임·처리 시각·사유·처리자), 횟수 많은 순. 읽기 전용 | **admin** |
| `cancel_gathering_attendance` | `gathering_id`, `member_id`, `reason`(필수), `notify_member?`, `notify?`, `dry_run?`(**기본 true**) | 회원 참석을 운영진이 **노쇼 없이** 취소(#782) — 취소 이력에 처리자·사유(by=admin), 노쇼 횟수엔 안 잡힘. 참석 아니면 `status: not_attending`. 알림은 켤 때만(당사자 `notify_member`, 대기열 `notify`) | **admin** |
| `add_gathering_attendance` | `gathering_id`, `member_id`, `reason?`, `dry_run?`(**기본 true**) | 회원을 운영진이 참석으로 추가(#782) — 관리자 화면과 같은 RPC(정원·조건 무시, 승인제면 승인까지). 활동 회원만, 이미 참석이면 `status: already_attending`, 처리자·사유는 감사 기록. 알림 없음 | **admin** |
| `create_gathering` | `gthr_nm`, `gthr_type_enm`, `sprt_cd`, `stt_at`, `end_at?`, `loc_txt?`, `desc_txt?`, `max_prt_cnt?`, `dry_run?` | 새 모임(벙) 개설 — 작성자 자동 참석 + 팀 전원 알림 | **admin** |
| `update_gathering` | `gathering_id`(uuid) + 바꿀 필드만(`gthr_nm`, `stt_at`, `end_at`, `loc_txt`, `max_prt_cnt`, `desc_txt`), `dry_run?`, `notify?` | 모임 수정 — 바뀐 필드 목록·전/후 반환. 알림은 `notify: true` 일 때만 | **모임 작성자 또는 admin** |
| `create_sch_post` | `sch_nm`, `post_type`(`race_entry`·`sale`·`session`·`general`), `evt_stt_at`, `evt_end_at?`, `url?`, `cont_txt?`, `dry_run?` | 일정 탭에 소식(대회 접수 정보·판매·세션·일반) 등록 — 팀 전원 새 정보 알림 | 멤버 (앱과 같음) |
| `upload_dues_xlsx` | `file_name`, `xlsx_base64` **또는** `rows`(`txn_tm` 필수), `dry_run?` | 카카오뱅크 거래내역을 **미확정 거래로 적재**(중복 방지 유지) — 요약(자동·확인필요·제외·중복·과거 건너뜀) 반환 | **admin** · 회비 사용 팀 |
| `list_dues_inbox` | `bucket?`(`autoDone`·`needsReview`·`excluded`), `limit?` | 처리 대기(미확정) 거래 + 후보 회원 + 확정에 쓸 분류 코드·모금 중 프로젝트 | **admin** · 회비 사용 팀 |
| `confirm_dues_txns` | `items?`[{`txn_id`, `fee_item_cd?`, `mem_id?`, `project_id?`, `remember_alias?`}], `auto?`, `dry_run?` | 거래 확정(회비+회원이면 납부원장 + 잔액 재계산) | **admin** · 회비 사용 팀 |
| `cancel_dues_txn` | `txn_id`, `dry_run?` | 확정 취소 — 처리 대기로 되돌리고 잔액 재계산 | **admin** · 회비 사용 팀 |
| `reclassify_dues_txn` | `txn_id`, `fee_item_cd`, `mem_id?`, `project_id?`, `remember_alias?`, `dry_run?` | 확정된 거래의 분류·회원·프로젝트 변경(취소 → 재확정) | **admin** · 회비 사용 팀 |
| `get_dues_balances` | `status?`(`미납`·`정상`·`예치`), `limit?` | 활성 회원 회비 잔액(예치/미납) 현황 + 인원·합계 | **admin** · 회비 사용 팀 |
| `issue_coupons` | `items`(`mem_id`·`type`·`text`·`amount?`·`exp_dt?`), `dry_run?` | 쿠폰(싱글렛 할인·대회 참가지원·프로젝트 참가비 할인·기타)을 회원별로 기록 — 장부일 뿐 자동 차감 없음 | **admin** · 회비 사용 팀 |
| `list_coupons` | `mem_id?`(admin), `status?`(`active`·`used`·`expired`) | 쿠폰 목록 — admin 은 팀 전체, 일반 회원은 내 쿠폰만 | 인증 멤버 · 회비 사용 팀 |
| `list_member_workouts` | `member_id`(uuid) 또는 `name`, `from?`·`to?`(YYYY-MM-DD), `limit?`(기본 30, 최대 100) | intervals.icu 를 연결한 회원의 최근 운동 **요약**(날짜·종목·거리·시간·페이스). 연결 안 한 회원은 `connected: false` — 심박·경로 상세와 API 키는 저장·반환하지 않음(#760) | **admin** |
| `get_member_bank_account` | `member_id`(uuid) 또는 `name` | 회원의 **환급계좌**(은행·계좌번호·예금주=회원 이름)·등록 여부·마지막 수정 시각. **부를 때마다 조회 기록이 남음**(#791) | **admin** |
| `list_dues_project_bank_accounts` | `project_id`(uuid) 또는 `project_name` | 회비 프로젝트에 확정 입금한 회원 전원의 환급계좌(입금 합계 큰 순). 회원 미매칭 입금은 건수만. **대상마다 조회 기록**(#791) | **admin** · 회비 팀 |

### 읽기/쓰기 표시 — 도구 annotations (#777)

모든 도구가 `tools/list` 에 MCP 표준 annotations 를 싣습니다. **읽기 전용으로만 붙는 자동화는 `readOnlyHint: false` 인 도구를
부르지 않도록** 클라이언트 쪽에서 막을 수 있습니다(힌트일 뿐 권한이 아닙니다 — 권한은 위 표대로 서버가 다시 판정합니다).

| 구분 | annotations | 도구 |
|------|-------------|------|
| 읽기 | `readOnlyHint: true` | `whoami` · 모든 `list_*` · 모든 `get_*` |
| 쓰기(더하기만) | `readOnlyHint: false`, `destructiveHint: false` | `add_gathering_attendance` · `create_competition` · `register_competition` · `log_hyrox_record` · `log_my_activity` · `log_my_activities` · `upload_dues_xlsx` · `issue_coupons` |
| 쓰기(지우기·덮기·되돌리기 어려움) | `readOnlyHint: false`, `destructiveHint: true` | `send_push` · `send_kakao_notice` · `mark_gathering_noshow` · `cancel_gathering_attendance` · `create_gathering` · `update_gathering` · `create_sch_post` · `update_my_activity` · `delete_my_activity` · `confirm_dues_txns` · `cancel_dues_txn` · `reclassify_dues_txn` |

`create_gathering`·`create_sch_post` 는 만들기지만 팀 전원에게 알림이 나가 되돌릴 수 없어 destructive 로 둡니다.
상수는 `lib/mcp/tool-annotations.ts`(`READ_ONLY`·`WRITE_ADDITIVE`·`WRITE_DESTRUCTIVE`).

### 대회 도구 (#700)

대회를 찾고, 추가하고, 참가 신청을 합니다. 웹의 대회 추가(`createCompetition`)·참가 신청과 **같은 검증·저장 순서**를 탑니다
(추가는 `lib/competition-create.ts` 코어를 웹과 공유).

| 도구 | 입력 | 하는 일 | 권한 |
|------|------|---------|------|
| `list_competitions` | `query?`(대회명 일부), `from?`·`to?`(YYYY-MM-DD), `sport?` | 대회 목록(시작일 최신순 최대 50건) — `comp_id`·종목·**내 신청 상태** | 멤버 |
| `create_competition` | `title`, `sport`, `start_date`, `end_date?`, `location`, `event_types[]`, `source_url`, `dry_run?` | 대회 추가. 같은 이름·시작일 대회가 있으면 **만들지 않고 기존 것** 반환(`status: exists`) | **admin** |
| `register_competition` | `comp_id`, `role?`(`participant`·`cheering`·`volunteer`), `event_type?`, `member_id?`·`member_name?`, `dry_run?` | 참가 신청 — 기본은 **내** 신청, admin 은 다른 회원을 **대신** 신청 | 본인 (**남을 대신은 admin**) |

- **`create_competition` 은 admin 전용**입니다 — 이슈가 관리자 폼과 같은 권한을 요구했고, 웹의 서버 액션은 활성 멤버에게도 열려 있지만
  MCP 는 더 좁게 둡니다(대회는 팀 공용 데이터라 AI 가 아무 이름으로 만들면 목록이 더러워집니다).
  필수 입력은 관리자 폼과 같습니다: 대회명·종목(`COMP_SPRT_CD` 코드)·시작일·장소·공식 URL·코스 1개 이상. 지난 대회는 거부(기록 입력에서 추가),
  코스는 영문·숫자(한글 거부), 하이록스는 종목·코스 규칙(#671)을 같은 함수로 검사합니다. **먼저 `dry_run: true`** 로 해석된 값·중복 여부를 확인하세요.
- **같은 대회는 만들지 않습니다.** 이름(공백·대소문자 무시)과 시작일이 같은 대회가 있으면 `status: "exists"` 로 그 대회를 돌려줍니다.
  `list_competitions` 로 먼저 찾아보면 더 빠릅니다.
- **`register_competition`**: `participant`(기본)는 `event_type`(코스) 필수, `cheering`·`volunteer` 는 종목 없이 신청합니다. 대회에 없는 코스는 웹처럼 대회에 붙습니다
  (`dry_run` 에서는 만들지 않음). 이미 신청돼 있으면 **고치지 않고** `status: "already_registered"` 와 현재 상태를 돌려줍니다(바꾸려면 앱 대회 상세에서 수정).
- **관리자 대리 등록**: admin 이 `member_id`(uuid) 또는 `member_name`(이름 완전일치, 대소문자 무시)을 주면 그 회원 이름으로 신청합니다.
  대상은 **우리 팀 활동 중 회원**만이고, **이름이 여럿에 맞으면(동명이인) 아무도 등록하지 않고** `status: "ambiguous_member"` 와 `candidates`(id·이름·가입일)만 돌려줍니다 —
  그중 `member_id` 를 골라 다시 부르세요. admin 이 아닌 멤버가 다른 회원을 지정하면 거부합니다(본인 id 는 허용).
- **알림은 없습니다.** 팀 알림·단톡 공지·대상 회원 알림 모두 보내지 않습니다(웹 신청과 같습니다). 포인트·칭호는 DB 트리거·후속 평가가 웹 신청과 똑같이 따라옵니다.
  일정·피드 캐시는 웹처럼 비웁니다. 두 쓰기 도구 모두 감사 로그(`mcp_audit_log`)에 한 줄 남고, 대리 등록은 실행자와 대상이 둘 다 기록됩니다.
- 수정·삭제 도구는 없습니다 — 잘못 만들었으면 `comp_url` 로 들어가 웹에서 고치고, 잘못 신청했으면 앱 대회 상세에서 취소하세요.

예시 질문:
- "2027 고성 아이언맨 70.3 있는지 찾아줘" / "11월 마라톤 대회 뭐 있어?"
- (admin) "2027-06-06 강원 고성, 아이언맨 70.3(HALF) 대회 추가해줘. 저장 전에 먼저 보여줘"
- "그 대회 나 HALF 로 신청해줘" / "서울마라톤 응원으로 신청해줘"
- (admin) "고성 70.3 에 김철수, 이영희 HALF 로 신청해줘 — 동명이인이면 알려줘"

### 마일리지런 개인 도구 (내 기록)

위 도구들이 "운영진이 팀을 들여다보는" 것이라면, 아래는 전부 **내 기록**입니다.
대상 멤버를 인자로 받지 않고 토큰의 신원으로만 스코프하므로, **admin이어도 남의 기록에는 손대지 못합니다.**
`evt_id`(이벤트 uuid)도 인자가 아닙니다 — 서버가 "지금 진행 중이고 내가 승인된 참가 이벤트"를 찾아 채웁니다.

| 도구 | 입력 | 하는 일 | 권한 |
|------|------|---------|------|
| `list_my_activities` | `date?` 또는 `from?`·`to?` (기본 이번 달) | 내 활동 로그 — 날짜·종목·거리·고도·적용 배율·최종 마일리지·후기 | 본인 |
| `get_my_mileage` | `month?`(YYYY-MM, 기본 당월) | 내 그 달 목표·달성 마일리지·달성 여부·남은 양 | 본인 |
| `list_mileage_multipliers` | `active_only?` | 배율 이벤트 목록 — 고를 수 있는 배율 이름 확인 | 본인 |
| `log_my_activity` | `act_dt`, `sport`, `distance_km`, `elevation_m?`, `review?`, `multipliers?` | 활동 1건 등록 | 본인 |
| `log_my_activities` | `activities[]` (최대 20건) | 몰아서 등록 — 한 건이라도 걸리면 아무것도 저장 안 함 | 본인 |
| `update_my_activity` | `act_id` + 수정값 | 오타 정정 | 본인 |
| `delete_my_activity` | `act_id` | 삭제 | 본인 |

- **마일리지는 서버가 계산합니다.**
- **배율은 자동으로 붙지 않습니다.** 배율마다 성립 조건(모임 참석 여부·벙주/참석자·LSD 인원수 등)이
  다른데 서버는 그걸 알 수 없어서, **해당되는 것만 `multipliers`에 이름으로 골라 넣습니다** —
  앱 폼의 체크박스와 같습니다(안 적으면 배율 없이 계산). 이름은 `list_mileage_multipliers`가
  알려주고, 그날 유효하지 않은 이름은 조용히 빠지지 않고 **거부되며 고를 수 있는 목록을 답에
  실어 줍니다**.
- **수정은 안 준 항목을 건드리지 않습니다**(PATCH). `update_my_activity`는 `act_id` 말고
  **전부 선택**이라 고치려는 것만 보내면 되고, 안 준 항목은 **기존 값이 그대로 남습니다** —
  거리 오타만 고치러 온 호출에서 후기·고도가 조용히 날아가지 않게. 지우려면 명시합니다:
  `review=null` / `elevation_m=0` / `multipliers=[]`.
- ⚠️ **사진은 못 붙입니다.** 파일이 MCP의 JSON 경계를 못 넘습니다. 사진이 마일리지런 기록을
  기강이야기(깅스타그램)에 세우는 조건이라, **MCP로 넣은 기록은 전광판에 뜨지 않습니다** —
  수치·후기는 정상 저장됩니다. 사진까지 올리려면 앱(프로젝트탭)을 쓰세요.
- 앱과 **같은 규칙**이 그대로 걸립니다: 승인된 참가자만, 미래 날짜 불가, 2개월 이전 불가,
  전월 기록은 매월 3일까지. 등록 후 다음 달 목표까지 자동 재계산됩니다.
- 참가 승인·배율 생성·이벤트 관리처럼 **남의 돈과 판이 걸린 쓰기는 없습니다.**

예시 질문:
- "7월 12일 기록 뭐였지?" / "이번 달 내 기록 다 보여줘"
- "8월 12일 러닝 12km 고도 80 넣어줘" / "오늘 정기런 갔으니까 정기런 배율 붙여서 넣어줘"
- "지난주 러닝 세 개 한꺼번에 넣어줘"
- "이번 달 목표까지 얼마 남았어?"
- "아까 넣은 거 12km 아니라 12.4km야"
- "지금 걸려 있는 배율 뭐 있어?"

### 하이록스 도구 (#349)

기강의 전당 하이록스 판과 **같은 계산**으로 순위를 보고, 하이록스 **대회 기록**을 넣습니다
(연습 기록은 받지 않습니다 — 전당이 대회 기록의 판이라서).

| 도구 | 입력 | 하는 일 | 권한 |
|------|------|---------|------|
| `list_hyrox_rankings` | `division?`(`OPEN`·`DOUBLES`), `gender?`(`male`·`female`) | 부문별 순위(사람당 가장 빠른 대회 기록 1건) + 입력된 스테이션 기록 | 멤버 |
| `list_hyrox_competitions` | `query?`, `from?`·`to?`(YYYY-MM-DD) | 하이록스 대회 목록(최근 시작일부터 최대 50건) — 등록할 `comp_id` 고르기용 | 멤버 |
| `log_hyrox_record` | `comp_id`, `division`(`OPEN`·`DOUBLES`·`RELAY`), `total_time`, `splits?`, `race_dt?`, `member_id?`, `dry_run?` | 하이록스 대회 기록 1건 등록 | 본인 (**`member_id` 로 남의 기록은 admin**) |

- **부문**: 오픈은 남녀 판이 갈리고(`men`/`women`), 더블스는 한 줄(`entries`)입니다.
  **릴레이는 저장만 되고 순위엔 서지 않습니다**(4인 팀 기록이라 개인 순위가 아닙니다).
  **프로 부문은 없습니다**(#671 — 크루에 프로 참가자가 없어 싱글은 전부 `OPEN`). `PRO` 를 넣으면 거부합니다.
- **시간**: `total_time` 은 `H:MM:SS`(예: `1:12:34`), `splits` 는 스테이션 코드별 `M:SS` 입니다 —
  `SKIERG`·`SLED_PUSH`·`SLED_PULL`·`BURPEE`·`ROW`·`FARMERS_CARRY`·`LUNGE`·`WALL_BALL`. 모르는 칸은 빼면 됩니다.
  스테이션 합이 총시간보다 길면 단위를 헷갈린 것으로 보고 거부합니다.
- **먼저 `dry_run: true` 로 불러 보세요.** 기록증 사진·메시지에서 숫자를 뽑았다면 해석된 값을 사람이 확인한 뒤 저장하세요.
- **대회는 만들지 않습니다.** 찾는 대회가 없으면 앱에서 대회를 먼저 등록하세요(대회는 크루 공용 데이터입니다).
  `race_dt` 는 여러 날짜 대회에서 뛴 날을 고를 때만 주고, 기본은 대회 시작일입니다. 아직 안 열린 대회는 거부합니다.
- **남의 기록은 admin 만** — 앱의 관리자 > 기록 관리 「대신 등록」과 같은 범위이고, 대상은 우리 팀 활동 중 회원만입니다.
  저장은 앱과 **같은 코어**(`lib/race-record.ts`)를 타서 포인트 적립·칭호 평가·전당 갱신이 앱에서 넣은 것과 똑같이 따라옵니다.
  넣은 건 감사 로그(`mcp_audit_log`)에 한 줄 남습니다.
- 수정·삭제 도구는 없습니다 — 잘못 넣었으면 앱 프로필탭(내 기록)이나 관리자 기록 관리에서 고치세요.

예시 질문:
- "하이록스 오픈 여자 순위 보여줘" / "하이록스 1등들 스테이션 기록 비교해줘"
- "HYROX 서울 대회 오픈 1:12:34 내 기록으로 넣어줘. 스키에르그 4:15, 월볼 6:01. 저장 전에 먼저 보여줘"
- (admin) "홍길동 하이록스 더블스 기록 1:05:20으로 대신 넣어줘"

> 러닝 프로필·모임 설명은 **뉴비 ↔ 모임 매칭**을 위한 것입니다. `list_recent_members`(최근 가입자=뉴비 + 레벨·위치·목적)와 `list_today_gatherings`(모임 난이도 설명)를 함께 쓰면 AI가 적절한 모임을 추천할 수 있습니다.

예시 질문:
- "오늘 일정 몇 명 와?"
- "최근에 가입한 사람 누구야?" / "방금 가입한 뉴비 레벨·사는 곳 보여줘"
- "요즘 모임 안 나오는 사람 순으로 보여줘. 그 중 오래 안 온 2명만 추천해줘"
- "이 뉴비한테 이번 주 모임 중 레벨 맞는 거 추천해줘"
- (admin) "홍길동한테 '이번 주 벙 잊지 마세요' 알림 보내줘"
- (admin) "이번 주 정기런 장소가 잠수교로 바뀌었다고 단톡방에 공지해줘. 보내기 전에 문구 먼저 보여줘"
- (admin) "8월 29일 아침 7시 잠수교 정기런 벙 올려줘. 최대 20명"
- (admin) (카톡 공지 원문을 붙여넣고) "이거 벙으로 등록해줘. 저장 전에 날짜 맞는지 먼저 보여줘"
- (대회 접수 공지를 붙여넣고) "11월 20일 오전 10시 서울마라톤 접수 오픈, 소식으로 올려줘. 저장 전에 날짜 먼저 보여줘"

> **연락처·이메일 정보는 어떤 도구도 반환하지 않습니다.** (가까운 역은 크루 매칭용으로 이미 프로필에 공개되는 값)
> **계좌는 환급계좌 도구 두 개(`get_member_bank_account`·`list_dues_project_bank_accounts`)만 예외입니다**(#791, 대표님 지시) —
> admin 전용이고, 부를 때마다 `mem_bank_view_log` 에 누가·언제·누구의 계좌를·MCP 경로로 봤는지 **먼저** 남기며, 기록에 실패하면
> 계좌를 주지 않습니다. 다른 도구(`get_member_profile` 등)는 여전히 계좌를 반환하지 않습니다(M-03 — 설계 문서 §3.3).

### 권한 경계 — "앱에서 보이는 만큼만"

토큰은 **가입 완료 멤버 누구나** 발급할 수 있으므로, MCP 가 앱보다 넓은 창구가 되면 안 됩니다.
기준은 하나입니다 — **앱에서 관리자에게만 보이는 데이터는 MCP 에서도 admin 에게만.**

| 대상 | 왜 admin 인가 |
|------|---------------|
| `list_members_attendance` (도구째) | 같은 통계가 앱엔 관리자 전용 화면(`admin/members` 참여 현황)에만 있습니다 |
| `get_member_profile` 의 **생년월일·성별** (필드만) | 공개 프로필 카드(`get_public_member_card`)에 없는 값이고, 앱에선 관리자 화면·본인 프로필 수정에만 보입니다 |
| `get_member_profile`·`list_recent_members` 의 **시작 정보**(`start_info` — 경력·주간 거리·자기신고 기록) (필드만) | 앱에선 본인 프로필 수정에서만 보이고 남에게는 안 보입니다(화면에 "운영진이 참고하는 정보"로 안내). 비-admin 은 칸·기록 테이블을 아예 조회하지 않고 키 자체가 없습니다 |
| `list_gathering_non_attendees` 의 **참석 횟수·마지막 참석시각** (필드만) | 위 `list_members_attendance` 와 **같은 통계**입니다. 도구 하나만 막으면 옆 도구로 그대로 나갑니다 |
| `send_push` (도구째) | 쓰기 — 되돌릴 수 없고 크루원에게 직접 나갑니다 |
| `send_kakao_notice` (도구째) | 쓰기 — 되돌릴 수 없고 단톡방 크루 전원에게 보입니다 |
| `mark_gathering_noshow`·`list_member_noshows` (도구째) | 참석을 빼는 쓰기와 회원별 노쇼 이력은 운영 판단용입니다(#759) |
| `cancel_gathering_attendance`·`add_gathering_attendance` (도구째) | 남의 참석을 빼고 넣는 쓰기 — 앱에서도 관리자 화면에만 있습니다(#782) |
| `list_gathering_attendance_history` (도구째) | 누가 언제 참석을 취소했는지는 노쇼 판단용 운영 정보입니다(#758) |
| `list_gatherings` (도구째) | 모임마다 참석자 id 가 실려 누가 어느 모임에 나왔는지가 통째로 나갑니다(#776) |
| `list_kakao_room_members` (도구째) | 단톡방 참여자 이름은 개인정보입니다(#749). 읽기 전용이라도 admin 에게만 |
| `create_gathering` (도구째) | 쓰기 — 만드는 순간 팀 전원에게 새 모임 알림이 나갑니다 |
| `create_competition` (도구째) | 쓰기 — 대회는 팀 공용 데이터라 마구 만들면 목록이 오염됩니다. 앱의 서버 액션보다 좁게 둡니다 |
| `register_competition` 의 **`member_id`·`member_name`**(남을 대신 신청만) | 앱에서 남의 참가 신청을 넣는 화면은 없고(관리자 화면은 목록·삭제), 본인 신청은 멤버 누구나 합니다 |
| 회비 도구 6종 `upload_dues_xlsx`·`list_dues_inbox`·`confirm_dues_txns`·`cancel_dues_txn`·`reclassify_dues_txn`·`get_dues_balances` (도구째) | 회비 거래·잔액은 앱에서도 관리자에게만 보이고, 확정은 개인 잔액을 바꿉니다. 회비 기능이 꺼진 팀(`feature.dues=false`)은 admin 이어도 거부 |
| 쿠폰 발급 `issue_coupons` (도구째) | 쿠폰 발급은 운영진 업무입니다(앱 「회비 > 쿠폰」과 같은 경계). `list_coupons` 는 admin 이 아니면 인자와 무관하게 **내 쿠폰만** 돌려줍니다 |
| `list_member_workouts` (도구째) | 회원이 intervals.icu 를 연결하며 「운영진은 날짜·종목·거리·시간·페이스 요약만 본다」에 동의한 범위입니다(연결 화면에 문구 명시). 일반 회원 도구엔 열지 않습니다 — 남의 운동 기록이라서 |
| `get_member_bank_account`·`list_dues_project_bank_accounts` (도구째) | 금융정보라 앱에서도 관리자 화면(회원 상세·회비 프로젝트)에서 「계좌 보기」를 눌렀을 때만 보입니다. 같은 코어·같은 조회 기록(경로만 `admin_ui`/`mcp`로 갈림)을 씁니다(#791) |
| `log_hyrox_record` 의 **`member_id`**(남의 기록 등록만) | 앱에서 남의 대회 기록을 넣는 건 관리자 「대신 등록」뿐입니다. 본인 기록은 멤버 누구나 넣습니다 |

`update_gathering` 은 admin 전용이 아니라 **작성자 또는 admin** 입니다(앱의 수정 권한과 같습니다).

`create_sch_post`(일정 소식 등록)는 **admin 전용이 아닙니다.** 앱에서 소식은 활성 멤버 누구나 올리고
(`createSchPost` 의 `withActive`), MCP 토큰도 활성 멤버만 통과하므로 같은 범위입니다 — 앱보다 넓지도
좁지도 않습니다. 팀은 토큰의 팀으로만 정해지고(인자로 `team_id` 를 넣어도 무시), 작성자는 토큰 주인입니다.

### 회비 도구(#702) — 화면 조작 없이 업로드·확정·정정

회비 > 처리 화면에서 하던 일(엑셀 올리기 → 확인필요 판단 → 확정 → 되돌리기)을 에이전트가 직접 합니다.
**판단(누구 입금인지·무슨 명목인지)은 에이전트와 운영진이 하고, 도구는 앱과 같은 규칙으로 안전하게 기록합니다.**
도메인 규칙은 앱 서버 액션과 같은 코어(`lib/dues/*-core.ts`)를 공유하므로 앱과 MCP 결과가 갈라지지 않습니다.

권장 흐름:

1. `upload_dues_xlsx` (`dry_run: true` → 요약 확인 → 실제 업로드) — 엑셀은 복호화된 파일을 base64 로, 또는 `rows` 로 거래 행을 직접.
2. `list_dues_inbox` — `autoDone`(자동 후보)·`needsReview`(사람이 분류)·`excluded`(출금·기타)로 나뉜 대기 목록.
3. `confirm_dues_txns` (`auto: true` 로 자동 후보 일괄, `items` 로 확인필요 건 개별) — **먼저 `dry_run: true`**.
4. 잘못 확정했으면 `cancel_dues_txn`(처리 대기로 복귀) 또는 `reclassify_dues_txn`(분류·회원·프로젝트 바로 변경).
5. `get_dues_balances` 로 예치/미납 현황 확인.

약속:

- **admin 전용 + 회비 기능이 켜진 팀만.** 앱의 회비 액션과 같은 경계입니다(회비를 안 쓰는 팀은 admin 토큰이어도 거부).
- **확인필요 건은 `txn_id` 와 `fee_item_cd` 를 명시해야만 확정됩니다.** `auto: true` 는 `auto_eligible` 건(이름이 한 회원에게 정확히 맞는 회비 입금)만 집습니다.
  금액이 진행 중 프로젝트(PB 클래스) 참가비와 같거나 월회비의 배수가 아니면 이름이 맞아도 자동에서 빠지고 확인필요가 됩니다(이유는 `amount_hint`). 앱 「처리」 화면과 같은 판정(`lib/dues/amount-hint.ts`)입니다.
- **분류**: 회비 `due`(`mem_id` 필수) · 프로젝트 `event_fee`(`project_id` 필수, `list_dues_inbox.projects` 의 모금 중 프로젝트) · 지출 `expense`(출금만, `project_id` 를 주면 그 프로젝트의 남은 돈에서 빠지고 안 주면 자유 회비 지출) · 운영자금 입출금 `opr_fund` · 공금 반환 `fund_return` · 예치금 환급 `dep_refund`(출금만) · 제외 `other`.
  운영자금·공금 반환은 회원 잔액에 들어가지 않고(현황에서 자유 회비와 따로 집계), 예치금 환급은 `mem_id` 필수이며 그 회원 잔액에서 빠집니다. 출금을 회비·프로젝트로, 입금을 지출·예치금 환급으로 확정할 수 없습니다. 회원 없이 회비로 확정하면 개인 잔액에 반영되지 않으므로 거부합니다.
- **중복 방지는 앱과 같습니다.** 같은 파일(해시)·같은 행 묶음을 두 번 올려도, 이미 적재된 거래(날짜·시각·금액·이름·입출금이 같은 거래)가 섞여 있어도 두 번 들어가지 않고 `skipped` 로 셉니다. 이미 마감된 회원의 과거 거래는 `skippedByCutoff`.
- **`dry_run`**(`upload_dues_xlsx`·`confirm_dues_txns`·`cancel_dues_txn`·`reclassify_dues_txn`): 같은 검증을 돌리되 아무것도 쓰지 않고 결과만 돌려줍니다.
- **검증 못 넘은 건은 `skipped` 에 사유와 함께** 남고 나머지는 진행합니다(`confirm_dues_txns`). 확정 중간에 실패하면 이번 호출의 확정은 전부 되돌립니다.
- **`remember_alias: true`**: 회비 + 회원 지정 건의 입금자명을 그 회원의 별칭으로 기억해 다음 업로드부터 자동 매칭합니다(확정 성공 뒤에만).
- **`reclassify_dues_txn`** 은 취소 가능 여부와 새 값을 둘 다 검증한 뒤에 씁니다. 재확정이 실패하면 원래 값으로 되돌려 확정해 둡니다. 원장 전환 이전 개시잔액에 녹은 거래는 취소·재분류할 수 없습니다.
- **로그·감사**: 쓰기는 `mcp_audit_log` 에 건수·거래 id 만 남깁니다. **입금자명·금액·메모는 감사행·서버 로그에 싣지 않습니다.** 다만 `list_dues_inbox`·`get_dues_balances` 응답에는 이름·금액이 들어 있으니 사용자에게 필요한 만큼만 보여 주세요. 계좌번호는 어디에도 없습니다.
- **재계산만 실패한 경우는 오류가 아니라 상태로 돌려줍니다**(이미 바뀐 것을 「안 됐다」로 오해해 재시도하지 않게). `confirm_dues_txns`·`cancel_dues_txn` 은 `status: "recalc_failed"` + `recalc_pending_mem_ids`(잔액이 낡은 회원), `reclassify_dues_txn` 은 `status` 가 `reclassified`·`reclassified_recalc_failed`·`restored`(새 값 확정 실패 → 원래 값으로 되돌려 확정함)·`left_pending`(원복도 실패 — 처리 대기에 남음, `list_dues_inbox` 로 확인) 중 하나이고 `detail` 에 한 줄 사유가 담깁니다. 이 경우에도 감사행에 거래 id 와 상태가 남습니다. 재계산은 리플레이라 다시 돌리면 복구됩니다.
- `mem_id` 는 **지정만** 합니다 — 안 주면 저장된 매칭을 유지하고, 매칭을 지우는 기능은 없습니다. 잘못된 `project_id`·`mem_id` 는 그 건만 `skipped` 로 빠지고 나머지는 진행합니다.


### 쿠폰 기록(#712) — 실물 쿠폰의 웹 장부

송년회에서 나눠 주는 실물 쿠폰을 잃어버려도 되게 회원별로 적어 둡니다. **장부일 뿐이라 금액 자동 차감·지원금 연동은 없습니다**(사용 처리는 사용일·메모만 남김, 앱 「회비 > 쿠폰」 화면).

- `issue_coupons`: `type` 은 `SINGLET`(싱글렛 할인권) · `COMP_SUPPORT`(대회 참가지원) · `PRJ_FEE`(프로젝트 참가비 할인) · `ETC`(기타). `text` 에 쿠폰 내용을 글로 적고, `amount`·`exp_dt` 는 비워도 됩니다(비우면 금액 없음·기한 없음). **먼저 `dry_run: true`**. 같은 내용을 두 번 보내면 두 장이 발급되므로 발급 뒤 `list_coupons` 로 확인하세요. 검증을 못 넘은 항목은 `skipped` 에 사유와 함께 남고 나머지는 진행합니다.
- `exp_dt` 는 **그 날까지 유효**(KST)입니다 — 만료일 당일은 `active`, 다음 날부터 `expired`.
- 감사행(`mcp_audit_log`)에는 건수·쿠폰 id 만 남기고 회원·내용·금액은 싣지 않습니다.
- 사용 처리·발급 취소는 MCP 도구 없이 앱 화면에서만 합니다.

### 모임 개설(`create_gathering`) — 쓰기 도구라 몇 가지 약속이 있습니다

- **일시는 한국시간 `YYYY-MM-DD HH:mm`.** `Z`나 `+09:00` 같은 시간대 표기를 붙이면 **거부**합니다.
  섞어 받으면 9시간이 조용히 밀린 채 저장돼(에러도 안 납니다) 벙이 엉뚱한 시각에 섭니다.
- **먼저 `dry_run: true` 로 불러 보세요.** 저장하지 않고 해석된 일시·장소만 돌려줍니다.
  카톡 공지 원문처럼 자연어에서 날짜를 뽑을 땐 이 단계로 사람이 눈으로 확인한 뒤 저장하는 게 안전합니다.
- **종료가 시작보다 앞서면 거부합니다.** 그런 모임은 달력 뷰에서 통째로 사라지면서 참가 신청은 계속 받습니다(#495).
- 만들면 **앱에서 만든 것과 똑같이** 작성자가 자동 참석되고 팀 전원에게 새 모임 알림이 나가며,
  카톡 단톡방에도 노티봇 공지가 같은 문구로 뜹니다(노티봇 발송 설정이 있는 환경만 — local·preview 는
  설정이 없어 `skipped` 로 넘어가고 공지가 안 나갑니다).
  응답에 `gthr_url`(상세 링크)·`stt_at_kst`(저장된 시각)·`notified_cnt`(실제 알림 인원)·
  `kakao_notice`(단톡방 공지 `sent` / `skipped` / `failed`)가 실립니다. `failed` 면 모임 공유 시트의
  「단톡방에 알림」으로 다시 보내세요.
- 수정은 `update_gathering`(아래), 삭제 도구는 없습니다 — 지우려면 `gthr_url` 로 들어가 웹에서 지우세요.

### 모임 수정(`update_gathering`)

- `gathering_id` + **바꿀 필드만** 줍니다(이름·일시·장소·정원·본문). 안 준 필드는 그대로이고, 종류·종목·승인제·참여조건은 웹에서 고칩니다.
  일시는 `create_gathering` 과 같은 KST `YYYY-MM-DD HH:mm`. `end_at`·`max_prt_cnt`·`desc_txt` 에 `null` 을 주면 비웁니다.
- **먼저 `dry_run: true`.** 저장하지 않고 `changes`(필드별 `before`/`after`, 일시는 KST)만 돌려줍니다.
- 응답은 `changed_fields`(실제로 달라진 필드)·`changes`·`notified_cnt`·`promoted_cnt`·`kakao_notice`·`audit_id`. 같은 값을 다시 주면 `changed_fields` 가 비고 아무것도 쓰지 않습니다.
- **권한: 모임 작성자 또는 admin.** 팀은 토큰의 팀으로만 정해져 다른 팀 모임은 "찾을 수 없음"입니다. 지난 모임은 앱처럼 admin 만 고칩니다.
- **알림은 기본으로 안 보냅니다**(앱은 항상 보냅니다). `notify: true` 일 때만 작성자를 뺀 참석자에게 `gthr_upd` 알림이 가고,
  일시·장소가 바뀌었으면 단톡방 변경 공지도 요청합니다(`kakao_notice`: `requested`/`skipped`/`failed`).
- 정원을 **늘리면** 앱처럼 대기자가 참석으로 올라갑니다(`promoted_cnt`). 승급 자체는 `notify` 와 무관하게 일어나고,
  승급 알림·빈 자리 알림만 `notify: true` 일 때 나갑니다.

### 노쇼 처리(`mark_gathering_noshow`) — 참석 빼기 + 사유

- 모임이 끝난 뒤 참석을 눌러 놓고 오지 않은 회원을 **참석에서 빼고 사유를 남깁니다.** 순서는
  ① `list_gathering_attendance_history` 로 시작 뒤 취소·미취소자 가리기 → ② `mark_gathering_noshow` `dry_run: true` →
  ③ 사용자 확인 뒤 `dry_run` 없이 실행. 사유(`reason`)는 필수입니다(예: "노쇼").
- 참석 행(`gthr_attd_rel`)이 지워지므로 **출석·PB클래스 집계는 빠진 참석을 세지 않습니다.** 처리자·시각·사유는
  취소 이력(`gthr_attd_hist.noshow_yn`)에 남고, `list_member_noshows` 가 회원별 횟수·내역을 돌려줍니다.
- 알림은 기본으로 안 보냅니다. `notify: true` 일 때만 이 취소로 생긴 대기열 승급·빈 자리 알림이 나가며, 노쇼 당사자에겐 안 갑니다.
- 앱 관리자 화면(모임 관리 → 참석자)의 「노쇼 처리」와 같은 코어(`lib/gathering/noshow.ts`)입니다.

### 운영진 참석 정정(`cancel_gathering_attendance`·`add_gathering_attendance`) — 노쇼 아님

- 기록과 현실이 다를 때(본인 요청으로 대신 빼기·현장에서 확인한 참석자 넣기) 쓰는 도구입니다(#782). 지난 모임 정정은
  보통 취소 1 + 추가 1 입니다. **노쇼로 남겨야 하면 `mark_gathering_noshow`** 를 쓰세요 — 이 취소는 노쇼 횟수에 안 잡힙니다.
- **`dry_run` 기본값이 `true`** 입니다(다른 쓰기 도구와 다름). 그대로 불러 대상·모임을 확인한 뒤 `dry_run: false` 로 실제 처리합니다.
- 취소는 관리자 화면의 참석 취소와 같은 코어(`lib/gathering/admin-attendance.ts`)라 취소 이력(`gthr_attd_hist`)에 actor=admin ·
  처리자 · 사유가 남고(`list_gathering_attendance_history` 의 `by=admin`), 승인제 모임은 신청 행까지 정리되며, 정원이 찬 모임이면
  본인 취소처럼 대기자가 올라갑니다. 참석 행이 지워지므로 출석·PB클래스 집계에서 빠집니다.
- 추가는 관리자 화면의 참석 추가와 같은 RPC(`admin_add_gthr_attendance`) — 정원·참여조건을 보지 않습니다(정원 초과면 `warnings`).
  참석 이력 테이블은 취소만 쌓으므로 **추가의 처리자·사유는 감사 기록(`mcp_audit_log`)** 에 남습니다.
- 알림은 기본으로 안 보냅니다. 취소에서 `notify_member: true` 면 당사자에게 「운영진이 참석을 취소했어요」(사유 포함, 모임 변경 알림 갈래),
  `notify: true` 면 대기열 승급·빈 자리 알림이 나갑니다.

### 일정 소식 등록(`create_sch_post`) — `create_gathering` 과 같은 약속

- **일시는 한국시간 `YYYY-MM-DD HH:mm`.** `Z`·`+09:00` 표기, 날짜만(`2026-11-20`), "다음 주 월요일"
  같은 자연어는 **거부**합니다(9시간 밀림 방지 — 모임 개설과 같은 파서를 씁니다).
- **먼저 `dry_run: true` 로 불러 보세요.** 저장하지 않고 해석된 일시·유형만 돌려줍니다.
- **종료가 시작보다 앞서면 거부합니다.** 같은 시각은 받습니다(“접수 오픈 10:00”처럼 한 시점짜리 소식).
- 만들면 **앱에서 올린 것과 똑같이**(같은 저장·알림 코어 `lib/sch-post.ts`) 작성자를 뺀 팀 전원에게
  새 정보 알림이 나갑니다. 단톡방 노티봇 공지는 없습니다 — 앱의 소식 등록에도 없습니다.
  응답에 `sch_post_id`·`sch_post_url`(일정 탭 상세 링크)·`evt_stt_at_kst`/`evt_end_at_kst`(저장된 일시)·
  `crt_at_kst`(저장 시각)·`notified_cnt`(실제 알림 인원)가 실립니다.
- 수정·삭제 도구는 없습니다 — 잘못 올렸으면 `sch_post_url` 로 들어가 웹에서 고치거나 지우세요
  (앱 규칙대로 작성자 본인 또는 관리자만, 지난 일정은 관리자만).

### 단톡방 공지(`send_kakao_notice`) — 되돌릴 수 없는 쓰기라 약속이 있습니다

- **방은 고를 수 없습니다.** 서버 환경 설정(`KAKAO_ROOM_ID` → 없으면 `KAKAO_ROOM`)의 크루 단톡방으로만 갑니다 —
  인자로 방을 받으면 엉뚱한 방으로 새는 길이 생깁니다.
- **먼저 `dry_run: true` 로 불러 보세요.** 보내지 않고 보낼 방(`room`)·본문·태그와 `request_id` 를 돌려줍니다.
  사람이 확인한 뒤 **그 `request_id` 를 그대로 넣어** 실제로 보내면, 같은 공지를 두 번 부르더라도 허브가 두 번 보내지 않습니다.
  `will_send: false`(=`room: null`)면 이 환경엔 노티봇이 없어 실제로 불러도 안 나갑니다.
- **`request_id` 를 안 주면 서버가 만들어 응답에 싣습니다.** 같은 값으로 다시 부르면 허브가 중복 발송을 막고,
  응답은 `status: "duplicate"` 로 옵니다 — 단톡방엔 앞선 한 건만 있고, 실패가 아니니 다시 보낼 일도 없습니다.
  발송 이력에도 「중복(허브가 막음)」으로 남아 성공·실패 어느 쪽으로도 세지 않습니다.
- **서버는 재시도하지 않습니다**(중복이 유실보다 나쁩니다). 응답 `status` 는
  `sent`(허브 접수 — 카톡 전달 확인은 아님) / `duplicate`(같은 `request_id` 가 이미 접수돼 새로 안 보냄) /
  `skipped`(노티봇 발송 설정이 없는 환경) / `failed` 이고,
  `failed` 면 `failure`(`name`·`code`·`http_status`·`message`·`retryable`)가 실립니다.
- **태그(`mentions`)** 는 이름 목록입니다. 본문의 `@이름` 자리가 태그가 되고, 없으면 맨 앞에 붙습니다.
  단톡방 참여자 한 명으로 정해지지 않는 이름이면 허브가 보내지 않고 `failed`(`mention_name_unknown` / `mention_name_ambiguous`)로 돌아옵니다.
- 보낸 건은 성공·실패 모두 **어드민 「카카오 발송 이력」(`/admin/kakao`)에 출처 `MCP 공지`** 로 남고, 보낸 사람이 기록됩니다.
  감사 로그(`mcp_audit_log`)에도 한 줄 남습니다(이력의 출처 id = 감사행 id).

`get_member_profile`·`list_gathering_non_attendees` 를 **통째로** 막지 않는 이유:
**뉴비↔모임 매칭**(러닝 프로필 조회)이 이 MCP 의 주 용도이고, "이 벙에 누가 안 왔나"는 앱에서 참석자 목록이
공개라 뒤집으면 나오는 사실입니다. 막아야 하는 건 앱이 공개하지 않는 필드뿐입니다.

> 미참석자 목록은 비-admin 에게 **이름순**으로 나갑니다. 참석 순으로 늘어놓으면 숫자를 지워도
> **줄 순서가 곧 "누가 더 오래 안 나왔나"** 라서, 가린 척이 됩니다.

---

## 5. 배포 시 주의 (개발자)

- 이 기능은 DB 테이블 2개를 추가합니다:
  - `supabase/migrations/20260724150000_mcp_token_rel.sql` (개인 토큰)
  - `supabase/migrations/20260724180000_mcp_audit_log.sql` (발송 감사)
- 단톡방 공지(`send_kakao_notice`)의 중복 표시는 발송 이력 상태값을 하나 넓힙니다(데이터 변경 없음):
  - `supabase/migrations/20261107100000_kakao_send_hist_status_duplicate.sql` (CHECK 에 `duplicate` 추가, NOT VALID)
  - `supabase/migrations/20261107100100_kakao_send_hist_status_duplicate_validate.sql` (제약 검증)
  - **dev·prod Supabase 에 릴리스 전 선적용**하세요. 앱이 먼저 나가면 중복 응답의 이력 행이 제약에 걸려 안 남습니다
    (발송·MCP 응답은 영향 없음 — 이력 기록 실패는 로그만 남깁니다).
- 하이록스 도구(#349)는 공통코드·컬럼·랭킹 함수를 더합니다: `supabase/migrations/20261108100000_hyrox_ranking.sql`.
  **dev·prod 에 릴리스 전 선적용**하세요. 미적용이면 하이록스 도구가 실패하고(다른 도구는 영향 없음), 전당 하이록스 판은 빈 채로 섭니다.
- **각 환경의 Supabase에 이 마이그레이션이 선적용돼야** 인증·발송이 동작합니다. 미적용 시 인증이 전부 401로 실패합니다(모임 취소 릴리스 전례와 동일 함정). 특히 **prod 릴리스 시 선적용 필수.**
- 두 테이블 모두 RLS on + 정책 0개 = **service_role 전용**입니다.

---

## 6. 트러블슈팅

| 증상 | 원인·조치 |
|------|-----------|
| `401` / 연결 실패 | 토큰 오타·만료·폐기, 또는 비활성 멤버. `/mcp-tokens`에서 새 토큰 발급. |
| `Connected` 안 뜸 | URL 확인(`/api/mcp/mcp`), 등록 후 **세션 재시작**. 해당 환경 배포·마이그레이션 상태 확인. |
| `send_push`가 거부됨 | owner/admin 역할만 발송 가능. 조회는 가능. |
| `send_kakao_notice`가 거부됨 | 단톡방 공지는 owner/admin 전용입니다(`dry_run` 도). |
| `send_kakao_notice`가 `skipped` | 이 환경엔 노티봇 발송 설정(허브 주소·API 키·방)이 없습니다. 설정이 없는 환경은 안 나갑니다(안전장치). |
| `send_kakao_notice`가 `duplicate` | 같은 `request_id` 를 허브가 이미 받아 둬서 새로 보내지 않았습니다 — 단톡방엔 앞선 한 건만 있습니다. 정상입니다. 정말 한 번 더 보내야 하면 **새** `request_id` 로 부르세요(그러면 두 번째 공지가 실제로 나갑니다). |
| 같은 `request_id` 재호출인데 `sent` 로 두 번 남음 | 이 기능 전(#631 이전)에 쌓인 이력이거나, 허브가 그 응답에 `duplicate` 를 싣지 않은 경우입니다. 단톡방에 실제로 몇 건 갔는지는 허브 발송 이력에서 확인하세요. |
| `send_kakao_notice`가 `failed` | `failure.code` 를 보세요. `mention_name_unknown`·`mention_name_ambiguous` 는 태그 이름을 고쳐 **새로** 보내고, `retryable: true`(타임아웃·네트워크·429·5xx)면 **같은 `request_id`** 로 다시 부르거나 `/admin/kakao` 의 「다시 보내기」를 쓰세요. 새 `request_id` 로 보내면 이미 접수됐던 건이 한 번 더 나갈 수 있습니다. `idempotency_conflict` 는 이미 접수된 건입니다 — 다시 보내지 마세요. |
| 어드민 「다시 보내기」로 보낸 공지에 태그가 빠짐 | 발송 이력은 본문만 저장하고 태그 목록은 저장하지 않아, 다시 보내기는 태그 없이 `@이름` 글자로 나갑니다. 태그가 중요하면 「다시 보내기」 대신 MCP 에서 같은 `request_id`·`mentions` 로 다시 부르세요. |
| `list_kakao_room_members`가 거부됨 | 단톡방 참여자 대조는 owner/admin 전용입니다. |
| `list_kakao_room_members`가 `skipped` | 이 환경엔 노티봇 설정(허브 주소·API 키)이나 이 팀의 단톡방 설정이 없습니다. |
| `list_kakao_room_members`가 `failed` | `failure.code` 를 보세요. 권한 오류(401/403 계열)면 노티봇 API 키에 `rooms:read` 스코프가 없는 것입니다 — 허브 콘솔에서 사람이 받아야 합니다. `RoomUnresolved` 는 팀 설정 `kakao.room_id` 가 이름이라 방을 하나로 못 고른 것 — 방 고정 ID 로 바꾸세요. |
| `list_kakao_room_members` 에 `incomplete: true` | 허브가 아는 인원(`known`)이 카톡 전체 인원(`total`)보다 적습니다. 오픈채팅은 말하거나 태그된 적 없는 사람을 허브가 모를 수 있어 `not_in_room` 은 확정이 아닙니다. `synced_at` 이 오래됐으면 허브 동기화를 기다리세요. |
| `list_kakao_room_members` 에서 같은 사람이 `not_in_room` 과 `room_only` 에 둘 다 나옴 | 카톡 표시 이름과 사이트 실명이 달라 이름으로 못 맞춘 것입니다. 숨기지 않고 양쪽에 보여 주니 사람이 짝지어 주세요. 동명이인은 `ambiguous` 로 빠집니다. |
| `create_gathering`이 일시를 거부함 | 한국시간 `YYYY-MM-DD HH:mm` 로 주세요. `Z`·`+09:00` 표기와 "내일 아침" 같은 자연어는 받지 않습니다. |
| 모임을 잘못 만들었음 | 응답의 `gthr_url` 로 들어가 웹에서 수정·취소하세요(MCP엔 수정·삭제 도구가 없습니다). 이미 나간 알림은 되돌릴 수 없습니다. |
| `create_sch_post`가 일시를 거부함 | 한국시간 `YYYY-MM-DD HH:mm` 로 주세요. `Z`·`+09:00`·날짜만·자연어는 받지 않습니다. 종료가 시작보다 앞서도 거부됩니다. |
| `create_sch_post`가 유형을 거부함 | `post_type` 은 `race_entry`(대회 접수)·`sale`(판매)·`session`(세션)·`general`(일반) 중 하나입니다. |
| 소식을 잘못 올렸음 | 응답의 `sch_post_url` 로 들어가 웹에서 수정·삭제하세요(작성자 본인·관리자만). 이미 나간 알림은 되돌릴 수 없습니다. |
| 마일리지 기록이 "승인된 참가 정보가 없다"고 거부됨 | 프로젝트탭에서 참가 신청 후 운영진 승인을 받아야 합니다. |
| MCP로 넣은 기록이 기강이야기에 안 보임 | 정상입니다 — 사진이 있어야 그 지면에 섭니다. MCP는 사진을 못 붙입니다. 앱에서 사진을 추가하면 올라옵니다. |
| 사진이 붙은 기록이 삭제되지 않음 | 앱(프로젝트탭)에서 지워 주세요. 사진 파일까지 함께 정리해야 합니다. |
| `list_members_attendance`가 거부됨 | 참석 현황은 owner/admin 전용입니다(§4 권한 경계). 특정 모임 미참석자 **명단**은 멤버도 조회할 수 있습니다(참석 횟수는 빠집니다). |
| 미참석자 목록에 참석 횟수가 안 나옴 | 그 두 칸은 owner/admin 응답에만 실립니다. 멤버에게는 이름순 명단만 나갑니다. |
| 프로필에 생일·성별이 안 나옴 | 두 필드는 owner/admin 응답에만 실립니다. 나머지 프로필·러닝 프로필은 멤버도 그대로 받습니다. |
| 특정 멤버가 발송에서 빠짐 | 타 팀·비활성·미존재이거나 알림 수신거부. 발송은 우리 팀 활성 멤버로만 나갑니다. |
| `log_hyrox_record`가 "하이록스 대회가 아닙니다" | `comp_id` 가 다른 종목 대회입니다. `list_hyrox_competitions` 로 확인하세요. 목록에 없으면 앱에서 대회를 먼저 등록해야 합니다. |
| 하이록스 도구가 "요청을 처리하지 못했습니다" | 그 환경 DB 에 하이록스 마이그레이션(`20261108100000_hyrox_ranking.sql`)이 아직 안 들어갔을 수 있습니다(§5). |
| `create_competition` 이 거부됨 | 대회 추가는 owner/admin 전용입니다(`dry_run` 도). 입력 오류면 메시지의 필드(날짜 형식·종목 코드·코스·URL)를 고치세요. |
| `create_competition` 이 `exists` 를 돌려줌 | 같은 이름·시작일 대회가 이미 있어 만들지 않았습니다. 정상입니다 — 돌려준 `comp_id` 를 쓰세요. 이름·날짜가 다른 대회라면 둘 중 하나를 바꿔 다시 부르세요. |
| `register_competition` 이 `ambiguous_member` | 같은 이름의 활동 회원이 여럿입니다. 아무도 등록하지 않았습니다 — `candidates` 의 `member_id` 로 다시 부르세요. |
| `register_competition` 이 `already_registered` | 이미 그 대회에 신청돼 있습니다(바꾸지 않음). 참여 방식·종목은 앱 대회 상세에서 수정하세요. |
| 토큰을 잃어버림 | 다시 볼 수 없습니다. 기존 토큰 폐기 후 새로 발급하세요. |

---

## 7. 도구 추가·변경 절차 (개발자)

**앱에 기능을 추가·변경하면 이 MCP 도구도 같은 PR에서 추가·변경합니다.** 안 넣을 거면 PR 템플릿
「운영 MCP 반영」에 이유를 적습니다([ADR-0006](../../../docs/decisions/0006-ops-mcp-with-feature.md)).

1. **도메인 로직은 `lib/` 코어로 뺀다.** `app/actions/**` 서버 액션은 Supabase 세션 쿠키에 묶여 있어
   MCP(`Authorization: Bearer <PAT>`)에서 그대로 부를 수 없습니다. 클라이언트를 주입받는 함수로 빼서
   액션·MCP가 공유합니다(예: `lib/mileage-run.ts`, `lib/mcp/create-gathering.ts`).
2. **입력 검증은 앱과 같은 스키마**(`lib/validations/*`)를 씁니다.
3. **`app/api/mcp/[transport]/route.ts`에 `server.registerTool`로 등록**합니다. 신원·팀은 인자가 아니라
   토큰 컨텍스트(`OperatorContext` — `ctx.mem_id`·`ctx.team_id`·`ctx.is_admin`)에서 옵니다.
   권한은 앱과 같게 두고(§4 권한 경계), admin 판정은 핸들러가 아니라 쿼리·발송 함수 안에 둡니다.
4. **앱 쓰기 경로가 하는 부수효과(캐시 무효화·알림 등)를 MCP 경로에서도 맞춥니다.** 액션의
   `revalidateTag`·`revalidatePath` 등은 각 경로가 따로 맡습니다.
5. **annotations 를 단다**(#777) — 등록 설정에 `annotations: READ_ONLY | WRITE_ADDITIVE | WRITE_DESTRUCTIVE`
   (`lib/mcp/tool-annotations.ts`, 구분은 §4 읽기/쓰기 표시). 빠뜨리거나 이름 접두사(`list_`·`get_` = 읽기,
   `send_`·`create_`·… = 쓰기)와 어긋나면 `__tests__/tool-annotations.test.ts` 가 실패합니다. 새 접두사면 그 테스트에 넣습니다.
6. **테스트**를 `app/api/mcp/__tests__/`에 추가합니다.
7. **이 문서 §4 도구 표**에 한 줄 더하고(쓰기면 §4 읽기/쓰기 표시 표에도), 쓰기 도구라면 약속(§4 아래 절)과 §6 트러블슈팅도 갱신합니다.

문의: 운영/개발 담당(테크리드).
