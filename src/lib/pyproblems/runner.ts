"use client";

// 파이썬 문제방: 브라우저 작업자(public/py/worker.js)에서 진짜 파이썬을 돌려요.
// 시간이 너무 오래 걸리면(무한 반복 등) 작업자를 끄고 새로 만들어요.

import { useCallback, useEffect, useRef, useState } from "react";
import { PY_JUDGE } from "@/config/game";

export type PyError = { name: string; message: string; line: number | null };
export type PyRun = { stdout: string; error: PyError | null; timeout?: boolean };
type Status = "loading" | "ready" | "failed";

/** 오류 이름 → 쉬운 우리말 설명 */
export const ERROR_HELP: Record<string, string> = {
  SyntaxError: "문법 오류: 괄호·따옴표 짝, 콜론(:)을 확인해요.",
  IndentationError: "들여쓰기 오류: if·for·def 다음 줄은 띄어쓰기 4칸을 맞춰요.",
  NameError: "이름 오류: 만든 적 없는 변수나 함수 이름이에요. 철자를 확인해요.",
  TypeError: "자료형 오류: 글자와 숫자를 섞어 계산했나요? int()·str()로 바꿔요.",
  ValueError: "값 오류: 숫자로 바꿀 수 없는 글자를 int()에 넣었나요?",
  ZeroDivisionError: "0으로 나눌 수 없어요.",
  EOFError: "입력이 더 없어요: input()을 입력 줄 수보다 많이 불렀어요.",
  IndexError: "번호 오류: 리스트에 없는 번호(인덱스)예요.",
  KeyboardInterrupt: "실행이 멈췄어요.",
};

export function usePython() {
  const workerRef = useRef<Worker | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const readyRef = useRef<Promise<void> | null>(null);
  const seq = useRef(0);

  const spawn = useCallback(() => {
    workerRef.current?.terminate();
    const w = new Worker("/py/worker.js");
    workerRef.current = w;
    readyRef.current = new Promise<void>((resolve, reject) => {
      const t = window.setTimeout(() => reject(new Error("load timeout")), PY_JUDGE.loadTimeoutMs);
      const onMsg = (e: MessageEvent) => {
        if (e.data?.type === "ready") {
          window.clearTimeout(t);
          w.removeEventListener("message", onMsg);
          resolve();
        } else if (e.data?.type === "fail") {
          window.clearTimeout(t);
          reject(new Error("load failed"));
        }
      };
      w.addEventListener("message", onMsg);
    }).then(
      () => setStatus("ready"),
      (e) => {
        setStatus("failed");
        throw e;
      },
    );
    readyRef.current.catch(() => {});
  }, []);

  useEffect(() => {
    spawn();
    return () => workerRef.current?.terminate();
  }, [spawn]);

  /** 코드 한 번 실행. 시간 초과면 작업자를 새로 만들어요 */
  const run = useCallback(
    async (code: string, stdin: string): Promise<PyRun> => {
      await readyRef.current;
      const w = workerRef.current!;
      const id = ++seq.current;
      return new Promise<PyRun>((resolve) => {
        const t = window.setTimeout(() => {
          w.removeEventListener("message", onMsg);
          spawn();
          resolve({ stdout: "", error: null, timeout: true });
        }, PY_JUDGE.timeoutMs);
        const onMsg = (e: MessageEvent) => {
          if (e.data?.id !== id) return;
          window.clearTimeout(t);
          w.removeEventListener("message", onMsg);
          resolve({ stdout: e.data.stdout ?? "", error: e.data.error ?? null });
        };
        w.addEventListener("message", onMsg);
        w.postMessage({ id, code, stdin });
      });
    },
    [spawn],
  );

  const retry = useCallback(() => {
    setStatus("loading");
    spawn();
  }, [spawn]);

  return { status, run, retry };
}
