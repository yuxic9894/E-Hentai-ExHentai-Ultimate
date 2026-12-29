# E-Hentai Ultimate Downloader

[简体中文](./README.md) | [English](./README.en.md) | [日本語](./README.ja.md) | **한국어**

E-Hentai / ExHentai 갤러리를 Zip 파일로 묶어 다운로드하는 유저스크립트입니다(Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts 지원).

- **버전:** 2.0.38
- **스크립트 파일:** [e-hentai-ultimate-downloader.user.js](./e-hentai-ultimate-downloader.user.js)
- **저장소:** [yuxic9894/E-Hentai-Ultimate-Downloader](https://github.com/yuxic9894/E-Hentai-Ultimate-Downloader)

## 개요

E-Hentai / ExHentai의 갤러리 페이지, 첫 페이지, 목록 페이지 오른쪽 아래에 플로팅 런처와 패널을 표시합니다. 갤러리를 다운로드 목록에 추가한 뒤 순서대로 다운로드하여 Zip 파일로 저장할 수 있습니다. 목록 페이지에서는 개별 갤러리나 페이지 전체를 한 번에 추가할 수 있습니다. 4개 언어 UI, 이미지 뷰어, 계정 상태 표시줄, 분할 보기, 스트리밍 저장을 지원합니다. 자세한 내용은 [CHANGELOG.md](./CHANGELOG.md)를 참고하세요.

## 설치

1. 다음 중 하나의 유저스크립트 관리자를 설치합니다.
   - [Tampermonkey](https://www.tampermonkey.net/) (Chrome / Edge / Firefox / Safari)
   - [Violentmonkey](https://violentmonkey.github.io/) (Chrome / Edge / Firefox)
   - GreaseMonkey (Firefox)
   - [Safari Userscripts](https://github.com/quoid/userscripts) (Safari)
2. 스크립트 설치 URL을 열고 확장 프로그램 안내에 따라 설치를 확인합니다.

   https://raw.githubusercontent.com/yuxic9894/E-Hentai-Ultimate-Downloader/main/e-hentai-ultimate-downloader.user.js

3. 아무 E-Hentai / ExHentai 페이지(갤러리 페이지, 첫 페이지 또는 목록 페이지)를 열면 오른쪽 아래에 "EH 다운로더" 런처 / 플로팅 패널이 표시됩니다.

저장소의 [e-hentai-ultimate-downloader.user.js](./e-hentai-ultimate-downloader.user.js)를 확장 프로그램 관리 페이지로 끌어다 놓거나 확장 프로그램의 "유틸리티 → 파일 가져오기"에서 가져올 수도 있습니다.

### Safari Userscripts 참고

- Safari Userscripts가 제공하는 비동기 `GM.getValue` / `GM.setValue` / `GM.xmlHttpRequest` / `GM.info`를 기능 감지로 사용하며 `unsafeWindow`나 동기 `GM_*`에 의존하지 않습니다.
- 확장 프로그램 설정에서 `e-hentai.org`, `*.e-hentai.org`, `exhentai.org`, `*.exhentai.org`, `hath.network`, `*.hath.network` 및 Tor onion 사이트에 대한 접근을 허용해야 합니다. 업그레이드 후 로드되지 않으면 다시 허용하세요.
- `@connect`는 위의 특정 도메인으로만 제한되며 임의 도메인에 대한 교차 출처 권한을 요청하지 않습니다.

## 기능

- **플로팅 런처와 패널**: 오른쪽 아래 런처에 다운로드 진행률 / 대기열 / 실패 상태를 표시하며 클릭하면 패널이 열립니다. 탭은 "현재 갤러리 / 이 페이지의 갤러리 / 다운로드 목록 / 설정" 4개이며 첫 번째 탭은 페이지 유형에 따라 바뀝니다. 패널 열기 / 최소화 / 확대 상태는 페이지를 이동해도 유지됩니다.
- **영구 다운로드 목록**: 새로고침, 페이지 이동, 탭 전환 후에도 유지됩니다(최대 200개). 시작 / 일시정지 / 재개 / 재시도 / 제거 / 완료 항목 지우기 / 전체 지우기를 지원합니다. 상태 줄에 카테고리, 전체 페이지 수, 필터링된 페이지 수, 예상 비용을 표시하며 분할 보기와 항목별 인라인 상세를 지원합니다.
- **페이지 범위**: `-10`, `14-20`, `!8`, `30-40/2`, `70-` 등의 범위와 페이지별 제외를 지원합니다. 선택은 목록 항목별로 저장되고 선택한 페이지만 다운로드하며 예상 비용도 선택 내용에 따라 계산됩니다.
- **목록 페이지 지원**: 첫 페이지, 검색, 태그 등 목록 페이지의 썸네일 / 확장 / 컴팩트 / 미니멀 보기에 "＋", 눈 모양 뷰어 버튼, "이 페이지 모두 추가"를 삽입합니다. 눈 아이콘을 누르면 뷰어가 열리고 "이 페이지의 갤러리"가 보고 있는 항목 전체를 화면 중앙에 맞춰 부드럽게 스크롤합니다(처음과 마지막 항목은 범위를 넘지 않고 가장자리에서 멈춥니다).
- **썸네일과 페이지별 미리 읽기**: CSS 스프라이트 표지와 페이지 썸네일을 파싱해 표시 영역에 맞게 확대/축소합니다. 큰 갤러리는 현재 페이지를 먼저 불러온 뒤 2초 간격으로 다음 페이지를 미리 읽고, 페이지를 넘기거나 이동할 때 필요에 따라 불러옵니다.
- **이미지 뷰어**: 썸네일이나 목록 페이지의 눈 아이콘으로 전체 화면 뷰어를 엽니다. 3가지 모드(썸네일 / 1280x 축소 이미지 / 원본), 하단 필름스트립, 갤러리 전환(`↑/↓` 및 필름스트립 표지), 앞뒤 1~10장 미리 불러오기(기본 5장), 원본용 40개 / 100 MB LRU 캐시를 제공합니다.
- **계정 상태 표시줄**: 이미지 할당량, IP 상태, 캐시 업데이트 시각을 표시하고 수동으로 새로고침할 수 있습니다. 기본으로 펼쳐지며 5초 후 자동으로 접히고, 탭 바 오른쪽의 상태 버튼으로 다시 펼칠 수 있습니다.
- **Zip 다운로드**: 전체 또는 선택한 이미지를 동시에 다운로드해 Zip으로 묶습니다. 페이지는 도착하는 대로 STORE Zip에 스트리밍 기록되며(피크 메모리 약 1×, JSZip 전체 복사 없음), 단일 Zip 안전 임계값(기본 768 MB, 기기 메모리에 따라 조정)을 초과하면 `이름.part1.zip`, `이름.part2.zip`…으로 자동 분할되어 저장 후 순차적으로 해제됩니다. Blob 출력과 File System Access 스트리밍 저장을 지원하며(압축 레벨 > 0이면 배치별 JSZip DEFLATE 사용), 수동 분할이 필요 없습니다.
- **동시성과 재시도**: 동시 다운로드 수, 제한 시간, 저속 시 중단, 재시도 횟수를 설정할 수 있습니다. 실패한 페이지는 자동으로 재시도하고 네트워크 오류 시 노드를 다시 가져옵니다.
- **번호와 이름 지정**: 이미지에 번호를 붙이고 구분자를 설정할 수 있습니다. 폴더와 Zip 파일 이름은 `{gid}`, `{token}`, `{title}`, `{subtitle}`, `{category}`, `{uploader}`를 지원하며 기본 템플릿은 `{subtitle} `입니다.
- **진행률과 복구**: 진행률, 속도, 다운로드한 크기, 성공 / 실패 / 대기 개수, 페이지별 목록을 표시합니다. 일시정지 / 재개, 취소 시 다운로드한 이미지 저장, 실패 페이지 재시도, 단일 이미지 중단을 지원합니다.
- **설정과 언어**: 동시성, 제한 시간, 재시도, 번호, 이름 지정, 압축 수준, 스트리밍 저장, 테마, 언어, 뷰어, 이미지 다운로드 방식 등의 설정은 변경 즉시 자동 저장됩니다. 표시 언어는 "자동(브라우저 따르기) / 简体中文 / English / 日本語 / 한국어"를 지원합니다.
- **테마와 호환성**: 라이트 / 다크 / 시스템 테마와 Shadow DOM 스타일 격리를 지원합니다. Tampermonkey / Violentmonkey / GreaseMonkey / Safari Userscripts와 호환됩니다.

## 개발

Node.js가 필요합니다(CI는 Node 24 사용).

```bash
npm install
npm run build   # esbuild로 e-hentai-ultimate-downloader.user.js 생성
npm test        # Vitest (jsdom)
npm run lint    # ESLint
npm run check   # lint + test + build + 메타데이터 검증 + 빌드 결과물 일치 확인
```

- 빌드 결과물은 `esbuild.config.mjs`가 `src/main.js`에서 번들하며 메타데이터는 `src/meta.js`, JSZip 3.10.2는 npm 의존성에서 포함됩니다. 결과물을 직접 수정하지 말고 소스 변경 후 `npm run build`를 실행해 결과물을 커밋하세요.
- `npm run check`는 `scripts/check-userscript.mjs`를 실행해 메타데이터와 빌드 결과물 일치 여부를 검증합니다.

### 프로젝트 구조

```text
src/
  meta.js              유저스크립트 메타데이터 블록
  main.js              진입점, 페이지 판별, 대기열 구성
  core/                파싱, 스케줄링, 네트워크, Zip / 스트리밍 저장, 다운로드 목록, 설정, 이름 지정 등
  ui/                  Shadow DOM 패널, 목록 페이지 주입, 뷰어, 썸네일, 스타일
  i18n/                zh-CN / en / ja / ko 언어 테이블
  vendor/              Tampermonkey 요청 패치
tests/                 Vitest(jsdom) 단위 테스트 및 스모크 테스트
scripts/               check-userscript.mjs 메타데이터 검증
```

## 감사의 말

- 기능 참고: [ccloli/E-Hentai-Downloader](https://github.com/ccloli/E-Hentai-Downloader), 원저작자 [864907600cc](https://github.com/ccloli).
- [JSZip](https://github.com/Stuk/jszip) v3.10.2 포함; 파일 저장에는 네이티브 Blob 다운로드와 File System Access API를 사용합니다.
- 다운로드 패널 일부는 [JingJang/E-Hentai-Downloader](https://github.com/JingJang/E-Hentai-Downloader)를 참고했습니다.

## 라이선스

이 프로젝트는 [GPL-3.0](./LICENSE) 라이선스를 따르며 전체 조항은 [LICENSE](./LICENSE)를 참고하세요.

이 스크립트는 GPL-3.0 저작물의 파생 버전이므로 재배포하거나 수정할 때 GPL-3.0 라이선스와 원저작자 표기를 유지해야 합니다.
