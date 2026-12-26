# 모형 출처와 수정

Low Poly Rocks — Michael Hooper
https://sketchfab.com/3d-models/low-poly-rocks-9823ec262054408dbe26f6ddb9c0406e
CC BY 4.0: https://creativecommons.org/licenses/by/4.0/

수정: 떨어진 9덩어리 분리, 원점·높이 정규화, 이미지 재질을 색 재질로 대체, 배치·크기·회전 변경. 원본과 모든 삼각형·법선·UV는 검사·보존했다.

연산호·말미잘·지형은 이 프로젝트의 다각면체 조형이다. 특정 종의 정밀 복원을 뜻하지 않는다.

기존 선장·배·물고기는 Quaternius Pirate Kit 및 Animated Cute Fish Pack(CC0) 원본과 기존 게임의 외형 설정을 이어 쓴다.

공개 실행본의 동봉 조건: `runtime/assets/pirate/LICENSE.txt`, `runtime/assets/fish/LICENSE.txt`, `runtime/vendor/THREE-LICENSE.txt`, `runtime/NOTICE.txt`.


자리돔 형태 시안 — 이 프로젝트에서 새로 만든 다각면체 형상·색·꼬리 움직임. 기존 Quaternius 흰동가리 모형을 변형·개명한 것이 아니다.

형태·서식 참고: 국립수산과학원 e-연구바다 「Chromis notata(자리돔)」, 2026-11-01 본문과 종사진 확인.
https://www.nifs.go.kr/portal/bt/frctA/actionSpeciesSearchView.do?taxonId=10001
종사진은 참고만 했으며 게임 파일에 포함하거나 텍스처로 사용하지 않았다. 정확한 종 판별용 모형·생태 재현을 주장하지 않는다.

귀환 밧줄·나무 가로대·수중 표식·등·밸러스트는 이 프로젝트에서 만든 코드 기반 다각면체 조형이다. 외부 이미지·모델은 추가하지 않았다.

첫 탐사 구역의 능선·골짜기·모래 물길과 먼 지형 연결은 이 프로젝트의 코드 기반 조형이다. 실제 제주 특정 잠수 지점의 측량 복원이 아니다. 외부 모델·텍스처는 추가하지 않았다.


## 작은 정원의 가시복 · 2026-11-03

Quaternius Animated Cute Fish Pack의 기존 Puffer.glb(CC0)를 재사용했다. 원본 모델·스킨·유영 클립을 보존하고 기존 게임의 개별 색·얼룩·눈 재질을 적용했다. 원본 SHA-256: `29ca2dcdb3620fb79129cd788da7ba29b54495b5790fa24d0a3da3d48196e3b6`. 제작자 공식 배포·라이선스: https://quaternius.com/packs/cutefish.html

종의 형태·분포 참고: 국립해양생물자원관 MBRIS 「가시복 Diodon holocanthus」. 제주도 주변 해역 분포, 둥근 몸과 짧은 꼬리, 가시·등의 얼룩·밝은 배를 확인했다. https://www.mbris.kr/pub/marine/tsearch/tsearchDetail.do?spcTxnId=270000005487

사진은 참고만 했으며 복제·텍스처화하지 않았다. 모델은 양식화된 표현이며 정확한 종 판별용 모형이 아니다. 숨기·선장 바라보기·옆모습 보이기는 게임용 연출이며 실제 행동을 재현했다고 주장하지 않는다. 기존 연산호 자산 7군락은 바위 위에 재배치했고 실제 서식지 조사를 복원한 것이 아니다.


자리돔 무료 원본 활용 비교 — 2026-11-03: 보유 공식 BlueTang.blend·ButterflyFish.blend를 Blender 4.5.14에서 원본 자동 스크립트 실행 없이 GLB로 내보냈다. Quaternius Animated Cute Fish Pack(CC0), https://quaternius.com/packs/cutefish.html . BlueTang 원본은 보존하고 chromis-native-model.mjs의 표시 복사본만 윤곽·색·눈을 조정한다. 여섯 원본 클립을 보존하며 유영은 Swimming_Normal을 사용한다. 기존 직접 제작 자리돔과 구분하며 아직 본게임 적용·공개 전이다.


RedSnapper 무채색 자리돔 시안 — 2026-11-03: Quaternius / Poly Pizza, https://poly.pizza/m/BRKfDKwPTv , CC0. 원본 GLB SHA256 0d73784e52fd3c1c5a12a91f8926707697ae4ac2768d5035e3f51100c4859c17. snapper-clay-model.mjs는 표시 복사본의 꼬리·등지느러미를 변형하고 원본 가중치에 연결한 8삼각형의 배 뒤 지느러미를 추가한다. 원본 몸통·뼈대·유영은 보존하며 별도 비교판만 제공한다.

## 제주 해조숲과 정원 · 2026-11-10

감태·모자반류·보라성게의 형상, 바닥 색과 빛무늬·부유 입자는 이번 프로젝트에서 직접 제작했다. 암반은 위 Michael Hooper 원본의 표시 복사본을 재사용하며 위치·축별 크기·색을 조정했다. 기존 승인 연산호·선장·배·물고기 원본은 유지한다.

형태와 서식 근거는 국립해양생물자원관 MBRIS의 [감태](https://www.mbris.kr/pub/marine/tsearch/tsearchDetail.do?spcTxnId=270000021799), [모자반](https://www.mbris.kr/pub/marine/tsearch/tsearchDetail.do?spcTxnId=270000024991), [보라성게](https://www.mbris.kr/pub/marine/tsearch/tsearchDetail.do?spcTxnId=270000008084)를 참고했다. 글의 구조적 특징을 게임용으로 단순화했으며 자료의 사진·이미지를 게임에 복제하거나 텍스처로 사용하지 않았다. 정확한 종 판별용 모형이나 특정 제주 잠수 지점의 복원으로 설명하지 않는다.

경험 설계는 [Matt Nava의 ABZÛ 제작 설명](https://mattnava.com/ABZU)과 [Adam Robinson-Yu의 A Short Hike 개발기](https://blog.playstation.com/2021/08/05/crafting-a-tiny-open-world-a-look-behind-the-scenes-at-the-creation-of-a-short-hike/)를 참고했다. 천천히 생물을 관찰하는 공간과 샛길의 발견 보상이라는 원리를 적용했으며 원작의 모델·맵·음악은 사용하지 않았다.


## 제주 연안의 다양한 이웃 — 2026-11-10

최초 다양화 시안의 네 어류 형상·띠무늬와 부채뿔산호 형상은 이 프로젝트에서 직접 제작했습니다. 이후 아래 디자인 통합에서는 기존 CC0 물고기 자산의 표시 복사본을 변형해 사용했습니다. 참고 자료의 사진·그림은 게임 파일에 넣지 않았습니다. 기존 선장·자리돔·가시복·암석·연산호 자산의 출처와 이용 조건은 위 항목을 유지합니다. 추가 연산호 군락은 기존 승인된 soft-forms.glb를 재사용하며 새 종으로 동정하지 않습니다.

- 제주 출현 근거: [제주 해양수산연구원 2019 마을어장 조사](https://www.jeju.go.kr/jori/reference/report.htm?act=download&category=2615&no=1&seq=1350603)의 검색에 노출된 어류 표. 본문 전체 재접근은 시간 초과였으며 특정 조사 지점·시기의 기록으로 사용했습니다.
- 돌돔: [부산광역시 수산자원연구소](https://www.busan.go.kr/fisheries/frfishpoint01).
- 범돔·용치놀래기: 명정구 박사의 [범돔](https://fishingseasons.co.kr/contents_view_detail.asp?b_no=1623), [용치놀래기](https://fishingseasons.co.kr/contents_view_detail.asp?b_no=1686) 해설과 본문 사진을 형태 비교에 참고했습니다. 사진 파일은 게시하지 않습니다.
- 파랑돔: [Australian Museum](https://australian.museum/learn/animals/fishes/neon-damsel-pomacentrus-coelestis/).
- 부채뿔산호: [국립해양생물자원관](https://www.mbris.kr/pub/marine/tsearch/tsearchDetail.do?spcTxnId=271000000116)의 제주 분포·부채 모양 분지·암반 부착 설명.

제주 연안에서 영감을 받은 가상 해역이며 실제 한 장소의 복원이 아닙니다. 표현 크기·개체 수·군락 밀도·이동·회피는 게임 설계입니다. 자리돔과 연산호를 이 장면의 대표 만남·풍경으로 강조한 것이며 공식 대표종 지정을 뜻하지 않습니다. 새로운 이웃은 발견 수첩의 관찰 대상이고 기존 자리돔 수집 흐름은 유지합니다.


## 네 종의 디자인 통합 — 2026-11-10

사용자가 승인한 돌돔 방향을 탐사에 적용하고 범돔·용치놀래기·파랑돔을 같은 표현으로 다듬었습니다. 기반은 Quaternius / Poly Pizza의 [RedSnapper](https://poly.pizza/m/BRKfDKwPTv), CC0입니다. 원본 GLB와 기존 자리돔·가시복 파일은 보존하며 표시 복사본의 몸·눈·꼬리·추가 지느러미를 종별로 변형합니다. 원본 뼈대와 Swimming_Normal 유영을 종별 24개 자세로 공유하고 가슴지느러미 움직임을 더했습니다.

돌돔은 일곱 세로 띠, 범돔은 높은 옆모습과 비스듬한 띠, 용치놀래기는 암컷의 긴 몸·옆줄·점줄, 파랑돔은 파란 몸과 노란 꼬리를 단순화했습니다. 용치놀래기의 색을 모든 성별·성장 단계의 공통 특징으로 보지 않습니다. 눈·몸의 면·지느러미 선은 기존 생물에 맞춘 게임용 해석이며 정확한 종 판별용 모형이 아닙니다. 사진과 외부 텍스처는 추가하지 않았습니다.


## 잠영판의 네 종 추가 — 2026-12-11

줄도화돔·벵에돔·자바리·방어를 캡틴 다이브 잠영판과 수조·도감에 추가했습니다. 기반은 위 네 종과 같은 Quaternius / Poly Pizza의 [RedSnapper](https://poly.pizza/m/BRKfDKwPTv), CC0이며 새로 내려받은 모형·사진·텍스처는 없습니다. `coastal-fish-models.mjs`에서 표시 복사본의 몸 비율·눈 크기·꼬리 윤곽·색과 무늬만 종별로 바꾸고 원본 뼈대와 Swimming_Normal 유영을 그대로 씁니다.

줄도화돔은 분홍 몸에 눈을 지나는 반 줄·등 쪽 줄·꼬리자루 점, 벵에돔은 검푸른 몸에 비늘 줄마다 놓인 점, 자바리는 긴 갈색 몸의 비스듬한 띠, 방어는 청록 등·밝은 배·노란 옆줄·초승달 꼬리로 단순화했습니다. 형태와 제주 출현은 일반적으로 알려진 내용을 바탕으로 한 게임용 해석이며, 이번 작업에서 종별 자료와 대조하지는 않았습니다. 자료 대조는 다음 다듬기 때 합니다. 정확한 종 판별용 모형이 아니며 크기 비·개체 수·행동(바위틈으로 파고들기 등)은 게임 설계입니다.

## 모든 생물의 둥근 눈 — 2026-12-25

성대·두툽상어·노랑가오리·바다거북·돌고래·어린 물고기의 눈을 돔 종류와 같은 둥근 눈으로 맞췄습니다. 새 눈 부품 `sea-eye.mjs`는 이 프로젝트에서 새로 만든 도형이며, 크기 비율·눈동자와 반짝임의 자리·재질 값은 이미 쓰고 있는 Quaternius / Poly Pizza의 [RedSnapper](https://poly.pizza/m/BRKfDKwPTv)(CC0) 눈을 재어 옮겼습니다. 새로 넣은 모형·사진·텍스처 파일은 없습니다. 몸을 견주려고 내려받은 CC0 모형은 검사 폴더에만 두고 게임에 쓰지 않았습니다.

## 쏠배감펭 모형 — 2026-12-25

쏠배감펭(*Pterois lunulata*)의 몸·뼈대·유영은 Quaternius의 Lionfish를 씁니다. 제작자 Quaternius, 주소 https://poly.pizza/m/czsz9Baw86 (Poly Pizza), 조건 Public Domain (CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/ ), 내려받은 날 2026-12-25. 원본 GLB는 고치지 않고 `assets/Lionfish-source.glb`에 두었으며 SHA256은 a5f3a720efcec68d34afd1677b6e30a7d7577aeb020ace127f561ad3527ab2e2, 삼각형 1,938개, 재질 넷(Lionfish_Fins, Lionfish_Main, Lionfish_Light, Eyes), 뼈 여섯 개, 유영 Swimming_Normal입니다. 사진·텍스처는 쓰지 않았습니다.

`lionfish-model.mjs`가 표시 복사본에서 바꾸는 것은 다음과 같습니다. 막대 모양 등가시와 그 끝, 눈 위의 긴 막대, 작은 가슴지느러미와 그 뿌리의 덩이를 떼어 냅니다(삼각형 620개). 눈은 원본의 반구를 1.15배로 키워 돔들과 같은 눈 재질(`snapper-appearance.mjs`의 흰자·눈동자·반짝임)을 입히고, 눈동자가 흰자 가운데에 오도록 눈과 눈 둘레를 조금 돌립니다. 줄무늬 부채 모양 가슴지느러미 한 쌍과 뿌리에 막이 있는 납작한 등가시 열한 개, 옅은 입 선은 이 프로젝트에서 직접 만들어 원본 뼈대에 붙였습니다. 배 밑을 몸높이의 9% 안에서 줄였고, 색은 붉은갈색과 크림색으로 바꾸었으며 꼬리·뒤쪽 등·뒷지느러미에 두 단계 색과 줄기 선을 넣었습니다. 띠의 수와 자리, 몸의 면, 뼈대와 유영은 원본 그대로입니다.

실제 등가시는 열세 개이고 배지느러미가 한 쌍 있으나, 모형은 등가시 열한 개에 배지느러미가 없습니다(원본에 없음). 가슴지느러미 줄기도 일곱 개로 줄였습니다. 게임용으로 단순화한 표현이며 정확한 종 판별용 모형이 아닙니다.

## 자바리 새 모형과 여섯 종 마무리 — 2026-12-26

게임의 자바리(*Epinephelus bruneus*)는 이제 몸·뼈대·유영에 Quaternius의 Coral Grouper를 씁니다. 제작자 Quaternius, 주소 https://poly.pizza/m/Q2GNw9TRzF (Poly Pizza), 조건 Public Domain (CC0 1.0, https://creativecommons.org/publicdomain/zero/1.0/ ), 내려받은 날 2026-12-25. 원본 GLB는 고치지 않고 `assets/CoralGrouper-source.glb`에 두었으며 SHA256은 b569df4b15d5a7444888b57718a653ada9f5c5e00c80f8879ec7669d2adf8c60, 삼각형 1,588개, 재질 셋(CoralGrouper_Main, CoralGrouper_Fins, Eyes), 뼈 여섯 개(Main1~Main6), 유영 Swimming_Normal입니다. 사진·텍스처는 쓰지 않았습니다.

`grouper-model.mjs`가 표시 복사본에서 바꾸는 것은 다음과 같습니다. 머리 뒤의 몸을 높이 87%, 폭 82%로 줄이고(머리는 96%, 93%) 가슴지느러미 뿌리의 덩이를 몸에 눌러 붙입니다. 꼬리지느러미의 뾰족한 두 끝을 둥근 가장자리로 고칩니다. 짧은 돛 모양의 원본 등지느러미(삼각형 38개)와 뒤쪽 배에 달린 지느러미 한 쌍(삼각형 60개)을 떼어 내고, 앞쪽에 가시 톱니가 있는 긴 등지느러미, 무른 등지느러미 아래의 뒷지느러미 하나, 가슴지느러미 아래의 작은 배지느러미 한 쌍을 직접 만들어 원본 뼈대에 붙였습니다(삼각형 50개). 눈은 원본의 반구를 1.2배로 키워 돔들과 같은 눈 재질(`snapper-appearance.mjs`의 흰자·눈동자·반짝임)을 입히고, 머리 밖으로 나온 높이를 10% 줄였으며, 눈 둘레 테의 뒤쪽 발을 머리를 따라 뒤로 눕혔습니다. 색과 비스듬한 띠는 `coastal-fish-models.mjs`의 예전 자바리와 같은 값입니다. 몸의 면, 뼈대와 유영은 원본 그대로입니다. 지느러미의 수와 자리는 자바리의 일반 형태(등지느러미 가시 11·줄기 14~16, 뒷지느러미 가시 3·줄기 8~9, 둥근 꼬리: [FishBase](https://www.fishbase.se/summary/Epinephelus-bruneus.html))에 맞춘 게임용 단순화이며 정확한 종 판별용 모형이 아닙니다.

같은 날 다섯 종의 모양을 자료에 맞춰 다듬었습니다. 새로 넣은 모형·사진·텍스처는 없습니다.

- 자리돔: 등지느러미를 꼬리자루까지 잇고, 등지느러미가 끝나는 곳의 흰 점을 넣고, 올리브빛 갈색을 조금 맑게 했습니다. 등지느러미 가시 13~14·줄기 11~14, 가슴지느러미 뿌리의 검은 얼룩, 등지느러미 끝의 흰 점은 [FishBase](https://www.fishbase.se/summary/Chromis-notata.html)의 설명을 따랐습니다.
- 방어: 등지느러미를 가시로 된 짧은 앞쪽과 긴 뒤쪽으로 나누고 옆줄의 노란 띠를 조금 넓혔습니다(등지느러미 가시 6~7, 줄기 29~36: [FishBase](https://www.fishbase.se/summary/Seriola-quinqueradiata.html)).
- 가시복: 원본에 없던 등지느러미와 뒷지느러미를 꼬리자루 앞에 하나씩 만들어 붙였습니다(가시 없음, 줄기 13~15씩: [FishBase](https://www.fishbase.se/summary/Diodon-holocanthus.html)).
- 벵에돔: 몸을 낮고 긴 타원으로, 머리를 뭉툭하게, 등지느러미와 뒷지느러미를 낮고 고르게, 꼬리를 조금 더 패게 했습니다. 돌돔은 그대로입니다. 두 종의 몸 높이 비는 FishBase의 그림([돌돔](https://www.fishbase.se/summary/Oplegnathus-fasciatus.html), [벵에돔](https://www.fishbase.se/summary/Girella-punctata.html))을 재어 얻은 값(전체 길이의 약 45%와 35%)을 썼습니다.
