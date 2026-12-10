#!/usr/bin/env bash
# 만들어진 PDF·PNG를 글자 인식(OCR)해서 한글이 제대로 찍혔는지 확인합니다.
set -u
OUT="$1"
cd "$OUT"
pdfinfo report.pdf | tee pdfinfo.txt
pdftoppm -r 110 -png report.pdf page
fail=0
check() { # 파일, 찾을 낱말...
  local f="$1"; shift
  tesseract "$f" "${f%.png}" -l kor+eng --psm 6 >/dev/null 2>&1
  local txt; txt="$(tr -d ' \n' < "${f%.png}.txt")"
  for w in "$@"; do
    if [[ "$txt" == *"$w"* ]]; then echo "OK   $f: $w"; else echo "FAIL $f: $w"; fail=1; fi
  done
}
check receipt.png 연말정산소 바다달 소계 합계
check boarding-tall.png 탑승권 단단함 바다달
check page-01.png 파도 단단함
check page-02.png 연말정산소 소계
check page-04.png 버티던겨울
check page-08.png 돌아보기
p=$(ls page-*.png | tail -2 | head -1); check "$p" 열어보세요
q=$(ls page-*.png | tail -1); check "$q" 직접써보세요
exit $fail
