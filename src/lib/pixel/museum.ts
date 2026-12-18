import "server-only";

// 학년 미술관 (서버 전용): 반 갤러리 그림 중 그린 학생이 "미술관에 걸기"를 누른 것만, 같은 학년 모두가 봐요.
// 반응은 하트만 (한 사람이 한 그림에 한 번). 선생님은 미술관에서 내릴 수 있어요.

import { toPixelBits, type PixelBits } from "@/config/pixel";
import type { GradeScope } from "@/lib/grade/scope";
import { inScope } from "@/lib/grade/scope";
import { createAdminClient } from "@/lib/supabase/admin";

export const MUSEUM_LIMIT = 60;

export type MuseumArt = {
  id: string;
  title: string;
  bits: PixelBits;
  rows: string[];
  nickname: string;
  classNo: number;
  mine: boolean;
  hearts: number;
  liked: boolean;
  at: string;
};

const missing = (e: { code?: string } | null) => !!e && ["42P01", "PGRST205", "42703", "PGRST204"].includes(e.code ?? "");
const NOT_READY = "학년 미술관을 준비 중이에요. 선생님께 알려 주세요!";

export async function loadMuseum(scope: GradeScope, myId: string): Promise<{ arts: MuseumArt[]; ready: boolean }> {
  const ids = scope.classes.map((c) => c.id);
  if (!ids.length) return { arts: [], ready: true };
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("pixel_arts")
    .select("id, title, bits, rows, student_id, class_id, museum_at, profiles!pixel_arts_student_id_fkey!inner(nickname)")
    .in("class_id", ids)
    .eq("in_museum", true)
    .order("museum_at", { ascending: false })
    .limit(MUSEUM_LIMIT);
  if (error) return { arts: [], ready: !missing(error) };
  type Row = { id: string; title: string; bits: number; rows: string[]; student_id: string; class_id: string; museum_at: string; profiles: { nickname: string | null } };
  const rows = (data ?? []) as unknown as Row[];
  const { data: likes } = rows.length ? await admin.from("pixel_likes").select("art_id, student_id").in("art_id", rows.map((r) => r.id)) : { data: [] };
  return {
    ready: true,
    arts: rows.map((r) => {
      const mine = (likes ?? []).filter((l) => l.art_id === r.id);
      return {
        id: r.id,
        title: r.title,
        bits: toPixelBits(r.bits),
        rows: r.rows,
        nickname: r.profiles.nickname ?? "친구",
        classNo: scope.classes.find((c) => c.id === r.class_id)?.classNo ?? 0,
        mine: r.student_id === myId,
        hearts: mine.length,
        liked: mine.some((l) => l.student_id === myId),
        at: r.museum_at,
      };
    }),
  };
}

/** 내 그림을 미술관에 걸기 / 내리기 */
export async function setMyMuseum(userId: string, artId: string, on: boolean): Promise<{ ok: true } | { error: string }> {
  const { data, error } = await createAdminClient()
    .from("pixel_arts")
    .update({ in_museum: on, museum_at: on ? new Date().toISOString() : null })
    .eq("id", artId)
    .eq("student_id", userId)
    .select("id");
  if (error) return { error: missing(error) ? NOT_READY : "바꾸지 못했어요. 다시 해 주세요." };
  if (!data?.length) return { error: "내 그림만 걸 수 있어요." };
  return { ok: true };
}

/** 선생님: 미술관에서 내리기 (반 갤러리에는 남아요) */
export async function teacherTakeDown(scope: GradeScope, artId: string) {
  const admin = createAdminClient();
  const { data } = await admin.from("pixel_arts").select("class_id").eq("id", artId).maybeSingle();
  if (!inScope(scope, data?.class_id)) return { error: "이 학년 그림이 아니에요." };
  await admin.from("pixel_arts").update({ in_museum: false, museum_at: null }).eq("id", artId);
  return { ok: true as const };
}

/** 하트 누르기 / 취소 (같은 학년 미술관 그림만, 내 그림에는 못 눌러요) */
export async function toggleHeart(scope: GradeScope, userId: string, artId: string): Promise<{ liked: boolean } | { error: string }> {
  const admin = createAdminClient();
  const { data: art, error } = await admin.from("pixel_arts").select("class_id, student_id, in_museum").eq("id", artId).maybeSingle();
  if (missing(error)) return { error: NOT_READY };
  if (!art || !art.in_museum || !inScope(scope, art.class_id)) return { error: "미술관에서 내려간 그림이에요." };
  if (art.student_id === userId) return { error: "내 그림에는 하트를 줄 수 없어요. 친구 그림에 응원을 보내요!" };
  const { data: had } = await admin.from("pixel_likes").select("art_id").eq("art_id", artId).eq("student_id", userId).maybeSingle();
  if (had) {
    await admin.from("pixel_likes").delete().eq("art_id", artId).eq("student_id", userId);
    return { liked: false };
  }
  const { error: e2 } = await admin.from("pixel_likes").upsert({ art_id: artId, student_id: userId }, { ignoreDuplicates: true });
  if (e2) return { error: missing(e2) ? NOT_READY : "하트를 보내지 못했어요." };
  return { liked: true };
}
