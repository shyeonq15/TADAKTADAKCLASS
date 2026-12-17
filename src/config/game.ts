/**
 * 점수·티어·화폐 수치 모음 (CLAUDE.md 3장).
 * 시범 2주 후 조정할 숫자는 모두 여기서만 바꿉니다.
 */

export const TRACKS = ["korean", "english", "symbol", "code"] as const;
export type Track = (typeof TRACKS)[number];

export const TRACK_LABELS: Record<Track, string> = {
  korean: "한글",
  english: "영타",
  symbol: "기호",
  code: "코드",
};

/* ── 성장 점수 (반 대결용) ── */
export const GROWTH = {
  /** 기준값 = 최근 N회 기록의 중앙값 */
  baselineSampleSize: 5,
  /** 이 정확도(%) 미만이면 속도 향상 점수 0점 */
  minAccuracyForSpeed: 85,
  /** 하루 상한 (2026-11-08: 50 → 100. 학습 활동·연습량으로 더 많이 모을 수 있게) */
  dailyCap: 100,
  participation: { points: 10 },
  /** 기준값 대비 1% 오를 때마다 1점 */
  speed: { pointsPerPercent: 1, max: 15 },
  /** 기준값 대비 1%p 오를 때마다 1점 */
  accuracy: { pointsPerPoint: 1, max: 5 },
  /** 연속 일수 × 2점 */
  streak: { pointsPerDay: 2, max: 10 },
  levelFirstClear: { points: 10 },
  /**
   * 학습 활동(교과 탐험 지문·영단어·개념 퀴즈·사례 퀴즈·이진수·픽셀 아트 …)을 끝낼 때마다.
   * 같은 날 같은 활동은 한 번만 (교사 결정 2026-11-04 / 2026-11-08: 2점·최대 10 → 3점·최대 30)
   */
  activity: { pointsPerActivity: 3, max: 30 },
  /**
   * 연습량 (2026-11-08 추가): 오늘 끝까지 친 판(연습·미션·게임·대결·보스·교과 탐험 …)마다.
   * 정확도 minAccuracy% 이상, 키 minKeys번 이상, 의심 기록이 아닌 판만 세요
   */
  effort: { pointsPerRound: 1, max: 20, minAccuracy: 80, minKeys: 20 },
  /** 반 대결 집계 주기(일) */
  classBattlePeriodDays: 14,
} as const;

/* ── 교사 화면 ── */
export const TEACHER_VIEW = {
  /** 반 약한 키 히트맵: 최근 며칠 기록으로 볼지 */
  heatmapDays: 14,
  /** 상위 몇 개 키를 목록으로 보여 줄지 */
  heatmapTop: 10,
} as const;

/* ── 명예의 전당 (같은 학년, 닉네임만) ── */
export const HALL = {
  /** 부문마다 몇 명까지 */
  size: 10,
  /** 최고 타수 부문은 이 정확도(%) 이상인 기록만 */
  minAccuracy: 90,
  /** 기호 정확도 부문은 이만큼 이상 친 기록만 (짧은 글로 100% 받는 것 막기) */
  minKeystrokes: 60,
} as const;

/* ── 반 대결 (2주 단위, 월요일 시작) ── */
export type BattleEvent = {
  /** 공지를 한 번만 띄우려고 쓰는 이름 (바꾸면 공지가 다시 떠요) */
  id: string;
  title: string;
  /** 이벤트 기간 (한국 시간, 끝 날 포함). 이 기간은 2주로 끊지 않고 한 번에 집계해요 */
  start: string;
  end: string;
  /** 1위 반 선물 */
  prize: string;
  /** 이 날부터 홈에 공지를 띄워요 */
  noticeFrom: string;
};

export const CLASS_BATTLE: {
  firstMonday: string;
  winnerBonus: number;
  events: readonly BattleEvent[];
} = {
  /** 첫 집계가 시작되는 월요일 (YYYY-MM-DD, 한국 시간). 여기서부터 14일씩 끊어요 */
  firstMonday: "2026-10-26",
  /** 1위 반 지갑 보너스 (같은 점수면 같이 1위) */
  winnerBonus: 300,
  /**
   * 특별 반 대결: 기간 내내 점수를 쌓아 마지막 날 1위 반이 선물을 받아요.
   * 끝나면 다음 날부터 다시 2주씩 (교사 결정 2026-11-08). 날짜 순서대로, 겹치지 않게 적어요
   */
  events: [
    {
      id: "2026-11-papico",
      title: "11월 빠삐코 대작전",
      start: "2026-11-09",
      end: "2026-11-30",
      prize: "빠삐코",
      noticeFrom: "2026-11-08",
    },
  ],
};

/* ── 실력 티어 (개인 명예용, 트랙별) ── */
export const TIERS = ["bronze", "silver", "gold", "diamond", "master", "legend", "grandmaster"] as const;
export type Tier = (typeof TIERS)[number];

/** 가장 높은 티어 (지금은 그랜드마스터) */
export const TOP_TIER: Tier = "grandmaster";

export const TIER_LABELS: Record<Tier, string> = {
  bronze: "브론즈",
  silver: "실버",
  gold: "골드",
  diamond: "다이아",
  master: "마스터",
  legend: "레전드",
  grandmaster: "그랜드마스터",
};

/* ── 연습 트랙 단계 (티어 6개 × 5단계 = 트랙마다 30단계) ── */
// 단계를 깨면 다음 단계가 열리고, 한 티어의 5단계를 다 깨면 그 트랙 티어가 올라가요.
// 그랜드마스터(2026-11-02 추가)는 레전드 위 티어: 레전드와 같은 가장 긴 글로, 목표 타수만 더 높아요.
// [글 난이도(연습팩 레벨 1~8), 목표 타수] — 시범 2주 뒤 데이터를 보고 숫자만 바꾸면 돼요.

export const STEPS_PER_TIER = 5;

type StagePlan = readonly (readonly [level: number, goalCpm: number])[];

export const STAGE_PLAN: Record<Track, StagePlan> = {
  korean: [
    [1, 40], [2, 50], [3, 60], [4, 70], [5, 80], // 브론즈
    [4, 95], [5, 110], [5, 120], [6, 130], [6, 140], // 실버
    [5, 155], [6, 170], [6, 185], [7, 200], [7, 210], // 골드
    [6, 225], [7, 240], [7, 255], [8, 270], [8, 280], // 다이아
    [6, 295], [7, 310], [8, 320], [8, 330], [8, 340], // 마스터
    [7, 355], [8, 370], [8, 380], [8, 390], [8, 400], // 레전드
    [8, 420], [8, 440], [8, 460], [8, 480], [8, 500], // 그랜드마스터
  ],
  english: [
    [1, 30], [2, 40], [3, 50], [4, 55], [5, 60],
    [4, 70], [5, 80], [5, 90], [6, 95], [6, 100],
    [5, 110], [6, 120], [6, 130], [7, 140], [7, 150],
    [6, 160], [7, 170], [7, 180], [8, 190], [8, 200],
    [6, 210], [7, 220], [8, 230], [8, 240], [8, 250],
    [7, 260], [8, 270], [8, 280], [8, 290], [8, 300],
    [8, 310], [8, 325], [8, 345], [8, 360], [8, 380],
  ],
  symbol: [
    [1, 25], [2, 30], [3, 35], [4, 40], [5, 45],
    [3, 50], [4, 55], [5, 60], [6, 65], [6, 70],
    [5, 75], [6, 80], [7, 90], [7, 95], [8, 100],
    [6, 110], [7, 115], [7, 120], [8, 125], [8, 130],
    [6, 140], [7, 145], [8, 150], [8, 155], [8, 160],
    [7, 170], [8, 175], [8, 180], [8, 190], [8, 200],
    [8, 210], [8, 220], [8, 230], [8, 240], [8, 250],
  ],
  code: [
    [1, 25], [1, 30], [2, 35], [2, 40], [3, 45],
    [3, 50], [4, 55], [4, 60], [5, 65], [5, 70],
    [5, 75], [6, 80], [6, 85], [7, 90], [7, 95],
    [6, 100], [7, 105], [8, 110], [8, 115], [8, 120],
    [7, 130], [8, 135], [8, 140], [8, 145], [8, 150],
    [8, 160], [8, 165], [8, 170], [8, 175], [8, 180],
    [8, 190], [8, 200], [8, 210], [8, 220], [8, 230],
  ],
};

/** 단계 통과에 필요한 정확도(%) — 위 티어일수록 조금씩 높게 */
export const STAGE_ACCURACY: Record<Tier, number> = {
  bronze: 85,
  silver: 88,
  gold: 90,
  diamond: 92,
  master: 93,
  legend: 95,
  grandmaster: 96,
};

/** 이 트랙은 단계마다 연결된 파이썬 첫걸음 강을 모두 들어야 그 단계가 열려요 (교사 결정 2026-10-27) */
export const LESSON_GATED_TRACKS: readonly Track[] = ["code"];

/** 선생님 연습팩 기록의 레벨 값 (성장 점수 기준값을 선생님 연습끼리 비교) */
export const PACK_LEVEL = -100;
/** 코드 빈칸 채우기 기록의 레벨 값 */
export const BLANK_LEVEL = -200;
/** 파이썬 첫걸음 기록의 레벨 값 */
export const LESSON_LEVEL = -300;
/** 교과 탐험 기록의 레벨 값 */
export const SUBJECT_LEVEL = -400;
/** 강의 통과에 필요한 정확도(%) */
export const LESSON_PASS_ACCURACY = 80;

/* ── 부정행위 감지 (CLAUDE.md 6장) ── */
export const INTEGRITY = {
  /** 이 타수(타/분)를 넘으면 사람이 치기 어려운 속도로 봄 */
  maxCpm: { korean: 900, english: 800, symbol: 600, code: 600 } as Record<Track, number>,
  /** 입력 간격의 변동계수(표준편차÷평균)가 이보다 작으면 너무 일정한 입력 */
  minIntervalVariation: 0.15,
  /** 위 검사를 하려면 최소 이만큼의 키 입력이 필요 (짧은 판은 간격이 들쭉날쭉해서 판단이 어려워요) */
  minKeysForCheck: 60,
  /**
   * 자리를 바꿔 친구가 대신 치는 것 같은 기록: 같은 트랙·같은 종류(자판/낱말/문장/긴 글) 판 중
   * 최근 sample개의 "내 최고 기록"보다 ratio배 이상이면서 minGap타 이상 빠르면 선생님 확인으로.
   * - 내 판이 minSamples개 이상 쌓였을 때만, 키 입력 minKeys개 이상·정확도 minAccuracy% 이상인 판만 봐요.
   * - 쉬운 판(자판 연습)과 어려운 판(긴 글)을 섞어 비교하면 평범하게 늘어도 걸려서 종류별로 따로 비교해요.
   */
  jump: { sample: 20, minSamples: 5, ratio: 1.3, minGap: 80, minKeys: 60, minAccuracy: 80 },
  /** 정확도가 이보다 낮은데 걸린 기록은 키를 막 누른 것: 선생님께 넘기지 않고 바로 빼요 */
  mashAccuracy: 60,
} as const;

/* ── 배치 테스트 ── */
export const PLACEMENT = {
  /** 트랙마다 몇 초씩 칠지 (4트랙 × 30초 = 2분) */
  secondsPerTrack: 30,
  /** 배치 테스트 타수로 시작 단계를 정할 때 넘지 않는 단계 (11 = 골드 1단계) */
  maxStartStage: 11,
} as const;

/* ── 오늘의 미션 ── */
export const MISSION = {
  /** 미션 한 번에 치는 판 수 (3~5분 분량) */
  rounds: 3,
} as const;

/* ── 화폐 (지급량은 시범 2주 데이터로 결정, 지금은 임시값) ── */
export const COINS = {
  missionPersonal: 30,
  missionClass: 5,
  personalBest: 10,
  practiceRound: 2,
  /** 연습 코인·개인 기록 코인은 정확도 이 값(%) 이상일 때만 (아무 키나 눌러 끝낸 판은 코인 없음) */
  minAccuracy: 80,
  /** 파이썬 첫걸음 강을 처음 통과했을 때 (다시 들으면 코인 없음) */
  lessonFirstClear: 5,
} as const;

/* ── 혼자 하는 게임 ── */
export const GAMES = {
  rain: {
    /** 성장 점수 기준값을 게임끼리만 비교하려고 쓰는 레벨 값 */
    level: -1,
    hearts: 3,
    /** 한 판 최대 시간(초) */
    maxSeconds: 150,
    /** 몇 개 터뜨릴 때마다 단계가 오르는지 */
    hitsPerStage: 8,
    /** 바닥까지 떨어지는 시간(초): 처음 → 최소 */
    fallSeconds: { start: 9, min: 3.5, perStage: 0.7 },
    /** 새 단어가 나오는 간격(초): 처음 → 최소 */
    spawnSeconds: { start: 2.4, min: 0.9, perStage: 0.2 },
    maxOnScreen: 8,
    /** 콤보 5개마다 점수 배율 +0.5 */
    comboStep: 5,
    comboBonus: 0.5,
  },
} as const;

/** 혼자 하는 게임 이름 */
/** vocab: 뜻 비 (영단어 연구소, 뜻을 보고 영어 단어를 쳐서 터뜨려요) */
export type SoloGame = "rain" | "runner" | "vocab";
export const GAME_LABELS: Record<SoloGame, string> = { rain: "단어 비", runner: "토끼 달리기", vocab: "뜻 비" };

/** 토끼 달리기: 앞에서 다가오는 장애물 단어를 쳐서 점프. 점수 계산은 단어 비와 같음 */
export const RUNNER = {
  level: -2,
  hearts: 3,
  maxSeconds: 150,
  /** 몇 개 넘을 때마다 빨라지는지 */
  hitsPerStage: 6,
  /** 장애물이 화면 오른쪽 끝에서 토끼까지 오는 시간(초): 처음 → 최소 */
  approachSeconds: { start: 7, min: 3, perStage: 0.6 },
  /** 장애물 사이 간격(초) */
  gapSeconds: { start: 2.6, min: 1.1, perStage: 0.25 },
} as const;

/**
 * 선생님 테스트 계정: 반마다 이 번호로 만든 학생 계정은 테스트용이에요.
 * 모든 단계·강이 열려 있고 배치 테스트를 건너뛰어요. 성장 점수·반 대결·명예의 전당·우리 반 소식·반 지갑에서는 빠져요.
 */
export const TEST_ACCOUNT = { number: 50 } as const;

/** 프로필 (민재 아이디어 2026-11-02) */
export const PROFILE = {
  /** 한 줄 자기소개 최대 글자 수 (DB 에도 60자 제한) */
  bioMax: 60,
  /** 닉네임 변경권: 처음 한 번은 무료, 그다음부터 이만큼 */
  nicknameChangePrice: 150,
} as const;

/** 보스전: 선생님 고스트와 레이스 */
export const BOSS = {
  level: -3,
  /** 이기려면 이 정확도 이상 */
  minAccuracy: 90,
} as const;

/**
 * 학생 보스 (2026-11-02): 그 트랙 minTier 이상 학생이 자기 기록을 보스로 등록하고 상금을 걸어요.
 * 상금은 만든 학생 코인에서 빠지고, 처음 이긴 선착순 winners 명이 상금 ÷ winners 씩 받아요. 트랙마다 1마리.
 * 학생 보스를 이겨도 보스 티어는 오르지 않아요.
 */
export const STUDENT_BOSS = {
  minTier: "legend" as Tier,
  minAccuracy: 95,
  minPrize: 20,
  maxPrize: 500,
  prizeStep: 10,
  winners: 10,
} as const;

/**
 * 우리 반 협동 레이드 (2026-11-02): 한 주(월~일) 동안 반 친구들이 친 타수가 모두 보스 체력을 깎아요.
 * 체력 = 반 인원 × hpPerStudent. 쓰러뜨리면 반 지갑 classReward, 이번 주 minContribution 타 이상 친 친구는 personalReward.
 * 공개 화면에는 개인 순위 없이 반 합계와 "내 기여"만 보여요.
 */
export const RAID = {
  hpPerStudent: 4000,
  classReward: 100,
  personalReward: 10,
  minContribution: 500,
  bosses: [
    { name: "버그 대왕", icon: "🐛" },
    { name: "느림보 거북 로봇", icon: "🐢" },
    { name: "오타 드래곤", icon: "🐉" },
    { name: "노이즈 유령", icon: "👻" },
    { name: "렉 걸린 슬라임", icon: "🟢" },
    { name: "바이러스 문어", icon: "🐙" },
  ],
} as const;

/** 친구 대결 (실시간 레이스) */
export const RACE = {
  level: -4,
  maxPlayers: 4,
  /** 시작 버튼을 누르고 실제로 시작하기까지 (카운트다운) */
  countdownMs: 3500,
  /** 진행률을 친구들에게 알리는 간격 */
  progressEveryMs: 200,
  /** 다 쳐야 등수, 정확도 이 값 이상 */
  minAccuracy: 80,
  /** 난이도 → 트랙별 글 난이도(연습팩 레벨) */
  difficulty: {
    easy: { korean: 4, english: 4, symbol: 3, code: 2 },
    normal: { korean: 5, english: 5, symbol: 5, code: 4 },
    hard: { korean: 6, english: 6, symbol: 7, code: 6 },
  },
  emojis: ["👍", "😮", "🔥", "👏", "😆", "💪"],
  /** 3판 2선승: 먼저 이만큼 이기면 우승 */
  winsNeeded: 2,
  maxRounds: 3,
  /** 한 판 제한 시간. 지나면 안 친 사람은 빼고 판을 정리해요 */
  roundMaxMs: 120000,
  /** 판 결과를 보여 주는 시간 (그다음 카운트다운) */
  resultPauseMs: 5000,
  /** 대결 레이팅 (Elo). 성장 모드는 반영하지 않아요 */
  rating: { start: 1000, k: 32 },
  /** 자동 매치: 처음엔 레이팅 ±base, 1초마다 +perSecond 씩 넓히고, anyAfterSec 초가 지나면 누구와도 */
  queue: { base: 150, perSecond: 25, anyAfterSec: 20, pollMs: 2000, staleMs: 7000 },
} as const;
export type RaceDifficulty = keyof typeof RACE.difficulty;
export type RaceMode = "classic" | "growth";
export const RACE_MODE_LABELS: Record<RaceMode, string> = { classic: "클래식 (먼저 끝내기)", growth: "성장 모드 (내 평균 대비)" };

export const GAME_COINS = {
  /** 친구 대결 시리즈(3판 2선승) 우승 */
  raceWin: 10,
  /** 보스 처음 이겼을 때 (개인 + 반 지갑) */
  bossWin: 20,
  bossClass: 5,
  /** 게임 한 판 */
  play: 3,
  /** 게임 참여 코인은 하루에 이만큼까지 (단어 비·토끼 달리기·보스전·친구 대결 합쳐서) */
  playDailyMax: 30,
  /** 보스전·친구 대결 참여 코인: 끝까지 치고 정확도 이 값(%) 이상일 때만 */
  playMinAccuracy: 80,
  /** 게임 최고 점수 갱신 */
  best: 10,
} as const;

/** 파이썬 문제방 (교사 결정 2026-12-17) */
export const PY_JUDGE = {
  /** 문제를 처음 맞혔을 때 코인 (한 문제에 한 번) */
  firstSolveCoins: 5,
  /** 채점 데이터 하나를 돌리는 최대 시간 (넘으면 시간 초과) */
  timeoutMs: 3000,
  /** 파이썬을 처음 받아 오는 최대 시간 (학교망이 느릴 때) */
  loadTimeoutMs: 60000,
  /** 저장하는 코드 길이 */
  maxCode: 5000,
} as const;
