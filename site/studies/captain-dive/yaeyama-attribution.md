# 야에야마 · 1장 ‘물 빠진 돌담’: 출처와 사용 조건

2026-12-29. `yaeyama.html`과 `yaeyama-*.mjs`가 쓰는 자산을 적는다. 새로 넣은 모형 파일은 이 게임을 위해 만든 나기 하나이고, 새로 넣은 그림은 나기의 대화 그림 둘이다. 사진·텍스처·소리 파일은 새로 넣지 않았다.

## 이 화면에서 새로 만든 것

산호 세 꼴(가지, 탁자, 둥근 덩이), 돌담의 돌, 바닥과 물결, 먼 산호초 가장자리와 흰 파도는 `yaeyama-view.mjs`에서 코드로 만든 도형이다. 놓는 자리와 깊이, 걷기와 헤엄의 규칙은 `yaeyama-sea.mjs`에 있다. 외부 파일을 옮겨 쓰지 않았다.

## 그대로 다시 쓴 기존 자산

| 쓰임 | 파일 | 출처와 조건 |
| --- | --- | --- |
| 선장 | `../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb` | 게임에 이미 있는 선장. 기록은 `../faceted-habitat/ATTRIBUTION.md`를 따른다. |
| 파랑돔 떼 | `../faceted-habitat/assets/RedSnapper-source.glb`, `../faceted-habitat/coastal-fish-school.mjs` | Quaternius / Poly Pizza의 [RedSnapper](https://poly.pizza/m/BRKfDKwPTv), CC0. 제주 바다에서 쓰는 파랑돔 표현을 그대로 쓴다(`../faceted-habitat/jeju-sea-attribution.md`). |
| 가시복 | `reef-fish.mjs`가 여는 기존 가시복 모형 | Quaternius Animated Cute Fish Pack의 Puffer.glb, CC0. 제주 바다에서 쓰는 것과 같다(`../faceted-habitat/jeju-sea-attribution.md`). |
| 조작 패드 | `reef-stick.svg` | 게임에 이미 있는 그림. |

## 무료 모형을 찾아본 기록

산호와 돌을 만들기 전에 CC0 모형을 먼저 찾았다.

- Poly Pizza에서 찾은 말: coral, coral reef, table coral, staghorn, brain coral, sea anemone, seaweed, ocean plant, underwater, reef.
- Quaternius 누리집의 묶음 목록.

찾은 것과 쓰지 않은 이유:

- Poly Pizza의 「Coral Reef Set」(MiniPoly, CC0 1.0, 삼각형 3,040개)이 CC0인 산호로는 하나뿐이었다. 관 모양 한 가지 꼴을 사탕색 여덟 가지로 되풀이한 것이라 가지·탁자·덩이 세 꼴이 나오지 않고, 색이 부드럽게 번지는 텍스처여서 이 게임의 넓고 단순한 면과 맞지 않았다. 살펴보려고 내려받은 파일은 작업용 임시 폴더에만 두었고 게임에 넣지 않았다.
- 그 밖의 산호 모형은 CC-BY 조건이어서 고르지 않았다.
- Quaternius의 묶음 목록에서는 산호나 산호초 묶음을 찾지 못했다.

그래서 산호·돌·바닥은 코드로 만들었다.

## 1장의 생물과 마을 아이 (2026-12-29)

`yaeyama-life.mjs`가 여는 모형이다. 외부 사진·텍스처·소리 파일은 넣지 않았다. 생김새를 확인한 사진은 작업 기록에 주소만 적었고 게임에 넣지 않았다.

| 모형 | 파일 | 출처와 조건 |
| --- | --- | --- |
| 수염촉수(*Parupeneus barberinus*), 파랑점자돔(*Chrysiptera cyanea*) | `../faceted-habitat/yaeyama-fish.mjs`, `../faceted-habitat/assets/RedSnapper-source.glb` | Quaternius / Poly Pizza의 [RedSnapper](https://poly.pizza/m/BRKfDKwPTv), CC0. 이미 게임에 있는 파일이며 몸의 선, 지느러미, 무늬를 코드로 바꾸었다. 수염은 코드로 만들었다. |
| 독가시치 어린 떼(*Siganus fuscescens*) | `../faceted-habitat/yaeyama-shoal.mjs`, `../faceted-habitat/seasonal-fish-models.mjs` | 같은 RedSnapper(CC0)로 만든 게임의 독가시치에 어린 물고기의 은빛을 입혔다. |
| 나기 | `yaeyama-nagi.mjs`, `../faceted-habitat/assets/nagi-rigged.glb` | 이 게임을 위해 블렌더에서 만든 사람. 선장과 같은 뼈대와 만드는 법을 쓴다. 뼈대의 출처는 `../faceted-habitat/ATTRIBUTION.md`의 선장 기록을 따른다. |
| 나기의 대화 그림 | `talk-nagi.webp`, `talk-nagi-worried.webp` | 이 게임을 위해 Codex 내장 이미지 생성으로 만든 그림(2026-12-29). 게임의 선장 그림과 나기 모형을 참고로 넣었다. |
| 대왕조개 무리(*Tridacna crocea*), 푸른불가사리(*Linckia laevigata*), 월도(*Alpinia zerumbet*), 밭 가장자리 | `../faceted-habitat/yaeyama-shore.mjs` | 코드로 만든 도형. 외부 파일을 옮겨 쓰지 않았다. |

### 무료 모형을 찾아본 기록

Poly Pizza에서 clam, giant clam, shell, starfish, sea star, plant, ginger로 찾았다. 내려받은 파일은 없다.

- 조개: CC0는 「Mussel Open」(홍합) 하나였다. 물결진 껍데기와 바깥으로 펼친 입술이 없어 대왕조개로 바꿀 수 없었다. 「Clam」은 모두 CC-BY 3.0이었다.
- 불가사리: 「Starfish」는 CC-BY 3.0이고, CC0인 「Star」는 별 모양 장식이었다.
- 월도: CC0인 「Big Leaf Plant」, 「Plant」, 「Fern」은 있었으나 월도나 생강 무리의 풀은 찾지 못했다. 줄기 양쪽으로 두 줄로 나는 잎과 늘어진 꽃송이를 새로 만들었다.
