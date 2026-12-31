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

## 2장의 생물 (2026-12-29)

`yaeyama2-life.mjs`가 여는 모형이다. 외부 사진·텍스처·소리 파일은 넣지 않았다. 생김새를 확인한 사진은 작업 기록에 주소만 적었고 게임에 넣지 않았다.

| 모형 | 파일 | 출처와 조건 |
| --- | --- | --- |
| 주황 흰동가리(*Amphiprion ocellaris*), 흰동가리(*Amphiprion clarkii*) | `../faceted-habitat/yaeyama2-fish.mjs`, `../faceted-habitat/assets/clownfish-swim.glb` | Quaternius / Poly Pizza의 [Clownfish](https://poly.pizza/m/769fHo3eEB), CC0 1.0. 무늬, 눈, 몸의 비례를 코드로 바꾸었다. |
| 깃대돔(*Zanclus cornutus*) | 같은 파일, `../faceted-habitat/assets/moorish-idol-swim.glb` | Quaternius / Poly Pizza의 [Moorish Idol](https://poly.pizza/m/M0UX3rVvNX), CC0 1.0. 몸을 높이고 등지느러미 끝의 긴 줄은 코드로 만들었다. |
| 나비고기(*Chaetodon auripes*) | 같은 파일, `../faceted-habitat/assets/butterflyfish-swim.glb` | Quaternius / Poly Pizza의 [Butterfly Fish](https://poly.pizza/m/s2MkBeSzGy), CC0 1.0. 주둥이를 줄이고 몸을 둥글게 했다. |
| 청줄청소놀래기(*Labroides dimidiatus*) | 같은 파일, `../faceted-habitat/assets/royal-gramma-swim.glb` | Quaternius / Poly Pizza의 [Royal Gramma](https://poly.pizza/m/e8u2OQ9Quz), CC0 1.0. 몸을 길게 늘이고 무늬를 바꾸었다. |
| 촉수가 긴 말미잘(*Radianthus crispa*), 융단 같은 말미잘(*Stichodactyla gigantea*) | `../faceted-habitat/yaeyama2-anemone.mjs` | 코드로 만든 도형. 외부 파일을 옮겨 쓰지 않았다. |
| 손놀이의 그물, 돌담 돌, 유리 물통 | `yaeyama2-net.mjs`, `yaeyama2-wall.mjs`, `yaeyama2-storm.mjs` | 코드로 만든 도형. 외부 파일을 옮겨 쓰지 않았다. |

네 `-swim.glb`는 내려받은 파일에서 쓰지 않는 동작 다섯 개와 법선만 덜어 낸 것이다. 몸의 모양, 뼈대, 헤엄 동작은 원본 그대로다. 원본의 SHA-256:

| 원본 | SHA-256 |
| --- | --- |
| Clownfish | `d1d0b1f83848337299ef163b7ec5b207b5c34e3933da1367000e1dcd6d856bf1` |
| Moorish Idol | `c3d0a6f7f71f22ff1474abc792512c7b202970bfbf5d6776ca3f868d408455ac` |
| Butterfly Fish | `d43e7f55ae3fff23dd48c09661382836b1498f773c561f486d9a0277d0590853` |
| Royal Gramma | `3d811bd8d331eff1c6f8a80e27d4ddcd1d2cb4ca0afc5832ee8b9ea3c47fff50` |

### 무료 모형을 찾아본 기록

Poly Pizza에서 clownfish, clown fish, butterfly fish, butterflyfish, moorish idol, anemone, sea anemone, cleaner wrasse, wrasse, tropical fish, fish로 찾았다.

- 말미잘: 「Anemone」 셋과 「Sea anemone」 하나를 확인했는데 모두 CC-BY 3.0이라 쓰지 않았다.
- 흰동가리: 같은 묶음의 「Zebra Clown Fish」(CC0)는 「Clownfish」와 몸이 거의 같아 파일을 하나만 쓴다. 다른 「Clownfish」 하나는 CC-BY 3.0이었다.
- 청줄청소놀래기: 맞는 모형이 없어 몸이 가장 긴 CC0 물고기를 바꾸었다.

## 3장의 생물 (2026-12-29)

`yaeyama3-life.mjs`가 여는 모형이다. 외부 사진·텍스처·소리 파일은 넣지 않았다. 생김새를 확인한 사진은 작업 기록에 주소만 적었고 게임에 넣지 않았다.

| 모형 | 파일 | 출처와 조건 |
| --- | --- | --- |
| 비늘돔 무리(*Scarus rivulatus*), 화려한 것과 수수한 것 | `../faceted-habitat/yaeyama3-parrot.mjs`, `../faceted-habitat/assets/parrot-fish-body.glb` | Quaternius / Poly Pizza의 [Parrot Fish](https://poly.pizza/m/lj0WFfJkbb), CC0 1.0. 몸의 비례, 지느러미, 무늬, 눈, 움직임을 코드로 바꾸었다. |
| 점쏠배감펭(*Pterois volitans*) | `../faceted-habitat/yaeyama3-lionfish.mjs`, `../faceted-habitat/assets/Lionfish-source.glb` | 제주의 쏠배감펭과 같은 Quaternius / Poly Pizza의 Lionfish, CC0 1.0. 파일은 그대로 두고 몸과 꼬리만 가져왔다. 가슴지느러미, 등의 가시, 눈 위의 돌기, 줄과 점은 코드로 만들었다. |
| 작은 문어(*Abdopus aculeatus*)와 비슷한 돌 | `../faceted-habitat/yaeyama3-octopus.mjs` | 코드로 만든 도형. 외부 파일을 옮겨 쓰지 않았다. |
| 손놀이의 부표와 밧줄, 배 무늬 맞추기, 밤의 산호와 조개 | `yaeyama3-moor.mjs`, `yaeyama3-spots.mjs`, `yaeyama3-bloom.mjs`, `yaeyama3-bloom-art.mjs` | 코드로 만든 도형. 외부 파일을 옮겨 쓰지 않았다. |

`parrot-fish-body.glb`는 내려받은 파일에서 모양만 남긴 것이다. 뼈대, 동작, 법선, 검은 눈알을 덜어 냈다. 원본의 SHA-256은 `328931f51055a7deb1d44dbb6a16c9973fc83718ff2fa82550a3c0cda8306f76`이다.

### 무료 모형을 찾아본 기록

Poly Pizza에서 octopus, parrotfish, parrot fish, lionfish, lion fish, squid로 찾았다.

- 비늘돔: 「Parrot Fish」(CC0)를 썼다. 같은 묶음의 「Humphead」(CC0)는 이마 혹이 있어 다른 물고기다.
- 점쏠배감펭: 「Lionfish」(CC0)는 이미 게임에 있다. 「Black Lion Fish」(CC0)는 색만 다르다.
- 문어: 살아 있는 모습의 문어는 모두 CC-BY였다. CC0인 「Dead Octopus」는 다리가 짧고 눈이 가위표이며, 「Tentacle」 둘은 다리 하나뿐이라 팔이 긴 이 문어로 바꿀 수 없었다.

## 3장의 만타와 바위 (2026-12-29)

| 쓰는 것 | 파일 | 출처와 바꾼 점 |
| --- | --- | --- |
| 만타(*Mobula alfredi*) | `yaeyama3-manta.mjs`, `../faceted-habitat/assets/manta-rest.glb` | Quaternius / Poly Pizza의 [Manta ray](https://poly.pizza/m/yzD8b7ZHZm), CC0 1.0. 날개를 넓히고 면을 잘게 나누었다. 머리지느러미와 날개 윤곽을 고치고, 눈은 게임의 둥근 눈으로 바꾸었다. 날갯짓은 셰이더가 접고 편다. |
| 배의 점 무늬 넷 | `yaeyama3-patterns.mjs` | 새로 정한 무늬다. 실제 만타 한 마리의 무늬를 옮기지 않았다. |
| 모래 바닥, 큰 바위, 낮은 바위, 부표 줄과 그림자 | `yaeyama3-rock.mjs`, `yaeyama3-land.mjs` | 코드로 만든 도형. 산호는 1장의 산호 모양을 그대로 쓰고 색만 바꾸었다. |
| 청줄청소놀래기, 깃대돔, 나비고기, 파랑점자돔 | 1장과 2장의 파일 | 위의 1장과 2장 표에 적은 것과 같다. |

`manta-rest.glb`는 내려받은 파일에서 뼈대, 헤엄 동작, 법선을 덜어 내고 가만히 있는 모양만 남긴 것이다. 원본의 SHA-256은 `32597a7752bac30dfceec15d2702e1fe4065f1f5cccc7ddd8e8196cb6fc2d51b`다.

Poly Pizza에서 manta ray, manta로 찾았다. 다른 만타 넷(1QRHYh5MF4K, 675H-fzHW3-, 8oMbCGcf5Tk, eOwLJiwAPJe)은 CC-BY 3.0이라 쓰지 않았다. 생김새는 사진으로 확인했고 사진은 게임에 넣지 않았다.

## 3장과 4장의 밤 (2026-12-29)

외부 모형, 사진, 소리는 넣지 않았다.

| 쓰는 것 | 파일 | 출처와 바꾼 점 |
| --- | --- | --- |
| 손에 드는 등불 | `yaeyama3-lantern.mjs` | 코드로 만든 도형. 이 게임의 할아버지 그림(`talk-grandpa.webp`) 벽에 걸린 놋쇠 등을 따랐다. |
| 물가에 선 할아버지 | `grandpa-body.mjs` | 나기 모형(`nagi-rigged.glb`)의 뼈대와 얼굴, 손, 신발을 어른 크기로 고쳐 쓰고, 모자, 수염, 머리카락, 옷은 코드로 만들었다. 같은 그림의 초록 납작모자, 흰 수염과 흰 눈썹, 주황 조끼, 흰 셔츠를 따랐다. |
| 달빛, 등불빛과 그림자, 물에 비친 달, 달빛 줄기 | `yaeyama3-night.mjs` | 코드로 쓴 셰이더. 달이 놓인 자리는 그림의 짜임을 위해 정한 것이고 그날의 실제 방위와 높이가 아니다. |
| 떠오르는 산호 알, 알의 띠 | `yaeyama4-eggs.mjs`, `yaeyama4-cast.mjs` | 코드로 만든 알갱이. 실제 알 덩이는 지름 1mm쯤이며 보이도록 크게 그렸다. |

등불을 새로 만든 까닭: CC0 등불로 Kay Lousberg의 「Lantern」, 「Hanging Lantern」, 「Post Lantern」과 JMHDE의 「Lantern」을 찾았다. 앞의 셋은 네모난 쇠 등이고 뒤의 하나는 종이 등이라, 그림의 둥근 놋쇠 등과 맞지 않았다. 유리만 따로 빛나고 덮개를 내려 빛을 가려야 하는 까닭도 있었다.

## 4장의 낮과 손놀이 (2026-12-29)

| 모형 | 파일 | 출처와 조건 |
| --- | --- | --- |
| 해포리고기(*Abudefduf vaigiensis*), 노랑거북복(*Ostracion cubicum*) | `yaeyama4-fish.mjs`, `../faceted-habitat/assets/RedSnapper-source.glb` | Quaternius / Poly Pizza의 [RedSnapper](https://poly.pizza/m/BRKfDKwPTv), CC0. 눈과 헤엄 동작을 쓰고 몸, 지느러미, 무늬는 코드로 만들었다 |
| 마을 사람 여섯 | `yaeyama4-villager.mjs`, `yaeyama4-wardrobe.mjs`, `../faceted-habitat/assets/nagi-rigged.glb` | 이 게임을 위해 만든 나기 모형. 얼굴, 머리, 옷은 코드로 바꾸었다 |
| 산호의 알, 거품, 받침과 틀, 손 씻기·돋보기·쪽 바꾸기의 물건 | `yaeyama4-eggs.mjs`, `yaeyama4-plates.mjs`, `yaeyama4-hands-shapes.mjs` 등 | 코드로 만든 도형 |

## 보너스 장면 구메섬 (2026-12-29)

외부 모형, 사진, 소리는 넣지 않았다.

| 쓰는 것 | 파일 | 출처와 바꾼 점 |
| --- | --- | --- |
| 큰 바위와 바위틈, 바닥, 붙어 사는 것, 하얀 점 | `yaeyama5-rock.mjs`, `yaeyama5-land.mjs` | 코드로 만든 도형. 실제 다이빙 장소의 모양을 옮기지 않았고, 장소는 ‘구메섬’으로만 적는다. |
| 깃대돔, 나비고기, 파랑점자돔 | `yaeyama5-fish.mjs` | 1장과 2장의 파일. 위의 1장과 2장 표에 적은 것과 같다. |
| 해골 판다 멍게(*Clavelina ossipandae*)와 돋보기 손놀이의 바위 | `yaeyama5-panda.mjs`, `yaeyama5-panda-wall.mjs`, `yaeyama5-look.mjs` | 코드로 만든 도형과 셰이더. 생김새는 아래 논문의 설명과 사진으로 확인했고 사진은 게임에 넣지 않았다. |

카드와 대화의 사실은 새 종으로 이름을 붙인 논문에서 옮겼다. Hasegawa, N. & Kajihara, H. (2024), “Graveyards of Giant Pandas at the Bottom of the Sea? A Strange-Looking New Species of Colonial Ascidians in the Genus *Clavelina* (Tunicata: Ascidiacea)”, *Species Diversity* 29(1): 53–64, <https://doi.org/10.12782/specdiv.29.53>.
