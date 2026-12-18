import "server-only";

// 파이썬 문제방 (서버 전용): 낸 횟수·처음 맞힌 때·마지막 코드 저장, 첫 정답 코인과 학습 활동.
// 채점은 브라우저에서 해요. 그래서 정답 보상은 한 문제에 한 번, 작게만 줘요.

import { PY_JUDGE } from "@/config/game";
import { pyProblem } from "@/data/pyProblems";
import { addCoins, logActivity, type Who } from "@/lib/practice/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type PySolve = { problemId: string; tries: number; solved: boolean; code: string | null };

const missing = (e: { code?: string } | null) => !!e && ["42P01", "PGRST205"].includes(e.code ?? "");

export async function loadMySolves(userId: string): Promise<{ solves: PySolve[]; ready: boolean }> {
  const { data, error } = await createAdminClient().from("py_solves").select("problem_id, tries, solved_at, code").eq("student_id", userId);
  if (error) return { solves: [], ready: !missing(error) };
  return { ready: true, solves: (data ?? []).map((r) => ({ problemId: r.problem_id, tries: r.tries, solved: !!r.solved_at, code: r.code })) };
}

export async function recordSubmit(
  who: Who,
  input: { problemId: string; code: string; passed: boolean },
): Promise<{ firstSolve: boolean; coins: number } | { error: string }> {
  if (!pyProblem(input.problemId)) return { error: "없는 문제예요." };
  const code = String(input.code ?? "").slice(0, PY_JUDGE.maxCode);
  const admin = createAdminClient();
  const { data: prev, error } = await admin
    .from("py_solves")
    .select("tries, solved_at")
    .eq("student_id", who.userId)
    .eq("problem_id", input.problemId)
    .maybeSingle();
  if (missing(error)) return { error: "파이썬 문제방 기록을 준비 중이에요. 채점은 되지만 기록은 아직 저장되지 않아요." };
  const now = new Date().toISOString();
  // 낸 횟수·코드 저장 (맞힌 때는 여기서 건드리지 않아요)
  await admin.from("py_solves").upsert({
    student_id: who.userId,
    problem_id: input.problemId,
    tries: (prev?.tries ?? 0) + 1,
    solved_at: prev?.solved_at ?? null,
    code,
    updated_at: now,
  });
  if (!input.passed || prev?.solved_at) return { firstSolve: false, coins: 0 };
  // 동시에 두 번 내도 한 번만: 아직 비어 있는 solved_at 을 내가 채운 경우에만 보상
  const { data: filled } = await admin
    .from("py_solves")
    .update({ solved_at: now })
    .eq("student_id", who.userId)
    .eq("problem_id", input.problemId)
    .is("solved_at", null)
    .select("problem_id");
  if (!filled?.length) return { firstSolve: false, coins: 0 };
  await addCoins(who.userId, PY_JUDGE.firstSolveCoins, `파이썬 문제방 ${input.problemId}`);
  await logActivity(who, "pyproblem", input.problemId);
  return { firstSolve: true, coins: PY_JUDGE.firstSolveCoins };
}
