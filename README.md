# 2026 연말 정산소

올해를 정산하고, 2027로 출발하는 곳.

올해(2026)를 월별로 정산해 **영수증**을 받고, 2027을 **여행**으로 계획해 **탑승권**을 받고, 끝까지 마치면 회고와 계획이 합쳐진 **PDF**를 받는 연말 회고·새해 계획 사이트입니다.

- 서버 없는 정적 사이트입니다. 입력한 내용은 브라우저(localStorage)에만 저장되고 어디로도 보내지 않습니다.
- 메뉴의 [백업 저장]으로 JSON 파일을 받아두고, 시작 화면의 [백업 파일로 이어하기]로 불러올 수 있습니다.
- 모바일 기준으로 만들고, PC(1024px 이상)에서는 앞에서 쓴 내용이 오른쪽에 계속 보이는 넓은 화면이 됩니다.

## 구조

| 경로 | 내용 |
| --- | --- |
| `index.html` | 진입점 |
| `css/style.css` | 밤(회고)·낮(계획) 테마, 영수증·탑승권·PDF 쪽 스타일 |
| `js/state.js` | 상태, 자동 저장, 계산 도우미 |
| `js/data.js` | 칩과 선택지 목록 (기획서 8장) |
| `js/retro.js` | 시작 화면과 회고 편 화면 |
| `js/plan.js` | 연결 화면, 계획 편 화면, 탑승권 화면 |
| `js/chart.js` | 12개월 꺾은선 그래프 |
| `js/outputs.js` | 영수증·탑승권 HTML, PNG 저장, PDF 만들기 |
| `js/app.js` | 단계 이동, 입력 처리, 연출 |
| `fonts/`, `vendor/` | 직접 담아둔 글꼴(OFL)과 라이브러리(html2canvas-pro, jsPDF) |

PDF와 이미지는 화면 밖에 A4 크기 쪽을 그린 뒤 html2canvas-pro로 찍어서 jsPDF로 묶습니다. 글꼴을 PDF에 따로 넣지 않고 브라우저가 그린 그대로 쓰기 때문에, 한글이 깨지지 않습니다.

## 테스트

```bash
npx http-server -p 8080 -s . &
node test/e2e.cjs chromium http://localhost:8080/ test-out        # 크롬 엔진
node test/e2e.cjs webkit http://localhost:8080/ test-out iphone   # 사파리 엔진 (아이폰 13 화면)
bash test/ocr-check.sh test-out                                   # PDF·PNG 한글 글자 인식 확인
```

`test/fixture.json`은 예시 기록입니다 (`node test/make-fixture.mjs`로 다시 만들 수 있음). GitHub Actions(`.github/workflows/webkit-test.yml`)가 푸시마다 WebKit으로 전체 단계를 돌리고, 결과 이미지와 PDF를 `webkit-results`로 올립니다.
