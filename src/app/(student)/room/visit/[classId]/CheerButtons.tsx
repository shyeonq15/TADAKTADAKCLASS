"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cheerClass } from "@/app/(student)/actions";
import { safeCall } from "@/lib/practice/call";

// 서버 모듈(lib/room/visit)을 화면에서 가져오지 않으려고 같은 목록을 둬요
const CHEER_BUTTONS = [
  ["clap", "👏 멋져요"],
  ["heart", "💖 예뻐요"],
  ["star", "🌟 최고"],
  ["bunny", "🐰 또 올게"],
] as const;

/** 정해진 응원만 (자유 글 없음). 한 반에 하루 한 번, 다시 누르면 바뀌어요 */
export function CheerButtons({ classId, mine }: { classId: string; mine: string | null }) {
  const router = useRouter();
  const [picked, setPicked] = useState(mine);
  const [msg, setMsg] = useState("");
  return (
    <div className="flex flex-col gap-2 font-pixel text-body">
      <div className="flex flex-wrap gap-2">
        {CHEER_BUTTONS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={async () => {
              const res = await safeCall(() => cheerClass(classId, id));
              if ("error" in res) return setMsg(res.error ?? "");
              setPicked(id);
              router.refresh(); // 위쪽 받은 응원 수도 바로 바뀌게
              setMsg("응원을 남겼다! 오늘 다시 누르면 응원이 바뀌어요.");
            }}
            className={`h-10 px-3 ${picked === id ? "win-bevel-pressed bg-yellow-400 font-bold" : "win-bevel"}`}
          >
            {label}
          </button>
        ))}
      </div>
      {msg && <p className="text-small">{msg}</p>}
    </div>
  );
}
