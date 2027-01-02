import { spawn } from "node:child_process";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";

const root = process.cwd();
const consumer = path.join(root, ".tmp", "registry-consumer");
const registryRoot = path.join(root, "public", "r");

await rm(consumer, { recursive: true, force: true });
await mkdir(path.join(consumer, "src", "components", "ui"), {
  recursive: true,
});
await mkdir(path.join(consumer, "src", "lib"), { recursive: true });
await mkdir(path.join(consumer, "src", "styles"), { recursive: true });

await writeFile(
  path.join(consumer, "package.json"),
  `${JSON.stringify(
    {
      name: "opencoven-registry-consumer",
      version: "0.0.0",
      private: true,
      type: "module",
      dependencies: {
        react: "^19.2.8",
        "react-dom": "^19.2.8",
      },
      devDependencies: {
        "@types/react": "^19.2.14",
        "@types/react-dom": "^19.2.3",
        typescript: "~6.0.0",
      },
    },
    null,
    2,
  )}\n`,
);
await writeFile(
  path.join(consumer, "components.json"),
  `${JSON.stringify(
    {
      $schema: "https://ui.shadcn.com/schema.json",
      style: "base-nova",
      rsc: false,
      tsx: true,
      tailwind: {
        config: "",
        css: "src/styles/globals.css",
        baseColor: "zinc",
        cssVariables: true,
        prefix: "",
      },
      iconLibrary: "lucide",
      aliases: {
        components: "@/components",
        utils: "@/lib/utils",
        hooks: "@/hooks",
        lib: "@/lib",
        ui: "@/components/ui",
      },
      registries: {
        "@opencoven": `http://127.0.0.1:PORT/{name}.json`,
      },
    },
    null,
    2,
  )}\n`,
);
await writeFile(
  path.join(consumer, "tsconfig.json"),
  `${JSON.stringify(
    {
      compilerOptions: {
        target: "ES2022",
        lib: ["ES2022", "DOM"],
        module: "ESNext",
        moduleResolution: "Bundler",
        jsx: "react-jsx",
        strict: true,
        skipLibCheck: true,
        noEmit: true,
        ignoreDeprecations: "6.0",
        paths: {
          "@/*": ["./src/*"],
        },
      },
      include: ["src"],
    },
    null,
    2,
  )}\n`,
);
await writeFile(
  path.join(consumer, "src", "styles", "globals.css"),
  '@import "tailwindcss";\n',
);

const server = createServer(async (request, response) => {
  const name = path.basename(
    new URL(request.url ?? "/", "http://local").pathname,
  );
  if (!/^[a-z0-9-]+\.json$/.test(name)) {
    response.writeHead(404).end();
    return;
  }

  try {
    const body = await readFile(path.join(registryRoot, name));
    response.writeHead(200, {
      "content-type": "application/json",
      "access-control-allow-origin": "*",
    });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const address = server.address();
if (!address || typeof address === "string") {
  throw new Error("Registry test server did not bind a TCP port");
}

const componentsPath = path.join(consumer, "components.json");
const components = JSON.parse(await readFile(componentsPath, "utf8"));
components.registries["@opencoven"] =
  `http://127.0.0.1:${address.port}/{name}.json`;
await writeFile(componentsPath, `${JSON.stringify(components, null, 2)}\n`);

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: root,
      stdio: "inherit",
      env: process.env,
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(" ")} exited ${code}`));
    });
  });
}

try {
  const items = [
    { name: "composer", directory: "blocks" },
    { name: "run-rail", directory: "blocks" },
    { name: "developer-surface", directory: "blocks" },
    { name: "notification-panel", directory: "blocks" },
    { name: "upload-panel", directory: "blocks" },
    { name: "assistant-panel", directory: "blocks" },
    { name: "letter-page", directory: "blocks" },
    { name: "decision-page", directory: "blocks" },
    { name: "lost-thread-page", directory: "blocks" },
    { name: "moon-progress", directory: "" },
    { name: "fuse-button", directory: "" },
    { name: "voice-pill", directory: "" },
    { name: "rubber-segment", directory: "" },
    { name: "trim-range", directory: "" },
    { name: "swipe-toast", directory: "" },
    { name: "activity-ribbon", directory: "" },
    { name: "rewrite-diff", directory: "" },
    { name: "source-stack", directory: "" },
    { name: "pane-split", directory: "" },
    { name: "nav-tree", directory: "" },
    { name: "skeleton", directory: "ui" },
    { name: "app-frame", directory: "blocks" },
    { name: "familiar-relay", directory: "" },
    { name: "context-dial", directory: "" },
    { name: "command-menu", directory: "blocks" },
    { name: "switch", directory: "ui" },
    { name: "checkbox", directory: "ui" },
    { name: "textarea", directory: "ui" },
    { name: "segmented-control", directory: "ui" },
    { name: "familiar-profile-card", directory: "" },
    { name: "boundary-map", directory: "" },
    { name: "browser-window", directory: "" },
    { name: "recovery-card", directory: "" },
    { name: "fan-hover", directory: "" },
    { name: "simple-graph", directory: "" },
    { name: "summoning-altar", directory: "" },
  ];
  const itemUrls = items.map(
    ({ name }) => `http://127.0.0.1:${address.port}/${name}.json`,
  );
  await run("pnpm", [
    "exec",
    "shadcn",
    "add",
    ...itemUrls,
    "--cwd",
    consumer,
    "--yes",
  ]);
  await run("pnpm", ["--dir", consumer, "install", "--ignore-workspace"]);
  await run("pnpm", ["--dir", consumer, "exec", "tsc", "--noEmit"]);

  for (const { name, directory } of items) {
    const source = await readFile(
      path.join(consumer, "src", "components", directory, `${name}.tsx`),
      "utf8",
    );
    if (source.includes("@opencoven/ui")) {
      throw new Error(
        `Installed ${name} source retained package-internal aliases`,
      );
    }
  }

  console.log(
    `Clean consumer installed and type-checked ${items.map(({ name }) => name).join(", ")}.`,
  );
} finally {
  await new Promise((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  await rm(consumer, { recursive: true, force: true });
}
