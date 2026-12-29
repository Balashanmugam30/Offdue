/**
 * Owner-controlled local bootstrap helper for Offdue workspaces.
 *
 * Security invariants:
 * - Client-side code CANNOT create workspaces or modify /members/{uid}.
 * - This script NEVER guesses UIDs or emails, NEVER ships credentials, and NEVER
 *   runs automatically during builds or tests.
 *
 * Usage (print instructions without modifying anything):
 *   node scripts/bootstrap-workspace.mjs --help
 *
 * Usage (seed LOCAL EMULATOR ONLY for development / Playwright):
 *   FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 node scripts/bootstrap-workspace.mjs --emulator-seed --workspace=home --admin-uid=<UID> --admin-name="Admin (Sample)"
 *
 * For PRODUCTION cloud bootstrap:
 *   Use the Firebase Console (Firestore Database > Start collection) to create:
 *     1. workspaces/{workspaceId}
 *          { schemaVersion: 1, name: "Shared household", currency: "INR", timezone: "Asia/Kolkata", createdBy: "<ADMIN_UID>", createdAt: <Timestamp> }
 *     2. workspaces/{workspaceId}/members/<ADMIN_UID>
 *          { uid: "<ADMIN_UID>", displayName: "<DISPLAY_NAME>", role: "admin", active: true, updatedAt: <Timestamp> }
 *   To enroll another approved family member: create members/<MEMBER_UID> with role: "member", active: true.
 *   To revoke access: set active: false on members/<MEMBER_UID>.
 */

const args = process.argv.slice(2);
const flagMap = new Map();
for (const a of args) {
  if (a.startsWith("--")) {
    const [k, v = "true"] = a.slice(2).split("=");
    flagMap.set(k, v);
  }
}

if (flagMap.has("help") || args.length === 0) {
  console.log(`Offdue owner-controlled workspace bootstrap helper

Production setup:
  Create documents directly in Firebase Console under workspaces/{workspaceId}:
    - workspaces/{workspaceId}
    - workspaces/{workspaceId}/members/{ADMIN_UID} (role: "admin", active: true)
  Never grant client-side writes to /workspaces or /members.

Local emulator seed:
  FIRESTORE_EMULATOR_HOST=127.0.0.1:8080 \\
    node scripts/bootstrap-workspace.mjs --emulator-seed --workspace=home --project=demo-offdue --admin-uid=UID --admin-name="Admin"
`);
  process.exit(0);
}

if (flagMap.has("emulator-seed")) {
  const host = process.env.FIRESTORE_EMULATOR_HOST;
  if (!host || (!host.startsWith("127.0.0.1:") && !host.startsWith("localhost:"))) {
    console.error("REFUSED: --emulator-seed requires FIRESTORE_EMULATOR_HOST pointing to localhost/127.0.0.1.");
    process.exit(1);
  }
  const project = flagMap.get("project") ?? "demo-offdue";
  if (!project.startsWith("demo-")) {
    console.error("REFUSED: --project must start with demo- when seeding the emulator.");
    process.exit(1);
  }
  const workspaceId = flagMap.get("workspace") ?? "home";
  const adminUid = flagMap.get("admin-uid");
  const adminName = flagMap.get("admin-name") ?? "Admin (Sample)";
  if (!adminUid) {
    console.error("Missing --admin-uid=<UID>");
    process.exit(1);
  }

  const now = new Date().toISOString();
  const baseUrl = `http://${host}/v1/projects/${project}/databases/(default)/documents`;
  const patchDoc = async (path, fields) => {
    const res = await fetch(`${baseUrl}/${path}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer owner",
      },
      body: JSON.stringify({ fields }),
    });
    if (!res.ok) {
      throw new Error(`Emulator write failed (${res.status}): ${await res.text()}`);
    }
  };

  await patchDoc(`workspaces/${workspaceId}`, {
    schemaVersion: { integerValue: "1" },
    name: { stringValue: "Shared household (Sample)" },
    currency: { stringValue: "INR" },
    timezone: { stringValue: "Asia/Kolkata" },
    createdBy: { stringValue: adminUid },
    createdAt: { timestampValue: now },
  });

  await patchDoc(`workspaces/${workspaceId}/members/${adminUid}`, {
    uid: { stringValue: adminUid },
    displayName: { stringValue: adminName },
    role: { stringValue: "admin" },
    active: { booleanValue: true },
    updatedAt: { timestampValue: now },
  });

  console.log(`Seeded emulator workspace '${workspaceId}' with admin '${adminUid}' on ${project}.`);
}
