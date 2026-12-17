import "server-only";

// 다른 반 놀러가기 (서버 전용): 같은 학년 다른 반 미니룸 구경 + 정해진 응원 이모티콘.
// 보이는 것은 닉네임·미니미·반 미니룸·반 갤러리뿐이에요 (실명·기록·점수는 안 보여요).

import type { GradeScope } from "@/lib/grade/scope";
import { inScope } from "@/lib/grade/scope";
import { loadClassGallery, type PixelArt } from "@/lib/pixel/server";
import { dayKeyKST } from "@/lib/practice/day";
import { loadRoom, type RoomData } from "@/lib/room/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const CHEERS = { clap: "👏 멋져요", heart: "💖 예뻐요", star: "🌟 최고", bunny: "🐰 또 올게" } as const;
export type CheerKind = keyof typeof CHEERS;
export type CheerCounts = Record<CheerKind, number>;

const missing = (e: { code?: string } | null) => !!e && ["42P01", "PGRST205"].includes(e.code ?? "");
const zero = (): CheerCounts => ({ clap: 0, heart: 0, star: 0, bunny: 0 });
/** 최근 7일 */
const weekAgo = () => dayKeyKST(Date.now() - 6 * 86400000);

async function cheerRows(classIds: string[]) {
  if (!classIds.length) return { rows: [], ready: true };
  const { data, error } = await createAdminClient()
    .from("class_cheers")
    .select("to_class, from_class, from_student, emoji, day")
    .in("to_class", classIds)
    .gte("day", weekAgo());
  return { rows: (data ?? []) as { to_class: string; from_class: string | null; from_student: string; emoji: CheerKind; day: string }[], ready: !missing(error) };
}

const count = (rows: { emoji: CheerKind }[]) => rows.reduce((c, r) => ((c[r.emoji] = (c[r.emoji] ?? 0) + 1), c), zero());

export type VisitClass = { id: string; classNo: number; mine: boolean; cheers: number };

/** 놀러 갈 반 목록 (최근 7일 응원 수) */
export async function loadVisitList(scope: GradeScope): Promise<VisitClass[]> {
  const { rows } = await cheerRows(scope.classes.map((c) => c.id));
  return scope.classes.map((c) => ({ id: c.id, classNo: c.classNo, mine: c.id === scope.myClassId, cheers: rows.filter((r) => r.to_class === c.id).length }));
}

export type VisitData = {
  classId: string;
  classNo: number;
  room: RoomData;
  arts: PixelArt[];
  cheers: CheerCounts;
  myCheer: CheerKind | null;
  ready: boolean;
};

export async function loadVisit(scope: GradeScope, viewerId: string, classId: string): Promise<VisitData | null> {
  if (!inScope(scope, classId)) return null;
  const [room, arts, { rows, ready }] = await Promise.all([
    loadRoom({ userId: viewerId, classId }),
    loadClassGallery(classId, viewerId),
    cheerRows([classId]),
  ]);
  if (!room) return null;
  const today = dayKeyKST();
  return {
    classId,
    classNo: scope.classes.find((c) => c.id === classId)!.classNo,
    // 다른 반 화면에는 출석번호를 보내지 않아요
    room: { ...room, members: room.members.map((m) => ({ ...m, number: 0 })), proposals: [] },
    arts: arts.map((a) => ({ ...a, mine: false })),
    cheers: count(rows),
    myCheer: rows.find((r) => r.from_student === viewerId && r.day === today)?.emoji ?? null,
    ready,
  };
}

/** 응원 남기기 (학생만, 우리 반에는 못 해요). 오늘 이미 남겼으면 종류만 바꿔요 */
export async function sendCheer(scope: GradeScope, viewerId: string, classId: string, emoji: string): Promise<{ ok: true } | { error: string }> {
  if (!(emoji in CHEERS)) return { error: "응원을 골라 주세요." };
  if (!scope.myClassId) return { error: "학생만 응원을 남길 수 있어요." };
  if (!inScope(scope, classId)) return { error: "같은 학년 반에만 놀러 갈 수 있어요." };
  if (classId === scope.myClassId) return { error: "우리 반에는 응원을 남길 수 없어요. 다른 반에 놀러 가 봐요!" };
  const { error } = await createAdminClient()
    .from("class_cheers")
    .upsert(
      { from_student: viewerId, from_class: scope.myClassId, to_class: classId, emoji, day: dayKeyKST(), created_at: new Date().toISOString() },
      { onConflict: "from_student,to_class,day" },
    );
  if (error) return { error: missing(error) ? "놀러가기를 준비 중이에요. 선생님께 알려 주세요!" : "응원을 남기지 못했어요. 다시 해 주세요." };
  return { ok: true };
}

/** 우리 반이 받은 응원 (최근 7일): 종류별 수 + 어느 반에서 왔는지 */
export async function loadReceivedCheers(scope: GradeScope): Promise<{ counts: CheerCounts; fromClasses: number[]; total: number } | null> {
  if (!scope.myClassId) return null;
  const { rows, ready } = await cheerRows([scope.myClassId]);
  if (!ready) return null;
  const fromClasses = [...new Set(rows.map((r) => scope.classes.find((c) => c.id === r.from_class)?.classNo).filter((n): n is number => !!n))].sort((a, b) => a - b);
  return { counts: count(rows), fromClasses, total: rows.length };
}
