# 닝갈루 · 고래상어 장면과 모형: 출처와 사용 조건

2026-12-30. `ningaloo.html`과 `ningaloo-*.mjs`가 쓰는 자산을 적는다. 고래상어 장면에 새로 넣은 모형, 그림, 사진, 텍스처, 소리 파일은 없다. 대화 그림은 `ningaloo-faces-attribution.md`에 적었다.

## 이 화면에서 새로 만든 것

- 고래상어의 몸과 지느러미는 `ningaloo-shark-view.mjs`에서, 점무늬는 `ningaloo-spots.mjs`에서 번호로 만든다. 같은 번호는 늘 같은 무늬이고 왼쪽과 오른쪽이 다르다. 눈은 다른 바다 생물과 함께 쓰는 `../faceted-habitat/sea-eye.mjs`의 눈이다.
- 빨판상어는 `ningaloo-company.mjs`에서 만든 도형이다.
- 바다의 빛깔, 햇살, 물결 띠는 `ningaloo-view.mjs`의 셰이더다. 물소리와 알림 소리는 `ningaloo-sound.mjs`에서 만든다.
- 본 것의 작은 그림은 `ningaloo-icons.mjs`의 SVG다.
- 배웅 장면에서 별처럼 남는 점은 `ningaloo-stars.mjs`에서, 모건의 사진은 `ningaloo4-photo.mjs`에서 같은 점무늬 번호로 그린다. 저녁의 화음과 멀리서 들리는 고래 소리는 `ningaloo4-sound.mjs`에서 만든 소리이며 녹음이 아니다.
- 멀리 지나가는 혹등고래와 크릴 떼, 배에 앉은 조이는 아래 ‘바닷가와 바다의 생물, 사람 모형’의 것을 쓴다.

## 그대로 다시 쓴 기존 자산

| 쓰임 | 파일 | 출처와 조건 |
| --- | --- | --- |
| 선장 | `../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb` | 게임에 이미 있는 선장. 기록은 `../faceted-habitat/ATTRIBUTION.md`를 따른다. |
| 노란 어린 물고기 | `yaeyama4-fish.mjs`의 줄무늬 물고기와 `../faceted-habitat/assets/RedSnapper-source.glb` | 눈과 헤엄 동작은 Quaternius / Poly Pizza의 [RedSnapper](https://poly.pizza/m/BRKfDKwPTv), CC0. 파일은 고치지 않고 색만 바꿔 쓴다. |
| 배 | `reef-dinghy.mjs`의 선체 | 게임에 이미 있는 배. |
| 조작 패드 | `reef-stick.svg` | 게임에 이미 있는 그림. |
| 사진기 단추와 진이 든 사진기 | `far-turtle-view.mjs`, `hand-photo.mjs`, `hand-gestures.mjs` | 게임에 이미 있는 그림과 손동작. |

## 무료 모형을 찾아본 기록

고래상어를 만들기 전에 CC0 모형을 먼저 찾았다. Poly Pizza에서 whale shark, shark, whale을 찾아보았고 CC0인 고래상어는 없었다. Quaternius의 CC0 상어 셋(`AyHTK3zUSG`, `YYsK3gRCBZ`, `sZR8AMLMz5`)을 내려받아 그려 보았다. 셋 다 주둥이가 뾰족하고 머리가 좁은 백상아리 꼴이어서 머리, 입, 능선, 지느러미, 무늬를 모두 바꿔야 했다. 그래서 쓰지 않았다. 내려받은 파일은 작업용 임시 폴더에만 두었고 게임에 넣지 않았다.

## 생김새를 확인한 자료

사진은 저장하지 않았다. 글로 된 설명에서 다음을 확인했다. 넓고 납작한 머리와 앞쪽의 넓은 입, 작은 눈, 큰 아가미구멍 다섯, 몸 양쪽의 능선 셋과 꼬리자루로 이어지는 맨 아래 능선, 앞의 큰 등지느러미와 뒤의 작은 등지느러미, 위쪽이 더 긴 반달 꼬리, 머리에서 가장 작고 촘촘한 점, 점과 옅은 줄이 엇갈리는 무늬.

- [Fishes of Australia, Rhincodon typus](https://fishesofaustralia.net.au/home/species/1980)
- [Florida Museum, Whale Shark](https://www.floridamuseum.ufl.edu/discover-fish/species-profiles/whale-shark/)
- [오스트레일리아 정부의 상어·가오리 식별 안내서](https://www.agriculture.gov.au/sites/default/files/documents/id-manual.pdf)

## 실제와 다르게 그린 것

- 몸길이는 선장의 여덟 배 반쯤이다. 눈은 화면에서 읽히도록 실제보다 크게 그렸다.
- 함께 다니는 빨판상어와 노란 어린 물고기도 읽히도록 실제 비율보다 크다.
- 배웅 장면에서 혹등고래는 멀리 있는 것으로 보이게 고래상어보다 작게 그렸다. 고래상어의 점이 깊은 곳에서 빛나는 것은 그림의 표현이고, 실제로 빛을 내지는 않는다.
- 띠의 거리는 몸 옆 3m, 꼬리 쪽 4m의 비율만 지켰고, 화면에 맞게 줄였다.

## 바닷가와 바다의 생물, 사람 모형 (2026-12-30)

`ningaloo-life*.mjs`와 `ningaloo-people*.mjs`가 쓰는 것을 적는다. 이 절의 혹등고래 모양은 밖에서 가져온 것이므로, 맨 위의 “새로 넣은 모형은 없다”는 이 절에는 해당하지 않는다. 색은 모두 `palette.mjs`의 `ningalooLife`와 `ningalooPeople`에 있다.

| 모형 | 바탕 | 출처와 조건 |
| --- | --- | --- |
| 혹등고래 | `ningaloo-life-whale-shape.mjs` | Quaternius / Poly Pizza의 [Whale](https://poly.pizza/m/JGFwp6xWgk), CC0. 쉬는 자세의 점과 면을 숫자로 옮겼다. 가슴지느러미를 길게 하고 꼬리를 곧게 펴고 넓혔으며, 혹, 목주름, 눈, 색을 새로 더했다. |
| 푸른바다거북 어미 | `far-turtle.mjs` | 게임에 이미 있는 거북. 한 덩이로 묶고 색을 바꾸고 모래 위에서 기는 움직임을 더했다. |
| 만타 | `yaeyama3-manta.mjs`, `../faceted-habitat/assets/manta-rest.glb` | 게임에 이미 있는 만타를 그대로 쓴다(Quaternius / Poly Pizza, CC0). |
| 조이, 레인저, 자원봉사자 | `yaeyama-nagi.mjs`의 나기 몸과 뼈대 | 게임에 이미 있는 몸. 모자, 머리카락, 옷, 사진기는 새로 만든 도형이다. 색과 옷은 대화 그림 `talk-joey`, `talk-ranger`, `talk-turtle-volunteer`에 맞췄다. |
| 새끼거북, 듀공, 황금유령게, 크릴, 비행기, 등불 | 없음 | 새로 만든 도형이다. |

Poly Pizza에서 crab, turtle, whale, humpback, dugong, manatee, seal, airplane, plane, cessna, lantern, lamp, krill, shrimp, camera를 찾아보았다. 쓴 것은 위의 고래 하나다. CC0인 게(`Gs3yfsV5lB`)는 만화풍 괴물 모형이고, CC0인 등불 셋(`CtHBJ1ufeW`, `3jzk3YShv1`, `ilX8qIYEfL`)은 캠핑장 등불과 모양이 달라 쓰지 않았다. CC0인 듀공, 비행기, 크릴, 바다거북, 사진기는 찾지 못했다. 쓰지 않은 파일은 게임에 넣지 않았다.

### 생김새와 움직임을 확인한 자료

사진은 저장하지 않았다. 안내서는 해당 쪽을 읽었고, 나머지는 검색 결과의 요약으로 확인했다.

- 거북: [닝갈루 거북 프로그램 현장 안내서, 서호주 정부](https://library.dbca.wa.gov.au/FullTextFiles/627459.pdf) 13~15, 50, 61쪽. 푸른바다거북 어미는 양쪽 앞지느러미를 함께 움직여 기고, 새끼는 지느러미와 등딱지 둘레가 희다.
- 황금유령게: 위키백과 *Ocypode convexa*(요약). 서호주 해안에 살며 황금빛이고 눈자루가 크고 집게발의 크기가 서로 다르다.
- 듀공: [Australian Museum](https://australian.museum/Dugong/), [위키백과](https://en.wikipedia.org/wiki/Dugong)(요약). 등지느러미가 없고 꼬리는 고래처럼 갈라지며 주둥이가 아래로 굽었다.
- 혹등고래: [뉴사우스웨일스주 정부](https://www.environment.nsw.gov.au/topics/animals-and-plants/native-animals/native-animal-facts/marine-mammals/whales/humpback-whale), [서호주 수산부](https://marinewaters.fish.wa.gov.au/?p=622)(요약). 가슴지느러미가 몸길이의 3분의 1쯤이고 앞쪽 가장자리와 머리에 혹이 있다.
- 비행기: [고래상어 관광 업체의 설명](https://www.ningaloowhalesharks.com/?p=292)(요약). 이 업체는 Cessna 182를 쓴다. 특정 비행기의 이름과 표시는 넣지 않았다.
- 크릴: 닝갈루의 고래상어가 *Pseudeuphausia latifrons* 떼를 먹는다는 것까지 확인했다. 이 종의 자세한 생김새는 찾지 못해 일반적인 크릴의 모양으로 그렸다.

### 실제와 다르게 그린 것

- 새끼거북, 게, 크릴은 휴대폰에서 읽히도록 실제보다 훨씬 크다. 눈은 모두 크고 둥글게 그렸다.
- 듀공의 입은 실제보다 부드러운 선으로 그렸다.
- 혹등고래가 뛰어올라 도는 길은 화면에 맞게 만든 움직임이며 실제로 잰 것이 아니다.

## 조이의 방과 안쪽 얕은 바다 (2026-12-30)

`ningaloo3-calendar*.mjs`와 `ningaloo1-slow*.mjs`에 새로 받은 모형, 그림, 소리는 없다. 배, 선장, 부이 도형과 야에야마의 만타는 게임에 이미 있는 것이고, 거북, 듀공, 비행기, 조이는 위의 ‘바닷가와 바다의 생물, 사람 모형’의 것이다. 방, 사진, 물, 산호, 풀, 소리는 코드로 만들었다.

## 틀, 노트, 수족관의 영상 (2026-12-30)

- 바닷가 그림(`ningaloo-frame-coast.mjs`), 노트의 옆모습 지도와 달력, 도전 표시, 조이의 쪽(`ningaloo-frame-pictures.mjs`)은 코드로 그린다. 점무늬는 헤엄치는 고래상어와 같은 번호에서 나온다.
- 감태 박사님의 사진은 7번 고래상어의 왼쪽 옆구리다. 팔라우의 끝과 마리아나의 밤하늘에서도 같은 그림을 쓴다.
- 만타의 배 무늬는 `yaeyama3-patterns.mjs`의 첫 무늬다.
- 노트의 카드 그림은 게임의 모형을 작은 스튜디오에서 찍은 것이다.
