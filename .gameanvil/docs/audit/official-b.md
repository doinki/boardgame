# Splendor (2014 기본판) 공식 카드 데이터 — 독립 검증본 B

- 작성: 데이터 중심 소스군(오픈소스 리포 카드 데이터 파일 + 커뮤니티 스프레드시트) 교차검증
- 프로젝트 코드는 읽지 않았음(편향 방지). 모든 값은 외부 소스에서 취득.
- 색상 표기 통일: diamond→`white`, sapphire→`blue`, emerald→`green`, ruby→`red`, onyx→`black`

## 소스 코드표 (개발 카드)

| 코드 | 소스 | 형식 | URL |
|---|---|---|---|
| S1 | bouk/splendimax — `Splendor Cards.csv` | CSV | https://github.com/bouk/splendimax/blob/master/Splendor%20Cards.csv |
| S2 | seal256/splendor — `assets/cards.csv` | CSV | https://github.com/seal256/splendor/blob/master/assets/cards.csv |
| S3 | andrzejchmura/splendor — `src/cards.json` | JSON | https://github.com/andrzejchmura/splendor/blob/master/src/cards.json |
| S4 | shinigota/dagpi_splendor — `SplendorCode/src/res/splendor_res.xml` | XML | https://github.com/shinigota/dagpi_splendor/blob/master/SplendorCode/src/res/splendor_res.xml |
| S5 | 커뮤니티 스프레드시트 "Splendor cards list" (카드 일러스트 컬럼 포함 → 실물 카드 전사본으로 추정) | Google Sheets | https://docs.google.com/spreadsheets/d/15ghp8rJ_vdVgxZIVJGawAYQXRMZSVHJYpZRfQUplAhE/htmlview |
| S6 | jrios6/Splendor — `splendor-server/data/tier1.csv`, `tier2.csv`, `tier3.csv` | CSV | https://github.com/jrios6/Splendor/tree/master/splendor-server/data |

**S1·S2·S3·S4·S5 는 90장 전체가 완전히 동일**(다중집합 기준 diff = 0). S6은 83/90 일치(§불일치 참조).
→ 아래 표의 값은 5개 독립 소스 합의값이며 전부 `high`.

## 소스 코드표 (귀족)

| 코드 | 소스 | URL |
|---|---|---|
| N1 | shinigota/dagpi_splendor `splendor_res.xml` | https://github.com/shinigota/dagpi_splendor/blob/master/SplendorCode/src/res/splendor_res.xml |
| N2 | jrios6/Splendor `data/nobles.csv` | https://github.com/jrios6/Splendor/blob/master/splendor-server/data/nobles.csv |
| N3 | nimasg3/splendubious-discord-activity `packages/rules-engine/src/data/cards.ts` | https://github.com/nimasg3/splendubious-discord-activity/blob/main/packages/rules-engine/src/data/cards.ts |
| N4 | fathiyul/boardgamepy `examples/splendor/cards.py` | https://github.com/fathiyul/boardgamepy/blob/main/examples/splendor/cards.py |
| N5 | guramiivanidze/speldo `backend/game/card_data.py` | https://github.com/guramiivanidze/speldo/blob/main/backend/game/card_data.py |

**N1~N5 5개 소스 전부 10장 완전 일치.**

---

## 개발 카드 (90장)

정렬: tier ↑ → prestige ↑ → bonus(white,blue,green,red,black) → cost_white,cost_blue,cost_green,cost_red,cost_black ↑

| tier | bonus | prestige | cost_white | cost_blue | cost_green | cost_red | cost_black | source | confidence |
|---|---|---|---|---|---|---|---|---|---|
| 1 | white | 0 | 0 | 0 | 0 | 2 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 1 | white | 0 | 0 | 1 | 1 | 1 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 1 | white | 0 | 0 | 1 | 2 | 1 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 1 | white | 0 | 0 | 2 | 0 | 0 | 2 | S1+S2+S3+S4+S5+S6 | high |
| 1 | white | 0 | 0 | 2 | 2 | 0 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 1 | white | 0 | 0 | 3 | 0 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | white | 0 | 3 | 1 | 0 | 0 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 1 | blue | 0 | 0 | 0 | 0 | 0 | 3 | S1+S2+S3+S4+S5+S6 | high |
| 1 | blue | 0 | 0 | 0 | 2 | 0 | 2 | S1+S2+S3+S4+S5+S6 | high |
| 1 | blue | 0 | 0 | 1 | 3 | 1 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | blue | 0 | 1 | 0 | 0 | 0 | 2 | S1+S2+S3+S4+S5+S6 | high |
| 1 | blue | 0 | 1 | 0 | 1 | 1 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 1 | blue | 0 | 1 | 0 | 1 | 2 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 1 | blue | 0 | 1 | 0 | 2 | 2 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | green | 0 | 0 | 0 | 0 | 3 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | green | 0 | 0 | 1 | 0 | 2 | 2 | S1+S2+S3+S4+S5+S6 | high |
| 1 | green | 0 | 0 | 2 | 0 | 2 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | green | 0 | 1 | 1 | 0 | 1 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 1 | green | 0 | 1 | 1 | 0 | 1 | 2 | S1+S2+S3+S4+S5+S6 | high |
| 1 | green | 0 | 1 | 3 | 1 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | green | 0 | 2 | 1 | 0 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | red | 0 | 0 | 2 | 1 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | red | 0 | 1 | 0 | 0 | 1 | 3 | S1+S2+S3+S4+S5+S6 | high |
| 1 | red | 0 | 1 | 1 | 1 | 0 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 1 | red | 0 | 2 | 0 | 0 | 2 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | red | 0 | 2 | 0 | 1 | 0 | 2 | S1+S2+S3+S4+S5+S6 | high |
| 1 | red | 0 | 2 | 1 | 1 | 0 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 1 | red | 0 | 3 | 0 | 0 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | black | 0 | 0 | 0 | 1 | 3 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 1 | black | 0 | 0 | 0 | 2 | 1 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | black | 0 | 0 | 0 | 3 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | black | 0 | 1 | 1 | 1 | 1 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | black | 0 | 1 | 2 | 1 | 1 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | black | 0 | 2 | 0 | 2 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | black | 0 | 2 | 2 | 0 | 1 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | white | 1 | 0 | 0 | 4 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | blue | 1 | 0 | 0 | 0 | 4 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | green | 1 | 0 | 0 | 0 | 0 | 4 | S1+S2+S3+S4+S5+S6 | high |
| 1 | red | 1 | 4 | 0 | 0 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 1 | black | 1 | 0 | 4 | 0 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | white | 1 | 0 | 0 | 3 | 2 | 2 | S1+S2+S3+S4+S5+S6 | high |
| 2 | white | 1 | 2 | 3 | 0 | 3 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | blue | 1 | 0 | 2 | 2 | 3 | 0 | S1+S2+S3+S4+S5 | high |
| 2 | blue | 1 | 0 | 2 | 3 | 0 | 3 | S1+S2+S3+S4+S5 | high |
| 2 | green | 1 | 2 | 3 | 0 | 0 | 2 | S1+S2+S3+S4+S5+S6 | high |
| 2 | green | 1 | 3 | 0 | 2 | 3 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | red | 1 | 0 | 3 | 0 | 2 | 3 | S1+S2+S3+S4+S5+S6 | high |
| 2 | red | 1 | 2 | 0 | 0 | 2 | 3 | S1+S2+S3+S4+S5+S6 | high |
| 2 | black | 1 | 3 | 0 | 3 | 0 | 2 | S1+S2+S3+S4+S5+S6 | high |
| 2 | black | 1 | 3 | 2 | 2 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | white | 2 | 0 | 0 | 0 | 5 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | white | 2 | 0 | 0 | 0 | 5 | 3 | S1+S2+S3+S4+S5+S6 | high |
| 2 | white | 2 | 0 | 0 | 1 | 4 | 2 | S1+S2+S3+S4+S5+S6 | high |
| 2 | blue | 2 | 0 | 5 | 0 | 0 | 0 | S1+S2+S3+S4+S5 | high |
| 2 | blue | 2 | 2 | 0 | 0 | 1 | 4 | S1+S2+S3+S4+S5 | high |
| 2 | blue | 2 | 5 | 3 | 0 | 0 | 0 | S1+S2+S3+S4+S5 | high |
| 2 | green | 2 | 0 | 0 | 5 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | green | 2 | 0 | 5 | 3 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | green | 2 | 4 | 2 | 0 | 0 | 1 | S1+S2+S3+S4+S5+S6 | high |
| 2 | red | 2 | 0 | 0 | 0 | 0 | 5 | S1+S2+S3+S4+S5+S6 | high |
| 2 | red | 2 | 1 | 4 | 2 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | red | 2 | 3 | 0 | 0 | 0 | 5 | S1+S2+S3+S4+S5+S6 | high |
| 2 | black | 2 | 0 | 0 | 5 | 3 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | black | 2 | 0 | 1 | 4 | 2 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | black | 2 | 5 | 0 | 0 | 0 | 0 | S1+S2+S3+S4+S5 | high |
| 2 | white | 3 | 6 | 0 | 0 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | blue | 3 | 0 | 6 | 0 | 0 | 0 | S1+S2+S3+S4+S5 | high |
| 2 | green | 3 | 0 | 0 | 6 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | red | 3 | 0 | 0 | 0 | 6 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 2 | black | 3 | 0 | 0 | 0 | 0 | 6 | S1+S2+S3+S4+S5+S6 | high |
| 3 | white | 3 | 0 | 3 | 3 | 5 | 3 | S1+S2+S3+S4+S5+S6 | high |
| 3 | blue | 3 | 3 | 0 | 3 | 3 | 5 | S1+S2+S3+S4+S5+S6 | high |
| 3 | green | 3 | 5 | 3 | 0 | 3 | 3 | S1+S2+S3+S4+S5+S6 | high |
| 3 | red | 3 | 3 | 5 | 3 | 0 | 3 | S1+S2+S3+S4+S5+S6 | high |
| 3 | black | 3 | 3 | 3 | 5 | 3 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 3 | white | 4 | 0 | 0 | 0 | 0 | 7 | S1+S2+S3+S4+S5+S6 | high |
| 3 | white | 4 | 3 | 0 | 0 | 3 | 6 | S1+S2+S3+S4+S5+S6 | high |
| 3 | blue | 4 | 6 | 3 | 0 | 0 | 3 | S1+S2+S3+S4+S5+S6 | high |
| 3 | blue | 4 | 7 | 0 | 0 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 3 | green | 4 | 0 | 7 | 0 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 3 | green | 4 | 3 | 6 | 3 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 3 | red | 4 | 0 | 0 | 7 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 3 | red | 4 | 0 | 3 | 6 | 3 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 3 | black | 4 | 0 | 0 | 0 | 7 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 3 | black | 4 | 0 | 0 | 3 | 6 | 3 | S1+S2+S3+S4+S5+S6 | high |
| 3 | white | 5 | 3 | 0 | 0 | 0 | 7 | S1+S2+S3+S4+S5+S6 | high |
| 3 | blue | 5 | 7 | 3 | 0 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 3 | green | 5 | 0 | 7 | 3 | 0 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 3 | red | 5 | 0 | 0 | 7 | 3 | 0 | S1+S2+S3+S4+S5+S6 | high |
| 3 | black | 5 | 0 | 0 | 0 | 7 | 3 | S1+S2+S3+S4+S5+S6 | high |

---

## 귀족 타일 (10장)

| prestige | req_white | req_blue | req_green | req_red | req_black | source | confidence |
|---|---|---|---|---|---|---|---|
| 3 | 4 | 4 | 0 | 0 | 0 | N1+N2+N3+N4+N5 | high |
| 3 | 4 | 0 | 0 | 0 | 4 | N1+N2+N3+N4+N5 | high |
| 3 | 0 | 4 | 4 | 0 | 0 | N1+N2+N3+N4+N5 | high |
| 3 | 0 | 0 | 4 | 4 | 0 | N1+N2+N3+N4+N5 | high |
| 3 | 0 | 0 | 0 | 4 | 4 | N1+N2+N3+N4+N5 | high |
| 3 | 3 | 3 | 3 | 0 | 0 | N1+N2+N3+N4+N5 | high |
| 3 | 3 | 3 | 0 | 0 | 3 | N1+N2+N3+N4+N5 | high |
| 3 | 3 | 0 | 0 | 3 | 3 | N1+N2+N3+N4+N5 | high |
| 3 | 0 | 3 | 3 | 3 | 0 | N1+N2+N3+N4+N5 | high |
| 3 | 0 | 0 | 3 | 3 | 3 | N1+N2+N3+N4+N5 | high |

---

## 요약

### 티어별 장수 / prestige 분포 / 색별 장수

| tier | 장수 | prestige 분포 | 색별 장수 |
|---|---|---|---|
| 1 | 40 | 0점 ×35, 1점 ×5 | white/blue/green/red/black 각 8 |
| 2 | 30 | 1점 ×10, 2점 ×15, 3점 ×5 | 각 6 |
| 3 | 20 | 3점 ×5, 4점 ×10, 5점 ×5 | 각 4 |
| 합 | **90** | — | 색별 합 각 18 |

구조적 규칙성(합의 데이터에서 관측):
- 티어1: 색별로 0점 7장 + 1점 1장(1점 카드는 단색 4개 비용).
- 티어2: 색별로 1점 2장 + 2점 3장 + 3점 1장. 3점 카드는 **자기 색 6개** 비용(white=white6, blue=blue6 …). 2점 중 1장은 단색 5개.
- 티어3: 색별로 3점 1장(4색 3/3/3/5) + 4점 2장(단색 7 / 3·6·3) + 5점 1장(7+3).
- 자기 색 비용 카드가 실제로 존재함(예: tier1 white 카드에 `white3+blue1+black1`, tier1 black 카드에 `black1+green1+red3`). 5개 소스 모두 동일 → 오탈자가 아님.

### 귀족

- 10장, **전부 3 prestige**.
- 5장 = 인접 2색 4개씩: (w4,b4) (b4,g4) (g4,r4) (r4,k4) (k4,w4)
- 5장 = 연속 3색 3개씩: (w3,b3,g3) (b3,g3,r3) (g3,r3,k3) (r3,k3,w3) (k3,w3,b3)

### 토큰 구성

| 항목 | 값 | 소스 |
|---|---|---|
| emerald(green) | 7 | C1,C2,C3,C4,C5 |
| diamond(white) | 7 | C1,C2,C3,C4,C5 |
| sapphire(blue) | 7 | C1,C2,C3,C4,C5 |
| onyx(black) | 7 | C1,C2,C3,C4,C5 |
| ruby(red) | 7 | C1,C2,C3,C4,C5 |
| gold joker(yellow) | 5 | C1,C2,C3,C4,C5 |
| 토큰 합계 | 40 | C1,C2,C3,C5 |
| 개발 카드 | 90 (티어1 40 / 티어2 30 / 티어3 20) | C1,C2,C3,C4,C5 |
| 귀족 타일 | 10 | C1,C2,C3,C4,C5 |

### 인원별 세팅 변형

| 인원 | 색별 젬 토큰 | 황금 | 공개 귀족 |
|---|---|---|---|
| 2인 | 4 (각 색 3개 제거) | 5 (변경 없음) | 3 |
| 3인 | 5 (각 색 2개 제거) | 5 (변경 없음) | 4 |
| 4인 | 7 (제거 없음) | 5 | 5 |

- 귀족 공개 수 = 플레이어 수 + 1 (C4 `number_noble_tiles_more_number_players=1`, C3 Wikipedia "n+1 Noble tiles").
- 소스: C1(UltraBoardGames), C2(64 Ounce Games 규칙 요약), C3(Wikipedia), C4(dagpi XML: 2인 4 / 3인 5 / 4인 7, gold 5).

부수 규칙 수치(C4 XML, 대조용): 레벨별 공개 카드 4장 / 예약 최대 3장 / 턴 종료 토큰 최대 10개 / 같은 색 2개 획득은 해당 색 잔여 4개 이상일 때 / 다른 색 3개 획득 / 예약 시 황금 1개 / 턴당 귀족 최대 1명 / 게임 종료 15점.

### 구성물 소스 URL

| 코드 | 소스 | URL |
|---|---|---|
| C1 | UltraBoardGames — Splendor Game Rules | https://www.ultraboardgames.com/splendor/game-rules.php |
| C2 | 64 Ounce Games — Splendor Rules | https://www.64ouncegames.com/pages/splendor |
| C3 | Wikipedia — Splendor (game) (ocentra 리포에 보존된 스냅샷으로 확인) | https://en.wikipedia.org/wiki/Splendor_(game) |
| C4 | shinigota/dagpi_splendor `splendor_res.xml` (`game_setup`, `turn_parameters`) | https://github.com/shinigota/dagpi_splendor/blob/master/SplendorCode/src/res/splendor_res.xml |
| C5 | daviscodesbugs/gamepiece-json `games/splendor/splendor.json` | https://github.com/daviscodesbugs/gamepiece-json/blob/master/games/splendor/splendor.json |

---

## 소스 간 불일치 목록

### D-1. S6(jrios6) 티어2 blue 블록이 green 블록 중복 (6장)

jrios6의 `tier2.csv`에서 `type=blue` 6행이 `type=green` 6행과 값이 완전히 동일하다. 즉 **진짜 blue 티어2 세트가 누락**되고 green 세트가 두 번 들어갔다. S1~S5는 5개 모두 blue 세트를 별도로 가지고 있고 서로 일치한다.

| 항목 | S1~S5 합의 (채택) | S6 값 |
|---|---|---|
| t2 blue pv1 | blue2, green2, red3 | white2, blue3, black2 (=green 카드) |
| t2 blue pv1 | blue2, green3, black3 | white3, green2, red3 (=green 카드) |
| t2 blue pv2 | blue5 | green5 (=green 카드) |
| t2 blue pv2 | white2, red1, black4 | white4, blue2, black1 (=green 카드) |
| t2 blue pv2 | white5, blue3 | blue5, green3 (=green 카드) |
| t2 blue pv3 | blue6 | green6 (=green 카드) |

→ 5:1 다수결 + S6 내부 중복이라는 명백한 결함 근거로 S1~S5 값 채택. **불일치가 아니라 S6의 데이터 버그로 판정.**

### D-2. S6(jrios6) 티어2 black 2점 단색 카드

| 항목 | S1~S5 합의 (채택) | S6 값 |
|---|---|---|
| t2 black pv2 (단색 5) | **white5** | black5 |

S6의 t2 red pv2 단색 카드는 black5인데, black 카드에도 black5를 넣어 red 값을 복사한 것으로 보인다(자기 색 5 비용은 티어2의 다른 어떤 색에도 없는 패턴). 5:1로 white5 채택.

### D-3. 그 외 — 값 충돌 없음

S1·S2·S3·S4·S5 사이에는 90장 전체에서 **단 한 건의 불일치도 없음**. 귀족 N1~N5도 불일치 없음. 따라서 병기가 필요한 진짜 충돌은 없다.

---

## 리포별 변형 의심 지점 (채택하지 않은 소스)

교차검증 결과 **저자가 임의로 재구성했거나 기억에 의존해 작성한 것으로 판단되는** 리포들. 합의값과의 일치율을 실측했다.

| 리포 / 파일 | 합의 90장 중 일치 | 티어별 | 판정 |
|---|---|---|---|
| nimasg3/splendubious-discord-activity `rules-engine/src/data/cards.ts` | 76/90 | t1 26/40, t2 30/30, t3 20/20 | 티어2·3은 완전 일치(주석에 "in CSV" 표기 → S1 계열 유래 추정). **티어1 14장이 변형**. 파일에 `TEST_OVERRIDES` 플래그와 테스트용 귀족 치환 코드가 있어 의도적 수정 흔적. |
| fathiyul/boardgamepy `examples/splendor/cards.py` | 18/90 | t1 8/40, t2 7/30, t3 3/20 | **재구성본.** 티어1에 동일 비용 카드 중복(`{RUBY:3}` 2회), 자기 색만으로 이루어진 비용(`ONYX bonus / {ONYX:3}`) 등 내부 정합성 오류. 색 순환 구조를 인위적으로 대칭화한 흔적. 신뢰 불가. |
| guramiivanidze/speldo `backend/game/card_data.py` | 13/90 | t1 5/40, t2 6/30, t3 2/20 | **재구성본.** 티어3 3점 카드가 5색 전부에 비용을 부여(합 17) — 합의값은 4색 합 14. 헤더 주석은 "All 90 development cards"라 주장하나 값은 대부분 불일치. 신뢰 불가. |

세 리포 모두 **귀족 10장은 합의값과 완전 일치** → 귀족은 널리 알려져 재구성 오류가 적었던 것으로 보인다.

---

## 접근 실패 / 데이터 없음 소스 기록

| 소스 | 결과 |
|---|---|
| board-games.fandom.com `/wiki/Splendor/Development_cards` | WebFetch HTTP 402, 직접 요청 Cloudflare 403. MediaWiki API(`action=parse&prop=wikitext`)로는 취득 성공했으나 **본문에 카드 표가 전혀 없음**(레벨별 설명 문단만 존재, 944바이트). 카드 데이터 소스로 사용 불가. |
| boardgamechamps.com `ba-splendor-rulebook.pdf` (공식 룰북 스캔) | 다운로드는 성공(765KB)했으나 스캔 이미지 PDF로 텍스트 추출 불가. 추출 시도 결과가 UltraBoardGames·64oz·Wikipedia와 상충(예: "gold 1개 제거", "귀족 4장")했고 이는 OCR 실패에 따른 환각으로 판단 → **구성물 근거로 채택하지 않음.** |
| ocentra/ocentra-games `processed-games/.../splendor.json` | 취득 성공. 서술형 요약만 있고 카드/귀족 수치 데이터 없음. |
| ocentra/ocentra-games `SourceHtml/wiki-splendor.html` | 취득 성공. Wikipedia "Splendor (game)" 스냅샷 → 구성물(C3) 근거로만 사용. |
| Google Sheets "Splendor cards list" 추가 탭(gid=1,2,100,1000) | HTTP 400. gid=0 단일 시트만 존재(귀족 탭 없음). |
| Xe-Xo/SplendorML | 리포 트리에 카드 데이터 파일 없음. |
| maximedrn/splendor-java | `constants/Cards.java` / `CardReader.java` 존재하나 리소스에 `stats.csv`만 있어 카드 원본 데이터 미확인. 시간상 미조사. |

---

## 완결성

| 항목 | 결과 |
|---|---|
| 개발 카드 | **90 / 90** 실제 소스로 확인. 미확인 0장. |
| 카드별 신뢰도 | 83장 = 6개 소스 일치, 7장 = 5개 소스 일치(S6이 D-1/D-2로 결함). **전 카드 `high`(2개+ 독립 소스 일치)**, `medium`/`low` 0장. |
| 귀족 타일 | **10 / 10** 확인, 5개 소스 일치, 전부 `high`. |
| 구성물 | 토큰·카드·귀족 수량 및 2·3·4인 변형 전부 확인(규칙 요약 사이트 2곳 + Wikipedia + XML 데이터 + 구성물 JSON). |
| 미해결 | 공식 룰북 PDF 원문 텍스트 대조 미완(스캔 이미지). 다만 구성물 수치는 독립 4개 소스 일치로 사실상 확정. 실물 카드 이미지 1:1 대조는 미수행(S5 스프레드시트가 일러스트명을 포함해 실물 전사본으로 추정되나, 이미지 직접 검증은 아님). |
