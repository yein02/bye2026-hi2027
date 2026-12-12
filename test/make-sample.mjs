// 소개용 샘플 기록: node test/make-sample.mjs > /tmp/sample/sample.json
import { blank, blankGoal } from '../js/state.js';
const S = blank();
S.nickname = '여름밤'; S.started = true; S.orderNo = '20261212-1231';
S.createdAt = S.receiptAt = S.doneAt = '2026-12-12T11:00:00.000Z';
const ev = [
  ['새해 첫날 동네 뒷산에서 해돋이', '다이어리 새로 삼'], ['설 연휴에 할머니 댁', '감기로 일주일 앓음'], ['회사에서 처음 맡은 프로젝트 시작'],
  ['한강에서 벚꽃 피크닉', '퇴근 후 요가 등록'], ['프로젝트 발표 무사히 끝냄'], ['친구 결혼식 축가', '혼자 영화관 가기 시작'],
  ['부산으로 3박 4일 여행', '처음 해본 패들보드'], ['폭염에 에어컨 고장', '여름휴가가 끝나 아쉬움'], ['베이킹 클래스 등록', '첫 휘낭시에 성공'],
  ['팀 이동 소식', '가을 캠핑'], ['오래 연락 못 한 친구와 다시 만남'], ['한 해 사진 정리하며 울다 웃음'],
];
const emo = [[['설렘']], [['지침'], ['그리움']], [['기대'], ['불안']], [['즐거움']], [['뿌듯함'], ['후련함']], [['감사']],
  [['즐거움'], ['자신감']], [['짜증'], ['아쉬움']], [['평온']], [['혼란']], [['감사'], { name: '반가움', group: 'pos', custom: true }], [['평온'], ['감사']]];
const sc = [22, -18, 8, 30, 42, 26, 48, -24, 18, -10, 34, 28];
S.months.forEach((m, i) => { m.events = ev[i]; m.emotions = emo[i].map((x) => Array.isArray(x) ? { name: x[0] } : x); m.moreEmo = m.emotions.length > 1; m.score = sc[i]; });
const qn = [['몸살 난 겨울', '아프고 정신없었지만 새 일을 시작했다', '책임지는 일이 생김'],
  ['한 뼘 자란 봄', '발표를 끝내고 나를 조금 믿게 됐다', '퇴근 후의 시간'],
  ['바다 냄새 여름', '실컷 놀았고, 더위에 지쳤다', '쉬는 방법'],
  ['다시 연결된 가을', '흔들렸지만 사람들 덕분에 버텼다', '소중한 사람의 범위']];
S.quarters = qn.map(([name, line, change]) => ({ name, line, change }));
const R = S.review;
R.proud.items = [{ text: '프로젝트 발표 무사히 끝냄', reason: '떨렸는데 끝까지 내 목소리로 말했다' }, { text: '퇴근 후 요가 8개월 지속', reason: '이렇게 오래 해본 운동은 처음' }];
R.proud.more = '큰 일보다 작은 걸 꾸준히 해낸 게 더 기억에 남는다.';
R.charge.items = [{ text: '부산 바다', reason: '파도 소리만 들어도 머리가 비워졌다' }, { text: '주말 아침 베이킹', reason: '' }];
R.drain.items = [{ text: '잠들기 전 휴대폰', reason: '자고 일어나도 피곤했다' }];
R.learn.items = [{ text: '도움을 청해도 괜찮다', where: '프로젝트 준비하며' }, { text: '혼자 있는 시간도 좋다', where: '혼자 간 영화관에서' }]; R.learn.best = 0;
R.regret.items = [{ text: '친구 생일을 깜빡함', feeling: '미안하고 부끄러웠다', next: '달력에 미리 적어두고 먼저 연락한다' }];
R.thanks.items = [{ name: '팀장님', reason: '처음 맡은 일을 끝까지 믿어줌' }, { name: '오랜 친구 J', reason: '다시 먼저 손 내밀어줘서' }, { name: '할머니', reason: '' }];
S.empty.drop = [{ text: '완벽하게 하려는 마음', reason: '시작을 자꾸 미루게 만들었다', kind: '생각' }, { text: '자기 전 휴대폰', reason: '', kind: '습관' }]; S.empty.dropped = true;
S.empty.keep = [{ text: '주말 베이킹', reason: '', kind: '습관' }, { text: '바다 보러 가기', reason: '숨이 쉬어진다', kind: '환경' }]; S.empty.kept = true;
S.finish = { sentence: '올해는 조금씩 나를 믿게 된 해였다', word: '물결', note: '느려도 괜찮았어. 너는 생각보다 잘하고 있어.' };
const P = S.plan;
P.dest = { word: '여유', reason: '바쁜 날에도 나를 돌볼 틈이 있는 사람이고 싶다' };
P.areas = [{ id: 'body', label: '', custom: false, reason: '체력이 있어야 마음도 버틴다' }, { id: 'fun', label: '', custom: false, reason: '' }, { id: 'rel', label: '', custom: false, reason: '' }];
P.pass = [{ id: 'work', label: '', custom: false, reason: '올해는 승진보다 균형' }];
const g = (area, o) => Object.assign(blankGoal(area), o);
P.goals = [
  g('body', { text: '요가', type: 'habit', nature: '계속 가는 길', freq: { kind: 'week', n: 2, etc: '' }, amount: { num: '50', unit: '분', custom: '' }, period: { kind: 'year', qs: [], from: 1, to: 12 }, star: true }),
  g('body', { text: '밤 12시 전에 잠들기', type: 'habit', nature: '처음 가는 길', freq: { kind: 'daily', n: 5, etc: '' }, amount: { num: '', unit: '', custom: '' }, period: { kind: 'year', qs: [], from: 1, to: 12 } }),
  g('fun', { text: '베이킹 레시피 노트 만들기', type: 'result', nature: '처음 가는 길', criterion: '레시피 20개 모으기', dueQ: 3, dueM: 0, star: true }),
  g('fun', { text: '혼자 떠나는 바다 여행', type: 'result', nature: '계속 가는 길', criterion: '계절마다 한 번', dueQ: 3, dueM: 0 }),
  g('rel', { text: '소중한 사람에게 먼저 연락하기', type: 'habit', nature: '처음 가는 길', freq: { kind: 'month', n: 2, etc: '' }, amount: { num: '', unit: '', custom: '' }, period: { kind: 'year', qs: [], from: 1, to: 12 }, star: true }),
];
P.segments = [{ name: '천천히 시동 거는 겨울', want: '잠드는 시간 바로잡기' }, { name: '꽃처럼 피는 봄', want: '레시피 10개' }, { name: '파도 따라 여름', want: '혼자 바다 여행' }, { name: '따뜻하게 모으는 가을', want: '고마운 사람에게 편지' }];
P.first = [{ text: '요가 매트 거실에 펴두기', goalId: P.goals[0].id, when: { type: 'day', d: 2 } }, { text: '생일 달력 만들기', goalId: P.goals[4].id, when: { type: 'week', w: 1 } }];
P.blocks = [{ chip: '에너지 방전', custom: '', text: '야근이 이어지는 주', then: '요가 대신 10분 스트레칭만 한다' }];
P.daily = [{ goalId: P.goals[1].id, text: '', when: '저녁', whenCustom: '', after: '양치한 뒤에 휴대폰 충전기 거실에 두기' }];
P.pack = [{ kind: '장소', custom: '', text: '동네 빵집 창가 자리', when: '머리를 식히고 싶을 때' }, { kind: '음악·콘텐츠', custom: '', text: '파도 소리 플레이리스트', when: '잠이 안 올 때' }];
P.post = { picked: ['f:올해 가장 뿌듯했던 건 뭐야?', 'dest'], custom: ['올해 너는 너를 얼마나 아껴줬어?'], openDate: '2027-12-31' };
S.step = 'boarding';
process.stdout.write(JSON.stringify(S, null, 1));
