import fs from "node:fs";
import path from "node:path";

const requestUrl = process.env.ACTIONS_ID_TOKEN_REQUEST_URL;
const requestToken = process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN;
const endpoint =
  process.env.ANDROID_SIGNING_ENDPOINT ??
  "https://cookforever-pl.vercel.app/api/internal/android-signing";

if (!requestUrl || !requestToken) {
  throw new Error("GitHub Actions OIDC token is unavailable. Check id-token: write permission.");
}

const oidcUrl = new URL(requestUrl);
oidcUrl.searchParams.set("audience", endpoint);

const oidcResponse = await fetch(oidcUrl, {
  headers: { Authorization: "Bearer " + requestToken },
  cache: "no-store"
});
if (!oidcResponse.ok) {
  throw new Error("GitHub Actions could not issue an OIDC identity token.");
}

const oidcPayload = await oidcResponse.json();
if (typeof oidcPayload.value !== "string" || !oidcPayload.value) {
  throw new Error("GitHub Actions returned an empty OIDC token.");
}

const signingResponse = await fetch(endpoint, {
  method: "POST",
  headers: {
    Authorization: "Bearer " + oidcPayload.value,
    "Content-Type": "application/json"
  },
  body: "{}",
  cache: "no-store"
});

const signingPayload = await signingResponse.json().catch(() => ({}));
if (!signingResponse.ok) {
  throw new Error(
    "CookForever signing endpoint returned HTTP " +
      signingResponse.status +
      ": " +
      (signingPayload.error ?? "unknown error")
  );
}

const { keystoreBase64, storePassword, keyAlias, keyPassword } = signingPayload;
if (
  typeof keystoreBase64 !== "string" ||
  typeof storePassword !== "string" ||
  typeof keyAlias !== "string" ||
  typeof keyPassword !== "string"
) {
  throw new Error("CookForever signing endpoint returned incomplete signing data.");
}

const keystore = Buffer.from(keystoreBase64, "base64");
if (keystore.length < 1500) {
  throw new Error("The returned Android signing keystore is invalid or incomplete.");
}

const appDirectory = process.cwd();
const androidAppDirectory = path.join(appDirectory, "android", "app");
fs.mkdirSync(androidAppDirectory, { recursive: true });

const keystorePath = path.join(androidAppDirectory, "cookforever-upload.p12");
fs.writeFileSync(keystorePath, keystore, { mode: 0o600 });

const gradleProperties = path.join(appDirectory, "android", "gradle.properties");
const signingProperties = [
  "",
  "MYAPP_UPLOAD_STORE_FILE=cookforever-upload.p12",
  "MYAPP_UPLOAD_STORE_PASSWORD=" + storePassword,
  "MYAPP_UPLOAD_KEY_ALIAS=" + keyAlias,
  "MYAPP_UPLOAD_KEY_PASSWORD=" + keyPassword,
  ""
].join("\n");

fs.appendFileSync(gradleProperties, signingProperties, { encoding: "utf8", mode: 0o600 });
console.log("Retrieved the authorized CookForever release signing key using GitHub OIDC.");
console.log("Signing material was written only to this ephemeral GitHub Actions runner.");
