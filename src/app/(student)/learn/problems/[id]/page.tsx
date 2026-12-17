import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ClientOnly } from "@/components/ui/ClientOnly";
import { DesktopBackground } from "@/components/ui/DesktopBackground";
import { Loading } from "@/components/ui/Loading";
import { PY_PROBLEMS, pyProblem } from "@/data/pyProblems";
import { requireStudent } from "@/lib/auth/viewer";
import { loadMySolves } from "@/lib/pyproblems/server";
import { ProblemSolver } from "./ProblemSolver";

async function Content({ params }: { params: PageProps<"/learn/problems/[id]">["params"] }) {
  await connection();
  const { id } = await params;
  const p = pyProblem(id);
  if (!p) notFound();
  const v = await requireStudent();
  const { solves } = await loadMySolves(v.userId);
  const mine = solves.find((s) => s.problemId === id);
  const i = PY_PROBLEMS.indexOf(p);
  return (
    <ClientOnly fallback={<Loading />}>
      <ProblemSolver
        problem={p}
        number={i + 1}
        prevId={PY_PROBLEMS[i - 1]?.id ?? null}
        nextId={PY_PROBLEMS[i + 1]?.id ?? null}
        savedCode={mine?.code ?? null}
        solved={!!mine?.solved}
      />
    </ClientOnly>
  );
}

export default function ProblemPage(props: PageProps<"/learn/problems/[id]">) {
  return (
    <DesktopBackground quiet>
      <main className="mx-auto w-full max-w-6xl px-4 py-6">
        <Suspense fallback={<Loading />}>
          <Content params={props.params} />
        </Suspense>
      </main>
    </DesktopBackground>
  );
}
