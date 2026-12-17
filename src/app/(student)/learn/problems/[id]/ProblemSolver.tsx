"use client";

import { useState } from "react";
import { pySubmit } from "@/app/(student)/actions";
import { PixelButton, PixelLink } from "@/components/ui/PixelButton";
import { RetroWindow } from "@/components/ui/RetroWindow";
import { PY_JUDGE } from "@/config/game";
import { normalizeOutput, type PyProblem } from "@/data/pyProblems";
import { safeCall } from "@/lib/practice/call";
import { ERROR_HELP, usePython, type PyRun } from "@/lib/pyproblems/runner";

type Verdict = "ac" | "wa" | "re" | "tle";
const VERDICT: Record<Verdict, { text: string; cls: string }> = {
  ac: { text: "맞았습니다!! 🎉", cls: "bg-lime-400" },
  wa: { text: "틀렸습니다", cls: "bg-red-200" },
  re: { text: "실행 중 오류 (런타임 에러)", cls: "bg-yellow-300" },
  tle: { text: "시간 초과", cls: "bg-sky-200" },
};
type CaseResult = { verdict: Verdict; sample: boolean; input: string; expected: string; got: string; run: PyRun };

const storeKey = (id: string) => `tadak-py-${id}`;

function errorText(r: PyRun) {
  if (r.timeout) return `시간 초과: ${PY_JUDGE.timeoutMs / 1000}초 안에 끝나지 않았어요. 끝나지 않는 반복(while)이 있나요?`;
  if (!r.error) return "";
  const help = ERROR_HELP[r.error.name] ?? r.error.name;
  return `${help}${r.error.line ? ` (${r.error.line}번째 줄)` : ""}\n원래 메시지: ${r.error.name}: ${r.error.message}`;
}

/** 편집기: Tab = 띄어쓰기 4칸, Enter = 윗줄 들여쓰기 유지 (콜론 뒤면 4칸 더) */
function onEditorKey(e: React.KeyboardEvent<HTMLTextAreaElement>, set: (v: string) => void) {
  const ta = e.currentTarget;
  const { selectionStart: s, selectionEnd: end, value } = ta;
  const put = (text: string, from = s, to = end) => {
    const next = value.slice(0, from) + text + value.slice(to);
    set(next);
    requestAnimationFrame(() => {
      ta.selectionStart = ta.selectionEnd = from + text.length;
    });
  };
  if (e.key === "Tab" && !e.shiftKey) {
    e.preventDefault();
    put("    ");
  } else if (e.key === "Tab" && e.shiftKey) {
    e.preventDefault();
    const lineStart = value.lastIndexOf("\n", s - 1) + 1;
    const spaces = /^ {1,4}/.exec(value.slice(lineStart))?.[0].length ?? 0;
    if (spaces) {
      set(value.slice(0, lineStart) + value.slice(lineStart + spaces));
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = Math.max(lineStart, s - spaces);
      });
    }
  } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
    e.preventDefault();
    const lineStart = value.lastIndexOf("\n", s - 1) + 1;
    const line = value.slice(lineStart, s);
    const indent = /^ */.exec(line)![0];
    put("\n" + indent + (line.trimEnd().endsWith(":") ? "    " : ""));
  }
}

export function ProblemSolver({
  problem: p,
  number,
  prevId,
  nextId,
  savedCode,
  solved: solvedBefore,
}: {
  problem: PyProblem;
  number: number;
  prevId: string | null;
  nextId: string | null;
  savedCode: string | null;
  solved: boolean;
}) {
  const py = usePython();
  const [code, setCodeState] = useState(() => window.localStorage.getItem(storeKey(p.id)) ?? savedCode ?? p.starter ?? "");
  const setCode = (v: string) => {
    setCodeState(v);
    window.localStorage.setItem(storeKey(p.id), v);
  };
  const [stdin, setStdin] = useState(p.samples[0]?.input ?? "");
  const [runOut, setRunOut] = useState<PyRun | null>(null);
  const [results, setResults] = useState<CaseResult[] | null>(null);
  const [busy, setBusy] = useState<"" | "run" | "judge">("");
  const [msg, setMsg] = useState("");
  const [solved, setSolved] = useState(solvedBefore);
  const [hint, setHint] = useState(false);

  const tryRun = async () => {
    setBusy("run");
    setRunOut(await py.run(code, stdin));
    setBusy("");
  };

  const judge = async () => {
    setBusy("judge");
    setResults(null);
    setMsg("");
    const out: CaseResult[] = [];
    for (const t of p.tests) {
      const r = await py.run(code, t.input);
      const sample = p.samples.some((s) => s.input === t.input && s.output === t.output);
      const verdict: Verdict = r.timeout ? "tle" : r.error ? "re" : normalizeOutput(r.stdout) === normalizeOutput(t.output) ? "ac" : "wa";
      out.push({ verdict, sample, input: t.input, expected: t.output, got: r.stdout, run: r });
      setResults([...out]);
      if (verdict !== "ac") break; // 처음 틀린 곳에서 멈춰요 (코드업·백준처럼)
    }
    const passed = out.length === p.tests.length && out.every((r) => r.verdict === "ac");
    const res = await safeCall(() => pySubmit({ problemId: p.id, code, passed }));
    if ("error" in res) setMsg(res.error ?? "");
    else if (res.firstSolve) setMsg(`처음 맞혔다! 코인 ${res.coins}개를 받았다!`);
    if (passed) setSolved(true);
    setBusy("");
  };

  const last = results?.[results.length - 1];
  const final: Verdict | null = results && !busy ? (results.length === p.tests.length && last?.verdict === "ac" ? "ac" : (last?.verdict ?? null)) : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <PixelLink href="/learn/problems" variant="ghost" size="sm">
          ← 문제 목록
        </PixelLink>
        {prevId && (
          <PixelLink href={`/learn/problems/${prevId}`} variant="ghost" size="sm">
            이전 문제
          </PixelLink>
        )}
        {nextId && (
          <PixelLink href={`/learn/problems/${nextId}`} variant="ghost" size="sm">
            다음 문제
          </PixelLink>
        )}
        <span className="ml-auto font-pixel text-small text-navy-900">
          파이썬:{" "}
          {py.status === "ready" ? "준비 완료 ✅" : py.status === "loading" ? "불러오는 중… (처음 한 번은 조금 걸려요)" : "불러오지 못했어요 ❌"}
          {py.status === "failed" && (
            <button type="button" onClick={py.retry} className="ml-2 underline">
              다시 시도
            </button>
          )}
        </span>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <RetroWindow title={`${number}번. ${p.title} ${solved ? "✅" : ""}`}>
          <div className="flex flex-col gap-3 font-pixel text-body text-navy-900">
            <p className="whitespace-pre-wrap">{p.body}</p>
            <div>
              <p className="font-bold">입력</p>
              <p className="text-small">{p.inputDesc}</p>
            </div>
            <div>
              <p className="font-bold">출력</p>
              <p className="text-small">{p.outputDesc}</p>
            </div>
            {p.samples.map((s, i) => (
              <div key={i} className="grid grid-cols-2 gap-2">
                <div>
                  <p className="text-small font-bold">입력 예시 {i + 1}</p>
                  <pre className="min-h-8 border-2 border-navy-900 bg-surface p-2 font-typing text-small whitespace-pre-wrap">{s.input || "(없음)"}</pre>
                </div>
                <div>
                  <p className="text-small font-bold">출력 예시 {i + 1}</p>
                  <pre className="min-h-8 border-2 border-navy-900 bg-surface p-2 font-typing text-small whitespace-pre-wrap">{s.output || "(아무것도 출력하지 않음)"}</pre>
                </div>
              </div>
            ))}
            <p className="text-small text-text-muted">이 문제는 {p.lesson}강을 배우면 풀 수 있어요. 채점 데이터 {p.tests.length}개 (예시 + 숨은 데이터)</p>
            <div>
              <button type="button" onClick={() => setHint((h) => !h)} className="win-bevel px-2 py-0.5 text-small active:win-bevel-pressed">
                💡 힌트 {hint ? "숨기기" : "보기"}
              </button>
              {hint && <p className="mt-1 border-l-4 border-navy-900 bg-paper px-2 py-1 text-small">{p.hint}</p>}
            </div>
          </div>
        </RetroWindow>
        <div className="flex flex-col gap-4">
          <RetroWindow title="내 코드 (Tab = 4칸 들여쓰기)">
            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              onKeyDown={(e) => onEditorKey(e, setCode)}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              aria-label="파이썬 코드"
              className="h-72 w-full resize-y border-2 border-navy-900 bg-paper p-2 font-typing text-body leading-6 text-navy-900 outline-none"
              placeholder="여기에 파이썬 코드를 써요"
            />
            <div className="mt-2 flex flex-wrap gap-2">
              <PixelButton variant="success" disabled={!!busy || py.status !== "ready" || !code.trim()} onClick={judge}>
                {busy === "judge" ? "채점 중…" : "✔ 제출 (채점)"}
              </PixelButton>
              <PixelButton variant="ghost" disabled={!!busy || py.status !== "ready"} onClick={tryRun}>
                {busy === "run" ? "실행 중…" : "▶ 실행해 보기"}
              </PixelButton>
              <PixelButton
                variant="ghost"
                onClick={() => {
                  if (window.confirm("코드를 처음 상태로 되돌릴까요?")) setCode(p.starter ?? "");
                }}
              >
                처음으로
              </PixelButton>
            </div>
          </RetroWindow>
          {(results || busy === "judge") && (
            <RetroWindow title="채점 결과">
              <div className="flex flex-col gap-2 font-pixel text-body text-navy-900">
                {final && <p className={`border-2 border-navy-900 px-3 py-2 font-title text-heading ${VERDICT[final].cls}`}>{VERDICT[final].text}</p>}
                {msg && <p className="font-bold">{msg}</p>}
                <ul className="flex flex-wrap gap-1 text-small">
                  {(results ?? []).map((r, i) => (
                    <li key={i} className={`border-2 border-navy-900 px-2 ${VERDICT[r.verdict].cls}`}>
                      {r.sample ? "예시" : "숨은 데이터"} {i + 1}: {r.verdict === "ac" ? "통과" : VERDICT[r.verdict].text}
                    </li>
                  ))}
                </ul>
                {last && last.verdict === "wa" && last.sample && (
                  <div className="grid grid-cols-2 gap-2 text-small">
                    <div>
                      <p className="font-bold">기대한 출력</p>
                      <pre className="border-2 border-navy-900 bg-surface p-2 font-typing whitespace-pre-wrap">{last.expected || "(없음)"}</pre>
                    </div>
                    <div>
                      <p className="font-bold">내 코드의 출력</p>
                      <pre className="border-2 border-navy-900 bg-surface p-2 font-typing whitespace-pre-wrap">{last.got || "(아무것도 안 나옴)"}</pre>
                    </div>
                  </div>
                )}
                {last && last.verdict === "wa" && !last.sample && (
                  <p className="text-small">예시는 맞았지만 숨은 데이터에서 틀렸어요. 입력 범위 끝(0, 음수, 큰 수)도 생각해 봐요!</p>
                )}
                {last && (last.verdict === "re" || last.verdict === "tle") && (
                  <pre className="border-2 border-navy-900 bg-paper p-2 font-typing text-small whitespace-pre-wrap">{errorText(last.run)}</pre>
                )}
              </div>
            </RetroWindow>
          )}
          <RetroWindow title="실행해 보기 (내가 넣은 입력으로)">
            <div className="grid gap-2 sm:grid-cols-2">
              <div>
                <p className="font-pixel text-small font-bold">입력</p>
                <textarea
                  value={stdin}
                  onChange={(e) => setStdin(e.target.value)}
                  spellCheck={false}
                  aria-label="실행 입력"
                  className="h-28 w-full border-2 border-navy-900 bg-paper p-2 font-typing text-small outline-none"
                />
              </div>
              <div>
                <p className="font-pixel text-small font-bold">출력</p>
                <pre className="h-28 overflow-auto border-2 border-navy-900 bg-surface p-2 font-typing text-small whitespace-pre-wrap">
                  {runOut ? runOut.stdout + (runOut.error || runOut.timeout ? `\n⚠️ ${errorText(runOut)}` : "") : ""}
                </pre>
              </div>
            </div>
          </RetroWindow>
        </div>
      </div>
    </div>
  );
}
