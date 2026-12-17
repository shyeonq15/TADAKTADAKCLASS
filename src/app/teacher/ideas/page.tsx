import { connection } from "next/server";
import { Suspense } from "react";
import { PixelGrid } from "@/components/pixel/PixelGrid";
import { Loading } from "@/components/ui/Loading";
import { RetroWindow } from "@/components/ui/RetroWindow";
import { IDEA_KINDS, ITEM_IDEAS, type IdeaStatus } from "@/config/shop";
import { requireTeacher } from "@/lib/auth/viewer";
import { loadSchoolIdeas } from "@/lib/ideas/server";
import { saveIdea } from "./actions";

const LABELS: Record<IdeaStatus, string> = { new: "새로 옴", later: "고민 중", adopted: "채택 (코인 지급)", declined: "이번엔 어려워요" };
const STATUS_CLASS: Record<IdeaStatus, string> = { new: "bg-yellow-400", later: "bg-sky-200", adopted: "bg-lime-400", declined: "bg-win-shadow" };

async function List() {
  await connection();
  const t = await requireTeacher();
  const { items, ready } = await loadSchoolIdeas(t.schoolId);
  const fresh = items.filter((i) => i.status === "new").length;
  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-title text-title text-paper">아이템 아이디어함 {fresh > 0 && <span className="text-yellow-400">· 새 아이디어 {fresh}개</span>}</h1>
      {!ready && (
        <RetroWindow title="처음 한 번 준비가 필요해요">
          <p className="text-body">
            Supabase 대시보드 → SQL Editor 에서 <code>supabase/migrations/20261217000003_item_ideas.sql</code> 내용을 붙여 넣고 Run 해 주세요.
          </p>
        </RetroWindow>
      )}
      <RetroWindow title={`학생이 그린 아이템 (${items.length})`}>
        <p className="mb-3 text-small text-text-muted">
          학생이 &ldquo;갖고 싶은 아이템&rdquo;을 픽셀로 그려 보냈어요. 채택하면 학생에게 {ITEM_IDEAS.adoptCoins}코인을 한 번 줘요. 실제 상점 아이템으로 넣으려면 아래
          &ldquo;그림 코드&rdquo;를 Claude에게 붙여 넣고 &ldquo;이 그림으로 상점 아이템 만들어 줘&rdquo;라고 하면 돼요.
        </p>
        {items.length === 0 ? (
          <p className="text-body">아직 아이디어가 없어요.</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {items.map((i) => (
              <li key={i.id} className="win-bevel-pressed flex flex-wrap gap-3 bg-paper px-3 py-2 text-body">
                <PixelGrid rows={i.rows} bits={i.bits} cell={8} label={`${i.name} 그림`} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2 text-small">
                    <strong className="text-body">{i.name}</strong>
                    <span>{IDEA_KINDS[i.kind]}</span>
                    <span className={`border-2 border-navy-900 px-2 ${STATUS_CLASS[i.status]}`}>{LABELS[i.status]}</span>
                    <span>
                      {i.classLabel}반 · {i.realName ?? "-"} ({i.nickname})
                    </span>
                    <span className="ml-auto text-text-muted">{new Date(i.at).toLocaleString("ko-KR")}</span>
                  </div>
                  {i.note && <p className="break-words">{i.note}</p>}
                  <details className="text-small">
                    <summary className="cursor-pointer">그림 코드 ({i.bits}비트)</summary>
                    <pre className="mt-1 overflow-x-auto bg-surface p-2 font-typing">{JSON.stringify({ name: i.name, kind: i.kind, bits: i.bits, rows: i.rows })}</pre>
                  </details>
                  <form action={saveIdea} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="id" value={i.id} />
                    <input
                      name="reply"
                      defaultValue={i.reply ?? ""}
                      maxLength={300}
                      placeholder="답장 (학생에게 보여요)"
                      className="win-bevel-pressed h-9 min-w-0 flex-1 bg-paper px-2 text-small outline-none"
                    />
                    <select name="status" defaultValue={i.status} className="win-bevel h-9 px-2 text-small">
                      {(Object.keys(LABELS) as IdeaStatus[]).map((s) => (
                        <option key={s} value={s}>
                          {LABELS[s]}
                        </option>
                      ))}
                    </select>
                    <button className="win-bevel h-9 px-3 text-small active:win-bevel-pressed">저장</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </RetroWindow>
    </div>
  );
}

export default function TeacherIdeasPage() {
  return (
    <Suspense fallback={<Loading />}>
      <List />
    </Suspense>
  );
}
