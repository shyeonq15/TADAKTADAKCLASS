import { connection } from "next/server";
import { Suspense } from "react";
import { DesktopBackground } from "@/components/ui/DesktopBackground";
import { Loading } from "@/components/ui/Loading";
import { RetroWindow } from "@/components/ui/RetroWindow";
import { requireStudent } from "@/lib/auth/viewer";
import { loadRoom } from "@/lib/room/server";
import { loadClassNews } from "@/lib/room/news";
import { loadClassGallery } from "@/lib/pixel/server";
import { PixelGallery } from "./PixelGallery";
import { PixelLink } from "@/components/ui/PixelButton";
import Link from "next/link";
import { RoomScreen } from "./RoomScreen";
import { gradeScope } from "@/lib/grade/scope";
import { CHEERS, loadReceivedCheers, type CheerKind } from "@/lib/room/visit";

async function Content() {
  await connection();
  const v = await requireStudent();
  const classId = v.enrollment?.classId ?? null;
  const [room, news, arts, cheers] = await Promise.all([
    loadRoom({ userId: v.userId, classId }),
    classId ? loadClassNews(classId) : [],
    classId ? loadClassGallery(classId, v.userId) : [],
    gradeScope(v).then((s) => (s ? loadReceivedCheers(s) : null)),
  ]);
  if (!room) {
    return (
      <RetroWindow title="우리 반 미니룸">
        <p className="font-pixel text-body">반에 들어가 있는 학생만 미니룸을 볼 수 있어요. 선생님은 교사 화면에서 반별로 볼 수 있어요.</p>
      </RetroWindow>
    );
  }
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-end gap-2">
        {cheers && cheers.total > 0 && (
          <span className="mr-auto border-2 border-navy-900 bg-paper px-2 py-1 font-pixel text-small text-navy-900">
            최근 7일 {cheers.fromClasses.join("·")}반 친구들이 놀러 와서 응원했어요!{" "}
            {(Object.keys(CHEERS) as CheerKind[])
              .filter((k) => cheers.counts[k] > 0)
              .map((k) => `${CHEERS[k].split(" ")[0]}${cheers.counts[k]}`)
              .join(" ")}
          </span>
        )}
        <PixelLink href="/room/visit" variant="success" size="sm">
          🚪 다른 반 놀러가기
        </PixelLink>
        <PixelLink href="/museum" variant="ghost" size="sm">
          🏛️ 학년 미술관
        </PixelLink>
        <PixelLink href="/raid" variant="reward" size="sm">
          ⚔️ 이번 주 협동 레이드 보기
        </PixelLink>
      </div>
      <RoomScreen initial={room} />
      <div className="mt-5 grid gap-5 md:grid-cols-[1fr_280px]">
        <RetroWindow title="📢 우리 반 소식">
          {news.length === 0 ? (
            <p className="font-pixel text-body text-text-muted">이번 주 소식이 아직 없어요. 첫 소식의 주인공이 되어 봐요!</p>
          ) : (
            <ul className="flex flex-col font-pixel text-body text-navy-900">
              {news.map((n, i) => (
                <li key={i} className="flex items-start gap-2 border-b border-win-shadow py-1.5">
                  <span className="w-6 shrink-0 text-center">{n.icon}</span>
                  <span className="min-w-0 flex-1">{n.text}</span>
                  <span className="shrink-0 text-small text-text-muted">
                    {new Date(n.at).toLocaleDateString("ko-KR", { month: "numeric", day: "numeric", timeZone: "Asia/Seoul" })}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 font-pixel text-small text-text-muted">최근 7일 동안 우리 반 친구들이 해낸 일이에요. 축하해 줘요! 👏</p>
        </RetroWindow>
        <RetroWindow title="친구 미니홈피">
          <ul className="flex flex-wrap gap-1 font-pixel text-small">
            {room.members.map((m) => (
              <li key={m.id}>
                <Link
                  href={m.id === v.userId ? "/profile" : `/profile/${m.id}`}
                  className={`inline-block border-2 border-navy-900 px-2 py-0.5 hover:bg-sky-100 ${m.id === v.userId ? "bg-lime-400 font-bold" : "bg-paper"}`}
                >
                  {m.nickname}
                </Link>
              </li>
            ))}
          </ul>
        </RetroWindow>
      </div>
      <div className="mt-5">
        <PixelGallery arts={arts} />
      </div>
    </>
  );
}

export default function RoomPage() {
  return (
    <DesktopBackground>
      <main className="mx-auto w-full max-w-5xl px-4 py-8">
        <h1 className="title-lime mb-6 text-center text-title">우리 반 미니룸</h1>
        <Suspense fallback={<Loading />}>
          <Content />
        </Suspense>
      </main>
    </DesktopBackground>
  );
}
