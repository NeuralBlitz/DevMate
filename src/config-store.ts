import { closeSync, fsyncSync, openSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { basename, dirname, join } from "node:path";

/** Write a private replacement in the same directory; never truncate the existing file on failure. */
export function writeConfigJson(file: string, data: unknown): void {
  const text = JSON.stringify(data, null, 2);
  if (text === undefined) throw new TypeError("Configuration must be JSON serializable");
  const temp = join(dirname(file), "." + basename(file) + "." + randomUUID() + ".tmp");
  let fd: number | undefined;
  let created = false;
  try {
    fd = openSync(temp, "wx", 0o600);
    created = true;
    writeFileSync(fd, text + "\n", "utf8");
    fsyncSync(fd);
    closeSync(fd);
    fd = undefined;
    renameSync(temp, file);
    created = false;
  } finally {
    if (fd !== undefined) { try { closeSync(fd); } catch {} }
    if (created) { try { unlinkSync(temp); } catch {} }
  }
}
