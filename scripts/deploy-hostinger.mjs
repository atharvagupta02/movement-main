import { spawnSync } from "node:child_process";
import { rmSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));

console.log("==> Step 1: Building production assets for Hostinger...");
const build = spawnSync("npm", ["run", "build:hostinger"], { cwd: root, stdio: "inherit" });
if (build.status !== 0) {
  console.error("Build failed. Aborting deployment.");
  process.exit(1);
}

console.log("\n==> Step 2: Preparing hostinger-deploy branch worktree...");
const worktreeDir = "/tmp/hostinger-worktree";
rmSync(worktreeDir, { recursive: true, force: true });

let wt = spawnSync("git", ["worktree", "add", worktreeDir, "hostinger-deploy"], { cwd: root, stdio: "inherit" });
if (wt.status !== 0) {
  // If branch exists locally or remotely
  spawnSync("git", ["fetch", "origin", "hostinger-deploy"], { cwd: root });
  wt = spawnSync("git", ["worktree", "add", worktreeDir, "hostinger-deploy"], { cwd: root, stdio: "inherit" });
}

console.log("\n==> Step 3: Copying dist files to hostinger-deploy worktree...");
spawnSync("sh", ["-c", "find . -maxdepth 1 ! -name '.git' ! -name '.' -exec rm -rf {} +"], { cwd: worktreeDir });
spawnSync("sh", ["-c", `cp -r "${join(root, "dist")}/." .`], { cwd: worktreeDir });

console.log("\n==> Step 4: Committing and pushing to origin hostinger-deploy...");
spawnSync("git", ["add", "-A"], { cwd: worktreeDir, stdio: "inherit" });
const commit = spawnSync("git", ["commit", "-m", "build: update production assets for hostinger deployment"], { cwd: worktreeDir, stdio: "inherit" });
if (commit.status === 0) {
  spawnSync("git", ["push", "origin", "hostinger-deploy"], { cwd: worktreeDir, stdio: "inherit" });
  console.log("\n✅ Successfully pushed to origin/hostinger-deploy!");
} else {
  console.log("\nNo changes to deploy. hostinger-deploy is already up to date.");
}

console.log("\n==> Cleaning up worktree...");
spawnSync("git", ["worktree", "remove", worktreeDir], { cwd: root, stdio: "ignore" });
rmSync(worktreeDir, { recursive: true, force: true });
console.log("\n🎉 Done! Hostinger will now pull and deploy the latest build from hostinger-deploy branch.");
