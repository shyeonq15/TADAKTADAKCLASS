// 파이썬 문제방: 학생 브라우저 안에서 진짜 파이썬(Pyodide)을 돌려요. 서버는 코드를 실행하지 않아요.
// 화면이 멈추지 않게 따로 일하는 작업자(Web Worker)에서 돌리고, 너무 오래 걸리면 화면 쪽에서 작업자를 꺼요(시간 초과).
// 받는 말: { id, code, stdin }  보내는 말: { type: "ready" } · { id, stdout, error }

/* global importScripts, loadPyodide */
const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.29.0/full/";

const HARNESS = `
import sys, io, traceback

def __tadak_run(code, stdin):
    out = io.StringIO()
    sys.stdin = io.StringIO(stdin)
    sys.stdout = out
    err = None
    try:
        exec(compile(code, "<내 코드>", "exec"), {"__name__": "__main__"})
    except SystemExit:
        pass
    except BaseException as e:
        tb = traceback.extract_tb(e.__traceback__)
        line = None
        for f in tb:
            if f.filename == "<내 코드>":
                line = f.lineno
        if isinstance(e, SyntaxError):
            line = e.lineno
        err = (type(e).__name__, str(e), line)
    finally:
        sys.stdin = sys.__stdin__
        sys.stdout = sys.__stdout__
    return out.getvalue(), err
`;

let ready = (async () => {
  importScripts(PYODIDE + "pyodide.js");
  const py = await loadPyodide({ indexURL: PYODIDE });
  py.runPython(HARNESS);
  return py;
})();

ready.then(
  () => postMessage({ type: "ready" }),
  () => postMessage({ type: "fail" }),
);

onmessage = async (e) => {
  const { id, code, stdin } = e.data;
  try {
    const py = await ready;
    const run = py.globals.get("__tadak_run");
    const res = run(code, stdin ?? "");
    const [stdout, err] = res.toJs();
    res.destroy();
    run.destroy();
    postMessage({ id, stdout, error: err ? { name: err[0], message: err[1], line: err[2] } : null });
  } catch (x) {
    postMessage({ id, stdout: "", error: { name: "Error", message: String(x && x.message ? x.message : x), line: null } });
  }
};
