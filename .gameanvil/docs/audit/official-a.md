# Splendor (Space Cowboys / Asmodee, 2014 기본판) — 공식 카드 데이터 외부 수집 감사

수집일: 2026-07-30 · 수집자: official-a (외부 소스 전용, 프로젝트 코드 미참조)

> **방법론**: 5개의 독립 소스를 기계적으로 파싱해 정규형 `(tier, bonus, prestige, cost_white, cost_blue, cost_green, cost_red, cost_black)` 로 변환한 뒤 다중집합(multiset) 비교로 교차검증했다.
> 기억에 의존한 재구성은 없다. 파싱 스크립트: `/tmp/normalize.py`, `/tmp/gen2.py` (일회성).
> 색 표기는 **white(diamond) / blue(sapphire) / green(emerald) / red(ruby) / black(onyx)** 로 통일했다.

## 소스 목록

| ID | 소스 | URL | 형태 | 신뢰도 |
|---|---|---|---|---|
| **R** | 공식 영문 룰북 PDF (JD Éditions – SPACE Cowboys, © 2014), 4p | `https://cdn.1j1ju.com/medias/7f/91/ba-splendor-rulebook.pdf` (1jour-1jeu 미러) | PDF 텍스트 추출 성공 | **1차 소스 / 최상**. 구성물·세팅·귀족 규칙의 최종 권위. 단 90장 카드 목록은 미수록 |
| **S1** | "Splendor cards list" 커뮤니티 Google Sheet (BGG 검색 경유) | `https://docs.google.com/spreadsheets/d/15ghp8rJ_vdVgxZIVJGawAYQXRMZSVHJYpZRfQUplAhE/htmlview` (CSV export) | 사람이 실물 카드에서 전사, 일러스트명 포함 | 높음. 코드 구현체와 계보가 다른 **독립 전사본** |
| **S2** | `cestpasphoto/alpha-zero-general` → `splendor/SplendorLogic.py` | `https://raw.githubusercontent.com/cestpasphoto/alpha-zero-general/master/splendor/SplendorLogic.py` | 하드코딩 배열 (카드 90 + 귀족 10) | 높음. AlphaZero 학습에 쓰여 오류가 있으면 드러남 |
| **S3** | `seal256/splendor` → `pysplendor/splendor.py` | `https://raw.githubusercontent.com/seal256/splendor/master/pysplendor/splendor.py` | 문자열 인코딩 (`[k0\|r1g1b1w1]`) | 높음. MCTS+정책망 구현 |
| **S4** | `bouk/splendimax` → `src/card.rs`, `src/noble.rs` | `https://raw.githubusercontent.com/bouk/splendimax/master/src/card.rs` | Rust `create_card(...)` 리터럴 | 카드는 높음 / **귀족은 결함(9장)** |
| **S5** | `filipmlynarski/splendor-ai` → `environment/cards.csv`, `nobles.csv` | `https://raw.githubusercontent.com/filipmlynarski/splendor-ai/master/environment/cards.csv` | CSV | 중간. 카드 2장 오류 확인 (아래 D1) |
| **R2** | UltraBoardGames "Splendor Official Rules" | `https://www.ultraboardgames.com/splendor/game-rules.php` | HTML | 중간(공식 룰북 재수록). **R** 의 구성물·세팅 수치와 완전 일치 → R 검증용 |
| **R3** | RulesPal Splendor rulebook | `https://www.rulespal.com/splendor/rulebook` | HTML | 중간(공식 룰북 재수록). 구성물·세팅 수치 R 과 일치. 카드 목록 없음 명시 |

### 접근 실패 / 데이터 없음으로 확인된 소스

| 소스 | 결과 |
|---|---|
| `spacecowboys-games.com/game/splendor/` (공식 사이트) | **HTTP 403** (WebFetch 차단). 공식 배포 PDF 직링크 획득 실패 → 1jour-1jeu 미러로 대체 |
| `spacecowboys.fr/img/games/splendor/.../Splendor_Rules_US.pdf` (추정 경로) | **HTTP 404** |
| BGG 파일페이지 `Full Splendor Card List w/Pics` (filepage/136731) | **HTTP 403** (Cloudflare/로그인). 제목상 **이미지(pics) 기반**이며 텍스트 데이터 없음으로 추정 — 미확인 |
| BGG 스레드 `List of ALL Noble and City Tiles` (thread/3352360) | **HTTP 403** |
| Board Games Wiki (Fandom) `Splendor/Development_cards` | 브라우저 fetch는 **Cloudflare 챌린지**. MediaWiki API 로 위키텍스트 획득 성공했으나 **본문이 산문 설명뿐, 카드 표가 전혀 없음** (실측 확인) |
| Board Games Wiki (Fandom) `Splendor/Noble_tiles` | 동일. API 로 획득했으나 **귀족 목록 표 없음** (산문만) |
| HobbyLark "Who Are the Nobles in Splendor" | **HTTP 403** |
| Scribd 상의 카드 리스트 PDF 3건 | 로그인 벽 / 이미지 스캔 추정, 미시도·미확인 |
| GitHub Code Search API | 조사 중 **rate limit 초과(403)**. 이후 `raw.githubusercontent.com` 직접 fetch 로 우회 |

---

## 개발 카드 (90장)

`source` 열은 해당 행을 실제로 확인한 소스 ID 목록. `⚠D1` 은 아래 불일치 D1 해당 행.

| tier | bonus | prestige | cost_white | cost_blue | cost_green | cost_red | cost_black | source |
|---|---|---|---|---|---|---|---|---|
| 1 | white | 0 | 0 | 0 | 0 | 2 | 1 | S1,S2,S3,S4,S5 |
| 1 | white | 0 | 0 | 1 | 1 | 1 | 1 | S1,S2,S3,S4,S5 |
| 1 | white | 0 | 0 | 1 | 2 | 1 | 1 | S1,S2,S3,S4,S5 |
| 1 | white | 0 | 0 | 2 | 0 | 0 | 2 | S1,S2,S3,S4,S5 |
| 1 | white | 0 | 0 | 2 | 2 | 0 | 1 | S1,S2,S3,S4,S5 |
| 1 | white | 0 | 0 | 3 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 1 | white | 0 | 3 | 1 | 0 | 0 | 1 | S1,S2,S3,S4,S5 |
| 1 | blue | 0 | 0 | 0 | 0 | 0 | 3 | S1,S2,S3,S4,S5 |
| 1 | blue | 0 | 0 | 0 | 2 | 0 | 2 | S1,S2,S3,S4,S5 |
| 1 | blue | 0 | 0 | 1 | 3 | 1 | 0 | S1,S2,S3,S4,S5 |
| 1 | blue | 0 | 1 | 0 | 0 | 0 | 2 | S1,S2,S3,S4,S5 |
| 1 | blue | 0 | 1 | 0 | 1 | 1 | 1 | S1,S2,S3,S4,S5 |
| 1 | blue | 0 | 1 | 0 | 1 | 2 | 1 | S1,S2,S3,S4,S5 |
| 1 | blue | 0 | 1 | 0 | 2 | 2 | 0 | S1,S2,S3,S4,S5 |
| 1 | green | 0 | 0 | 0 | 0 | 3 | 0 | S1,S2,S3,S4,S5 |
| 1 | green | 0 | 0 | 1 | 0 | 2 | 2 | S1,S2,S3,S4,S5 |
| 1 | green | 0 | 0 | 2 | 0 | 2 | 0 | S1,S2,S3,S4,S5 |
| 1 | green | 0 | 1 | 1 | 0 | 1 | 1 | S1,S2,S3,S4,S5 |
| 1 | green | 0 | 1 | 1 | 0 | 1 | 2 | S1,S2,S3,S4,S5 |
| 1 | green | 0 | 1 | 3 | 1 | 0 | 0 | S1,S2,S3,S4,S5 |
| 1 | green | 0 | 2 | 1 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 1 | red | 0 | 0 | 2 | 1 | 0 | 0 | S1,S2,S3,S4,S5 |
| 1 | red | 0 | 1 | 0 | 0 | 1 | 3 | S1,S2,S3,S4,S5 |
| 1 | red | 0 | 1 | 1 | 1 | 0 | 1 | S1,S2,S3,S4,S5 |
| 1 | red | 0 | 2 | 0 | 0 | 2 | 0 | S1,S2,S3,S4,S5 |
| 1 | red | 0 | 2 | 0 | 1 | 0 | 2 | S1,S2,S3,S4,S5 |
| 1 | red | 0 | 2 | 1 | 1 | 0 | 1 | S1,S2,S3,S4,S5 |
| 1 | red | 0 | 3 | 0 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 1 | black | 0 | 0 | 0 | 1 | 3 | 1 | S1,S2,S3,S4,S5 |
| 1 | black | 0 | 0 | 0 | 2 | 1 | 0 | S1,S2,S3,S4,S5 |
| 1 | black | 0 | 0 | 0 | 3 | 0 | 0 | S1,S2,S3,S4,S5 |
| 1 | black | 0 | 1 | 1 | 1 | 1 | 0 | S1,S2,S3,S4,S5 |
| 1 | black | 0 | 1 | 2 | 1 | 1 | 0 | S1,S2,S3,S4,S5 |
| 1 | black | 0 | 2 | 0 | 2 | 0 | 0 | S1,S2,S3,S4,S5 |
| 1 | black | 0 | 2 | 2 | 0 | 1 | 0 | S1,S2,S3,S4,S5 |
| 1 | white | 1 | 0 | 0 | 4 | 0 | 0 | S1,S2,S3,S4,S5 |
| 1 | blue | 1 | 0 | 0 | 0 | 4 | 0 | S1,S2,S3,S4,S5 |
| 1 | green | 1 | 0 | 0 | 0 | 0 | 4 | S1,S2,S3,S4,S5 |
| 1 | red | 1 | 4 | 0 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 1 | black | 1 | 0 | 4 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 2 | white | 1 | 0 | 0 | 3 | 2 | 2 | S1,S2,S3,S4,S5 |
| 2 | white | 1 | 2 | 3 | 0 | 3 | 0 | S1,S2,S3,S4,S5 |
| 2 | blue | 1 | 0 | 2 | 2 | 3 | 0 | S1,S2,S3,S4,S5 |
| 2 | blue | 1 | 0 | 2 | 3 | 0 | 3 | S1,S2,S3,S4,S5 |
| 2 | green | 1 | 2 | 3 | 0 | 0 | 2 | S1,S2,S3,S4,S5 |
| 2 | green | 1 | 3 | 0 | 2 | 3 | 0 | S1,S2,S3,S4,S5 |
| 2 | red | 1 | 0 | 3 | 0 | 2 | 3 | S1,S2,S3,S4,S5 |
| 2 | red | 1 | 2 | 0 | 0 | 2 | 3 | S1,S2,S3,S4,S5 |
| 2 | black | 1 | 3 | 0 | 3 | 0 | 2 | S1,S2,S3,S4,S5 |
| 2 | black | 1 | 3 | 2 | 2 | 0 | 0 | S1,S2,S3,S4,S5 |
| 2 | white | 2 | 0 | 0 | 0 | 5 | 0 | S1,S2,S3,S4,S5 |
| 2 | white | 2 | 0 | 0 | 0 | 5 | 3 | S1,S2,S3,S4,S5 |
| 2 | white | 2 | 0 | 0 | 1 | 4 | 2 | S1,S2,S3,S4 ⚠D1 |
| 2 | blue | 2 | 0 | 5 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 2 | blue | 2 | 2 | 0 | 0 | 1 | 4 | S1,S2,S3,S4 ⚠D1 |
| 2 | blue | 2 | 5 | 3 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 2 | green | 2 | 0 | 0 | 5 | 0 | 0 | S1,S2,S3,S4,S5 |
| 2 | green | 2 | 0 | 5 | 3 | 0 | 0 | S1,S2,S3,S4,S5 |
| 2 | green | 2 | 4 | 2 | 0 | 0 | 1 | S1,S2,S3,S4,S5 |
| 2 | red | 2 | 0 | 0 | 0 | 0 | 5 | S1,S2,S3,S4,S5 |
| 2 | red | 2 | 1 | 4 | 2 | 0 | 0 | S1,S2,S3,S4,S5 |
| 2 | red | 2 | 3 | 0 | 0 | 0 | 5 | S1,S2,S3,S4,S5 |
| 2 | black | 2 | 0 | 0 | 5 | 3 | 0 | S1,S2,S3,S4,S5 |
| 2 | black | 2 | 0 | 1 | 4 | 2 | 0 | S1,S2,S3,S4,S5 |
| 2 | black | 2 | 5 | 0 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 2 | white | 3 | 6 | 0 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 2 | blue | 3 | 0 | 6 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 2 | green | 3 | 0 | 0 | 6 | 0 | 0 | S1,S2,S3,S4,S5 |
| 2 | red | 3 | 0 | 0 | 0 | 6 | 0 | S1,S2,S3,S4,S5 |
| 2 | black | 3 | 0 | 0 | 0 | 0 | 6 | S1,S2,S3,S4,S5 |
| 3 | white | 3 | 0 | 3 | 3 | 5 | 3 | S1,S2,S3,S4,S5 |
| 3 | blue | 3 | 3 | 0 | 3 | 3 | 5 | S1,S2,S3,S4,S5 |
| 3 | green | 3 | 5 | 3 | 0 | 3 | 3 | S1,S2,S3,S4,S5 |
| 3 | red | 3 | 3 | 5 | 3 | 0 | 3 | S1,S2,S3,S4,S5 |
| 3 | black | 3 | 3 | 3 | 5 | 3 | 0 | S1,S2,S3,S4,S5 |
| 3 | white | 4 | 0 | 0 | 0 | 0 | 7 | S1,S2,S3,S4,S5 |
| 3 | white | 4 | 3 | 0 | 0 | 3 | 6 | S1,S2,S3,S4,S5 |
| 3 | blue | 4 | 6 | 3 | 0 | 0 | 3 | S1,S2,S3,S4,S5 |
| 3 | blue | 4 | 7 | 0 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 3 | green | 4 | 0 | 7 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 3 | green | 4 | 3 | 6 | 3 | 0 | 0 | S1,S2,S3,S4,S5 |
| 3 | red | 4 | 0 | 0 | 7 | 0 | 0 | S1,S2,S3,S4,S5 |
| 3 | red | 4 | 0 | 3 | 6 | 3 | 0 | S1,S2,S3,S4,S5 |
| 3 | black | 4 | 0 | 0 | 0 | 7 | 0 | S1,S2,S3,S4,S5 |
| 3 | black | 4 | 0 | 0 | 3 | 6 | 3 | S1,S2,S3,S4,S5 |
| 3 | white | 5 | 3 | 0 | 0 | 0 | 7 | S1,S2,S3,S4,S5 |
| 3 | blue | 5 | 7 | 3 | 0 | 0 | 0 | S1,S2,S3,S4,S5 |
| 3 | green | 5 | 0 | 7 | 3 | 0 | 0 | S1,S2,S3,S4,S5 |
| 3 | red | 5 | 0 | 0 | 7 | 3 | 0 | S1,S2,S3,S4,S5 |
| 3 | black | 5 | 0 | 0 | 0 | 7 | 3 | S1,S2,S3,S4,S5 |

---

## 귀족 타일 (10장)

공식 룰북 **R**: *"Each noble tile is worth 3 prestige points"* → 10장 모두 3점. 아래 표의 prestige 는 R 로 확정.
요구 보너스 벡터는 S2/S3/S5 3개 소스가 완전 일치. `⚠D2` 는 아래 불일치 D2.

| prestige | req_white | req_blue | req_green | req_red | req_black | source |
|---|---|---|---|---|---|---|
| 3 | 0 | 0 | 0 | 4 | 4 | R(점수), S2,S3,S4,S5 |
| 3 | 0 | 0 | 3 | 3 | 3 | R(점수), S2,S3,S4,S5 |
| 3 | 0 | 0 | 4 | 4 | 0 | R(점수), S2,S3,S4,S5 |
| 3 | 0 | 3 | 3 | 3 | 0 | R(점수), S2,S3,S4,S5 |
| 3 | 0 | 4 | 4 | 0 | 0 | R(점수), S2,S3,S4,S5 |
| 3 | 3 | 0 | 0 | 3 | 3 | R(점수), S2,S3,S4,S5 |
| 3 | 3 | 3 | 0 | 0 | 3 | R(점수), S2,S3,S4,S5 |
| 3 | 3 | 3 | 3 | 0 | 0 | R(점수), S2,S3,S4,S5 |
| 3 | 4 | 0 | 0 | 0 | 4 | R(점수), S2,S3,S4,S5 |
| 3 | 4 | 4 | 0 | 0 | 0 | R(점수), S2,S3,S5 ⚠D2 |

구조: **4+4 두 색 조합 5장** (색 순환 white–blue–green–red–black 의 인접쌍) + **3+3+3 세 색 조합 5장** (같은 순환의 연속 3색). 두 패밀리 모두 5색에 대해 순환 대칭이며 빠짐이 없다.

또한 공식 룰북 **R** 에 예시로 실린 귀족(3점 / blue3 + green3 + white3)이 위 표의 `3|3|3|0|0` 행과 일치한다.

---

## 요약

### 티어별 장수 · prestige 분포 · 색별 장수

| tier | 장수 | prestige 분포 | 보너스 색 분포 |
|---|---|---|---|
| 1 | 40 | 0점 ×35, 1점 ×5 | white 8, blue 8, green 8, red 8, black 8 |
| 2 | 30 | 1점 ×10, 2점 ×15, 3점 ×5 | white 6, blue 6, green 6, red 6, black 6 |
| 3 | 20 | 3점 ×5, 4점 ×10, 5점 ×5 | white 4, blue 4, green 4, red 4, black 4 |
| **합** | **90** | 0×35, 1×15, 2×15, 3×10, 4×10, 5×5 | 색별 각 **18장** (18×5=90) |

카드 90장의 prestige 총합 = 35·0 + 15·1 + 15·2 + 10·3 + 10·4 + 5·5 = **140점**. 귀족 10장 = 30점.

**구조적 검증 — 비용 총합 패밀리** (색 순환 대칭성): (tier, prestige) 별 비용 총합 분포가 정확히 5의 배수 단위로 갈린다. 이는 5색 순환 대칭 설계의 필연적 귀결이며, 데이터에 전사 오류가 없다는 독립적 증거다.

| (tier, prestige) | 비용 총합 분포 (총합: 장수) |
|---|---|
| (1, 0) | 3:10, 4:10, 5:15 |
| (1, 1) | 4:5 |
| (2, 1) | 7:5, 8:5 |
| (2, 2) | 5:5, 7:5, 8:5 |
| (2, 3) | 6:5 |
| (3, 3) | 14:5 |
| (3, 4) | 7:5, 12:5 |
| (3, 5) | 10:5 |

### 귀족 개수와 prestige
- 귀족 타일 **10장**, 전부 **3 prestige** (출처: 공식 룰북 R — 구성물 "10 Noble tiles", 규칙 "Each noble tile is worth 3 prestige points")

### 토큰 구성 (출처: 공식 룰북 R, R2·R3 로 재확인)

| 항목 | 개수 |
|---|---|
| Emerald (green) | 7 |
| Diamond (white) | 7 |
| Sapphire (blue) | 7 |
| Onyx (black) | 7 |
| Ruby (red) | 7 |
| Gold Joker (yellow) | 5 |
| **토큰 총계** | **40** ("40 tokens" 명기) |
| Development cards | 90 (Lv1 40 / Lv2 30 / Lv3 20) |
| Noble tiles | 10 |

### 2·3인 세팅 변형 (출처: R, 원문 그대로)

| 인원 | 젬 토큰 | 황금 | 귀족 공개 |
|---|---|---|---|
| 2인 | *"Remove 3 tokens of each gem color (there should be only 4 of each remaining)"* → **색별 4개** | *"Don't touch the gold."* → **5개 유지** | **3장** |
| 3인 | *"Remove 2 tokens of each gem color (there should be only 5 of each remaining)"* → **색별 5개** | 5개 유지 | **4장** |
| 4인 | 변경 없음 (색별 7개) | 5개 | 5장 |

- 일반 규칙: *"Shuffle the noble tiles and reveal as many of them as there are players plus one"* → 공개 귀족 = 인원 + 1. 나머지 타일은 게임에서 제외.
- *"There are no other changes."* → 2·3인 변형은 위 두 항목뿐. 카드 덱 구성, 공개 카드 4장/레벨, 손패 예약 최대 3장, 토큰 보유 상한 10개 등은 인원 무관 동일.
- 참고 규칙 수치(R): 같은 색 2개 획득은 해당 색 토큰이 **4개 이상** 남아 있을 때만 가능 / 턴 종료 시 토큰 보유 상한 **10개**(조커 포함) / 레벨별 공개 카드 상시 **4장** / 예약 카드 최대 **3장** / **15 prestige** 도달 시 해당 라운드 종료 후 종료, 동점 시 구매 카드 수가 적은 쪽 승리.

---

## 소스 간 불일치 목록

### D1 — tier 2 카드 2장에서 S5 가 S1~S4 와 불일치 (해결됨: S1~S4 채택)

| 카드 | S1, S2, S3, S4 (4개 소스 일치) | S5 (`filipmlynarski/splendor-ai`) |
|---|---|---|
| tier 2 / white bonus / 2 prestige | green **1**, red 4, black 2 (총합 **7**) | green **0**, red 4, black 2 (총합 **6**) |
| tier 2 / blue bonus / 2 prestige | white 2, green **0**, red 1, black 4 (총합 **7**) | white 2, green **1**, red 1, black 4 (총합 **8**) |

**판정: S1~S4 값 채택.** 근거 3가지 —
1. **4 대 1 다수결**이며, S1(사람의 실물 카드 전사)과 S2~S4(서로 무관한 3개 코드베이스)는 계보가 독립적이다.
2. **구조적 모순**: tier 2 / 2 prestige 는 비용 총합이 `5(단색5) ×5장`, `7(4+2+1) ×5장`, `8(5+3) ×5장` 세 패밀리로 정확히 갈린다. S5 값은 총합 6과 8을 만들어 이 5색 순환 대칭을 깨뜨린다.
3. S5 의 오류 형태가 **green 1 을 한 카드에서 다른 카드로 옮겨 적은 전사 실수**(합계 보존)와 정확히 일치한다.

카드 목록 표의 해당 2행에 `⚠D1` 로 표시했다.

### D2 — S4 의 귀족 목록이 10장이 아니라 9장

`bouk/splendimax` `src/noble.rs` 의 `Noble::all()` 은 9개만 반환하며, **white 4 + blue 4** 귀족이 누락되어 있다.
공식 룰북 R 이 "10 Noble tiles" 로 명기하고 S2·S3·S5 가 모두 10장(해당 타일 포함)을 가지므로 **S4 의 누락 버그**로 판정. 해당 리포지토리는 애초에 2인전(`nobles.truncate(3)`)만 다루므로 실사용에 영향이 없어 방치된 것으로 보인다.
귀족 표의 해당 행에 `⚠D2` 로 표시했다.

### 불일치가 **없었던** 항목
- 카드 90장 중 88장: S1~S5 **5개 소스 전원 일치**
- 카드 90장 전체: S1~S4 **4개 소스 완전 일치** (다중집합 동일, 차집합 0)
- 귀족 요구 벡터: S2, S3, S5 **3개 소스 완전 일치**
- 구성물·세팅 수치: R, R2, R3 **완전 일치**

---

## 수집 완결성

| 항목 | 확인 | 미확인 |
|---|---|---|
| 개발 카드 | **90 / 90** — 88장은 5개 소스 전원 일치, 2장은 4개 소스 일치(D1, 구조적 근거로 확정) | **0장** |
| 귀족 타일 | **10 / 10** — 요구 벡터 3소스 일치, prestige 는 공식 룰북 | 0장 |
| 토큰 구성 | 6종 전부 (공식 룰북 1차 소스 + 재수록 2건) | 없음 |
| 2·3인 세팅 변형 | 전부 (공식 룰북 원문) | 없음 |

### 남은 한계 (추측 금지 원칙에 따른 명시)
1. **공식 룰북에는 90장 카드 목록이 없다.** 카드 데이터의 최종 권위는 실물 카드이며, 본 문서의 카드 표는 "실물을 전사한 커뮤니티 문서 1건 + 독립 코드베이스 3~4건의 완전 일치"에 근거한 것이다. 즉 **1차 소스 직접 확인이 아니라 준1차 소스의 4중 교차검증**이다.
2. **BGG 의 `Full Splendor Card List w/Pics`(filepage/136731)는 403 으로 접근 실패**했다. 파일명이 시사하는 대로 이미지 기반이면 텍스트 데이터가 없을 가능성이 높으나, **실제로 열어보지 못했으므로 단정하지 않는다.**
3. **Fandom 위키의 Splendor 카드/귀족 페이지에는 데이터가 전혀 없음을 실측 확인**했다(산문 서술만). 웹 검색 결과 요약이 "Fandom 에 전체 목록이 있다"고 제시했으나 **원문 확인 결과 사실이 아니었다.** 검색 요약을 소스로 채택하지 않았다.
4. **카드 일러스트/명칭은 수집 범위 밖**이다. S1 이 일부 카드에 비공식 식별 메모(`mine (black)`, `lapidary (blue)`, `carrack`, `felucca`, `Venice`, `Gioielleria` 등)를 달아 두었으나, 공식 카드명이 아니고 90장 전부에 있지도 않아 표에 포함하지 않았다.
5. Space Cowboys 공식 사이트가 403 이므로 본 문서의 룰북은 **1jour-1jeu 미러**다. 다만 PDF 내부에 `© 2014 SPACE Cowboys`, `JD Éditions - SPACE Cowboys, 238 rue des frères Farman, 78530 BUC - France`, 번역자(Eric Harlaux)/교정(Eric Franklin) 크레딧이 모두 남아 있어 **공식 배포판 원본**으로 판단했다.
