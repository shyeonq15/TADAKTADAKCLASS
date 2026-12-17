// 파이썬 문제방 검사: 정답 코드가 모든 채점 데이터를 통과하는지, 예시가 채점 데이터에 들어 있는지.
// 처음 한 번: npm i --no-save pyodide@0.29.0   그다음: node scripts/check-pyproblems.mjs
// (src/data/pyProblems.ts 를 읽으려고 tsx 로 실행해요: npx tsx scripts/check-pyproblems.mjs)
import { loadPyodide } from "pyodide";
import { PY_PROBLEMS, normalizeOutput } from "../src/data/pyProblems.ts";
import { ANSWERS } from "./pyproblem-answers.mjs";

const py = await loadPyodide();
py.runPython(`
import sys, io
def __run(code, stdin):
    out = io.StringIO()
    sys.stdin = io.StringIO(stdin); sys.stdout = out
    try:
        exec(compile(code, "<x>", "exec"), {"__name__": "__main__"})
    finally:
        sys.stdin = sys.__stdin__; sys.stdout = sys.__stdout__
    return out.getvalue()
`);
const run = py.globals.get("__run");
let bad = 0;
const ids = new Set();
for (const p of PY_PROBLEMS) {
  if (ids.has(p.id)) (bad++, console.log("중복 id", p.id));
  ids.add(p.id);
  const code = ANSWERS[p.id];
  if (!code) { bad++; console.log("정답 없음", p.id); continue; }
  for (const s of p.samples) if (!p.tests.some((t) => t.input === s.input && t.output === s.output)) (bad++, console.log("예시가 채점에 없음", p.id));
  for (const t of p.tests) {
    let got;
    try { got = run(code, t.input); } catch (e) { got = "ERROR " + e.message; }
    if (normalizeOutput(got) !== normalizeOutput(t.output)) { bad++; console.log("틀림", p.id, JSON.stringify(t.input), "기대", JSON.stringify(t.output), "결과", JSON.stringify(got)); }
  }
}
console.log(bad ? `문제 ${bad}개` : `모두 통과 (${PY_PROBLEMS.length}문제)`);
process.exit(bad ? 1 : 0);
