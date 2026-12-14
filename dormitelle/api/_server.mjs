// server.ts
import "dotenv/config";
import { createClient as createClient2 } from "@supabase/supabase-js";
import cookieParser from "cookie-parser";
import crypto5 from "crypto";
import express from "express";
import fs4 from "fs";
import os3 from "os";
import path4 from "path";
import { z } from "zod";

// server/auth.ts
import crypto2 from "crypto";
import fs from "fs";
import os from "os";
import path from "path";

// server/config.ts
import crypto from "crypto";
function trimEnv(name) {
  return (process.env[name] || "").trim();
}
function getAppName() {
  return trimEnv("APP_NAME") || trimEnv("VITE_APP_NAME") || trimEnv("NEXT_PUBLIC_APP_NAME") || "Arci Dormitelle";
}
function getConfiguredSiteUrl() {
  const raw = trimEnv("SITE_URL") || trimEnv("VITE_SITE_URL") || trimEnv("NEXT_PUBLIC_SITE_URL") || trimEnv("APP_URL");
  return raw ? raw.replace(/\/+$/, "") : "";
}
function getSiteUrl(req) {
  const configured = getConfiguredSiteUrl();
  if (configured) return configured;
  if (req) {
    const forwardedProto = req.headers["x-forwarded-proto"];
    const proto = typeof forwardedProto === "string" && forwardedProto.trim() ? forwardedProto.split(",")[0].trim() : req.protocol || "http";
    const host = (req.get("x-forwarded-host") || req.get("host") || "").trim();
    if (host) {
      return `${proto}://${host}`.replace(/\/+$/, "");
    }
  }
  const port = Number(process.env.PORT || 3e3);
  return `http://localhost:${port}`;
}
function getAdminEmail() {
  return trimEnv("ADMIN_EMAIL").toLowerCase();
}
function getAdminNotifyEmail() {
  return (trimEnv("ADMIN_NOTIFY_EMAIL") || trimEnv("ADMIN_EMAIL")).toLowerCase();
}
function getSupportEmail() {
  return (trimEnv("SUPPORT_EMAIL") || trimEnv("ADMIN_NOTIFY_EMAIL") || "").toLowerCase();
}
function getAdminPasscode() {
  return trimEnv("ADMIN_PASSCODE");
}
function getDefaultAddress() {
  return trimEnv("APP_ADDRESS") || "";
}
function getDefaultContactPhone() {
  return trimEnv("APP_CONTACT_PHONE") || "";
}
function getDefaultMapCoordinates() {
  const lat = Number(trimEnv("APP_DEFAULT_LAT") || trimEnv("VITE_DEFAULT_LAT"));
  const lng = Number(trimEnv("APP_DEFAULT_LNG") || trimEnv("VITE_DEFAULT_LNG"));
  return {
    latitude: Number.isFinite(lat) && lat !== 0 ? lat : 14.5995,
    longitude: Number.isFinite(lng) && lng !== 0 ? lng : 120.9842
  };
}
function getPreRegCodePrefix() {
  const raw = trimEnv("PRE_REG_PREFIX").toUpperCase().replace(/[^A-Z0-9]/g, "");
  return raw || "RES";
}
function isAuthorizedAdminEmail(email) {
  const candidate = (email || "").trim().toLowerCase();
  const configured = getAdminEmail();
  if (!candidate || !configured) return false;
  const hashA = crypto.createHash("sha256").update(candidate).digest();
  const hashB = crypto.createHash("sha256").update(configured).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}
function getPublicSupabaseConfig() {
  const url = trimEnv("VITE_SUPABASE_URL") || trimEnv("NEXT_PUBLIC_SUPABASE_URL") || trimEnv("SUPABASE_URL");
  const anonKey = trimEnv("VITE_SUPABASE_ANON_KEY") || trimEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY") || trimEnv("SUPABASE_ANON_KEY");
  return { url, anonKey };
}
function getSupabaseServerConfig() {
  const url = trimEnv("SUPABASE_URL") || trimEnv("VITE_SUPABASE_URL") || trimEnv("NEXT_PUBLIC_SUPABASE_URL");
  const anonKey = trimEnv("SUPABASE_ANON_KEY") || trimEnv("VITE_SUPABASE_ANON_KEY") || trimEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  return {
    url,
    anonKey,
    serviceRoleKey: trimEnv("SUPABASE_SERVICE_ROLE_KEY")
  };
}
function getAuthEnvDiagnostics() {
  const missing = [];
  const missingClientSupabase = [];
  const missingServerSupabase = [];
  const missingGoogleOAuth = [];
  const missingAdminConfig = [];
  if (!trimEnv("VITE_SUPABASE_URL") && !trimEnv("NEXT_PUBLIC_SUPABASE_URL")) {
    missing.push("VITE_SUPABASE_URL");
    missingClientSupabase.push("VITE_SUPABASE_URL");
  }
  if (!trimEnv("VITE_SUPABASE_ANON_KEY") && !trimEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY")) {
    missing.push("VITE_SUPABASE_ANON_KEY");
    missingClientSupabase.push("VITE_SUPABASE_ANON_KEY");
  }
  if (!trimEnv("SUPABASE_URL")) {
    missing.push("SUPABASE_URL");
    missingServerSupabase.push("SUPABASE_URL");
  }
  if (!trimEnv("SUPABASE_ANON_KEY")) {
    missing.push("SUPABASE_ANON_KEY");
    missingServerSupabase.push("SUPABASE_ANON_KEY");
  }
  if (!trimEnv("SUPABASE_SERVICE_ROLE_KEY")) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
    missingServerSupabase.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (!trimEnv("GOOGLE_CLIENT_ID")) {
    missing.push("GOOGLE_CLIENT_ID");
    missingGoogleOAuth.push("GOOGLE_CLIENT_ID");
  }
  if (!trimEnv("GOOGLE_CLIENT_SECRET")) {
    missing.push("GOOGLE_CLIENT_SECRET");
    missingGoogleOAuth.push("GOOGLE_CLIENT_SECRET");
  }
  if (!trimEnv("ADMIN_EMAIL")) {
    missing.push("ADMIN_EMAIL");
    missingAdminConfig.push("ADMIN_EMAIL");
  }
  if (!trimEnv("ADMIN_PASSCODE")) {
    missing.push("ADMIN_PASSCODE");
    missingAdminConfig.push("ADMIN_PASSCODE");
  }
  return {
    missing,
    missingClientSupabase,
    missingServerSupabase,
    missingGoogleOAuth,
    missingAdminConfig
  };
}
function getDataSlug() {
  return "residence-data";
}

// server/auth.ts
var cachedFallbackSecret = null;
function getPersistedFallbackSecret() {
  if (cachedFallbackSecret) return cachedFallbackSecret;
  const candidateDirs = process.env.VERCEL ? [path.join(os.tmpdir(), getDataSlug())] : [path.resolve(process.cwd(), "data"), path.join(os.tmpdir(), getDataSlug())];
  for (const dir of candidateDirs) {
    const keyFile = path.join(dir, ".session-secret");
    try {
      if (fs.existsSync(keyFile)) {
        const existing = fs.readFileSync(keyFile, "utf8").trim();
        if (existing.length >= 32) {
          cachedFallbackSecret = existing;
          return existing;
        }
      }
      fs.mkdirSync(dir, { recursive: true });
      const generated = crypto2.randomBytes(32).toString("hex");
      fs.writeFileSync(keyFile, generated, { mode: 384, encoding: "utf8" });
      cachedFallbackSecret = generated;
      return generated;
    } catch {
    }
  }
  cachedFallbackSecret = crypto2.randomBytes(32).toString("hex");
  return cachedFallbackSecret;
}
function getSigningSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  const serverMaterial = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || process.env.ADMIN_PASSCODE?.trim() || "";
  if (serverMaterial) {
    return crypto2.createHmac("sha256", serverMaterial).update("residence-portal-session-signing-key-v1").digest("hex");
  }
  return getPersistedFallbackSecret();
}
function hashPassword(password) {
  const salt = crypto2.randomBytes(16).toString("hex");
  const derived = crypto2.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}
function verifyPassword(password, storedHash) {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  const derived = crypto2.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== storedBuf.length) return false;
  return crypto2.timingSafeEqual(derived, storedBuf);
}
function safeCompareStrings(a, b) {
  const hashA = crypto2.createHash("sha256").update(a).digest();
  const hashB = crypto2.createHash("sha256").update(b).digest();
  return crypto2.timingSafeEqual(hashA, hashB);
}
function validatePasswordStrength(password) {
  if (password.length < 8) return "Password must be at least 8 characters long.";
  if (password.length > 128) return "Password cannot exceed 128 characters.";
  if (!/[a-z]/.test(password)) return "Password must include at least one lowercase letter.";
  if (!/[A-Z]/.test(password)) return "Password must include at least one uppercase letter.";
  if (!/[0-9]/.test(password)) return "Password must include at least one number.";
  if (!/[^A-Za-z0-9\s]/.test(password)) return "Password must include at least one special symbol.";
  return null;
}
function validateAdminPasswordStrength(password) {
  if (password.length < 8) return "Password must be at least 8 characters long.";
  if (password.length > 128) return "Password cannot exceed 128 characters.";
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9\s]/.test(password);
  const hasFullComplexity = hasLower && hasUpper && hasDigit && hasSymbol;
  const hasStrongPassphrase = password.length >= 12 && (hasLower || hasUpper) && (hasDigit || hasSymbol);
  if (!hasFullComplexity && !hasStrongPassphrase) {
    return "Admin password must be at least 12 characters with letters and numbers, or 8+ characters with uppercase, lowercase, number, and symbol.";
  }
  return null;
}
var MAX_LOGIN_ATTEMPTS = 5;
var FAILURE_WINDOW_MS = 15 * 60 * 1e3;
var LOCKOUT_DURATION_MS = 5 * 60 * 1e3;
var loginThrottleMap = /* @__PURE__ */ new Map();
function throttleKey(scope, identifier) {
  return `${scope}:${identifier.trim().toLowerCase()}`;
}
function checkLoginThrottle(scope, identifier) {
  const key = throttleKey(scope, identifier);
  const entry = loginThrottleMap.get(key);
  if (!entry) return { blocked: false, retryAfterSec: 0 };
  const now = Date.now();
  if (entry.lockedUntil > now) {
    return {
      blocked: true,
      retryAfterSec: Math.max(1, Math.ceil((entry.lockedUntil - now) / 1e3))
    };
  }
  if (entry.lockedUntil > 0 && entry.lockedUntil <= now) {
    loginThrottleMap.delete(key);
  }
  return { blocked: false, retryAfterSec: 0 };
}
function recordLoginFailure(scope, identifier) {
  const key = throttleKey(scope, identifier);
  const now = Date.now();
  const entry = loginThrottleMap.get(key) || { failures: [], lockedUntil: 0 };
  entry.failures = entry.failures.filter((ts) => now - ts <= FAILURE_WINDOW_MS);
  entry.failures.push(now);
  if (entry.failures.length >= MAX_LOGIN_ATTEMPTS) {
    entry.lockedUntil = now + LOCKOUT_DURATION_MS;
    loginThrottleMap.set(key, entry);
    return {
      locked: true,
      attemptsRemaining: 0,
      retryAfterSec: Math.ceil(LOCKOUT_DURATION_MS / 1e3)
    };
  }
  loginThrottleMap.set(key, entry);
  return {
    locked: false,
    attemptsRemaining: Math.max(0, MAX_LOGIN_ATTEMPTS - entry.failures.length),
    retryAfterSec: 0
  };
}
function clearLoginFailures(scope, identifier) {
  loginThrottleMap.delete(throttleKey(scope, identifier));
}
var revokedTokenJtis = /* @__PURE__ */ new Map();
var sessionLastActive = /* @__PURE__ */ new Map();
var IDLE_TIMEOUT_MS = 30 * 60 * 1e3;
var tokenVersionResolver = null;
var profileActiveResolver = null;
var adminEmailResolver = null;
function registerTokenVersionResolver(fn) {
  tokenVersionResolver = fn;
}
function registerProfileActiveResolver(fn) {
  profileActiveResolver = fn;
}
function registerAdminEmailResolver(fn) {
  adminEmailResolver = fn;
}
function hashResetToken(rawToken) {
  return crypto2.createHash("sha256").update(rawToken).digest("hex");
}
function pruneRevokedTokens() {
  const now = Date.now();
  for (const [jti, exp] of revokedTokenJtis.entries()) {
    if (exp <= now) revokedTokenJtis.delete(jti);
  }
  for (const [jti, lastSeen] of sessionLastActive.entries()) {
    if (now - lastSeen > IDLE_TIMEOUT_MS * 4) {
      sessionLastActive.delete(jti);
    }
  }
}
function signSessionToken(profile, tokenVersion = 0) {
  const aud = profile.role === "admin" ? "admin" : "tenant";
  const jti = crypto2.randomUUID();
  const payload = {
    sub: profile.id,
    email: profile.email,
    role: profile.role,
    aud,
    jti,
    ver: tokenVersion,
    exp: Date.now() + 1e3 * 60 * 60 * 12
    // 12 hours max lifetime
  };
  sessionLastActive.set(jti, Date.now());
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto2.createHmac("sha256", getSigningSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifySessionToken(token, touchActivity = true) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto2.createHmac("sha256", getSigningSecret()).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto2.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!parsed.sub || !parsed.role || !parsed.aud || typeof parsed.exp !== "number") return null;
    const expectedAud = parsed.role === "admin" ? "admin" : "tenant";
    if (parsed.aud !== expectedAud) return null;
    const now = Date.now();
    if (now > parsed.exp) return null;
    if (parsed.jti && revokedTokenJtis.has(parsed.jti)) return null;
    if (parsed.jti) {
      const lastSeen = sessionLastActive.get(parsed.jti);
      if (lastSeen !== void 0 && now - lastSeen > IDLE_TIMEOUT_MS) {
        sessionLastActive.delete(parsed.jti);
        revokedTokenJtis.set(parsed.jti, parsed.exp);
        return null;
      }
      if (touchActivity) {
        sessionLastActive.set(parsed.jti, now);
      }
    }
    if (tokenVersionResolver) {
      const currentVer = tokenVersionResolver(parsed.sub);
      if ((parsed.ver ?? 0) !== currentVer) return null;
    }
    if (profileActiveResolver && !profileActiveResolver(parsed.sub)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
function signPendingAdminToken(input) {
  const payload = {
    kind: "pending_admin_passcode",
    ...input,
    exp: Date.now() + 1e3 * 60 * 5
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto2.createHmac("sha256", getSigningSecret()).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}
function verifyPendingAdminToken(token) {
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;
  const expectedSig = crypto2.createHmac("sha256", getSigningSecret()).update(encoded).digest("base64url");
  const sigBuf = Buffer.from(sig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (sigBuf.length !== expectedBuf.length || !crypto2.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    );
    if (parsed.kind !== "pending_admin_passcode" || !parsed.sub || !parsed.email || typeof parsed.exp !== "number" || Date.now() > parsed.exp) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}
function revokeSessionToken(token) {
  pruneRevokedTokens();
  const payload = verifySessionToken(token, false);
  if (payload?.jti) {
    sessionLastActive.delete(payload.jti);
    revokedTokenJtis.set(payload.jti, payload.exp);
  }
}
function extractBearer(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
  return authHeader.slice(7).trim() || null;
}
function requireAuth(req, res, next) {
  const token = extractBearer(req);
  if (!token) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: "Session expired or invalid. Please sign in again." });
    return;
  }
  req.auth = payload;
  next();
}
function requireAdmin(req, res, next) {
  requireAuth(req, res, () => {
    if (req.auth?.role !== "admin" || req.auth?.aud !== "admin") {
      res.status(403).json({ error: "Not authorized. Admin privileges required." });
      return;
    }
    if (adminEmailResolver) {
      const authorizedEmail = adminEmailResolver().trim().toLowerCase();
      const tokenEmail = (req.auth.email || "").trim().toLowerCase();
      if (authorizedEmail && !safeCompareStrings(tokenEmail, authorizedEmail)) {
        res.status(403).json({ error: "Not authorized. Restricted to authorized administrator." });
        return;
      }
    }
    next();
  });
}
function requireTenant(req, res, next) {
  requireAuth(req, res, () => {
    if (req.auth?.role !== "user" || req.auth?.aud !== "tenant") {
      res.status(403).json({ error: "Renter account access only." });
      return;
    }
    next();
  });
}
function signProofAccessPath(rawUrl, viewerSub, ttlSeconds = 300) {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed.startsWith("/api/files/proofs/") && !trimmed.startsWith("/uploads/proofs/")) {
    return trimmed;
  }
  const basePath = trimmed.split("?")[0];
  const fileName = basePath.split("/").pop() || "";
  if (!fileName) return trimmed;
  const exp = Math.floor(Date.now() / 1e3) + Math.max(30, Math.min(3600, ttlSeconds));
  const payload = `${fileName}:${viewerSub}:${exp}`;
  const sig = crypto2.createHmac("sha256", getSigningSecret()).update(payload).digest("base64url");
  return `/api/files/proofs/${encodeURIComponent(fileName)}?sub=${encodeURIComponent(viewerSub)}&exp=${exp}&sig=${sig}`;
}
function verifyProofAccessSignature(fileName, sub, expStr, sig) {
  if (!fileName || !sub || !expStr || !sig) return false;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Math.floor(Date.now() / 1e3) > exp) {
    return false;
  }
  const payload = `${fileName}:${sub}:${exp}`;
  const expectedSig = crypto2.createHmac("sha256", getSigningSecret()).update(payload).digest("base64url");
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length) return false;
  return crypto2.timingSafeEqual(a, b);
}
var BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32Encode(buf) {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buf) {
    value = value << 8 | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[value >>> bits - 5 & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[value << 5 - bits & 31];
  }
  return output;
}
function base32Decode(str) {
  const clean = str.toUpperCase().replace(/[^A-Z2-7]/g, "");
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = value << 5 | idx;
    bits += 5;
    if (bits >= 8) {
      bytes.push(value >>> bits - 8 & 255);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}
function generateTotpSecret() {
  return base32Encode(crypto2.randomBytes(20));
}
function generateTotpUri(secret, accountEmail, issuer = getAppName()) {
  const label = encodeURIComponent(`${issuer}:${accountEmail}`);
  const iss = encodeURIComponent(issuer);
  return `otpauth://totp/${label}?secret=${encodeURIComponent(secret)}&issuer=${iss}&algorithm=SHA1&digits=6&period=30`;
}
function generateTotpCode(secret, timeMs = Date.now(), stepOffset = 0) {
  const key = base32Decode(secret);
  const counter = Math.floor(timeMs / 1e3 / 30) + stepOffset;
  const msg = Buffer.alloc(8);
  msg.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto2.createHmac("sha1", key).update(msg).digest();
  const offset = hmac[hmac.length - 1] & 15;
  const code = ((hmac[offset] & 127) << 24 | (hmac[offset + 1] & 255) << 16 | (hmac[offset + 2] & 255) << 8 | hmac[offset + 3] & 255) % 1e6;
  return String(code).padStart(6, "0");
}
function verifyTotpCode(secret, inputCode) {
  const clean = (inputCode || "").replace(/\s+/g, "");
  if (!/^\d{6}$/.test(clean)) return false;
  const now = Date.now();
  for (const offset of [-1, 0, 1]) {
    const expected = generateTotpCode(secret, now, offset);
    if (safeCompareStrings(clean, expected)) return true;
  }
  return false;
}

// server/mailer.ts
import nodemailer from "nodemailer";
function escapeHtml(str) {
  return str.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function getAdminNotifyEmail2() {
  return getAdminNotifyEmail();
}
function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}
async function dispatchInquiryEmail(inquiry, roomLabel, businessName = getAppName()) {
  const recipient = getAdminNotifyEmail2();
  const typeLabel = inquiry.inquiryType === "appointment" ? "Viewing Appointment" : inquiry.inquiryType === "reservation" ? "Unit Reservation Request" : "Service Inquiry";
  const subject = `[${businessName}] New ${typeLabel} (${inquiry.referenceCode}) from ${inquiry.fullName}`;
  const scheduleLine = inquiry.preferredDate || inquiry.preferredTime ? `Preferred Schedule: ${inquiry.preferredDate || "Flexible"} ${inquiry.preferredTime || ""}`.trim() : "Preferred Schedule: Not specified";
  const bodyText = [
    `Reference: ${inquiry.referenceCode}`,
    `Type: ${typeLabel}`,
    roomLabel ? `Unit / Listing: ${roomLabel}` : "Unit / Listing: General Residence Inquiry",
    inquiry.serviceTopic ? `Service Topic: ${inquiry.serviceTopic}` : null,
    scheduleLine,
    "",
    `From: ${inquiry.fullName}`,
    `Email: ${inquiry.email}`,
    `Phone: ${inquiry.phone}`,
    "",
    "Message:",
    inquiry.message
  ].filter((line) => line !== null).join("\n");
  const html = `
    <div style="font-family: 'DM Sans', Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #3B2A22; border: 1px solid #EBE1D4; border-radius: 16px; overflow: hidden; background: #FFFFFF;">
      <div style="background: #3B2A22; color: #FFFFFF; padding: 20px 24px;">
        <div style="font-size: 12px; letter-spacing: 0.08em; color: #D49A5A; text-transform: uppercase; font-weight: 600;">${escapeHtml(businessName)} Notification</div>
        <h2 style="font-family: 'Lora', Georgia, serif; margin: 6px 0 0; font-size: 20px;">${escapeHtml(typeLabel)} \xB7 ${escapeHtml(inquiry.referenceCode)}</h2>
      </div>
      <div style="padding: 24px; background: #FFFFFF;">
        <p style="margin: 0 0 12px;"><strong>Sender:</strong> ${escapeHtml(inquiry.fullName)} (${escapeHtml(inquiry.email)} \xB7 ${escapeHtml(inquiry.phone)})</p>
        ${roomLabel ? `<p style="margin: 0 0 12px;"><strong>Selected Unit:</strong> ${escapeHtml(roomLabel)}</p>` : ""}
        ${inquiry.serviceTopic ? `<p style="margin: 0 0 12px;"><strong>Service Topic:</strong> ${escapeHtml(inquiry.serviceTopic)}</p>` : ""}
        <p style="margin: 0 0 12px;"><strong>${escapeHtml(scheduleLine)}</strong></p>
        <div style="margin-top: 16px; padding: 14px; background: #FBF8F3; border: 1px solid #EBE1D4; border-radius: 10px;">
          <div style="font-size: 12px; color: #8A6249; margin-bottom: 6px;">Message</div>
          <div style="white-space: pre-wrap; line-height: 1.5; color: #3B2A22;">${escapeHtml(inquiry.message)}</div>
        </div>
      </div>
    </div>
  `;
  if (isSmtpConfigured() && recipient) {
    try {
      const port = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: recipient,
        replyTo: inquiry.email,
        subject,
        text: bodyText,
        html
      });
      return {
        emailStatus: "sent_smtp",
        outboxEntry: {
          to: recipient,
          replyTo: inquiry.email,
          subject,
          bodyText,
          deliveryMode: "smtp",
          status: "sent"
        }
      };
    } catch (err) {
      console.error("SMTP dispatch failed, falling back to preview outbox log:", err);
      return {
        emailStatus: "logged_preview",
        outboxEntry: {
          to: recipient,
          replyTo: inquiry.email,
          subject,
          bodyText,
          deliveryMode: "preview_log",
          status: "logged"
        }
      };
    }
  }
  return {
    emailStatus: "logged_preview",
    outboxEntry: {
      to: recipient,
      replyTo: inquiry.email,
      subject,
      bodyText,
      deliveryMode: "preview_log",
      status: "logged"
    }
  };
}
async function sendPasswordResetEmail(recipientEmail, resetUrl, businessName = getAppName()) {
  const subject = `[${businessName}] Password reset request`;
  const bodyText = [
    `Hello,`,
    "",
    `We received a request to reset the password for your ${businessName} account.`,
    `Open this one-time link within 30 minutes to set a new password:`,
    resetUrl,
    "",
    `If you did not request this, you can safely ignore this message.`
  ].join("\n");
  const html = `
    <div style="font-family: 'DM Sans', Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #3B2A22; border: 1px solid #EBE1D4; border-radius: 16px; overflow: hidden; background: #FFFFFF;">
      <div style="background: #3B2A22; color: #FFFFFF; padding: 18px 24px;">
        <h2 style="font-family: 'Lora', Georgia, serif; margin: 0; font-size: 18px;">${escapeHtml(businessName)} \u2014 Password Reset</h2>
      </div>
      <div style="padding: 24px; background: #FFFFFF;">
        <p style="margin: 0 0 12px;">We received a request to reset your account password. This one-time link expires in 30 minutes.</p>
        <p style="margin: 16px 0;"><a href="${escapeHtml(resetUrl)}" style="display: inline-block; background: #3B2A22; color: #FFFFFF; padding: 10px 18px; border-radius: 10px; text-decoration: none; font-weight: 600;">Reset password</a></p>
        <p style="margin: 16px 0 0; font-size: 13px; color: #3B2A22;">If you did not request a password reset, you may ignore this email.</p>
      </div>
    </div>
  `;
  if (isSmtpConfigured()) {
    try {
      const port = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: recipientEmail,
        subject,
        text: bodyText,
        html
      });
      return {
        to: recipientEmail,
        replyTo: null,
        subject,
        bodyText,
        deliveryMode: "smtp",
        status: "sent"
      };
    } catch (err) {
      console.error("Password reset SMTP failed, falling back to preview log:", err);
    }
  }
  return {
    to: recipientEmail,
    replyTo: null,
    subject,
    bodyText,
    deliveryMode: "preview_log",
    status: "logged"
  };
}
async function sendVerificationCodeEmail(recipientEmail, code, purpose, businessName = getAppName()) {
  const actionLabel = purpose === "google" ? "Google sign-in verification" : "Email account verification";
  const subject = `[${businessName}] Your verification code: ${code}`;
  const bodyText = [
    `Hello,`,
    "",
    `Use this 6-digit verification code to complete your ${actionLabel} for ${businessName}:`,
    "",
    `    ${code}`,
    "",
    `This code expires in 10 minutes. Never share this code with anyone.`,
    `If you did not request this, you can safely ignore this message.`
  ].join("\n");
  const html = `
    <div style="font-family: 'DM Sans', Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #3B2A22; border: 1px solid #EBE1D4; border-radius: 16px; overflow: hidden; background: #FFFFFF;">
      <div style="background: #3B2A22; color: #FFFFFF; padding: 18px 24px;">
        <div style="font-size: 11px; letter-spacing: 0.08em; color: #D49A5A; text-transform: uppercase; font-weight: 600;">${escapeHtml(actionLabel)}</div>
        <h2 style="font-family: 'Lora', Georgia, serif; margin: 6px 0 0; font-size: 20px;">${escapeHtml(businessName)}</h2>
      </div>
      <div style="padding: 24px; background: #FFFFFF;">
        <p style="margin: 0 0 14px; font-size: 15px; line-height: 1.5;">Enter this 6-digit verification code to verify your email address and continue:</p>
        <div style="margin: 16px 0; padding: 16px 20px; background: #F3EADF; border: 1px solid #EBE1D4; border-radius: 10px; text-align: center;">
          <span style="font-family: 'DM Mono', monospace; font-size: 28px; font-weight: 700; letter-spacing: 0.25em; color: #3B2A22;">${escapeHtml(code)}</span>
        </div>
        <p style="margin: 14px 0 0; font-size: 13px; color: #3B2A22;">This code expires in 10 minutes. If you did not request this verification, you may safely ignore this message.</p>
      </div>
    </div>
  `;
  if (isSmtpConfigured()) {
    try {
      const port = Number(process.env.SMTP_PORT || 587);
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure: port === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS
        }
      });
      await transporter.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: recipientEmail,
        subject,
        text: bodyText,
        html
      });
      return {
        to: recipientEmail,
        replyTo: null,
        subject,
        bodyText,
        deliveryMode: "smtp",
        status: "sent"
      };
    } catch (err) {
      console.error("Verification code SMTP failed, falling back to preview log:", err);
    }
  }
  return {
    to: recipientEmail,
    replyTo: null,
    subject,
    bodyText,
    deliveryMode: "preview_log",
    status: "logged"
  };
}

// server/oauthHelpers.ts
import crypto3 from "node:crypto";
var STATE_TTL_MS = 10 * 60 * 1e3;
var MAX_PENDING_STATES = 1e3;
var SESSION_TTL_MS = 15 * 60 * 1e3;
var globalStore = globalThis;
var pendingStates = globalStore.__appOAuthPendingStates ??= /* @__PURE__ */ new Map();
var handoffs = globalStore.__appOAuthHandoffs ??= /* @__PURE__ */ new Map();
var STATE_COOKIE_NAME = "oauth_state_nonce";
function getAppUrl() {
  const raw = getConfiguredSiteUrl() || `http://localhost:${Number(process.env.PORT || 3e3)}`;
  return raw.replace(/\/+$/, "");
}
function getExpectedOrigin() {
  return new URL(getAppUrl()).origin;
}
function isAllowedRequestOrigin(originHeader, requestHost) {
  if (!originHeader) return false;
  if (originHeader === getExpectedOrigin()) return true;
  if (requestHost) {
    const normalizedHost = requestHost.trim().toLowerCase();
    try {
      const originHost = new URL(originHeader).host.toLowerCase();
      if (originHost === normalizedHost) return true;
    } catch {
    }
  }
  for (const envHost of [process.env["VERCEL_URL"], process.env["VERCEL_PROJECT_PRODUCTION_URL"]]) {
    if (envHost && originHeader === `https://${envHost.trim()}`) {
      return true;
    }
  }
  if (!getConfiguredSiteUrl() && /^https?:\/\/(localhost|127\.0\.0\.1):\d+$/.test(originHeader)) {
    return true;
  }
  return false;
}
function sha256Hex(value) {
  return crypto3.createHash("sha256").update(value, "utf8").digest("hex");
}
function createOAuthState() {
  const now = Date.now();
  for (const [key, entry] of pendingStates.entries()) {
    if (entry.expiresAt <= now) pendingStates.delete(key);
  }
  while (pendingStates.size >= MAX_PENDING_STATES) {
    const oldestKey = pendingStates.keys().next().value;
    if (!oldestKey) break;
    pendingStates.delete(oldestKey);
  }
  const state = crypto3.randomBytes(32).toString("hex");
  const nonce = crypto3.randomBytes(32).toString("hex");
  pendingStates.set(state, {
    nonceHash: sha256Hex(nonce),
    expiresAt: now + STATE_TTL_MS
  });
  return { state, nonce };
}
function consumeOAuthState(incomingState, cookieNonce) {
  if (!incomingState || !cookieNonce) return false;
  const entry = pendingStates.get(incomingState);
  if (!entry) return false;
  pendingStates.delete(incomingState);
  if (entry.expiresAt <= Date.now()) return false;
  const expectedBuf = Buffer.from(entry.nonceHash, "utf8");
  const actualBuf = Buffer.from(sha256Hex(cookieNonce), "utf8");
  return expectedBuf.length === actualBuf.length && crypto3.timingSafeEqual(expectedBuf, actualBuf);
}

// server/ocr.ts
import fs2 from "fs";
import path2 from "path";
var ENG_LANG_PATH = path2.resolve(process.cwd(), "node_modules/@tesseract.js-data/eng/4.0.0");
var ocrCache = /* @__PURE__ */ new Map();
var ocrQueue = Promise.resolve();
var workerPromise = null;
function rememberOcrCache(key, result) {
  const cleanKey = key.split("?")[0].trim();
  if (!cleanKey) return;
  if (ocrCache.size >= 300) {
    const oldest = ocrCache.keys().next().value;
    if (oldest) ocrCache.delete(oldest);
  }
  ocrCache.set(cleanKey, result);
}
async function getOcrWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      const { createWorker } = await import("tesseract.js");
      return createWorker("eng", 1, {
        langPath: ENG_LANG_PATH,
        cacheMethod: "none",
        gzip: true
      });
    })().catch((err) => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}
function enqueueOcr(task) {
  const next = ocrQueue.then(task, task);
  ocrQueue = next.then(
    () => void 0,
    () => void 0
  );
  return next;
}
async function preprocessReceiptBuffer(buffer) {
  const { Jimp } = await import("jimp");
  const image = await Jimp.fromBuffer(buffer);
  const { width, height, data } = image.bitmap;
  let lumSum = 0;
  let sampleCount = 0;
  const totalPixels = Math.max(1, width * height);
  const pixelStep = Math.max(1, Math.floor(totalPixels / 2500));
  for (let p = 0; p < totalPixels; p += pixelStep) {
    const idx = p * 4;
    if (idx + 2 >= data.length) break;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    lumSum += 0.299 * r + 0.587 * g + 0.114 * b;
    sampleCount++;
  }
  const avgLum = sampleCount > 0 ? lumSum / sampleCount : 255;
  if (avgLum < 110) {
    image.invert();
  }
  if (image.width > 0 && image.width < 1e3) {
    const targetW = Math.min(1400, Math.round(image.width * 2));
    image.resize({ w: targetW });
  } else if (image.width > 1800) {
    image.resize({ w: 1800 });
  }
  image.greyscale();
  image.contrast(0.25);
  return image.getBuffer("image/png");
}
var MONTH_MAP = {
  jan: "01",
  january: "01",
  feb: "02",
  february: "02",
  mar: "03",
  march: "03",
  apr: "04",
  april: "04",
  may: "05",
  jun: "06",
  june: "06",
  jul: "07",
  july: "07",
  aug: "08",
  august: "08",
  sep: "09",
  sept: "09",
  september: "09",
  oct: "10",
  october: "10",
  nov: "11",
  november: "11",
  dec: "12",
  december: "12"
};
function normalizeMonthYearDay(year, month, day) {
  if (year < 2018 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}
function parseOcrAmountToken(rawToken) {
  let clean = rawToken.trim().replace(/\s+/g, "");
  if (!clean) return null;
  const dotParts = clean.split(".");
  if (dotParts.length >= 3) {
    const decPart = dotParts.pop() || "00";
    const intPart = dotParts.join("").replace(/,/g, "");
    clean = `${intPart}.${decPart.slice(0, 2)}`;
  } else {
    clean = clean.replace(/,/g, "");
  }
  const val = Number(clean);
  if (!Number.isFinite(val) || val <= 0 || val >= 5e5) return null;
  return Math.round(val * 100) / 100;
}
function extractAmountFromText(text) {
  const candidates = [];
  const currencyRegex = /(?:PHP|PhP|₱|FHF|P(?=\s*\d[\d,.]*(?:\.\d{1,3})?))\s*[:\-]?\s*([0-9]{1,3}(?:[,.][0-9]{3})+(?:\.[0-9]{1,3})?|[0-9]+(?:\.[0-9]{1,2})?)/gi;
  let m;
  while ((m = currencyRegex.exec(text)) !== null) {
    const val = parseOcrAmountToken(m[1]);
    if (val !== null) {
      candidates.push(val);
    }
  }
  if (candidates.length > 0) {
    return candidates[0];
  }
  const lines = text.split(/\r?\n/);
  for (const line of lines) {
    if (/(amount|total|paid|sent)/i.test(line)) {
      const amtMatch = line.match(
        /([0-9]{1,3}(?:[,.][0-9]{3})+\.[0-9]{2,3}|[0-9]+\.[0-9]{2})/
      );
      if (amtMatch) {
        const val = parseOcrAmountToken(amtMatch[1]);
        if (val !== null) {
          return val;
        }
      }
    }
  }
  const decimalRegex = /\b([1-9][0-9]{0,2}(?:[,.][0-9]{3})+\.[0-9]{2,3}|[1-9][0-9]{2,5}\.[0-9]{2})\b/g;
  while ((m = decimalRegex.exec(text)) !== null) {
    const val = parseOcrAmountToken(m[1]);
    if (val !== null) {
      return val;
    }
  }
  return null;
}
function extractReferenceFromText(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    const labelMatch = line.match(
      /(?:Ref(?:\.|erence)?\s*(?:No\.?|Number|ID|#)?|Trace\s*No\.?)\s*[:\-]?\s*([A-Z0-9][A-Z0-9\-\s]{4,24}[A-Z0-9])/i
    );
    if (labelMatch) {
      const rawToken = labelMatch[1].trim();
      const digitsOnly = rawToken.replace(/\s+/g, "");
      if (/^\d{10,16}$/.test(digitsOnly)) {
        return digitsOnly;
      }
      const firstToken = rawToken.split(/\s{2,}/)[0].replace(/\s+/g, "");
      if (firstToken.length >= 6 && /\d{4,}/.test(firstToken)) {
        return firstToken.toUpperCase();
      }
    }
  }
  const thirteenDigitMatch = text.match(/\b(\d{4}\s?\d{3}\s?\d{6}|\d{13})\b/);
  if (thirteenDigitMatch) {
    const normalized = thirteenDigitMatch[1].replace(/\s+/g, "");
    if (!normalized.startsWith("09")) {
      return normalized;
    }
  }
  const prefixedMatch = text.match(/\b((?:GCASH|MAYA|BDO|BPI|INSTAPAY|PESONET)[-_][A-Z0-9]{5,18})\b/i);
  if (prefixedMatch) {
    return prefixedMatch[1].toUpperCase();
  }
  return null;
}
function extractDateTimeFromText(text) {
  let ocrDate = null;
  let ocrTime = null;
  const timeMatch = text.match(/\b((?:0?[1-9]|1[0-2]):[0-5]\d\s*(?:AM|PM)|(?:[01]?\d|2[0-3]):[0-5]\d)\b/i);
  if (timeMatch) {
    ocrTime = timeMatch[1].toUpperCase().replace(/\s+/g, " ");
  }
  const isoMatch = text.match(/\b(20\d{2})[-/](\d{1,2})[-/](\d{1,2})\b/);
  if (isoMatch) {
    ocrDate = normalizeMonthYearDay(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }
  if (!ocrDate) {
    const namedMonthRegex = /\b(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(20\d{2})\b/i;
    const m = text.match(namedMonthRegex);
    if (m) {
      const mm = Number(MONTH_MAP[m[1].toLowerCase()] || "0");
      ocrDate = normalizeMonthYearDay(Number(m[3]), mm, Number(m[2]));
    }
  }
  if (!ocrDate) {
    const slashMatch = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);
    if (slashMatch) {
      ocrDate = normalizeMonthYearDay(Number(slashMatch[3]), Number(slashMatch[1]), Number(slashMatch[2]));
    }
  }
  return { ocrDate, ocrTime };
}
function extractSenderReceiverFromText(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let ocrSender = null;
  let ocrReceiver = null;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!ocrSender && /^(?:from|sender|paid\s*by|payer)\b/i.test(line)) {
      const inline = line.replace(/^(?:from|sender|paid\s*by|payer)\s*[:\-]?\s*/i, "").trim();
      ocrSender = inline || lines[i + 1] || null;
    } else if (!ocrSender && /(?:^|\s)from\s*[:\-]\s*(.+)$/i.test(line)) {
      const m = line.match(/(?:^|\s)from\s*[:\-]\s*(.+)$/i);
      if (m?.[1]) ocrSender = m[1].trim();
    }
    if (!ocrReceiver && /^(?:to|receiver|recipient|sent\s*to|send\s*to|account\s*no\.?)\b/i.test(line)) {
      const inline = line.replace(/^(?:to|receiver|recipient|sent\s*to|send\s*to|account\s*no\.?)\s*[:\-]?\s*/i, "").trim();
      ocrReceiver = inline || lines[i + 1] || null;
    }
  }
  if (!ocrReceiver) {
    const toPhoneMatch = text.match(/(?:to|sent\s*to|receiver)\s*[:\-]?\s*([+0-9*•xX\-\s]{8,20})/i);
    if (toPhoneMatch?.[1]) {
      ocrReceiver = toPhoneMatch[1].trim();
    }
  }
  return {
    ocrSender: ocrSender ? ocrSender.slice(0, 80) : null,
    ocrReceiver: ocrReceiver ? ocrReceiver.slice(0, 80) : null
  };
}
function parseReceiptText(rawText, confidence) {
  const cleanText = rawText.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean).join("\n").slice(0, 4e3);
  const ocrAmount = extractAmountFromText(cleanText);
  const ocrReference = extractReferenceFromText(cleanText);
  const { ocrDate, ocrTime } = extractDateTimeFromText(cleanText);
  const { ocrSender, ocrReceiver } = extractSenderReceiverFromText(cleanText);
  const roundedConf = Math.max(0, Math.min(100, Math.round(confidence || 0)));
  const scanFailed = roundedConf < 45 || ocrAmount === null && ocrReference === null;
  return {
    ocrText: cleanText,
    ocrAmount,
    ocrReference,
    ocrDate,
    ocrTime,
    ocrSender,
    ocrReceiver,
    ocrConfidence: roundedConf,
    scanFailed,
    source: "live_upload"
  };
}
async function scanReceiptBuffer(buffer, cacheKey) {
  try {
    const processed = await preprocessReceiptBuffer(buffer);
    const recognized = await enqueueOcr(async () => {
      const worker = await getOcrWorker();
      return worker.recognize(processed);
    });
    const result = parseReceiptText(
      recognized?.data?.text || "",
      recognized?.data?.confidence ?? 0
    );
    if (cacheKey) {
      rememberOcrCache(cacheKey, result);
    }
    return result;
  } catch (err) {
    console.warn("Receipt OCR failed, falling back to manual entry:", err.message);
    const fallback = {
      ocrText: "",
      ocrAmount: null,
      ocrReference: null,
      ocrDate: null,
      ocrTime: null,
      ocrSender: null,
      ocrReceiver: null,
      ocrConfidence: 0,
      scanFailed: true,
      source: "unavailable"
    };
    if (cacheKey) {
      rememberOcrCache(cacheKey, fallback);
    }
    return fallback;
  }
}
async function getCachedOrScanProof(proofUrl, proofsDir) {
  if (!proofUrl) return null;
  const cleanUrl = proofUrl.split("?")[0].trim();
  const cached = ocrCache.get(cleanUrl);
  if (cached) {
    return { ...cached, source: "cached_proof" };
  }
  const fileName = path2.basename(cleanUrl);
  if (!/^[a-zA-Z0-9._-]+\.(png|jpg|jpeg)$/.test(fileName)) {
    return null;
  }
  const fullPath = path2.resolve(proofsDir, fileName);
  if (!fullPath.startsWith(proofsDir + path2.sep) || !fs2.existsSync(fullPath)) {
    return null;
  }
  const buffer = fs2.readFileSync(fullPath);
  return scanReceiptBuffer(buffer, cleanUrl);
}
function normalizeAccountDigits(input) {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("639") && digits.length === 12) {
    digits = `0${digits.slice(2)}`;
  }
  return digits;
}
function parseISODateUTC(iso) {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return Date.UTC(y || 1970, (m || 1) - 1, d || 1);
}
function diffDaysISO(fromISO, toISO) {
  return Math.floor((parseISODateUTC(toISO) - parseISODateUTC(fromISO)) / 864e5);
}
function evaluatePaymentOcrFlags(params) {
  const { ocr, submittedAmount, submittedPaidDate, todayPH, method, methodConfigs } = params;
  const flags = [];
  if (!ocr || ocr.scanFailed) {
    flags.push({
      code: "could_not_read",
      label: "Could not read",
      severity: "info",
      detail: "Receipt scan had low confidence or unreadable text. Please verify against the uploaded screenshot and real app."
    });
  }
  if (ocr && ocr.ocrAmount !== null) {
    const ocrCents = Math.round(ocr.ocrAmount * 100);
    const subCents = Math.round(submittedAmount * 100);
    if (Math.abs(ocrCents - subCents) > 1) {
      flags.push({
        code: "amount_mismatch",
        label: "Amount mismatch",
        severity: "warning",
        detail: `Scanned receipt shows \u20B1${ocr.ocrAmount.toFixed(2)} while boarder submitted \u20B1${submittedAmount.toFixed(2)}.`
      });
    }
  }
  if (ocr?.ocrReceiver) {
    const scannedDigits = normalizeAccountDigits(ocr.ocrReceiver);
    if (scannedDigits.length >= 4) {
      const selectedCfg = methodConfigs.find((m) => m.code === method && m.isActive);
      const activeAccountDigits = methodConfigs.filter((m) => m.isActive).map((m) => normalizeAccountDigits(m.accountNumber)).filter((d) => d.length >= 4);
      const matchesAccount = (cfgDigits) => {
        if (!cfgDigits) return false;
        if (scannedDigits.length >= 10 && cfgDigits.length >= 10) {
          return scannedDigits === cfgDigits;
        }
        return cfgDigits.endsWith(scannedDigits.slice(-4));
      };
      const targetDigits = selectedCfg ? normalizeAccountDigits(selectedCfg.accountNumber) : "";
      const matchesSelected = targetDigits ? matchesAccount(targetDigits) : false;
      const matchesAnyActive = activeAccountDigits.some((d) => matchesAccount(d));
      if (!matchesSelected && !matchesAnyActive) {
        flags.push({
          code: "wrong_receiver",
          label: "Wrong receiver",
          severity: "danger",
          detail: `Scanned receiver (${ocr.ocrReceiver}) does not match configured ${method.toUpperCase()} account (${selectedCfg?.accountNumber || "dorm account"}).`
        });
      }
    }
  }
  const checkDate = ocr?.ocrDate || submittedPaidDate;
  if (checkDate && /^\d{4}-\d{2}-\d{2}$/.test(checkDate)) {
    const ageDays = diffDaysISO(checkDate, todayPH);
    if (ageDays > 7) {
      flags.push({
        code: "old_receipt",
        label: "Old receipt",
        severity: "warning",
        detail: `Receipt date (${checkDate}) is ${ageDays} days old (> 7 days).`
      });
    }
  }
  return flags;
}

// server/store.ts
import crypto4 from "crypto";
import fs3 from "fs";
import os2 from "os";
import path3 from "path";
import { createClient } from "@supabase/supabase-js";
var DATA_DIR = process.env.VERCEL ? path3.join(os2.tmpdir(), getDataSlug()) : path3.resolve(process.cwd(), "data");
var DB_FILE = path3.join(DATA_DIR, "residence-db.json");
var sseListeners = /* @__PURE__ */ new Set();
var publicSseListeners = /* @__PURE__ */ new Set();
function subscribeNotifications(listener) {
  sseListeners.add(listener);
  return () => {
    sseListeners.delete(listener);
  };
}
function subscribePublicUpdates(listener) {
  publicSseListeners.add(listener);
  return () => {
    publicSseListeners.delete(listener);
  };
}
function broadcastNotification(event, data) {
  for (const listener of sseListeners) {
    try {
      listener(event, data);
    } catch {
    }
  }
}
function broadcastPublicUpdate(event, data) {
  for (const listener of publicSseListeners) {
    try {
      listener(event, data);
    } catch {
    }
  }
}
function getSupabaseStatus() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  return {
    configured: Boolean(url && (anonKey || serviceKey)),
    urlConfigured: Boolean(url),
    hasServiceRole: Boolean(serviceKey)
  };
}
function getSupabaseAdminClient() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
async function syncInquiryToSupabase(inquiry) {
  const sb = getSupabaseAdminClient();
  if (!sb) return;
  try {
    await sb.from("reservations_inquiries").insert({
      id: inquiry.id,
      reference_code: inquiry.referenceCode,
      inquiry_type: inquiry.inquiryType,
      room_id: inquiry.roomId,
      full_name: inquiry.fullName,
      email: inquiry.email,
      phone: inquiry.phone,
      preferred_date: inquiry.preferredDate,
      preferred_time: inquiry.preferredTime,
      service_topic: inquiry.serviceTopic,
      message: inquiry.message,
      status: inquiry.status,
      email_status: inquiry.emailStatus
    });
  } catch (err) {
    console.warn("Supabase optional mirror skipped:", err);
  }
}
function todayISODate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(/* @__PURE__ */ new Date());
}
function isoDateInPH(dateInput) {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return todayISODate();
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Manila",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(d);
}
function parseISODateUTC2(isoDate) {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  return Date.UTC(y || 1970, (m || 1) - 1, d || 1);
}
function diffDaysISO2(fromISO, toISO) {
  return Math.floor((parseISODateUTC2(toISO) - parseISODateUTC2(fromISO)) / 864e5);
}
function addDaysISO(isoDate, days) {
  const ms = parseISODateUTC2(isoDate) + days * 864e5;
  return new Date(ms).toISOString().slice(0, 10);
}
function toCents(amount) {
  return Math.round((Number.isFinite(amount) ? amount : 0) * 100);
}
function fromCents(cents) {
  return Math.round(cents) / 100;
}
function formatPhp(amount) {
  const safe = fromCents(toCents(amount));
  return new Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(safe);
}
var FULL_NAME_REGEX = /^[A-Za-zÀ-ÖØ-öø-ÿ\s.\-']+$/;
var PH_MOBILE_REGEX = /^09\d{9}$/;
function isUnder18PH(birthdate) {
  if (!birthdate || !/^\d{4}-\d{2}-\d{2}$/.test(birthdate)) return false;
  const today = todayISODate();
  const [ty, tm, td] = today.split("-").map(Number);
  const [by, bm, bd] = birthdate.split("-").map(Number);
  let age = ty - by;
  if (tm < bm || tm === bm && td < bd) age--;
  return age < 18;
}
function createDefaultSettings(now) {
  return {
    businessName: getAppName(),
    address: getDefaultAddress(),
    contactNumber: getDefaultContactPhone(),
    email: getAdminEmail() || getSupportEmail(),
    paymentInstructions: "Pay via Cash at the front desk, GCash, Maya, or Bank Transfer. Upload a clear receipt screenshot in the Payment tab after transferring.",
    dueDay: 5,
    houseRules: "1. Quiet hours are observed from 10:00 PM to 6:00 AM.\n2. Visitors are allowed in the common lobby from 8:00 AM to 8:00 PM only.\n3. No illegal substances, smoking, or unauthorized high-wattage appliances inside rooms.\n4. Keep shared bathrooms, hallways, and laundry areas clean after use.\n5. Monthly rent is due on the assigned due date; settle balances promptly.",
    heroPhotoUrl: null,
    updatedAt: now
  };
}
function createDefaultPaymentMethods(now) {
  const brand = getAppName();
  const phone = getDefaultContactPhone();
  return [
    {
      id: "pm-gcash",
      code: "gcash",
      name: "GCash",
      accountName: brand,
      accountNumber: phone,
      qrImageUrl: null,
      instructions: `1. Open your GCash app and scan the QR code or enter the mobile number.
2. Enter your payment amount and confirm the transfer.
3. Take a clear screenshot showing the Reference No., amount, and date.
4. Upload the screenshot and enter your Reference No. in the "I've paid" form.`,
      isActive: true,
      updatedAt: now
    },
    {
      id: "pm-maya",
      code: "maya",
      name: "Maya",
      accountName: brand,
      accountNumber: phone,
      qrImageUrl: null,
      instructions: `1. Open the Maya app and send payment to the account number or QR above.
2. Take a screenshot showing the Reference ID, amount, and date.
3. Fill out the "I've paid" form and upload your screenshot.`,
      isActive: true,
      updatedAt: now
    },
    {
      id: "pm-bank",
      code: "bank_transfer",
      name: "Bank Transfer",
      accountName: brand,
      accountNumber: "",
      qrImageUrl: null,
      instructions: "1. Transfer via InstaPay or PESONet to the bank account shown above.\n2. Save or screenshot the confirmation slip showing the reference number.\n3. Submit the payment report so the administrator can verify and update your bills.",
      isActive: true,
      updatedAt: now
    }
  ];
}
function createSeedState() {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const adminId = "11111111-1111-4111-8111-111111111101";
  const configuredAdminEmail = getAdminEmail();
  const seedProfiles = configuredAdminEmail ? [
    {
      id: adminId,
      fullName: `${getAppName()} Administrator`,
      email: configuredAdminEmail,
      phone: null,
      role: "admin",
      isActive: true,
      createdAt: now
    }
  ] : [];
  const seedUserRoles = configuredAdminEmail ? { [adminId]: "admin" } : {};
  const uWifi = "44444444-4444-4444-8444-444444444401";
  const uWater = "44444444-4444-4444-8444-444444444402";
  const uElec = "44444444-4444-4444-8444-444444444403";
  const uAircon = "44444444-4444-4444-8444-444444444404";
  const uLaundry = "44444444-4444-4444-8444-444444444405";
  return {
    profiles: seedProfiles,
    userRoles: seedUserRoles,
    passwordHashes: {},
    passwordResetTokens: [],
    adminBootstrapped: false,
    settings: createDefaultSettings(now),
    dormitelles: [],
    tenants: [],
    applications: [],
    utilities: [
      { id: uWifi, name: "Wi-Fi Internet", description: "Shared building fiber Wi-Fi connection", createdAt: now },
      { id: uWater, name: "Water Supply", description: "24/7 clean water access", createdAt: now },
      { id: uElec, name: "Electricity (Sub-metered)", description: "Billed based on actual room meter reading", createdAt: now },
      { id: uAircon, name: "Aircon Unit", description: "Split-type or window air-conditioning", createdAt: now },
      { id: uLaundry, name: "Laundry Area", description: "Shared washing and drying space", createdAt: now }
    ],
    rooms: [],
    roomUtilities: [],
    leases: [],
    occupancies: [],
    moveOutRequests: [],
    invoices: [],
    invoiceSeq: 1,
    receiptSeq: 1,
    electricityPeriods: [],
    rentRunLogs: [],
    payments: [],
    paymentAllocations: [],
    paymentProofs: [],
    paymentMethods: createDefaultPaymentMethods(now),
    auditLogs: [],
    tenantCredits: {},
    tenantCreditLedger: [],
    adminTwoFactor: { enabled: false, secret: "", pendingSecret: null },
    announcements: [],
    tickets: [],
    inquiries: [],
    inquirySeq: 1,
    notifications: [],
    tenantNotifications: [],
    emailOutbox: [],
    tokenVersions: {},
    cleanedTestRentDataV1: true
  };
}
var DormitoryStore = class {
  constructor(dbFilePath = DB_FILE) {
    this.dbFile = dbFilePath;
    this.state = this.load();
    this.runScheduledMonthlyRentJobIfDue();
    this.runAuto30DayBillingSweep();
  }
  load() {
    try {
      if (fs3.existsSync(this.dbFile)) {
        const raw = fs3.readFileSync(this.dbFile, "utf8");
        const parsed = JSON.parse(raw);
        if (!parsed.tokenVersions) parsed.tokenVersions = {};
        if (!parsed.userRoles) parsed.userRoles = {};
        if (!parsed.passwordResetTokens) parsed.passwordResetTokens = [];
        if (!parsed.applications) parsed.applications = [];
        if (!parsed.occupancies) parsed.occupancies = [];
        if (!parsed.electricityPeriods) parsed.electricityPeriods = [];
        if (!parsed.rentRunLogs) parsed.rentRunLogs = [];
        if (!parsed.paymentProofs) parsed.paymentProofs = [];
        if (!parsed.paymentAllocations) parsed.paymentAllocations = [];
        if (!parsed.paymentMethods || parsed.paymentMethods.length === 0) {
          parsed.paymentMethods = createDefaultPaymentMethods((/* @__PURE__ */ new Date()).toISOString());
        }
        if (!parsed.auditLogs) parsed.auditLogs = [];
        if (!parsed.tenantCredits) parsed.tenantCredits = {};
        if (!parsed.tenantNotifications) parsed.tenantNotifications = [];
        if (!parsed.receiptSeq || parsed.receiptSeq < 1) parsed.receiptSeq = 1;
        if (!parsed.announcements) parsed.announcements = [];
        if (!parsed.settings) {
          parsed.settings = createDefaultSettings((/* @__PURE__ */ new Date()).toISOString());
        } else {
          if (parsed.settings.heroPhotoUrl === void 0) {
            parsed.settings.heroPhotoUrl = null;
          }
          if (parsed.settings.address === "Residence Address Not Configured") {
            parsed.settings.address = "";
          }
          const appName = getAppName();
          if (parsed.settings.businessName === "Arci's Rental Services" || parsed.settings.businessName === "Dormitory Residence") {
            parsed.settings.businessName = appName;
          }
          for (const pm of parsed.paymentMethods || []) {
            if (pm.accountName === "Arci's Rental Services" || pm.accountName === "Dormitory Residence") {
              pm.accountName = appName;
            }
          }
        }
        if (!parsed.adminTwoFactor) {
          parsed.adminTwoFactor = { enabled: false, secret: "", pendingSecret: null };
        }
        for (const p of parsed.profiles || []) {
          if (p.isActive === void 0) p.isActive = true;
        }
        const authorizedAdminEmail = getAdminEmail();
        let adminReconciled = false;
        let primaryAdminAssigned = false;
        if (authorizedAdminEmail) {
          for (const p of parsed.profiles || []) {
            if (p.role !== "admin") continue;
            const pEmail = (p.email || "").trim().toLowerCase();
            if (pEmail === authorizedAdminEmail && !primaryAdminAssigned) {
              p.email = authorizedAdminEmail;
              primaryAdminAssigned = true;
            } else if (p.id === "11111111-1111-4111-8111-111111111101" && !primaryAdminAssigned) {
              p.email = authorizedAdminEmail;
              p.isActive = true;
              if (parsed.passwordHashes?.[p.id]) {
                delete parsed.passwordHashes[p.id];
              }
              parsed.adminBootstrapped = false;
              primaryAdminAssigned = true;
              adminReconciled = true;
            } else {
              p.role = "user";
              p.isActive = false;
              if (parsed.passwordHashes?.[p.id]) {
                delete parsed.passwordHashes[p.id];
              }
              parsed.tokenVersions[p.id] = (parsed.tokenVersions[p.id] ?? 0) + 1;
              adminReconciled = true;
            }
          }
          if (!primaryAdminAssigned) {
            parsed.profiles.unshift({
              id: "11111111-1111-4111-8111-111111111101",
              fullName: `${getAppName()} Administrator`,
              email: authorizedAdminEmail,
              phone: null,
              role: "admin",
              isActive: true,
              createdAt: (/* @__PURE__ */ new Date()).toISOString()
            });
            parsed.adminBootstrapped = false;
            adminReconciled = true;
          }
        }
        if (adminReconciled) {
          this.persist(parsed);
        }
        for (const a of parsed.announcements || []) {
          if (!a.audience) a.audience = "public";
        }
        const invLeaseMap = new Map((parsed.invoices || []).map((i) => [i.id, i.leaseId]));
        const leaseTenantMap = new Map((parsed.leases || []).map((l) => [l.id, l.tenantId]));
        const allocPaymentIds = new Set((parsed.paymentAllocations || []).map((a) => a.paymentId));
        let migratedPayments = false;
        for (const pay of parsed.payments || []) {
          if (!pay.status) {
            pay.status = "approved";
            migratedPayments = true;
          }
          if (!pay.paidDate) {
            pay.paidDate = isoDateInPH(pay.paidAt);
            migratedPayments = true;
          }
          if (pay.appliedAmount === void 0) {
            pay.appliedAmount = pay.amount;
            migratedPayments = true;
          }
          if (pay.creditAmount === void 0) {
            pay.creditAmount = 0;
            migratedPayments = true;
          }
          if (!pay.tenantId && pay.invoiceId) {
            const leaseId = invLeaseMap.get(pay.invoiceId);
            const tId = leaseId ? leaseTenantMap.get(leaseId) : void 0;
            if (tId) {
              pay.tenantId = tId;
              migratedPayments = true;
            }
          }
          if (pay.invoiceId && !allocPaymentIds.has(pay.id)) {
            parsed.paymentAllocations.push({
              id: crypto4.randomUUID(),
              paymentId: pay.id,
              billId: pay.invoiceId,
              amount: pay.amount,
              createdAt: pay.paidAt || (/* @__PURE__ */ new Date()).toISOString()
            });
            allocPaymentIds.add(pay.id);
            migratedPayments = true;
          }
        }
        if (migratedPayments) {
          this.persist(parsed);
        }
        let schemaHydrated = false;
        if (this.syncDormitellesInState(parsed)) {
          schemaHydrated = true;
        }
        if (this.hydrateNewModelFieldsInState(parsed)) {
          schemaHydrated = true;
        }
        if (this.purgeStaleFutureTestDataInState(parsed)) {
          schemaHydrated = true;
        }
        if (schemaHydrated) {
          this.persist(parsed);
        }
        return parsed;
      }
    } catch (err) {
      console.error("Failed to read database file, re-seeding:", err);
    }
    const seed = createSeedState();
    this.persist(seed);
    return seed;
  }
  syncDormitellesInState(target) {
    let changed = false;
    if (!target.dormitelles) {
      target.dormitelles = [];
      changed = true;
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const byId = new Map(target.dormitelles.map((d) => [d.id, d]));
    const byName = new Map(target.dormitelles.map((d) => [d.name.trim().toLowerCase(), d]));
    for (const room of target.rooms || []) {
      if (room.dormitelleId && byId.has(room.dormitelleId)) {
        const linked = byId.get(room.dormitelleId);
        if (room.buildingName !== linked.name) {
          room.buildingName = linked.name;
          changed = true;
        }
        continue;
      }
      const bName = (room.buildingName || "").trim();
      if (!bName) continue;
      let dorm = byName.get(bName.toLowerCase());
      if (!dorm) {
        const defaultCoords = getDefaultMapCoordinates();
        dorm = {
          id: crypto4.randomUUID(),
          name: bName,
          address: room.address || getDefaultAddress(),
          propertyCategory: room.propertyCategory || "boarding_house",
          rateBasis: room.rateBasis || "per_room",
          defaultMonthlyRate: room.monthlyRate || 1500,
          defaultCapacity: room.capacity || 4,
          defaultSecurityDeposit: room.securityDeposit ?? room.monthlyRate ?? 1500,
          description: room.description || `${bName} rooms and accommodations.`,
          latitude: room.latitude || defaultCoords.latitude,
          longitude: room.longitude || defaultCoords.longitude,
          status: "active",
          createdAt: now
        };
        target.dormitelles.push(dorm);
        byId.set(dorm.id, dorm);
        byName.set(dorm.name.trim().toLowerCase(), dorm);
        changed = true;
      }
      if (room.dormitelleId !== dorm.id || room.buildingName !== dorm.name) {
        room.dormitelleId = dorm.id;
        room.buildingName = dorm.name;
        changed = true;
      }
    }
    return changed;
  }
  hydrateNewModelFieldsInState(target) {
    let changed = false;
    const authorizedAdminEmail = getAdminEmail();
    const preRegPrefix = getPreRegCodePrefix();
    if (!target.userRoles) {
      target.userRoles = {};
      changed = true;
    }
    for (const profile of target.profiles || []) {
      const normalizedProfileEmail = (profile.email || "").trim().toLowerCase();
      const expectedRole = profile.role === "admin" && (!authorizedAdminEmail || normalizedProfileEmail === authorizedAdminEmail) ? "admin" : "user";
      if (target.userRoles[profile.id] !== expectedRole) {
        target.userRoles[profile.id] = expectedRole;
        changed = true;
      }
      if (profile.role === "user" && profile.isManualPendingClaim === true && !profile.preRegCode) {
        const existingCodes = new Set(
          (target.profiles || []).map((p) => p.preRegCode).filter((c) => Boolean(c))
        );
        const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        let code = "";
        for (let attempt = 0; attempt < 24; attempt++) {
          const bytes = crypto4.randomBytes(8);
          let raw = "";
          for (let i = 0; i < 8; i++) raw += alphabet[bytes[i] % alphabet.length];
          const candidate = `${preRegPrefix}-${raw.slice(0, 4)}-${raw.slice(4, 8)}`;
          if (!existingCodes.has(candidate)) {
            code = candidate;
            break;
          }
        }
        if (code) {
          profile.preRegCode = code;
          changed = true;
        }
      }
    }
    for (const dorm of target.dormitelles || []) {
      if (!dorm.listingType) {
        dorm.listingType = "dormitory";
        changed = true;
      }
      if (dorm.listingType === "unit" && !dorm.unitRoomId) {
        const linked = (target.rooms || []).find((r) => r.dormitelleId === dorm.id);
        if (linked) {
          dorm.unitRoomId = linked.id;
          linked.isUnitRoom = true;
          linked.listingType = "unit";
          changed = true;
        }
      }
    }
    const dormTypeMap = new Map((target.dormitelles || []).map((d) => [d.id, d.listingType || "dormitory"]));
    for (const room of target.rooms || []) {
      if (room.ratePerHead === void 0) {
        room.ratePerHead = room.monthlyRate;
        changed = true;
      }
      if (room.isActive === void 0) {
        room.isActive = room.status === "operational";
        changed = true;
      }
      if (room.dormitelleId && !room.listingType) {
        room.listingType = dormTypeMap.get(room.dormitelleId) || "dormitory";
        changed = true;
      }
    }
    if (!target.occupancies) {
      target.occupancies = [];
      changed = true;
    }
    const occByLeaseId = new Set(target.occupancies.map((o) => o.leaseId).filter(Boolean));
    for (const lease of target.leases || []) {
      if (lease.status !== "active" && lease.status !== "ended") continue;
      if (occByLeaseId.has(lease.id)) continue;
      const existingActive = target.occupancies.find(
        (o) => o.tenantId === lease.tenantId && o.endDate === null
      );
      if (lease.status === "active" && existingActive) {
        existingActive.leaseId = lease.id;
        existingActive.roomId = lease.roomId;
        existingActive.startDate = lease.startDate;
        changed = true;
        continue;
      }
      target.occupancies.push({
        id: crypto4.randomUUID(),
        tenantId: lease.tenantId,
        roomId: lease.roomId,
        leaseId: lease.id,
        startDate: lease.startDate,
        endDate: lease.status === "active" ? null : lease.moveOutDate || lease.endDate,
        createdAt: lease.createdAt || (/* @__PURE__ */ new Date()).toISOString()
      });
      occByLeaseId.add(lease.id);
      changed = true;
    }
    const leaseById = new Map((target.leases || []).map((l) => [l.id, l]));
    for (const inv of target.invoices || []) {
      const lease = leaseById.get(inv.leaseId);
      if (!inv.tenantId && lease) {
        inv.tenantId = lease.tenantId;
        changed = true;
      }
      if (!inv.roomId && lease) {
        inv.roomId = lease.roomId;
        changed = true;
      }
      if (!inv.period) {
        inv.period = (inv.billingMonth || todayISODate()).slice(0, 7);
        changed = true;
      }
      if (!inv.type) {
        if ((inv.electricityAmount || 0) > 0 && (inv.rentAmount || 0) <= 0) {
          inv.type = "electricity";
        } else if ((inv.otherAmount || 0) > 0 && (inv.rentAmount || 0) <= 0) {
          inv.type = "other";
        } else {
          inv.type = "rent";
        }
        changed = true;
      }
      if (inv.rateSnapshot === void 0) {
        inv.rateSnapshot = inv.rentAmount && inv.rentAmount > 0 ? inv.rentAmount : inv.amountDue;
        changed = true;
      }
    }
    if (!target.tenantCreditLedger) {
      target.tenantCreditLedger = [];
      changed = true;
    }
    const existingAddedPayIds = new Set(
      target.tenantCreditLedger.filter((e) => e.type === "added" && e.paymentId).map((e) => e.paymentId)
    );
    for (const pay of target.payments || []) {
      if (pay.status === "voided" || !pay.tenantId) continue;
      const cCents = toCents(pay.creditAmount || 0);
      if (cCents > 0 && !existingAddedPayIds.has(pay.id)) {
        target.tenantCreditLedger.push({
          id: crypto4.randomUUID(),
          tenantId: pay.tenantId,
          paymentId: pay.id,
          amount: fromCents(cCents),
          type: "added",
          billId: null,
          actorId: pay.recordedBy || null,
          notes: "Advance payment saved as credit",
          reversed: false,
          reversedAt: null,
          createdAt: pay.paidAt || (/* @__PURE__ */ new Date()).toISOString()
        });
        existingAddedPayIds.add(pay.id);
        changed = true;
      }
    }
    const ledgerSumByTenant = {};
    for (const entry of target.tenantCreditLedger) {
      if (entry.reversed) continue;
      const cents = toCents(entry.amount);
      if (entry.type === "added") {
        ledgerSumByTenant[entry.tenantId] = (ledgerSumByTenant[entry.tenantId] || 0) + cents;
      } else if (entry.type === "applied" || entry.type === "refunded") {
        ledgerSumByTenant[entry.tenantId] = (ledgerSumByTenant[entry.tenantId] || 0) - cents;
      }
    }
    if (!target.tenantCredits) target.tenantCredits = {};
    const allCreditTenantIds = /* @__PURE__ */ new Set([
      ...Object.keys(target.tenantCredits),
      ...Object.keys(ledgerSumByTenant)
    ]);
    for (const tId of allCreditTenantIds) {
      const derived = Math.max(0, ledgerSumByTenant[tId] || 0);
      if ((target.tenantCredits[tId] || 0) !== derived) {
        target.tenantCredits[tId] = derived;
        changed = true;
      }
    }
    return changed;
  }
  purgeStaleFutureTestDataInState(target) {
    let changed = false;
    const currentMonth = todayISODate().slice(0, 7);
    const activePaymentIds = new Set(
      (target.payments || []).filter((p) => p.status !== "voided").map((p) => p.id)
    );
    const paidInvoiceIds = /* @__PURE__ */ new Set();
    for (const a of target.paymentAllocations || []) {
      if (activePaymentIds.has(a.paymentId) && toCents(a.amount) > 0) {
        paidInvoiceIds.add(a.billId);
      }
    }
    for (const p of target.payments || []) {
      if (p.status !== "voided" && p.invoiceId && toCents(p.amount) > 0) {
        paidInvoiceIds.add(p.invoiceId);
      }
    }
    const beforeInvoices = (target.invoices || []).length;
    target.invoices = (target.invoices || []).filter((inv) => {
      const invType = inv.type || "rent";
      const invPeriod = inv.period || (inv.billingMonth || "").slice(0, 7);
      const isFutureRent = invType === "rent" && invPeriod > currentMonth;
      if (!isFutureRent) return true;
      if (paidInvoiceIds.has(inv.id)) return true;
      return false;
    });
    if ((target.invoices || []).length !== beforeInvoices) {
      changed = true;
    }
    if (!target.cleanedTestRentDataV1) {
      const beforeLogs = (target.rentRunLogs || []).length;
      target.rentRunLogs = (target.rentRunLogs || []).filter((log) => {
        if (log.triggeredBy === "manual" && (log.period === "2026-12" || log.period === "2027-01" || log.period > currentMonth)) {
          return false;
        }
        return true;
      });
      if ((target.rentRunLogs || []).length !== beforeLogs) {
        changed = true;
      }
      target.cleanedTestRentDataV1 = true;
      changed = true;
    } else {
      const beforeFutureLogs = (target.rentRunLogs || []).length;
      target.rentRunLogs = (target.rentRunLogs || []).filter((log) => log.period <= currentMonth);
      if ((target.rentRunLogs || []).length !== beforeFutureLogs) {
        changed = true;
      }
    }
    return changed;
  }
  syncOccupancyForLease(lease) {
    if (!this.state.occupancies) this.state.occupancies = [];
    const matching = this.state.occupancies.find((o) => o.leaseId === lease.id);
    if (lease.status === "active") {
      for (const o of this.state.occupancies) {
        if (o.tenantId === lease.tenantId && o.endDate === null && o.id !== matching?.id) {
          o.endDate = lease.startDate;
        }
      }
      if (matching) {
        matching.roomId = lease.roomId;
        matching.startDate = lease.startDate;
        matching.endDate = null;
      } else {
        this.state.occupancies.unshift({
          id: crypto4.randomUUID(),
          tenantId: lease.tenantId,
          roomId: lease.roomId,
          leaseId: lease.id,
          startDate: lease.startDate,
          endDate: null,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        });
      }
    } else if (lease.status === "ended") {
      const endDate = lease.moveOutDate || lease.endDate || todayISODate();
      if (matching) {
        matching.endDate = endDate;
      } else {
        this.state.occupancies.unshift({
          id: crypto4.randomUUID(),
          tenantId: lease.tenantId,
          roomId: lease.roomId,
          leaseId: lease.id,
          startDate: lease.startDate,
          endDate,
          createdAt: lease.createdAt || (/* @__PURE__ */ new Date()).toISOString()
        });
      }
    } else if (lease.status === "cancelled" && matching && matching.endDate === null) {
      matching.endDate = lease.startDate;
    }
  }
  persist(nextState = this.state) {
    fs3.mkdirSync(path3.dirname(this.dbFile), { recursive: true });
    const tmp = `${this.dbFile}.tmp`;
    fs3.writeFileSync(tmp, JSON.stringify(nextState, null, 2), "utf8");
    fs3.renameSync(tmp, this.dbFile);
  }
  // ---- Auth helpers ----
  getAuthorizedAdminEmail() {
    const envEmail = getAdminEmail();
    if (envEmail) return envEmail;
    const activeAdmin = this.state.profiles.find(
      (p) => p.role === "admin" && p.isActive !== false && Boolean((p.email || "").trim())
    );
    return (activeAdmin?.email || "").trim().toLowerCase();
  }
  isEmailReservedForAdmin(email) {
    const normalized = (email || "").trim().toLowerCase();
    if (!normalized) return false;
    if (isAuthorizedAdminEmail(normalized)) return true;
    const envEmail = getAdminEmail();
    if (envEmail) return false;
    const existingAdmin = this.getProfileByEmail(normalized, "admin");
    return Boolean(existingAdmin && existingAdmin.isActive !== false);
  }
  getAdminStatus() {
    const envPassSet = Boolean(getAdminPasscode());
    const envEmail = getAdminEmail();
    const adminProfile = envEmail ? this.state.profiles.find(
      (p) => p.role === "admin" && (p.email || "").trim().toLowerCase() === envEmail
    ) : this.state.profiles.find((p) => p.role === "admin" && p.isActive !== false);
    const hasHash = adminProfile ? Boolean(this.state.passwordHashes[adminProfile.id]) : false;
    const needsBootstrap = !envPassSet && !this.state.adminBootstrapped && !hasHash;
    return {
      needsBootstrap,
      envManaged: envPassSet,
      adminEmailConfigured: Boolean(envEmail),
      passcodeRequired: envPassSet
    };
  }
  bootstrapAdmin(email, fullName, password) {
    const status = this.getAdminStatus();
    if (!status.needsBootstrap) {
      throw new Error("Admin account is already configured.");
    }
    const configuredEmail = getAdminEmail();
    const normalizedEmail = email.trim().toLowerCase();
    if (configuredEmail && !safeCompareStrings(normalizedEmail, configuredEmail)) {
      throw new Error("Only the configured administrator email can claim admin access.");
    }
    const existingUser = this.getProfileByEmail(normalizedEmail, "user");
    if (existingUser) {
      throw new Error("This email is already registered as a regular user account.");
    }
    const pwErr = validateAdminPasswordStrength(password);
    if (pwErr) throw new Error(pwErr);
    const targetEmail = configuredEmail || normalizedEmail;
    let admin = this.state.profiles.find(
      (p) => p.role === "admin" && ((p.email || "").trim().toLowerCase() === targetEmail || p.id === "11111111-1111-4111-8111-111111111101")
    );
    if (!admin) {
      admin = {
        id: "11111111-1111-4111-8111-111111111101",
        fullName: fullName.trim(),
        email: targetEmail,
        phone: null,
        role: "admin",
        isActive: true,
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        lastLoginAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.state.profiles.push(admin);
    } else {
      admin.email = targetEmail;
      admin.fullName = fullName.trim();
      admin.isActive = true;
      admin.lastLoginAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    if (!this.state.userRoles) this.state.userRoles = {};
    this.state.userRoles[admin.id] = "admin";
    this.state.passwordHashes[admin.id] = hashPassword(password);
    this.state.adminBootstrapped = true;
    this.persist();
    return admin;
  }
  upsertAdminFromVerifiedOAuth(input) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const configuredEmail = getAdminEmail();
    if (configuredEmail && !safeCompareStrings(normalizedEmail, configuredEmail)) {
      throw new Error("This account does not have administrator privileges.");
    }
    const supabaseUid = input.supabaseUserId?.trim() || null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const supabaseUidMatch = supabaseUid ? this.getProfileBySupabaseUserId(supabaseUid) : void 0;
    let admin = (supabaseUidMatch?.role === "admin" ? supabaseUidMatch : void 0) || this.state.profiles.find(
      (p) => p.role === "admin" && ((p.email || "").trim().toLowerCase() === normalizedEmail || configuredEmail && p.id === "11111111-1111-4111-8111-111111111101")
    );
    if (admin && admin.isActive === false) {
      throw new Error("This administrator account is deactivated.");
    }
    if (!admin) {
      const hasPrimaryId = this.getProfileById("11111111-1111-4111-8111-111111111101");
      admin = {
        id: hasPrimaryId ? supabaseUid || crypto4.randomUUID() : "11111111-1111-4111-8111-111111111101",
        supabaseUserId: supabaseUid,
        fullName: input.fullName.trim() || `${getAppName()} Administrator`,
        email: normalizedEmail,
        phone: null,
        avatarUrl: input.avatarUrl || null,
        role: "admin",
        isActive: true,
        createdAt: now,
        lastLoginAt: now
      };
      this.state.profiles.push(admin);
    } else {
      admin.role = "admin";
      admin.email = normalizedEmail;
      admin.isActive = true;
      if (supabaseUid && !admin.supabaseUserId) {
        admin.supabaseUserId = supabaseUid;
      }
      if (input.avatarUrl && !admin.avatarUrl) {
        admin.avatarUrl = input.avatarUrl;
      }
      if (!admin.fullName || admin.fullName === `${getAppName()} Administrator`) {
        if (input.fullName.trim()) {
          admin.fullName = input.fullName.trim();
        }
      }
      admin.lastLoginAt = now;
    }
    if (!this.state.userRoles) this.state.userRoles = {};
    this.state.userRoles[admin.id] = "admin";
    this.persist();
    return admin;
  }
  normalizeNamePart(val) {
    return (val || "").trim().replace(/\s+/g, " ").toLowerCase();
  }
  splitFullName(fullName) {
    const parts = fullName.trim().replace(/\s+/g, " ").split(" ").filter(Boolean);
    if (parts.length <= 1) {
      return { firstName: parts[0] || "", lastName: "" };
    }
    return {
      firstName: parts.slice(0, -1).join(" "),
      lastName: parts[parts.length - 1]
    };
  }
  findUnclaimedManualProfileByName(firstName, lastName) {
    const normFirst = this.normalizeNamePart(firstName);
    const normLast = this.normalizeNamePart(lastName);
    const normCombined = this.normalizeNamePart(`${firstName} ${lastName}`);
    if (!normFirst) return void 0;
    return this.state.profiles.find((p) => {
      if (p.role !== "user" || p.isActive === false || p.isManualPendingClaim !== true) {
        return false;
      }
      const pFirst = this.normalizeNamePart(p.firstName);
      const pLast = this.normalizeNamePart(p.lastName);
      if (pFirst && pLast && normFirst === pFirst && normLast === pLast) {
        return true;
      }
      return normCombined.length > 0 && this.normalizeNamePart(p.fullName) === normCombined;
    });
  }
  normalizePreRegCode(raw) {
    const trimmed = (raw || "").trim().toUpperCase();
    if (/^[A-Z0-9]{2,8}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(trimmed)) {
      return trimmed;
    }
    const cleaned = trimmed.replace(/[^A-Z0-9]/g, "");
    const prefix = getPreRegCodePrefix();
    if (cleaned.startsWith(prefix) && cleaned.length === prefix.length + 8) {
      return `${prefix}-${cleaned.slice(prefix.length, prefix.length + 4)}-${cleaned.slice(prefix.length + 4)}`;
    }
    return trimmed;
  }
  generateUniquePreRegCode() {
    const prefix = getPreRegCodePrefix();
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const existing = new Set(
      this.state.profiles.map((p) => p.preRegCode).filter((c) => Boolean(c))
    );
    for (let attempt = 0; attempt < 32; attempt++) {
      const bytes = crypto4.randomBytes(8);
      let body = "";
      for (let i = 0; i < 8; i++) body += alphabet[bytes[i] % alphabet.length];
      const code = `${prefix}-${body.slice(0, 4)}-${body.slice(4, 8)}`;
      if (!existing.has(code)) return code;
    }
    return `${prefix}-${crypto4.randomBytes(2).toString("hex").toUpperCase()}-${crypto4.randomBytes(2).toString("hex").toUpperCase()}`;
  }
  findUnclaimedProfileByPreRegCode(code) {
    const normalized = this.normalizePreRegCode(code);
    if (!/^[A-Z0-9]{2,8}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(normalized)) return void 0;
    return this.state.profiles.find(
      (p) => p.role === "user" && p.isActive !== false && p.isManualPendingClaim === true && typeof p.preRegCode === "string" && safeCompareStrings(p.preRegCode.toUpperCase(), normalized)
    );
  }
  getProfileByEmail(email, role) {
    const normalized = email.trim().toLowerCase();
    if (!normalized) return void 0;
    return this.state.profiles.find(
      (p) => (p.email || "").toLowerCase() === normalized && (!role || p.role === role)
    );
  }
  getProfileById(id) {
    return this.state.profiles.find((p) => p.id === id);
  }
  isProfileActive(id) {
    const profile = this.getProfileById(id);
    if (!profile) {
      return id === "11111111-1111-4111-8111-111111111101";
    }
    return profile.isActive !== false;
  }
  getPasswordHash(profileId) {
    return this.state.passwordHashes[profileId];
  }
  getTokenVersion(profileId) {
    return this.state.tokenVersions?.[profileId] ?? 0;
  }
  bumpTokenVersion(profileId) {
    if (!this.state.tokenVersions) this.state.tokenVersions = {};
    const next = (this.state.tokenVersions[profileId] ?? 0) + 1;
    this.state.tokenVersions[profileId] = next;
    this.persist();
    return next;
  }
  recordLoginSuccess(profileId) {
    const profile = this.getProfileById(profileId);
    if (profile) {
      profile.lastLoginAt = (/* @__PURE__ */ new Date()).toISOString();
      this.persist();
    }
  }
  changePassword(profileId, currentPassword, newPassword) {
    const profile = this.getProfileById(profileId);
    if (!profile) throw new Error("Account not found.");
    if (profile.role === "admin") {
      if (!this.isEmailReservedForAdmin(profile.email)) {
        throw new Error("Unauthorized administrator account.");
      }
      if (getAdminPasscode()) {
        throw new Error("Admin password is managed by server environment secrets.");
      }
      const adminPwErr = validateAdminPasswordStrength(newPassword);
      if (adminPwErr) throw new Error(adminPwErr);
    } else {
      const pwErr = validatePasswordStrength(newPassword);
      if (pwErr) throw new Error(pwErr);
    }
    const existingHash = this.state.passwordHashes[profileId];
    if (existingHash) {
      if (!currentPassword || !verifyPassword(currentPassword, existingHash)) {
        throw new Error("Current password is incorrect.");
      }
    }
    this.state.passwordHashes[profileId] = hashPassword(newPassword);
    if (!this.state.tokenVersions) this.state.tokenVersions = {};
    const nextVersion = (this.state.tokenVersions[profileId] ?? 0) + 1;
    this.state.tokenVersions[profileId] = nextVersion;
    this.persist();
    return nextVersion;
  }
  updateAdminProfile(profileId, input) {
    const profile = this.getProfileById(profileId);
    if (!profile || profile.role !== "admin") {
      throw new Error("Administrator profile not found.");
    }
    if (getAdminPasscode()) {
      throw new Error("Admin account email and password are managed by server environment secrets.");
    }
    if (input.email) {
      const normalized = input.email.trim().toLowerCase();
      const configuredAdmin = getAdminEmail();
      if (configuredAdmin && normalized !== configuredAdmin) {
        throw new Error("Administrator email is locked to the authorized owner account.");
      }
      if (!configuredAdmin) {
        profile.email = normalized;
      }
    }
    if (input.fullName) {
      profile.fullName = input.fullName.trim();
    }
    this.persist();
    return profile;
  }
  // ---- Settings & Password Reset ----
  getSettings() {
    if (!this.state.settings) {
      this.state.settings = createDefaultSettings((/* @__PURE__ */ new Date()).toISOString());
      this.persist();
    }
    return { ...this.state.settings };
  }
  updateSettings(patch) {
    const current = this.getSettings();
    const next = {
      businessName: patch.businessName !== void 0 ? patch.businessName.trim() : current.businessName,
      address: patch.address !== void 0 ? patch.address.trim() : current.address,
      contactNumber: patch.contactNumber !== void 0 ? patch.contactNumber.trim() : current.contactNumber,
      email: patch.email !== void 0 ? patch.email.trim().toLowerCase() : current.email,
      paymentInstructions: patch.paymentInstructions !== void 0 ? patch.paymentInstructions.trim() : current.paymentInstructions,
      dueDay: patch.dueDay !== void 0 ? Math.max(1, Math.min(28, Math.round(patch.dueDay))) : current.dueDay,
      houseRules: patch.houseRules !== void 0 ? patch.houseRules.trim() : current.houseRules,
      heroPhotoUrl: patch.heroPhotoUrl !== void 0 ? patch.heroPhotoUrl && patch.heroPhotoUrl.trim() ? patch.heroPhotoUrl.trim() : null : current.heroPhotoUrl ?? null,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.settings = next;
    this.persist();
    broadcastPublicUpdate("settings_updated", { ts: Date.now() });
    return { ...next };
  }
  requestPasswordReset(email, originBase) {
    const profile = this.getProfileByEmail(email, "user");
    if (!profile || profile.isActive === false) {
      return null;
    }
    if (!this.state.passwordResetTokens) this.state.passwordResetTokens = [];
    const now = Date.now();
    this.state.passwordResetTokens = this.state.passwordResetTokens.filter(
      (t) => t.profileId !== profile.id && t.expiresAt > now && !t.usedAt
    );
    const rawToken = crypto4.randomBytes(32).toString("hex");
    const tokenHash = hashResetToken(rawToken);
    this.state.passwordResetTokens.unshift({
      id: crypto4.randomUUID(),
      profileId: profile.id,
      tokenHash,
      expiresAt: now + 30 * 60 * 1e3,
      usedAt: null
    });
    this.persist();
    const cleanBase = originBase.replace(/\/$/, "");
    const resetUrl = `${cleanBase}/?resetToken=${encodeURIComponent(rawToken)}`;
    return {
      resetUrl,
      email: profile.email,
      businessName: this.getSettings().businessName
    };
  }
  logOutboxEntry(entry) {
    this.state.emailOutbox.unshift({
      id: crypto4.randomUUID(),
      ...entry,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    this.persist();
  }
  resetPasswordWithToken(rawToken, newPassword) {
    if (!rawToken || rawToken.length < 16) {
      throw new Error("This password reset link is invalid or has expired.");
    }
    const pwErr = validatePasswordStrength(newPassword);
    if (pwErr) throw new Error(pwErr);
    const tokenHash = hashResetToken(rawToken);
    const now = Date.now();
    const entry = (this.state.passwordResetTokens || []).find(
      (t) => t.tokenHash === tokenHash && !t.usedAt && t.expiresAt > now
    );
    if (!entry) {
      throw new Error("This password reset link is invalid or has expired.");
    }
    const profile = this.getProfileById(entry.profileId);
    if (!profile || profile.isActive === false || profile.role === "admin") {
      throw new Error("Account is unavailable.");
    }
    this.state.passwordHashes[profile.id] = hashPassword(newPassword);
    entry.usedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (!this.state.tokenVersions) this.state.tokenVersions = {};
    this.state.tokenVersions[profile.id] = (this.state.tokenVersions[profile.id] ?? 0) + 1;
    this.persist();
  }
  registerTenantAccount(input) {
    if (!input.acceptedAgreement) {
      throw new Error("Please accept the Terms and Conditions.");
    }
    const cleanFirst = (input.firstName || "").trim();
    const cleanLast = (input.lastName || "").trim();
    const cleanName = (cleanFirst && cleanLast ? `${cleanFirst} ${cleanLast}` : input.fullName).trim();
    if (!cleanName || !FULL_NAME_REGEX.test(cleanName)) {
      throw new Error("Enter your full name.");
    }
    if (input.phone && input.phone.trim() && !PH_MOBILE_REGEX.test(input.phone.trim())) {
      throw new Error("Enter a number like 09XXXXXXXXX.");
    }
    const normalizedEmail = input.email.trim().toLowerCase();
    if (this.isEmailReservedForAdmin(normalizedEmail)) {
      throw new Error("This email belongs to the dormitory owner/admin and cannot be registered as a renter account.");
    }
    const pwErr = validatePasswordStrength(input.password);
    if (pwErr) throw new Error(pwErr);
    const split = this.splitFullName(cleanName);
    const finalFirst = cleanFirst || split.firstName;
    const finalLast = cleanLast || split.lastName;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (input.registrationType === "pre_registered" || input.preRegCode && input.preRegCode.trim()) {
      const codeInput = (input.preRegCode || "").trim();
      const matched = this.findUnclaimedProfileByPreRegCode(codeInput);
      if (!matched) {
        throw new Error(
          `Invalid or already claimed pre-registration code. Check the ${getPreRegCodePrefix()}-XXXX-XXXX code from your dormitory admin.`
        );
      }
      const collision = this.getProfileByEmail(normalizedEmail, "user");
      if (collision && collision.id !== matched.id) {
        throw new Error("An account with this email already exists.");
      }
      matched.firstName = finalFirst;
      matched.lastName = finalLast;
      matched.fullName = cleanName;
      matched.email = normalizedEmail;
      if (input.phone?.trim()) matched.phone = input.phone.trim();
      matched.isManualPendingClaim = false;
      matched.preRegCode = null;
      matched.acceptedTermsAt = matched.acceptedTermsAt || now;
      matched.lastLoginAt = now;
      this.state.passwordHashes[matched.id] = hashPassword(input.password);
      this.persist();
      return matched;
    }
    const existingByEmail = this.getProfileByEmail(normalizedEmail, "user");
    if (existingByEmail) {
      if (input.registrationType !== "new" && existingByEmail.isActive !== false && existingByEmail.isManualPendingClaim === true && !this.state.passwordHashes[existingByEmail.id]) {
        existingByEmail.firstName = finalFirst;
        existingByEmail.lastName = finalLast;
        existingByEmail.fullName = cleanName;
        if (input.phone?.trim()) existingByEmail.phone = input.phone.trim();
        existingByEmail.isManualPendingClaim = false;
        existingByEmail.preRegCode = null;
        existingByEmail.acceptedTermsAt = existingByEmail.acceptedTermsAt || now;
        existingByEmail.lastLoginAt = now;
        this.state.passwordHashes[existingByEmail.id] = hashPassword(input.password);
        this.persist();
        return existingByEmail;
      }
      throw new Error("An account with this email already exists.");
    }
    if (input.registrationType !== "new") {
      const matchedManual = finalFirst && finalLast ? this.findUnclaimedManualProfileByName(finalFirst, finalLast) : void 0;
      if (matchedManual) {
        matchedManual.firstName = finalFirst;
        matchedManual.lastName = finalLast;
        matchedManual.fullName = cleanName;
        matchedManual.email = normalizedEmail;
        if (input.phone?.trim()) matchedManual.phone = input.phone.trim();
        matchedManual.isManualPendingClaim = false;
        matchedManual.preRegCode = null;
        matchedManual.acceptedTermsAt = matchedManual.acceptedTermsAt || now;
        matchedManual.lastLoginAt = now;
        this.state.passwordHashes[matchedManual.id] = hashPassword(input.password);
        this.persist();
        return matchedManual;
      }
    }
    const profile = {
      id: crypto4.randomUUID(),
      firstName: finalFirst,
      lastName: finalLast,
      fullName: cleanName,
      email: normalizedEmail,
      phone: input.phone?.trim() || null,
      birthdate: null,
      address: null,
      role: "user",
      isActive: true,
      isManualPendingClaim: false,
      preRegCode: null,
      acceptedTermsAt: now,
      createdAt: now,
      lastLoginAt: now
    };
    this.state.profiles.push(profile);
    this.state.passwordHashes[profile.id] = hashPassword(input.password);
    this.persist();
    return profile;
  }
  claimManualTenantByName(input) {
    if (!input.acceptedAgreement) {
      throw new Error("Please accept the Terms and Conditions.");
    }
    const cleanFirst = input.firstName.trim();
    const cleanLast = input.lastName.trim();
    const fullName = `${cleanFirst} ${cleanLast}`.trim();
    if (!cleanFirst || !cleanLast || !FULL_NAME_REGEX.test(fullName)) {
      throw new Error("Enter your first name and last name.");
    }
    if (input.phone && input.phone.trim() && !PH_MOBILE_REGEX.test(input.phone.trim())) {
      throw new Error("Enter a number like 09XXXXXXXXX.");
    }
    const pwErr = validatePasswordStrength(input.password);
    if (pwErr) throw new Error(pwErr);
    const matched = this.findUnclaimedManualProfileByName(cleanFirst, cleanLast);
    if (!matched) {
      throw new Error(
        "No pending resident record matched that name. Check with the dormitory admin or log in with email."
      );
    }
    const normalizedEmail = input.email.trim().toLowerCase();
    if (this.isEmailReservedForAdmin(normalizedEmail)) {
      throw new Error("This email belongs to the dormitory owner/admin and cannot be used for a renter account.");
    }
    const emailOwner = this.getProfileByEmail(normalizedEmail, "user");
    if (emailOwner && emailOwner.id !== matched.id) {
      throw new Error("An account with this email already exists.");
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    matched.firstName = cleanFirst;
    matched.lastName = cleanLast;
    matched.fullName = fullName;
    matched.email = normalizedEmail;
    if (input.phone?.trim()) matched.phone = input.phone.trim();
    matched.isManualPendingClaim = false;
    matched.preRegCode = null;
    matched.acceptedTermsAt = matched.acceptedTermsAt || now;
    matched.lastLoginAt = now;
    this.state.passwordHashes[matched.id] = hashPassword(input.password);
    this.persist();
    return matched;
  }
  getProfileBySupabaseUserId(supabaseUserId) {
    const trimmed = supabaseUserId.trim();
    if (!trimmed) return void 0;
    return this.state.profiles.find(
      (p) => p.id === trimmed || p.supabaseUserId === trimmed
    );
  }
  upsertTenantFromVerifiedOAuth(input) {
    const normalized = input.email.trim().toLowerCase();
    const supabaseUid = input.supabaseUserId?.trim() || null;
    if (this.isEmailReservedForAdmin(normalized)) {
      throw new Error("Owner/admin accounts must sign in through the Admin Login page.");
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const cleanFirst = (input.firstName || "").trim();
    const cleanLast = (input.lastName || "").trim();
    const cleanPhone = (input.phone || "").trim();
    if (input.registrationType === "pre_registered" || input.preRegCode && input.preRegCode.trim()) {
      const matched = this.findUnclaimedProfileByPreRegCode(input.preRegCode || "");
      if (!matched) {
        throw new Error(
          `Invalid or already claimed pre-registration code. Check the ${getPreRegCodePrefix()}-XXXX-XXXX code from your dormitory admin.`
        );
      }
      const collisionByEmail = this.getProfileByEmail(normalized, "user");
      const collisionByUid = supabaseUid ? this.getProfileBySupabaseUserId(supabaseUid) : void 0;
      if (collisionByEmail && collisionByEmail.id !== matched.id || collisionByUid && collisionByUid.id !== matched.id) {
        throw new Error("This Google account is already linked to another profile.");
      }
      matched.email = normalized;
      if (cleanFirst && !matched.firstName) matched.firstName = cleanFirst;
      if (cleanLast && !matched.lastName) matched.lastName = cleanLast;
      if (cleanPhone && !matched.phone) matched.phone = cleanPhone;
      if (supabaseUid && !matched.supabaseUserId) {
        matched.supabaseUserId = supabaseUid;
      }
      if (input.avatarUrl && !matched.avatarUrl) {
        matched.avatarUrl = input.avatarUrl;
      }
      matched.isManualPendingClaim = false;
      matched.preRegCode = null;
      matched.acceptedTermsAt = matched.acceptedTermsAt || now;
      matched.lastLoginAt = now;
      this.persist();
      return matched;
    }
    const uidMatch = supabaseUid ? this.getProfileBySupabaseUserId(supabaseUid) : void 0;
    const existing = (uidMatch && uidMatch.role === "user" ? uidMatch : void 0) || this.getProfileByEmail(normalized, "user");
    if (existing) {
      if (existing.isActive === false) {
        throw new Error("Your account is pending approval or has been deactivated. Please contact the dormitory administrator.");
      }
      if (supabaseUid && !existing.supabaseUserId) {
        existing.supabaseUserId = supabaseUid;
      }
      if (!existing.email && normalized) {
        existing.email = normalized;
      }
      if (cleanFirst && !existing.firstName) existing.firstName = cleanFirst;
      if (cleanLast && !existing.lastName) existing.lastName = cleanLast;
      if (cleanPhone && !existing.phone) existing.phone = cleanPhone;
      if (existing.isManualPendingClaim) {
        existing.isManualPendingClaim = false;
        existing.preRegCode = null;
      }
      if (!existing.acceptedTermsAt) {
        existing.acceptedTermsAt = now;
      }
      if (input.avatarUrl && !existing.avatarUrl) {
        existing.avatarUrl = input.avatarUrl;
      }
      existing.lastLoginAt = now;
      this.persist();
      return existing;
    }
    const cleanName = (cleanFirst && cleanLast ? `${cleanFirst} ${cleanLast}` : input.fullName).trim() || normalized.split("@")[0];
    const split = this.splitFullName(cleanName);
    const finalFirst = cleanFirst || split.firstName;
    const finalLast = cleanLast || split.lastName;
    if (input.registrationType !== "new") {
      const matchedManual = finalFirst && finalLast ? this.findUnclaimedManualProfileByName(finalFirst, finalLast) : void 0;
      if (matchedManual) {
        matchedManual.email = normalized;
        if (cleanFirst && !matchedManual.firstName) matchedManual.firstName = cleanFirst;
        if (cleanLast && !matchedManual.lastName) matchedManual.lastName = cleanLast;
        if (cleanPhone && !matchedManual.phone) matchedManual.phone = cleanPhone;
        if (supabaseUid && !matchedManual.supabaseUserId) {
          matchedManual.supabaseUserId = supabaseUid;
        }
        if (input.avatarUrl && !matchedManual.avatarUrl) {
          matchedManual.avatarUrl = input.avatarUrl;
        }
        matchedManual.isManualPendingClaim = false;
        matchedManual.preRegCode = null;
        matchedManual.acceptedTermsAt = matchedManual.acceptedTermsAt || now;
        matchedManual.lastLoginAt = now;
        this.persist();
        return matchedManual;
      }
    }
    const profileId = supabaseUid && !this.getProfileById(supabaseUid) ? supabaseUid : crypto4.randomUUID();
    const profile = {
      id: profileId,
      supabaseUserId: supabaseUid,
      firstName: finalFirst,
      lastName: finalLast,
      fullName: cleanName,
      email: normalized,
      phone: cleanPhone || null,
      avatarUrl: input.avatarUrl || null,
      birthdate: null,
      address: null,
      role: "user",
      isActive: true,
      isManualPendingClaim: false,
      preRegCode: null,
      acceptedTermsAt: now,
      createdAt: now,
      lastLoginAt: now
    };
    this.state.profiles.push(profile);
    this.persist();
    return profile;
  }
  ensureTestUserAccount(input) {
    const normalized = input.email.trim().toLowerCase();
    if (!normalized) return null;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const existing = this.getProfileByEmail(normalized, "user");
    if (existing) {
      let changed = false;
      if (existing.isActive === false) {
        existing.isActive = true;
        changed = true;
      }
      if (!existing.acceptedTermsAt) {
        existing.acceptedTermsAt = now;
        changed = true;
      }
      const currentHash = this.state.passwordHashes[existing.id];
      if (!currentHash || !verifyPassword(input.password, currentHash)) {
        this.state.passwordHashes[existing.id] = hashPassword(input.password);
        changed = true;
      }
      if (changed) this.persist();
      return existing;
    }
    const cleanName = (input.fullName || "Test User").trim();
    const split = this.splitFullName(cleanName);
    const defaultTestId = "22222222-2222-4222-8222-222222222202";
    const profile = {
      id: this.getProfileById(defaultTestId) ? crypto4.randomUUID() : defaultTestId,
      firstName: split.firstName || cleanName,
      lastName: split.lastName || "",
      fullName: cleanName,
      email: normalized,
      phone: null,
      avatarUrl: null,
      birthdate: null,
      address: null,
      role: "user",
      isActive: true,
      isManualPendingClaim: false,
      preRegCode: null,
      acceptedTermsAt: now,
      createdAt: now
    };
    this.state.profiles.push(profile);
    if (!this.state.userRoles) this.state.userRoles = {};
    this.state.userRoles[profile.id] = "user";
    this.state.passwordHashes[profile.id] = hashPassword(input.password);
    this.persist();
    return profile;
  }
  updateTenantAvatar(profileId, avatarUrl) {
    const profile = this.getProfileById(profileId);
    if (!profile) throw new Error("Profile not found.");
    profile.avatarUrl = avatarUrl;
    this.persist();
    return profile;
  }
  updateTenantEmail(profileId, newEmail, currentPassword) {
    const profile = this.getProfileById(profileId);
    if (!profile || profile.role !== "user") throw new Error("Account not found.");
    const existingHash = this.state.passwordHashes[profileId];
    if (existingHash) {
      if (!currentPassword || !verifyPassword(currentPassword, existingHash)) {
        throw new Error("Current password is incorrect.");
      }
    }
    const normalized = newEmail.trim().toLowerCase();
    if (!normalized || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
      throw new Error("Enter a valid, unused email address.");
    }
    if (this.isEmailReservedForAdmin(normalized)) {
      throw new Error("This email address is reserved for dormitory administration.");
    }
    const collision = this.state.profiles.find(
      (p) => p.id !== profileId && p.email.toLowerCase() === normalized
    );
    if (collision) {
      throw new Error("Enter a valid, unused email address.");
    }
    profile.email = normalized;
    this.persist();
    return profile;
  }
  getTenantByProfileId(profileId) {
    return this.state.tenants.find((t) => t.profileId === profileId);
  }
  upsertTenantOnboarding(profileId, input) {
    const profile = this.getProfileById(profileId);
    if (!profile) throw new Error("Profile not found.");
    const nextFullName = (input.fullName ?? profile.fullName ?? "").trim();
    if (!nextFullName || !FULL_NAME_REGEX.test(nextFullName)) {
      throw new Error("Enter your full name.");
    }
    const nextPhone = (input.phone !== void 0 ? input.phone : profile.phone || "").trim();
    if (!PH_MOBILE_REGEX.test(nextPhone)) {
      throw new Error("Enter a number like 09XXXXXXXXX.");
    }
    const nextBirthdate = (input.birthdate !== void 0 ? input.birthdate : profile.birthdate || "")?.trim() || null;
    if (!nextBirthdate || !/^\d{4}-\d{2}-\d{2}$/.test(nextBirthdate) || nextBirthdate >= todayISODate()) {
      throw new Error("Enter a valid birthdate in the past.");
    }
    const nextAddress = (input.address !== void 0 ? input.address : profile.address || "")?.trim() || null;
    if (!nextAddress || nextAddress.length < 5) {
      throw new Error("Enter your home address (barangay, city or municipality, province).");
    }
    const emergencyName = input.emergencyContactName.trim();
    if (emergencyName.length < 2) {
      throw new Error("Emergency contact name is required.");
    }
    if (emergencyName.toLowerCase() === nextFullName.toLowerCase()) {
      throw new Error("Emergency contact name cannot be your own name.");
    }
    const emergencyRelationship = (input.emergencyRelationship ?? "").trim();
    if (emergencyRelationship.length < 2) {
      throw new Error("Emergency contact relationship is required.");
    }
    const emergencyPhone = input.emergencyContactPhone.trim();
    if (!PH_MOBILE_REGEX.test(emergencyPhone)) {
      throw new Error("Emergency contact number must be 11 digits starting with 09.");
    }
    if (emergencyPhone === nextPhone) {
      throw new Error("Emergency contact number must be different from your own mobile number.");
    }
    const minor = isUnder18PH(nextBirthdate);
    const guardianName = input.guardianName?.trim() || null;
    const guardianMobile = input.guardianMobile?.trim() || null;
    if (minor) {
      if (!guardianName || guardianName.length < 2) {
        throw new Error("Parent or guardian name is required for applicants under 18.");
      }
      if (!guardianMobile || !PH_MOBILE_REGEX.test(guardianMobile)) {
        throw new Error("Parent or guardian mobile number (09XXXXXXXXX) is required for applicants under 18.");
      }
    } else if (guardianMobile && !PH_MOBILE_REGEX.test(guardianMobile)) {
      throw new Error("Parent or guardian mobile number must be 11 digits starting with 09.");
    }
    const nextSplit = this.splitFullName(nextFullName);
    profile.firstName = nextSplit.firstName;
    profile.lastName = nextSplit.lastName;
    profile.fullName = nextFullName;
    profile.phone = nextPhone;
    profile.birthdate = nextBirthdate;
    profile.address = nextAddress;
    if (input.avatarUrl !== void 0) profile.avatarUrl = input.avatarUrl;
    let tenant = this.getTenantByProfileId(profileId);
    if (!tenant) {
      tenant = {
        id: crypto4.randomUUID(),
        profileId,
        schoolOrWorkplace: input.schoolOrWorkplace?.trim() || null,
        emergencyContactName: emergencyName,
        emergencyRelationship,
        emergencyContactPhone: emergencyPhone,
        guardianName,
        guardianMobile,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.state.tenants.push(tenant);
    } else {
      tenant.schoolOrWorkplace = input.schoolOrWorkplace?.trim() || null;
      tenant.emergencyContactName = emergencyName;
      tenant.emergencyRelationship = emergencyRelationship;
      tenant.emergencyContactPhone = emergencyPhone;
      tenant.guardianName = guardianName;
      tenant.guardianMobile = guardianMobile;
    }
    this.persist();
    return { profile, tenant };
  }
  // ---- Room Applications ----
  listApplications(userIdFilter) {
    const items = this.state.applications || [];
    const profileMap = new Map(this.state.profiles.map((p) => [p.id, p]));
    const rooms = this.listRooms(true);
    const roomMap = new Map(rooms.map((r) => [r.id, r]));
    const dormMap = new Map((this.state.dormitelles || []).map((d) => [d.id, d]));
    return items.filter((a) => !userIdFilter || a.userId === userIdFilter).map((a) => {
      const profile = profileMap.get(a.userId);
      const room = roomMap.get(a.roomId);
      const dorm = (a.propertyId ? dormMap.get(a.propertyId) : void 0) || (room?.dormitelleId ? dormMap.get(room.dormitelleId) : void 0);
      return {
        ...a,
        propertyId: a.propertyId || room?.dormitelleId || null,
        propertyName: dorm?.name || room?.buildingName || null,
        listingType: dorm?.listingType || room?.listingType || "dormitory",
        applicantName: profile?.fullName || a.applicantName || "Applicant",
        applicantEmail: profile?.email || a.applicantEmail || "",
        applicantPhone: profile?.phone ?? a.applicantPhone ?? null,
        roomNumber: room?.roomNumber || a.roomNumber || "Room",
        roomTitle: room?.title || a.roomTitle || "Dormitory Room",
        monthlyRate: room?.monthlyRate ?? a.monthlyRate,
        bedsFree: room?.bedsFree ?? 0
      };
    });
  }
  validateUserProfileCompleteForApplication(profile) {
    if (!profile.fullName || !FULL_NAME_REGEX.test(profile.fullName.trim())) {
      throw new Error("Complete your full name in Profile before applying.");
    }
    if (!profile.phone || !PH_MOBILE_REGEX.test(profile.phone.trim())) {
      throw new Error("Complete your 11-digit mobile number in Profile before applying.");
    }
    if (!profile.birthdate || profile.birthdate >= todayISODate()) {
      throw new Error("Complete your birthdate in Profile before applying.");
    }
    if (!profile.address || profile.address.trim().length < 5) {
      throw new Error("Complete your home address in Profile before applying.");
    }
    const tenant = this.getTenantByProfileId(profile.id);
    if (!tenant || !tenant.emergencyContactName || !tenant.emergencyRelationship || !PH_MOBILE_REGEX.test(tenant.emergencyContactPhone || "")) {
      throw new Error("Complete your emergency contact details in Profile before applying.");
    }
    if (isUnder18PH(profile.birthdate)) {
      if (!tenant.guardianName || !PH_MOBILE_REGEX.test(tenant.guardianMobile || "")) {
        throw new Error("Parent or guardian name and number are required in Profile for applicants under 18.");
      }
    }
    return tenant;
  }
  createApplication(userId, roomId, input) {
    const profile = this.getProfileById(userId);
    if (!profile || profile.role !== "user" || profile.isActive === false) {
      throw new Error("Account unavailable.");
    }
    const tenant = this.validateUserProfileCompleteForApplication(profile);
    const hasActiveStay = this.state.leases.some(
      (l) => l.tenantId === tenant.id && l.status === "active"
    );
    if (hasActiveStay) {
      throw new Error("You already have an active room stay.");
    }
    if (!this.state.applications) this.state.applications = [];
    const existingPending = this.state.applications.find(
      (a) => a.userId === userId && a.status === "pending"
    );
    if (existingPending) {
      throw new Error("Cancel your pending application before submitting another.");
    }
    const cleanPropertyId = input?.propertyId?.trim() || null;
    const cleanRoomId = roomId?.trim() || null;
    let resolvedRoomId = cleanRoomId;
    let resolvedPropertyId = cleanPropertyId;
    if (cleanPropertyId) {
      const listing = (this.state.dormitelles || []).find((d) => d.id === cleanPropertyId);
      if (!listing || listing.status === "archived") {
        throw new Error("Selected listing was not found.");
      }
      const listingType = listing.listingType === "unit" ? "unit" : "dormitory";
      if (listingType === "dormitory") {
        if (!cleanRoomId) {
          throw new Error("Choose a room inside this dormitory first. You cannot apply to a dormitory directly.");
        }
        const roomInDorm = this.getRoomById(cleanRoomId);
        if (!roomInDorm || roomInDorm.dormitelleId !== listing.id) {
          throw new Error("Selected room does not belong to this dormitory.");
        }
      } else {
        const unitRoom = (listing.unitRoomId ? this.getRoomById(listing.unitRoomId) : void 0) || this.listRooms(true).find((r) => r.dormitelleId === listing.id);
        if (!unitRoom) {
          throw new Error("Selected unit is not ready for applications.");
        }
        if (cleanRoomId && cleanRoomId !== unitRoom.id) {
          throw new Error("Standalone units do not have separate sub-rooms.");
        }
        resolvedRoomId = unitRoom.id;
      }
    }
    if (!resolvedRoomId) {
      throw new Error("Choose a room before submitting your application.");
    }
    const room = this.getRoomById(resolvedRoomId);
    if (!room || room.status === "closed" || room.isActive === false) {
      throw new Error("Selected room was not found.");
    }
    if (room.dormitelleId) {
      const parentDorm = (this.state.dormitelles || []).find((d) => d.id === room.dormitelleId);
      if (parentDorm?.status === "archived") {
        throw new Error("Selected listing is archived and cannot accept applications.");
      }
      resolvedPropertyId = resolvedPropertyId || room.dormitelleId;
    }
    if (room.status === "maintenance") {
      throw new Error(`Room ${room.roomNumber} is currently under maintenance. Choose another room.`);
    }
    if ((room.bedsFree ?? 0) <= 0) {
      throw new Error("This room is full. Choose another room.");
    }
    const application = {
      id: crypto4.randomUUID(),
      userId,
      propertyId: resolvedPropertyId,
      roomId: room.id,
      status: "pending",
      preferredMoveInDate: input?.preferredMoveInDate?.trim() || null,
      notes: input?.notes?.trim() || null,
      reason: null,
      reviewedBy: null,
      reviewedAt: null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.applications.unshift(application);
    const notif = {
      id: crypto4.randomUUID(),
      type: "application",
      title: `New Application \xB7 ${room.isUnitRoom ? room.title : room.roomNumber}`,
      body: `${profile.fullName} applied for ${room.isUnitRoom ? room.title : `${room.roomNumber} (${room.title})`}.`,
      referenceId: application.id,
      isRead: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.notifications.unshift(notif);
    this.persist();
    broadcastNotification("notification", notif);
    broadcastPublicUpdate("rooms_updated", { action: "application_created", roomId: room.id, ts: Date.now() });
    return this.listApplications().find((a) => a.id === application.id);
  }
  cancelApplication(applicationId, userId) {
    if (!this.state.applications) this.state.applications = [];
    const appItem = this.state.applications.find((a) => a.id === applicationId);
    if (!appItem) throw new Error("Application not found.");
    if (appItem.userId !== userId) throw new Error("Not authorized to cancel this application.");
    if (appItem.status !== "pending") {
      throw new Error("Only pending applications can be cancelled.");
    }
    appItem.status = "cancelled";
    appItem.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "application_cancelled", roomId: appItem.roomId, ts: Date.now() });
    return this.listApplications().find((a) => a.id === applicationId);
  }
  approveApplication(applicationId, adminId, input) {
    if (!this.state.applications) this.state.applications = [];
    const appItem = this.state.applications.find((a) => a.id === applicationId);
    if (!appItem) throw new Error("Application not found.");
    if (appItem.status !== "pending") {
      throw new Error(`This application was already ${appItem.status}.`);
    }
    const profile = this.getProfileById(appItem.userId);
    if (!profile || profile.isActive === false) {
      throw new Error("Applicant account is unavailable.");
    }
    const tenant = this.validateUserProfileCompleteForApplication(profile);
    const existingActiveLease = this.state.leases.find(
      (l) => l.tenantId === tenant.id && l.status === "active"
    );
    if (existingActiveLease) {
      throw new Error("This applicant already has an active room stay.");
    }
    const room = this.getRoomById(appItem.roomId);
    if (!room || room.status !== "operational") {
      throw new Error("Room is not available for move-in.");
    }
    if ((room.bedsFree ?? 0) <= 0) {
      throw new Error(`Room ${room.roomNumber} has no free beds left.`);
    }
    const moveInDate = input.moveInDate;
    const endDate = input.endDate && input.endDate > moveInDate ? input.endDate : addDaysISO(moveInDate, 365);
    const lease = this.createLease({
      tenantId: tenant.id,
      roomId: room.id,
      startDate: moveInDate,
      endDate,
      monthlyRent: room.monthlyRate,
      securityDeposit: room.securityDeposit,
      status: "active",
      updatedBy: adminId
    });
    appItem.status = "approved";
    appItem.reviewedBy = adminId;
    appItem.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.persist();
    return {
      application: this.listApplications().find((a) => a.id === applicationId),
      lease
    };
  }
  rejectApplication(applicationId, adminId, reason) {
    if (!this.state.applications) this.state.applications = [];
    const appItem = this.state.applications.find((a) => a.id === applicationId);
    if (!appItem) throw new Error("Application not found.");
    if (appItem.status !== "pending") {
      throw new Error(`This application was already ${appItem.status}.`);
    }
    const cleanReason = reason.trim();
    if (!cleanReason) {
      throw new Error("Please enter a reason before rejecting.");
    }
    appItem.status = "rejected";
    appItem.reason = cleanReason;
    appItem.reviewedBy = adminId;
    appItem.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "application_rejected", roomId: appItem.roomId, ts: Date.now() });
    return this.listApplications().find((a) => a.id === applicationId);
  }
  // ---- Dormitelles, Rooms & Utilities (v_room_occupancy equivalent) ----
  isRoomImageReferenced(url) {
    const normalized = url.trim().split("?")[0];
    if (!normalized) return false;
    if ((this.state.dormitelles || []).some((d) => (d.photoUrl || "").trim().split("?")[0] === normalized)) {
      return true;
    }
    if (this.state.rooms.some((r) => (r.photoUrl || "").trim().split("?")[0] === normalized)) {
      return true;
    }
    if ((this.state.announcements || []).some((a) => (a.photoUrl || "").trim().split("?")[0] === normalized)) {
      return true;
    }
    if ((this.state.settings?.heroPhotoUrl || "").trim().split("?")[0] === normalized) {
      return true;
    }
    return false;
  }
  generateUniqueUnitRoomNumber() {
    const existing = new Set(this.state.rooms.map((r) => r.roomNumber.trim().toLowerCase()));
    let n = 1;
    while (existing.has(`unit-${String(n).padStart(2, "0")}`)) {
      n++;
    }
    return `UNIT-${String(n).padStart(2, "0")}`;
  }
  inferRoomTypeFromCapacity(capacity) {
    if (capacity <= 1) return "single";
    if (capacity === 2) return "double";
    if (capacity <= 4) return "quad";
    return "bedspace";
  }
  listDormitelles(includeArchived = false) {
    const dorms = this.state.dormitelles || [];
    const allRooms = this.listRooms(true);
    return dorms.filter((d) => includeArchived || d.status !== "archived").map((d) => {
      const listingType = d.listingType === "unit" ? "unit" : "dormitory";
      const openRooms = allRooms.filter((r) => r.dormitelleId === d.id && r.status !== "closed");
      const totalRooms = listingType === "unit" ? openRooms.length > 0 ? 1 : 0 : openRooms.length;
      const availableRooms = openRooms.filter(
        (r) => r.status === "operational" && (r.bedsFree ?? 0) > 0
      ).length;
      const fullRooms = openRooms.filter(
        (r) => r.status === "operational" && (r.bedsFree ?? 0) <= 0
      ).length;
      const maintenanceRooms = openRooms.filter((r) => r.status === "maintenance").length;
      const totalBeds = openRooms.reduce((sum, r) => sum + r.capacity, 0);
      const occupiedBeds = openRooms.reduce((sum, r) => sum + (r.occupants || 0), 0);
      const bedsFree = openRooms.filter((r) => r.status === "operational").reduce((sum, r) => sum + (r.bedsFree ?? 0), 0);
      const waitingCount = openRooms.reduce((sum, r) => sum + (r.waitingCount || 0), 0);
      return {
        ...d,
        listingType,
        totalRooms,
        availableRooms,
        fullRooms,
        maintenanceRooms,
        totalBeds,
        occupiedBeds,
        bedsFree,
        waitingCount
      };
    });
  }
  getDormitelleById(id) {
    return this.listDormitelles(true).find((d) => d.id === id);
  }
  createDormitelle(input) {
    if (!this.state.dormitelles) this.state.dormitelles = [];
    const cleanName = input.name.trim();
    const cleanAddress = input.address.trim();
    const cleanPhoto = input.photoUrl?.trim() || "";
    if (cleanName.length < 2) {
      throw new Error("Listing name is required.");
    }
    if (cleanAddress.length < 3) {
      throw new Error("Listing address is required.");
    }
    if (!cleanPhoto) {
      throw new Error("Upload a cover photo before saving.");
    }
    const exists = this.state.dormitelles.some(
      (d) => d.name.trim().toLowerCase() === cleanName.toLowerCase()
    );
    if (exists) {
      throw new Error(`Listing "${cleanName}" already exists.`);
    }
    const listingType = input.listingType === "unit" ? "unit" : "dormitory";
    const monthlyRate = Number(input.defaultMonthlyRate ?? 0);
    const capacity = Number(input.defaultCapacity ?? 0);
    const securityDeposit = Math.max(0, Number(input.defaultSecurityDeposit ?? 0));
    if (listingType === "unit") {
      if (!Number.isFinite(monthlyRate) || monthlyRate <= 0) {
        throw new Error("Enter a monthly rent greater than \u20B10 for a standalone unit.");
      }
      if (!Number.isInteger(capacity) || capacity < 1) {
        throw new Error("Enter a bed capacity of 1 or more for a standalone unit.");
      }
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const dormId = crypto4.randomUUID();
    let unitRoomId = null;
    if (listingType === "unit") {
      const unitRoom = {
        id: crypto4.randomUUID(),
        roomNumber: this.generateUniqueUnitRoomNumber(),
        title: cleanName,
        dormitelleId: dormId,
        listingType: "unit",
        isUnitRoom: true,
        buildingName: cleanName,
        propertyCategory: input.propertyCategory || "studio_type",
        floor: 1,
        roomType: this.inferRoomTypeFromCapacity(capacity),
        capacity,
        monthlyRate,
        ratePerHead: monthlyRate,
        rateBasis: input.rateBasis || "per_head",
        securityDeposit,
        status: input.status === "archived" ? "closed" : "operational",
        isActive: input.status !== "archived",
        address: cleanAddress,
        latitude: input.latitude,
        longitude: input.longitude,
        photoUrl: cleanPhoto,
        description: (input.description || "").trim(),
        manualOccupants: 0,
        createdAt: now
      };
      this.state.rooms.unshift(unitRoom);
      unitRoomId = unitRoom.id;
    }
    const dorm = {
      id: dormId,
      name: cleanName,
      address: cleanAddress,
      listingType,
      unitRoomId,
      propertyCategory: input.propertyCategory || (listingType === "unit" ? "studio_type" : "boarding_house"),
      rateBasis: input.rateBasis || "per_head",
      defaultMonthlyRate: listingType === "unit" ? monthlyRate : Math.max(0, monthlyRate),
      defaultCapacity: listingType === "unit" ? capacity : Math.max(0, capacity),
      defaultSecurityDeposit: securityDeposit,
      description: (input.description || "").trim(),
      latitude: input.latitude,
      longitude: input.longitude,
      photoUrl: cleanPhoto,
      status: input.status || "active",
      createdAt: now
    };
    this.state.dormitelles.unshift(dorm);
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "dormitelle_created", dormitelleId: dorm.id, ts: Date.now() });
    return this.getDormitelleById(dorm.id);
  }
  updateDormitelle(id, patch) {
    if (!this.state.dormitelles) this.state.dormitelles = [];
    const dorm = this.state.dormitelles.find((d) => d.id === id);
    if (!dorm) throw new Error("Listing not found.");
    const currentType = dorm.listingType === "unit" ? "unit" : "dormitory";
    const nextType = patch.listingType !== void 0 ? patch.listingType === "unit" ? "unit" : "dormitory" : currentType;
    const linkedRooms = this.state.rooms.filter((r) => r.dormitelleId === id);
    if (currentType === "dormitory" && nextType === "unit" && linkedRooms.some((r) => !r.isUnitRoom)) {
      throw new Error("Remove all rooms from this dormitory before changing it to a standalone unit.");
    }
    if (patch.name !== void 0) {
      const nextName = patch.name.trim();
      if (nextName.length < 2) throw new Error("Listing name is required.");
      const dup = this.state.dormitelles.some(
        (d) => d.id !== id && d.name.trim().toLowerCase() === nextName.toLowerCase()
      );
      if (dup) throw new Error(`Listing "${nextName}" already exists.`);
      dorm.name = nextName;
    }
    if (patch.photoUrl !== void 0 && !patch.photoUrl?.trim()) {
      throw new Error("Cover photo cannot be empty.");
    }
    if (patch.status === "archived") {
      const hasOccupied = linkedRooms.some((room) => {
        const activeLeases = this.state.leases.filter(
          (l) => l.roomId === room.id && l.status === "active"
        ).length;
        return activeLeases + (room.manualOccupants || 0) > 0;
      });
      if (hasOccupied) {
        throw new Error("Move boarders out before archiving this listing.");
      }
    }
    if (patch.address !== void 0) {
      const cleanAddress = patch.address.trim();
      if (cleanAddress.length < 3) throw new Error("Listing address is required.");
      dorm.address = cleanAddress;
    }
    dorm.listingType = nextType;
    if (patch.propertyCategory !== void 0) dorm.propertyCategory = patch.propertyCategory;
    if (patch.rateBasis !== void 0) dorm.rateBasis = patch.rateBasis;
    if (patch.defaultMonthlyRate !== void 0) {
      dorm.defaultMonthlyRate = Number(patch.defaultMonthlyRate ?? 0);
    }
    if (patch.defaultCapacity !== void 0) {
      dorm.defaultCapacity = Number(patch.defaultCapacity ?? 0);
    }
    if (patch.defaultSecurityDeposit !== void 0) {
      dorm.defaultSecurityDeposit = Math.max(0, Number(patch.defaultSecurityDeposit ?? 0));
    }
    if (patch.description !== void 0) dorm.description = patch.description.trim();
    if (patch.latitude !== void 0) dorm.latitude = patch.latitude;
    if (patch.longitude !== void 0) dorm.longitude = patch.longitude;
    if (patch.photoUrl !== void 0) dorm.photoUrl = patch.photoUrl?.trim() || null;
    if (patch.status !== void 0) dorm.status = patch.status;
    if (nextType === "unit") {
      if (!Number.isFinite(dorm.defaultMonthlyRate) || dorm.defaultMonthlyRate <= 0) {
        throw new Error("Enter a monthly rent greater than \u20B10 for a standalone unit.");
      }
      if (!Number.isInteger(dorm.defaultCapacity) || dorm.defaultCapacity < 1) {
        throw new Error("Enter a bed capacity of 1 or more for a standalone unit.");
      }
      let unitRoom = (dorm.unitRoomId ? this.state.rooms.find((r) => r.id === dorm.unitRoomId) : void 0) || linkedRooms[0];
      if (!unitRoom) {
        unitRoom = {
          id: crypto4.randomUUID(),
          roomNumber: this.generateUniqueUnitRoomNumber(),
          title: dorm.name,
          dormitelleId: dorm.id,
          listingType: "unit",
          isUnitRoom: true,
          buildingName: dorm.name,
          propertyCategory: dorm.propertyCategory,
          floor: 1,
          roomType: this.inferRoomTypeFromCapacity(dorm.defaultCapacity),
          capacity: dorm.defaultCapacity,
          monthlyRate: dorm.defaultMonthlyRate,
          ratePerHead: dorm.defaultMonthlyRate,
          rateBasis: dorm.rateBasis,
          securityDeposit: dorm.defaultSecurityDeposit,
          status: dorm.status === "archived" ? "closed" : "operational",
          isActive: dorm.status !== "archived",
          address: dorm.address,
          latitude: dorm.latitude,
          longitude: dorm.longitude,
          photoUrl: dorm.photoUrl || "",
          description: dorm.description,
          manualOccupants: 0,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        this.state.rooms.unshift(unitRoom);
      } else {
        const activeCount = this.state.leases.filter(
          (l) => l.roomId === unitRoom.id && l.status === "active"
        ).length;
        if (dorm.defaultCapacity < activeCount) {
          throw new Error(`Capacity cannot be lower than current active boarders (${activeCount}).`);
        }
        unitRoom.title = dorm.name;
        unitRoom.buildingName = dorm.name;
        unitRoom.listingType = "unit";
        unitRoom.isUnitRoom = true;
        unitRoom.propertyCategory = dorm.propertyCategory;
        unitRoom.roomType = this.inferRoomTypeFromCapacity(dorm.defaultCapacity);
        unitRoom.capacity = dorm.defaultCapacity;
        unitRoom.monthlyRate = dorm.defaultMonthlyRate;
        unitRoom.ratePerHead = dorm.defaultMonthlyRate;
        unitRoom.rateBasis = dorm.rateBasis;
        unitRoom.securityDeposit = dorm.defaultSecurityDeposit;
        unitRoom.address = dorm.address;
        unitRoom.latitude = dorm.latitude;
        unitRoom.longitude = dorm.longitude;
        unitRoom.photoUrl = dorm.photoUrl || unitRoom.photoUrl;
        unitRoom.description = dorm.description;
        unitRoom.status = dorm.status === "archived" ? "closed" : unitRoom.status === "maintenance" ? "maintenance" : "operational";
        unitRoom.isActive = dorm.status !== "archived";
      }
      dorm.unitRoomId = unitRoom.id;
    } else {
      for (const room of this.state.rooms) {
        if (room.dormitelleId === id) {
          room.buildingName = dorm.name;
          room.listingType = "dormitory";
        }
      }
    }
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "dormitelle_updated", dormitelleId: id, ts: Date.now() });
    return this.getDormitelleById(id);
  }
  deleteDormitelle(id) {
    const dorm = (this.state.dormitelles || []).find((d) => d.id === id);
    if (!dorm) {
      throw new Error("Listing not found.");
    }
    const listingType = dorm.listingType === "unit" ? "unit" : "dormitory";
    const linkedRooms = this.state.rooms.filter((r) => r.dormitelleId === id);
    if (listingType === "dormitory") {
      if (linkedRooms.length > 0) {
        throw new Error("Remove all rooms from this dormitory before deleting it.");
      }
    } else {
      const linkedRoomIds = new Set(linkedRooms.map((r) => r.id));
      if (dorm.unitRoomId) linkedRoomIds.add(dorm.unitRoomId);
      const hasHistory = this.state.leases.some((l) => linkedRoomIds.has(l.roomId)) || this.state.tickets.some((t) => linkedRoomIds.has(t.roomId)) || (this.state.applications || []).some(
        (a) => linkedRoomIds.has(a.roomId) || a.propertyId === id
      );
      if (hasHistory) {
        throw new Error("This standalone unit has boarder, ticket, or application records and cannot be deleted. Archive it instead.");
      }
      this.state.rooms = this.state.rooms.filter((r) => !linkedRoomIds.has(r.id));
      this.state.roomUtilities = this.state.roomUtilities.filter((ru) => !linkedRoomIds.has(ru.roomId));
    }
    this.state.dormitelles = (this.state.dormitelles || []).filter((d) => d.id !== id);
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "dormitelle_deleted", dormitelleId: id, ts: Date.now() });
  }
  listRooms(includeHidden) {
    const utilitiesMap = new Map(this.state.utilities.map((u) => [u.id, u.name]));
    const dormsMap = new Map((this.state.dormitelles || []).map((d) => [d.id, d]));
    const waitingMap = /* @__PURE__ */ new Map();
    for (const app2 of this.state.applications || []) {
      if (app2.status === "pending") {
        waitingMap.set(app2.roomId, (waitingMap.get(app2.roomId) || 0) + 1);
      }
    }
    return this.state.rooms.filter((r) => {
      if (!includeHidden) {
        if (r.status === "closed" || r.isActive === false) return false;
        if (r.dormitelleId && dormsMap.get(r.dormitelleId)?.status === "archived") return false;
      }
      return true;
    }).map((r) => {
      const activeOccCount = (this.state.occupancies || []).filter(
        (o) => o.roomId === r.id && o.endDate === null
      ).length;
      const activeLeaseCount = this.state.leases.filter(
        (l) => l.roomId === r.id && l.status === "active"
      ).length;
      const activeHeadcount = Math.max(activeOccCount, activeLeaseCount);
      const occupants = Math.min(r.capacity, activeHeadcount + (r.manualOccupants || 0));
      const utilities = this.state.roomUtilities.filter((ru) => ru.roomId === r.id).map((ru) => ({
        ...ru,
        utilityName: utilitiesMap.get(ru.utilityId) || "Utility"
      }));
      const dorm = r.dormitelleId ? dormsMap.get(r.dormitelleId) : void 0;
      const listingType = dorm?.listingType === "unit" || r.isUnitRoom ? "unit" : "dormitory";
      return {
        ...r,
        listingType,
        isUnitRoom: Boolean(r.isUnitRoom || dorm?.listingType === "unit"),
        ratePerHead: r.ratePerHead ?? r.monthlyRate,
        isActive: r.isActive ?? r.status === "operational",
        buildingName: dorm ? dorm.name : r.buildingName || null,
        occupants,
        bedsFree: Math.max(0, r.capacity - occupants),
        waitingCount: waitingMap.get(r.id) || 0,
        utilities
      };
    });
  }
  getRoomById(id) {
    return this.listRooms(true).find((r) => r.id === id);
  }
  createRoom(input) {
    const exists = this.state.rooms.some(
      (r) => r.roomNumber.toLowerCase() === input.roomNumber.trim().toLowerCase()
    );
    if (exists) {
      throw new Error(`Room number "${input.roomNumber}" already exists.`);
    }
    let resolvedDormitelleId = input.dormitelleId || null;
    let resolvedBuildingName = input.buildingName?.trim() || null;
    let linkedDorm;
    if (resolvedDormitelleId) {
      const dorm = (this.state.dormitelles || []).find((d) => d.id === resolvedDormitelleId);
      if (!dorm) {
        throw new Error("Selected dormitory was not found.");
      }
      if (dorm.listingType === "unit") {
        throw new Error("Rooms can only be added to a dormitory. Choose a Dormitory or edit the Standalone unit directly.");
      }
      linkedDorm = dorm;
      resolvedBuildingName = dorm.name;
    } else if (resolvedBuildingName) {
      const matchedDorm = (this.state.dormitelles || []).find(
        (d) => d.name.trim().toLowerCase() === resolvedBuildingName.toLowerCase()
      );
      if (matchedDorm) {
        if (matchedDorm.listingType === "unit") {
          throw new Error("Rooms can only be added to a dormitory.");
        }
        linkedDorm = matchedDorm;
        resolvedDormitelleId = matchedDorm.id;
        resolvedBuildingName = matchedDorm.name;
      }
    }
    const ratePerHead = input.ratePerHead && input.ratePerHead > 0 ? input.ratePerHead : input.monthlyRate;
    const room = {
      id: crypto4.randomUUID(),
      roomNumber: input.roomNumber.trim(),
      title: input.title.trim(),
      dormitelleId: resolvedDormitelleId,
      listingType: "dormitory",
      isUnitRoom: false,
      buildingName: resolvedBuildingName,
      propertyCategory: input.propertyCategory,
      floor: input.floor,
      roomType: input.roomType,
      capacity: input.capacity,
      monthlyRate: input.monthlyRate,
      ratePerHead,
      rateBasis: input.rateBasis || "per_room",
      securityDeposit: input.securityDeposit,
      status: input.status,
      isActive: input.isActive ?? input.status === "operational",
      address: input.address.trim() || linkedDorm?.address || "",
      latitude: input.latitude ?? linkedDorm?.latitude ?? getDefaultMapCoordinates().latitude,
      longitude: input.longitude ?? linkedDorm?.longitude ?? getDefaultMapCoordinates().longitude,
      photoUrl: input.photoUrl?.trim() || linkedDorm?.photoUrl?.trim() || "",
      description: input.description.trim(),
      manualOccupants: Math.max(0, Math.min(input.capacity, input.manualOccupants || 0)),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.rooms.unshift(room);
    if (input.utilityAssignments?.length) {
      for (const ua of input.utilityAssignments) {
        if (!ua.isIncluded && ua.extraFee <= 0) {
          throw new Error("Non-included utilities require an extra monthly fee greater than \u20B10.");
        }
        this.state.roomUtilities.push({
          roomId: room.id,
          utilityId: ua.utilityId,
          isIncluded: ua.isIncluded,
          extraFee: ua.isIncluded ? 0 : ua.extraFee
        });
      }
    }
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "created", roomId: room.id, ts: Date.now() });
    return this.getRoomById(room.id);
  }
  updateRoom(id, patch, actorId) {
    const room = this.state.rooms.find((r) => r.id === id);
    if (!room) throw new Error("Room not found.");
    if (patch.roomNumber && patch.roomNumber.trim().toLowerCase() !== room.roomNumber.toLowerCase()) {
      const dup = this.state.rooms.some(
        (r) => r.id !== id && r.roomNumber.toLowerCase() === patch.roomNumber.trim().toLowerCase()
      );
      if (dup) throw new Error(`Room number "${patch.roomNumber}" is already taken.`);
    }
    const activeCount = this.state.leases.filter(
      (l) => l.roomId === id && l.status === "active"
    ).length;
    const totalOccupied = activeCount + (patch.manualOccupants ?? (room.manualOccupants || 0));
    if ((patch.status === "closed" || patch.isActive === false) && totalOccupied > 0) {
      throw new Error("Move boarders out before closing or archiving this room.");
    }
    const nextCapacity = patch.capacity ?? room.capacity;
    const nextManual = patch.manualOccupants ?? (room.manualOccupants || 0);
    if (nextCapacity < activeCount) {
      throw new Error(`Capacity cannot be lower than current active boarders (${activeCount}).`);
    }
    if (nextManual < 0 || activeCount + nextManual > nextCapacity) {
      throw new Error(`Occupied beds (${activeCount + nextManual}) cannot exceed room capacity (${nextCapacity}).`);
    }
    const prevRate = room.ratePerHead ?? room.monthlyRate;
    const { utilityAssignments, ...roomFields } = patch;
    let nextDormitelleId = room.dormitelleId ?? null;
    let nextBuildingName = room.buildingName ?? null;
    if (roomFields.dormitelleId !== void 0) {
      if (roomFields.dormitelleId) {
        const dorm = (this.state.dormitelles || []).find((d) => d.id === roomFields.dormitelleId);
        if (!dorm) throw new Error("Selected dormitory was not found.");
        if (dorm.listingType === "unit" && !room.isUnitRoom) {
          throw new Error("Rooms can only be placed inside a dormitory.");
        }
        nextDormitelleId = dorm.id;
        nextBuildingName = dorm.name;
      } else {
        nextDormitelleId = null;
        nextBuildingName = roomFields.buildingName !== void 0 ? roomFields.buildingName?.trim() || null : null;
      }
    } else if (roomFields.buildingName !== void 0) {
      nextBuildingName = roomFields.buildingName?.trim() || null;
    }
    const nextMonthlyRate = roomFields.monthlyRate ?? roomFields.ratePerHead ?? room.monthlyRate;
    const nextRatePerHead = roomFields.ratePerHead ?? roomFields.monthlyRate ?? room.ratePerHead ?? nextMonthlyRate;
    const nextStatus = roomFields.status ?? room.status;
    const nextIsActive = roomFields.isActive ?? nextStatus === "operational";
    Object.assign(room, {
      ...roomFields,
      monthlyRate: nextMonthlyRate,
      ratePerHead: nextRatePerHead,
      isActive: nextIsActive,
      roomNumber: roomFields.roomNumber !== void 0 ? roomFields.roomNumber.trim() : room.roomNumber,
      title: roomFields.title !== void 0 ? roomFields.title.trim() : room.title,
      dormitelleId: nextDormitelleId,
      buildingName: nextBuildingName,
      address: roomFields.address !== void 0 ? roomFields.address.trim() : room.address,
      description: roomFields.description !== void 0 ? roomFields.description.trim() : room.description,
      photoUrl: roomFields.photoUrl !== void 0 ? roomFields.photoUrl?.trim() || "" : room.photoUrl
    });
    if (room.isUnitRoom && room.dormitelleId) {
      const parentUnit = (this.state.dormitelles || []).find((d) => d.id === room.dormitelleId);
      if (parentUnit) {
        parentUnit.name = room.title;
        parentUnit.defaultMonthlyRate = nextMonthlyRate;
        parentUnit.defaultCapacity = nextCapacity;
        parentUnit.defaultSecurityDeposit = room.securityDeposit;
        parentUnit.address = room.address;
        if (room.photoUrl) parentUnit.photoUrl = room.photoUrl;
        parentUnit.description = room.description;
      }
    }
    if (toCents(nextRatePerHead) !== toCents(prevRate)) {
      this.addAuditLog({
        actorId: actorId || "system",
        action: "room_rate_updated",
        entityType: "room",
        entityId: room.id,
        summary: `Updated Room ${room.roomNumber} rate from ${formatPhp(prevRate)} to ${formatPhp(nextRatePerHead)} (existing past bills preserved via rate_snapshot).`
      });
    }
    if (utilityAssignments !== void 0) {
      this.state.roomUtilities = this.state.roomUtilities.filter((ru) => ru.roomId !== id);
      for (const ua of utilityAssignments) {
        if (!ua.isIncluded && ua.extraFee <= 0) {
          throw new Error("Non-included utilities require an extra monthly fee greater than \u20B10.");
        }
        this.state.roomUtilities.push({
          roomId: id,
          utilityId: ua.utilityId,
          isIncluded: ua.isIncluded,
          extraFee: ua.isIncluded ? 0 : ua.extraFee
        });
      }
    }
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "updated", roomId: id, ts: Date.now() });
    return this.getRoomById(id);
  }
  deleteRoom(id) {
    const hasLeases = this.state.leases.some((l) => l.roomId === id);
    if (hasLeases) {
      throw new Error("This room has existing stay records and cannot be deleted. Set its status to closed instead.");
    }
    const hasTickets = this.state.tickets.some((t) => t.roomId === id);
    if (hasTickets) {
      throw new Error("This room has maintenance history and cannot be deleted.");
    }
    this.state.rooms = this.state.rooms.filter((r) => r.id !== id);
    this.state.roomUtilities = this.state.roomUtilities.filter((ru) => ru.roomId !== id);
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "deleted", roomId: id, ts: Date.now() });
  }
  // ---- Utilities & Junction ----
  listUtilities() {
    return [...this.state.utilities];
  }
  createUtility(name, description) {
    if (this.state.utilities.some((u) => u.name.toLowerCase() === name.trim().toLowerCase())) {
      throw new Error(`Utility "${name}" already exists.`);
    }
    const utility = {
      id: crypto4.randomUUID(),
      name: name.trim(),
      description: description?.trim() || null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.utilities.push(utility);
    this.persist();
    return utility;
  }
  updateUtility(id, patch) {
    const utility = this.state.utilities.find((u) => u.id === id);
    if (!utility) throw new Error("Utility not found.");
    if (patch.name !== void 0) {
      const nextName = patch.name.trim();
      const dup = this.state.utilities.some(
        (u) => u.id !== id && u.name.toLowerCase() === nextName.toLowerCase()
      );
      if (dup) throw new Error(`Utility "${nextName}" already exists.`);
      utility.name = nextName;
    }
    if (patch.description !== void 0) {
      utility.description = patch.description?.trim() || null;
    }
    this.persist();
    return utility;
  }
  deleteUtility(id) {
    const inUse = this.state.roomUtilities.some((ru) => ru.utilityId === id);
    if (inUse) {
      throw new Error("This utility is assigned to one or more rooms. Remove room assignments first.");
    }
    this.state.utilities = this.state.utilities.filter((u) => u.id !== id);
    this.persist();
  }
  setRoomUtility(roomId, utilityId, isIncluded, extraFee) {
    if (!isIncluded && extraFee <= 0) {
      throw new Error("Extra fee must be greater than 0 when utility is not included in rent.");
    }
    const existing = this.state.roomUtilities.find(
      (ru) => ru.roomId === roomId && ru.utilityId === utilityId
    );
    if (existing) {
      existing.isIncluded = isIncluded;
      existing.extraFee = isIncluded ? 0 : extraFee;
      this.persist();
      broadcastPublicUpdate("rooms_updated", { action: "utility_updated", roomId, ts: Date.now() });
      return existing;
    }
    const link = {
      roomId,
      utilityId,
      isIncluded,
      extraFee: isIncluded ? 0 : extraFee
    };
    this.state.roomUtilities.push(link);
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "utility_updated", roomId, ts: Date.now() });
    return link;
  }
  setRoomUtilityByName(roomId, utilityName, isIncluded, extraFee) {
    const room = this.state.rooms.find((r) => r.id === roomId);
    if (!room) throw new Error("Room not found.");
    const cleaned = utilityName.trim();
    if (cleaned.length < 2) {
      throw new Error("Please type what is included (at least 2 characters).");
    }
    if (!isIncluded && extraFee <= 0) {
      throw new Error("Extra fee must be greater than 0 when not included in rent.");
    }
    let utility = this.state.utilities.find(
      (u) => u.name.trim().toLowerCase() === cleaned.toLowerCase()
    );
    if (!utility) {
      utility = {
        id: crypto4.randomUUID(),
        name: cleaned,
        description: null,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.state.utilities.push(utility);
    }
    const link = this.setRoomUtility(roomId, utility.id, isIncluded, extraFee);
    return {
      utility,
      link: { ...link, utilityName: utility.name }
    };
  }
  removeRoomUtility(roomId, utilityId) {
    this.state.roomUtilities = this.state.roomUtilities.filter(
      (ru) => !(ru.roomId === roomId && ru.utilityId === utilityId)
    );
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "utility_updated", roomId, ts: Date.now() });
  }
  // ---- Tenants & Leases ----
  listTenants() {
    const today = todayISODate();
    const allLeases = this.listLeases();
    const activePaymentIds = this.getActivePaymentIdSet();
    return this.state.tenants.flatMap((tenant) => {
      const profile = this.state.profiles.find((p) => p.id === tenant.profileId);
      if (!profile) return [];
      const leases = allLeases.filter((l) => l.tenantId === tenant.id);
      const leaseIds = new Set(leases.map((l) => l.id));
      const activeLease = leases.find((l) => l.status === "active") || null;
      const outstandingBalance = fromCents(
        leases.reduce((sum, l) => sum + toCents(l.outstandingBalance || 0), 0)
      );
      const creditBalance = fromCents(this.getTenantCreditBalanceCents(tenant.id));
      const tenantCreditLedger = this.listTenantCreditLedger(tenant.id);
      let unpaidBillsCount = 0;
      let overdueBillsCount = 0;
      for (const inv of this.state.invoices) {
        if (inv.status !== "issued" || !leaseIds.has(inv.leaseId)) continue;
        const paidCents = this.getInvoicePaidCents(inv.id, activePaymentIds);
        const balCents = toCents(inv.amountDue) - paidCents;
        if (balCents > 0) {
          unpaidBillsCount++;
          if (today > inv.dueDate) overdueBillsCount++;
        }
      }
      const accountStatus = activeLease ? "Active" : leases.some((l) => l.status === "ended") ? "Moved out" : "Registered";
      return {
        tenant,
        profile,
        activeLease,
        leases,
        outstandingBalance,
        creditBalance,
        tenantCreditLedger,
        unpaidBillsCount,
        overdueBillsCount,
        accountStatus
      };
    });
  }
  moveOutTenantAsAdmin(tenantId, adminId, moveOutDateInput) {
    const tenant = this.state.tenants.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Tenant record not found.");
    const activeLease = this.state.leases.find(
      (l) => l.tenantId === tenantId && l.status === "active"
    );
    if (!activeLease) {
      throw new Error("This tenant does not have an active room stay.");
    }
    const moveOutDate = moveOutDateInput && /^\d{4}-\d{2}-\d{2}$/.test(moveOutDateInput) ? moveOutDateInput : todayISODate();
    const safeEndDate = moveOutDate > activeLease.startDate ? moveOutDate : addDaysISO(activeLease.startDate, 1);
    activeLease.status = "ended";
    activeLease.moveOutDate = moveOutDate;
    activeLease.endDate = safeEndDate;
    activeLease.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    activeLease.updatedBy = adminId;
    this.syncOccupancyForLease(activeLease);
    for (const reqItem of this.state.moveOutRequests || []) {
      if (reqItem.leaseId === activeLease.id && reqItem.status === "pending") {
        reqItem.status = "confirmed";
        reqItem.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
        reqItem.adminNotes = reqItem.adminNotes || "Confirmed move-out";
      }
    }
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "tenant_moved_out", roomId: activeLease.roomId, ts: Date.now() });
    return { lease: this.listLeases().find((l) => l.id === activeLease.id) };
  }
  createTenantAsAdmin(input) {
    const cleanFirst = (input.firstName || "").trim();
    const cleanLast = (input.lastName || "").trim();
    const combinedName = (cleanFirst && cleanLast ? `${cleanFirst} ${cleanLast}` : input.fullName || `${cleanFirst} ${cleanLast}`).trim();
    if (!combinedName || !FULL_NAME_REGEX.test(combinedName)) {
      throw new Error("First name and last name must use letters only.");
    }
    const split = this.splitFullName(combinedName);
    const finalFirst = cleanFirst || split.firstName;
    const finalLast = cleanLast || split.lastName;
    if (!finalFirst || !finalLast) {
      throw new Error("Both first name and last name are required.");
    }
    if (input.phone && input.phone.trim() && !PH_MOBILE_REGEX.test(input.phone.trim())) {
      throw new Error("Mobile number must be 11 digits starting with 09.");
    }
    const normalized = (input.email || "").trim().toLowerCase();
    if (normalized && this.isEmailReservedForAdmin(normalized)) {
      throw new Error("Cannot use the owner/admin email for a tenant record.");
    }
    const hasInitialPassword = Boolean(input.password && input.password.length >= 8);
    if (input.password && input.password.length > 0) {
      const pwErr = validatePasswordStrength(input.password);
      if (pwErr) throw new Error(pwErr);
    }
    let profile = normalized ? this.getProfileByEmail(normalized) : void 0;
    if (profile) {
      if (profile.role === "admin") {
        throw new Error("Cannot use the owner/admin email for a tenant record.");
      }
      if (this.getTenantByProfileId(profile.id)) {
        throw new Error("A tenant with this email already exists.");
      }
      profile.firstName = finalFirst;
      profile.lastName = finalLast;
      profile.fullName = combinedName;
      if (input.phone !== void 0) profile.phone = input.phone.trim() || null;
      profile.isManualPendingClaim = false;
      profile.preRegCode = null;
    } else {
      const pendingClaim = !(normalized && hasInitialPassword);
      profile = {
        id: crypto4.randomUUID(),
        firstName: finalFirst,
        lastName: finalLast,
        fullName: combinedName,
        email: normalized,
        phone: input.phone?.trim() || null,
        role: "user",
        isActive: true,
        isManualPendingClaim: pendingClaim,
        preRegCode: pendingClaim ? this.generateUniquePreRegCode() : null,
        createdAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.state.profiles.push(profile);
      if (normalized && hasInitialPassword && input.password) {
        this.state.passwordHashes[profile.id] = hashPassword(input.password);
      }
    }
    const tenant = {
      id: crypto4.randomUUID(),
      profileId: profile.id,
      schoolOrWorkplace: input.schoolOrWorkplace?.trim() || null,
      emergencyContactName: (input.emergencyContactName || "").trim(),
      emergencyContactPhone: (input.emergencyContactPhone || "").trim(),
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.tenants.unshift(tenant);
    if (input.roomId) {
      const room = this.state.rooms.find((r) => r.id === input.roomId);
      if (!room) {
        this.state.tenants = this.state.tenants.filter((t) => t.id !== tenant.id);
        this.state.profiles = this.state.profiles.filter((p) => p.id !== profile.id);
        throw new Error("Selected room was not found.");
      }
      const moveIn = input.moveInDate && /^\d{4}-\d{2}-\d{2}$/.test(input.moveInDate) ? input.moveInDate : todayISODate();
      const endDate = addDaysISO(moveIn, 180);
      const rent = input.monthlyRent && input.monthlyRent > 0 ? input.monthlyRent : room.monthlyRate;
      try {
        this.createLease({
          tenantId: tenant.id,
          roomId: room.id,
          startDate: moveIn,
          endDate,
          monthlyRent: rent,
          securityDeposit: room.securityDeposit,
          status: "active"
        });
      } catch (err) {
        this.state.tenants = this.state.tenants.filter((t) => t.id !== tenant.id);
        this.state.profiles = this.state.profiles.filter((p) => p.id !== profile.id);
        throw err;
      }
    }
    this.persist();
    return this.listTenants().find((t) => t.tenant.id === tenant.id);
  }
  updateTenantAsAdmin(tenantId, patch) {
    const tenant = this.state.tenants.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Tenant record not found.");
    const profile = this.state.profiles.find((p) => p.id === tenant.profileId);
    if (!profile) throw new Error("Tenant profile not found.");
    if (patch.email !== void 0) {
      const normalized = patch.email.trim().toLowerCase();
      if (normalized) {
        if (this.isEmailReservedForAdmin(normalized)) {
          throw new Error("Cannot use the owner/admin email for a tenant record.");
        }
        const collision = this.state.profiles.find(
          (p) => p.id !== profile.id && (p.email || "").toLowerCase() === normalized
        );
        if (collision) throw new Error("Another account is already using this email.");
      }
      profile.email = normalized;
    }
    if (patch.firstName !== void 0 || patch.lastName !== void 0 || patch.fullName !== void 0) {
      const nextFirst = (patch.firstName ?? profile.firstName ?? "").trim();
      const nextLast = (patch.lastName ?? profile.lastName ?? "").trim();
      const nextFull = (nextFirst && nextLast ? `${nextFirst} ${nextLast}` : patch.fullName || profile.fullName).trim();
      const split = this.splitFullName(nextFull);
      profile.firstName = nextFirst || split.firstName;
      profile.lastName = nextLast || split.lastName;
      profile.fullName = nextFull;
    }
    if (patch.phone !== void 0) profile.phone = patch.phone?.trim() || null;
    if (patch.schoolOrWorkplace !== void 0) {
      tenant.schoolOrWorkplace = patch.schoolOrWorkplace?.trim() || null;
    }
    if (patch.emergencyContactName !== void 0) {
      tenant.emergencyContactName = patch.emergencyContactName.trim();
    }
    if (patch.emergencyContactPhone !== void 0) {
      tenant.emergencyContactPhone = patch.emergencyContactPhone.trim();
    }
    this.persist();
    return this.listTenants().find((t) => t.tenant.id === tenantId);
  }
  setTenantAccountActive(tenantId, isActive) {
    const tenant = this.state.tenants.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Boarder record not found.");
    const profile = this.state.profiles.find((p) => p.id === tenant.profileId);
    if (!profile || profile.role !== "user") throw new Error("Boarder profile not found.");
    profile.isActive = isActive;
    if (!isActive) {
      if (!this.state.tokenVersions) this.state.tokenVersions = {};
      this.state.tokenVersions[profile.id] = (this.state.tokenVersions[profile.id] ?? 0) + 1;
    }
    this.persist();
    return this.listTenants().find((t) => t.tenant.id === tenantId);
  }
  resetTenantPasswordAsAdmin(tenantId, newPassword) {
    const tenant = this.state.tenants.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Boarder record not found.");
    const profile = this.state.profiles.find((p) => p.id === tenant.profileId);
    if (!profile || profile.role !== "user") throw new Error("Boarder profile not found.");
    const pwErr = validatePasswordStrength(newPassword);
    if (pwErr) throw new Error(pwErr);
    this.state.passwordHashes[profile.id] = hashPassword(newPassword);
    if (!this.state.tokenVersions) this.state.tokenVersions = {};
    this.state.tokenVersions[profile.id] = (this.state.tokenVersions[profile.id] ?? 0) + 1;
    this.persist();
  }
  regenerateTenantPreRegCode(tenantId) {
    const tenant = this.state.tenants.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Boarder record not found.");
    const profile = this.state.profiles.find((p) => p.id === tenant.profileId);
    if (!profile || profile.role !== "user") throw new Error("Boarder profile not found.");
    if (!profile.isManualPendingClaim) {
      throw new Error("This boarder has already claimed and activated their account.");
    }
    profile.preRegCode = this.generateUniquePreRegCode();
    this.persist();
    return this.listTenants().find((t) => t.tenant.id === tenantId);
  }
  deleteTenantAsAdmin(tenantId) {
    const tenant = this.state.tenants.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Boarder record not found.");
    if (this.state.leases.some((l) => l.tenantId === tenantId)) {
      throw new Error("Boarder has existing lease history and cannot be removed. Deactivate their account instead.");
    }
    if (this.state.tickets.some((t) => t.tenantId === tenantId)) {
      throw new Error("Boarder has repair ticket history and cannot be removed. Deactivate their account instead.");
    }
    this.state.tenants = this.state.tenants.filter((t) => t.id !== tenantId);
    this.state.profiles = this.state.profiles.filter(
      (p) => !(p.id === tenant.profileId && p.role === "user")
    );
    delete this.state.passwordHashes[tenant.profileId];
    this.persist();
  }
  getRoomExtraFees(roomId) {
    return this.state.roomUtilities.filter((ru) => ru.roomId === roomId && !ru.isIncluded).reduce((sum, ru) => sum + ru.extraFee, 0);
  }
  runAuto30DayBillingSweep() {
    const today = todayISODate();
    const profileMap = new Map(this.state.profiles.map((p) => [p.id, p]));
    const tenantMap = new Map(this.state.tenants.map((t) => [t.id, t]));
    const roomMap = new Map(this.state.rooms.map((r) => [r.id, r]));
    let createdCount = 0;
    const createdNotifications = [];
    for (const lease of this.state.leases) {
      if (lease.status !== "active") continue;
      const daysLived = diffDaysISO2(lease.startDate, today);
      if (daysLived < 30) continue;
      const completedCycles = Math.floor(daysLived / 30);
      const extraFees = this.getRoomExtraFees(lease.roomId);
      const cycleAmount = lease.monthlyRent + extraFees;
      const tenant = tenantMap.get(lease.tenantId);
      const profile = tenant ? profileMap.get(tenant.profileId) : void 0;
      const room = roomMap.get(lease.roomId);
      const tenantName = profile?.fullName || "Boarder";
      const roomNumber = room?.roomNumber || "Room";
      for (let cycle = 1; cycle <= completedCycles; cycle++) {
        const cycleDate = addDaysISO(lease.startDate, cycle * 30);
        if (cycleDate > today || cycleDate > lease.endDate) break;
        if (lease.autoBilledSkipBefore && cycleDate < lease.autoBilledSkipBefore) {
          continue;
        }
        const alreadyBilled = this.state.invoices.some(
          (inv) => inv.leaseId === lease.id && inv.cycleNumber === cycle
        );
        if (alreadyBilled) continue;
        const ym = cycleDate.slice(0, 7);
        const seqStr = String(this.state.invoiceSeq++).padStart(5, "0");
        const invoiceNumber = `BILL-${ym.replace("-", "")}-${seqStr}`;
        const invoiceId = crypto4.randomUUID();
        this.state.invoices.unshift({
          id: invoiceId,
          invoiceNumber,
          leaseId: lease.id,
          billingMonth: `${ym}-01`,
          dueDate: cycleDate,
          amountDue: cycleAmount,
          rentAmount: lease.monthlyRent,
          waterAmount: 0,
          electricityAmount: extraFees,
          otherAmount: 0,
          status: "issued",
          notes: `Auto 30-day stay billing \xB7 Cycle #${cycle} (${cycle * 30} days)${extraFees > 0 ? ` \xB7 Base ${formatPhp(lease.monthlyRent)} + Extras ${formatPhp(extraFees)}` : ""}`,
          cycleNumber: cycle,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        });
        createdCount++;
        const activePaymentIds = this.getActivePaymentIdSet();
        const totalLeaseDue = fromCents(
          this.state.invoices.filter((i) => i.leaseId === lease.id && i.status === "issued").reduce((sum, i) => {
            const paidCents = this.getInvoicePaidCents(i.id, activePaymentIds);
            return sum + Math.max(0, toCents(i.amountDue) - paidCents);
          }, 0)
        );
        const notif = {
          id: crypto4.randomUUID(),
          type: "payment",
          title: `30-Day Stay Complete \xB7 ${tenantName} (${roomNumber})`,
          body: `Reached Day ${cycle * 30} of living in ${roomNumber}. Auto-added ${formatPhp(
            cycleAmount
          )} bill (${invoiceNumber}); total payment balance is now ${formatPhp(totalLeaseDue)}.`,
          referenceId: invoiceId,
          isRead: false,
          createdAt: (/* @__PURE__ */ new Date()).toISOString()
        };
        this.state.notifications.unshift(notif);
        createdNotifications.push(notif);
      }
    }
    if (createdCount > 0) {
      this.persist();
      for (const notif of createdNotifications) {
        broadcastNotification("notification", notif);
      }
    }
    return { createdCount, notifications: createdNotifications };
  }
  listLeases(tenantIdFilter) {
    const today = todayISODate();
    const profileMap = new Map(this.state.profiles.map((p) => [p.id, p]));
    const tenantMap = new Map(this.state.tenants.map((t) => [t.id, t]));
    const roomMap = new Map(this.state.rooms.map((r) => [r.id, r]));
    const dormMap = new Map((this.state.dormitelles || []).map((d) => [d.id, d]));
    return this.state.leases.filter((l) => !tenantIdFilter || l.tenantId === tenantIdFilter).map((l) => {
      const tenant = tenantMap.get(l.tenantId);
      const profile = tenant ? profileMap.get(tenant.profileId) : void 0;
      const room = roomMap.get(l.roomId);
      const dorm = room?.dormitelleId ? dormMap.get(room.dormitelleId) : void 0;
      const extraFees = this.getRoomExtraFees(l.roomId);
      const cycleAmount = l.monthlyRent + extraFees;
      const rawDiff = diffDaysISO2(l.startDate, today);
      const daysLived = rawDiff > 0 ? rawDiff : 0;
      const completedCycles = today >= l.startDate ? Math.floor(daysLived / 30) : 0;
      const cycleDay = today < l.startDate ? 0 : daysLived === 0 ? 0 : daysLived % 30 || 30;
      const nextDueDate = addDaysISO(l.startDate, (completedCycles + 1) * 30);
      const daysUntilNextCycle = Math.max(0, diffDaysISO2(today, nextDueDate));
      const activePaymentIds = this.getActivePaymentIdSet();
      const leaseInvoices = this.state.invoices.filter(
        (inv) => inv.leaseId === l.id && inv.status === "issued"
      );
      const totalBilledCents = leaseInvoices.reduce((s, inv) => s + toCents(inv.amountDue), 0);
      const totalPaidCents = leaseInvoices.reduce(
        (s, inv) => s + this.getInvoicePaidCents(inv.id, activePaymentIds),
        0
      );
      const outstandingBalanceCents = leaseInvoices.reduce((s, inv) => {
        const paidCents = this.getInvoicePaidCents(inv.id, activePaymentIds);
        return s + Math.max(0, toCents(inv.amountDue) - paidCents);
      }, 0);
      const totalBilled = fromCents(totalBilledCents);
      const totalPaid = fromCents(totalPaidCents);
      const outstandingBalance = fromCents(outstandingBalanceCents);
      return {
        ...l,
        tenantName: profile?.fullName || "Tenant",
        tenantEmail: profile?.email || "",
        roomNumber: room?.roomNumber || "Room",
        roomTitle: room?.title || "",
        propertyCategory: room?.propertyCategory,
        roomType: room?.roomType,
        buildingName: dorm ? dorm.name : room?.buildingName || null,
        roomAddress: room?.address || dorm?.address || null,
        rateBasis: room?.rateBasis,
        daysLived,
        cycleDay,
        completedCycles,
        nextDueDate,
        daysUntilNextCycle,
        cycleAmount,
        totalBilled,
        totalPaid,
        outstandingBalance
      };
    });
  }
  createLease(input) {
    if (input.endDate <= input.startDate) {
      throw new Error("Lease end date must be after the start date.");
    }
    const tenant = this.state.tenants.find((t) => t.id === input.tenantId);
    if (!tenant) throw new Error("Tenant record not found.");
    const room = this.state.rooms.find((r) => r.id === input.roomId);
    if (!room) throw new Error("Room record not found.");
    if (input.status === "pending" || input.status === "active") {
      const openLease = this.state.leases.find(
        (l) => l.tenantId === input.tenantId && (l.status === "pending" || l.status === "active")
      );
      if (openLease) {
        throw new Error("This tenant already holds an open (pending or active) stay.");
      }
    }
    if (input.status === "active") {
      if (room.status !== "operational") {
        throw new Error(`Room ${room.roomNumber} is not available (status: ${room.status}).`);
      }
      const activeCount = this.state.leases.filter((l) => l.roomId === room.id && l.status === "active").length + (room.manualOccupants || 0);
      if (activeCount >= room.capacity) {
        throw new Error(`Room ${room.roomNumber} is already at full capacity (${activeCount} of ${room.capacity}).`);
      }
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const { updatedBy, ...rest } = input;
    const lease = {
      id: crypto4.randomUUID(),
      ...rest,
      moveOutDate: null,
      createdAt: now,
      updatedAt: now,
      updatedBy: updatedBy || void 0
    };
    this.state.leases.unshift(lease);
    this.syncOccupancyForLease(lease);
    this.persist();
    this.runAuto30DayBillingSweep();
    broadcastPublicUpdate("rooms_updated", { action: "lease_created", roomId: input.roomId, ts: Date.now() });
    return this.listLeases().find((l) => l.id === lease.id);
  }
  updateLeaseStatus(id, status) {
    return this.updateLeaseAsAdmin(id, { status });
  }
  updateLeaseAsAdmin(id, patch) {
    const lease = this.state.leases.find((l) => l.id === id);
    if (!lease) throw new Error("Lease not found.");
    const nextRoomId = patch.roomId ?? lease.roomId;
    const nextStart = patch.startDate ?? lease.startDate;
    const nextEnd = patch.endDate ?? lease.endDate;
    const nextStatus = patch.status ?? lease.status;
    if (nextEnd <= nextStart) {
      throw new Error("Lease end date must be after the start date.");
    }
    if (nextStatus === "pending" || nextStatus === "active") {
      const otherOpen = this.state.leases.find(
        (l) => l.id !== id && l.tenantId === lease.tenantId && (l.status === "pending" || l.status === "active")
      );
      if (otherOpen) {
        throw new Error("This boarder already holds another pending or active lease.");
      }
    }
    if (nextStatus === "active") {
      const room = this.state.rooms.find((r) => r.id === nextRoomId);
      if (!room || room.status !== "operational") {
        throw new Error(`Room is not operational (status: ${room?.status || "unknown"}).`);
      }
      const activeCount = this.state.leases.filter((l) => l.roomId === nextRoomId && l.status === "active" && l.id !== id).length + (room.manualOccupants || 0);
      if (activeCount >= room.capacity) {
        throw new Error(`Room ${room.roomNumber} is already at full capacity (${activeCount} of ${room.capacity}).`);
      }
    }
    if (patch.startDate !== void 0 && patch.startDate !== lease.startDate) {
      delete lease.autoBilledSkipBefore;
    }
    lease.roomId = nextRoomId;
    lease.startDate = nextStart;
    lease.endDate = nextEnd;
    lease.status = nextStatus;
    if (nextStatus === "ended" && !lease.moveOutDate) {
      lease.moveOutDate = nextEnd;
    }
    if (patch.monthlyRent !== void 0) lease.monthlyRent = patch.monthlyRent;
    if (patch.securityDeposit !== void 0) lease.securityDeposit = patch.securityDeposit;
    this.syncOccupancyForLease(lease);
    this.persist();
    this.runAuto30DayBillingSweep();
    broadcastPublicUpdate("rooms_updated", { action: "lease_updated", roomId: nextRoomId, ts: Date.now() });
    return this.listLeases().find((l) => l.id === id);
  }
  deleteLease(id) {
    const lease = this.state.leases.find((l) => l.id === id);
    if (!lease) throw new Error("Lease not found.");
    if (lease.status === "active" || lease.status === "ended") {
      throw new Error("Active or historical ended leases cannot be deleted.");
    }
    if (this.state.invoices.some((i) => i.leaseId === id)) {
      throw new Error("This lease already has invoices and cannot be deleted.");
    }
    this.state.leases = this.state.leases.filter((l) => l.id !== id);
    this.persist();
    broadcastPublicUpdate("rooms_updated", { action: "lease_deleted", roomId: lease.roomId, ts: Date.now() });
  }
  // ---- Move-Out Requests (Tenant requests to end dormitory stay -> Admin confirms) ----
  listMoveOutRequests(tenantIdFilter) {
    const items = this.state.moveOutRequests || [];
    const tenants = this.listTenants();
    const tenantMap = new Map(tenants.map((t) => [t.tenant.id, t]));
    const roomMap = new Map(this.state.rooms.map((r) => [r.id, r]));
    return items.filter((m) => !tenantIdFilter || m.tenantId === tenantIdFilter).map((m) => {
      const ten = tenantMap.get(m.tenantId);
      const room = roomMap.get(m.roomId);
      return {
        ...m,
        tenantName: ten?.profile.fullName || m.tenantName || "Boarder",
        tenantEmail: ten?.profile.email || m.tenantEmail || "",
        roomNumber: room?.roomNumber || m.roomNumber || "Room",
        roomTitle: room?.title || m.roomTitle || "Dormitory Room"
      };
    });
  }
  createMoveOutRequest(input) {
    const lease = this.state.leases.find((l) => l.id === input.leaseId);
    if (!lease || lease.tenantId !== input.tenantId) {
      throw new Error("Active room stay not found for your account.");
    }
    if (lease.status !== "active") {
      throw new Error("Only active room stays can submit a move-out request.");
    }
    if (!this.state.moveOutRequests) this.state.moveOutRequests = [];
    const existingPending = this.state.moveOutRequests.find(
      (m) => m.leaseId === lease.id && m.status === "pending"
    );
    if (existingPending) {
      throw new Error("You already have a pending move-out request awaiting owner confirmation.");
    }
    const tenant = this.listTenants().find((t) => t.tenant.id === input.tenantId);
    const room = this.state.rooms.find((r) => r.id === lease.roomId);
    const request = {
      id: crypto4.randomUUID(),
      leaseId: lease.id,
      tenantId: input.tenantId,
      roomId: lease.roomId,
      tenantName: tenant?.profile.fullName || "Boarder",
      tenantEmail: tenant?.profile.email || "",
      roomNumber: room?.roomNumber || "Room",
      roomTitle: room?.title || "Dormitory Room",
      plannedMoveOutDate: input.plannedMoveOutDate,
      reason: input.reason.trim(),
      status: "pending",
      adminNotes: null,
      requestedAt: (/* @__PURE__ */ new Date()).toISOString(),
      reviewedAt: null
    };
    this.state.moveOutRequests.unshift(request);
    const notif = {
      id: crypto4.randomUUID(),
      type: "move_out",
      title: `Move-Out Request \xB7 ${request.roomNumber}`,
      body: `${request.tenantName} requested to end stay on ${request.plannedMoveOutDate}. Confirm to free bed slot.`,
      referenceId: request.id,
      isRead: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.notifications.unshift(notif);
    this.persist();
    broadcastNotification("notification", notif);
    return this.listMoveOutRequests().find((m) => m.id === request.id);
  }
  cancelMoveOutRequestAsTenant(id, tenantId) {
    if (!this.state.moveOutRequests) this.state.moveOutRequests = [];
    const reqItem = this.state.moveOutRequests.find((m) => m.id === id);
    if (!reqItem) throw new Error("Move-out request not found.");
    if (reqItem.tenantId !== tenantId) throw new Error("Not authorized to cancel this move-out request.");
    if (reqItem.status !== "pending") {
      throw new Error("Only pending move-out requests can be cancelled.");
    }
    reqItem.status = "cancelled";
    reqItem.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.persist();
  }
  reviewMoveOutRequestAsAdmin(id, decision, options) {
    if (!this.state.moveOutRequests) this.state.moveOutRequests = [];
    const reqItem = this.state.moveOutRequests.find((m) => m.id === id);
    if (!reqItem) throw new Error("Move-out request not found.");
    if (reqItem.status !== "pending") {
      throw new Error(`This move-out request was already ${reqItem.status}.`);
    }
    reqItem.status = decision;
    reqItem.adminNotes = options?.adminNotes?.trim() || null;
    reqItem.reviewedAt = (/* @__PURE__ */ new Date()).toISOString();
    let updatedLease;
    if (decision === "confirmed") {
      const lease = this.state.leases.find((l) => l.id === reqItem.leaseId);
      if (lease && lease.status !== "ended") {
        const safeEndDate = reqItem.plannedMoveOutDate > lease.startDate ? reqItem.plannedMoveOutDate : addDaysISO(lease.startDate, 1);
        updatedLease = this.updateLeaseAsAdmin(lease.id, {
          status: "ended",
          endDate: safeEndDate
        });
      } else {
        this.persist();
      }
    } else {
      this.persist();
    }
    return {
      request: this.listMoveOutRequests().find((m) => m.id === id),
      lease: updatedLease
    };
  }
  // ---- Derived Payment Helpers, Payment Settings & Audit Log ----
  getActivePaymentIdSet() {
    return new Set(
      this.state.payments.filter((p) => p.status !== "voided").map((p) => p.id)
    );
  }
  getInvoicePaidCents(invoiceId, activePaymentIds = this.getActivePaymentIdSet()) {
    const allocs = this.state.paymentAllocations || [];
    if (allocs.length > 0) {
      return allocs.filter((a) => a.billId === invoiceId && activePaymentIds.has(a.paymentId)).reduce((sum, a) => sum + toCents(a.amount), 0);
    }
    return this.state.payments.filter((p) => p.invoiceId === invoiceId && p.status !== "voided").reduce((sum, p) => sum + toCents(p.amount), 0);
  }
  isReferenceNoInUse(referenceNo) {
    const normalized = referenceNo.trim().toLowerCase();
    if (!normalized) return false;
    const inPayments = this.state.payments.some(
      (p) => p.status !== "voided" && (p.referenceNo || "").trim().toLowerCase() === normalized
    );
    if (inPayments) return true;
    const inProofs = (this.state.paymentProofs || []).some(
      (pr) => pr.status !== "rejected" && (pr.referenceNo || "").trim().toLowerCase() === normalized
    );
    return inProofs;
  }
  addAuditLog(input) {
    if (!this.state.auditLogs) this.state.auditLogs = [];
    const actor = this.getProfileById(input.actorId);
    this.state.auditLogs.unshift({
      id: crypto4.randomUUID(),
      actorId: input.actorId,
      actorName: actor?.fullName || (input.actorId === "system" ? "System" : "Admin"),
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      summary: input.summary,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    if (this.state.auditLogs.length > 500) {
      this.state.auditLogs = this.state.auditLogs.slice(0, 500);
    }
  }
  listAuditLogs() {
    return [...this.state.auditLogs || []];
  }
  getTenantCreditBalanceCents(tenantId) {
    const ledger = this.state.tenantCreditLedger || [];
    let sumCents = 0;
    for (const entry of ledger) {
      if (entry.tenantId !== tenantId || entry.reversed) continue;
      const cents = toCents(entry.amount);
      if (entry.type === "added") sumCents += cents;
      else if (entry.type === "applied" || entry.type === "refunded") sumCents -= cents;
    }
    return Math.max(0, sumCents);
  }
  getTenantCreditSignedCents(tenantId) {
    const ledger = this.state.tenantCreditLedger || [];
    let sumCents = 0;
    for (const entry of ledger) {
      if (entry.tenantId !== tenantId || entry.reversed) continue;
      const cents = toCents(entry.amount);
      if (entry.type === "added") sumCents += cents;
      else if (entry.type === "applied" || entry.type === "refunded") sumCents -= cents;
    }
    return sumCents;
  }
  syncTenantCreditsMap(tenantId) {
    if (!this.state.tenantCredits) this.state.tenantCredits = {};
    if (tenantId) {
      this.state.tenantCredits[tenantId] = this.getTenantCreditBalanceCents(tenantId);
      return;
    }
    const ids = /* @__PURE__ */ new Set([
      ...Object.keys(this.state.tenantCredits),
      ...(this.state.tenantCreditLedger || []).map((e) => e.tenantId)
    ]);
    for (const id of ids) {
      this.state.tenantCredits[id] = this.getTenantCreditBalanceCents(id);
    }
  }
  appendCreditEntry(input) {
    if (!this.state.tenantCreditLedger) this.state.tenantCreditLedger = [];
    const entry = {
      id: crypto4.randomUUID(),
      tenantId: input.tenantId,
      paymentId: input.paymentId ?? null,
      amount: fromCents(toCents(input.amount)),
      type: input.type,
      billId: input.billId ?? null,
      invoiceNumber: input.invoiceNumber ?? null,
      actorId: input.actorId ?? null,
      notes: input.notes ?? null,
      reversed: false,
      reversedAt: null,
      createdAt: input.createdAt || (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.tenantCreditLedger.unshift(entry);
    this.syncTenantCreditsMap(input.tenantId);
    return entry;
  }
  listTenantCreditLedger(tenantIdFilter) {
    const profileMap = new Map(this.state.profiles.map((p) => [p.id, p.fullName]));
    const invoiceMap = new Map(this.state.invoices.map((i) => [i.id, i.invoiceNumber]));
    return (this.state.tenantCreditLedger || []).filter((e) => !tenantIdFilter || e.tenantId === tenantIdFilter).map((e) => ({
      ...e,
      invoiceNumber: e.invoiceNumber || (e.billId ? invoiceMap.get(e.billId) || null : null),
      actorName: e.actorId ? profileMap.get(e.actorId) || (e.actorId === "system" ? "System" : "Admin") : null
    })).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  getTenantCreditBalance(tenantId) {
    return fromCents(this.getTenantCreditBalanceCents(tenantId));
  }
  // ---- Occupancies, RBAC Roles, & Admin 2FA ----
  getUserRole(profileId) {
    if (this.state.userRoles?.[profileId]) {
      return this.state.userRoles[profileId];
    }
    const profile = this.getProfileById(profileId);
    const configuredAdmin = getAdminEmail();
    if (profile?.role === "admin" && profile.isActive !== false && (!configuredAdmin || (profile.email || "").trim().toLowerCase() === configuredAdmin)) {
      return "admin";
    }
    return "user";
  }
  listOccupancies(activeOnly = false) {
    const profileMap = new Map(this.state.profiles.map((p) => [p.id, p]));
    const tenantMap = new Map(this.state.tenants.map((t) => [t.id, t]));
    const roomMap = new Map(this.state.rooms.map((r) => [r.id, r]));
    return (this.state.occupancies || []).filter((o) => !activeOnly || o.endDate === null).map((o) => {
      const tenant = tenantMap.get(o.tenantId);
      const profile = tenant ? profileMap.get(tenant.profileId) : void 0;
      const room = roomMap.get(o.roomId);
      return {
        ...o,
        tenantName: profile?.fullName || "Boarder",
        roomNumber: room?.roomNumber || "Room",
        roomTitle: room?.title || ""
      };
    });
  }
  getAdminTwoFactorStatus() {
    return {
      enabled: Boolean(this.state.adminTwoFactor?.enabled && this.state.adminTwoFactor?.secret),
      issuer: this.getSettings().businessName || getAppName(),
      accountEmail: this.getAuthorizedAdminEmail()
    };
  }
  beginAdminTwoFactorSetup() {
    if (!this.state.adminTwoFactor) {
      this.state.adminTwoFactor = { enabled: false, secret: "", pendingSecret: null };
    }
    const secret = generateTotpSecret();
    this.state.adminTwoFactor.pendingSecret = secret;
    this.persist();
    const accountEmail = this.getAuthorizedAdminEmail() || "admin";
    const issuer = this.getSettings().businessName || getAppName();
    return {
      secret,
      otpauthUri: generateTotpUri(secret, accountEmail, issuer),
      issuer,
      accountEmail
    };
  }
  enableAdminTwoFactor(code, actorId) {
    const pending = this.state.adminTwoFactor?.pendingSecret;
    if (!pending) {
      throw new Error("Start 2FA setup first before verifying a code.");
    }
    if (!verifyTotpCode(pending, code)) {
      throw new Error("Invalid 6-digit authenticator code. Please try again.");
    }
    this.state.adminTwoFactor = {
      enabled: true,
      secret: pending,
      pendingSecret: null
    };
    this.addAuditLog({
      actorId,
      action: "admin_2fa_updated",
      entityType: "security",
      entityId: "admin-2fa",
      summary: "Enabled 2FA (TOTP authenticator verification) on administrator account."
    });
    this.persist();
    return this.getAdminTwoFactorStatus();
  }
  disableAdminTwoFactor(code, actorId) {
    const cfg = this.state.adminTwoFactor;
    if (!cfg?.enabled || !cfg.secret) {
      return this.getAdminTwoFactorStatus();
    }
    if (!verifyTotpCode(cfg.secret, code)) {
      throw new Error("Enter your current 6-digit 2FA code to disable two-factor authentication.");
    }
    this.state.adminTwoFactor = { enabled: false, secret: "", pendingSecret: null };
    this.addAuditLog({
      actorId,
      action: "admin_2fa_updated",
      entityType: "security",
      entityId: "admin-2fa",
      summary: "Disabled 2FA on administrator account."
    });
    this.persist();
    return this.getAdminTwoFactorStatus();
  }
  isAdminTwoFactorEnabled() {
    return Boolean(this.state.adminTwoFactor?.enabled && this.state.adminTwoFactor?.secret);
  }
  verifyAdminLoginTotp(code) {
    const cfg = this.state.adminTwoFactor;
    if (!cfg?.enabled || !cfg.secret) return true;
    return Boolean(code && verifyTotpCode(cfg.secret, code));
  }
  listPaymentMethods(activeOnly = false) {
    if (!this.state.paymentMethods || this.state.paymentMethods.length === 0) {
      this.state.paymentMethods = createDefaultPaymentMethods((/* @__PURE__ */ new Date()).toISOString());
      this.persist();
    }
    return this.state.paymentMethods.filter((pm) => !activeOnly || pm.isActive).map((pm) => ({ ...pm }));
  }
  updatePaymentMethod(idOrCode, patch, actorId) {
    if (!this.state.paymentMethods || this.state.paymentMethods.length === 0) {
      this.state.paymentMethods = createDefaultPaymentMethods((/* @__PURE__ */ new Date()).toISOString());
    }
    const pm = this.state.paymentMethods.find((m) => m.id === idOrCode || m.code === idOrCode);
    if (!pm) throw new Error("Payment method not found.");
    if (patch.name !== void 0) pm.name = patch.name.trim();
    if (patch.accountName !== void 0) pm.accountName = patch.accountName.trim();
    if (patch.accountNumber !== void 0) pm.accountNumber = patch.accountNumber.trim();
    if (patch.qrImageUrl !== void 0) pm.qrImageUrl = patch.qrImageUrl?.trim() || null;
    if (patch.instructions !== void 0) pm.instructions = patch.instructions.trim();
    if (patch.isActive !== void 0) pm.isActive = patch.isActive;
    pm.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    this.addAuditLog({
      actorId,
      action: "payment_method_updated",
      entityType: "payment_method",
      entityId: pm.id,
      summary: `Updated ${pm.name} payment details (${pm.isActive ? "Active" : "Inactive"}).`
    });
    this.persist();
    broadcastPublicUpdate("settings_updated", { ts: Date.now() });
    return { ...pm };
  }
  applyPaymentAllocations(tenantId, totalCents, paymentId, now, preferredBillId, actorId) {
    if (!this.state.paymentAllocations) this.state.paymentAllocations = [];
    if (!this.state.tenantCredits) this.state.tenantCredits = {};
    if (!this.state.tenantCreditLedger) this.state.tenantCreditLedger = [];
    const activePaymentIds = this.getActivePaymentIdSet();
    const tenantLeaseIds = new Set(
      this.state.leases.filter((l) => l.tenantId === tenantId).map((l) => l.id)
    );
    const openBills = this.state.invoices.filter((inv) => inv.status === "issued" && (inv.tenantId === tenantId || tenantLeaseIds.has(inv.leaseId))).map((inv) => {
      const paidCents = this.getInvoicePaidCents(inv.id, activePaymentIds);
      const balanceCents = Math.max(0, toCents(inv.amountDue) - paidCents);
      return { inv, balanceCents };
    }).filter((row) => row.balanceCents > 0).sort((a, b) => {
      if (preferredBillId) {
        if (a.inv.id === preferredBillId && b.inv.id !== preferredBillId) return -1;
        if (b.inv.id === preferredBillId && a.inv.id !== preferredBillId) return 1;
      }
      const dueCmp = a.inv.dueDate.localeCompare(b.inv.dueDate);
      if (dueCmp !== 0) return dueCmp;
      return a.inv.createdAt.localeCompare(b.inv.createdAt);
    });
    let remainingCents = totalCents;
    let appliedCents = 0;
    const createdAllocations = [];
    for (const row of openBills) {
      if (remainingCents <= 0) break;
      const takeCents = Math.min(remainingCents, row.balanceCents);
      if (takeCents <= 0) continue;
      const alloc = {
        id: crypto4.randomUUID(),
        paymentId,
        billId: row.inv.id,
        invoiceNumber: row.inv.invoiceNumber,
        amount: fromCents(takeCents),
        fromCredit: false,
        createdAt: now
      };
      this.state.paymentAllocations.push(alloc);
      createdAllocations.push(alloc);
      remainingCents -= takeCents;
      appliedCents += takeCents;
    }
    const creditCents = Math.max(0, remainingCents);
    if (creditCents > 0) {
      this.appendCreditEntry({
        tenantId,
        paymentId,
        amount: fromCents(creditCents),
        type: "added",
        billId: null,
        actorId: actorId || null,
        notes: appliedCents > 0 ? "Excess payment saved as advance credit" : "Advance payment (no open bills)",
        createdAt: now
      });
    }
    const primaryBillId = createdAllocations[0]?.billId || preferredBillId || openBills[0]?.inv.id || "";
    return {
      allocations: createdAllocations,
      appliedCents,
      creditCents,
      primaryBillId
    };
  }
  /**
   * Auto-applies a boarder's existing advance credit onto a newly created bill,
   * tracing every applied centavo back to approved credit-bearing payments and
   * recording append-only 'applied' rows in tenantCreditLedger so
   * sum(allocations) + payment.creditAmount + payment.refundedAmount === payment.amount holds strictly.
   */
  applyAvailableCreditsToBill(tenantId, billId, now) {
    if (!this.state.tenantCredits) this.state.tenantCredits = {};
    if (!this.state.tenantCreditLedger) this.state.tenantCreditLedger = [];
    if (!this.state.paymentAllocations) this.state.paymentAllocations = [];
    const availableCents = this.getTenantCreditBalanceCents(tenantId);
    if (availableCents <= 0) return 0;
    const inv = this.state.invoices.find((i) => i.id === billId && i.status === "issued");
    if (!inv) return 0;
    const activePaymentIds = this.getActivePaymentIdSet();
    const alreadyPaidCents = this.getInvoicePaidCents(inv.id, activePaymentIds);
    let neededCents = Math.max(0, toCents(inv.amountDue) - alreadyPaidCents);
    if (neededCents <= 0) return 0;
    const creditPayments = this.state.payments.filter(
      (p) => p.status !== "voided" && p.tenantId === tenantId && toCents(p.creditAmount || 0) > 0
    ).sort((a, b) => a.paidAt.localeCompare(b.paidAt));
    let appliedTotalCents = 0;
    for (const p of creditPayments) {
      if (neededCents <= 0) break;
      const pCreditCents = toCents(p.creditAmount || 0);
      const takeCents = Math.min(neededCents, pCreditCents);
      if (takeCents <= 0) continue;
      this.state.paymentAllocations.push({
        id: crypto4.randomUUID(),
        paymentId: p.id,
        billId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        amount: fromCents(takeCents),
        fromCredit: true,
        createdAt: now
      });
      p.creditAmount = fromCents(pCreditCents - takeCents);
      p.appliedAmount = fromCents(toCents(p.appliedAmount || 0) + takeCents);
      this.appendCreditEntry({
        tenantId,
        paymentId: p.id,
        amount: fromCents(takeCents),
        type: "applied",
        billId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        actorId: inv.createdBy || "system",
        notes: `Paid from credit toward ${inv.invoiceNumber}`,
        createdAt: now
      });
      neededCents -= takeCents;
      appliedTotalCents += takeCents;
    }
    if (appliedTotalCents > 0) {
      this.syncTenantCreditsMap(tenantId);
    }
    return appliedTotalCents;
  }
  refundTenantCredit(tenantId, amount, adminId, notes) {
    const tenant = this.state.tenants.find((t) => t.id === tenantId);
    if (!tenant) throw new Error("Boarder record not found.");
    const profile = this.getProfileById(tenant.profileId);
    const cleanReason = (notes || "").trim();
    if (cleanReason.length < 2) {
      throw new Error("Please enter a brief refund reason or reference.");
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new Error("Refund amount must be greater than zero.");
    }
    const refundCents = toCents(amount);
    const availableCents = this.getTenantCreditBalanceCents(tenantId);
    if (availableCents <= 0) {
      throw new Error("This boarder has no available advance credit to refund.");
    }
    if (refundCents > availableCents) {
      throw new Error(
        `Refund amount (${formatPhp(fromCents(refundCents))}) exceeds available advance credit (${formatPhp(
          fromCents(availableCents)
        )}).`
      );
    }
    const creditPayments = this.state.payments.filter(
      (p) => p.status !== "voided" && p.tenantId === tenantId && toCents(p.creditAmount || 0) > 0
    ).sort((a, b) => a.paidAt.localeCompare(b.paidAt));
    let remainingCents = refundCents;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const createdEntries = [];
    for (const p of creditPayments) {
      if (remainingCents <= 0) break;
      const pCreditCents = toCents(p.creditAmount || 0);
      const takeCents = Math.min(remainingCents, pCreditCents);
      if (takeCents <= 0) continue;
      p.creditAmount = fromCents(pCreditCents - takeCents);
      p.refundedAmount = fromCents(toCents(p.refundedAmount || 0) + takeCents);
      const entry = this.appendCreditEntry({
        tenantId,
        paymentId: p.id,
        amount: fromCents(takeCents),
        type: "refunded",
        billId: null,
        actorId: adminId,
        notes: cleanReason,
        createdAt: now
      });
      createdEntries.push(entry);
      remainingCents -= takeCents;
    }
    this.syncTenantCreditsMap(tenantId);
    const newCreditBalance = this.getTenantCreditBalance(tenantId);
    this.addAuditLog({
      actorId: adminId,
      action: "credit_refunded",
      entityType: "credit",
      entityId: tenantId,
      summary: `Refunded ${formatPhp(fromCents(refundCents))} advance credit to ${profile?.fullName || "boarder"}. Reason: ${cleanReason} (Remaining credit: ${formatPhp(newCreditBalance)}).`
    });
    this.persist();
    return {
      refundedAmount: fromCents(refundCents),
      newCreditBalance,
      entries: createdEntries
    };
  }
  // ---- Bills & Payments ----
  listInvoices(tenantIdFilter) {
    const today = todayISODate();
    const leases = this.listLeases();
    const leaseMap = new Map(leases.map((l) => [l.id, l]));
    const tenants = this.listTenants();
    const tenantMap = new Map(tenants.map((t) => [t.tenant.id, t]));
    const roomMap = new Map(this.state.rooms.map((r) => [r.id, r]));
    const activePaymentIds = this.getActivePaymentIdSet();
    const paymentMap = new Map(this.state.payments.map((p) => [p.id, p]));
    const pendingProofSet = new Set(
      (this.state.paymentProofs || []).filter((p) => p.status === "pending" && p.invoiceId).map((p) => p.invoiceId)
    );
    return this.state.invoices.filter((inv) => {
      if (!tenantIdFilter) return true;
      const resolvedTenantId = inv.tenantId || leaseMap.get(inv.leaseId)?.tenantId;
      return resolvedTenantId === tenantIdFilter;
    }).map((inv) => {
      const lease = leaseMap.get(inv.leaseId);
      const resolvedTenantId = inv.tenantId || lease?.tenantId;
      const ten = resolvedTenantId ? tenantMap.get(resolvedTenantId) : void 0;
      const room = inv.roomId ? roomMap.get(inv.roomId) : void 0;
      const billAllocations = (this.state.paymentAllocations || []).filter((a) => a.billId === inv.id).map((a) => {
        const p = paymentMap.get(a.paymentId);
        return {
          ...a,
          invoiceNumber: inv.invoiceNumber,
          method: p?.method,
          referenceNo: p?.referenceNo ?? null,
          receiptNumber: p?.receiptNumber ?? null,
          paidAt: p?.paidAt,
          paymentStatus: p?.status || "approved"
        };
      });
      const amountPaidCents = this.getInvoicePaidCents(inv.id, activePaymentIds);
      const amountDueCents = toCents(inv.amountDue);
      const balanceCents = amountDueCents - amountPaidCents;
      let paymentStatus = "unpaid";
      if (inv.status === "void") {
        paymentStatus = "void";
      } else if (balanceCents <= 0) {
        paymentStatus = "paid";
      } else if (pendingProofSet.has(inv.id)) {
        paymentStatus = "for_verification";
      } else if (today > inv.dueDate) {
        paymentStatus = "overdue";
      } else if (amountPaidCents > 0) {
        paymentStatus = "partial";
      }
      const activeAllocations = billAllocations.filter((a) => a.paymentStatus !== "voided");
      const verifiedAt = paymentStatus === "paid" && activeAllocations.length > 0 ? activeAllocations[activeAllocations.length - 1].paidAt || null : null;
      return {
        ...inv,
        type: inv.type || "rent",
        period: inv.period || inv.billingMonth.slice(0, 7),
        roomId: inv.roomId || lease?.roomId,
        rateSnapshot: inv.rateSnapshot ?? (inv.rentAmount || inv.amountDue),
        breakdown: inv.breakdown || null,
        amountPaid: fromCents(amountPaidCents),
        balance: fromCents(Math.max(0, balanceCents)),
        paymentStatus,
        verifiedAt,
        tenantId: resolvedTenantId,
        tenantName: lease?.tenantName || ten?.profile.fullName || "Boarder",
        roomNumber: room?.roomNumber || lease?.roomNumber || "Room",
        allocations: billAllocations
      };
    });
  }
  getInvoiceByIdForTenant(invoiceId, tenantId) {
    const inv = this.listInvoices().find((i) => i.id === invoiceId);
    if (!inv || inv.tenantId !== tenantId) return null;
    return inv;
  }
  getMonthBounds(period) {
    const ym = period.trim().slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(ym)) {
      throw new Error("Invalid billing period format. Expected YYYY-MM.");
    }
    const year = Number(ym.slice(0, 4));
    const month = Number(ym.slice(5, 7));
    if (month < 1 || month > 12) {
      throw new Error("Invalid calendar month in period.");
    }
    const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
    return {
      period: ym,
      monthStart: `${ym}-01`,
      monthEnd: `${ym}-${String(daysInMonth).padStart(2, "0")}`,
      daysInMonth
    };
  }
  /**
   * Generates monthly rent bills for all active occupancies in `periodInput` (default current PH month).
   * - Idempotent: ON CONFLICT (tenantId, type='rent', period) DO NOTHING
   * - Copies room rate into `rateSnapshot`
   * - Mid-month move-ins prorate by days stayed: round(rate * days_stayed / days_in_month)
   * - Automatically skips moved-out tenants (endDate < monthStart)
   * - Immediately auto-applies advance credit balance
   */
  generateMonthlyRentBills(periodInput, options) {
    const currentPeriod = todayISODate().slice(0, 7);
    const targetPeriod = (periodInput || currentPeriod).slice(0, 7);
    const { period, monthStart, monthEnd, daysInMonth } = this.getMonthBounds(targetPeriod);
    if (period > currentPeriod) {
      throw new Error("Future billing periods are locked. Choose the current month or earlier.");
    }
    const triggeredBy = options?.triggeredBy || "manual";
    const actorId = options?.actorId || "system";
    const actor = actorId === "system" ? null : this.getProfileById(actorId);
    const actorName = actor?.fullName || (triggeredBy === "cron" ? "Scheduled Monthly Cron" : "Admin");
    const scopedTenantId = options?.tenantId && options.tenantId !== "all" ? options.tenantId.trim() : void 0;
    const tenantNameMap = /* @__PURE__ */ new Map();
    for (const t of this.state.tenants) {
      const prof = this.getProfileById(t.profileId);
      tenantNameMap.set(t.id, prof?.fullName || "Boarder");
    }
    if (scopedTenantId && !tenantNameMap.has(scopedTenantId)) {
      throw new Error("Selected boarder was not found.");
    }
    const scopeLabel = scopedTenantId ? tenantNameMap.get(scopedTenantId) || "Boarder" : "All boarders";
    const settings = this.getSettings();
    const dueDayStr = String(Math.max(1, Math.min(28, settings.dueDay || 5))).padStart(2, "0");
    const dueDate = `${period}-${dueDayStr}`;
    const activeOccupancies = (this.state.occupancies || []).filter(
      (occ) => (!scopedTenantId || occ.tenantId === scopedTenantId) && occ.startDate <= monthEnd && (occ.endDate === null || occ.endDate >= monthStart)
    );
    const seenTenantsThisRun = /* @__PURE__ */ new Set();
    const createdDetails = [];
    const skippedDetails = [];
    const failures = [];
    let createdCount = 0;
    let skippedCount = 0;
    let creditAppliedTotalCents = 0;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    for (const occ of activeOccupancies) {
      const tenantName = tenantNameMap.get(occ.tenantId) || "Boarder";
      if (seenTenantsThisRun.has(occ.tenantId)) {
        skippedCount++;
        skippedDetails.push({ tenantId: occ.tenantId, tenantName, reason: "Already billed" });
        continue;
      }
      const duplicate = this.state.invoices.some((inv) => {
        if (inv.status !== "issued") return false;
        const invTenantId = inv.tenantId || this.state.leases.find((l) => l.id === inv.leaseId)?.tenantId;
        const invPeriod = inv.period || inv.billingMonth.slice(0, 7);
        const invType = inv.type || "rent";
        return invTenantId === occ.tenantId && invType === "rent" && invPeriod === period;
      });
      if (duplicate) {
        skippedCount++;
        skippedDetails.push({ tenantId: occ.tenantId, tenantName, reason: "Already billed" });
        seenTenantsThisRun.add(occ.tenantId);
        continue;
      }
      const room = this.state.rooms.find((r) => r.id === occ.roomId);
      if (!room) {
        failures.push(`Occupancy ${occ.id}: room ${occ.roomId} not found.`);
        continue;
      }
      const lease = occ.leaseId && this.state.leases.find((l) => l.id === occ.leaseId) || this.state.leases.find(
        (l) => l.tenantId === occ.tenantId && l.roomId === occ.roomId && l.status === "active"
      );
      const effStart = occ.startDate > monthStart ? occ.startDate : monthStart;
      const effEnd = occ.endDate && occ.endDate < monthEnd ? occ.endDate : monthEnd;
      const daysStayed = diffDaysISO2(effStart, effEnd) + 1;
      if (daysStayed <= 0) {
        skippedCount++;
        skippedDetails.push({ tenantId: occ.tenantId, tenantName, reason: "Moved out" });
        continue;
      }
      const baseRate = room.ratePerHead ?? room.monthlyRate ?? lease?.monthlyRent ?? 1500;
      const rateCents = toCents(baseRate);
      const dueCents = daysStayed < daysInMonth ? Math.round(rateCents * daysStayed / daysInMonth) : rateCents;
      const seqStr = String(this.state.invoiceSeq++).padStart(5, "0");
      const invoiceNumber = `BILL-${period.replace("-", "")}-${seqStr}`;
      const invoiceId = crypto4.randomUUID();
      const amountDue = fromCents(dueCents);
      const breakdown = daysStayed < daysInMonth ? `Room ${room.roomNumber} prorated rent (${period}): ${formatPhp(baseRate)} \xD7 ${daysStayed}/${daysInMonth} days = ${formatPhp(amountDue)}` : `Room ${room.roomNumber} monthly rent (${period}): ${formatPhp(amountDue)}`;
      this.state.invoices.unshift({
        id: invoiceId,
        invoiceNumber,
        leaseId: lease?.id || occ.leaseId || "",
        tenantId: occ.tenantId,
        roomId: room.id,
        type: "rent",
        period,
        rateSnapshot: baseRate,
        breakdown,
        billingMonth: monthStart,
        dueDate,
        amountDue,
        rentAmount: amountDue,
        waterAmount: 0,
        electricityAmount: 0,
        otherAmount: 0,
        status: "issued",
        notes: breakdown,
        createdAt: now,
        createdBy: actorId,
        updatedAt: now,
        updatedBy: actorId
      });
      const creditAppliedCents = this.applyAvailableCreditsToBill(occ.tenantId, invoiceId, now);
      creditAppliedTotalCents += creditAppliedCents;
      seenTenantsThisRun.add(occ.tenantId);
      createdCount++;
      createdDetails.push({ tenantId: occ.tenantId, tenantName, amount: amountDue });
    }
    if (scopedTenantId && !seenTenantsThisRun.has(scopedTenantId) && skippedDetails.length === 0) {
      const tenantName = tenantNameMap.get(scopedTenantId) || "Boarder";
      const hadEndedOcc = (this.state.occupancies || []).some(
        (o) => o.tenantId === scopedTenantId && o.endDate !== null && o.endDate < monthStart
      );
      skippedCount++;
      skippedDetails.push({
        tenantId: scopedTenantId,
        tenantName,
        reason: hadEndedOcc ? "Moved out" : "No room assigned"
      });
    } else if (!scopedTenantId) {
      for (const [tId, tName] of tenantNameMap.entries()) {
        if (seenTenantsThisRun.has(tId)) continue;
        const tenantOccs = (this.state.occupancies || []).filter((o) => o.tenantId === tId);
        if (tenantOccs.some((o) => o.endDate !== null && o.endDate < monthStart)) {
          skippedCount++;
          skippedDetails.push({ tenantId: tId, tenantName: tName, reason: "Moved out" });
        } else if (tenantOccs.length === 0) {
          skippedCount++;
          skippedDetails.push({ tenantId: tId, tenantName: tName, reason: "No room assigned" });
        }
      }
    }
    const log = {
      id: crypto4.randomUUID(),
      period,
      triggeredBy,
      actorId,
      actorName,
      scopeLabel,
      createdCount,
      skippedCount,
      creditAppliedTotal: fromCents(creditAppliedTotalCents),
      createdDetails,
      skippedDetails,
      failures,
      createdAt: now
    };
    if (!this.state.rentRunLogs) this.state.rentRunLogs = [];
    if (triggeredBy === "manual" || createdCount > 0 || failures.length > 0) {
      this.state.rentRunLogs.unshift(log);
      if (this.state.rentRunLogs.length > 60) {
        this.state.rentRunLogs = this.state.rentRunLogs.slice(0, 60);
      }
      this.addAuditLog({
        actorId,
        action: "rent_generated",
        entityType: "rent_run",
        entityId: period,
        summary: `Rent run (${triggeredBy}, ${scopeLabel}) for ${period}: ${createdCount} created, ${skippedCount} skipped, ${formatPhp(log.creditAppliedTotal)} credit applied.`
      });
      this.persist();
    }
    return {
      period,
      billingMonth: monthStart,
      scopeLabel,
      createdCount,
      skippedCount,
      creditAppliedTotal: log.creditAppliedTotal,
      createdDetails,
      skippedDetails,
      failures,
      log
    };
  }
  runScheduledMonthlyRentJobIfDue() {
    const today = todayISODate();
    if (today.slice(8, 10) !== "01") return;
    this.generateMonthlyRentBills(today.slice(0, 7), {
      triggeredBy: "cron",
      actorId: "system"
    });
  }
  listRentRunLogs() {
    return [...this.state.rentRunLogs || []];
  }
  generateMonthlyInvoices(monthInput, actorId, tenantId) {
    return this.generateMonthlyRentBills(monthInput, {
      triggeredBy: "manual",
      actorId: actorId || "system",
      tenantId
    });
  }
  // ---- Electricity Split per Room (centavo-exact, locked once published) ----
  listElectricityPeriods(roomIdFilter) {
    const roomMap = new Map(this.state.rooms.map((r) => [r.id, r]));
    const profileMap = new Map(this.state.profiles.map((p) => [p.id, p.fullName]));
    return (this.state.electricityPeriods || []).filter((ep) => !roomIdFilter || ep.roomId === roomIdFilter).map((ep) => {
      const room = roomMap.get(ep.roomId);
      return {
        ...ep,
        roomNumber: room?.roomNumber || ep.roomNumber || "Room",
        roomTitle: room?.title || ep.roomTitle || "",
        publishedByName: ep.publishedBy ? profileMap.get(ep.publishedBy) || "Admin" : null
      };
    }).sort((a, b) => b.period.localeCompare(a.period) || b.createdAt.localeCompare(a.createdAt));
  }
  computeElectricitySplitShares(input) {
    const room = this.state.rooms.find((r) => r.id === input.roomId);
    if (!room) throw new Error("Selected room not found.");
    const { period, monthStart, monthEnd, daysInMonth } = this.getMonthBounds(input.period);
    const splitMode = input.splitMode === "prorated" ? "prorated" : "equal";
    let totalCents = 0;
    let prevReading = null;
    let currReading = null;
    let ratePerKwh = null;
    if (input.inputMode === "meter") {
      prevReading = Number(input.prevReading ?? 0);
      currReading = Number(input.currReading ?? 0);
      ratePerKwh = Number(input.ratePerKwh ?? 0);
      if (!Number.isFinite(prevReading) || prevReading < 0) {
        throw new Error("Previous meter reading must be zero or greater.");
      }
      if (!Number.isFinite(currReading) || currReading <= prevReading) {
        throw new Error("Current meter reading must be greater than the previous reading.");
      }
      if (!Number.isFinite(ratePerKwh) || ratePerKwh <= 0) {
        throw new Error("Rate per kWh must be greater than zero.");
      }
      totalCents = Math.round((currReading - prevReading) * ratePerKwh * 100);
    } else {
      totalCents = toCents(Number(input.totalAmount ?? 0));
    }
    if (totalCents <= 0) {
      throw new Error("Total electricity bill amount must be greater than zero.");
    }
    const tenantMap = new Map(this.state.tenants.map((t) => [t.id, t]));
    const profileMap = new Map(this.state.profiles.map((p) => [p.id, p]));
    const activeInRoom = (this.state.occupancies || []).filter(
      (occ) => occ.roomId === room.id && occ.startDate <= monthEnd && (occ.endDate === null || occ.endDate >= monthStart)
    ).map((occ) => {
      const tenant = tenantMap.get(occ.tenantId);
      const profile = tenant ? profileMap.get(tenant.profileId) : void 0;
      const effStart = occ.startDate > monthStart ? occ.startDate : monthStart;
      const effEnd = occ.endDate && occ.endDate < monthEnd ? occ.endDate : monthEnd;
      const daysStayed = Math.max(0, diffDaysISO2(effStart, effEnd) + 1);
      return {
        occ,
        tenantName: profile?.fullName || "Boarder",
        daysStayed
      };
    }).filter((row) => row.daysStayed > 0).sort(
      (a, b) => a.occ.startDate.localeCompare(b.occ.startDate) || a.tenantName.localeCompare(b.tenantName) || a.occ.tenantId.localeCompare(b.occ.tenantId)
    );
    const uniqueBoarders = [];
    const seen = /* @__PURE__ */ new Set();
    for (const row of activeInRoom) {
      if (seen.has(row.occ.tenantId)) continue;
      seen.add(row.occ.tenantId);
      uniqueBoarders.push(row);
    }
    if (uniqueBoarders.length === 0) {
      throw new Error(
        `Room ${room.roomNumber} had no active boarders during ${period}. Assign boarders before splitting electricity.`
      );
    }
    const n = uniqueBoarders.length;
    const shareCentsList = [];
    if (splitMode === "prorated") {
      const totalDays = uniqueBoarders.reduce((sum, r) => sum + r.daysStayed, 0);
      let allocated = 0;
      for (const row of uniqueBoarders) {
        const cents = Math.floor(totalCents * row.daysStayed / totalDays);
        shareCentsList.push(cents);
        allocated += cents;
      }
      const leftover = totalCents - allocated;
      for (let i = 0; i < leftover; i++) {
        shareCentsList[i % n] += 1;
      }
    } else {
      const base = Math.floor(totalCents / n);
      const remainder = totalCents % n;
      for (let i = 0; i < n; i++) {
        shareCentsList.push(base + (i < remainder ? 1 : 0));
      }
    }
    const shares = uniqueBoarders.map((row, idx) => ({
      tenantId: row.occ.tenantId,
      tenantName: row.tenantName,
      roomId: room.id,
      occupancyId: row.occ.id,
      daysStayed: row.daysStayed,
      daysInMonth,
      shareAmount: fromCents(shareCentsList[idx])
    }));
    return {
      room,
      period,
      monthStart,
      monthEnd,
      daysInMonth,
      splitMode,
      totalCents,
      totalAmount: fromCents(totalCents),
      prevReading,
      currReading,
      ratePerKwh,
      shares
    };
  }
  previewElectricitySplit(input) {
    const existing = (this.state.electricityPeriods || []).find(
      (ep) => ep.roomId === input.roomId && ep.period === input.period.slice(0, 7)
    );
    const computed = this.computeElectricitySplitShares(input);
    return {
      roomId: computed.room.id,
      roomNumber: computed.room.roomNumber,
      roomTitle: computed.room.title,
      period: computed.period,
      inputMode: input.inputMode,
      splitMode: computed.splitMode,
      totalAmount: computed.totalAmount,
      prevReading: computed.prevReading,
      currReading: computed.currReading,
      ratePerKwh: computed.ratePerKwh,
      alreadyPublished: existing?.status === "published",
      shares: computed.shares
    };
  }
  publishElectricitySplit(input, adminId) {
    if (!this.state.electricityPeriods) this.state.electricityPeriods = [];
    const ym = input.period.trim().slice(0, 7);
    const existing = this.state.electricityPeriods.find(
      (ep) => ep.roomId === input.roomId && ep.period === ym
    );
    if (existing && existing.status === "published") {
      throw new Error(
        `Electricity for this room and period (${ym}) is already published and locked. Issue an adjustment bill or credit note instead.`
      );
    }
    const computed = this.computeElectricitySplitShares(input);
    for (const share of computed.shares) {
      const dup = this.state.invoices.some((inv) => {
        if (inv.status !== "issued") return false;
        const invTenantId = inv.tenantId || this.state.leases.find((l) => l.id === inv.leaseId)?.tenantId;
        const invPeriod = inv.period || inv.billingMonth.slice(0, 7);
        const invType = inv.type || "rent";
        return invTenantId === share.tenantId && invType === "electricity" && invPeriod === ym;
      });
      if (dup) {
        throw new Error(
          `${share.tenantName} already has an electricity bill for ${ym}. Void the conflicting bill first.`
        );
      }
    }
    const settings = this.getSettings();
    const dueDayStr = String(Math.max(1, Math.min(28, settings.dueDay || 5))).padStart(2, "0");
    const candidateDue = `${ym}-${dueDayStr}`;
    const today = todayISODate();
    const dueDate = candidateDue >= today ? candidateDue : addDaysISO(today, 5);
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const totalDays = computed.shares.reduce((s, sh) => s + sh.daysStayed, 0);
    let creditAppliedTotalCents = 0;
    for (const share of computed.shares) {
      const lease = this.state.leases.find(
        (l) => l.tenantId === share.tenantId && l.roomId === computed.room.id && l.status === "active"
      ) || this.state.leases.find((l) => l.tenantId === share.tenantId);
      const breakdown = computed.splitMode === "prorated" ? `Room ${computed.room.roomNumber} electricity (${ym}): ${formatPhp(
        computed.totalAmount
      )} \xD7 ${share.daysStayed}/${totalDays} days = ${formatPhp(share.shareAmount)}` : `Room ${computed.room.roomNumber} electricity (${ym}): ${formatPhp(
        computed.totalAmount
      )} \xF7 ${computed.shares.length} = ${formatPhp(share.shareAmount)}`;
      const seqStr = String(this.state.invoiceSeq++).padStart(5, "0");
      const invoiceNumber = `ELEC-${ym.replace("-", "")}-${seqStr}`;
      const invoiceId = crypto4.randomUUID();
      this.state.invoices.unshift({
        id: invoiceId,
        invoiceNumber,
        leaseId: lease?.id || "",
        tenantId: share.tenantId,
        roomId: computed.room.id,
        type: "electricity",
        period: ym,
        rateSnapshot: computed.totalAmount,
        breakdown,
        billingMonth: computed.monthStart,
        dueDate,
        amountDue: share.shareAmount,
        rentAmount: 0,
        waterAmount: 0,
        electricityAmount: share.shareAmount,
        otherAmount: 0,
        status: "issued",
        notes: breakdown,
        createdAt: now,
        createdBy: adminId,
        updatedAt: now,
        updatedBy: adminId
      });
      creditAppliedTotalCents += this.applyAvailableCreditsToBill(share.tenantId, invoiceId, now);
    }
    const periodRecord = {
      id: existing?.id || crypto4.randomUUID(),
      roomId: computed.room.id,
      roomNumber: computed.room.roomNumber,
      roomTitle: computed.room.title,
      period: ym,
      inputMode: input.inputMode,
      splitMode: computed.splitMode,
      totalAmount: computed.totalAmount,
      prevReading: computed.prevReading,
      currReading: computed.currReading,
      ratePerKwh: computed.ratePerKwh,
      status: "published",
      publishedBy: adminId,
      publishedAt: now,
      shares: computed.shares,
      createdAt: existing?.createdAt || now
    };
    if (existing) {
      const idx = this.state.electricityPeriods.findIndex((ep) => ep.id === existing.id);
      this.state.electricityPeriods[idx] = periodRecord;
    } else {
      this.state.electricityPeriods.unshift(periodRecord);
    }
    this.addAuditLog({
      actorId: adminId,
      action: "electricity_published",
      entityType: "electricity_period",
      entityId: periodRecord.id,
      summary: `Published & locked Room ${computed.room.roomNumber} electricity for ${ym}: ${formatPhp(
        computed.totalAmount
      )} split across ${computed.shares.length} boarder(s).`
    });
    this.persist();
    return {
      periodRecord: this.listElectricityPeriods().find((ep) => ep.id === periodRecord.id),
      createdBillsCount: computed.shares.length,
      creditAppliedTotal: fromCents(creditAppliedTotalCents)
    };
  }
  runDataIntegrityCheck() {
    const activePaymentIds = this.getActivePaymentIdSet();
    const allInvoices = this.listInvoices();
    const overpaidDetails = [];
    for (const inv of allInvoices) {
      if (inv.status === "void") continue;
      if (toCents(inv.amountPaid) > toCents(inv.amountDue)) {
        overpaidDetails.push(
          `${inv.invoiceNumber} (${inv.tenantName}): paid ${formatPhp(inv.amountPaid)} > due ${formatPhp(inv.amountDue)}`
        );
      }
    }
    const paymentMismatchDetails = [];
    for (const pay of this.state.payments) {
      if (pay.status === "voided") continue;
      const allocSumCents = (this.state.paymentAllocations || []).filter((a) => a.paymentId === pay.id).reduce((sum, a) => sum + toCents(a.amount), 0);
      const creditCents = toCents(pay.creditAmount || 0);
      const refundedCents = toCents(pay.refundedAmount || 0);
      const payCents = toCents(pay.amount);
      if (allocSumCents + creditCents + refundedCents !== payCents) {
        paymentMismatchDetails.push(
          `Payment ${pay.id.slice(0, 8)}: allocations (${formatPhp(fromCents(allocSumCents))}) + credit (${formatPhp(fromCents(creditCents))}) + refunded (${formatPhp(fromCents(refundedCents))}) != amount (${formatPhp(pay.amount)})`
        );
      }
    }
    const dupMap = /* @__PURE__ */ new Map();
    for (const inv of this.state.invoices) {
      if (inv.status !== "issued") continue;
      const lease = this.state.leases.find((l) => l.id === inv.leaseId);
      const tenantId = inv.tenantId || lease?.tenantId || "unknown";
      const type = inv.type || "rent";
      const period = inv.period || inv.billingMonth.slice(0, 7);
      const key = `${tenantId}:${type}:${period}`;
      dupMap.set(key, (dupMap.get(key) || 0) + 1);
    }
    const duplicateDetails = [];
    for (const [key, count] of dupMap.entries()) {
      if (count > 1) {
        duplicateDetails.push(`Duplicate active bills (${count}x) for ${key}`);
      }
    }
    const creditLedgerDetails = [];
    const creditTenantIds = /* @__PURE__ */ new Set([
      ...this.state.tenants.map((t) => t.id),
      ...Object.keys(this.state.tenantCredits || {}),
      ...(this.state.tenantCreditLedger || []).map((e) => e.tenantId)
    ]);
    for (const tId of creditTenantIds) {
      const signedCents = this.getTenantCreditSignedCents(tId);
      if (signedCents < 0) {
        creditLedgerDetails.push(`Tenant ${tId.slice(0, 8)} has negative credit ledger sum (${formatPhp(fromCents(signedCents))}).`);
      }
      const cachedCents = this.state.tenantCredits?.[tId] || 0;
      if (cachedCents !== Math.max(0, signedCents)) {
        creditLedgerDetails.push(
          `Tenant ${tId.slice(0, 8)} cached credit (${formatPhp(fromCents(cachedCents))}) != ledger (${formatPhp(fromCents(signedCents))}).`
        );
      }
      const payCreditCents = this.state.payments.filter((p) => p.status !== "voided" && p.tenantId === tId).reduce((sum, p) => sum + toCents(p.creditAmount || 0), 0);
      if (payCreditCents !== Math.max(0, signedCents)) {
        creditLedgerDetails.push(
          `Tenant ${tId.slice(0, 8)} payment unallocated credits (${formatPhp(fromCents(payCreditCents))}) != ledger (${formatPhp(fromCents(signedCents))}).`
        );
      }
    }
    void activePaymentIds;
    const checks = [
      {
        id: "no_overpaid_bills",
        label: "No bill has amount paid greater than amount due",
        passed: overpaidDetails.length === 0,
        violationCount: overpaidDetails.length,
        details: overpaidDetails
      },
      {
        id: "payments_match_allocations_plus_credit",
        label: "Every approved payment equals allocations + remaining credit + refunded",
        passed: paymentMismatchDetails.length === 0,
        violationCount: paymentMismatchDetails.length,
        details: paymentMismatchDetails
      },
      {
        id: "unique_bill_per_boarder_type_period",
        label: "At most one active bill per boarder, type, and period",
        passed: duplicateDetails.length === 0,
        violationCount: duplicateDetails.length,
        details: duplicateDetails
      },
      {
        id: "credit_ledger_consistent",
        label: "Advance credit ledger is non-negative and matches payment credits",
        passed: creditLedgerDetails.length === 0,
        violationCount: creditLedgerDetails.length,
        details: creditLedgerDetails
      }
    ];
    return {
      checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
      passed: checks.every((c) => c.passed),
      checks
    };
  }
  voidInvoice(id, actorId) {
    const inv = this.state.invoices.find((i) => i.id === id);
    if (!inv) throw new Error("Bill not found.");
    const activePaidCents = this.getInvoicePaidCents(id);
    if (activePaidCents > 0) {
      throw new Error("Cannot void a bill that already has approved payments. Void the payment first.");
    }
    inv.status = "void";
    inv.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (actorId) {
      inv.updatedBy = actorId;
      this.addAuditLog({
        actorId,
        action: "bill_voided",
        entityType: "bill",
        entityId: id,
        summary: `Voided bill ${inv.invoiceNumber} (${formatPhp(inv.amountDue)}).`
      });
    }
    this.persist();
    return this.listInvoices().find((i) => i.id === id);
  }
  createCustomInvoice(input, actorId) {
    const lease = this.state.leases.find((l) => l.id === input.leaseId);
    if (!lease) throw new Error("Tenancy not found.");
    const ym = input.billingMonth.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(ym)) {
      throw new Error("Invalid billing month format. Expected YYYY-MM.");
    }
    const billingMonth = `${ym}-01`;
    const rent = input.rentAmount ?? input.amountDue;
    const water = input.waterAmount ?? 0;
    const electricity = input.electricityAmount ?? 0;
    const other = input.otherAmount ?? 0;
    const inferredType = input.type || (electricity > 0 && rent <= 0 ? "electricity" : other > 0 && rent <= 0 ? "other" : "rent");
    const dupTypedBill = this.state.invoices.some((i) => {
      if (i.status !== "issued") return false;
      const tId = i.tenantId || this.state.leases.find((l) => l.id === i.leaseId)?.tenantId;
      const iPeriod = i.period || i.billingMonth.slice(0, 7);
      const iType = i.type || "rent";
      return tId === lease.tenantId && iType === inferredType && iPeriod === ym;
    });
    if (dupTypedBill) {
      throw new Error(`An active ${inferredType} bill for this boarder in ${ym} already exists.`);
    }
    const seqStr = String(this.state.invoiceSeq++).padStart(5, "0");
    const invoiceNumber = `BILL-${ym.replace("-", "")}-${seqStr}`;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const room = this.state.rooms.find((r) => r.id === lease.roomId);
    const inv = {
      id: crypto4.randomUUID(),
      invoiceNumber,
      leaseId: input.leaseId,
      tenantId: lease.tenantId,
      roomId: lease.roomId,
      type: inferredType,
      period: ym,
      rateSnapshot: room?.ratePerHead ?? lease.monthlyRent,
      breakdown: input.notes?.trim() || null,
      billingMonth,
      dueDate: input.dueDate,
      amountDue: fromCents(toCents(input.amountDue)),
      rentAmount: rent,
      waterAmount: water,
      electricityAmount: electricity,
      otherAmount: other,
      status: "issued",
      notes: input.notes?.trim() || null,
      createdAt: now,
      createdBy: actorId,
      updatedAt: now,
      updatedBy: actorId
    };
    this.state.invoices.unshift(inv);
    this.applyAvailableCreditsToBill(lease.tenantId, inv.id, now);
    if (actorId) {
      this.addAuditLog({
        actorId,
        action: "bill_created",
        entityType: "bill",
        entityId: inv.id,
        summary: `Created ${inferredType} bill ${inv.invoiceNumber} for ${formatPhp(inv.amountDue)} (due ${inv.dueDate}).`
      });
    }
    this.persist();
    return this.listInvoices().find((i) => i.id === inv.id);
  }
  updateInvoiceAsAdmin(id, patch, actorId) {
    const inv = this.state.invoices.find((i) => i.id === id);
    if (!inv) throw new Error("Bill not found.");
    const activePaidCents = this.getInvoicePaidCents(id);
    if (patch.amountDue !== void 0 && toCents(patch.amountDue) < activePaidCents) {
      throw new Error(
        `Amount due cannot be lower than already approved payments (${formatPhp(fromCents(activePaidCents))}).`
      );
    }
    if (patch.status === "void" && activePaidCents > 0) {
      throw new Error("Cannot void a bill that already has approved payments.");
    }
    if (patch.dueDate !== void 0) inv.dueDate = patch.dueDate;
    if (patch.rentAmount !== void 0) inv.rentAmount = patch.rentAmount;
    if (patch.waterAmount !== void 0) inv.waterAmount = patch.waterAmount;
    if (patch.electricityAmount !== void 0) inv.electricityAmount = patch.electricityAmount;
    if (patch.otherAmount !== void 0) inv.otherAmount = patch.otherAmount;
    if (patch.amountDue !== void 0) inv.amountDue = fromCents(toCents(patch.amountDue));
    if (patch.notes !== void 0) inv.notes = patch.notes?.trim() || null;
    if (patch.status !== void 0) inv.status = patch.status;
    inv.updatedAt = (/* @__PURE__ */ new Date()).toISOString();
    if (actorId) {
      inv.updatedBy = actorId;
      this.addAuditLog({
        actorId,
        action: patch.status === "void" ? "bill_voided" : "bill_edited",
        entityType: "bill",
        entityId: inv.id,
        summary: `Updated bill ${inv.invoiceNumber} (${formatPhp(inv.amountDue)}, due ${inv.dueDate}).`
      });
    }
    this.persist();
    return this.listInvoices().find((i) => i.id === id);
  }
  deleteInvoiceAsAdmin(_id) {
    throw new Error("Bills cannot be deleted. Void an unpaid bill instead.");
  }
  listPayments(tenantIdFilter) {
    const allInvoices = this.listInvoices();
    const invMap = new Map(allInvoices.map((i) => [i.id, i]));
    const tenants = this.listTenants();
    const tenantMap = new Map(tenants.map((t) => [t.tenant.id, t]));
    const profileMap = new Map(this.state.profiles.map((p) => [p.id, p.fullName]));
    const allocsByPayment = /* @__PURE__ */ new Map();
    for (const a of this.state.paymentAllocations || []) {
      const inv = invMap.get(a.billId);
      const list = allocsByPayment.get(a.paymentId) || [];
      list.push({
        ...a,
        invoiceNumber: inv?.invoiceNumber || a.invoiceNumber || "Bill"
      });
      allocsByPayment.set(a.paymentId, list);
    }
    return this.state.payments.map((p) => {
      const inv = p.invoiceId ? invMap.get(p.invoiceId) : void 0;
      const resolvedTenantId = p.tenantId || inv?.tenantId;
      const ten = resolvedTenantId ? tenantMap.get(resolvedTenantId) : void 0;
      const allocs = allocsByPayment.get(p.id) || [];
      return {
        ...p,
        tenantId: resolvedTenantId,
        invoiceNumber: allocs.length > 1 ? allocs.map((a) => a.invoiceNumber).join(", ") : inv?.invoiceNumber || allocs[0]?.invoiceNumber || "Advance Credit",
        tenantName: inv?.tenantName || ten?.profile.fullName || "Boarder",
        roomNumber: inv?.roomNumber || ten?.activeLease?.roomNumber || "Room",
        recordedByName: profileMap.get(p.recordedBy) || "Admin",
        voidedByName: p.voidedBy ? profileMap.get(p.voidedBy) || "Admin" : null,
        status: p.status || "approved",
        allocations: allocs
      };
    }).filter((p) => !tenantIdFilter || p.tenantId === tenantIdFilter);
  }
  recordPayment(input) {
    const computed = this.listInvoices().find((i) => i.id === input.invoiceId);
    if (!computed) throw new Error("Bill not found.");
    if (computed.status === "void") throw new Error("Cannot record a payment on a voided bill.");
    if (computed.balance <= 0) throw new Error("This bill is already fully paid.");
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error("Payment amount must be greater than zero.");
    }
    const cleanRef = input.referenceNo?.trim() || null;
    if (cleanRef && this.isReferenceNoInUse(cleanRef)) {
      throw new Error(`Reference number "${cleanRef}" has already been used.`);
    }
    const tenantId = computed.tenantId;
    if (!tenantId) throw new Error("Boarder record not found for this bill.");
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const totalCents = toCents(input.amount);
    const paymentId = crypto4.randomUUID();
    const { allocations, appliedCents, creditCents } = this.applyPaymentAllocations(
      tenantId,
      totalCents,
      paymentId,
      now,
      input.invoiceId,
      input.recordedBy
    );
    const payment = {
      id: paymentId,
      tenantId,
      invoiceId: allocations[0]?.billId || input.invoiceId,
      amount: fromCents(totalCents),
      submittedAmount: fromCents(totalCents),
      approvedAmount: fromCents(totalCents),
      isCorrected: false,
      appliedAmount: fromCents(appliedCents),
      creditAmount: fromCents(creditCents),
      refundedAmount: 0,
      method: input.method,
      referenceNo: cleanRef,
      paidDate: input.paidDate || todayISODate(),
      paidAt: now,
      recordedBy: input.recordedBy,
      status: "approved",
      notes: input.notes?.trim() || null
    };
    this.state.payments.unshift(payment);
    this.addAuditLog({
      actorId: input.recordedBy,
      action: input.method === "cash" ? "payment_cash_recorded" : "payment_approved",
      entityType: "payment",
      entityId: payment.id,
      summary: `Recorded ${formatPhp(payment.amount)} (${input.method.replace("_", " ")}) for ${computed.tenantName || "boarder"}${creditCents > 0 ? ` \xB7 ${formatPhp(fromCents(creditCents))} saved as advance credit` : ""}.`
    });
    this.persist();
    return this.listPayments().find((p) => p.id === payment.id) || payment;
  }
  nextReceiptNumber() {
    const year = todayISODate().slice(0, 4);
    const seq = this.state.receiptSeq && this.state.receiptSeq >= 1 ? this.state.receiptSeq : 1;
    this.state.receiptSeq = seq + 1;
    return `RCT-${year}-${String(seq).padStart(4, "0")}`;
  }
  recordTenantCashPayment(input) {
    const tenant = this.listTenants().find((t) => t.tenant.id === input.tenantId);
    if (!tenant) throw new Error("Boarder not found.");
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error("Payment amount must be greater than \u20B10.");
    }
    const today = todayISODate();
    const paidDate = input.paidDate && /^\d{4}-\d{2}-\d{2}$/.test(input.paidDate) ? input.paidDate : today;
    if (paidDate > today) {
      throw new Error("Payment date cannot be in the future. Choose today or an earlier date.");
    }
    const monthlyRent = tenant.activeLease?.monthlyRent || 1500;
    const maxAllowed = Math.max(5e4, monthlyRent * 3);
    const totalCents = toCents(input.amount);
    if (totalCents > toCents(maxAllowed)) {
      throw new Error(
        `Maximum single cash payment allowed is ${formatPhp(maxAllowed)}. Split or lower the amount.`
      );
    }
    const openInvoices = this.listInvoices(input.tenantId).filter(
      (i) => i.status === "issued" && i.balance > 0
    );
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const paymentId = crypto4.randomUUID();
    const receiptNumber = this.nextReceiptNumber();
    const { allocations, appliedCents, creditCents, primaryBillId } = this.applyPaymentAllocations(
      input.tenantId,
      totalCents,
      paymentId,
      now,
      input.invoiceId || null,
      input.recordedBy
    );
    const payment = {
      id: paymentId,
      tenantId: input.tenantId,
      invoiceId: primaryBillId || openInvoices[0]?.id || "",
      amount: fromCents(totalCents),
      submittedAmount: fromCents(totalCents),
      approvedAmount: fromCents(totalCents),
      isCorrected: false,
      appliedAmount: fromCents(appliedCents),
      creditAmount: fromCents(creditCents),
      refundedAmount: 0,
      method: "cash",
      referenceNo: null,
      receiptNumber,
      paidDate,
      paidAt: now,
      recordedBy: input.recordedBy,
      status: "approved",
      notes: input.notes?.trim() || null
    };
    this.state.payments.unshift(payment);
    const newCreditBalance = this.getTenantCreditBalance(input.tenantId);
    if (!this.state.tenantNotifications) this.state.tenantNotifications = [];
    const notification = {
      id: crypto4.randomUUID(),
      tenantId: input.tenantId,
      title: "Cash payment received",
      body: appliedCents > 0 && creditCents > 0 ? `${formatPhp(payment.amount)} cash received (${receiptNumber}). ${formatPhp(fromCents(appliedCents))} applied to balance; credit balance: ${formatPhp(newCreditBalance)}.` : creditCents > 0 ? `${formatPhp(payment.amount)} cash received (${receiptNumber}). Credit balance: ${formatPhp(newCreditBalance)}.` : `${formatPhp(payment.amount)} cash received (${receiptNumber}) and applied to your balance.`,
      receiptNumber,
      paymentId: payment.id,
      isRead: false,
      createdAt: now
    };
    this.state.tenantNotifications.unshift(notification);
    this.addAuditLog({
      actorId: input.recordedBy,
      action: "payment_cash_recorded",
      entityType: "payment",
      entityId: payment.id,
      summary: `Recorded cash payment ${receiptNumber} of ${formatPhp(payment.amount)} for ${tenant.profile.fullName}${allocations.length > 0 ? ` across ${allocations.length} bill(s)` : ""}${creditCents > 0 ? ` (${formatPhp(fromCents(creditCents))} saved as advance credit)` : ""}.`
    });
    this.persist();
    const enrichedPayment = this.listPayments().find((p) => p.id === payment.id) || payment;
    return {
      payment: enrichedPayment,
      receiptNumber,
      creditAmount: enrichedPayment.creditAmount ?? 0,
      newCreditBalance,
      notification
    };
  }
  voidPaymentAsAdmin(paymentId, adminId, reason) {
    const cleanReason = reason.trim();
    if (!cleanReason) {
      throw new Error("Enter a reason before voiding this payment.");
    }
    const payment = this.state.payments.find((p) => p.id === paymentId);
    if (!payment) throw new Error("Payment record not found.");
    if (payment.status === "voided") {
      throw new Error("This payment has already been voided.");
    }
    if (toCents(payment.refundedAmount || 0) > 0) {
      throw new Error(
        `Cannot void this payment because ${formatPhp(
          payment.refundedAmount || 0
        )} of its credit was already refunded.`
      );
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const creditAllocationsReversedNewestFirst = (this.state.paymentAllocations || []).filter((a) => a.paymentId === payment.id && a.fromCredit).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    for (const entry of this.state.tenantCreditLedger || []) {
      if (entry.paymentId === payment.id && !entry.reversed) {
        entry.reversed = true;
        entry.reversedAt = now;
      }
    }
    payment.status = "voided";
    payment.voidedAt = now;
    payment.voidedBy = adminId;
    payment.voidReason = cleanReason;
    if (payment.tenantId) {
      this.syncTenantCreditsMap(payment.tenantId);
    }
    const reversedBillsNote = creditAllocationsReversedNewestFirst.length > 0 ? ` Reversed credit allocations newest-first on ${creditAllocationsReversedNewestFirst.map((a) => `${a.invoiceNumber || a.billId.slice(0, 8)} (${formatPhp(a.amount)})`).join(", ")}.` : "";
    this.addAuditLog({
      actorId: adminId,
      action: "payment_voided",
      entityType: "payment",
      entityId: payment.id,
      summary: `Voided payment ${formatPhp(payment.amount)}${payment.receiptNumber ? ` (${payment.receiptNumber})` : payment.referenceNo ? ` (Ref: ${payment.referenceNo})` : ""}. Reason: ${cleanReason}.${reversedBillsNote}`
    });
    this.persist();
    return this.listPayments().find((p) => p.id === payment.id);
  }
  updatePaymentAsAdmin(_id, _patch) {
    throw new Error("Recorded payments cannot be edited. Void with a reason instead.");
  }
  deletePayment(_id) {
    throw new Error("Payment records cannot be deleted. Use Void payment instead.");
  }
  // ---- Payment Proofs (User uploads proof -> OCR pre-check -> Admin verifies & allocates FIFO or credits) ----
  listPaymentProofs(tenantIdFilter, viewerSub) {
    const proofs = this.state.paymentProofs || [];
    const invoices = this.listInvoices();
    const invMap = new Map(invoices.map((i) => [i.id, i]));
    const tenants = this.listTenants();
    const tenantMap = new Map(tenants.map((t) => [t.tenant.id, t]));
    const profileMap = new Map(this.state.profiles.map((p) => [p.id, p.fullName]));
    const paymentMap = new Map(this.state.payments.map((p) => [p.id, p]));
    const allocsByPayment = /* @__PURE__ */ new Map();
    for (const a of this.state.paymentAllocations || []) {
      const inv = invMap.get(a.billId);
      const arr = allocsByPayment.get(a.paymentId) || [];
      arr.push({ ...a, invoiceNumber: inv?.invoiceNumber || a.invoiceNumber || "Bill" });
      allocsByPayment.set(a.paymentId, arr);
    }
    return proofs.filter((pr) => !tenantIdFilter || pr.tenantId === tenantIdFilter).map((pr) => {
      const inv = pr.invoiceId ? invMap.get(pr.invoiceId) : void 0;
      const ten = tenantMap.get(pr.tenantId);
      const linkedPayment = pr.paymentId ? paymentMap.get(pr.paymentId) : void 0;
      const allocs = pr.paymentId ? allocsByPayment.get(pr.paymentId) || [] : [];
      const signedUrl = viewerSub && pr.proofImageUrl ? signProofAccessPath(pr.proofImageUrl, viewerSub, 300) : pr.proofImageUrl;
      return {
        ...pr,
        submittedAmount: pr.submittedAmount ?? pr.amount,
        approvedAmount: pr.approvedAmount ?? linkedPayment?.amount ?? null,
        isCorrected: pr.isCorrected ?? linkedPayment?.isCorrected ?? false,
        creditSaved: pr.creditSaved ?? (linkedPayment ? linkedPayment.creditAmount ?? 0 : 0),
        proofImageUrl: signedUrl,
        invoiceNumber: allocs.length > 0 ? allocs.map((a) => a.invoiceNumber).join(", ") : inv?.invoiceNumber || pr.invoiceNumber || "Advance payment (no bill yet)",
        tenantName: inv?.tenantName || ten?.profile.fullName || "Boarder",
        roomNumber: inv?.roomNumber || ten?.activeLease?.roomNumber || "Room",
        reviewedByName: pr.reviewedBy ? profileMap.get(pr.reviewedBy) || "Admin" : null,
        rejectReason: pr.rejectReason ?? (pr.status === "rejected" ? pr.adminNotes : null),
        allocations: allocs,
        flags: pr.flags || []
      };
    });
  }
  canAccessProofFile(filePathUrl, authSub, authRole) {
    if (authRole === "admin" || this.getUserRole(authSub) === "admin") return true;
    const tenant = this.getTenantByProfileId(authSub);
    if (!tenant) return false;
    const normalized = filePathUrl.trim().split("?")[0];
    return (this.state.paymentProofs || []).some(
      (pr) => pr.tenantId === tenant.id && (pr.proofImageUrl || "").split("?")[0] === normalized
    );
  }
  submitPaymentProof(input) {
    const tenant = this.listTenants().find((t) => t.tenant.id === input.tenantId);
    if (!tenant) throw new Error("Boarder record not found.");
    const openBills = this.listInvoices(input.tenantId).filter(
      (i) => i.status === "issued" && i.balance > 0
    );
    let selectedBill;
    const cleanInvoiceId = input.invoiceId && input.invoiceId !== "advance" && input.invoiceId !== "auto" ? input.invoiceId : null;
    if (cleanInvoiceId) {
      selectedBill = openBills.find((i) => i.id === cleanInvoiceId);
      if (!selectedBill) {
        const anyBill = this.listInvoices(input.tenantId).find((i) => i.id === cleanInvoiceId);
        if (!anyBill) throw new Error("Selected bill was not found for your account.");
        if (anyBill.status === "void") throw new Error("Cannot submit payment for a voided bill.");
        throw new Error("Selected bill is already fully paid.");
      }
    }
    if (!Number.isFinite(input.amount) || input.amount <= 0) {
      throw new Error("Payment amount must be greater than zero.");
    }
    const monthlyRent = tenant.activeLease?.monthlyRent || 1500;
    const maxAdvance = Math.max(5e4, monthlyRent * 3);
    const amountCents = toCents(input.amount);
    if (amountCents > toCents(maxAdvance)) {
      throw new Error(
        `Maximum single advance/payment amount is ${formatPhp(maxAdvance)} to prevent accidental typos.`
      );
    }
    const isOnlineMethod = input.method === "gcash" || input.method === "maya" || input.method === "bank_transfer";
    const cleanRef = input.referenceNo?.trim() || null;
    if (isOnlineMethod && !cleanRef) {
      throw new Error("Reference number is required for online payments.");
    }
    if (cleanRef && this.isReferenceNoInUse(cleanRef)) {
      throw new Error(
        `Reference number "${cleanRef}" has already been submitted. Duplicate receipts cannot be used.`
      );
    }
    const cleanImageUrl = input.proofImageUrl?.trim().split("?")[0] || null;
    if (isOnlineMethod && !cleanImageUrl) {
      throw new Error("Please upload a payment receipt image (PNG or JPG under 5 MB).");
    }
    const paidDate = input.paidDate && /^\d{4}-\d{2}-\d{2}$/.test(input.paidDate) ? input.paidDate : todayISODate();
    if (paidDate > todayISODate()) {
      throw new Error("Payment date cannot be in the future.");
    }
    const submittedAmount = fromCents(amountCents);
    const ocr = input.ocr || null;
    const flags = isOnlineMethod ? evaluatePaymentOcrFlags({
      ocr,
      submittedAmount,
      submittedPaidDate: paidDate,
      todayPH: todayISODate(),
      method: input.method,
      methodConfigs: this.listPaymentMethods(false)
    }) : [];
    const invoiceLabel = selectedBill ? selectedBill.invoiceNumber : input.invoiceId === "advance" || openBills.length === 0 ? "Advance payment (no bill yet)" : "Open Bills (Oldest First)";
    const proof = {
      id: crypto4.randomUUID(),
      invoiceId: selectedBill?.id || null,
      invoiceNumber: invoiceLabel,
      tenantId: input.tenantId,
      tenantName: tenant.profile.fullName,
      roomNumber: selectedBill?.roomNumber || tenant.activeLease?.roomNumber || "Room",
      amount: submittedAmount,
      submittedAmount,
      approvedAmount: null,
      isCorrected: false,
      creditSaved: 0,
      method: input.method,
      referenceNo: cleanRef,
      paidDate,
      proofImageUrl: cleanImageUrl,
      notes: input.notes?.trim() || null,
      status: "pending",
      adminNotes: null,
      rejectReason: null,
      submittedAt: (/* @__PURE__ */ new Date()).toISOString(),
      reviewedBy: null,
      reviewedAt: null,
      paymentId: null,
      ocrText: ocr?.ocrText || null,
      ocrAmount: ocr?.ocrAmount ?? null,
      ocrReference: ocr?.ocrReference ?? null,
      ocrDate: ocr?.ocrDate ?? null,
      ocrTime: ocr?.ocrTime ?? null,
      ocrSender: ocr?.ocrSender ?? null,
      ocrReceiver: ocr?.ocrReceiver ?? null,
      ocrConfidence: ocr?.ocrConfidence ?? null,
      flags
    };
    if (!this.state.paymentProofs) this.state.paymentProofs = [];
    this.state.paymentProofs.unshift(proof);
    this.addAuditLog({
      actorId: tenant.profile.id,
      action: "payment_submitted",
      entityType: "payment_proof",
      entityId: proof.id,
      summary: `${tenant.profile.fullName} submitted ${formatPhp(proof.amount)} via ${proof.method.replace("_", " ")}${cleanRef ? ` (Ref: ${cleanRef})` : ""}${!selectedBill && openBills.length === 0 ? " [Advance payment]" : ""}${flags.length > 0 ? ` \xB7 Flags: ${flags.map((f) => f.label).join(", ")}` : ""}.`
    });
    const notif = {
      id: crypto4.randomUUID(),
      type: "payment",
      title: `Pending Payment Review \xB7 ${proof.tenantName}`,
      body: `${proof.tenantName} (${proof.roomNumber}) reported ${formatPhp(proof.amount)} via ${proof.method.replace(
        "_",
        " "
      )}${cleanRef ? ` \xB7 Ref ${cleanRef}` : ""}${flags.length > 0 ? ` \xB7 Check: ${flags.map((f) => f.label).join(", ")}` : ""}.`,
      referenceId: proof.id,
      isRead: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.notifications.unshift(notif);
    this.persist();
    broadcastNotification("notification", notif);
    return this.listPaymentProofs().find((p) => p.id === proof.id);
  }
  reviewPaymentProof(proofId, decision, adminUserId, options) {
    if (!this.state.paymentProofs) this.state.paymentProofs = [];
    const proof = this.state.paymentProofs.find((p) => p.id === proofId);
    if (!proof) throw new Error("Payment submission not found.");
    if (proof.status !== "pending") {
      throw new Error(`This payment was already ${proof.status}.`);
    }
    const noteText = options?.adminNotes?.trim() || null;
    if (decision === "rejected" && !noteText) {
      throw new Error("Please enter a rejection reason.");
    }
    const now = (/* @__PURE__ */ new Date()).toISOString();
    if (decision === "rejected") {
      proof.status = "rejected";
      proof.adminNotes = noteText;
      proof.rejectReason = noteText;
      proof.reviewedBy = adminUserId;
      proof.reviewedAt = now;
      this.addAuditLog({
        actorId: adminUserId,
        action: "payment_rejected",
        entityType: "payment_proof",
        entityId: proof.id,
        summary: `Rejected ${formatPhp(proof.amount)} submission from ${proof.tenantName || "boarder"}. Reason: ${noteText}`
      });
      this.persist();
      return {
        proof: this.listPaymentProofs().find((p) => p.id === proofId)
      };
    }
    const submittedAmount = proof.submittedAmount ?? proof.amount;
    const confirmedAmount = options?.amount !== void 0 && Number.isFinite(options.amount) && options.amount > 0 ? options.amount : submittedAmount;
    const totalCents = toCents(confirmedAmount);
    if (totalCents <= 0) {
      throw new Error("Approved payment amount must be greater than zero.");
    }
    const tenant = this.listTenants().find((t) => t.tenant.id === proof.tenantId);
    const maxAllowed = Math.max(5e4, (tenant?.activeLease?.monthlyRent || 1500) * 3);
    if (totalCents > toCents(maxAllowed)) {
      throw new Error(
        `Approved amount exceeds maximum allowed single payment (${formatPhp(maxAllowed)}).`
      );
    }
    const submittedCents = toCents(submittedAmount);
    const isCorrected = totalCents !== submittedCents;
    const approvedAmount = fromCents(totalCents);
    const paymentId = crypto4.randomUUID();
    const { allocations, appliedCents, creditCents, primaryBillId } = this.applyPaymentAllocations(
      proof.tenantId,
      totalCents,
      paymentId,
      now,
      proof.invoiceId,
      adminUserId
    );
    const payment = {
      id: paymentId,
      tenantId: proof.tenantId,
      invoiceId: primaryBillId,
      amount: approvedAmount,
      submittedAmount,
      approvedAmount,
      isCorrected,
      appliedAmount: fromCents(appliedCents),
      creditAmount: fromCents(creditCents),
      refundedAmount: 0,
      method: proof.method,
      referenceNo: proof.referenceNo || null,
      paidDate: proof.paidDate || isoDateInPH(proof.submittedAt),
      paidAt: now,
      recordedBy: adminUserId,
      status: "approved",
      proofId: proof.id,
      notes: noteText || proof.notes || null
    };
    proof.status = "approved";
    proof.submittedAmount = submittedAmount;
    proof.approvedAmount = approvedAmount;
    proof.amount = approvedAmount;
    proof.isCorrected = isCorrected;
    proof.creditSaved = fromCents(creditCents);
    proof.adminNotes = noteText;
    proof.rejectReason = null;
    proof.reviewedBy = adminUserId;
    proof.reviewedAt = now;
    proof.paymentId = payment.id;
    this.state.payments.unshift(payment);
    const correctionNote = isCorrected ? ` [Amount corrected: submitted ${formatPhp(submittedAmount)} \u2192 confirmed ${formatPhp(approvedAmount)}]` : "";
    const creditMessage = creditCents > 0 ? `${formatPhp(fromCents(creditCents))} saved as advance credit.` : null;
    this.addAuditLog({
      actorId: adminUserId,
      action: "payment_approved",
      entityType: "payment",
      entityId: payment.id,
      summary: `Approved ${formatPhp(payment.amount)}${correctionNote} (${proof.method.replace("_", " ")}${proof.referenceNo ? `, Ref: ${proof.referenceNo}` : ""}) for ${proof.tenantName || "boarder"}${allocations.length > 0 ? ` across ${allocations.length} bill(s)` : ""}${creditCents > 0 ? ` \xB7 ${formatPhp(fromCents(creditCents))} saved as advance credit` : ""}.`
    });
    this.persist();
    return {
      proof: this.listPaymentProofs().find((p) => p.id === proofId),
      payment: this.listPayments().find((p) => p.id === payment.id),
      creditMessage
    };
  }
  // ---- Announcements ----
  listAnnouncements(includeTenantsOnly = true) {
    const items = (this.state.announcements || []).filter((a) => includeTenantsOnly || (a.audience || "public") === "public").map((a) => ({ ...a, audience: a.audience || "public" }));
    return items.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
  }
  createAnnouncement(input) {
    if (!this.state.announcements) this.state.announcements = [];
    const item = {
      id: crypto4.randomUUID(),
      title: input.title.trim(),
      body: input.body.trim(),
      category: input.category,
      audience: input.audience || "public",
      isPinned: Boolean(input.isPinned),
      photoUrl: input.photoUrl?.trim() || null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.announcements.unshift(item);
    this.persist();
    broadcastPublicUpdate("announcements_updated", { action: "created", id: item.id, ts: Date.now() });
    return item;
  }
  updateAnnouncement(id, patch) {
    const item = (this.state.announcements || []).find((a) => a.id === id);
    if (!item) throw new Error("Announcement not found.");
    if (patch.title !== void 0) item.title = patch.title.trim();
    if (patch.body !== void 0) item.body = patch.body.trim();
    if (patch.category !== void 0) item.category = patch.category;
    if (patch.audience !== void 0) item.audience = patch.audience;
    if (patch.isPinned !== void 0) item.isPinned = patch.isPinned;
    if (patch.photoUrl !== void 0) item.photoUrl = patch.photoUrl?.trim() || null;
    this.persist();
    broadcastPublicUpdate("announcements_updated", { action: "updated", id, ts: Date.now() });
    return item;
  }
  deleteAnnouncement(id) {
    this.state.announcements = (this.state.announcements || []).filter((a) => a.id !== id);
    this.persist();
    broadcastPublicUpdate("announcements_updated", { action: "deleted", id, ts: Date.now() });
  }
  // ---- Maintenance Tickets ----
  listTickets(tenantIdFilter) {
    const leases = this.listLeases();
    const tenants = this.listTenants();
    const tenantNameMap = new Map(tenants.map((t) => [t.tenant.id, t.profile.fullName]));
    const roomMap = new Map(this.state.rooms.map((r) => [r.id, r]));
    void leases;
    return this.state.tickets.filter((t) => !tenantIdFilter || t.tenantId === tenantIdFilter).map((t) => ({
      ...t,
      tenantName: tenantNameMap.get(t.tenantId) || "Boarder",
      roomNumber: roomMap.get(t.roomId)?.roomNumber || "Room"
    }));
  }
  createTicket(input) {
    const hasActiveLease = this.state.leases.some(
      (l) => l.tenantId === input.tenantId && l.roomId === input.roomId && l.status === "active"
    );
    if (!hasActiveLease) {
      throw new Error("Maintenance tickets can only be submitted for a room you actively rent.");
    }
    const ticket = {
      id: crypto4.randomUUID(),
      tenantId: input.tenantId,
      roomId: input.roomId,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      priority: input.priority,
      status: "open",
      photoUrl: input.photoUrl?.trim() || null,
      adminNotes: null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      resolvedAt: null
    };
    this.state.tickets.unshift(ticket);
    const room = this.state.rooms.find((r) => r.id === input.roomId);
    const notif = {
      id: crypto4.randomUUID(),
      type: "ticket",
      title: `New Maintenance Ticket \xB7 ${room?.roomNumber || "Room"}`,
      body: `${ticket.title} (${ticket.priority} priority)`,
      referenceId: ticket.id,
      isRead: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.notifications.unshift(notif);
    this.persist();
    broadcastNotification("notification", notif);
    return this.listTickets().find((t) => t.id === ticket.id);
  }
  updateTicketAsTenant(id, tenantId, patch) {
    const ticket = this.state.tickets.find((t) => t.id === id);
    if (!ticket || ticket.tenantId !== tenantId) {
      throw new Error("Ticket not found.");
    }
    if (ticket.status !== "open") {
      throw new Error("Only open maintenance tickets can be edited.");
    }
    if (patch.title !== void 0) ticket.title = patch.title.trim();
    if (patch.description !== void 0) ticket.description = patch.description.trim();
    if (patch.category !== void 0) ticket.category = patch.category;
    if (patch.priority !== void 0) ticket.priority = patch.priority;
    if (patch.photoUrl !== void 0) ticket.photoUrl = patch.photoUrl?.trim() || null;
    this.persist();
    return this.listTickets().find((t) => t.id === id);
  }
  createTicketAsAdmin(input) {
    const tenant = this.state.tenants.find((t) => t.id === input.tenantId);
    if (!tenant) throw new Error("Boarder record not found.");
    const room = this.state.rooms.find((r) => r.id === input.roomId);
    if (!room) throw new Error("Room not found.");
    const status = input.status || "open";
    const ticket = {
      id: crypto4.randomUUID(),
      tenantId: input.tenantId,
      roomId: input.roomId,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      priority: input.priority,
      status,
      photoUrl: input.photoUrl?.trim() || null,
      adminNotes: input.adminNotes?.trim() || null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      resolvedAt: status === "resolved" || status === "closed" ? (/* @__PURE__ */ new Date()).toISOString() : null
    };
    this.state.tickets.unshift(ticket);
    this.persist();
    return this.listTickets().find((t) => t.id === ticket.id);
  }
  updateTicketAsAdmin(id, patch) {
    const ticket = this.state.tickets.find((t) => t.id === id);
    if (!ticket) throw new Error("Ticket not found.");
    if (patch.roomId !== void 0) ticket.roomId = patch.roomId;
    if (patch.title !== void 0) ticket.title = patch.title.trim();
    if (patch.description !== void 0) ticket.description = patch.description.trim();
    if (patch.category !== void 0) ticket.category = patch.category;
    if (patch.photoUrl !== void 0) ticket.photoUrl = patch.photoUrl?.trim() || null;
    if (patch.status !== void 0) {
      ticket.status = patch.status;
      if (patch.status === "resolved" || patch.status === "closed") {
        ticket.resolvedAt = ticket.resolvedAt || (/* @__PURE__ */ new Date()).toISOString();
      } else {
        ticket.resolvedAt = null;
      }
    }
    if (patch.adminNotes !== void 0) ticket.adminNotes = patch.adminNotes?.trim() || null;
    if (patch.priority !== void 0) ticket.priority = patch.priority;
    this.persist();
    return this.listTickets().find((t) => t.id === id);
  }
  deleteTicket(id, actorRole, tenantId) {
    const ticket = this.state.tickets.find((t) => t.id === id);
    if (!ticket) throw new Error("Maintenance request not found.");
    if (actorRole !== "admin") {
      if (ticket.tenantId !== tenantId) throw new Error("Not authorized.");
      if (ticket.status !== "open") throw new Error("Only open maintenance requests can be cancelled.");
      ticket.status = "cancelled";
      ticket.resolvedAt = (/* @__PURE__ */ new Date()).toISOString();
      this.persist();
      return;
    }
    this.state.tickets = this.state.tickets.filter((t) => t.id !== id);
    this.persist();
  }
  // ---- Inquiries, Viewing Appointments, & Reservations + Instant Notifications ----
  listInquiries() {
    const roomMap = new Map(this.state.rooms.map((r) => [r.id, r]));
    return this.state.inquiries.map((inq) => {
      const room = inq.roomId ? roomMap.get(inq.roomId) : void 0;
      return {
        ...inq,
        roomNumber: room?.roomNumber || null,
        roomTitle: room?.title || null,
        propertyCategory: room?.propertyCategory || null
      };
    });
  }
  listInquiriesByEmail(email) {
    const normalized = email.trim().toLowerCase();
    return this.listInquiries().filter((i) => i.email.toLowerCase() === normalized);
  }
  lookupPublicInquiry(referenceCode, email) {
    const normRef = referenceCode.trim().toUpperCase();
    const normEmail = email.trim().toLowerCase();
    const match = this.listInquiries().find(
      (i) => i.referenceCode.toUpperCase() === normRef && i.email.toLowerCase() === normEmail
    );
    if (!match) return null;
    return {
      referenceCode: match.referenceCode,
      inquiryType: match.inquiryType,
      roomNumber: match.roomNumber || null,
      roomTitle: match.roomTitle || null,
      preferredDate: match.preferredDate,
      preferredTime: match.preferredTime,
      serviceTopic: match.serviceTopic,
      status: match.status,
      adminNotes: match.adminNotes,
      createdAt: match.createdAt
    };
  }
  createInquiry(input, emailRecipient) {
    const room = input.roomId ? this.getRoomById(input.roomId) : void 0;
    if (input.roomId && !room) {
      throw new Error("Selected room was not found.");
    }
    if (room) {
      if (room.status === "closed") {
        throw new Error(`Room ${room.roomNumber} is currently hidden/closed.`);
      }
      if (room.status === "maintenance" && input.inquiryType !== "service_inquiry") {
        throw new Error(`Room ${room.roomNumber} is currently under maintenance and not open for booking.`);
      }
      if (input.inquiryType === "reservation" && (room.bedsFree ?? 0) <= 0) {
        throw new Error(`Room ${room.roomNumber} is currently full and cannot accept a bed reservation.`);
      }
    }
    const ym = (/* @__PURE__ */ new Date()).toISOString().slice(0, 7).replace("-", "");
    const seq = String(this.state.inquirySeq++).padStart(4, "0");
    const referenceCode = `ARC-${ym}-${seq}`;
    const inquiry = {
      id: crypto4.randomUUID(),
      referenceCode,
      inquiryType: input.inquiryType,
      roomId: input.roomId,
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      preferredDate: input.preferredDate || null,
      preferredTime: input.preferredTime || null,
      serviceTopic: input.serviceTopic?.trim() || null,
      message: input.message.trim(),
      status: "pending",
      adminNotes: null,
      emailStatus: "logged_preview",
      emailRecipient,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.inquiries.unshift(inquiry);
    const typeTitle = inquiry.inquiryType === "appointment" ? "New Viewing Appointment" : inquiry.inquiryType === "reservation" ? "New Unit Reservation Request" : "New Service Inquiry";
    const roomSnippet = room ? ` for ${room.roomNumber} (${room.title})` : "";
    const scheduleSnippet = inquiry.preferredDate ? ` on ${inquiry.preferredDate}${inquiry.preferredTime ? " at " + inquiry.preferredTime : ""}` : "";
    const notif = {
      id: crypto4.randomUUID(),
      type: inquiry.inquiryType === "service_inquiry" ? "inquiry" : inquiry.inquiryType,
      title: `${typeTitle} \xB7 ${referenceCode}`,
      body: `${inquiry.fullName} submitted a ${inquiry.inquiryType.replace("_", " ")}${roomSnippet}${scheduleSnippet}.`,
      referenceId: inquiry.id,
      isRead: false,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.state.notifications.unshift(notif);
    this.persist();
    broadcastNotification("notification", notif);
    broadcastNotification("inquiry", this.listInquiries().find((i) => i.id === inquiry.id));
    return this.listInquiries().find((i) => i.id === inquiry.id);
  }
  updateInquiryEmailResult(id, emailStatus, outboxEntry) {
    const inq = this.state.inquiries.find((i) => i.id === id);
    if (inq) {
      inq.emailStatus = emailStatus;
    }
    this.state.emailOutbox.unshift({
      id: crypto4.randomUUID(),
      ...outboxEntry,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    });
    this.persist();
  }
  updateInquiryStatus(id, status, adminNotes) {
    return this.updateInquiryAsAdmin(id, { status, adminNotes });
  }
  updateInquiryAsAdmin(id, patch) {
    const inq = this.state.inquiries.find((i) => i.id === id);
    if (!inq) throw new Error("Inquiry not found.");
    if (patch.inquiryType !== void 0) inq.inquiryType = patch.inquiryType;
    if (patch.roomId !== void 0) inq.roomId = patch.roomId;
    if (patch.fullName !== void 0) inq.fullName = patch.fullName.trim();
    if (patch.email !== void 0) inq.email = patch.email.trim();
    if (patch.phone !== void 0) inq.phone = patch.phone.trim();
    if (patch.preferredDate !== void 0) inq.preferredDate = patch.preferredDate || null;
    if (patch.preferredTime !== void 0) inq.preferredTime = patch.preferredTime || null;
    if (patch.serviceTopic !== void 0) inq.serviceTopic = patch.serviceTopic?.trim() || null;
    if (patch.message !== void 0) inq.message = patch.message.trim();
    if (patch.status !== void 0) inq.status = patch.status;
    if (patch.adminNotes !== void 0) inq.adminNotes = patch.adminNotes?.trim() || null;
    this.persist();
    return this.listInquiries().find((i) => i.id === id);
  }
  deleteInquiry(id) {
    this.state.inquiries = this.state.inquiries.filter((i) => i.id !== id);
    this.persist();
  }
  cancelInquiryAsTenant(id, email) {
    const normEmail = email.trim().toLowerCase();
    const inq = this.state.inquiries.find((i) => i.id === id);
    if (!inq) throw new Error("Inquiry or booking not found.");
    if (inq.email.trim().toLowerCase() !== normEmail) {
      throw new Error("Not authorized to cancel this request.");
    }
    if (inq.status !== "pending") {
      throw new Error("Only pending inquiries or bookings can be cancelled.");
    }
    this.state.inquiries = this.state.inquiries.filter((i) => i.id !== id);
    this.persist();
  }
  // ---- Notifications & Email Outbox ----
  listNotifications() {
    return [...this.state.notifications];
  }
  markNotificationRead(id) {
    const notif = this.state.notifications.find((n) => n.id === id);
    if (notif) {
      notif.isRead = true;
      this.persist();
    }
  }
  markAllNotificationsRead() {
    for (const n of this.state.notifications) {
      n.isRead = true;
    }
    this.persist();
  }
  listTenantNotifications(tenantId) {
    return (this.state.tenantNotifications || []).filter((n) => n.tenantId === tenantId).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  markAllTenantNotificationsRead(tenantId) {
    for (const n of this.state.tenantNotifications || []) {
      if (n.tenantId === tenantId) n.isRead = true;
    }
    this.persist();
  }
  listEmailOutbox() {
    return [...this.state.emailOutbox];
  }
  // ---- Dashboard KPIs & Reports ----
  getDashboardKpis() {
    const todayStr = todayISODate();
    const in30Days = addDaysISO(todayStr, 30);
    const monthPrefix = todayStr.slice(0, 7);
    const activeRooms = this.listRooms(false);
    const totalRooms = activeRooms.length;
    const totalBeds = activeRooms.reduce((sum, r) => sum + r.capacity, 0);
    const activeLeases = this.state.leases.filter((l) => l.status === "active").length;
    const occupiedBeds = activeRooms.reduce((sum, r) => sum + (r.occupants || 0), 0);
    const vacantBeds = Math.max(0, totalBeds - occupiedBeds);
    const occupancyRate = totalBeds > 0 ? Math.round(occupiedBeds / totalBeds * 100) : 0;
    const leasesExpiring30d = this.state.leases.filter(
      (l) => l.status === "active" && l.endDate <= in30Days
    ).length;
    const computedInvoices = this.listInvoices();
    const unpaidList = computedInvoices.filter(
      (i) => ["unpaid", "partial", "for_verification", "overdue"].includes(i.paymentStatus)
    );
    const outstandingBalance = fromCents(
      unpaidList.reduce((sum, i) => sum + toCents(i.balance), 0)
    );
    const unpaidInvoicesCount = unpaidList.length;
    const overdueInvoices = computedInvoices.filter((i) => i.paymentStatus === "overdue").length;
    const activePayments = this.state.payments.filter((p) => p.status !== "voided");
    const collectedThisMonth = fromCents(
      activePayments.filter((p) => isoDateInPH(p.paidAt).startsWith(monthPrefix)).reduce((sum, p) => sum + toCents(p.amount), 0)
    );
    const openTickets = this.state.tickets.filter(
      (t) => t.status === "open" || t.status === "in_progress"
    ).length;
    const pendingInquiries = this.state.inquiries.filter((i) => i.status === "pending").length;
    const pendingApplications = (this.state.applications || []).filter(
      (a) => a.status === "pending"
    ).length;
    const pendingProofs = (this.state.paymentProofs || []).filter((p) => p.status === "pending").length;
    const [ty, tm] = todayStr.split("-").map(Number);
    const monthlyRevenue = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(ty, tm - 1 - i, 1));
      const ym = d.toISOString().slice(0, 7);
      const label = d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" });
      const amount = fromCents(
        activePayments.filter((p) => isoDateInPH(p.paidAt).startsWith(ym)).reduce((sum, p) => sum + toCents(p.amount), 0)
      );
      monthlyRevenue.push({ month: label, amount });
    }
    return {
      totalRooms,
      totalBeds,
      occupiedBeds,
      vacantBeds,
      occupancyRate,
      activeLeases,
      leasesExpiring30d,
      outstandingBalance,
      unpaidInvoicesCount,
      overdueInvoices,
      collectedThisMonth,
      openTickets,
      pendingInquiries,
      pendingApplications,
      pendingProofs,
      monthlyRevenue
    };
  }
  getReports(fromDate, toDate) {
    const activeRooms = this.listRooms(false);
    const totalBeds = activeRooms.reduce((sum, r) => sum + r.capacity, 0);
    const occupiedBeds = activeRooms.reduce((sum, r) => sum + (r.occupants || 0), 0);
    const vacantBeds = Math.max(0, totalBeds - occupiedBeds);
    const occupancyRate = totalBeds > 0 ? Math.round(occupiedBeds / totalBeds * 100) : 0;
    const allPayments = this.listPayments().filter((p) => p.status !== "voided");
    const filteredPayments = allPayments.filter((p) => {
      const paidDate = isoDateInPH(p.paidAt);
      if (fromDate && paidDate < fromDate) return false;
      if (toDate && paidDate > toDate) return false;
      return true;
    });
    const totalCollected = fromCents(
      filteredPayments.reduce((sum, p) => sum + toCents(p.amount), 0)
    );
    const unpaidBillsList = this.listInvoices().filter(
      (inv) => ["unpaid", "partial", "for_verification", "overdue"].includes(inv.paymentStatus)
    );
    const totalUnpaid = fromCents(
      unpaidBillsList.reduce((sum, b) => sum + toCents(b.balance), 0)
    );
    return {
      occupancy: {
        totalRooms: activeRooms.length,
        totalBeds,
        occupiedBeds,
        vacantBeds,
        occupancyRate,
        rooms: activeRooms.map((r) => ({
          id: r.id,
          roomNumber: r.roomNumber,
          title: r.title,
          status: r.status,
          capacity: r.capacity,
          occupants: r.occupants || 0,
          bedsFree: r.bedsFree || 0,
          monthlyRate: r.monthlyRate
        }))
      },
      collections: {
        fromDate: fromDate || null,
        toDate: toDate || null,
        totalCollected,
        payments: filteredPayments
      },
      unpaidBills: {
        totalUnpaid,
        bills: unpaidBillsList
      }
    };
  }
  exportBackupSnapshot() {
    const sanitizedProfiles = this.state.profiles.map((p) => ({
      id: p.id,
      fullName: p.fullName,
      email: p.email,
      phone: p.phone,
      avatarUrl: p.avatarUrl || null,
      birthdate: p.birthdate || null,
      address: p.address || null,
      role: p.role,
      isActive: p.isActive !== false,
      acceptedTermsAt: p.acceptedTermsAt || null,
      createdAt: p.createdAt,
      lastLoginAt: p.lastLoginAt || null
    }));
    return {
      exportedAt: (/* @__PURE__ */ new Date()).toISOString(),
      application: this.getSettings().businessName,
      location: this.getSettings().address,
      settings: this.getSettings(),
      profiles: sanitizedProfiles,
      dormitelles: this.state.dormitelles || [],
      tenants: this.state.tenants,
      rooms: this.state.rooms,
      utilities: this.state.utilities,
      roomUtilities: this.state.roomUtilities,
      applications: this.state.applications || [],
      leases: this.state.leases,
      occupancies: this.state.occupancies || [],
      moveOutRequests: this.state.moveOutRequests || [],
      invoices: this.state.invoices,
      electricityPeriods: this.state.electricityPeriods || [],
      rentRunLogs: this.state.rentRunLogs || [],
      payments: this.state.payments,
      paymentAllocations: this.state.paymentAllocations || [],
      paymentProofs: this.state.paymentProofs || [],
      paymentMethods: this.state.paymentMethods || [],
      auditLogs: this.state.auditLogs || [],
      tenantCredits: this.state.tenantCredits || {},
      tickets: this.state.tickets,
      inquiries: this.state.inquiries,
      announcements: this.state.announcements || []
    };
  }
};
var store = new DormitoryStore();

// server.ts
registerTokenVersionResolver((id) => store.getTokenVersion(id));
registerProfileActiveResolver((id) => store.isProfileActive(id));
registerAdminEmailResolver(() => store.getAuthorizedAdminEmail());
var app = express();
app.set("trust proxy", 1);
app.use(cookieParser());
var IS_VERCEL = Boolean(process.env.VERCEL);
var UPLOADS_DIR = IS_VERCEL ? path4.join(os3.tmpdir(), getDataSlug(), "uploads") : path4.resolve(process.cwd(), "data", "uploads");
var ROOMS_UPLOAD_DIR = path4.join(UPLOADS_DIR, "rooms");
var PROOFS_UPLOAD_DIR = path4.join(UPLOADS_DIR, "proofs");
var QR_UPLOAD_DIR = path4.join(UPLOADS_DIR, "qr");
var REPAIRS_UPLOAD_DIR = path4.join(UPLOADS_DIR, "repairs");
var AVATARS_UPLOAD_DIR = path4.join(UPLOADS_DIR, "avatars");
fs4.mkdirSync(ROOMS_UPLOAD_DIR, { recursive: true });
fs4.mkdirSync(PROOFS_UPLOAD_DIR, { recursive: true });
fs4.mkdirSync(QR_UPLOAD_DIR, { recursive: true });
fs4.mkdirSync(REPAIRS_UPLOAD_DIR, { recursive: true });
fs4.mkdirSync(AVATARS_UPLOAD_DIR, { recursive: true });
app.use("/uploads/rooms", express.static(ROOMS_UPLOAD_DIR, { maxAge: "7d" }));
app.use("/uploads/qr", express.static(QR_UPLOAD_DIR, { maxAge: "7d" }));
app.use("/uploads/repairs", express.static(REPAIRS_UPLOAD_DIR, { maxAge: "7d" }));
app.use("/uploads/avatars", express.static(AVATARS_UPLOAD_DIR, { maxAge: "7d" }));
function detectImageExtension(buf) {
  if (buf.length >= 8 && buf[0] === 137 && buf[1] === 80 && buf[2] === 78 && buf[3] === 71 && buf[4] === 13 && buf[5] === 10 && buf[6] === 26 && buf[7] === 10) {
    return "png";
  }
  if (buf.length >= 3 && buf[0] === 255 && buf[1] === 216 && buf[2] === 255) {
    return "jpg";
  }
  if (buf.length >= 12 && buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") {
    return "webp";
  }
  return null;
}
function handleBase64ImageUpload(body, targetDir, publicPrefix, options) {
  const maxBytes = options?.maxBytes ?? 5 * 1024 * 1024;
  const allowWebp = options?.allowWebp ?? true;
  const errorMsg = options?.errorMsg || "Please select a valid image file (PNG or JPG).";
  const parsed = z.object({
    dataUrl: z.string().min(32),
    fileName: z.string().max(180).optional()
  }).safeParse(body);
  if (!parsed.success) {
    return { status: 400, payload: { error: errorMsg } };
  }
  const match = parsed.data.dataUrl.match(/^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return { status: 400, payload: { error: errorMsg } };
  }
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0 || buffer.length > maxBytes) {
    return { status: 400, payload: { error: errorMsg } };
  }
  const ext = detectImageExtension(buffer);
  if (!ext || !allowWebp && ext === "webp") {
    return { status: 400, payload: { error: errorMsg } };
  }
  const fileName = `${crypto5.randomUUID()}.${ext}`;
  const targetPath = path4.resolve(targetDir, fileName);
  if (!targetPath.startsWith(targetDir + path4.sep)) {
    return { status: 400, payload: { error: "Invalid upload file path." } };
  }
  fs4.mkdirSync(targetDir, { recursive: true });
  fs4.writeFileSync(targetPath, buffer);
  return { status: 201, payload: { url: `${publicPrefix}/${fileName}` } };
}
function handlePaymentProofUpload(body) {
  const errMsg = "Upload a valid payment receipt image (JPG or PNG only) under 5 MB.";
  const parsed = z.object({
    dataUrl: z.string().min(20),
    fileName: z.string().max(180).optional()
  }).safeParse(body);
  if (!parsed.success) {
    return { status: 400, payload: { error: errMsg } };
  }
  const match = parsed.data.dataUrl.match(/^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return { status: 400, payload: { error: errMsg } };
  }
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    return { status: 400, payload: { error: errMsg } };
  }
  const ext = detectImageExtension(buffer);
  if (ext !== "png" && ext !== "jpg") {
    return { status: 400, payload: { error: errMsg } };
  }
  const fileName = `${crypto5.randomUUID()}.${ext}`;
  const targetPath = path4.resolve(PROOFS_UPLOAD_DIR, fileName);
  if (!targetPath.startsWith(PROOFS_UPLOAD_DIR + path4.sep)) {
    return { status: 400, payload: { error: "Invalid upload file path." } };
  }
  fs4.mkdirSync(PROOFS_UPLOAD_DIR, { recursive: true });
  fs4.writeFileSync(targetPath, buffer);
  return { status: 201, payload: { url: `/api/files/proofs/${fileName}` }, buffer };
}
app.post("/api/admin/uploads/room-image", express.json({ limit: "8mb" }), requireAdmin, (req, res) => {
  const result = handleBase64ImageUpload(req.body, ROOMS_UPLOAD_DIR, "/uploads/rooms", {
    maxBytes: 5 * 1024 * 1024,
    allowWebp: true,
    errorMsg: "Upload a valid photo (PNG, JPG, or WebP) under 5 MB."
  });
  res.status(result.status).json(result.payload);
});
app.delete("/api/admin/uploads/room-image", requireAdmin, (req, res) => {
  const rawUrl = typeof req.body?.url === "string" && req.body.url || typeof req.query?.url === "string" && req.query.url || "";
  const cleanPath = rawUrl.trim().split("?")[0];
  if (!cleanPath.startsWith("/uploads/rooms/")) {
    res.status(400).json({ error: "Invalid room image path." });
    return;
  }
  const fileName = cleanPath.slice("/uploads/rooms/".length);
  if (!/^[a-zA-Z0-9._-]+\.(png|jpg|jpeg|webp)$/i.test(fileName)) {
    res.status(400).json({ error: "Invalid room image file name." });
    return;
  }
  if (store.isRoomImageReferenced(cleanPath)) {
    res.status(409).json({ error: "This image is still used by an active listing or notice." });
    return;
  }
  const targetPath = path4.resolve(ROOMS_UPLOAD_DIR, fileName);
  if (!targetPath.startsWith(ROOMS_UPLOAD_DIR + path4.sep)) {
    res.status(400).json({ error: "Invalid upload file path." });
    return;
  }
  if (fs4.existsSync(targetPath)) {
    fs4.unlinkSync(targetPath);
  }
  res.json({ deleted: true });
});
app.post("/api/admin/uploads/payment-qr", express.json({ limit: "8mb" }), requireAdmin, (req, res) => {
  const result = handleBase64ImageUpload(req.body, QR_UPLOAD_DIR, "/uploads/qr", {
    maxBytes: 5 * 1024 * 1024,
    allowWebp: true,
    errorMsg: "Upload a valid QR image (PNG, JPG, or WebP) under 5 MB."
  });
  res.status(result.status).json(result.payload);
});
app.post("/api/tenant/uploads/payment-proof", express.json({ limit: "8mb" }), requireTenant, async (req, res) => {
  const result = handlePaymentProofUpload(req.body);
  if (result.status !== 201 || !result.buffer || !result.payload.url) {
    res.status(result.status).json(result.payload);
    return;
  }
  const ocr = await scanReceiptBuffer(result.buffer, result.payload.url);
  res.status(201).json({
    ...result.payload,
    ocr
  });
});
app.post("/api/tenant/uploads/repair-image", express.json({ limit: "8mb" }), requireTenant, (req, res) => {
  const result = handleBase64ImageUpload(req.body, REPAIRS_UPLOAD_DIR, "/uploads/repairs");
  res.status(result.status).json(result.payload);
});
app.post("/api/tenant/uploads/avatar", express.json({ limit: "4mb" }), requireTenant, (req, res) => {
  const result = handleBase64ImageUpload(req.body, AVATARS_UPLOAD_DIR, "/uploads/avatars", {
    maxBytes: 2 * 1024 * 1024,
    allowWebp: false,
    errorMsg: "Upload a JPG or PNG photo under 2 MB."
  });
  res.status(result.status).json(result.payload);
});
app.get(["/api/files/proofs/:filename", "/uploads/proofs/:filename"], (req, res) => {
  const rawName = String(req.params.filename || "");
  if (!/^[a-zA-Z0-9._-]+\.(png|jpg|jpeg)$/.test(rawName)) {
    res.status(400).json({ error: "Invalid file name." });
    return;
  }
  const urlCandidates = [`/api/files/proofs/${rawName}`, `/uploads/proofs/${rawName}`];
  const sigSub = typeof req.query.sub === "string" ? req.query.sub : "";
  const sigExp = typeof req.query.exp === "string" ? req.query.exp : "";
  const sigToken = typeof req.query.sig === "string" ? req.query.sig : "";
  let viewerSub = null;
  let viewerRole = null;
  if (sigSub || sigExp || sigToken) {
    if (!verifyProofAccessSignature(rawName, sigSub, sigExp, sigToken)) {
      res.status(403).json({ error: "Receipt link has expired or signature is invalid." });
      return;
    }
    viewerSub = sigSub;
    viewerRole = store.getUserRole(sigSub);
  } else {
    const bearer = extractBearer(req);
    const cookieToken = req.cookies?.[ADMIN_SESSION_COOKIE] || req.cookies?.[TENANT_SESSION_COOKIE];
    const token = bearer || cookieToken || null;
    if (!token) {
      res.status(401).json({ error: "Authentication required." });
      return;
    }
    const payload = verifySessionToken(token);
    if (!payload) {
      res.status(401).json({ error: "Session expired or invalid." });
      return;
    }
    viewerSub = payload.sub;
    viewerRole = payload.role;
  }
  const allowed = urlCandidates.some(
    (url) => store.canAccessProofFile(url, viewerSub, viewerRole)
  );
  if (!allowed) {
    res.status(403).json({ error: "Not authorized to view this payment receipt." });
    return;
  }
  const targetPath = path4.resolve(PROOFS_UPLOAD_DIR, rawName);
  if (!targetPath.startsWith(PROOFS_UPLOAD_DIR + path4.sep) || !fs4.existsSync(targetPath)) {
    res.status(404).json({ error: "Payment proof file not found." });
    return;
  }
  res.setHeader("Cache-Control", "private, no-store, max-age=0");
  res.sendFile(targetPath);
});
app.use(express.json({ limit: "1mb" }));
app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    supabase: getSupabaseStatus(),
    smtpConfigured: isSmtpConfigured(),
    notifyConfigured: Boolean(getAdminNotifyEmail2())
  });
});
app.get("/api/public/config", async (req, res) => {
  const providerStatus = await resolveAuthProviderStatus();
  res.json({
    appName: store.getSettings().businessName || getAppName(),
    siteUrl: getSiteUrl(req),
    preRegPrefix: getPreRegCodePrefix(),
    googleOAuthEnabled: providerStatus.googleOAuthEnabled,
    directGoogleEnabled: providerStatus.directGoogleEnabled,
    supabaseConfigured: providerStatus.supabaseConfigured,
    supabaseGoogleEnabled: providerStatus.supabaseGoogleEnabled,
    supabaseReachable: providerStatus.supabaseReachable,
    adminPasscodeRequired: Boolean(getAdminPasscode()),
    missingEnvVars: providerStatus.missingEnvVars,
    missingEnvByCategory: providerStatus.missingEnvByCategory
  });
});
app.get("/api/public/rooms", (_req, res) => {
  res.json({ rooms: store.listRooms(false) });
});
app.get("/api/public/dormitelles", (_req, res) => {
  res.json({ dormitelles: store.listDormitelles(false) });
});
app.get("/api/public/settings", (_req, res) => {
  res.json({ settings: store.getSettings() });
});
app.get("/api/public/payment-methods", (_req, res) => {
  res.json({ paymentMethods: store.listPaymentMethods(true) });
});
app.get("/api/public/live", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
  res.write(`event: connected
data: ${JSON.stringify({ ts: Date.now() })}

`);
  const keepAlive = setInterval(() => {
    res.write(": ping\n\n");
  }, 25e3);
  const unsubscribe = subscribePublicUpdates((event, data) => {
    res.write(`event: ${event}
data: ${JSON.stringify(data)}

`);
  });
  req.on("close", () => {
    clearInterval(keepAlive);
    unsubscribe();
  });
});
app.get("/api/public/utilities", (_req, res) => {
  res.json({ utilities: store.listUtilities() });
});
app.get("/api/public/announcements", (_req, res) => {
  res.json({ announcements: store.listAnnouncements(false) });
});
app.get("/api/map/search", async (req, res) => {
  const parsed = z.string().trim().min(2).max(120).safeParse(req.query.q);
  if (!parsed.success) {
    res.json({ results: [] });
    return;
  }
  const query = parsed.data;
  const fetchNominatim = async (countryLimited) => {
    const params = new URLSearchParams({
      format: "jsonv2",
      addressdetails: "1",
      limit: "6",
      q: query
    });
    if (countryLimited) params.set("countrycodes", "ph");
    const resp = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: {
        "User-Agent": `ResidencePortal/1.0 (${getSiteUrl(req)})`,
        Accept: "application/json"
      },
      signal: AbortSignal.timeout(4500)
    });
    if (!resp.ok) return [];
    return await resp.json();
  };
  try {
    let raw = await fetchNominatim(true);
    if (!Array.isArray(raw) || raw.length === 0) {
      raw = await fetchNominatim(false);
    }
    const results = (raw || []).map((item) => ({
      label: item.display_name || item.name || query,
      shortName: item.name || (item.display_name ? item.display_name.split(",")[0] : query),
      lat: Number(item.lat),
      lng: Number(item.lon)
    })).filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));
    res.json({ results });
  } catch {
    res.json({ results: [] });
  }
});
var inquirySchema = z.object({
  inquiryType: z.enum(["appointment", "reservation", "service_inquiry"]),
  roomId: z.string().uuid().nullable().optional(),
  fullName: z.string().trim().min(2, "Full name is required").max(120).optional(),
  phone: z.string().trim().min(6, "Phone number is required").max(40),
  preferredDate: z.string().trim().nullable().optional(),
  preferredTime: z.string().trim().nullable().optional(),
  serviceTopic: z.string().trim().max(120).nullable().optional(),
  message: z.string().trim().min(5, "Please include a short message").max(2e3)
});
app.post("/api/inquiries", requireTenant, async (req, res) => {
  const parsed = inquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid inquiry submission." });
    return;
  }
  const profile = store.getProfileById(req.auth.sub);
  if (!profile) {
    res.status(401).json({ error: "Renter account not found. Please sign in again." });
    return;
  }
  const data = parsed.data;
  const recipient = getAdminNotifyEmail2();
  let created;
  try {
    created = store.createInquiry(
      {
        inquiryType: data.inquiryType,
        roomId: data.roomId ?? null,
        fullName: data.fullName || profile.fullName,
        email: profile.email,
        phone: data.phone,
        preferredDate: data.preferredDate || null,
        preferredTime: data.preferredTime || null,
        serviceTopic: data.serviceTopic || null,
        message: data.message
      },
      recipient
    );
  } catch (err) {
    res.status(400).json({ error: err.message });
    return;
  }
  const roomLabel = created.roomNumber ? `${created.roomNumber} \xB7 ${created.roomTitle}` : null;
  const emailResult = await dispatchInquiryEmail(created, roomLabel);
  store.updateInquiryEmailResult(created.id, emailResult.emailStatus, emailResult.outboxEntry);
  void syncInquiryToSupabase({ ...created, emailStatus: emailResult.emailStatus });
  res.status(201).json({
    inquiry: { ...created, emailStatus: emailResult.emailStatus },
    emailDelivery: emailResult.outboxEntry.deliveryMode
  });
});
app.post("/api/public/inquiry-status", (req, res) => {
  const parsed = z.object({
    referenceCode: z.string().trim().min(4, "Reference code is required").max(40),
    email: z.string().trim().email("Valid email address is required")
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Reference code and email are required." });
    return;
  }
  const match = store.lookupPublicInquiry(parsed.data.referenceCode, parsed.data.email);
  if (!match) {
    res.status(404).json({ error: "No booking or inquiry matched that reference code and email." });
    return;
  }
  res.json({ inquiry: match });
});
var TENANT_SESSION_COOKIE = "res_tenant_session";
var ADMIN_SESSION_COOKIE = "res_admin_session";
var emailOtpChallenges = /* @__PURE__ */ new Map();
function pruneExpiredOtpChallenges() {
  const now = Date.now();
  for (const [id, entry] of emailOtpChallenges.entries()) {
    if (entry.expiresAt <= now) {
      emailOtpChallenges.delete(id);
    }
  }
}
function sanitizePublicProfile(profile) {
  const copy = { ...profile };
  delete copy.preRegCode;
  return copy;
}
async function createAndDispatchEmailOtp(params) {
  pruneExpiredOtpChallenges();
  const normalizedEmail = params.email.trim().toLowerCase();
  const id = crypto5.randomUUID();
  const code = String(crypto5.randomInt(1e5, 1e6));
  const now = Date.now();
  emailOtpChallenges.set(id, {
    id,
    purpose: params.purpose,
    email: normalizedEmail,
    codeHash: hashResetToken(`${id}:${code}`),
    expiresAt: now + 10 * 60 * 1e3,
    attemptsLeft: 5,
    resendAvailableAt: now + 30 * 1e3,
    fullName: params.fullName,
    avatarUrl: params.avatarUrl ?? null,
    registrationType: params.registrationType,
    preRegCode: params.preRegCode
  });
  const businessName = store.getSettings().businessName || getAppName();
  const outbox = await sendVerificationCodeEmail(normalizedEmail, code, params.purpose, businessName);
  store.logOutboxEntry(outbox);
  return {
    challengeToken: id,
    email: normalizedEmail,
    expiresInSec: 600,
    deliveryMode: outbox.deliveryMode
  };
}
function verifyAndConsumeEmailOtp(challengeToken, expectedPurpose, code, expectedEmail) {
  pruneExpiredOtpChallenges();
  const entry = emailOtpChallenges.get(challengeToken);
  if (!entry || entry.purpose !== expectedPurpose || entry.expiresAt <= Date.now()) {
    throw new Error("Verification code has expired or is invalid. Request a new code.");
  }
  if (expectedEmail && !safeCompareStrings(entry.email, expectedEmail.trim().toLowerCase())) {
    throw new Error("Email address does not match the verification code sent.");
  }
  const cleanCode = code.trim();
  const expectedHash = hashResetToken(`${entry.id}:${cleanCode}`);
  if (!/^\d{6}$/.test(cleanCode) || !safeCompareStrings(entry.codeHash, expectedHash)) {
    entry.attemptsLeft -= 1;
    if (entry.attemptsLeft <= 0) {
      emailOtpChallenges.delete(challengeToken);
      throw new Error("Too many incorrect verification attempts. Request a new 6-digit code.");
    }
    throw new Error(`Incorrect 6-digit verification code. ${entry.attemptsLeft} attempt(s) left.`);
  }
  emailOtpChallenges.delete(challengeToken);
  return entry;
}
function isHttpsRequest(res) {
  const req = res.req;
  if (!req) return false;
  if (req.secure) return true;
  const forwardedProto = req.headers["x-forwarded-proto"];
  if (typeof forwardedProto === "string") {
    return forwardedProto.split(",")[0].trim().toLowerCase() === "https";
  }
  return false;
}
function setSessionCookie(res, role, token) {
  clearSessionCookie(res, role === "admin" ? "user" : "admin");
  const cookieName = role === "admin" ? ADMIN_SESSION_COOKIE : TENANT_SESSION_COOKIE;
  const maxAgeSec = 12 * 60 * 60;
  const attrs = isHttpsRequest(res) ? "HttpOnly; Secure; SameSite=None; Partitioned" : "HttpOnly; SameSite=Lax";
  res.append("Set-Cookie", `${cookieName}=${encodeURIComponent(token)}; Path=/; Max-Age=${maxAgeSec}; ${attrs}`);
}
function clearSessionCookie(res, role) {
  const cookieName = role === "admin" ? ADMIN_SESSION_COOKIE : TENANT_SESSION_COOKIE;
  const attrs = isHttpsRequest(res) ? "HttpOnly; Secure; SameSite=None; Partitioned" : "HttpOnly; SameSite=Lax";
  res.append(
    "Set-Cookie",
    `${cookieName}=; Path=/; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT; ${attrs}`
  );
}
async function resolveAuthProviderStatus() {
  const { url, anonKey } = getPublicSupabaseConfig();
  const envDiag = getAuthEnvDiagnostics();
  const supabaseConfigured = Boolean(url && anonKey);
  const directGoogleEnabled = Boolean(
    process.env.GOOGLE_CLIENT_ID?.trim() && process.env.GOOGLE_CLIENT_SECRET?.trim()
  );
  let supabaseGoogleEnabled = false;
  let supabaseReachable = false;
  if (supabaseConfigured) {
    try {
      const resp = await fetch(`${url.replace(/\/$/, "")}/auth/v1/settings`, {
        headers: { apikey: anonKey },
        signal: AbortSignal.timeout(3500)
      });
      if (resp.ok) {
        supabaseReachable = true;
        const settings = await resp.json();
        supabaseGoogleEnabled = Boolean(settings?.external?.google);
      }
    } catch {
      supabaseReachable = false;
      supabaseGoogleEnabled = false;
    }
  }
  return {
    googleOAuthEnabled: Boolean(supabaseConfigured && supabaseGoogleEnabled || directGoogleEnabled),
    directGoogleEnabled,
    supabaseConfigured,
    supabaseGoogleEnabled,
    supabaseReachable,
    supabaseUrl: url || null,
    supabaseAnonKey: anonKey || null,
    missingEnvVars: envDiag.missing,
    missingEnvByCategory: {
      clientSupabase: envDiag.missingClientSupabase,
      serverSupabase: envDiag.missingServerSupabase,
      googleOAuth: envDiag.missingGoogleOAuth,
      adminConfig: envDiag.missingAdminConfig
    }
  };
}
app.get("/api/auth/providers", async (_req, res) => {
  res.json(await resolveAuthProviderStatus());
});
var directGoogleOAuthMeta = /* @__PURE__ */ new Map();
app.get("/api/auth/google", (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    const missing = [
      !clientId ? "GOOGLE_CLIENT_ID" : null,
      !clientSecret ? "GOOGLE_CLIENT_SECRET" : null
    ].filter((v) => Boolean(v));
    if (req.query.format === "json") {
      res.status(503).json({
        error: `Google OAuth is not configured on the server. Missing environment variable(s): ${missing.join(", ")}.`
      });
      return;
    }
    res.redirect(`/auth/callback?error_description=${encodeURIComponent(`Google OAuth is not configured. Missing: ${missing.join(", ")}.`)}`);
    return;
  }
  const intent = req.query.intent === "admin" ? "admin" : "tenant";
  const mode = req.query.mode === "register" ? "register" : "login";
  const acceptedAgreement = req.query.acceptedAgreement === "true";
  const registrationType = req.query.registrationType === "pre_registered" ? "pre_registered" : "new";
  const preRegCode = typeof req.query.preRegCode === "string" ? req.query.preRegCode.trim() : void 0;
  const rawReturnTo = typeof req.query.returnTo === "string" ? req.query.returnTo : "";
  const returnTo = rawReturnTo.startsWith("/") ? rawReturnTo : intent === "admin" ? "/admin" : "/portal";
  const { state, nonce } = createOAuthState();
  const forwardedProto = req.headers["x-forwarded-proto"];
  const proto = typeof forwardedProto === "string" && forwardedProto.trim() ? forwardedProto.split(",")[0].trim() : req.protocol || "http";
  const reqHost = (req.get("x-forwarded-host") || req.get("host") || "").trim();
  const baseOrigin = reqHost ? `${proto}://${reqHost}`.replace(/\/+$/, "") : getSiteUrl(req).replace(/\/+$/, "");
  const redirectUri = `${baseOrigin}/api/auth/google/callback`;
  const now = Date.now();
  for (const [k, v] of directGoogleOAuthMeta.entries()) {
    if (now - v.createdAt > 10 * 60 * 1e3) directGoogleOAuthMeta.delete(k);
  }
  directGoogleOAuthMeta.set(state, {
    intent,
    mode,
    acceptedAgreement,
    registrationType,
    preRegCode,
    returnTo,
    redirectUri,
    createdAt: now
  });
  const cookieAttrs = isHttpsRequest(res) ? "HttpOnly; Secure; SameSite=Lax" : "HttpOnly; SameSite=Lax";
  res.append(
    "Set-Cookie",
    `${STATE_COOKIE_NAME}=${encodeURIComponent(nonce)}; Path=/; Max-Age=600; ${cookieAttrs}`
  );
  const authParams = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
    access_type: "online"
  });
  const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?${authParams.toString()}`;
  if (req.query.format === "json") {
    res.json({ url: googleAuthUrl });
    return;
  }
  res.redirect(googleAuthUrl);
});
app.get("/api/auth/google/callback", async (req, res) => {
  const errParam = typeof req.query.error === "string" ? req.query.error : "";
  if (errParam) {
    res.redirect(`/auth/callback?error=${encodeURIComponent(errParam)}`);
    return;
  }
  const code = typeof req.query.code === "string" ? req.query.code : "";
  const state = typeof req.query.state === "string" ? req.query.state : "";
  const cookieNonce = req.cookies?.[STATE_COOKIE_NAME];
  const meta = directGoogleOAuthMeta.get(state);
  directGoogleOAuthMeta.delete(state);
  if (!code || !state || !consumeOAuthState(state, cookieNonce) || !meta) {
    res.redirect("/auth/callback?error=invalid_grant");
    return;
  }
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim() || "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim() || "";
  if (!clientId || !clientSecret) {
    res.redirect("/auth/callback?error=provider_not_enabled");
    return;
  }
  try {
    const tokenResp = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: meta.redirectUri,
        grant_type: "authorization_code"
      }).toString()
    });
    const tokenData = await tokenResp.json().catch(() => ({}));
    if (!tokenResp.ok || !tokenData.access_token) {
      res.redirect(
        `/auth/callback?error=${encodeURIComponent(tokenData.error_description || tokenData.error || "oauth_exchange_failed")}`
      );
      return;
    }
    const userResp = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` }
    });
    const googleUser = await userResp.json().catch(() => ({}));
    if (!userResp.ok || !googleUser.email || googleUser.email_verified === false) {
      res.redirect("/auth/callback?error=email_not_confirmed");
      return;
    }
    const normalizedEmail = googleUser.email.trim().toLowerCase();
    const fullName = googleUser.name?.trim() || normalizedEmail.split("@")[0];
    const avatarUrl = googleUser.picture && googleUser.picture.startsWith("https://") ? googleUser.picture : null;
    const configuredAdminEmail = getAdminEmail();
    const existingAdminLocal = store.getProfileByEmail(normalizedEmail, "admin");
    const existingTenantLocal = store.getProfileByEmail(normalizedEmail, "user");
    const isAdminUser = configuredAdminEmail ? isAuthorizedAdminEmail(normalizedEmail) : Boolean(existingAdminLocal && existingAdminLocal.isActive !== false);
    if (isAdminUser) {
      const adminProfile = store.upsertAdminFromVerifiedOAuth({
        email: normalizedEmail,
        fullName,
        avatarUrl
      });
      if (getAdminPasscode() || store.isAdminTwoFactorEnabled()) {
        const pendingToken = signPendingAdminToken({
          sub: adminProfile.id,
          email: adminProfile.email,
          fullName: adminProfile.fullName,
          avatarUrl: adminProfile.avatarUrl
        });
        res.redirect(`/auth/callback?pendingAdmin=${encodeURIComponent(pendingToken)}`);
        return;
      }
      store.recordLoginSuccess(adminProfile.id);
      const token2 = signSessionToken(adminProfile, store.getTokenVersion(adminProfile.id));
      setSessionCookie(res, "admin", token2);
      res.redirect("/auth/callback?directAuth=1&role=admin&redirectTo=%2Fadmin");
      return;
    }
    if (meta.intent === "admin") {
      res.redirect(
        `/auth/callback?error=${encodeURIComponent("Not authorized. This Google account does not have administrator privileges.")}`
      );
      return;
    }
    if (existingTenantLocal && existingTenantLocal.isActive === false) {
      res.redirect(
        `/auth/callback?error_description=${encodeURIComponent("Your account is pending approval or has been deactivated. Please contact the administrator.")}`
      );
      return;
    }
    if (meta.mode === "register" && !meta.acceptedAgreement) {
      res.redirect(`/auth/callback?error=${encodeURIComponent("Please accept the Terms and Conditions.")}`);
      return;
    }
    const profile = store.upsertTenantFromVerifiedOAuth({
      email: normalizedEmail,
      fullName,
      avatarUrl,
      registrationType: meta.registrationType,
      preRegCode: meta.preRegCode
    });
    store.recordLoginSuccess(profile.id);
    const token = signSessionToken(profile, store.getTokenVersion(profile.id));
    setSessionCookie(res, "user", token);
    const targetRedirect = meta.returnTo.startsWith("/portal") ? meta.returnTo : "/portal";
    res.redirect(`/auth/callback?directAuth=1&role=user&redirectTo=${encodeURIComponent(targetRedirect)}`);
  } catch (err) {
    const msg = err.message || "Could not complete Google sign-in.";
    res.redirect(`/auth/callback?error_description=${encodeURIComponent(msg)}`);
  }
});
app.get("/api/auth/admin/status", (_req, res) => {
  const envDiag = getAuthEnvDiagnostics();
  res.json({
    ...store.getAdminStatus(),
    missingEnvVars: envDiag.missing,
    missingAdminConfig: envDiag.missingAdminConfig
  });
});
var adminBootstrapSchema = z.object({
  email: z.string().trim().email(),
  fullName: z.string().trim().min(2).max(100),
  password: z.string().min(8, "Password must be at least 8 characters").max(128)
});
app.post("/api/auth/admin/bootstrap", (req, res) => {
  const parsed = adminBootstrapSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid input." });
    return;
  }
  const configuredEmail = getAdminEmail();
  if (configuredEmail && !safeCompareStrings(parsed.data.email.trim().toLowerCase(), configuredEmail)) {
    res.status(403).json({
      error: "Only the configured administrator email can claim admin access."
    });
    return;
  }
  const pwErr = validateAdminPasswordStrength(parsed.data.password);
  if (pwErr) {
    res.status(400).json({ error: pwErr });
    return;
  }
  try {
    const admin = store.bootstrapAdmin(parsed.data.email, parsed.data.fullName, parsed.data.password);
    const token = signSessionToken(admin, store.getTokenVersion(admin.id));
    setSessionCookie(res, "admin", token);
    res.status(201).json({ token, user: admin, tenant: null, hasPassword: true, envManaged: false });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
var loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
  totpCode: z.string().trim().max(12).optional()
});
app.post("/api/auth/admin/login", async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Valid email and password are required." });
      return;
    }
    const { email, password, totpCode } = parsed.data;
    const normalizedInputEmail = email.trim().toLowerCase();
    const throttleId = `${req.ip || "unknown"}:${normalizedInputEmail}`;
    const throttle = checkLoginThrottle("admin", throttleId);
    if (throttle.blocked) {
      res.status(429).json({
        error: `Too many failed admin sign-in attempts. Please try again in ${Math.ceil(throttle.retryAfterSec / 60)} minute(s).`,
        retryAfterSec: throttle.retryAfterSec
      });
      return;
    }
    const envPass = getAdminPasscode();
    const configuredAdminEmail = getAdminEmail();
    const existingProfile = store.getProfileByEmail(normalizedInputEmail, "admin");
    const { url: supaUrl, anonKey: supaAnonKey, serviceRoleKey: supaServiceKey } = getSupabaseServerConfig();
    if (!envPass && !existingProfile && !(supaUrl && supaAnonKey)) {
      const diag = getAuthEnvDiagnostics();
      res.status(503).json({
        error: `Admin authentication is not configured on this server. Set ADMIN_EMAIL and ADMIN_PASSCODE (or SUPABASE_URL and SUPABASE_ANON_KEY). Missing: ${diag.missingAdminConfig.concat(diag.missingServerSupabase).join(", ")}.`,
        missingEnvVars: diag.missingAdminConfig.concat(diag.missingServerSupabase)
      });
      return;
    }
    if (existingProfile && existingProfile.isActive === false) {
      res.status(403).json({
        pendingApproval: true,
        error: "This administrator account is pending approval or has been deactivated."
      });
      return;
    }
    const emailMatches = configuredAdminEmail ? safeCompareStrings(normalizedInputEmail, configuredAdminEmail) : existingProfile?.role === "admin" || Boolean(envPass) || Boolean(supaUrl && supaAnonKey);
    if (!emailMatches) {
      const fail = recordLoginFailure("admin", throttleId);
      res.status(fail.locked ? 429 : 401).json({
        error: fail.locked ? "Too many failed attempts. Admin login locked for 5 minutes." : `Invalid admin email or password.${fail.attemptsRemaining <= 2 ? ` (${fail.attemptsRemaining} attempt(s) left before temporary lock)` : ""}`
      });
      return;
    }
    if (envPass && envPass.length > 0) {
      const passMatches = safeCompareStrings(password, envPass);
      if (!passMatches) {
        const fail = recordLoginFailure("admin", throttleId);
        res.status(fail.locked ? 429 : 401).json({
          error: fail.locked ? "Too many failed attempts. Admin login locked for 5 minutes." : `Invalid admin email or password.${fail.attemptsRemaining <= 2 ? ` (${fail.attemptsRemaining} attempt(s) left before temporary lock)` : ""}`
        });
        return;
      }
      if (store.isAdminTwoFactorEnabled()) {
        if (!totpCode) {
          res.status(401).json({
            requires2FA: true,
            error: "Enter your 6-digit 2FA authenticator code to finish signing in."
          });
          return;
        }
        if (!store.verifyAdminLoginTotp(totpCode)) {
          const fail = recordLoginFailure("admin", throttleId);
          res.status(fail.locked ? 429 : 401).json({
            requires2FA: true,
            error: fail.locked ? "Too many failed attempts. Admin login locked for 5 minutes." : "Invalid 6-digit 2FA code."
          });
          return;
        }
      }
      clearLoginFailures("admin", throttleId);
      const adminProfile = store.upsertAdminFromVerifiedOAuth({
        email: normalizedInputEmail,
        fullName: existingProfile?.fullName || `${getAppName()} Administrator`
      });
      store.recordLoginSuccess(adminProfile.id);
      const token2 = signSessionToken(adminProfile, store.getTokenVersion(adminProfile.id));
      setSessionCookie(res, "admin", token2);
      res.json({ token: token2, user: adminProfile, tenant: null, hasPassword: true, envManaged: true });
      return;
    }
    const profile = existingProfile;
    const hash = profile ? store.getPasswordHash(profile.id) : void 0;
    let passwordVerified = Boolean(profile && profile.role === "admin" && hash && verifyPassword(password, hash));
    let supaAdminUid;
    let supaAdminName;
    let supaInactive = false;
    if (!passwordVerified && !hash && supaUrl && supaAnonKey) {
      try {
        const sb = createClient2(supaUrl, supaAnonKey, { auth: { persistSession: false } });
        const { data, error } = await sb.auth.signInWithPassword({
          email: normalizedInputEmail,
          password
        });
        if (!error && data.user?.email) {
          let isSupaAdmin = configuredAdminEmail ? isAuthorizedAdminEmail(data.user.email) : Boolean(existingProfile && existingProfile.role === "admin");
          const sbCheck = supaServiceKey ? createClient2(supaUrl, supaServiceKey, { auth: { persistSession: false } }) : data.session?.access_token ? createClient2(supaUrl, supaAnonKey, {
            auth: { persistSession: false },
            global: { headers: { Authorization: `Bearer ${data.session.access_token}` } }
          }) : null;
          if (sbCheck) {
            const { data: supaProf } = await sbCheck.from("profiles").select("role, is_active").eq("id", data.user.id).maybeSingle();
            if (supaProf?.is_active === false) {
              supaInactive = true;
            }
            if (!configuredAdminEmail && supaProf?.role === "admin") {
              isSupaAdmin = true;
            }
            if (!configuredAdminEmail && !isSupaAdmin && supaServiceKey) {
              const { data: roleRow } = await sbCheck.from("user_roles").select("role").eq("user_id", data.user.id).maybeSingle();
              if (roleRow?.role === "admin") {
                isSupaAdmin = true;
              }
            }
          }
          if (supaInactive) {
            res.status(403).json({
              pendingApproval: true,
              error: "This administrator account is pending approval or has been deactivated."
            });
            return;
          }
          if (isSupaAdmin) {
            passwordVerified = true;
            supaAdminUid = data.user.id;
            const meta = data.user.user_metadata || {};
            if (typeof meta.full_name === "string" && meta.full_name.trim()) {
              supaAdminName = meta.full_name.trim();
            }
          }
        }
      } catch {
      }
    }
    if (!passwordVerified) {
      const fail = recordLoginFailure("admin", throttleId);
      res.status(fail.locked ? 429 : 401).json({
        error: fail.locked ? "Too many failed attempts. Admin login locked for 5 minutes." : `Invalid admin email or password.${fail.attemptsRemaining <= 2 ? ` (${fail.attemptsRemaining} attempt(s) left before temporary lock)` : ""}`
      });
      return;
    }
    const verifiedAdmin = profile && profile.role === "admin" ? profile : store.upsertAdminFromVerifiedOAuth({
      supabaseUserId: supaAdminUid,
      email: normalizedInputEmail,
      fullName: supaAdminName || `${getAppName()} Administrator`
    });
    if (store.isAdminTwoFactorEnabled()) {
      if (!totpCode) {
        res.status(401).json({
          requires2FA: true,
          error: "Enter your 6-digit 2FA authenticator code to finish signing in."
        });
        return;
      }
      if (!store.verifyAdminLoginTotp(totpCode)) {
        const fail = recordLoginFailure("admin", throttleId);
        res.status(fail.locked ? 429 : 401).json({
          requires2FA: true,
          error: fail.locked ? "Too many failed attempts. Admin login locked for 5 minutes." : "Invalid 6-digit 2FA code."
        });
        return;
      }
    }
    clearLoginFailures("admin", throttleId);
    store.recordLoginSuccess(verifiedAdmin.id);
    const token = signSessionToken(verifiedAdmin, store.getTokenVersion(verifiedAdmin.id));
    setSessionCookie(res, "admin", token);
    res.json({ token, user: verifiedAdmin, tenant: null, hasPassword: true, envManaged: false });
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ error: err.message || "Admin sign-in failed." });
  }
});
var requestEmailCodeSchema = z.object({
  email: z.string().trim().email("Enter a valid Gmail or email address."),
  registrationType: z.enum(["new", "pre_registered"]).optional(),
  preRegCode: z.string().trim().max(32).optional()
});
var precheckSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  registrationType: z.enum(["new", "pre_registered"]).optional(),
  preRegCode: z.string().trim().max(32).optional()
});
app.post("/api/auth/tenant/precheck", (req, res) => {
  const parsed = precheckSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Enter a valid email address." });
    return;
  }
  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  if (store.isEmailReservedForAdmin(normalizedEmail)) {
    res.status(403).json({ error: "This email is reserved and cannot be used for a resident account." });
    return;
  }
  const regType = parsed.data.registrationType || "new";
  const preRegCode = parsed.data.preRegCode?.trim() || "";
  if (regType === "pre_registered") {
    if (!preRegCode) {
      res.status(400).json({ error: "Enter the pre-registration code provided by your dormitory admin." });
      return;
    }
    const matchedPreReg = store.findUnclaimedProfileByPreRegCode(preRegCode);
    if (!matchedPreReg) {
      res.status(404).json({
        error: `Invalid or already claimed pre-registration code. Check the ${getPreRegCodePrefix()}-XXXX-XXXX code with your admin.`
      });
      return;
    }
    const existingByEmail = store.getProfileByEmail(normalizedEmail, "user");
    if (existingByEmail && existingByEmail.id !== matchedPreReg.id) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }
  } else {
    const existingByEmail = store.getProfileByEmail(normalizedEmail, "user");
    if (existingByEmail && !existingByEmail.isManualPendingClaim) {
      res.status(409).json({ error: "An account with this email already exists. Log in instead." });
      return;
    }
  }
  res.json({ ok: true });
});
app.post("/api/auth/tenant/request-email-code", async (req, res) => {
  const parsed = requestEmailCodeSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Enter a valid email address." });
    return;
  }
  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  if (store.isEmailReservedForAdmin(normalizedEmail)) {
    res.status(403).json({ error: "This email is reserved and cannot be used for a resident account." });
    return;
  }
  const throttleId = `${req.ip || "unknown"}:otp:${normalizedEmail}`;
  const throttle = checkLoginThrottle("tenant", throttleId);
  if (throttle.blocked) {
    res.status(429).json({
      error: `Too many verification requests. Try again in ${Math.ceil(throttle.retryAfterSec / 60)} minute(s).`,
      retryAfterSec: throttle.retryAfterSec
    });
    return;
  }
  const regType = parsed.data.registrationType || "new";
  const preRegCode = parsed.data.preRegCode?.trim() || "";
  if (regType === "pre_registered") {
    if (!preRegCode) {
      res.status(400).json({ error: "Enter the pre-registration code provided by your dormitory admin." });
      return;
    }
    const matchedPreReg = store.findUnclaimedProfileByPreRegCode(preRegCode);
    if (!matchedPreReg) {
      recordLoginFailure("tenant", throttleId);
      res.status(404).json({
        error: `Invalid or already claimed pre-registration code. Check the ${getPreRegCodePrefix()}-XXXX-XXXX code with your admin.`
      });
      return;
    }
    const existingByEmail = store.getProfileByEmail(normalizedEmail, "user");
    if (existingByEmail && existingByEmail.id !== matchedPreReg.id) {
      res.status(409).json({ error: "An account with this email already exists." });
      return;
    }
  } else {
    const existingByEmail = store.getProfileByEmail(normalizedEmail, "user");
    if (existingByEmail && !existingByEmail.isManualPendingClaim) {
      res.status(409).json({ error: "An account with this email already exists. Log in instead." });
      return;
    }
  }
  clearLoginFailures("tenant", throttleId);
  const issued = await createAndDispatchEmailOtp({
    purpose: "register",
    email: normalizedEmail,
    registrationType: regType,
    preRegCode: preRegCode || void 0
  });
  res.json({
    ok: true,
    ...issued
  });
});
app.post("/api/auth/tenant/resend-email-code", async (req, res) => {
  const parsed = z.object({ challengeToken: z.string().min(10, "Invalid verification session.") }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid verification session." });
    return;
  }
  pruneExpiredOtpChallenges();
  const entry = emailOtpChallenges.get(parsed.data.challengeToken);
  if (!entry || entry.expiresAt <= Date.now()) {
    res.status(400).json({ error: "Verification session expired. Please restart sign-up or Google sign-in." });
    return;
  }
  const waitMs = entry.resendAvailableAt - Date.now();
  if (waitMs > 0) {
    res.status(429).json({
      error: `Please wait ${Math.ceil(waitMs / 1e3)} seconds before requesting a new code.`
    });
    return;
  }
  const code = String(crypto5.randomInt(1e5, 1e6));
  const now = Date.now();
  entry.codeHash = hashResetToken(`${entry.id}:${code}`);
  entry.expiresAt = now + 10 * 60 * 1e3;
  entry.attemptsLeft = 5;
  entry.resendAvailableAt = now + 30 * 1e3;
  const businessName = store.getSettings().businessName || getAppName();
  const outbox = await sendVerificationCodeEmail(entry.email, code, entry.purpose, businessName);
  store.logOutboxEntry(outbox);
  res.json({
    ok: true,
    challengeToken: entry.id,
    email: entry.email,
    expiresInSec: 600,
    deliveryMode: outbox.deliveryMode
  });
});
var tenantRegisterSchema = z.object({
  firstName: z.string().trim().min(1).max(60).optional(),
  lastName: z.string().trim().min(1).max(60).optional(),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().max(40).optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  acceptedAgreement: z.boolean().refine((v) => v === true, "Please accept the Terms and Conditions."),
  registrationType: z.enum(["new", "pre_registered"]).optional(),
  preRegCode: z.string().trim().max(32).optional(),
  challengeToken: z.string().min(10, "Send a verification code to your email first."),
  emailCode: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit verification code sent to your email.")
});
app.post("/api/auth/tenant/register", (req, res) => {
  const parsed = tenantRegisterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid registration data." });
    return;
  }
  const pwErr = validatePasswordStrength(parsed.data.password);
  if (pwErr) {
    res.status(400).json({ error: pwErr });
    return;
  }
  let challenge;
  try {
    challenge = verifyAndConsumeEmailOtp(
      parsed.data.challengeToken,
      "register",
      parsed.data.emailCode,
      parsed.data.email
    );
  } catch (err) {
    res.status(400).json({ error: err.message });
    return;
  }
  try {
    const profile = store.registerTenantAccount({
      ...parsed.data,
      registrationType: parsed.data.registrationType || challenge.registrationType,
      preRegCode: parsed.data.preRegCode || challenge.preRegCode
    });
    const tenant = store.getTenantByProfileId(profile.id) || null;
    const token = signSessionToken(profile, store.getTokenVersion(profile.id));
    setSessionCookie(res, "user", token);
    res.status(201).json({ token, user: sanitizePublicProfile(profile), tenant, hasPassword: true });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
var claimByNameSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(60),
  lastName: z.string().trim().min(1, "Last name is required").max(60),
  email: z.string().trim().email("Valid email is required"),
  phone: z.string().trim().max(40).optional(),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  acceptedAgreement: z.boolean().refine((v) => v === true, "Please accept the Terms and Conditions.")
});
app.post("/api/auth/tenant/claim-by-name", (req, res) => {
  const parsed = claimByNameSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid details." });
    return;
  }
  const throttleId = `${req.ip || "unknown"}:claim:${parsed.data.firstName.toLowerCase()}:${parsed.data.lastName.toLowerCase()}`;
  const throttle = checkLoginThrottle("tenant", throttleId);
  if (throttle.blocked) {
    res.status(429).json({
      error: `Too many attempts. Please try again in ${Math.ceil(throttle.retryAfterSec / 60)} minute(s).`,
      retryAfterSec: throttle.retryAfterSec
    });
    return;
  }
  const pwErr = validatePasswordStrength(parsed.data.password);
  if (pwErr) {
    res.status(400).json({ error: pwErr });
    return;
  }
  try {
    const profile = store.claimManualTenantByName(parsed.data);
    clearLoginFailures("tenant", throttleId);
    const tenant = store.getTenantByProfileId(profile.id) || null;
    const token = signSessionToken(profile, store.getTokenVersion(profile.id));
    setSessionCookie(res, "user", token);
    res.json({ token, user: sanitizePublicProfile(profile), tenant, hasPassword: true });
  } catch (err) {
    recordLoginFailure("tenant", throttleId);
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/auth/tenant/login", async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Valid email and password are required." });
    return;
  }
  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const throttleId = `${req.ip || "unknown"}:${normalizedEmail}`;
  const throttle = checkLoginThrottle("tenant", throttleId);
  if (throttle.blocked) {
    res.status(429).json({
      error: `Too many failed sign-in attempts. Please try again in ${Math.ceil(throttle.retryAfterSec / 60)} minute(s).`,
      retryAfterSec: throttle.retryAfterSec
    });
    return;
  }
  let profile = store.getProfileByEmail(normalizedEmail, "user");
  if (profile && profile.isActive === false) {
    res.status(403).json({
      pendingApproval: true,
      error: "Your account is pending approval or has been deactivated. Please contact the residence management."
    });
    return;
  }
  const hash = profile ? store.getPasswordHash(profile.id) : void 0;
  let verified = Boolean(profile && hash && verifyPassword(parsed.data.password, hash));
  if (!verified && isAuthorizedAdminEmail(normalizedEmail)) {
    res.status(403).json({ error: "Invalid email or password." });
    return;
  }
  if (!verified && !hash) {
    const { url, anonKey, serviceRoleKey: serviceKey } = getSupabaseServerConfig();
    if (url && anonKey) {
      try {
        const sb = createClient2(url, anonKey, { auth: { persistSession: false } });
        const { data, error } = await sb.auth.signInWithPassword({
          email: normalizedEmail,
          password: parsed.data.password
        });
        if (error) {
          const msgLower = error.message.toLowerCase();
          if (msgLower.includes("email not confirmed") || msgLower.includes("not confirmed")) {
            res.status(401).json({
              needsEmailConfirmation: true,
              error: "Please check your email and click the confirmation link before logging in."
            });
            return;
          }
        } else if (data.user?.email) {
          if (!data.user.email_confirmed_at) {
            res.status(401).json({
              needsEmailConfirmation: true,
              error: "Please check your email and click the confirmation link before logging in."
            });
            return;
          }
          const sbProfClient = serviceKey ? createClient2(url, serviceKey, { auth: { persistSession: false } }) : data.session?.access_token ? createClient2(url, anonKey, {
            auth: { persistSession: false },
            global: { headers: { Authorization: `Bearer ${data.session.access_token}` } }
          }) : null;
          if (sbProfClient) {
            const { data: supaProf } = await sbProfClient.from("profiles").select("role, is_active").eq("id", data.user.id).maybeSingle();
            if (supaProf?.is_active === false) {
              res.status(403).json({
                pendingApproval: true,
                error: "Your account is pending approval or has been deactivated. Please contact the administrator before entering the portal."
              });
              return;
            }
            if (supaProf?.role === "admin") {
              res.status(403).json({ error: "Administrator accounts must sign in through the Admin Portal." });
              return;
            }
          }
          const meta = data.user.user_metadata || {};
          const rawName = typeof meta.full_name === "string" && meta.full_name || typeof meta.name === "string" && meta.name || normalizedEmail.split("@")[0];
          const rawAvatar = typeof meta.avatar_url === "string" ? meta.avatar_url : typeof meta.picture === "string" ? meta.picture : null;
          profile = store.upsertTenantFromVerifiedOAuth({
            supabaseUserId: data.user.id,
            email: normalizedEmail,
            fullName: rawName,
            firstName: typeof meta.first_name === "string" ? meta.first_name : void 0,
            lastName: typeof meta.last_name === "string" ? meta.last_name : void 0,
            phone: typeof meta.phone === "string" ? meta.phone : void 0,
            avatarUrl: rawAvatar && rawAvatar.startsWith("https://") ? rawAvatar : null
          });
          verified = true;
        }
      } catch (err) {
        const msg = err.message || "";
        if (msg.toLowerCase().includes("pending approval") || msg.toLowerCase().includes("deactivated")) {
          res.status(403).json({ pendingApproval: true, error: msg });
          return;
        }
      }
    }
  }
  if (!profile || !verified) {
    const fail = recordLoginFailure("tenant", throttleId);
    res.status(fail.locked ? 429 : 401).json({
      error: fail.locked ? "Too many failed attempts. Please wait 5 minutes before trying again." : `Invalid email or password.${fail.attemptsRemaining <= 2 ? ` (${fail.attemptsRemaining} attempt(s) left)` : ""}`
    });
    return;
  }
  clearLoginFailures("tenant", throttleId);
  store.recordLoginSuccess(profile.id);
  const tenant = store.getTenantByProfileId(profile.id) || null;
  const token = signSessionToken(profile, store.getTokenVersion(profile.id));
  setSessionCookie(res, "user", token);
  res.json({ token, user: sanitizePublicProfile(profile), tenant, hasPassword: Boolean(store.getPasswordHash(profile.id)) });
});
async function syncSupabaseAdminRole(opts) {
  const { url, serviceRoleKey: serviceKey } = getSupabaseServerConfig();
  if (!url || !serviceKey) return;
  try {
    const sbSrv = createClient2(url, serviceKey, { auth: { persistSession: false } });
    const { data: existingSupa } = await sbSrv.from("profiles").select("id, full_name, avatar_url, role").eq("id", opts.supabaseUserId).maybeSingle();
    if (!existingSupa) {
      await sbSrv.from("profiles").insert({
        id: opts.supabaseUserId,
        full_name: opts.fullName,
        email: opts.email,
        avatar_url: opts.avatarUrl,
        role: "admin",
        is_active: true
      });
    } else {
      const patch = {};
      if (existingSupa.role !== "admin") patch.role = "admin";
      if (!existingSupa.full_name && opts.fullName) patch.full_name = opts.fullName;
      if (!existingSupa.avatar_url && opts.avatarUrl) patch.avatar_url = opts.avatarUrl;
      if (Object.keys(patch).length > 0) {
        await sbSrv.from("profiles").update(patch).eq("id", opts.supabaseUserId);
      }
    }
    await sbSrv.from("user_roles").upsert({ user_id: opts.supabaseUserId, role: "admin" }, { onConflict: "user_id" });
  } catch (syncErr) {
    console.warn("Supabase admin profiles sync skipped:", syncErr);
  }
}
async function handleSupabaseExchange(req, res) {
  const parsed = z.object({
    accessToken: z.string().min(10).max(8192),
    mode: z.enum(["login", "register"]).optional(),
    intent: z.enum(["admin", "tenant"]).optional(),
    acceptedAgreement: z.boolean().optional(),
    registrationType: z.enum(["new", "pre_registered"]).optional(),
    preRegCode: z.string().trim().max(32).optional(),
    firstName: z.string().trim().max(60).optional(),
    lastName: z.string().trim().max(60).optional(),
    phone: z.string().trim().max(40).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Missing Supabase access token." });
    return;
  }
  const { url, anonKey, serviceRoleKey: serviceKey } = getSupabaseServerConfig();
  const verifyKey = serviceKey || anonKey;
  if (!url || !verifyKey) {
    const missingVars = [
      !url ? "SUPABASE_URL" : null,
      !anonKey ? "SUPABASE_ANON_KEY" : null,
      !serviceKey ? "SUPABASE_SERVICE_ROLE_KEY" : null
    ].filter((v) => Boolean(v));
    res.status(503).json({
      error: `Supabase authentication is not configured on this server. Missing environment variable(s): ${missingVars.join(", ")}.`,
      missingEnvVars: missingVars
    });
    return;
  }
  try {
    const sbAuth = createClient2(url, verifyKey, { auth: { persistSession: false } });
    const { data, error } = await sbAuth.auth.getUser(parsed.data.accessToken);
    if (error || !data.user || !data.user.email) {
      res.status(401).json({ error: "Your sign-in session is invalid or expired. Please sign in again." });
      return;
    }
    const supaUser = data.user;
    const normalizedEmail = data.user.email.trim().toLowerCase();
    const isGoogleIdentity = Boolean(
      supaUser.identities?.some((ident) => ident.provider === "google") || supaUser.app_metadata?.provider === "google"
    );
    if (!supaUser.email_confirmed_at && !isGoogleIdentity) {
      res.status(401).json({
        needsEmailConfirmation: true,
        error: "Please check your email and click the confirmation link before logging in."
      });
      return;
    }
    const meta = supaUser.user_metadata || {};
    const firstName = parsed.data.firstName?.trim() || (typeof meta.first_name === "string" ? meta.first_name.trim() : "");
    const lastName = parsed.data.lastName?.trim() || (typeof meta.last_name === "string" ? meta.last_name.trim() : "");
    const phone = parsed.data.phone?.trim() || (typeof meta.phone === "string" ? meta.phone.trim() : "");
    const rawName = (firstName && lastName ? `${firstName} ${lastName}` : "") || typeof meta.full_name === "string" && meta.full_name || typeof meta.name === "string" && meta.name || typeof meta.user_name === "string" && meta.user_name || normalizedEmail.split("@")[0];
    const rawAvatar = typeof meta.avatar_url === "string" ? meta.avatar_url : typeof meta.picture === "string" ? meta.picture : null;
    const avatarUrl = rawAvatar && rawAvatar.startsWith("https://") ? rawAvatar : null;
    const sbProfileClient = serviceKey ? createClient2(url, serviceKey, { auth: { persistSession: false } }) : createClient2(url, anonKey, {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${parsed.data.accessToken}` } }
    });
    let supaProfileRole = null;
    let supaProfileActive = null;
    let existingSupaProfile = null;
    try {
      const { data: profData } = await sbProfileClient.from("profiles").select("id, full_name, avatar_url, role, is_active").eq("id", supaUser.id).maybeSingle();
      if (profData) {
        existingSupaProfile = profData;
        supaProfileRole = typeof profData.role === "string" ? profData.role : null;
        supaProfileActive = typeof profData.is_active === "boolean" ? profData.is_active : null;
      } else {
        const { data: profBasic } = await sbProfileClient.from("profiles").select("id, full_name, avatar_url, role").eq("id", supaUser.id).maybeSingle();
        if (profBasic) {
          existingSupaProfile = profBasic;
          supaProfileRole = typeof profBasic.role === "string" ? profBasic.role : null;
        }
      }
      if (serviceKey && supaProfileRole !== "admin") {
        const { data: roleRow } = await sbProfileClient.from("user_roles").select("role").eq("user_id", supaUser.id).maybeSingle();
        if (roleRow?.role === "admin") {
          supaProfileRole = "admin";
        }
      }
    } catch {
    }
    const uidMatch = store.getProfileBySupabaseUserId(supaUser.id);
    const existingAdminLocal = store.getProfileByEmail(normalizedEmail, "admin");
    const existingTenantLocal = (uidMatch && uidMatch.role === "user" ? uidMatch : void 0) || store.getProfileByEmail(normalizedEmail, "user");
    const configuredAdminEmail = getAdminEmail();
    const isAdminUser = configuredAdminEmail ? isAuthorizedAdminEmail(normalizedEmail) : supaProfileRole === "admin" || uidMatch?.role === "admin" || Boolean(existingAdminLocal && existingAdminLocal.isActive !== false);
    if (isAdminUser) {
      if (supaProfileActive === false || existingAdminLocal?.isActive === false) {
        res.status(403).json({
          pendingApproval: true,
          error: "This administrator account is pending approval or has been deactivated."
        });
        return;
      }
      const adminProfile = store.upsertAdminFromVerifiedOAuth({
        supabaseUserId: supaUser.id,
        email: normalizedEmail,
        fullName: rawName,
        avatarUrl
      });
      const requiresPasscode = Boolean(getAdminPasscode());
      const requires2FA = store.isAdminTwoFactorEnabled();
      if (requiresPasscode || requires2FA) {
        const pendingToken = signPendingAdminToken({
          sub: adminProfile.id,
          email: adminProfile.email,
          fullName: adminProfile.fullName,
          avatarUrl: adminProfile.avatarUrl,
          supabaseUserId: supaUser.id
        });
        res.json({
          ok: true,
          role: "admin",
          redirectTo: "/admin",
          requiresAdminPasscode: requiresPasscode,
          requires2FA,
          pendingToken,
          user: adminProfile,
          tenant: null
        });
        return;
      }
      await syncSupabaseAdminRole({
        supabaseUserId: supaUser.id,
        email: normalizedEmail,
        fullName: adminProfile.fullName,
        avatarUrl
      });
      store.recordLoginSuccess(adminProfile.id);
      const token2 = signSessionToken(adminProfile, store.getTokenVersion(adminProfile.id));
      setSessionCookie(res, "admin", token2);
      res.json({
        ok: true,
        role: "admin",
        redirectTo: "/admin",
        token: token2,
        user: adminProfile,
        tenant: null,
        hasPassword: Boolean(store.getPasswordHash(adminProfile.id)),
        envManaged: false
      });
      return;
    }
    if (parsed.data.intent === "admin") {
      res.status(403).json({
        error: "Not authorized. This account does not have administrator privileges.",
        role: "user",
        redirectTo: "/portal"
      });
      return;
    }
    if (parsed.data.mode === "register" && parsed.data.acceptedAgreement !== true) {
      res.status(400).json({ error: "Please accept the Terms and Conditions." });
      return;
    }
    if (supaProfileActive === false || existingTenantLocal?.isActive === false) {
      res.status(403).json({
        pendingApproval: true,
        role: "user",
        error: "Your account is pending approval or has been deactivated. Please contact the administrator before entering the portal."
      });
      return;
    }
    if (parsed.data.registrationType === "pre_registered") {
      const codeInput = (parsed.data.preRegCode || "").trim();
      if (!codeInput) {
        res.status(400).json({ error: "Enter the pre-registration code provided by your dormitory admin." });
        return;
      }
      const matched = store.findUnclaimedProfileByPreRegCode(codeInput);
      if (!matched) {
        res.status(404).json({
          error: `Invalid or already claimed pre-registration code. Check the ${getPreRegCodePrefix()}-XXXX-XXXX code from your admin.`
        });
        return;
      }
      if (existingTenantLocal && existingTenantLocal.id !== matched.id) {
        res.status(409).json({ error: "This Google email is already linked to another account." });
        return;
      }
    }
    const profile = store.upsertTenantFromVerifiedOAuth({
      supabaseUserId: supaUser.id,
      email: normalizedEmail,
      fullName: rawName,
      firstName: firstName || null,
      lastName: lastName || null,
      phone: phone || null,
      avatarUrl,
      registrationType: parsed.data.registrationType,
      preRegCode: parsed.data.preRegCode?.trim() || void 0
    });
    store.recordLoginSuccess(profile.id);
    try {
      if (!existingSupaProfile && (serviceKey || anonKey)) {
        const insertPayload = {
          id: supaUser.id,
          full_name: profile.fullName,
          email: normalizedEmail,
          phone: profile.phone ?? null,
          avatar_url: avatarUrl,
          role: "user",
          is_active: profile.isActive !== false
        };
        const { error: insErr } = await sbProfileClient.from("profiles").insert(insertPayload);
        if (insErr && insErr.message?.includes("is_active")) {
          const { is_active: _omit, ...basicInsert } = insertPayload;
          await sbProfileClient.from("profiles").insert(basicInsert);
        }
      } else if (existingSupaProfile) {
        const patch = {};
        if (!existingSupaProfile.full_name && profile.fullName) {
          patch.full_name = profile.fullName;
        }
        if (!existingSupaProfile.avatar_url && avatarUrl) {
          patch.avatar_url = avatarUrl;
        }
        if (Object.keys(patch).length > 0) {
          await sbProfileClient.from("profiles").update(patch).eq("id", supaUser.id);
        }
      }
    } catch (syncErr) {
      console.warn("Supabase profiles sync skipped:", syncErr);
    }
    const tenant = store.getTenantByProfileId(profile.id) || null;
    const token = signSessionToken(profile, store.getTokenVersion(profile.id));
    setSessionCookie(res, "user", token);
    res.json({
      ok: true,
      role: "user",
      redirectTo: "/portal",
      token,
      user: sanitizePublicProfile(profile),
      tenant,
      hasPassword: Boolean(store.getPasswordHash(profile.id))
    });
  } catch (err) {
    const msg = err.message || "Could not complete sign-in.";
    const lower = msg.toLowerCase();
    const isPendingOrDeactivated = lower.includes("pending approval") || lower.includes("deactivated");
    res.status(
      isPendingOrDeactivated || lower.includes("admin") || lower.includes("administrator") ? 403 : 400
    ).json({ error: msg, ...isPendingOrDeactivated ? { pendingApproval: true } : {} });
  }
}
app.post("/api/auth/supabase-exchange", (req, res) => {
  void handleSupabaseExchange(req, res);
});
app.post("/api/auth/tenant/supabase-exchange", (req, res) => {
  void handleSupabaseExchange(req, res);
});
app.post("/api/auth/admin/verify-passcode", async (req, res) => {
  const parsed = z.object({
    pendingToken: z.string().min(10, "Invalid verification session."),
    passcode: z.string().optional(),
    totpCode: z.string().trim().max(12).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid verification input." });
    return;
  }
  const pending = verifyPendingAdminToken(parsed.data.pendingToken);
  if (!pending) {
    res.status(401).json({ error: "Verification session expired. Please sign in with Google again." });
    return;
  }
  const throttleId = `${req.ip || "unknown"}:passcode:${pending.email.toLowerCase()}`;
  const throttle = checkLoginThrottle("admin", throttleId);
  if (throttle.blocked) {
    res.status(429).json({
      error: `Too many failed verification attempts. Try again in ${Math.ceil(throttle.retryAfterSec / 60)} minute(s).`,
      retryAfterSec: throttle.retryAfterSec
    });
    return;
  }
  const configuredPasscode = getAdminPasscode();
  if (configuredPasscode) {
    const provided = parsed.data.passcode || "";
    if (!provided || !safeCompareStrings(provided, configuredPasscode)) {
      const fail = recordLoginFailure("admin", throttleId);
      res.status(fail.locked ? 429 : 401).json({
        requiresAdminPasscode: true,
        error: fail.locked ? "Too many failed attempts. Admin login locked for 5 minutes." : `Incorrect admin passcode.${fail.attemptsRemaining <= 2 ? ` (${fail.attemptsRemaining} attempt(s) left)` : ""}`
      });
      return;
    }
  }
  if (store.isAdminTwoFactorEnabled()) {
    if (!parsed.data.totpCode) {
      res.status(401).json({
        requires2FA: true,
        error: "Enter your 6-digit 2FA authenticator code to finish signing in."
      });
      return;
    }
    if (!store.verifyAdminLoginTotp(parsed.data.totpCode)) {
      const fail = recordLoginFailure("admin", throttleId);
      res.status(fail.locked ? 429 : 401).json({
        requires2FA: true,
        error: fail.locked ? "Too many failed attempts. Admin login locked for 5 minutes." : "Invalid 6-digit 2FA code."
      });
      return;
    }
  }
  clearLoginFailures("admin", throttleId);
  const adminProfile = store.upsertAdminFromVerifiedOAuth({
    supabaseUserId: pending.supabaseUserId,
    email: pending.email,
    fullName: pending.fullName,
    avatarUrl: pending.avatarUrl
  });
  if (pending.supabaseUserId) {
    await syncSupabaseAdminRole({
      supabaseUserId: pending.supabaseUserId,
      email: pending.email,
      fullName: adminProfile.fullName,
      avatarUrl: pending.avatarUrl || null
    });
  }
  store.recordLoginSuccess(adminProfile.id);
  const token = signSessionToken(adminProfile, store.getTokenVersion(adminProfile.id));
  setSessionCookie(res, "admin", token);
  res.json({
    ok: true,
    role: "admin",
    redirectTo: "/admin",
    token,
    user: adminProfile,
    tenant: null,
    hasPassword: Boolean(store.getPasswordHash(adminProfile.id)),
    envManaged: Boolean(configuredPasscode)
  });
});
app.get("/api/auth/me", (req, res) => {
  const scope = req.query.scope === "admin" ? "admin" : req.query.scope === "tenant" ? "tenant" : null;
  const bearerToken = extractBearer(req);
  const cookieToken = scope === "admin" ? req.cookies?.[ADMIN_SESSION_COOKIE] || req.cookies?.[TENANT_SESSION_COOKIE] : scope === "tenant" ? req.cookies?.[TENANT_SESSION_COOKIE] : req.cookies?.[ADMIN_SESSION_COOKIE] || req.cookies?.[TENANT_SESSION_COOKIE];
  const token = bearerToken || cookieToken || null;
  if (!token) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    if (scope === "admin") clearSessionCookie(res, "admin");
    if (scope === "tenant") clearSessionCookie(res, "user");
    res.status(401).json({ error: "Session expired or invalid. Please log in again." });
    return;
  }
  if (scope === "admin" && payload.role !== "admin") {
    res.status(403).json({ error: "Admin account required." });
    return;
  }
  if (scope === "tenant" && payload.role !== "user") {
    res.status(403).json({ error: "User account required." });
    return;
  }
  const configuredAdminEmail = getAdminEmail();
  const envManaged = Boolean(payload.role === "admin" && getAdminPasscode());
  let profile = store.getProfileById(payload.sub);
  if (!profile && payload.role === "admin" && configuredAdminEmail) {
    profile = store.getProfileByEmail(payload.email, "admin");
  }
  if (!profile && envManaged && payload.sub === "11111111-1111-4111-8111-111111111101") {
    profile = {
      id: "11111111-1111-4111-8111-111111111101",
      fullName: `${getAppName()} Administrator`,
      email: configuredAdminEmail || payload.email,
      phone: null,
      role: "admin",
      isActive: true,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
  }
  if (!profile) {
    if (scope === "admin") clearSessionCookie(res, "admin");
    if (scope === "tenant") clearSessionCookie(res, "user");
    res.status(404).json({ error: "User profile not found." });
    return;
  }
  if (payload.role === "admin" && configuredAdminEmail && !safeCompareStrings((profile.email || "").trim().toLowerCase(), configuredAdminEmail)) {
    clearSessionCookie(res, "admin");
    res.status(403).json({ error: "Not authorized. Restricted to authorized administrator." });
    return;
  }
  if (profile.isActive === false) {
    clearSessionCookie(res, profile.role === "admin" ? "admin" : "user");
    res.status(403).json({
      pendingApproval: true,
      error: "Your account is pending approval or has been deactivated."
    });
    return;
  }
  const tenant = profile.role === "user" ? store.getTenantByProfileId(profile.id) || null : null;
  res.json({
    token,
    user: profile.role === "user" ? sanitizePublicProfile(profile) : profile,
    tenant,
    hasPassword: envManaged ? true : Boolean(store.getPasswordHash(profile.id)),
    envManaged
  });
});
app.post("/api/auth/session-cookie", requireAuth, (req, res) => {
  const token = extractBearer(req);
  if (!token || !req.auth) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  setSessionCookie(res, req.auth.role === "admin" ? "admin" : "user", token);
  res.json({ ok: true });
});
app.post("/api/auth/logout", (req, res) => {
  const bearerToken = extractBearer(req);
  if (!bearerToken && !isAllowedRequestOrigin(req.headers.origin, req.get("x-forwarded-host") || req.get("host"))) {
    res.status(403).json({ error: "Forbidden origin." });
    return;
  }
  const bodyScope = req.body && typeof req.body === "object" && req.body.scope === "admin" ? "admin" : req.body && typeof req.body === "object" && req.body.scope === "tenant" ? "tenant" : null;
  const tenantCookie = req.cookies?.[TENANT_SESSION_COOKIE];
  const adminCookie = req.cookies?.[ADMIN_SESSION_COOKIE];
  if (bearerToken) {
    const payload = verifySessionToken(bearerToken, false);
    revokeSessionToken(bearerToken);
    if (payload?.role === "admin" || bodyScope === "admin") {
      clearSessionCookie(res, "admin");
    } else {
      clearSessionCookie(res, "user");
    }
  } else if (bodyScope === "admin") {
    if (adminCookie) revokeSessionToken(adminCookie);
    clearSessionCookie(res, "admin");
  } else if (bodyScope === "tenant") {
    if (tenantCookie) revokeSessionToken(tenantCookie);
    clearSessionCookie(res, "user");
  } else {
    if (tenantCookie) revokeSessionToken(tenantCookie);
    if (adminCookie) revokeSessionToken(adminCookie);
    clearSessionCookie(res, "user");
    clearSessionCookie(res, "admin");
  }
  res.json({ ok: true });
});
app.post("/api/auth/logout-all", requireAuth, (req, res) => {
  const token = extractBearer(req);
  if (token) revokeSessionToken(token);
  store.bumpTokenVersion(req.auth.sub);
  clearSessionCookie(res, req.auth.role);
  res.json({ ok: true });
});
app.post("/api/auth/change-password", requireAuth, (req, res) => {
  const parsed = z.object({
    currentPassword: z.string().optional(),
    newPassword: z.string().min(8, "New password must be at least 8 characters").max(128)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid password input." });
    return;
  }
  const pwErr = req.auth.role === "admin" ? validateAdminPasswordStrength(parsed.data.newPassword) : validatePasswordStrength(parsed.data.newPassword);
  if (pwErr) {
    res.status(400).json({ error: pwErr });
    return;
  }
  try {
    const nextVersion = store.changePassword(
      req.auth.sub,
      parsed.data.currentPassword || "",
      parsed.data.newPassword
    );
    const profile = store.getProfileById(req.auth.sub);
    const freshToken = profile ? signSessionToken(profile, nextVersion) : void 0;
    if (profile && freshToken) {
      setSessionCookie(res, profile.role, freshToken);
    }
    res.json({ ok: true, token: freshToken });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/auth/forgot-password", async (req, res) => {
  const parsed = z.object({ email: z.string().trim().email("Enter a valid email address.") }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Enter a valid email address." });
    return;
  }
  const originBase = getSiteUrl(req);
  const issued = store.requestPasswordReset(parsed.data.email, originBase);
  if (issued) {
    const outbox = await sendPasswordResetEmail(issued.email, issued.resetUrl, issued.businessName);
    store.logOutboxEntry(outbox);
  }
  res.json({ message: "If the email is registered, a link was sent." });
});
app.post("/api/auth/reset-password", (req, res) => {
  const parsed = z.object({
    token: z.string().min(16, "Invalid reset token."),
    newPassword: z.string().min(8, "New password must be at least 8 characters.").max(128)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid password reset input." });
    return;
  }
  try {
    store.resetPasswordWithToken(parsed.data.token, parsed.data.newPassword);
    res.json({ ok: true, message: "Password updated. You can now log in." });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.patch("/api/auth/admin/profile", requireAdmin, (req, res) => {
  const parsed = z.object({
    fullName: z.string().trim().min(2, "Full name is required").max(100).optional(),
    email: z.string().trim().email("Valid email is required").optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid profile update." });
    return;
  }
  const configuredAdminEmail = getAdminEmail();
  if (parsed.data.email && configuredAdminEmail && !safeCompareStrings(parsed.data.email.trim().toLowerCase(), configuredAdminEmail)) {
    res.status(403).json({ error: "Administrator email is locked to the authorized owner account." });
    return;
  }
  try {
    const updated = store.updateAdminProfile(req.auth.sub, parsed.data);
    const token = signSessionToken(updated, store.getTokenVersion(updated.id));
    setSessionCookie(res, "admin", token);
    res.json({ token, user: updated, tenant: null, hasPassword: true, envManaged: false });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
var avatarUrlSchema = z.string().trim().max(400).refine(
  (val) => val.startsWith("/uploads/avatars/") || val.startsWith("https://"),
  "Invalid profile photo URL."
).nullable().optional();
var onboardingSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  avatarUrl: avatarUrlSchema,
  birthdate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Enter a valid birthdate.").optional(),
  address: z.string().trim().min(5, "Enter your home address.").max(240).optional(),
  schoolOrWorkplace: z.string().trim().max(160).optional(),
  emergencyContactName: z.string().trim().min(2, "Emergency contact name is required.").max(120),
  emergencyRelationship: z.string().trim().min(2, "Emergency contact relationship is required.").max(80).optional(),
  emergencyContactPhone: z.string().trim().min(6, "Emergency contact phone is required.").max(40),
  guardianName: z.string().trim().max(120).nullable().optional(),
  guardianMobile: z.string().trim().max(40).nullable().optional()
});
app.patch("/api/tenant/avatar", requireTenant, (req, res) => {
  const parsed = z.object({ avatarUrl: avatarUrlSchema }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid profile photo URL." });
    return;
  }
  try {
    const profile = store.updateTenantAvatar(req.auth.sub, parsed.data.avatarUrl ?? null);
    res.json({ profile });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.patch("/api/tenant/email", requireTenant, (req, res) => {
  const parsed = z.object({
    email: z.string().trim().email("Enter a valid, unused email address."),
    currentPassword: z.string().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Enter a valid, unused email address." });
    return;
  }
  try {
    const profile = store.updateTenantEmail(req.auth.sub, parsed.data.email, parsed.data.currentPassword);
    const token = signSessionToken(profile, store.getTokenVersion(profile.id));
    setSessionCookie(res, "user", token);
    res.json({ profile, token });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.put("/api/tenant/profile", requireTenant, (req, res) => {
  const parsed = onboardingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid profile data." });
    return;
  }
  try {
    const result = store.upsertTenantOnboarding(req.auth.sub, parsed.data);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.get("/api/tenant/overview", requireTenant, (req, res) => {
  store.runAuto30DayBillingSweep();
  const profile = store.getProfileById(req.auth.sub);
  const email = profile?.email || req.auth.email;
  const inquiries = store.listInquiriesByEmail(email);
  const announcements = store.listAnnouncements(true);
  const applications = store.listApplications(req.auth.sub);
  const settings = store.getSettings();
  const paymentMethods = store.listPaymentMethods(true);
  const tenant = store.getTenantByProfileId(req.auth.sub);
  if (!tenant) {
    res.json({
      onboarded: false,
      profile: profile ? sanitizePublicProfile(profile) : null,
      tenant: null,
      creditBalance: 0,
      creditLedger: [],
      settings,
      paymentMethods,
      applications,
      leases: [],
      moveOutRequests: [],
      invoices: [],
      payments: [],
      paymentProofs: [],
      tickets: [],
      inquiries,
      announcements,
      notifications: []
    });
    return;
  }
  res.json({
    onboarded: true,
    profile: profile ? sanitizePublicProfile(profile) : null,
    tenant,
    creditBalance: store.getTenantCreditBalance(tenant.id),
    creditLedger: store.listTenantCreditLedger(tenant.id),
    settings,
    paymentMethods,
    applications,
    leases: store.listLeases(tenant.id),
    moveOutRequests: store.listMoveOutRequests(tenant.id),
    invoices: store.listInvoices(tenant.id),
    payments: store.listPayments(tenant.id),
    paymentProofs: store.listPaymentProofs(tenant.id, req.auth.sub),
    tickets: store.listTickets(tenant.id),
    inquiries,
    announcements,
    notifications: store.listTenantNotifications(tenant.id)
  });
});
app.post("/api/tenant/notifications/read-all", requireTenant, (req, res) => {
  const tenant = store.getTenantByProfileId(req.auth.sub);
  if (tenant) {
    store.markAllTenantNotificationsRead(tenant.id);
  }
  res.json({ ok: true });
});
app.get("/api/tenant/invoices/:id", requireTenant, (req, res) => {
  const tenant = store.getTenantByProfileId(req.auth.sub);
  if (!tenant) {
    res.status(403).json({ error: "Not authorized." });
    return;
  }
  const invoice = store.getInvoiceByIdForTenant(String(req.params.id), tenant.id);
  if (!invoice) {
    res.status(403).json({ error: "Not authorized to access this bill." });
    return;
  }
  res.json({ invoice });
});
app.get("/api/applications", requireAuth, (req, res) => {
  if (req.auth.role === "admin") {
    res.json({ applications: store.listApplications() });
    return;
  }
  res.json({ applications: store.listApplications(req.auth.sub) });
});
app.post("/api/applications", requireTenant, (req, res) => {
  const parsed = z.object({
    propertyId: z.string().uuid("Choose a valid listing.").nullable().optional(),
    roomId: z.string().uuid("Choose a valid room.").nullable().optional(),
    preferredMoveInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    notes: z.string().trim().max(500).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid application input." });
    return;
  }
  try {
    const application = store.createApplication(req.auth.sub, parsed.data.roomId || null, parsed.data);
    res.status(201).json({ application });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/applications/:id/cancel", requireTenant, (req, res) => {
  try {
    const application = store.cancelApplication(String(req.params.id), req.auth.sub);
    res.json({ application });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/tenant/move-out-requests", requireTenant, (req, res) => {
  const tenant = store.getTenantByProfileId(req.auth.sub);
  if (!tenant) {
    res.status(400).json({ error: "No active dormitory profile found for your account." });
    return;
  }
  const parsed = z.object({
    leaseId: z.string().uuid(),
    plannedMoveOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Valid move-out date is required."),
    reason: z.string().trim().min(3, "Please provide a brief reason for leaving.").max(500)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid move-out request details." });
    return;
  }
  try {
    const request = store.createMoveOutRequest({
      tenantId: tenant.id,
      ...parsed.data
    });
    res.status(201).json({ request });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.delete("/api/tenant/move-out-requests/:id", requireTenant, (req, res) => {
  const tenant = store.getTenantByProfileId(req.auth.sub);
  if (!tenant) {
    res.status(400).json({ error: "Tenant record not found." });
    return;
  }
  try {
    store.cancelMoveOutRequestAsTenant(String(req.params.id), tenant.id);
    res.json({ cancelled: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/tenant/payment-proofs", requireTenant, async (req, res) => {
  const tenant = store.getTenantByProfileId(req.auth.sub);
  if (!tenant) {
    res.status(400).json({ error: "You must have an assigned room stay before submitting payment reports." });
    return;
  }
  const rawBody = req.body && typeof req.body === "object" ? req.body : {};
  if (rawBody.status !== void 0 && rawBody.status !== "pending") {
    res.status(403).json({ error: "Payment verification status can only be set by administration." });
    return;
  }
  if (rawBody.tenantId !== void 0 && rawBody.tenantId !== tenant.id) {
    res.status(403).json({ error: "Cannot submit payment proof for another boarder." });
    return;
  }
  const parsed = z.object({
    invoiceId: z.union([z.string().uuid(), z.literal("advance"), z.literal("auto")]).nullable().optional(),
    amount: z.coerce.number().positive("Payment amount must be greater than zero."),
    method: z.enum(["cash", "gcash", "maya", "bank_transfer", "other"]),
    referenceNo: z.string().trim().max(80).nullable().optional(),
    paidDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Select a valid payment date.").nullable().optional(),
    proofImageUrl: z.string().trim().refine(
      (val) => {
        const clean = val.split("?")[0];
        return clean.startsWith("/api/files/proofs/") || clean.startsWith("/uploads/proofs/") || val.startsWith("https://");
      },
      "Invalid proof image URL."
    ).nullable().optional(),
    notes: z.string().trim().max(300).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Please check your payment report details." });
    return;
  }
  try {
    const cleanProofUrl = parsed.data.proofImageUrl ? parsed.data.proofImageUrl.split("?")[0] : null;
    const ocr = cleanProofUrl ? await getCachedOrScanProof(cleanProofUrl, PROOFS_UPLOAD_DIR) : null;
    const proof = store.submitPaymentProof({
      tenantId: tenant.id,
      ...parsed.data,
      ocr
    });
    res.status(201).json({
      proof: {
        ...proof,
        proofImageUrl: signProofAccessPath(proof.proofImageUrl, req.auth.sub, 300)
      }
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
var tenantTicketCreateSchema = z.object({
  roomId: z.string().uuid(),
  title: z.string().trim().min(3).max(140),
  description: z.string().trim().min(5).max(1500),
  category: z.enum(["plumbing", "electrical", "furniture", "internet", "cleaning", "other"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  photoUrl: z.string().trim().refine(
    (val) => val.startsWith("/uploads/repairs/") || val.startsWith("http://") || val.startsWith("https://"),
    "Invalid repair photo URL"
  ).nullable().optional()
});
app.post("/api/tenant/tickets", requireTenant, (req, res) => {
  const tenant = store.getTenantByProfileId(req.auth.sub);
  if (!tenant) {
    res.status(400).json({ error: "Please complete tenant onboarding first." });
    return;
  }
  const parsed = tenantTicketCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid ticket details." });
    return;
  }
  try {
    const ticket = store.createTicket({
      tenantId: tenant.id,
      ...parsed.data
    });
    res.status(201).json({ ticket });
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});
var tenantTicketUpdateSchema = z.object({
  title: z.string().trim().min(3).max(140).optional(),
  description: z.string().trim().min(5).max(1500).optional(),
  category: z.enum(["plumbing", "electrical", "furniture", "internet", "cleaning", "other"]).optional(),
  priority: z.enum(["low", "medium", "high", "urgent"]).optional(),
  photoUrl: z.string().trim().refine(
    (val) => val.startsWith("/uploads/repairs/") || val.startsWith("http://") || val.startsWith("https://"),
    "Invalid repair photo URL"
  ).nullable().optional()
});
app.patch("/api/tenant/tickets/:id", requireTenant, (req, res) => {
  const tenant = store.getTenantByProfileId(req.auth.sub);
  if (!tenant) {
    res.status(400).json({ error: "Tenant record not found." });
    return;
  }
  const parsed = tenantTicketUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid ticket update." });
    return;
  }
  try {
    const ticket = store.updateTicketAsTenant(String(req.params.id), tenant.id, parsed.data);
    res.json({ ticket });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.delete("/api/tenant/tickets/:id", requireTenant, (req, res) => {
  const tenant = store.getTenantByProfileId(req.auth.sub);
  if (!tenant) {
    res.status(400).json({ error: "Tenant record not found." });
    return;
  }
  try {
    store.deleteTicket(String(req.params.id), "user", tenant.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.delete("/api/tenant/inquiries/:id", requireTenant, (req, res) => {
  const profile = store.getProfileById(req.auth.sub);
  const email = profile?.email || req.auth.email;
  try {
    store.cancelInquiryAsTenant(String(req.params.id), email);
    res.json({ deleted: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.get("/api/admin/notifications/stream", requireAdmin, (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();
  res.write(`event: connected
data: ${JSON.stringify({ ok: true })}

`);
  const keepAlive = setInterval(() => {
    res.write(": ping\n\n");
  }, 25e3);
  const unsubscribe = subscribeNotifications((event, data) => {
    res.write(`event: ${event}
data: ${JSON.stringify(data)}

`);
  });
  req.on("close", () => {
    clearInterval(keepAlive);
    unsubscribe();
  });
});
app.get("/api/admin/dashboard", requireAdmin, (_req, res) => {
  store.runAuto30DayBillingSweep();
  res.json({
    kpis: store.getDashboardKpis(),
    notifications: store.listNotifications(),
    recentInquiries: store.listInquiries().slice(0, 8),
    supabase: getSupabaseStatus(),
    smtpConfigured: isSmtpConfigured()
  });
});
app.get("/api/admin/settings", requireAdmin, (_req, res) => {
  res.json({ settings: store.getSettings() });
});
app.put("/api/admin/settings", requireAdmin, (req, res) => {
  const parsed = z.object({
    businessName: z.string().trim().min(2, "Business name is required.").max(120).optional(),
    address: z.string().trim().min(5, "Address is required.").max(240).optional(),
    contactNumber: z.string().trim().min(6, "Contact number is required.").max(40).optional(),
    email: z.string().trim().email("Valid business email is required.").optional(),
    paymentInstructions: z.string().trim().min(5, "Payment instructions are required.").max(1500).optional(),
    dueDay: z.coerce.number().int().min(1).max(28).optional(),
    houseRules: z.string().trim().min(5, "House rules cannot be empty.").max(4e3).optional(),
    heroPhotoUrl: z.string().trim().max(500).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid settings data." });
    return;
  }
  const previousHeroUrl = (store.getSettings().heroPhotoUrl || "").trim().split("?")[0];
  const settings = store.updateSettings(parsed.data);
  const nextHeroUrl = (settings.heroPhotoUrl || "").trim().split("?")[0];
  if (previousHeroUrl && previousHeroUrl !== nextHeroUrl && previousHeroUrl.startsWith("/uploads/rooms/") && !store.isRoomImageReferenced(previousHeroUrl)) {
    const fileName = previousHeroUrl.slice("/uploads/rooms/".length);
    if (/^[a-zA-Z0-9._-]+\.(png|jpg|jpeg|webp)$/i.test(fileName)) {
      const targetPath = path4.resolve(ROOMS_UPLOAD_DIR, fileName);
      if (targetPath.startsWith(ROOMS_UPLOAD_DIR + path4.sep) && fs4.existsSync(targetPath)) {
        try {
          fs4.unlinkSync(targetPath);
        } catch {
        }
      }
    }
  }
  res.json({ settings });
});
app.get("/api/admin/applications", requireAdmin, (_req, res) => {
  res.json({ applications: store.listApplications() });
});
app.post("/api/admin/applications/:id/approve", requireAdmin, (req, res) => {
  const parsed = z.object({
    moveInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Move-in date is required."),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Move-in date is required." });
    return;
  }
  try {
    const result = store.approveApplication(String(req.params.id), req.auth.sub, parsed.data);
    res.json(result);
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.post("/api/admin/applications/:id/reject", requireAdmin, (req, res) => {
  const parsed = z.object({
    reason: z.string().trim().min(2, "Please enter a reason before rejecting.").max(500)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Please enter a reason before rejecting." });
    return;
  }
  try {
    const application = store.rejectApplication(String(req.params.id), req.auth.sub, parsed.data.reason);
    res.json({ application });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/notifications/:id/read", requireAdmin, (req, res) => {
  store.markNotificationRead(String(req.params.id));
  res.json({ ok: true });
});
app.post("/api/admin/notifications/read-all", requireAdmin, (_req, res) => {
  store.markAllNotificationsRead();
  res.json({ ok: true });
});
app.get("/api/admin/email-outbox", requireAdmin, (_req, res) => {
  res.json({ outbox: store.listEmailOutbox() });
});
app.get("/api/admin/dormitelles", requireAdmin, (_req, res) => {
  res.json({ dormitelles: store.listDormitelles(true) });
});
var dormitelleSchema = z.object({
  name: z.string().trim().min(2, "Listing name is required.").max(120),
  address: z.string().trim().min(3, "Address is required.").max(240),
  listingType: z.enum(["dormitory", "unit"]).optional(),
  propertyCategory: z.enum(["studio_type", "boarding_house"]).optional(),
  rateBasis: z.enum(["per_room", "per_head"]).optional(),
  defaultMonthlyRate: z.coerce.number().min(0).nullable().optional(),
  defaultCapacity: z.coerce.number().int().min(0).max(50).nullable().optional(),
  defaultSecurityDeposit: z.coerce.number().min(0).nullable().optional(),
  description: z.string().trim().max(2e3).optional().default(""),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  photoUrl: z.string().trim().refine(
    (val) => !val || val.startsWith("/") || val.startsWith("http://") || val.startsWith("https://"),
    "Cover photo URL must start with /, http://, or https://"
  ).nullable().optional(),
  status: z.enum(["active", "archived"]).optional()
});
app.post("/api/admin/dormitelles", requireAdmin, (req, res) => {
  const parsed = dormitelleSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid listing details." });
    return;
  }
  try {
    const dormitelle = store.createDormitelle(parsed.data);
    res.status(201).json({ dormitelle });
  } catch (err) {
    const msg = err.message;
    res.status(msg.includes("already exists") ? 409 : 400).json({ error: msg });
  }
});
app.patch("/api/admin/dormitelles/:id", requireAdmin, (req, res) => {
  const parsed = dormitelleSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid Dormitelle update." });
    return;
  }
  try {
    const dormitelle = store.updateDormitelle(String(req.params.id), parsed.data);
    res.json({ dormitelle });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.delete("/api/admin/dormitelles/:id", requireAdmin, (req, res) => {
  try {
    store.deleteDormitelle(String(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.get("/api/admin/rooms", requireAdmin, (_req, res) => {
  res.json({ rooms: store.listRooms(true) });
});
var roomSchema = z.object({
  roomNumber: z.string().trim().min(1).max(32),
  title: z.string().trim().min(2).max(140),
  dormitelleId: z.string().uuid().nullable().optional(),
  buildingName: z.string().trim().max(120).nullable().optional(),
  propertyCategory: z.enum(["studio_type", "boarding_house"]),
  floor: z.coerce.number().int().min(0).max(99),
  roomType: z.enum(["single", "double", "quad", "bedspace"]),
  capacity: z.coerce.number().int().min(1).max(20),
  monthlyRate: z.coerce.number().positive(),
  ratePerHead: z.coerce.number().positive().optional(),
  rateBasis: z.enum(["per_room", "per_head"]).optional(),
  securityDeposit: z.coerce.number().min(0),
  status: z.enum(["operational", "maintenance", "closed"]),
  isActive: z.boolean().optional(),
  address: z.string().trim().min(3).max(240),
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  photoUrl: z.string().trim().refine(
    (val) => !val || val.startsWith("/") || val.startsWith("http://") || val.startsWith("https://"),
    "Room photo URL must start with /, http://, or https://"
  ).nullable().optional(),
  description: z.string().trim().max(2e3).optional().default(""),
  manualOccupants: z.coerce.number().int().min(0).max(20).optional(),
  utilityAssignments: z.array(
    z.object({
      utilityId: z.string().uuid(),
      isIncluded: z.boolean(),
      extraFee: z.coerce.number().min(0)
    })
  ).optional()
});
app.post("/api/admin/rooms", requireAdmin, (req, res) => {
  const parsed = roomSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid room details." });
    return;
  }
  try {
    const room = store.createRoom(parsed.data);
    res.status(201).json({ room });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.patch("/api/admin/rooms/:id", requireAdmin, (req, res) => {
  const parsed = roomSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid room update." });
    return;
  }
  try {
    const room = store.updateRoom(String(req.params.id), parsed.data, req.auth.sub);
    res.json({ room });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.delete("/api/admin/rooms/:id", requireAdmin, (req, res) => {
  try {
    store.deleteRoom(String(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.get("/api/admin/utilities", requireAdmin, (_req, res) => {
  res.json({ utilities: store.listUtilities() });
});
app.post("/api/admin/utilities", requireAdmin, (req, res) => {
  const parsed = z.object({ name: z.string().trim().min(2).max(80), description: z.string().trim().max(240).optional() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid utility." });
    return;
  }
  try {
    const utility = store.createUtility(parsed.data.name, parsed.data.description);
    res.status(201).json({ utility });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.patch("/api/admin/utilities/:id", requireAdmin, (req, res) => {
  const parsed = z.object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(240).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid utility update." });
    return;
  }
  try {
    const utility = store.updateUtility(String(req.params.id), parsed.data);
    res.json({ utility });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.delete("/api/admin/utilities/:id", requireAdmin, (req, res) => {
  try {
    store.deleteUtility(String(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.post("/api/admin/rooms/:roomId/utilities/by-name", requireAdmin, (req, res) => {
  const parsed = z.object({
    name: z.string().trim().min(2, "Type at least 2 characters for what is included").max(80),
    isIncluded: z.boolean(),
    extraFee: z.coerce.number().min(0)
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid room inclusion details." });
    return;
  }
  try {
    const result = store.setRoomUtilityByName(
      String(req.params.roomId),
      parsed.data.name,
      parsed.data.isIncluded,
      parsed.data.extraFee
    );
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.put("/api/admin/rooms/:roomId/utilities/:utilityId", requireAdmin, (req, res) => {
  const parsed = z.object({ isIncluded: z.boolean(), extraFee: z.coerce.number().min(0) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid utility assignment." });
    return;
  }
  try {
    const link = store.setRoomUtility(
      String(req.params.roomId),
      String(req.params.utilityId),
      parsed.data.isIncluded,
      parsed.data.extraFee
    );
    res.json({ link });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.delete("/api/admin/rooms/:roomId/utilities/:utilityId", requireAdmin, (req, res) => {
  store.removeRoomUtility(String(req.params.roomId), String(req.params.utilityId));
  res.json({ deleted: true });
});
app.get("/api/admin/inquiries", requireAdmin, (_req, res) => {
  res.json({ inquiries: store.listInquiries() });
});
app.patch("/api/admin/inquiries/:id", requireAdmin, (req, res) => {
  const parsed = z.object({
    inquiryType: z.enum(["appointment", "reservation", "service_inquiry"]).optional(),
    roomId: z.string().uuid().nullable().optional(),
    fullName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().optional(),
    phone: z.string().trim().min(4).max(40).optional(),
    preferredDate: z.string().trim().nullable().optional(),
    preferredTime: z.string().trim().nullable().optional(),
    serviceTopic: z.string().trim().max(120).nullable().optional(),
    message: z.string().trim().min(2).max(2e3).optional(),
    status: z.enum(["pending", "confirmed", "completed", "declined"]).optional(),
    adminNotes: z.string().trim().max(1e3).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid inquiry update." });
    return;
  }
  try {
    const inquiry = store.updateInquiryAsAdmin(String(req.params.id), parsed.data);
    res.json({ inquiry });
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});
app.delete("/api/admin/inquiries/:id", requireAdmin, (req, res) => {
  store.deleteInquiry(String(req.params.id));
  res.json({ deleted: true });
});
app.get("/api/admin/tenants", requireAdmin, (_req, res) => {
  res.json({ tenants: store.listTenants() });
});
var adminTenantSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(60),
  lastName: z.string().trim().min(1, "Last name is required").max(60),
  fullName: z.string().trim().max(120).optional(),
  email: z.string().trim().email("Valid email is required").optional().or(z.literal("")),
  phone: z.string().trim().max(40).optional(),
  schoolOrWorkplace: z.string().trim().max(160).optional(),
  emergencyContactName: z.string().trim().max(120).optional().or(z.literal("")),
  emergencyContactPhone: z.string().trim().max(40).optional().or(z.literal("")),
  password: z.string().min(8).max(128).optional().or(z.literal("")),
  roomId: z.string().uuid().optional().or(z.literal("")),
  moveInDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  monthlyRent: z.coerce.number().positive().optional()
});
app.post("/api/admin/tenants", requireAdmin, (req, res) => {
  const parsed = adminTenantSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid tenant details." });
    return;
  }
  try {
    const tenant = store.createTenantAsAdmin({
      ...parsed.data,
      email: parsed.data.email || void 0,
      password: parsed.data.password || void 0,
      roomId: parsed.data.roomId || void 0,
      moveInDate: parsed.data.moveInDate || void 0
    });
    res.status(201).json({ tenant });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.patch("/api/admin/tenants/:id", requireAdmin, (req, res) => {
  const parsed = z.object({
    firstName: z.string().trim().min(1).max(60).optional(),
    lastName: z.string().trim().min(1).max(60).optional(),
    fullName: z.string().trim().min(2).max(120).optional(),
    email: z.string().trim().email().optional().or(z.literal("")),
    phone: z.string().trim().max(40).nullable().optional(),
    schoolOrWorkplace: z.string().trim().max(160).nullable().optional(),
    emergencyContactName: z.string().trim().max(120).optional(),
    emergencyContactPhone: z.string().trim().max(40).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid tenant update." });
    return;
  }
  try {
    const tenant = store.updateTenantAsAdmin(String(req.params.id), parsed.data);
    res.json({ tenant });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.patch("/api/admin/tenants/:id/status", requireAdmin, (req, res) => {
  const parsed = z.object({ isActive: z.boolean() }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Account status is required." });
    return;
  }
  try {
    const tenant = store.setTenantAccountActive(String(req.params.id), parsed.data.isActive);
    res.json({ tenant });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/tenants/:id/reset-password", requireAdmin, (req, res) => {
  const parsed = z.object({ newPassword: z.string().min(8, "Password must be at least 8 characters").max(128) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid new password." });
    return;
  }
  try {
    store.resetTenantPasswordAsAdmin(String(req.params.id), parsed.data.newPassword);
    res.json({ ok: true });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/tenants/:id/regenerate-code", requireAdmin, (req, res) => {
  try {
    const tenant = store.regenerateTenantPreRegCode(String(req.params.id));
    res.json({ tenant });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/tenants/:id/move-out", requireAdmin, (req, res) => {
  const parsed = z.object({
    moveOutDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()
  }).safeParse(req.body || {});
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid move-out date." });
    return;
  }
  try {
    const result = store.moveOutTenantAsAdmin(String(req.params.id), req.auth.sub, parsed.data.moveOutDate);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/tenants/:id/refund-credit", requireAdmin, (req, res) => {
  const parsed = z.object({
    amount: z.coerce.number().positive("Refund amount must be greater than zero."),
    notes: z.string().trim().min(2, "Please provide a brief refund reason or notes.").max(300)
  }).safeParse(req.body || {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid refund details." });
    return;
  }
  try {
    const result = store.refundTenantCredit(
      String(req.params.id),
      parsed.data.amount,
      req.auth.sub,
      parsed.data.notes
    );
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.delete("/api/admin/tenants/:id", requireAdmin, (req, res) => {
  try {
    store.deleteTenantAsAdmin(String(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.get("/api/admin/leases", requireAdmin, (_req, res) => {
  store.runAuto30DayBillingSweep();
  res.json({
    leases: store.listLeases(),
    moveOutRequests: store.listMoveOutRequests()
  });
});
app.get("/api/admin/move-out-requests", requireAdmin, (_req, res) => {
  res.json({ moveOutRequests: store.listMoveOutRequests() });
});
app.post("/api/admin/move-out-requests/:id/review", requireAdmin, (req, res) => {
  const parsed = z.object({
    decision: z.enum(["confirmed", "declined"]),
    adminNotes: z.string().trim().max(400).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid move-out review decision." });
    return;
  }
  try {
    const result = store.reviewMoveOutRequestAsAdmin(String(req.params.id), parsed.data.decision, {
      adminNotes: parsed.data.adminNotes
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
var leaseCreateSchema = z.object({
  tenantId: z.string().uuid(),
  roomId: z.string().uuid(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  monthlyRent: z.coerce.number().positive(),
  securityDeposit: z.coerce.number().min(0),
  status: z.enum(["pending", "active", "ended", "cancelled"])
});
app.post("/api/admin/leases", requireAdmin, (req, res) => {
  const parsed = leaseCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid lease data." });
    return;
  }
  try {
    const lease = store.createLease(parsed.data);
    res.status(201).json({ lease });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.patch("/api/admin/leases/:id", requireAdmin, (req, res) => {
  const parsed = z.object({
    roomId: z.string().uuid().optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    monthlyRent: z.coerce.number().positive().optional(),
    securityDeposit: z.coerce.number().min(0).optional(),
    status: z.enum(["pending", "active", "ended", "cancelled"]).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid lease update." });
    return;
  }
  try {
    const lease = store.updateLeaseAsAdmin(String(req.params.id), parsed.data);
    res.json({ lease });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.delete("/api/admin/leases/:id", requireAdmin, (req, res) => {
  try {
    store.deleteLease(String(req.params.id));
    res.json({ deleted: true });
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.get("/api/admin/occupancies", requireAdmin, (req, res) => {
  const activeOnly = req.query.activeOnly === "true";
  res.json({ occupancies: store.listOccupancies(activeOnly) });
});
app.get("/api/admin/invoices", requireAdmin, (req, res) => {
  store.runScheduledMonthlyRentJobIfDue();
  store.runAuto30DayBillingSweep();
  res.json({
    invoices: store.listInvoices(),
    payments: store.listPayments(),
    paymentProofs: store.listPaymentProofs(void 0, req.auth.sub),
    paymentMethods: store.listPaymentMethods(false),
    auditLogs: store.listAuditLogs(),
    occupancies: store.listOccupancies(),
    electricityPeriods: store.listElectricityPeriods(),
    rentRunLogs: store.listRentRunLogs(),
    creditLedger: store.listTenantCreditLedger()
  });
});
app.get("/api/admin/payment-methods", requireAdmin, (_req, res) => {
  res.json({ paymentMethods: store.listPaymentMethods(false) });
});
app.patch("/api/admin/payment-methods/:id", requireAdmin, (req, res) => {
  const parsed = z.object({
    name: z.string().trim().min(2).max(60).optional(),
    accountName: z.string().trim().min(2).max(120).optional(),
    accountNumber: z.string().trim().min(2).max(80).optional(),
    qrImageUrl: z.string().trim().refine(
      (val) => !val || val.startsWith("/uploads/qr/") || val.startsWith("https://"),
      "Invalid QR image URL."
    ).nullable().optional(),
    instructions: z.string().trim().min(3).max(2e3).optional(),
    isActive: z.boolean().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid payment method update." });
    return;
  }
  try {
    const paymentMethod = store.updatePaymentMethod(String(req.params.id), parsed.data, req.auth.sub);
    res.json({ paymentMethod });
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});
app.get("/api/admin/audit-logs", requireAdmin, (_req, res) => {
  res.json({ auditLogs: store.listAuditLogs() });
});
app.post("/api/admin/payment-proofs/:id/approve", requireAdmin, (req, res) => {
  const parsed = z.object({
    amount: z.coerce.number().positive().optional(),
    adminNotes: z.string().trim().max(300).nullable().optional()
  }).safeParse(req.body || {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid confirmation details." });
    return;
  }
  try {
    const result = store.reviewPaymentProof(String(req.params.id), "approved", req.auth.sub, parsed.data);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/payment-proofs/:id/reject", requireAdmin, (req, res) => {
  const parsed = z.object({
    adminNotes: z.string().trim().min(2, "Please enter a reason before rejecting.").max(300)
  }).safeParse(req.body || {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Please enter a reason before rejecting." });
    return;
  }
  try {
    const result = store.reviewPaymentProof(String(req.params.id), "rejected", req.auth.sub, parsed.data);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/invoices/check-cycles", requireAdmin, (_req, res) => {
  const result = store.runAuto30DayBillingSweep();
  res.json({ createdCount: result.createdCount });
});
app.post("/api/admin/invoices/generate", requireAdmin, (req, res) => {
  const parsed = z.object({
    month: z.string().regex(/^\d{4}-\d{2}/),
    tenantId: z.string().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Billing period (YYYY-MM) is required." });
    return;
  }
  try {
    const result = store.generateMonthlyRentBills(parsed.data.month, {
      triggeredBy: "manual",
      actorId: req.auth.sub,
      tenantId: parsed.data.tenantId
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/invoices/generate-rent", requireAdmin, (req, res) => {
  const parsed = z.object({
    period: z.string().regex(/^\d{4}-\d{2}$/, "Billing period must be YYYY-MM.").optional(),
    tenantId: z.string().optional()
  }).safeParse(req.body || {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid billing period format." });
    return;
  }
  try {
    const result = store.generateMonthlyRentBills(parsed.data.period, {
      triggeredBy: "manual",
      actorId: req.auth.sub,
      tenantId: parsed.data.tenantId
    });
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.get("/api/admin/rent-runs", requireAdmin, (_req, res) => {
  res.json({ rentRunLogs: store.listRentRunLogs() });
});
var electricitySplitInputSchema = z.object({
  roomId: z.string().uuid("Select a valid room."),
  period: z.string().regex(/^\d{4}-\d{2}$/, "Period must be YYYY-MM."),
  inputMode: z.enum(["total", "meter"]),
  splitMode: z.enum(["equal", "prorated"]).optional().default("equal"),
  totalAmount: z.coerce.number().optional(),
  prevReading: z.coerce.number().nullable().optional(),
  currReading: z.coerce.number().nullable().optional(),
  ratePerKwh: z.coerce.number().nullable().optional()
});
app.get("/api/admin/electricity-periods", requireAdmin, (req, res) => {
  const roomId = typeof req.query.roomId === "string" ? req.query.roomId : void 0;
  res.json({ electricityPeriods: store.listElectricityPeriods(roomId) });
});
app.post("/api/admin/electricity-periods/preview", requireAdmin, (req, res) => {
  const parsed = electricitySplitInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid electricity input." });
    return;
  }
  try {
    const preview = store.previewElectricitySplit(parsed.data);
    res.json({ preview });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/electricity-periods/publish", requireAdmin, (req, res) => {
  const parsed = electricitySplitInputSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid electricity input." });
    return;
  }
  try {
    const result = store.publishElectricitySplit(parsed.data, req.auth.sub);
    res.status(201).json(result);
  } catch (err) {
    res.status(409).json({ error: err.message });
  }
});
app.get("/api/admin/integrity-check", requireAdmin, (_req, res) => {
  res.json({ report: store.runDataIntegrityCheck() });
});
app.get("/api/admin/2fa/status", requireAdmin, (_req, res) => {
  res.json({ twoFactor: store.getAdminTwoFactorStatus() });
});
app.post("/api/admin/2fa/setup", requireAdmin, (_req, res) => {
  res.json({ setup: store.beginAdminTwoFactorSetup() });
});
app.post("/api/admin/2fa/enable", requireAdmin, (req, res) => {
  const parsed = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter a valid 6-digit code.") }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Enter a valid 6-digit code." });
    return;
  }
  try {
    const twoFactor = store.enableAdminTwoFactor(parsed.data.code, req.auth.sub);
    res.json({ twoFactor });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/2fa/disable", requireAdmin, (req, res) => {
  const parsed = z.object({ code: z.string().trim().regex(/^\d{6}$/, "Enter your 6-digit code.") }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Enter your 6-digit code." });
    return;
  }
  try {
    const twoFactor = store.disableAdminTwoFactor(parsed.data.code, req.auth.sub);
    res.json({ twoFactor });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/invoices", requireAdmin, (req, res) => {
  const parsed = z.object({
    leaseId: z.string().uuid(),
    billingMonth: z.string().min(7),
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    amountDue: z.coerce.number().positive(),
    type: z.enum(["rent", "electricity", "other"]).optional(),
    rentAmount: z.coerce.number().min(0).optional(),
    waterAmount: z.coerce.number().min(0).optional(),
    electricityAmount: z.coerce.number().min(0).optional(),
    otherAmount: z.coerce.number().min(0).optional(),
    notes: z.string().trim().max(500).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid bill details." });
    return;
  }
  try {
    const invoice = store.createCustomInvoice(parsed.data, req.auth.sub);
    res.status(201).json({ invoice });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.patch("/api/admin/invoices/:id", requireAdmin, (req, res) => {
  const parsed = z.object({
    dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    amountDue: z.coerce.number().positive().optional(),
    rentAmount: z.coerce.number().min(0).optional(),
    waterAmount: z.coerce.number().min(0).optional(),
    electricityAmount: z.coerce.number().min(0).optional(),
    otherAmount: z.coerce.number().min(0).optional(),
    notes: z.string().trim().max(500).nullable().optional(),
    status: z.enum(["issued", "void"]).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid bill update." });
    return;
  }
  try {
    const invoice = store.updateInvoiceAsAdmin(String(req.params.id), parsed.data, req.auth.sub);
    res.json({ invoice });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.delete("/api/admin/invoices/:id", requireAdmin, (_req, res) => {
  res.status(405).json({ error: "Bills cannot be deleted. Void an unpaid bill instead." });
});
app.post("/api/admin/invoices/:id/void", requireAdmin, (req, res) => {
  try {
    const invoice = store.voidInvoice(String(req.params.id), req.auth.sub);
    res.json({ invoice });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/payments/cash", requireAdmin, (req, res) => {
  const parsed = z.object({
    tenantId: z.string().uuid("Select a boarder."),
    invoiceId: z.string().uuid().nullable().optional(),
    amount: z.coerce.number().positive("Payment amount must be greater than \u20B10."),
    paidDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    notes: z.string().trim().max(300).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid cash payment entry." });
    return;
  }
  try {
    const result = store.recordTenantCashPayment({
      ...parsed.data,
      recordedBy: req.auth.sub
    });
    res.status(201).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/payments", requireAdmin, (req, res) => {
  const parsed = z.object({
    invoiceId: z.string().uuid(),
    amount: z.coerce.number().positive(),
    method: z.enum(["cash", "gcash", "maya", "bank_transfer", "other"]),
    referenceNo: z.string().trim().max(80).optional(),
    paidDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
    notes: z.string().trim().max(300).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid payment entry." });
    return;
  }
  try {
    const payment = store.recordPayment({
      ...parsed.data,
      recordedBy: req.auth.sub
    });
    res.status(201).json({ payment });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.post("/api/admin/payments/:id/void", requireAdmin, (req, res) => {
  const parsed = z.object({
    reason: z.string().trim().min(2, "Enter a reason before voiding this payment.").max(300)
  }).safeParse(req.body || {});
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Enter a void reason." });
    return;
  }
  try {
    const payment = store.voidPaymentAsAdmin(String(req.params.id), req.auth.sub, parsed.data.reason);
    res.json({ payment });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.patch("/api/admin/payments/:id", requireAdmin, (_req, res) => {
  res.status(405).json({ error: "Recorded payments cannot be edited. Void with a reason instead." });
});
app.delete("/api/admin/payments/:id", requireAdmin, (_req, res) => {
  res.status(405).json({ error: "Payment records cannot be deleted. Use Void payment instead." });
});
app.get("/api/admin/tickets", requireAdmin, (_req, res) => {
  res.json({ tickets: store.listTickets() });
});
app.post("/api/admin/tickets", requireAdmin, (req, res) => {
  const parsed = z.object({
    tenantId: z.string().uuid(),
    roomId: z.string().uuid(),
    title: z.string().trim().min(3).max(140),
    description: z.string().trim().min(5).max(1500),
    category: z.enum(["plumbing", "electrical", "furniture", "internet", "cleaning", "other"]),
    priority: z.enum(["low", "medium", "high", "urgent"]),
    status: z.enum(["open", "in_progress", "resolved", "closed"]).optional(),
    photoUrl: z.string().trim().refine(
      (val) => val.startsWith("/uploads/repairs/") || val.startsWith("http://") || val.startsWith("https://"),
      "Invalid repair photo URL"
    ).nullable().optional(),
    adminNotes: z.string().trim().max(1e3).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid repair request." });
    return;
  }
  try {
    const ticket = store.createTicketAsAdmin(parsed.data);
    res.status(201).json({ ticket });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});
app.patch("/api/admin/tickets/:id", requireAdmin, (req, res) => {
  const parsed = z.object({
    roomId: z.string().uuid().optional(),
    title: z.string().trim().min(3).max(140).optional(),
    description: z.string().trim().min(5).max(1500).optional(),
    category: z.enum(["plumbing", "electrical", "furniture", "internet", "cleaning", "other"]).optional(),
    status: z.enum(["open", "in_progress", "resolved", "cancelled", "closed"]).optional(),
    photoUrl: z.string().trim().refine(
      (val) => val.startsWith("/uploads/repairs/") || val.startsWith("http://") || val.startsWith("https://"),
      "Invalid repair photo URL"
    ).nullable().optional(),
    adminNotes: z.string().trim().max(1e3).nullable().optional(),
    priority: z.enum(["low", "medium", "high", "urgent"]).optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid ticket update." });
    return;
  }
  try {
    const ticket = store.updateTicketAsAdmin(String(req.params.id), parsed.data);
    res.json({ ticket });
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});
app.delete("/api/admin/tickets/:id", requireAdmin, (req, res) => {
  try {
    store.deleteTicket(String(req.params.id), "admin");
    res.json({ deleted: true });
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});
app.get("/api/admin/announcements", requireAdmin, (_req, res) => {
  res.json({ announcements: store.listAnnouncements(true) });
});
app.post("/api/admin/announcements", requireAdmin, (req, res) => {
  const parsed = z.object({
    title: z.string().trim().min(3, "Title is required").max(140),
    body: z.string().trim().min(5, "Notice content is required").max(2e3),
    category: z.enum(["general", "billing", "maintenance", "rules"]),
    audience: z.enum(["public", "tenants"]).optional(),
    isPinned: z.boolean().optional(),
    photoUrl: z.string().trim().refine(
      (val) => !val || val.startsWith("/") || val.startsWith("http://") || val.startsWith("https://"),
      "Announcement photo URL must start with /, http://, or https://"
    ).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid announcement." });
    return;
  }
  const announcement = store.createAnnouncement(parsed.data);
  res.status(201).json({ announcement });
});
app.patch("/api/admin/announcements/:id", requireAdmin, (req, res) => {
  const parsed = z.object({
    title: z.string().trim().min(3).max(140).optional(),
    body: z.string().trim().min(5).max(2e3).optional(),
    category: z.enum(["general", "billing", "maintenance", "rules"]).optional(),
    audience: z.enum(["public", "tenants"]).optional(),
    isPinned: z.boolean().optional(),
    photoUrl: z.string().trim().refine(
      (val) => !val || val.startsWith("/") || val.startsWith("http://") || val.startsWith("https://"),
      "Announcement photo URL must start with /, http://, or https://"
    ).nullable().optional()
  }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid announcement update." });
    return;
  }
  try {
    const announcement = store.updateAnnouncement(String(req.params.id), parsed.data);
    res.json({ announcement });
  } catch (err) {
    res.status(404).json({ error: err.message });
  }
});
app.delete("/api/admin/announcements/:id", requireAdmin, (req, res) => {
  store.deleteAnnouncement(String(req.params.id));
  res.json({ deleted: true });
});
app.get("/api/admin/reports", requireAdmin, (req, res) => {
  const from = typeof req.query.from === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.from) ? req.query.from : null;
  const to = typeof req.query.to === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.to) ? req.query.to : null;
  res.json({ reports: store.getReports(from, to) });
});
app.get("/api/admin/backup", requireAdmin, (_req, res) => {
  const snapshot = store.exportBackupSnapshot();
  const stamp = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Content-Disposition", `attachment; filename="residence-backup-${stamp}.json"`);
  res.send(JSON.stringify(snapshot, null, 2));
});
app.all("/api/*", (_req, res) => {
  res.status(404).json({ error: "API route not found." });
});
app.use(
  (err, _req, res, _next) => {
    console.error("Unhandled server error:", err);
    if (!res.headersSent) {
      res.status(500).json({ error: err?.message || "Internal server error." });
    }
  }
);
async function startServer() {
  const port = Number(process.env.PORT || 3e3);
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd && !IS_VERCEL) {
    const vitePkg = "vite";
    const { createServer: createViteServer } = await import(vitePkg);
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path4.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexPath = path4.join(distDir, "index.html");
      if (fs4.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send("Build output not found.");
      }
    });
  }
  setInterval(() => {
    store.runScheduledMonthlyRentJobIfDue();
    store.runAuto30DayBillingSweep();
  }, 60 * 60 * 1e3);
  app.listen(port, "0.0.0.0", () => {
    console.log(`${getAppName()} full-stack server running on http://0.0.0.0:${port}`);
  });
}
if (!IS_VERCEL) {
  void startServer();
}
var server_default = app;
export {
  app,
  server_default as default
};
