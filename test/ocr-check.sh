#!/usr/bin/env bash
# 만들어진 PDF·PNG를 글자 인식(OCR)해서 한글이 제대로 찍혔는지 확인합니다.
set -u
OUT="$1"
cd "$OUT"
pdfinfo report.pdf | tee pdfinfo.txt
pdftoppm -r 160 -png report.pdf page
fail=0
ocr() { tesseract "$1" stdout -l kor+eng --psm "$2" 2>/dev/null | tr -d ' \n'; }
check() { # 파일, 찾을 낱말...
  local f="$1"; shift
  # 원본 + 흑백 고대비 + 반전(어두운 바탕용) + 크기 바꾼 것까지 모두 읽어서 합침
  convert "$f" -colorspace Gray -normalize -threshold 55% "${f%.png}-bw.png"
  convert "$f" -colorspace Gray -negate -normalize -threshold 45% "${f%.png}-neg.png"
  convert "$f" -colorspace Gray -resize 50% -normalize "${f%.png}-half.png"
  # 표지의 큰 글자는 작게 줄여야 더 잘 읽힘
  convert "$f" -colorspace Gray -resize 33% -normalize -threshold 60% "${f%.png}-small.png"
  local txt=""
  for v in "$f" "${f%.png}-bw.png" "${f%.png}-neg.png" "${f%.png}-half.png" "${f%.png}-small.png"; do
    txt+="$(ocr "$v" 6)$(ocr "$v" 11)"
  done
  for w in "$@"; do
    if [[ "$txt" == *"$w"* ]]; then echo "OK   $f: $w"; else echo "FAIL $f: $w"; echo "     읽힌 글자: ${txt:0:300}"; fail=1; fi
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
