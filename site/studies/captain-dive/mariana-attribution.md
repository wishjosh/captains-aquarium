# 마리아나 해구: 가져온 것과 만든 것

| 쓰는 곳 | 파일 | 출처 | 사용 조건 | 고친 점 |
| --- | --- | --- | --- | --- |
| 심해아귀 | `../faceted-habitat/assets/Anglerfish-source.glb` (182,328바이트, sha256 `cf839231b3e84a88ca9b57163c9e67183ba8ff12ef3823638137ddfda37434c0`) | “Anglerfish”, Quaternius, <https://poly.pizza/m/MRjSlwCjHM> (2026-12-30 확인) | CC0 1.0 | 파일은 받은 그대로다. 화면에 올릴 때 여섯 조각을 하나로 합치고, 이빨을 빼고, 등은 파랗고 배는 분홍인 색으로 바꾸고, 눈을 이 게임의 둥근 흰 눈으로 칠하고, 입꼬리를 올리고, 볼과 등의 작은 혹 셋을 더한다. |
| 진 | `../faceted-habitat/runtime/assets/pirate/kid-captain-rigged.glb` | 지금 게임의 선장 | 지금 게임과 같음 | 없음 |

잠수정, 빗해파리, 관해파리, 물과 하늘, 별, 배, 해구의 비탈과 바닥, 집게와 바구니, 빛, 소리는 이 게임의 코드로 만들었다(`mariana-*.mjs`). 배는 특정한 배를 본뜨지 않았다. 부이는 지금 게임의 도우미 로봇(`reef-robot.mjs`)이다.

생김새는 아래 글로 확인했고 사진은 저장하지 않았다.

- 심해아귀 암컷(*Cryptopsaras couesii*): <https://fishesofaustralia.net.au/home/species/3424>, <https://en.wikipedia.org/wiki/Triplewart_seadevil>
- 관해파리: <https://en.wikipedia.org/wiki/Marrus_orthocanna>, <https://www.mbari.org/animal/red-siphonophore/>
- 빗해파리: <https://en.wikipedia.org/wiki/Ctenophora>

## 깊은 곳의 생물 여섯과 바닥의 물건 둘 (`mariana-life2*.mjs`)

여덟 모형은 모두 이 게임의 코드로 만들었다. 내려받은 모형과 그림은 없다. 색은 `palette.mjs`의 `mariana`에 있다.

2026-12-30에 Poly Pizza에서 먼저 찾았다.

- 새우 셋(/m/fZwM-PXohV6, /m/bJuMb8iSEZX, /m/5HI1OYII63P), 해파리 둘(/m/dA5osnS0Rzj, /m/5PxIqPamrag), 장어 둘(/m/eRb-GgLCnA7, /m/dDzthiG8nr9)은 CC-BY라 쓰지 않았다.
- Quaternius의 CC0 `Blobfish`(/m/7Jh8vsARfN)와 `Tetra`(/m/l6AhogdZHe)는 몸의 꼴이 꼼치와 샛비늘치와 달라 쓰지 않았다. CC0 봉지는 종이봉투, 자루, 묶은 쓰레기봉투였다. 해삼과 커다란 홑세포 생물의 모형은 찾지 못했다.

생김새는 아래 글로 확인했고 사진은 저장하지 않았다.

| 모형 | 글 | 글에서 가져온 것 | 게임의 표현 |
| --- | --- | --- | --- |
| 마리아나 꼼치 `snailfish` | [이름을 붙인 논문](https://mapress.com/zt/article/download/zootaxa.4358.1.7/13080) | 분홍빛 흰 몸, 투명한 피부로 비치는 간·위·근육과 주황색 유문수, 둥글고 뭉툭한 주둥이, 가로로 넓은 입, 둘로 갈라진 가슴지느러미, 등과 배의 긴 지느러미 | 눈을 키우고 입꼬리와 볼을 더했다. 꼬리 끝을 길게 했다. 아가미의 붉은 줄은 짐작이다 |
| 옆새우 `amphipod` | [옆새우목](https://en.wikipedia.org/wiki/Amphipoda) | 옆으로 납작하고 마디진 몸, 등딱지 없음, 앞다리는 앞으로 뒷다리는 뒤로 | 색과 눈의 크기. *Hirondellea gigas*만의 생김새를 적은 글은 찾지 못했다 |
| 도끼고기 `hatchet` | [호주의 물고기](https://fishesofaustralia.net.au/home/family/287), [우즈홀 해양연구소](https://twilightzone.whoi.edu/explore-the-otz/creature-features/hatchetfish/) | 납작하고 깊은 은빛 몸, 배에 줄지은 빛, 위를 향한 눈, 세로로 선 입 | 빛의 개수와 깜박임 |
| 샛비늘치 `lantern` | [샛비늘치과](https://en.wikipedia.org/wiki/Lanternfish) | 뭉툭한 머리, 큰 눈, 갈라진 꼬리, 꼬리 앞의 작은 지느러미, 몸 아래쪽의 작은 빛들 | 빛의 자리는 어느 한 종의 것이 아니다 |
| 왕관해파리 `atolla` | [우즈홀 해양연구소](https://www.whoi.edu/ocean-learning-hub/ocean-facts/atolla-jellyfish), [몬터레이만 수족관연구소](https://www.mbari.org/?p=83348) | 우산의 깊은 고랑, 붉은 몸, 유난히 긴 촉수 하나, 바람개비처럼 도는 푸른빛 | 놀라지 않았을 때의 옅은 빛, 팔 셋의 바람개비 |
| 해삼 `holothurian` | [바다돼지 무리](https://en.wikipedia.org/wiki/Elpidiidae) | 비치는 몸, 다리처럼 쓰는 굵고 긴 관족, 등 위로 선 관족, 입 둘레의 짧고 굵은 촉수 | 색, 다리의 수, 비치는 진흙 띠. 눈은 없다 |
| 커다란 홑세포 생물 `xeno` | [제노피오포어](https://en.wikipedia.org/wiki/Xenophyophorea) | 바닥의 알갱이를 붙여 만든 집, 복잡하게 접힌 꼴 | 접힌 판의 수와 색. 움직이지 않는다 |
| 비닐봉지 `bag` | - | - | 글자와 상표가 없다 |
