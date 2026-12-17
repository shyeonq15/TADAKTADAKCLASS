import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { DesktopBackground } from "@/components/ui/DesktopBackground";
import { Loading } from "@/components/ui/Loading";
import { PixelLink } from "@/components/ui/PixelButton";
import { RetroWindow } from "@/components/ui/RetroWindow";
import { PY_JUDGE } from "@/config/game";
import { lessonTitle, lessonUnit } from "@/data/codeNotes";
import { PY_PROBLEMS } from "@/data/pyProblems";
import { requireStudent } from "@/lib/auth/viewer";
import { loadMySolves } from "@/lib/pyproblems/server";

/** 단원별로 묶기 (문제의 강 번호 → 단원) */
function byUnit() {
  const groups: { unit: string; ids: string[] }[] = [];
  for (const p of PY_PROBLEMS) {
    const unit = lessonUnit(p.lesson) || "문제";
    const g = groups.find((x) => x.unit === unit);
    if (g) g.ids.push(p.id);
    else groups.push({ unit, ids: [p.id] });
  }
  return groups;
}

async function List() {
  await connection();
  const v = await requireStudent();
  const { solves, ready } = await loadMySolves(v.userId);
  const solved = new Set(solves.filter((s) => s.solved).map((s) => s.problemId));
  const tried = new Set(solves.map((s) => s.problemId));
  return (
    <RetroWindow title={`문제 목록 (맞힌 문제 ${solved.size} / ${PY_PROBLEMS.length})`}>
      {!ready && <p className="mb-3 font-pixel text-small text-red-500">기록을 준비 중이에요. 문제는 풀 수 있지만 맞힌 기록은 아직 저장되지 않아요.</p>}
      <div className="flex flex-col gap-4">
        {byUnit().map((g) => (
          <section key={g.unit}>
            <h2 className="mb-2 border-b-2 border-navy-900 pb-1 font-title text-heading text-navy-900">{g.unit}</h2>
            <ol className="grid gap-1.5 sm:grid-cols-2">
              {g.ids.map((id) => {
                const p = PY_PROBLEMS.find((x) => x.id === id)!;
                const n = PY_PROBLEMS.indexOf(p) + 1;
                const ok = solved.has(id);
                return (
                  <li key={id}>
                    <Link
                      href={`/learn/problems/${id}`}
                      className={`win-bevel flex items-center gap-2 px-2 py-1.5 font-pixel text-small ${ok ? "bg-lime-200" : tried.has(id) ? "bg-yellow-200" : ""}`}
                    >
                      <span className="w-10 shrink-0 font-title text-body">{n}번</span>
                      <span className="min-w-0 flex-1 truncate">{p.title}</span>
                      <span className="shrink-0 text-text-muted" title={lessonTitle(p.lesson)}>
                        {p.lesson}강
                      </span>
                      <span>{ok ? "✅" : tried.has(id) ? "✏️" : "▶"}</span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          </section>
        ))}
      </div>
    </RetroWindow>
  );
}

export default function ProblemsPage() {
  return (
    <DesktopBackground>
      <main className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 py-8">
        <div className="text-center">
          <h1 className="title-lime text-title">🧩 파이썬 문제방</h1>
          <p className="mt-1 font-pixel text-body text-navy-900">
            코드를 짜서 [제출]하면 숨은 채점 데이터로 맞았는지 알려 줘요. 처음 맞히면 코인 {PY_JUDGE.firstSolveCoins}개!
          </p>
          <p className="font-pixel text-small text-text-muted">문제 옆 &ldquo;N강&rdquo;은 이 문제를 풀려면 배워야 하는 파이썬 첫걸음 강이에요.</p>
        </div>
        <div className="flex justify-center">
          <PixelLink href="/learn" variant="ghost" size="sm">
            파이썬 첫걸음 강의로
          </PixelLink>
        </div>
        <Suspense fallback={<Loading />}>
          <List />
        </Suspense>
      </main>
    </DesktopBackground>
  );
}
