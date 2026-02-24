import { Buffer } from "node:buffer";

type FetchOpts = {
  maxRedirects?: number;
  timeoutMs?: number;
  maxBytes?: number;
  userAgent?: string;
  allowHttp?: boolean;
  // Optional allowlist (recommended if you can)
  allowedHosts?: string[]; // e.g. ["en.wikipedia.org", "my-university.edu"]
};

const DEFAULTS: Required<Omit<FetchOpts, "allowedHosts">> = {
  maxRedirects: 3,
  timeoutMs: 10_000,
  maxBytes: 2_000_000, // 2MB
  userAgent: "GrowthStudentBot/1.0 (+https://growthstudent.app)",
  allowHttp: true,
};

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "0.0.0.0",
  "127.0.0.1",
  "169.254.169.254", // AWS/GCP/Azure metadata (common)
]);

/** Public API: fetch URL safely and return extracted text */
export async function fetchUrlAsUntrustedText(url: string, opts: FetchOpts = {}) {
  const o = { ...DEFAULTS, ...opts };

  const finalUrl = await followRedirectsWithValidation(url, o);

  const { contentType, bodyText } = await fetchWithLimits(finalUrl, o);

  // Only allow text-ish content
  if (!isAllowedContentType(contentType)) {
    throw new Error(`Blocked content-type: ${contentType || "unknown"}`);
  }

  const extracted = htmlToText(bodyText);

  return {
    finalUrl,
    contentType,
    text: extracted,
  };
}

/* --------------------------- Core protections --------------------------- */

async function followRedirectsWithValidation(startUrl: string, o: Required<Omit<FetchOpts, "allowedHosts">> & Pick<FetchOpts, "allowedHosts">) {
  let current = startUrl;

  for (let i = 0; i <= o.maxRedirects; i++) {
    const u = parseAndValidateUrl(current, o);

    // HEAD is nice, but many sites block it; do a GET with redirect: "manual"
    const res = await fetch(u.toString(), {
      method: "GET",
      redirect: "manual",
      headers: { "user-agent": o.userAgent },
      signal: AbortSignal.timeout(o.timeoutMs),
    });

    // 3xx redirect?
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new Error("Redirect without Location header");

      // Resolve relative redirects
      const next = new URL(loc, u).toString();
      current = next;
      continue;
    }

    // Not a redirect → return this as final
    return u.toString();
  }

  throw new Error(`Too many redirects (>${o.maxRedirects})`);
}

function parseAndValidateUrl(raw: string, o: Required<Omit<FetchOpts, "allowedHosts">> & Pick<FetchOpts, "allowedHosts">) {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new Error("Invalid URL");
  }

  const protocol = u.protocol.toLowerCase();
  if (protocol !== "https:" && !(o.allowHttp && protocol === "http:")) {
    if (!o.allowHttp && protocol === "http:") {
        throw new Error("Only https URLs allowed");
    }
    if (protocol !== "https:" && protocol !== "http:") {
        throw new Error("Only http/https URLs allowed");
    }
  }

  // Block username:password@host tricks
  if (u.username || u.password) {
    throw new Error("Blocked URL credentials");
  }

  const host = u.hostname.toLowerCase();

  // Optional allowlist (strongly recommended)
  if (o.allowedHosts?.length) {
    if (!o.allowedHosts.map(h => h.toLowerCase()).includes(host)) {
      throw new Error(`Host not allowed: ${host}`);
    }
  }

  // Block obvious bad hostnames
  if (BLOCKED_HOSTNAMES.has(host)) {
    throw new Error(`Blocked hostname: ${host}`);
  }

  // Basic IP Blocking (Regex based to avoid node:net dependency issues)
  if (isIpAddress(host)) {
    if (isBlockedIp(host)) throw new Error(`Blocked IP: ${host}`);
  }

  return u;
}

async function fetchWithLimits(url: string, o: Required<Omit<FetchOpts, "allowedHosts">>) {
  const u = new URL(url);

  // Skip strict DNS resolution check to avoid node:dns issues in Edge
  if (isIpAddress(u.hostname)) {
    if (isBlockedIp(u.hostname)) throw new Error(`Blocked IP: ${u.hostname}`);
  }

  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), o.timeoutMs);

  try {
    const res = await fetch(url, {
      method: "GET",
      redirect: "manual", // redirects handled separately
      headers: {
        "user-agent": o.userAgent,
        "accept": "text/html,text/plain,application/json;q=0.9,*/*;q=0.1",
      },
      signal: controller.signal,
    });

    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const contentType = res.headers.get("content-type") || "";

    // Stream and enforce maxBytes
    const reader = res.body?.getReader();
    if (!reader) throw new Error("No response body");

    const chunks: Uint8Array[] = [];
    let received = 0;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (!value) continue;

      received += value.byteLength;
      if (received > o.maxBytes) {
        throw new Error(`Response too large (> ${o.maxBytes} bytes)`);
      }
      chunks.push(value);
    }

    const buf = Buffer.concat(chunks.map(c => Buffer.from(c)));
    const bodyText = buf.toString("utf8");

    return { contentType, bodyText };
  } finally {
    clearTimeout(t);
  }
}

/* --------------------------- IP / SSRF rules --------------------------- */

function isIpAddress(host: string) {
    // Simple regex for IPv4
    return /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(host) || host.includes(":");
}

function isBlockedIp(ip: string) {
  // Simple blocklist for common private ranges
  // IPv4
  if (ip.match(/^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/)) {
    const parts = ip.split(".").map(Number);
    if (parts[0] === 0) return true;
    if (parts[0] === 10) return true;
    if (parts[0] === 127) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    return false;
  }
  // IPv6 (basic check)
  if (ip.includes(":")) {
      const lower = ip.toLowerCase();
      if (lower === "::1") return true;
      if (lower.startsWith("fe80:")) return true;
      if (lower.startsWith("fc")) return true;
      if (lower.startsWith("fd")) return true;
      return false;
  }
  return false;
}

/* --------------------------- Content-type + extraction --------------------------- */

function isAllowedContentType(ct: string) {
  const c = (ct || "").toLowerCase();
  return (
    c.includes("text/html") ||
    c.includes("text/plain") ||
    c.includes("application/json") ||
    c === "" // some servers omit it; you can tighten if you want
  );
}

/** Minimal HTML → text (safe + simple). Replace with Readability later if needed. */
function htmlToText(input: string) {
  // Remove scripts/styles
  let s = input
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ");

  // Remove all tags
  s = s.replace(/<[^>]+>/g, " ");

  // Decode a few common entities
  s = s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');

  // Collapse whitespace
  s = s.replace(/\s+/g, " ").trim();

  // Hard cap to keep prompts bounded (tweak)
  const MAX_CHARS = 60_000;
  if (s.length > MAX_CHARS) s = s.slice(0, MAX_CHARS) + "…";

  return s;
}