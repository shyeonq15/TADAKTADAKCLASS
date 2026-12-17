import "server-only";

// 같은 학년 반들 (학년 미술관 · 다른 반 놀러가기 · 반을 넘는 친구 대결에서 함께 써요)
//  · 학생: 내 반이 속한 학년
//  · 선생님: 우리 학교 이번 학년도 학년 중 고른 학년 (안 고르면 가장 낮은 학년)

import { schoolYearOf } from "@/lib/auth/config";
import type { Viewer } from "@/lib/auth/viewer";
import { createAdminClient } from "@/lib/supabase/admin";

export type GradeClass = { id: string; classNo: number };
export type GradeScope = { schoolYearId: string; grade: number; classes: GradeClass[]; grades: number[]; myClassId: string | null };

export async function gradeScope(v: Viewer, askedGrade?: number): Promise<GradeScope | null> {
  const admin = createAdminClient();
  if (v.enrollment) {
    const { data } = await admin
      .from("classes")
      .select("id, class_no")
      .eq("school_year_id", v.enrollment.schoolYearId)
      .eq("grade", v.enrollment.grade)
      .order("class_no");
    return {
      schoolYearId: v.enrollment.schoolYearId,
      grade: v.enrollment.grade,
      classes: (data ?? []).map((c) => ({ id: c.id, classNo: c.class_no })),
      grades: [v.enrollment.grade],
      myClassId: v.enrollment.classId,
    };
  }
  if (v.role !== "teacher") return null;
  const { data } = await admin
    .from("classes")
    .select("id, grade, class_no, school_year_id, school_years!inner(year, school_id)")
    .eq("school_years.school_id", v.schoolId)
    .eq("school_years.year", schoolYearOf())
    .order("grade")
    .order("class_no");
  const all = data ?? [];
  if (!all.length) return null;
  const grades = [...new Set(all.map((c) => c.grade))];
  const grade = askedGrade && grades.includes(askedGrade) ? askedGrade : grades[0];
  const mine = all.filter((c) => c.grade === grade);
  return { schoolYearId: mine[0].school_year_id, grade, classes: mine.map((c) => ({ id: c.id, classNo: c.class_no })), grades, myClassId: null };
}

/** 이 반이 내 학년 반인지 */
export const inScope = (scope: GradeScope, classId: string | null | undefined) => !!classId && scope.classes.some((c) => c.id === classId);

/** 이 반과 같은 학년(같은 학년도) 반 id 모두 (반을 넘는 친구 대결) */
export async function gradeClassIds(classId: string | null): Promise<string[]> {
  if (!classId) return [];
  const admin = createAdminClient();
  const { data: me } = await admin.from("classes").select("grade, school_year_id").eq("id", classId).maybeSingle();
  if (!me) return [classId];
  const { data } = await admin.from("classes").select("id").eq("school_year_id", me.school_year_id).eq("grade", me.grade);
  return (data ?? []).map((c) => c.id);
}

/** 두 반이 같은 학년인지 */
export async function sameGrade(a: string | null, b: string | null) {
  if (!a || !b) return false;
  if (a === b) return true;
  return (await gradeClassIds(a)).includes(b);
}
