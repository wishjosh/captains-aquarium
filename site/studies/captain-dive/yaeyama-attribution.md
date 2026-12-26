# 야에야마 · 썰물의 돌담 시험 화면: 출처와 사용 조건

2026-12-26. `yaeyama.html`과 `yaeyama-*.mjs`가 쓰는 자산을 적는다. 이 시험 화면에 새로 넣은 모형·사진·텍스처·소리 파일은 없다.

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
