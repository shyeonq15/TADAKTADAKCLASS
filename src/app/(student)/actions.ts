"use server";

import type { RaceDifficulty, RaceMode, SoloGame, Track } from "@/config/game";
import { getViewer } from "@/lib/auth/viewer";
import { isPhoneRequest } from "@/lib/device.server";
import { PC_ONLY_MESSAGE } from "@/lib/device";
import {
  issueBossChallenge,
  issueStudentBoss,
  retireStudentBoss,
  saveBossChallenge,
  saveStudentBoss,
  type BossSubmission,
} from "@/lib/games/boss";
import { createMatch, getMatch, joinMatch, leaveMatch, leaveQueue, queueMatch, startMatch, submitRace } from "@/lib/games/race";
import { issueGame, saveGame, type GameSubmission } from "@/lib/games/server";
import type { MinimiSlot } from "@/config/shop";
import { proposeRoomItem, voteRoomItem } from "@/lib/room/server";
import { buyItem, equipItem } from "@/lib/shop/server";
import { type Who, addCoins, completeMission, finishPlacement, issueRound, loadUncached, logActivity, saveRound } from "@/lib/practice/server";
import type { RoundRequest, RoundSubmission } from "@/lib/practice/types";
import { sendFeedback } from "@/lib/feedback/server";
import { BINARY_FIRST_CLEAR_COINS, BINARY_STAGES } from "@/config/binary";
import { createAdminClient } from "@/lib/supabase/admin";
import { claimWeekly } from "@/lib/weekly/server";
import { deletePixelArt, savePixelArt } from "@/lib/pixel/server";
import { setMyMuseum, teacherTakeDown, toggleHeart } from "@/lib/pixel/museum";
import { gradeScope } from "@/lib/grade/scope";
import { sendIdea } from "@/lib/ideas/server";
import { sendCheer } from "@/lib/room/visit";
import { recordSubmit } from "@/lib/pyproblems/server";
import { changeNickname, saveBio } from "@/lib/profile/server";
import { finishConceptQuiz, loadSubjectRank } from "@/lib/explore/server";
import { CASE_COINS, caseSetOf } from "@/config/cases";
import { claimVocabWeek, clearPart, loadNotebook, loadVocabWeek, recordAnswers, type VocabAnswer, type VocabClearKind } from "@/lib/vocab/server";

async function who() {
  const v = await getViewer();
  if (!v) return null;
  return { userId: v.userId, classId: v.enrollment?.classId ?? null };
}

const NOT_LOGGED_IN = { error: "로그인이 풀렸어요. 다시 로그인해 주세요." } as const;

/** 타자 기록이 남는 일은 휴대폰에서 거절 (태블릿은 화면에서 키보드를 확인해요, 교사 결정 2026-11-09) */
async function pcWho(): Promise<Who | { error: string }> {
  const v = await getViewer();
  if (!v) return NOT_LOGGED_IN;
  if (v.role !== "teacher" && (await isPhoneRequest())) return { error: PC_ONLY_MESSAGE } as const;
  return { userId: v.userId, classId: v.enrollment?.classId ?? null };
}

export async function startRound(req: RoundRequest) {
  const w = await pcWho();
  return "error" in w ? w : issueRound(w, req);
}

export async function submitRound(sub: RoundSubmission) {
  const w = await pcWho();
  return "error" in w ? w : saveRound(w, sub);
}

export async function finishMission() {
  const w = await pcWho();
  return "error" in w ? w : completeMission(w);
}

export async function submitPlacement() {
  const w = await pcWho();
  return "error" in w ? w : finishPlacement(w);
}

/* ───── 혼자 하는 게임 ───── */

export async function startGame(game: SoloGame, track: Track, opts?: { part?: number }) {
  const w = await pcWho();
  return "error" in w ? w : issueGame(w, game, track, opts);
}

export async function submitGame(sub: GameSubmission) {
  const w = await pcWho();
  return "error" in w ? w : saveGame(w, sub);
}

/* ───── 친구 대결 ───── */

export async function raceCreate(track: Track, difficulty: RaceDifficulty, mode: RaceMode = "classic") {
  const w = await pcWho();
  return "error" in w ? w : createMatch(w, track, difficulty, mode);
}

/** 자동 매치: 화면이 2초마다 불러요 */
export async function raceQueue(track: Track) {
  const w = await pcWho();
  return "error" in w ? w : queueMatch(w, track);
}

export async function raceQueueLeave() {
  const w = await who();
  return w ? leaveQueue(w) : NOT_LOGGED_IN;
}

export async function raceJoin(matchId: string) {
  const w = await pcWho();
  return "error" in w ? w : joinMatch(w, matchId);
}

export async function raceLeave(matchId: string) {
  const w = await who();
  return w ? leaveMatch(w, matchId) : NOT_LOGGED_IN;
}

export async function raceStart(matchId: string) {
  const w = await who();
  return w ? startMatch(w, matchId) : NOT_LOGGED_IN;
}

export async function raceInfo(matchId: string) {
  const w = await who();
  return w ? getMatch(w, matchId) : NOT_LOGGED_IN;
}

export async function raceSubmit(sub: BossSubmission) {
  const w = await pcWho();
  return "error" in w ? w : submitRace(w, sub);
}

/* ───── 보스전 ───── */

export async function startBoss(bossId: string) {
  const v = await getViewer();
  if (!v) return NOT_LOGGED_IN;
  if (v.role !== "teacher" && (await isPhoneRequest())) return { error: PC_ONLY_MESSAGE };
  return issueBossChallenge({ userId: v.userId, classId: v.enrollment?.classId ?? null }, v.schoolId, bossId);
}

export async function submitBoss(sub: BossSubmission) {
  const v = await getViewer();
  if (!v) return NOT_LOGGED_IN;
  if (v.role !== "teacher" && (await isPhoneRequest())) return { error: PC_ONLY_MESSAGE };
  return saveBossChallenge({ userId: v.userId, classId: v.enrollment?.classId ?? null }, v.schoolId, sub);
}

/* ───── 상점 (미니미) ───── */

export async function shopBuy(itemId: string) {
  const w = await who();
  return w ? buyItem(w, itemId) : NOT_LOGGED_IN;
}

export async function shopEquip(slot: MinimiSlot, itemId: string | null) {
  const w = await who();
  return w ? equipItem(w, slot, itemId) : NOT_LOGGED_IN;
}

/* ───── 반 미니룸 (투표) ───── */

export async function roomPropose(itemId: string) {
  const w = await who();
  return w ? proposeRoomItem(w, itemId) : NOT_LOGGED_IN;
}

export async function roomVote(proposalId: string) {
  const w = await who();
  return w ? voteRoomItem(w, proposalId) : NOT_LOGGED_IN;
}

/* ───────── 건의함 ───────── */

export async function submitFeedback(input: { kind: string; body: string; page?: string }) {
  const v = await getViewer();
  if (!v) return NOT_LOGGED_IN;
  return sendFeedback({ userId: v.userId, schoolId: v.schoolId, classId: v.enrollment?.classId ?? null }, input);
}

/* ───────── 프로필 ───────── */

export async function updateBio(bio: string) {
  const v = await getViewer();
  if (!v) return NOT_LOGGED_IN;
  return saveBio(v.userId, bio);
}

export async function renameNickname(nickname: string) {
  const v = await getViewer();
  if (!v || v.role !== "student") return NOT_LOGGED_IN;
  const res = await changeNickname(v, nickname);
  if ("error" in res) return res;
  return { ...res, data: await loadUncached(v.userId) };
}

/* ───────── 학생 보스 ───────── */

async function bossMaker() {
  const v = await getViewer();
  if (!v || v.role !== "student" || !v.enrollment) return null;
  const data = await loadUncached(v.userId);
  return {
    userId: v.userId,
    schoolId: v.schoolId,
    schoolYearId: v.enrollment.schoolYearId,
    grade: v.enrollment.grade,
    unlocked: data.progress.unlocked,
    coins: data.progress.coins,
  };
}

export async function startStudentBoss(track: Track, stage: number, title: string, prize: number) {
  const m = await bossMaker();
  return m ? issueStudentBoss(m, track, stage, title, prize) : NOT_LOGGED_IN;
}

export async function saveMyBoss(sub: BossSubmission & { timeline: [number, number][] }) {
  const m = await bossMaker();
  if (!m) return NOT_LOGGED_IN;
  const res = await saveStudentBoss(m, sub);
  if ("error" in res) return res;
  return { ...res, data: await loadUncached(m.userId) };
}

export async function retireMyBoss(bossId: string) {
  const v = await getViewer();
  if (!v) return NOT_LOGGED_IN;
  const res = await retireStudentBoss(bossId, { userId: v.userId, schoolId: v.schoolId });
  if ("error" in res) return res;
  return { ...res, data: await loadUncached(v.userId) };
}

/* ───────── 픽셀 아트 ───────── */

export async function savePixel(input: { title: string; bits: number; rows: string[] }) {
  const w = await who();
  if (!w) return NOT_LOGGED_IN;
  const res = await savePixelArt(w, input);
  if (!(res && typeof res === "object" && "error" in res)) await logActivity(w, "pixel");
  return res;
}

export async function deleteMyPixel(id: string) {
  const w = await who();
  if (!w) return NOT_LOGGED_IN;
  await deletePixelArt(id, { studentId: w.userId });
  return { ok: true as const };
}

/* ───────── 파이썬 문제방 ───────── */

export async function pySubmit(input: { problemId: string; code: string; passed: boolean }) {
  const w = await who();
  return w ? recordSubmit(w, input) : NOT_LOGGED_IN;
}

/* ───────── 다른 반 놀러가기 ───────── */

export async function cheerClass(classId: string, emoji: string) {
  const v = await getViewer();
  if (!v) return NOT_LOGGED_IN;
  const scope = await gradeScope(v);
  return scope ? sendCheer(scope, v.userId, classId, emoji) : { error: "반에 들어가 있어야 해요." };
}

/* ───────── 아이템 아이디어함 ───────── */

export async function sendItemIdea(input: { kind: string; name: string; note: string; bits: number; rows: string[] }) {
  const v = await getViewer();
  if (!v) return NOT_LOGGED_IN;
  return sendIdea({ userId: v.userId, schoolId: v.schoolId, classId: v.enrollment?.classId ?? null }, input);
}

/* ───────── 학년 미술관 ───────── */

export async function museumHang(artId: string, on: boolean) {
  const w = await who();
  return w ? setMyMuseum(w.userId, artId, on) : NOT_LOGGED_IN;
}

export async function museumHeart(artId: string) {
  const v = await getViewer();
  if (!v) return NOT_LOGGED_IN;
  const scope = await gradeScope(v);
  return scope ? toggleHeart(scope, v.userId, artId) : { error: "반에 들어가 있어야 해요." };
}

/** 선생님: 미술관에서 내리기 */
export async function museumTakeDown(artId: string, grade: number) {
  const v = await getViewer();
  if (!v || v.role !== "teacher") return { error: "선생님만 내릴 수 있어요." };
  const scope = await gradeScope(v, grade);
  return scope ? teacherTakeDown(scope, artId) : { error: "학년을 찾을 수 없어요." };
}

/* ───────── 주간 챌린지 ───────── */

export async function claimWeeklyReward(challengeId: string) {
  const w = await who();
  if (!w) return NOT_LOGGED_IN;
  const res = await claimWeekly(w.userId, challengeId);
  if ("error" in res) return res;
  return { ...res, data: await loadUncached(w.userId) };
}

/* ───────── 이진수 연습실 ───────── */

/** 단계 통과 기록: 앞 단계를 깼어야 하고, 처음 깰 때만 코인 */
export async function clearBinaryStage(n: number) {
  const w = await who();
  if (!w) return NOT_LOGGED_IN;
  if (!BINARY_STAGES.some((s) => s.n === n)) return { error: "없는 단계예요." };
  const data = await loadUncached(w.userId);
  if (n > 1 && !data.progress.cleared.includes(`binary-${n - 1}`)) return { error: `${n - 1}단계를 먼저 깨 주세요.` };
  const ins = await createAdminClient().from("level_clears").insert({ student_id: w.userId, track: "binary", level: n });
  const first = !ins.error;
  if (first) await addCoins(w.userId, BINARY_FIRST_CLEAR_COINS, `이진수 연습실 ${n}단계`);
  await logActivity(w, "binary", String(n));
  return { first, coins: first ? BINARY_FIRST_CLEAR_COINS : 0, data: await loadUncached(w.userId) };
}

/* ───────── 영단어 연구소 ───────── */

/** 이번 주 단어 + 틀린 단어장 */
export async function vocabStatus() {
  const w = await who();
  if (!w) return NOT_LOGGED_IN;
  const [week, notebook, ranks] = await Promise.all([loadVocabWeek(w.userId), loadNotebook(w.userId), loadSubjectRank(w.userId, "english")]);
  return { week, notebook, ranks };
}

/** 빈칸 채우기·듣고 쓰기·단어장 복습의 답 (틀린 단어장에 넣고 빼기) */
export async function vocabAnswers(answers: VocabAnswer[]) {
  const w = await who();
  if (!w) return NOT_LOGGED_IN;
  await recordAnswers(w.userId, Array.isArray(answers) ? answers : []);
  return { ok: true as const };
}

/** 빈칸 채우기·듣고 쓰기 묶음 하나를 끝냈을 때 */
export async function vocabClear(kind: VocabClearKind, part: number) {
  const w = await who();
  if (!w) return NOT_LOGGED_IN;
  const res = await clearPart(w.userId, kind, part);
  if ("error" in res) return res;
  await logActivity(w, `vocab-${kind}`, String(part));
  await logActivity(w, "subject:english");
  return { ...res, data: await loadUncached(w.userId) };
}

export async function vocabClaimWeek() {
  const w = await who();
  if (!w) return NOT_LOGGED_IN;
  const res = await claimVocabWeek(w.userId);
  if ("error" in res) return res;
  return { ...res, data: await loadUncached(w.userId) };
}

/* ───────── 교과 탐험 개념 퀴즈 ───────── */

export async function conceptQuizDone(packId: string, sub: { firstAnswers: string[]; durationMs: number }) {
  const w = await who();
  if (!w) return NOT_LOGGED_IN;
  const res = await finishConceptQuiz(w.userId, String(packId), sub);
  if ("error" in res) return res;
  await logActivity(w, "concept-quiz", String(packId));
  await logActivity(w, `subject:${res.subjectId}`);
  return { ...res, data: await loadUncached(w.userId) };
}

/** 틀린 단어장 복습을 끝냈을 때 (학습 활동) */
export async function vocabReviewDone() {
  const w = await who();
  if (!w) return NOT_LOGGED_IN;
  await logActivity(w, "vocab-review");
  await logActivity(w, "subject:english");
  return { data: await loadUncached(w.userId) };
}

/* ───────── 사례 분류 퀴즈 ───────── */

/** 사례 분류 퀴즈를 끝까지 했을 때: 학습 활동 + 처음이면 코인 */
export async function caseQuizDone(setId: string, result?: { score: number; total: number }) {
  const w = await who();
  if (!w) return NOT_LOGGED_IN;
  const set = caseSetOf(String(setId));
  if (!set) return { error: "없는 퀴즈예요." };
  const reason = `사례 퀴즈: ${set.title}`;
  const { count } = await createAdminClient()
    .from("coin_transactions")
    .select("id", { count: "exact", head: true })
    .eq("student_id", w.userId)
    .eq("reason", reason);
  const coins = (count ?? 0) > 0 ? 0 : CASE_COINS;
  if (coins) await addCoins(w.userId, coins, reason);
  // 가장 좋은 기록 (퀴즈 별). 화면에서 매긴 점수지만 문제 수를 넘지 않게
  const total = set.items.length;
  const score = Math.max(0, Math.min(total, Math.round(Number(result?.score) || 0)));
  const admin = createAdminClient();
  const { data: cur, error } = await admin.from("case_quiz_scores").select("best_score, plays").eq("student_id", w.userId).eq("set_id", set.id).maybeSingle();
  if (!error)
    await admin.from("case_quiz_scores").upsert({
      student_id: w.userId,
      set_id: set.id,
      best_score: Math.max(score, cur?.best_score ?? 0),
      total,
      plays: (cur?.plays ?? 0) + 1,
      updated_at: new Date().toISOString(),
    });
  await logActivity(w, "case-quiz", set.id);
  await logActivity(w, `subject:${set.subject}`);
  return { coins, data: await loadUncached(w.userId) };
}
