import { pathToFileURL } from 'node:url';

/** True when the module was started directly (`node file.js`) and not imported. */
export function isMain(moduleUrl: string): boolean {
  const entry = process.argv[1];
  return entry !== undefined && moduleUrl === pathToFileURL(entry).href;
}
