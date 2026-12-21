import { inflateRawSync } from "node:zlib";
import { classifyModuleEntries } from "@/lib/openbadges/playground-activity";

export const SCORM_ZIP_MAX_BYTES = 40_000_000;
export const SCORM_MAX_FILES = 2_000;
export const SCORM_MAX_UNCOMPRESSED = 200_000_000;

export type ScormZipFile = { name: string; data: Buffer };

export type ParsedScormPackage = {
  format: "scorm12" | "scorm2004" | "xapi" | "cmi5" | "html5";
  title: string;
  launchPath: string;
  outline: ScormOutlineNode[];
  files: ScormZipFile[];
};

export type ScormOutlineNode = {
  title: string;
  identifier: string;
  href: string | null;
  children: ScormOutlineNode[];
};

export function isScormMediaUrl(url: string | null | undefined): boolean {
  return String(url ?? "").startsWith("scorm://package");
}

export function scormMediaUrl(launchPath: string): string {
  const path = normalizePackagePath(launchPath);
  return path ? `scorm://package/${path}` : "scorm://package";
}

export function launchPathFromScormMedia(url: string | null | undefined): string | null {
  const raw = String(url ?? "");
  if (!raw.startsWith("scorm://package/")) return null;
  return normalizePackagePath(raw.slice("scorm://package/".length)) || null;
}

function decodeXmlText(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .trim();
}

export function parseResourceMap(xml: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const match of xml.matchAll(/<resource\b([^>]*)>/gi)) {
    const attrs = match[1] ?? "";
    const id = attrs.match(/\bidentifier=["']([^"']+)["']/i)?.[1];
    const href = attrs.match(/\bhref=["']([^"']+)["']/i)?.[1];
    if (id && href) map.set(id, normalizePackagePath(href));
  }
  return map;
}

export function parseScormOutline(xml: string): ScormOutlineNode[] {
  const resources = parseResourceMap(xml);
  const org = xml.match(/<organizations\b[\s\S]*?<\/organizations>/i)?.[0] ?? xml;
  const root: ScormOutlineNode[] = [];
  const stack: ScormOutlineNode[] = [];
  let fallback = 0;
  const tokenRe = /<item\b([^>]*)\/?>|<\/item>|<title[^>]*>([^<]*)<\/title>/gi;
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(org))) {
    const full = match[0];
    if (/^<item\b/i.test(full)) {
      const attrs = match[1] ?? "";
      const identifier = attrs.match(/\bidentifier=["']([^"']+)["']/i)?.[1] ?? `item-${++fallback}`;
      const ref = attrs.match(/\bidentifierref=["']([^"']+)["']/i)?.[1] ?? null;
      const href = ref ? resources.get(ref) ?? null : null;
      const node: ScormOutlineNode = { title: "", identifier, href, children: [] };
      if (stack.length) stack[stack.length - 1].children.push(node);
      else root.push(node);
      if (!/\/\s*>$/.test(full)) stack.push(node);
    } else if (/^<\/item>/i.test(full)) {
      const node = stack.pop();
      if (node && !node.title) node.title = node.identifier;
    } else if (match[2] != null && stack.length && !stack[stack.length - 1].title) {
      const title = decodeXmlText(match[2]);
      if (title && !/^ims|adl|scorm$/i.test(title)) stack[stack.length - 1].title = title;
    }
  }
  return root;
}

export function outlineDepth(nodes: ScormOutlineNode[]): number {
  if (!nodes.length) return 0;
  return 1 + Math.max(0, ...nodes.map((node) => outlineDepth(node.children)));
}

export function outlineLeaves(node: ScormOutlineNode): ScormOutlineNode[] {
  if (!node.children.length) return [node];
  return node.children.flatMap(outlineLeaves);
}

function readU16(bytes: Uint8Array, offset: number): number {
  return bytes[offset] + (bytes[offset + 1] << 8);
}

function readU32(bytes: Uint8Array, offset: number): number {
  return (bytes[offset] + (bytes[offset + 1] << 8) + (bytes[offset + 2] << 16) + (bytes[offset + 3] * 0x1000000)) >>> 0;
}

function findEocd(bytes: Uint8Array): { count: number; centralOffset: number } | null {
  const start = Math.max(0, bytes.length - 22 - 65535);
  for (let offset = bytes.length - 22; offset >= start; offset -= 1) {
    if (readU32(bytes, offset) !== 0x06054b50) continue;
    return { count: readU16(bytes, offset + 10), centralOffset: readU32(bytes, offset + 16) };
  }
  return null;
}

function readZipPayload(bytes: Uint8Array, localOffset: number, method: number, compressed: number): Buffer {
  if (readU32(bytes, localOffset) !== 0x04034b50) return Buffer.alloc(0);
  const nameLength = readU16(bytes, localOffset + 26);
  const extraLength = readU16(bytes, localOffset + 28);
  const dataStart = localOffset + 30 + nameLength + extraLength;
  const slice = Buffer.from(bytes.slice(dataStart, dataStart + compressed));
  if (method === 0) return slice;
  if (method === 8) return inflateRawSync(slice);
  return Buffer.alloc(0);
}

export function extractZipFiles(bytes: Uint8Array): ScormZipFile[] {
  const eocd = findEocd(bytes);
  if (!eocd) throw new Error("Archive ZIP illisible.");
  if (eocd.count > SCORM_MAX_FILES) throw new Error("Archive trop volumineuse (trop de fichiers).");
  const files: ScormZipFile[] = [];
  let offset = eocd.centralOffset;
  let uncompressed = 0;
  for (let index = 0; index < eocd.count; index += 1) {
    if (readU32(bytes, offset) !== 0x02014b50) throw new Error("Archive ZIP illisible.");
    const method = readU16(bytes, offset + 10);
    const compressed = readU32(bytes, offset + 20);
    const nameLength = readU16(bytes, offset + 28);
    const extraLength = readU16(bytes, offset + 30);
    const commentLength = readU16(bytes, offset + 32);
    const localOffset = readU32(bytes, offset + 42);
    const name = Buffer.from(bytes.slice(offset + 46, offset + 46 + nameLength)).toString("utf8").replace(/\\/g, "/");
    offset += 46 + nameLength + extraLength + commentLength;
    if (!name || name.endsWith("/")) continue;
    if (name.includes("..") || name.startsWith("/") || name.startsWith("\\")) {
      throw new Error("Archive refusée : chemin non autorisé.");
    }
    const data = readZipPayload(bytes, localOffset, method, compressed);
    uncompressed += data.length;
    if (uncompressed > SCORM_MAX_UNCOMPRESSED) throw new Error("Archive trop volumineuse une fois décompressée.");
    files.push({ name, data });
  }
  return files;
}

export function normalizePackagePath(raw: string): string {
  return String(raw ?? "")
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\.\//, "")
    .replace(/^\/+/, "");
}

export function parseScormManifest(xml: string, names: string[]): { title: string; launchPath: string } {
  const titles = [...xml.matchAll(/<title[^>]*>([^<]+)<\/title>/gi)].map((match) => match[1].trim());
  const title = titles.find((value) => value && !/^ims|adl|scorm/i.test(value)) || titles[0] || "";
  const sco = xml.match(/<resource\b[^>]*(?:adlcp:)?scormtype=["']sco["'][^>]*>/i)?.[0]
    ?? xml.match(/<resource\b[^>]*href=["'][^"']+["'][^>]*>/i)?.[0]
    ?? "";
  const href = sco.match(/\bhref=["']([^"']+)["']/i)?.[1] ?? "";
  const launchFromManifest = normalizePackagePath(href);
  const htmlFallback =
    names.find((name) => name.toLowerCase().endsWith("index.html")) ??
    names.find((name) => name.toLowerCase().endsWith(".html")) ??
    "";
  return {
    title: title || "Formation SCORM",
    launchPath: launchFromManifest || normalizePackagePath(htmlFallback),
  };
}

export function parseScormZip(bytes: Uint8Array, fileName: string): ParsedScormPackage {
  if (bytes.length > SCORM_ZIP_MAX_BYTES) throw new Error("Fichier trop lourd (40 Mo max).");
  const files = extractZipFiles(bytes);
  const names = files.map((file) => file.name);
  const manifestFile = files.find((file) => /imsmanifest\.xml$|tincan\.xml$|cmi5\.xml$/i.test(file.name));
  const manifest = manifestFile ? manifestFile.data.toString("utf8") : "";
  const classified = classifyModuleEntries(names, manifest);
  if (classified.format === "unknown") {
    throw new Error("Format non reconnu. Déposez un package SCORM 1.2 / 2004 (imsmanifest.xml), xAPI ou HTML.");
  }
  const parsed = parseScormManifest(manifest, names);
  const launchPath = parsed.launchPath || normalizePackagePath(classified.entry);
  if (!launchPath || !names.some((name) => normalizePackagePath(name) === launchPath)) {
    throw new Error("Le fichier de lancement du package est introuvable.");
  }
  const titleFromFile = fileName.replace(/\.(zip|scorm)$/i, "").replace(/[_-]+/g, " ").trim();
  return {
    format: classified.format,
    title: parsed.title || titleFromFile || "Formation SCORM",
    launchPath,
    outline: parseScormOutline(manifest),
    files,
  };
}

export function scormContentType(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "html" || ext === "htm") return "text/html; charset=utf-8";
  if (ext === "js") return "text/javascript; charset=utf-8";
  if (ext === "css") return "text/css; charset=utf-8";
  if (ext === "xml") return "application/xml; charset=utf-8";
  if (ext === "json") return "application/json";
  if (ext === "png") return "image/png";
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "gif") return "image/gif";
  if (ext === "svg") return "image/svg+xml";
  if (ext === "woff") return "font/woff";
  if (ext === "woff2") return "font/woff2";
  if (ext === "mp3") return "audio/mpeg";
  if (ext === "mp4") return "video/mp4";
  if (ext === "pdf") return "application/pdf";
  return "application/octet-stream";
}
