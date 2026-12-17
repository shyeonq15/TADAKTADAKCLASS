import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { DesktopBackground } from "@/components/ui/DesktopBackground";
import { Loading } from "@/components/ui/Loading";
import { PixelLink } from "@/components/ui/PixelButton";
import { RetroWindow } from "@/components/ui/RetroWindow";
import { requireStudent } from "@/lib/auth/viewer";
import { gradeScope } from "@/lib/grade/scope";
import { loadVisitList } from "@/lib/room/visit";

async function Content({ searchParams }: { searchParams: PageProps<"/room/visit">["searchParams"] }) {
  await connection();
  const v = await requireStudent();
  const scope = await gradeScope(v, Number((await searchParams).grade) || undefined);
  if (!scope) return <p className="font-pixel text-body">반에 들어가 있어야 놀러 갈 수 있어요.</p>;
  const list = await loadVisitList(scope);
  return (
    <RetroWindow title={`${scope.grade}학년 반 목록`}>
      {v.role === "teacher" && scope.grades.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-2 font-pixel text-body">
          {scope.grades.map((g) => (
            <Link key={g} href={`/room/visit?grade=${g}`} className={`h-9 px-3 leading-9 ${g === scope.grade ? "win-bevel-pressed bg-paper font-bold" : "win-bevel"}`}>
              {g}학년
            </Link>
          ))}
        </div>
      )}
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {list.map((c) => (
          <li key={c.id}>
            <Link
              href={c.mine ? "/room" : `/room/visit/${c.id}`}
              className={`win-bevel flex flex-col items-center gap-1 p-4 font-pixel text-body text-navy-900 active:win-bevel-pressed ${c.mine ? "bg-lime-200" : ""}`}
            >
              <span className="text-heading">🚪 {c.classNo}반</span>
              <span className="text-small">{c.mine ? "우리 반" : "놀러 가기"}</span>
              <span className="text-small text-text-muted">최근 7일 응원 {c.cheers}개</span>
            </Link>
          </li>
        ))}
      </ul>
    </RetroWindow>
  );
}

export default function VisitListPage(props: PageProps<"/room/visit">) {
  return (
    <DesktopBackground>
      <main className="mx-auto w-full max-w-3xl px-4 py-8">
        <h1 className="title-lime mb-2 text-center text-title">🚪 다른 반 놀러가기</h1>
        <p className="mb-4 text-center font-pixel text-body text-navy-900">다른 반은 미니룸을 어떻게 꾸몄을까? 구경하고 응원을 남겨 봐요!</p>
        <div className="mb-4 flex justify-center gap-2">
          <PixelLink href="/room" variant="ghost" size="sm">
            우리 반으로
          </PixelLink>
          <PixelLink href="/museum" variant="reward" size="sm">
            🏛️ 학년 미술관
          </PixelLink>
        </div>
        <Suspense fallback={<Loading />}>
          <Content searchParams={props.searchParams} />
        </Suspense>
      </main>
    </DesktopBackground>
  );
}
