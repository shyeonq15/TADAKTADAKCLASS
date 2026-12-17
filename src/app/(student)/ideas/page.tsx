import { connection } from "next/server";
import { Suspense } from "react";
import { PixelGrid } from "@/components/pixel/PixelGrid";
import { DesktopBackground } from "@/components/ui/DesktopBackground";
import { Loading } from "@/components/ui/Loading";
import { PixelLink } from "@/components/ui/PixelButton";
import { RetroWindow } from "@/components/ui/RetroWindow";
import { IDEA_KINDS, IDEA_STATUS, ITEM_IDEAS } from "@/config/shop";
import { requireStudent } from "@/lib/auth/viewer";
import { loadMyIdeas } from "@/lib/ideas/server";

async function List() {
  await connection();
  const v = await requireStudent();
  const { items, ready } = await loadMyIdeas(v.userId);
  return (
    <RetroWindow title={`내가 보낸 아이템 아이디어 (${items.length})`}>
      {!ready ? (
        <p className="font-pixel text-body">아이디어함을 준비 중이에요. 선생님께 알려 주세요!</p>
      ) : items.length === 0 ? (
        <p className="font-pixel text-body text-text-muted">아직 보낸 아이디어가 없어요. 갖고 싶은 아이템을 그려서 보내 봐요!</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((i) => (
            <li key={i.id} className="flex gap-3 border-b border-win-shadow pb-3 font-pixel text-body text-navy-900">
              <PixelGrid rows={i.rows} bits={i.bits} cell={5} label={`${i.name} 그림`} />
              <div className="flex min-w-0 flex-col gap-1">
                <span>
                  <strong>{i.name}</strong> <span className="text-small text-text-muted">{IDEA_KINDS[i.kind]}</span>
                </span>
                {i.note && <span className="text-small">{i.note}</span>}
                <span className={`w-fit border-2 border-navy-900 px-2 text-small ${i.status === "adopted" ? "bg-lime-400" : "bg-yellow-200"}`}>
                  {IDEA_STATUS[i.status]}
                  {i.status === "adopted" && ` +${ITEM_IDEAS.adoptCoins}코인`}
                </span>
                {i.reply && <span className="text-small">💬 선생님: {i.reply}</span>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </RetroWindow>
  );
}

export default function IdeasPage() {
  return (
    <DesktopBackground>
      <main className="mx-auto w-full max-w-2xl px-4 py-8">
        <h1 className="title-lime mb-4 text-center text-title">💡 아이템 아이디어함</h1>
        <div className="mb-4 flex justify-center">
          <PixelLink href="/pixel?idea=1" variant="reward" size="sm">
            🎨 새 아이템 그리러 가기
          </PixelLink>
        </div>
        <Suspense fallback={<Loading />}>
          <List />
        </Suspense>
      </main>
    </DesktopBackground>
  );
}
