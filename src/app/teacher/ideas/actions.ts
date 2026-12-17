"use server";

import { revalidatePath } from "next/cache";
import { getViewer } from "@/lib/auth/viewer";
import { decideIdea } from "@/lib/ideas/server";

/** 아이디어 상태 바꾸기·답장 (폼에서 부름). 채택하면 학생에게 코인 (한 번만) */
export async function saveIdea(formData: FormData) {
  const v = await getViewer();
  if (v?.role !== "teacher") return;
  const reply = formData.get("reply");
  await decideIdea(v.schoolId, String(formData.get("id")), {
    status: formData.get("status") ? String(formData.get("status")) : undefined,
    reply: reply === null ? undefined : String(reply),
  });
  revalidatePath("/teacher/ideas");
}
