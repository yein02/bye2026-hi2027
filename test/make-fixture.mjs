// 테스트용 예시 기록 만들기: node test/make-fixture.mjs > test/fixture.json
import { blank, blankGoal } from '../js/state.js';
const S = blank();
S.nickname = '바다달'; S.started = true; S.orderNo = '20261210-0427';
S.createdAt = S.receiptAt = S.doneAt = '2026-12-10T12:00:00.000Z';
const ev = [
  ['새해 첫 해돋이 보러 강릉 감', '헬스장 등록'], ['이사 준비로 정신없던 달'], ['처음으로 혼자 발표한 날', '팀 프로젝트 마감'],
  ['벚꽃 보러 경주 여행'], ['동생 결혼식', '회사 워크숍'], ['장마 시작, 집에서 영화만 봄'],
  ['여름휴가로 제주도 한 달 살기', '서핑 처음 배움', '스노클링'], ['프로젝트 지연으로 야근 연속'], ['독서 모임 시작'],
  ['이직 면접 세 번'], ['새 회사 첫 출근'], ['연말 정산소에서 한 해 돌아보기'],
];
const emo = [[['설렘']], [['지침'], ['막막함']], [['뿌듯함']], [['즐거움']], [['감사']], [['무던함']], [['후련함'], ['자신감']], [['짜증'], ['지침']], [['평온']], [['불안']], [['기대'], { name: '두근거림', group: 'pos', custom: true }], [['감사']]];
const sc = [18, -22, 30, 24, 35, -5, 46, -38, 10, -12, 28, 20];
S.months.forEach((m, i) => { m.events = ev[i]; m.emotions = emo[i].map((x) => Array.isArray(x) ? { name: x[0] } : x); m.moreEmo = m.emotions.length > 1; m.score = sc[i]; });
const qn = [['버티던 겨울', '이사와 발표로 바빴지만 버텼다', '혼자 사는 법'], ['꽃 피는 봄', '사람들과 자주 웃었다', '가족과의 거리'], ['파도 타는 여름', '제주에서 숨을 돌렸고 회사에서 지쳤다', '쉬는 법을 배움'], ['다시 출발하는 가을', '이직으로 새로 시작했다', '일하는 환경']];
S.quarters = qn.map(([name, line, change]) => ({ name, line, change }));
const R = S.review;
R.proud.items = [{ text: '처음으로 혼자 발표한 날', reason: '떨렸지만 끝까지 해냄' }, { text: '이직 성공', reason: '' }];
R.proud.more = '올해는 작은 용기를 여러 번 냈다.';
R.charge.items = [{ text: '제주도 한 달 살기', reason: '바다 보면서 아무것도 안 해도 괜찮았다' }, { text: '독서 모임 사람들', reason: '' }];
R.drain.items = [{ text: '야근 연속', reason: '잠이 부족했다' }];
R.learn.items = [{ text: '쉬어야 오래 간다', where: '제주에서' }, { text: '부탁해도 괜찮다', where: '이사할 때 친구들' }]; R.learn.best = 0;
R.regret.items = [{ text: '운동을 꾸준히 못 함', feeling: '핑계만 늘었다', next: '아침에 10분이라도 한다' }];
R.thanks.items = [{ name: '엄마', reason: '이사 때 매일 반찬 보내줌' }, { name: '독서 모임', reason: '한 달에 한 번 숨 쉴 곳' }, { name: '제주 바다', reason: '' }];
S.empty.drop = [{ text: '남과 비교하는 습관', reason: 'SNS 보면 괜히 작아짐', kind: '습관' }, { text: '야근을 당연하게 여기는 생각', reason: '', kind: '생각' }]; S.empty.dropped = true;
S.empty.keep = [{ text: '독서 모임', reason: '', kind: '관계' }, { text: '바다 보러 가기', reason: '충전된다', kind: '환경' }]; S.empty.kept = true;
S.finish = { sentence: '올해는 흔들려도 다시 일어선 해였다', word: '파도', note: '많이 애썼어. 내년엔 조금 더 느슨하게 가도 괜찮아.' };
const P = S.plan;
P.dest = { word: '단단함', reason: '흔들려도 중심을 잃지 않는 사람이고 싶다' };
P.areas = [{ id: 'body', label: '', custom: false, reason: '체력이 먼저' }, { id: 'study', label: '', custom: false, reason: '' }, { id: 'rel', label: '', custom: false, reason: '' }];
P.pass = [{ id: 'money', label: '', custom: false, reason: '올해는 크게 신경 쓰지 않기로' }];
const g = (area, o) => Object.assign(blankGoal(area), o);
P.goals = [
  g('body', { text: '아침 스트레칭', type: 'habit', nature: '처음 가는 길', freq: { kind: 'daily', n: 3, etc: '' }, amount: { num: '10', unit: '분', custom: '' }, period: { kind: 'year', qs: [], from: 1, to: 12 }, star: true }),
  g('body', { text: '10km 마라톤 완주', type: 'result', nature: '처음 가는 길', criterion: '10km 대회 완주', dueQ: 2, dueM: 5 }),
  g('study', { text: '영어 회화', type: 'habit', nature: '계속 가는 길', freq: { kind: 'week', n: 3, etc: '' }, amount: { num: '30', unit: '분', custom: '' }, period: { kind: 'h1', qs: [], from: 1, to: 12 }, reason: '해외 출장 대비', star: true }),
  g('study', { text: '토익 점수 만들기', type: 'result', nature: '마무리하는 길', criterion: '토익 800점', dueQ: 3, dueM: 0 }),
  g('rel', { text: '독서 모임', type: 'habit', nature: '계속 가는 길', freq: { kind: 'month', n: 1, etc: '' }, amount: { num: '', unit: '', custom: '' }, period: { kind: 'custom', qs: [], from: 3, to: 11 } }),
];
P.segments = [{ name: '시동 거는 겨울', want: '아침 루틴 만들기' }, { name: '달리는 봄', want: '마라톤 완주' }, { name: '깊어지는 여름', want: '토익 800' }, { name: '정리하는 가을', want: '한 해 기록 모으기' }];
P.first = [{ text: '운동화 꺼내 현관에 두기', goalId: P.goals[0].id, when: { type: 'day', d: 2 } }];
P.blocks = [{ chip: '에너지 방전', custom: '', text: '프로젝트 마감 주간', then: '그럴 땐 스트레칭만이라도 한다' }];
P.daily = [{ goalId: P.goals[0].id, text: '', when: '아침', whenCustom: '', after: '물 한 잔 마신 뒤에' }];
P.pack = [{ kind: '장소', custom: '', text: '동네 바닷가 산책로', when: '머리가 복잡할 때' }, { kind: '사람', custom: '', text: '독서 모임 친구들', when: '' }];
P.post = { picked: ['f:올해 가장 뿌듯했던 건 뭐야?', 'dest'], custom: ['올해 나는 나를 얼마나 아껴줬어?'], openDate: '2027-12-31' };
S.step = 'boarding';
process.stdout.write(JSON.stringify(S, null, 1));
