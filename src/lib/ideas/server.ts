import "server-only";

// 아이템 아이디어함 (서버 전용): 학생이 픽셀로 그린 "갖고 싶은 아이템"을 선생님께 보내요.
// 선생님이 채택하면 학생에게 코인(한 번만). 실명은 선생님 화면에서만 보여요.

import { toPixelBits, validPixelRows, type PixelBits } from "@/config/pixel";
import { IDEA_KINDS, ITEM_IDEAS, type IdeaKind, type IdeaStatus } from "@/config/shop";
import { addCoins } from "@/lib/practice/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type MyIdea = { id: string; kind: IdeaKind; name: string; note: string | null; bits: PixelBits; rows: string[]; status: IdeaStatus; reply: string | null; at: string };
export type TeacherIdea = MyIdea & { nickname: string; realName: string | null; classLabel: string };

const NOT_READY = "아이디어함을 준비 중이에요. 선생님께 알려 주세요!";
const missing = (e: { code?: string } | null) => !!e && ["42P01", "PGRST205"].includes(e.code ?? "");
const BANNED = ["시발", "씨발", "병신", "개새", "존나", "좆", "fuck", "shit", "바보", "멍청"];
const bad = (s: string) => BANNED.some((w) => s.toLowerCase().replace(/\s/g, "").includes(w));
const isKind = (k: string): k is IdeaKind => k in IDEA_KINDS;
const STATUSES: IdeaStatus[] = ["new", "later", "adopted", "declined"];

export async function sendIdea(
  v: { userId: string; schoolId: string; classId: string | null },
  input: { kind: string; name: string; note: string; bits: number; rows: unknown },
): Promise<{ ok: true } | { error: string }> {
  const bits = toPixelBits(input.bits);
  if (!validPixelRows(input.rows, bits)) return { error: "그림이 올바르지 않아요. 다시 그려 주세요." };
  if (!isKind(input.kind)) return { error: "어떤 아이템인지 골라 주세요." };
  const name = String(input.name ?? "").trim().slice(0, 20);
  const note = String(input.note ?? "").trim().slice(0, 80) || null;
  if (!name) return { error: "아이템 이름을 써 주세요." };
  if (bad(name) || (note && bad(note))) return { error: "친구가 기분 좋을 말로 바꿔 볼까요?" };
  const admin = createAdminClient();
  const since = new Date(Date.now() - 24 * 3600000).toISOString();
  const { count, error: ce } = await admin.from("item_ideas").select("id", { count: "exact", head: true }).eq("student_id", v.userId).gte("created_at", since);
  if (missing(ce)) return { error: NOT_READY };
  if ((count ?? 0) >= ITEM_IDEAS.perDay) return { error: `아이디어는 하루에 ${ITEM_IDEAS.perDay}개까지 보낼 수 있어요. 내일 또 보내 주세요!` };
  const { error } = await admin
    .from("item_ideas")
    .insert({ school_id: v.schoolId, student_id: v.userId, class_id: v.classId, kind: input.kind, name, note, bits, rows: input.rows });
  if (error) return { error: missing(error) ? NOT_READY : "보내지 못했어요. 다시 해 주세요." };
  return { ok: true };
}

type Row = { id: string; kind: IdeaKind; name: string; note: string | null; bits: number; rows: string[]; status: IdeaStatus; reply: string | null; created_at: string };
const toIdea = (r: Row): MyIdea => ({ id: r.id, kind: r.kind, name: r.name, note: r.note, bits: toPixelBits(r.bits), rows: r.rows, status: r.status, reply: r.reply, at: r.created_at });

export async function loadMyIdeas(userId: string): Promise<{ items: MyIdea[]; ready: boolean }> {
  const { data, error } = await createAdminClient()
    .from("item_ideas")
    .select("id, kind, name, note, bits, rows, status, reply, created_at")
    .eq("student_id", userId)
    .order("created_at", { ascending: false })
    .limit(30);
  if (error) return { items: [], ready: !missing(error) };
  return { ready: true, items: ((data ?? []) as Row[]).map(toIdea) };
}

export async function loadSchoolIdeas(schoolId: string): Promise<{ items: TeacherIdea[]; ready: boolean }> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("item_ideas")
    .select("id, kind, name, note, bits, rows, status, reply, created_at, student_id, class_id")
    .eq("school_id", schoolId)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) return { items: [], ready: !missing(error) };
  const rows = (data ?? []) as (Row & { student_id: string; class_id: string | null })[];
  const studentIds = [...new Set(rows.map((r) => r.student_id))];
  const classIds = [...new Set(rows.map((r) => r.class_id).filter(Boolean))] as string[];
  const [{ data: people }, { data: classes }] = await Promise.all([
    studentIds.length ? admin.from("profiles").select("id, nickname, real_name").in("id", studentIds) : Promise.resolve({ data: [] }),
    classIds.length ? admin.from("classes").select("id, grade, class_no").in("id", classIds) : Promise.resolve({ data: [] }),
  ]);
  const person = new Map((people ?? []).map((p) => [p.id, p]));
  const cls = new Map((classes ?? []).map((c) => [c.id, `${c.grade}-${c.class_no}`]));
  return {
    ready: true,
    items: rows.map((r) => ({
      ...toIdea(r),
      nickname: person.get(r.student_id)?.nickname ?? "(나간 학생)",
      realName: person.get(r.student_id)?.real_name ?? null,
      classLabel: (r.class_id && cls.get(r.class_id)) || "-",
    })),
  };
}

/** 선생님: 상태 바꾸기·답장. 처음 채택할 때만 코인을 줘요 */
export async function decideIdea(schoolId: string, id: string, patch: { status?: string; reply?: string }) {
  const admin = createAdminClient();
  const update: { status?: IdeaStatus; reply?: string | null; decided_at?: string } = {};
  if (patch.status && STATUSES.includes(patch.status as IdeaStatus)) {
    update.status = patch.status as IdeaStatus;
    update.decided_at = new Date().toISOString();
  }
  if (patch.reply !== undefined) update.reply = patch.reply.trim().slice(0, 300) || null;
  await admin.from("item_ideas").update(update).eq("id", id).eq("school_id", schoolId);
  if (update.status === "adopted") {
    // 동시에 두 번 눌러도 한 번만: coins_given 을 false → true 로 바꾼 줄이 있을 때만 지급
    const { data } = await admin
      .from("item_ideas")
      .update({ coins_given: true })
      .eq("id", id)
      .eq("school_id", schoolId)
      .eq("coins_given", false)
      .select("student_id, name");
    const row = data?.[0];
    if (row) await addCoins(row.student_id, ITEM_IDEAS.adoptCoins, `아이템 아이디어 채택: ${row.name}`);
  }
}
