"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { museumHeart, museumTakeDown } from "@/app/(student)/actions";
import { PixelGrid } from "@/components/pixel/PixelGrid";
import { RetroWindow } from "@/components/ui/RetroWindow";
import { safeCall } from "@/lib/practice/call";
import type { MuseumArt } from "@/lib/pixel/museum";

/** 학년 미술관: 액자에 건 그림, 하트, 최신순·하트순 */
export function MuseumHall({ arts, ready, grade, grades, teacher }: { arts: MuseumArt[]; ready: boolean; grade: number; grades: number[]; teacher: boolean }) {
  const router = useRouter();
  const [sort, setSort] = useState<"new" | "heart">("new");
  const [local, setLocal] = useState<Record<string, { liked: boolean; hearts: number }>>({});
  const [msg, setMsg] = useState("");
  const view = arts.map((a) => ({ ...a, ...local[a.id] }));
  const shown = sort === "new" ? view : [...view].sort((a, b) => b.hearts - a.hearts);

  const heart = async (a: (typeof view)[number]) => {
    const res = await safeCall(() => museumHeart(a.id));
    if ("error" in res) return setMsg(res.error);
    setMsg("");
    setLocal((l) => ({ ...l, [a.id]: { liked: res.liked, hearts: a.hearts + (res.liked ? 1 : -1) } }));
  };

  return (
    <RetroWindow title={`${grade}학년 미술관 (작품 ${arts.length}점)`}>
      {teacher && grades.length > 1 && (
        <div className="mb-3 flex flex-wrap gap-2 font-pixel text-body">
          {grades.map((g) => (
            <Link key={g} href={`/museum?grade=${g}`} className={`h-9 px-3 leading-9 ${g === grade ? "win-bevel-pressed bg-paper font-bold" : "win-bevel"}`}>
              {g}학년
            </Link>
          ))}
        </div>
      )}
      {!ready ? (
        <p className="font-pixel text-body">미술관을 준비 중이에요. 선생님께 알려 주세요!</p>
      ) : arts.length === 0 ? (
        <p className="font-pixel text-body text-text-muted">
          아직 걸린 작품이 없어요. 그림을 그려서 우리 반 갤러리에 건 뒤, [🏛️ 미술관에 걸기]를 눌러 봐요!
        </p>
      ) : (
        <>
          <div className="mb-3 flex gap-2 font-pixel text-body">
            {(
              [
                ["new", "새로 걸린 순"],
                ["heart", "하트 많은 순"],
              ] as const
            ).map(([id, label]) => (
              <button key={id} type="button" onClick={() => setSort(id)} className={`h-9 px-3 ${sort === id ? "win-bevel-pressed bg-paper font-bold" : "win-bevel"}`}>
                {label}
              </button>
            ))}
          </div>
          {msg && <p className="mb-2 font-pixel text-small text-red-500">{msg}</p>}
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {shown.map((a) => (
              <li key={a.id} className="flex flex-col items-center gap-1 border-3 border-navy-900 bg-paper p-2 font-pixel text-small">
                {/* 액자 */}
                <div className="border-4 border-[#8a5a2b] bg-[#f3e2c0] p-1.5 shadow-[3px_3px_0_#22243a]">
                  <PixelGrid rows={a.rows} bits={a.bits} cell={8} label={`${a.nickname}의 작품: ${a.title}`} />
                </div>
                <span className="mt-1 max-w-full truncate font-bold">{a.title}</span>
                <span className="text-text-muted">
                  {a.classNo}반 {a.nickname} · {a.bits}비트
                </span>
                <div className="flex items-center gap-2">
                  {a.mine || teacher ? (
                    <span className="text-body">♥ {a.hearts}</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => heart(a)}
                      aria-pressed={a.liked}
                      className={`win-bevel h-8 px-2 text-body active:win-bevel-pressed ${a.liked ? "text-red-500" : ""}`}
                    >
                      {a.liked ? "♥" : "♡"} {a.hearts}
                    </button>
                  )}
                  {teacher && (
                    <button
                      type="button"
                      onClick={async () => {
                        if (!window.confirm("이 작품을 미술관에서 내릴까요? (반 갤러리에는 남아요)")) return;
                        const res = await safeCall(() => museumTakeDown(a.id, grade));
                        if ("error" in res) return setMsg(res.error ?? "");
                        router.refresh();
                      }}
                      className="underline underline-offset-2"
                    >
                      내리기
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </RetroWindow>
  );
}
