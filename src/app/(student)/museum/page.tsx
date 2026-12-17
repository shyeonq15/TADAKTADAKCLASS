import { connection } from "next/server";
import { Suspense } from "react";
import { DesktopBackground } from "@/components/ui/DesktopBackground";
import { Loading } from "@/components/ui/Loading";
import { PixelLink } from "@/components/ui/PixelButton";
import { RetroWindow } from "@/components/ui/RetroWindow";
import { requireStudent } from "@/lib/auth/viewer";
import { gradeScope } from "@/lib/grade/scope";
import { loadMuseum } from "@/lib/pixel/museum";
import { MuseumHall } from "./MuseumHall";

async function Content({ searchParams }: { searchParams: PageProps<"/museum">["searchParams"] }) {
  await connection();
  const v = await requireStudent();
  const scope = await gradeScope(v, Number((await searchParams).grade) || undefined);
  if (!scope) {
    return (
      <RetroWindow title="학년 미술관">
        <p className="font-pixel text-body">반에 들어가 있어야 미술관에 들어갈 수 있어요.</p>
      </RetroWindow>
    );
  }
  const { arts, ready } = await loadMuseum(scope, v.userId);
  return <MuseumHall arts={arts} ready={ready} grade={scope.grade} grades={scope.grades} teacher={v.role === "teacher"} />;
}

export default function MuseumPage(props: PageProps<"/museum">) {
  return (
    <DesktopBackground>
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="title-lime mb-2 text-center text-title">🏛️ 학년 미술관</h1>
        <p className="mb-4 text-center font-pixel text-body text-navy-900">우리 학년 친구들이 0과 1로 그린 작품이에요. 마음에 드는 작품에 하트를 보내요!</p>
        <div className="mb-4 flex flex-wrap justify-center gap-2">
          <PixelLink href="/pixel" variant="success" size="sm">
            🎨 그림 그리러 가기
          </PixelLink>
          <PixelLink href="/room" variant="ghost" size="sm">
            우리 반으로
          </PixelLink>
        </div>
        <Suspense fallback={<Loading />}>
          <Content searchParams={props.searchParams} />
        </Suspense>
      </main>
    </DesktopBackground>
  );
}
