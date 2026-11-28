import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));

function runOnce() {
  const dir = mkdtempSync(join(tmpdir(), "rate-human-"));
  try {
    execFileSync(process.execPath, [join(repoRoot, "main.ts")], {
      env: { ...process.env, OUTPUT_DIR: dir },
      stdio: "pipe",
    });
    const bytes = readFileSync(join(dir, "entry.txt"));
    return bytes;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test("two independent runs are byte-identical", () => {
  const a = runOnce();
  const b = runOnce();
  assert.ok(a.equals(b), "outputs differ between runs");
});

test("output is valid UTF-8, one line, 1-200 chars, non-whitespace", () => {
  const bytes = runOnce();
  const text = bytes.toString("utf8");
  assert.ok(bytes.equals(Buffer.from(text, "utf8")), "not valid UTF-8");

  const lines = text.split("\n");
  assert.equal(lines.length, 1, "must be exactly one line");
  assert.ok(!text.includes("\n"), "must not contain a newline");

  const chars = [...text].length;
  assert.ok(chars >= 1 && chars <= 200, `length ${chars} out of 1..200`);

  assert.notEqual(text.trim(), "", "must not be only whitespace");
});