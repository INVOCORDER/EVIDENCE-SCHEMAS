import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(
  fileURLToPath(import.meta.url)
);

export function loadSchema(name) {
  const schemaPath = path.join(
    root,
    "schemas",
    name
  );

  return JSON.parse(
    fs.readFileSync(schemaPath, "utf8")
  );
}

export function listSchemas() {
  return fs
    .readdirSync(path.join(root, "schemas"))
    .filter((name) =>
      name.endsWith(".schema.json")
    )
    .sort();
}
