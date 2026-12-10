// 칩과 선택지 목록 (기획서 8장)

export const EMO_GROUPS = [
  { id: 'pos', label: '긍정', items: ['설렘', '뿌듯함', '즐거움', '감사', '기대', '자신감', '후련함'] },
  { id: 'calm', label: '평온', items: ['평온', '안정', '무던함'] },
  { id: 'neg', label: '불편·부정', items: ['불안', '막막함', '외로움', '답답함', '아쉬움', '그리움', '혼란', '지침', '무기력', '서운함', '속상함', '억울함', '부끄러움'] },
  { id: 'mad', label: '화남', items: ['화남', '짜증', '분노', '질투'] },
];

export function emoGroupOf(name) {
  for (const g of EMO_GROUPS) if (g.items.includes(name)) return g.id;
  return null;
}

// 그래프 점 색 (화면용 밤 / 종이용 밝은 바탕)
export const EMO_COLORS = {
  night: { pos: '#f0c398', calm: '#9fc7b9', neg: '#8ea2c8', mad: '#e2806e', none: '#a9a49c' },
  paper: { pos: '#d9955a', calm: '#5f9c88', neg: '#5d77a8', mad: '#c75a47', none: '#9a948a' },
};

export const KIND_CHIPS = ['습관', '감정', '관계', '생각', '환경'];

export const AREA_CHIPS = [
  { id: 'work', label: '일·진로' },
  { id: 'study', label: '공부·배움' },
  { id: 'rel', label: '관계' },
  { id: 'body', label: '몸·건강' },
  { id: 'mind', label: '마음' },
  { id: 'fun', label: '재미·취미' },
  { id: 'money', label: '돈' },
  { id: 'life', label: '생활·환경' },
];

export const NATURE_CHIPS = ['처음 가는 길', '계속 가는 길', '마무리하는 길'];
export const UNIT_CHIPS = ['분', '쪽', 'km'];
export const BLOCK_CHIPS = ['시간 부족', '에너지 방전', '관계 스트레스', '의욕 저하', '환경 변화'];
export const WHEN_CHIPS = ['아침', '점심', '저녁', '자기 전'];
export const PACK_CHIPS = ['장소', '도구', '루틴', '기록', '음악·콘텐츠', '사람'];

export const POST_FIXED = [
  { group: '올해 돌아보기', items: ['올해 가장 뿌듯했던 건 뭐야?', '올해 나를 가장 지탱해준 건 뭐였어?', '올해 가장 잘한 선택은 뭐야?'] },
  { group: '변화', items: ['올해 초의 나와 지금의 나는 어떤 점이 달라졌어?', '올해 새로 알게 된 나는 어떤 사람이야?', '올해 가장 힘들었던 순간을 어떻게 넘겼어?'] },
  { group: '마음', items: ['지금 가장 듣고 싶은 말은 뭐야?', '1년 전의 나에게 고마운 점이 있어?'] },
];

export const QUARTER_LABEL = ['1분기 (1~3월)', '2분기 (4~6월)', '3분기 (7~9월)', '4분기 (10~12월)'];
export const SEG_LABEL = ['1구간 (1~3월)', '2구간 (4~6월)', '3구간 (7~9월)', '4구간 (10~12월)'];
export const WEEK_LABEL = ['첫째 주', '둘째 주', '셋째 주', '넷째 주'];
