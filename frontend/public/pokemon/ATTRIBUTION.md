# 이미지 저작권 표기 (ATTRIBUTION)

## 포켓몬 저작권

이 디렉터리의 포켓몬 이미지와 포켓몬의 이름·디자인·캐릭터는
**닌텐도(Nintendo) / 게임프리크(GAME FREAK inc.) / 포켓몬사(The Pokémon Company)** 의 저작물이며,
해당 권리자에게 모든 권리가 있습니다. 본 프로젝트는 권리자와 아무런 제휴·후원·승인 관계가 없습니다.

본 프로젝트는 **내부·개인용 토이 프로젝트**로, 학습과 사내 실험 목적으로만 사용합니다.
**공개 배포하지 않으며, 상업적으로 사용하지 않습니다.**
포켓몬 이미지는 저장소에 커밋하지 않고(`.gitignore` 처리) 필요할 때 스크립트로 내려받습니다.

## 이미지 출처

- **PokeAPI** — <https://pokeapi.co> (메타데이터: 도감번호, 한국어명, 타입, 종족값, 진화 라인, 세대)
- **PokeAPI/sprites** — <https://github.com/PokeAPI/sprites> (이미지 파일)
  - `art/NNN.png` ← `sprites/pokemon/other/official-artwork/NNN.png`
  - `sprite/NNN.png` ← `sprites/pokemon/NNN.png`

PokeAPI 는 비영리 오픈 API 이며, 스프라이트 저장소 자체도 원 저작권이 위 권리자에게 있음을 명시하고 있습니다.
PokeAPI 는 런타임에 호출하지 않습니다 — 빌드/설치 시 1회만 받아 로컬에 저장하고, 게임은 로컬 파일만 참조합니다.

## 재생성

```sh
pnpm gen:pokemon          # 매핑 재생성 + 없는 이미지만 내려받기 (멱등)
pnpm gen:pokemon --force  # 이미지 전체 재취득
```

## 스플렌더

보드게임 *Splendor* 는 Space Cowboys / Asmodee 의 저작물입니다.
카드 데이터(비용·명성·귀족 요건)는 게임 규칙 데이터이며, 포켓몬 테마는 순수 표현 레이어로
게임 데이터·밸런스에 영향을 주지 않습니다.
