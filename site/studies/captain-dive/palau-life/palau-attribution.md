# 팔라우의 생물과 사람 모형 출처

게임에 들어 있던 모형 두 개와 게임 코드로 만들었다. 외부 모형이나 사진, 텍스처를 새로 넣지 않았다.

| 대상 | 바탕과 사용 조건 | 바꾼 부분 |
| --- | --- | --- |
| 큰 놀래기·붉은 큰 돔·비늘돔·밤 물고기·만다린피시 | Quaternius의 [Red Snapper](https://poly.pizza/m/BRKfDKwPTv), [Animated Cute Fish Pack](https://quaternius.com/packs/cutefish.html). [CC0](https://creativecommons.org/publicdomain/zero/1.0/). 게임에 있는 `../faceted-habitat/assets/RedSnapper-source.glb` | 헤엄 동작 `Swimming_Normal`에서 몸과 꼬리의 회전을 읽는다. 눈과 피부는 게임의 `yaeyama3-skin.mjs`를 이용했다. 몸의 단면과 지느러미, 입, 무늬는 종별로 새로 정했다. |
| 실스와 할머니 | 게임에서 진과 같은 뼈대로 만든 나기 `../faceted-habitat/assets/nagi-rigged.glb`와 `yaeyama4-villager.mjs`. 진의 바탕인 Quaternius Pirate Kit은 CC0. [기존 선장 기록](../../faceted-habitat/ATTRIBUTION.md)과 [나기 기록](../yaeyama-attribution.md) 참조 | 머리와 피부, 긴소매 옷과 신발을 바꿨다. 실스의 손짓과 미끄러지기, 할머니의 모자와 바구니는 새로 만들었다. 같은 과제의 대화 그림(`pal-faces 6664f028`) 중 실스 가안과 할머니를 눈으로 참고했다. 그림 파일을 입히지 않았다. |
| 해삼·보름달물해파리 | 이 게임을 위해 코드로 만든 형상 | 해삼의 몸을 따라 움직이는 주름과 등무늬, 해파리의 납작한 우산과 네 고리, 수직 움직임을 만들었다. |
| 해파리를 먹는 말미잘 | 게임에서 직접 만든 `../faceted-habitat/yaeyama2-anemone.mjs` | 원반과 촉수의 동작을 쓰고 촉수를 가늘고 성기게 바꿨다. |

[Quaternius의 물고기 모음](https://poly.pizza/bundle/Animated-Fish-Bundle-44zhHN1UbT)과 [Poly Pizza의 해파리 검색 결과](https://poly.pizza/search/jellyfish)도 살폈다. 같은 게임의 물고기와 눈 모양을 맞추고, 생물마다 움직여야 하는 부분을 따로 다룰 수 있는 기존 모형과 코드를 우선했다.

## 사진에서 본 특징

사진은 눈으로만 대조했다. 아래 링크는 사진 자료의 위치다. 사진 사용 권리는 각 원저작자에게 있다. 색은 물속 빛과 촬영 조건에 따라 달랐다. 게임에서는 `palette.mjs`의 색으로 단순화하고 눈을 크게 키웠다.

| 생물 | 사진에서 참고한 부분 |
| --- | --- |
| *Cheilinus undulatus* | [팔라우 옆모습](https://reefguide.org/pixhtml/humpheadwrasse1.html)의 긴 등과 둥근 꼬리, [얼굴 사진](https://www.starfish.ch/collection/wrasses.html)의 이마, 입술과 물결무늬 |
| *Lutjanus bohar* | [Fishes of Australia](https://fishesofaustralia.net.au/home/species/551)의 붉은 기운과 지느러미, [옆모습](https://en.wikipedia.org/wiki/Lutjanus_bohar)의 꼬리와 머리 비율 |
| *Holothuria scabra* | [사육 사진의 어린 개체](https://www.aquapublisher.com/index.php/ijms/article/html/3978/)와 [등무늬 사진](https://en.wikipedia.org/wiki/Holothuria_scabra)의 짧은 가로줄과 밝은 배 |
| *Bolbometopon muricatum* | [Red Sea Creatures](https://www.redseacreatures.com/taxon/fishes/bony-fishes/parrotfishes/green-humphead-parrotfish)의 가파른 이마와 밝은 부리, [옆모습](https://www.naturepl.com/stock-photo-bumphead-parrotfish-bolbometopon-muricatum-malaysia-nature-image01237050.html)의 녹색 몸 |
| *Myripristis murdjan* | [BioObs](https://bioobs.fr/blog/fiche-espece/?id_espece=1770)의 큰 눈, 아가미 뒤 어두운 띠, 밝은 비늘 |
| *Synchiropus splendidus* | [Sabang 수중 사진](https://www.nies.ch/gal/diving/philippines09/index.de.php/image2009a5070)의 주황·청록 얼룩과 부챗살, 높은 눈 |
| *Entacmaea medusivora* | [Undersea Productions의 팔라우 수중 장면](https://www.underseaproductions.com/stock-footage/jellyfish-eating-anemone-entacmaea-medusivora-rest-landlocked-isolated-brackish-lagoon-close-hd-video-32679/)에 보이는 가늘고 흰 촉수 |
| *Aurelia* sp. | [iNaturalist의 속 자료](https://www.inaturalist.org/taxa/48329-Aurelia)에 보이는 얕은 우산, 네 고리와 가장자리 술. 팔라우 개체의 종이나 색까지 확정하지 않았다. |
