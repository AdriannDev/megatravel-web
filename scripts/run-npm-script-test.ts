import { execFile } from "node:child_process";

type Run = { code: number; stdout: string; stderr: string };

export function runNpmScript(args: string[], env: Partial<NodeJS.ProcessEnv>): Promise<Run> {
  return new Promise((resolve, reject) => {
    const npmPath = process.env.npm_execpath;
    if (!npmPath) {
      reject(new Error("npm_execpath is missing. Run the tests with npm test."));
      return;
    }

    // Launch npm's JS entry point directly so Windows needs no npm.cmd shell shim.
    execFile(
      process.execPath,
      [npmPath, ...args],
      { env: { ...process.env, ...env } },
      (error, stdout, stderr) => {
        const code = error ? error.code : 0;
        if (typeof code !== "number" || error?.signal) {
          reject(error);
          return;
        }

        resolve({ code, stdout, stderr });
      },
    );
  });
}
