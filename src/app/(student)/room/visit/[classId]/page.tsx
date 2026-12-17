import { connection } from "next/server";
import { Suspense } from "react";
import { ClassRoom } from "@/components/room/ClassRoom";
import { PixelGrid } from "@/components/pixel/PixelGrid";
import { DesktopBackground } from "@/components/ui/DesktopBackground";
import { Loading } from "@/components/ui/Loading";
import { PixelLink } from "@/components/ui/PixelButton";
import { RetroWindow } from "@/components/ui/RetroWindow";
import { requireStudent } from "@/lib/auth/viewer";
import { gradeScope } from "@/lib/grade/scope";
import { CHEERS, loadVisit, type CheerKind } from "@/lib/room/visit";
import { CheerButtons } from "./CheerButtons";

async function Content({ params }: { params: PageProps<"/room/visit/[classId]">["params"] }) {
  await connection();
  const v = await requireStudent();
  const { classId } = await params;
  const scope = await gradeScope(v);
  // 선생님은 어느 학년이든: 반이 속한 학년을 찾아요
  let s = scope;
  if (v.role === "teacher" && scope && !scope.classes.some((c) => c.id === classId)) {
    for (const g of scope.grades) {
      const other = await gradeScope(v, g);
      if (other?.classes.some((c) => c.id === classId)) s = other;
    }
  }
  const data = s ? await loadVisit(s, v.userId, classId) : null;
  if (!data) {
    return (
      <RetroWindow title="앗!">
        <p className="font-pixel text-body">같은 학년 반에만 놀러 갈 수 있어요.</p>
      </RetroWindow>
    );
  }
  const { room } = data;
  return (
    <div className="flex flex-col gap-5">
      <RetroWindow title={`${data.classNo}반_미니룸.exe (구경 중)`}>
        <ClassRoom wall={room.wall} floor={room.floor} furniture={room.furniture} members={room.members} />
        <p className="mt-2 font-pixel text-small text-text-muted">미니미에 마우스를 올리면 닉네임이 보여요. 반짝이는 친구는 오늘의 미션을 끝냈어요!</p>
      </RetroWindow>
      <RetroWindow title={`${data.classNo}반에 응원 남기기`}>
        {!data.ready ? (
          <p className="font-pixel text-body">놀러가기를 준비 중이에요. 선생님께 알려 주세요!</p>
        ) : (
          <>
            <p className="mb-2 font-pixel text-body text-navy-900">
              최근 7일 받은 응원:{" "}
              {(Object.keys(CHEERS) as CheerKind[]).map((k) => (
                <span key={k} className="mr-3 inline-block">
                  {CHEERS[k].split(" ")[0]} {data.cheers[k]}
                </span>
              ))}
            </p>
            {v.role === "teacher" ? (
              <p className="font-pixel text-small text-text-muted">응원은 학생만 남길 수 있어요.</p>
            ) : (
              <CheerButtons classId={data.classId} mine={data.myCheer} />
            )}
          </>
        )}
      </RetroWindow>
      <RetroWindow title={`🖼️ ${data.classNo}반 픽셀 갤러리`}>
        {data.arts.length === 0 ? (
          <p className="font-pixel text-body text-text-muted">아직 걸린 그림이 없어요.</p>
        ) : (
          <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
            {data.arts.map((a) => (
              <li key={a.id} className="flex flex-col items-center gap-1 font-pixel text-small">
                <PixelGrid rows={a.rows} bits={a.bits} cell={6} label={`${a.nickname}의 그림: ${a.title}`} />
                <span className="max-w-full truncate font-bold">{a.title}</span>
                <span className="text-text-muted">{a.nickname}</span>
              </li>
            ))}
          </ul>
        )}
      </RetroWindow>
    </div>
  );
}

export default function VisitPage(props: PageProps<"/room/visit/[classId]">) {
  return (
    <DesktopBackground>
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="title-lime mb-4 text-center text-title">🚪 놀러 왔어요!</h1>
        <div className="mb-4 flex justify-center gap-2">
          <PixelLink href="/room/visit" variant="ghost" size="sm">
            다른 반 고르기
          </PixelLink>
          <PixelLink href="/room" variant="ghost" size="sm">
            우리 반으로
          </PixelLink>
        </div>
        <Suspense fallback={<Loading />}>
          <Content params={props.params} />
        </Suspense>
      </main>
    </DesktopBackground>
  );
}
