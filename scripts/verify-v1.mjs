import assert from "assert";
import { spawn } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";

const PORT = 3199;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const PROJECT_DIR = process.cwd();
const TEMP_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "magi-v1-test-"));
const TEST_DB_PATH = path.join(TEMP_DIR, "test-db.json");

function extractSetCookie(res) {
  if (typeof res.headers.getSetCookie === "function") {
    const arr = res.headers.getSetCookie();
    if (arr && arr.length > 0) return arr[0];
  }
  return res.headers.get("set-cookie") || "";
}

function cookieHeader(setCookie) {
  return setCookie.split(";")[0];
}

async function waitForServer(timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/`);
      if (res.status === 200) return res;
    } catch {
      // Wait for boot
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("Next.js server did not become ready in time");
}

async function run() {
  // 1. Static domain checks directly on source
  const magiDataSrc = fs.readFileSync(
    path.join(PROJECT_DIR, "src", "lib", "magi-data.ts"),
    "utf8"
  );
  assert(!magiDataSrc.includes('"Alma Torran"'), "Alma Torran must not be in NACAO_OPTIONS");
  assert(magiDataSrc.includes('"Espadachim de Heliohapt"'), "Missing Espadachim de Heliohapt");
  assert(magiDataSrc.includes('"Feiticeiro de Heliohapt"'), "Missing Feiticeiro de Heliohapt");
  assert(magiDataSrc.includes("MAGOI_BOX_COUNT = 32"), "Expected 32 Magoi boxes");
  assert(magiDataSrc.includes("ABERRANT_MIN_SPHERES = 3"), "Expected 3 points aberrant threshold");

  const nextBin = path.join(PROJECT_DIR, "node_modules", "next", "dist", "bin", "next");
  const server = spawn(process.execPath, [nextBin, "start", "-p", String(PORT), "-H", "127.0.0.1"], {
    cwd: PROJECT_DIR,
    env: {
      ...process.env,
      MAGI_DB_PATH: TEST_DB_PATH,
      MAGI_SESSION_SECRET: "verify-secret-key-12345",
      MAGI_SKIP_DEFAULT_PLAYERS: "1",
      ADMIN_EMAIL: "mestre@magi.local",
      ADMIN_PASSWORD: "mestre-magi",
    },
    stdio: ["ignore", "pipe", "pipe"],
  });

  let stderrBuf = "";
  server.stderr.on("data", (d) => {
    stderrBuf += d.toString();
  });

  try {
    const homeRes = await waitForServer();
    const homeHtml = await homeRes.text();
    assert(homeHtml.includes("Magi RPG"), "Root HTML missing Magi RPG title");

    // 2. Unauthenticated check -> 401
    const unauthMe = await fetch(`${BASE_URL}/api/auth/me`);
    assert.strictEqual(unauthMe.status, 401, "Expected 401 for unauthenticated /api/auth/me");

    // 3. Register Player A (no email confirmation) & verify persistent cookie
    const regARes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "sinbad@teste.local", password: "123" }),
    });
    assert.strictEqual(regARes.status, 201, "Expected 201 on player A registration");
    const regASetCookie = extractSetCookie(regARes);
    assert(regASetCookie.includes("magi_session="), "Missing magi_session cookie");
    assert(regASetCookie.includes("HttpOnly"), "Cookie must be HttpOnly");
    assert(regASetCookie.includes("Max-Age="), "Cookie must have Max-Age for persistence");
    const cookieA = cookieHeader(regASetCookie);
    const { user: playerA } = await regARes.json();
    assert.strictEqual(playerA.role, "player");

    // Reload persistence via cookie
    const meARes = await fetch(`${BASE_URL}/api/auth/me`, {
      headers: { Cookie: cookieA },
    });
    assert.strictEqual(meARes.status, 200);
    const meA = await meARes.json();
    assert.strictEqual(meA.user.id, playerA.id);

    // Register Player B
    const regBRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "alibaba@teste.local", password: "456" }),
    });
    assert.strictEqual(regBRes.status, 201);
    const cookieB = cookieHeader(extractSetCookie(regBRes));
    const { user: playerB } = await regBRes.json();

    // 4. Cross-player & admin-endpoint isolation (403 Forbidden)
    const listAsPlayerA = await fetch(`${BASE_URL}/api/sheets`, {
      headers: { Cookie: cookieA },
    });
    assert.strictEqual(listAsPlayerA.status, 403, "Player A must get 403 on GET /api/sheets");

    const readBAsA = await fetch(`${BASE_URL}/api/sheets/${playerB.id}`, {
      headers: { Cookie: cookieA },
    });
    assert.strictEqual(readBAsA.status, 403, "Player A must get 403 reading Player B sheet");

    const patchBAsA = await fetch(`${BASE_URL}/api/sheets/${playerB.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({ sheet: { rukh: 0 } }),
    });
    assert.strictEqual(patchBAsA.status, 403, "Player A must get 403 patching Player B sheet");

    // 5. Player A edits & completes own sheet (Marcial + Heliohapt + Balbadd + Magoi 32)
    const ownGet = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      headers: { Cookie: cookieA },
    });
    assert.strictEqual(ownGet.status, 200);
    const { record: recA } = await ownGet.json();
    assert.strictEqual(recA.sheet.magoi.boxes.length, 32);
    assert.strictEqual(recA.sheet.backgrounds.length, 6);
    assert(recA.sheet.backgrounds.every((b) => b.name === ""), "Backgrounds must start blank");

    const updatedSheetA = {
      ...recA.sheet,
      identity: {
        ...recA.sheet.identity,
        jogador: "Lucas",
        personagem: "Hakim",
        nacao: "Balbadd",
        caminho: "marcial",
        subcaminho: "Espadachim de Heliohapt",
      },
      powers: {
        ...recA.sheet.powers,
        marcial: {
          ...recA.sheet.powers.marcial,
          dots: 2,
          techniques: ["Corte Solar", "Passo do Deserto", "", "", "", ""],
        },
      },
      completed: true,
    };

    const patchA = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({ sheet: updatedSheetA }),
    });
    assert.strictEqual(patchA.status, 200);

    // 6. ADM logs in, lists all sheets, opens SSE stream, edits Player A Vitalidade, Player A reads change
    const loginAdminRes = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "mestre@magi.local", password: "mestre-magi" }),
    });
    assert.strictEqual(loginAdminRes.status, 200, "ADM login failed");
    const adminCookie = cookieHeader(extractSetCookie(loginAdminRes));
    const { user: adminUser } = await loginAdminRes.json();
    assert.strictEqual(adminUser.role, "admin");

    const listAllRes = await fetch(`${BASE_URL}/api/sheets`, {
      headers: { Cookie: adminCookie },
    });
    assert.strictEqual(listAllRes.status, 200);
    const { records: allList } = await listAllRes.json();
    assert.strictEqual(allList.length, 2, "ADM should see both player sheets");

    // Subscribe Player A to SSE stream and verify real-time push when ADM damages Player A
    const sseAbort = new AbortController();
    const sseRes = await fetch(`${BASE_URL}/api/sheets/stream`, {
      headers: { Cookie: cookieA },
      signal: sseAbort.signal,
    });
    assert.strictEqual(sseRes.status, 200);
    const reader = sseRes.body.getReader();
    const decoder = new TextDecoder();

    // Read connected event
    await reader.read();

    // ADM applies magic damage (+2 -> Escoriado closed X) & updates Rukh to Player A
    const adminPatch = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        sheet: { ...updatedSheetA, healthDamage: 2, rukh: 8 },
      }),
    });
    assert.strictEqual(adminPatch.status, 200);

    // Ensure SSE delivers sheet-updated to Player A
    let sseText = "";
    const sseDeadline = Date.now() + 4000;
    while (Date.now() < sseDeadline && !sseText.includes("sheet-updated")) {
      const { value, done } = await reader.read();
      if (done) break;
      sseText += decoder.decode(value, { stream: true });
    }
    sseAbort.abort();
    assert(sseText.includes("sheet-updated") && sseText.includes('"healthDamage":2'), "SSE did not push ADM update to Player A");

    // Player B also verifies cookie works after Player A update without leaking A's data
    const ownGetB = await fetch(`${BASE_URL}/api/sheets/${playerB.id}`, {
      headers: { Cookie: cookieB },
    });
    assert.strictEqual(ownGetB.status, 200);

    // 7. Submit -> Lock -> Vitalidade/Magoi/Inventory allowed -> Request Edit -> ADM Approve
    const { record: preSubmitRec } = await (
      await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
        headers: { Cookie: cookieA },
      })
    ).json();

    const submitRes = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        sheet: { ...preSubmitRec.sheet, status: "submitted", completed: true },
      }),
    });
    assert.strictEqual(submitRes.status, 200);
    const { record: submittedRec } = await submitRes.json();
    assert.strictEqual(submittedRec.sheet.status, "submitted");

    // While locked, player tries to tamper with identity & attributes, plus valid health/magoi/inventory edits
    const tamperedBoxes = [...submittedRec.sheet.magoi.boxes];
    tamperedBoxes[0] = false;
    const lockedEditRes = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        sheet: {
          ...submittedRec.sheet,
          identity: { ...submittedRec.sheet.identity, personagem: "TamperedName" },
          attributes: { ...submittedRec.sheet.attributes, forca: 5 },
          healthDamage: 4,
          magoi: { ...submittedRec.sheet.magoi, boxes: tamperedBoxes, max: 22, perTurn: 9 },
          bonds: [
            { name: "Sinbad", dots: 4 },
            { name: "Ja'far", dots: 2 },
          ],
          inventory: "1x Espada de Ferro\n50 Moedas",
        },
      }),
    });
    assert.strictEqual(lockedEditRes.status, 200);
    const { record: lockedEditRec } = await lockedEditRes.json();
    assert.strictEqual(
      lockedEditRec.sheet.identity.personagem,
      submittedRec.sheet.identity.personagem,
      "Locked sheet must preserve identity"
    );
    assert.strictEqual(
      lockedEditRec.sheet.attributes.forca,
      submittedRec.sheet.attributes.forca,
      "Locked sheet must preserve attributes"
    );
    assert.strictEqual(lockedEditRec.sheet.healthDamage, 4, "Vitalidade must stay editable");
    assert.strictEqual(lockedEditRec.sheet.magoi.boxes[0], false, "Magoi must stay editable");
    assert.strictEqual(
      lockedEditRec.sheet.magoi.max,
      submittedRec.sheet.magoi.max,
      "Locked sheet must preserve magoi.max"
    );
    assert.strictEqual(
      lockedEditRec.sheet.magoi.perTurn,
      submittedRec.sheet.magoi.perTurn,
      "Locked sheet must preserve magoi.perTurn"
    );
    assert.strictEqual(lockedEditRec.sheet.bonds.length, 2, "Bonds must be editable while locked");
    assert.strictEqual(lockedEditRec.sheet.bonds[0].name, "Sinbad");
    assert.strictEqual(lockedEditRec.sheet.bonds[0].dots, 4);
    assert.strictEqual(
      lockedEditRec.sheet.inventory,
      "1x Espada de Ferro\n50 Moedas",
      "Inventory must stay editable"
    );

    // Player requests edit
    const reqEditRes = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        sheet: { ...lockedEditRec.sheet, status: "edit_requested" },
      }),
    });
    assert.strictEqual(reqEditRes.status, 200);
    const { record: reqEditRec } = await reqEditRes.json();
    assert.strictEqual(reqEditRec.sheet.status, "edit_requested");
    assert(reqEditRec.sheet.editRequestedAt, "Expected editRequestedAt timestamp");

    // Player cannot self-approve back to draft
    const selfApproveRes = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        sheet: { ...reqEditRec.sheet, status: "draft" },
      }),
    });
    const { record: selfApproveRec } = await selfApproveRes.json();
    assert.strictEqual(selfApproveRec.sheet.status, "edit_requested", "Player must not self-approve");

    // ADM approves edit request -> back to draft
    const admApproveRes = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        sheet: {
          ...selfApproveRec.sheet,
          status: "draft",
          completed: false,
          editRequestedAt: null,
        },
      }),
    });
    assert.strictEqual(admApproveRes.status, 200);
    const { record: admApproveRec } = await admApproveRes.json();
    assert.strictEqual(admApproveRec.sheet.status, "draft");

    // 8. Non-admin cannot change rukh, willpowerPerm, upgrades, magoi.max, or magoi.perTurn; ADM can grant upgrades
    const playerTamperRes = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        sheet: {
          ...admApproveRec.sheet,
          identity: { ...admApproveRec.sheet.identity, caminho: "aventureiro" },
          magoi: { ...admApproveRec.sheet.magoi, max: 20, maxOverridden: true, perTurn: 7 },
          rukh: 10,
          willpowerPerm: 10,
          upgrades: { attrMax: 6, abilMax: 6 },
        },
      }),
    });
    assert.strictEqual(playerTamperRes.status, 200);
    const { record: playerTamperRec } = await playerTamperRes.json();
    assert.strictEqual(playerTamperRec.sheet.magoi.max, 5, "Player draft must clamp magoi.max to path default (5 for aventureiro)");
    assert.strictEqual(playerTamperRec.sheet.magoi.maxOverridden, false, "Player must not set magoi.maxOverridden");
    assert.strictEqual(playerTamperRec.sheet.magoi.perTurn, 1, "Player must not change magoi.perTurn");
    assert.strictEqual(playerTamperRec.sheet.rukh, admApproveRec.sheet.rukh, "Player must not change Rukh");
    assert.strictEqual(playerTamperRec.sheet.willpowerPerm, admApproveRec.sheet.willpowerPerm, "Player must not change Perm Willpower");
    assert.strictEqual(playerTamperRec.sheet.upgrades.attrMax, 4, "Player must not change attrMax upgrade");
    assert.strictEqual(playerTamperRec.sheet.upgrades.abilMax, 4, "Player must not change abilMax upgrade");

    const admUpgradeRes = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: adminCookie },
      body: JSON.stringify({
        sheet: {
          ...playerTamperRec.sheet,
          upgrades: { attrMax: 5, abilMax: 6 },
          magoi: { ...playerTamperRec.sheet.magoi, max: 11, maxOverridden: true, perTurn: 3 },
          rukh: 9,
          willpowerPerm: 8,
          lastUpgrade: {
            id: "upg-test-1",
            summary: "Atributos (até 5° ponto), Rukh (6 → 9)",
            at: new Date().toISOString(),
          },
        },
      }),
    });
    assert.strictEqual(admUpgradeRes.status, 200);
    const { record: admUpgradeRec } = await admUpgradeRes.json();
    assert.strictEqual(admUpgradeRec.sheet.upgrades.attrMax, 5);
    assert.strictEqual(admUpgradeRec.sheet.upgrades.abilMax, 6);
    assert.strictEqual(admUpgradeRec.sheet.magoi.max, 11);
    assert.strictEqual(admUpgradeRec.sheet.magoi.perTurn, 3);
    assert.strictEqual(admUpgradeRec.sheet.rukh, 9);
    assert.strictEqual(admUpgradeRec.sheet.willpowerPerm, 8);
    assert.strictEqual(admUpgradeRec.sheet.lastUpgrade?.id, "upg-test-1");

    // Player in draft tries to tamper upgraded magoi.max -> server preserves ADM's 11 and perTurn 3
    const postUpgradeDraftTamper = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        sheet: {
          ...admUpgradeRec.sheet,
          magoi: { ...admUpgradeRec.sheet.magoi, max: 25, perTurn: 9 },
        },
      }),
    });
    assert.strictEqual(postUpgradeDraftTamper.status, 200);
    const { record: postUpgradeDraftRec } = await postUpgradeDraftTamper.json();
    assert.strictEqual(postUpgradeDraftRec.sheet.magoi.max, 11, "Player must not change ADM-upgraded magoi.max");
    assert.strictEqual(postUpgradeDraftRec.sheet.magoi.perTurn, 3, "Player must not change ADM-upgraded magoi.perTurn");

    // Player submits, and a late player PATCH with status:"draft" cannot revert submitted
    const subRes2 = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        sheet: { ...admUpgradeRec.sheet, status: "submitted", completed: true },
      }),
    });
    assert.strictEqual(subRes2.status, 200);
    const lateDraftPatch = await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: cookieA },
      body: JSON.stringify({
        sheet: { ...admUpgradeRec.sheet, status: "draft", lastUpgrade: null },
      }),
    });
    const { record: afterLatePatch } = await lateDraftPatch.json();
    assert.strictEqual(afterLatePatch.sheet.status, "submitted", "Late draft PATCH must not revert submitted");
    assert.strictEqual(afterLatePatch.sheet.lastUpgrade?.id, "upg-test-1", "Player must not clear lastUpgrade");

    const freshGetA = await (
      await fetch(`${BASE_URL}/api/sheets/${playerA.id}`, { headers: { Cookie: cookieA } })
    ).json();
    assert.strictEqual(freshGetA.record.sheet.status, "submitted", "Fresh GET after submit must stay submitted");

    // 9. Max 1 character per player: duplicate registration -> 409, and exactly 1 sheet per ownerId
    const dupRegRes = await fetch(`${BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "sinbad@teste.local", password: "123" }),
    });
    assert.strictEqual(dupRegRes.status, 409, "Duplicate player registration must be rejected with 409");

    const allAfterRes = await fetch(`${BASE_URL}/api/sheets`, {
      headers: { Cookie: adminCookie },
    });
    const { records: allAfter } = await allAfterRes.json();
    const playerASheets = allAfter.filter((r) => r.ownerId === playerA.id);
    assert.strictEqual(playerASheets.length, 1, "Each player must have at most 1 character sheet");

    // 10. ADM-only sheet deletion
    const playerDelRes = await fetch(`${BASE_URL}/api/sheets/${playerB.id}`, {
      method: "DELETE",
      headers: { Cookie: cookieA },
    });
    assert.strictEqual(playerDelRes.status, 403, "Non-admin must be forbidden from deleting sheets");

    const admDelRes = await fetch(`${BASE_URL}/api/sheets/${playerB.id}`, {
      method: "DELETE",
      headers: { Cookie: adminCookie },
    });
    assert.strictEqual(admDelRes.status, 200, "ADM must be able to delete a player sheet");

    const afterDelList = await (
      await fetch(`${BASE_URL}/api/sheets`, { headers: { Cookie: adminCookie } })
    ).json();
    assert(!afterDelList.records.some((r) => r.ownerId === playerB.id), "Deleted sheet must be gone from list");

    // Deleted sheet returns record: null, account still logs in, and player can recreate via POST
    const emptyGetB = await (
      await fetch(`${BASE_URL}/api/sheets/${playerB.id}`, { headers: { Cookie: cookieB } })
    ).json();
    assert.strictEqual(emptyGetB.record, null, "Deleted sheet must return record: null");

    const reloginB = await fetch(`${BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "alibaba@teste.local", password: "456" }),
    });
    assert.strictEqual(reloginB.status, 200, "Player account must still exist after sheet deletion");

    const recreateB = await fetch(`${BASE_URL}/api/sheets/${playerB.id}`, {
      method: "POST",
      headers: { Cookie: cookieB },
    });
    assert.strictEqual(recreateB.status, 200, "Player must be able to create sheet via POST");
    const recreatedJson = await recreateB.json();
    assert.strictEqual(recreatedJson.record.ownerId, playerB.id);

    console.log("V1_FULL_HTTP_VERIFICATION_PASSED=true");
  } finally {
    server.kill("SIGTERM");
    await new Promise((r) => setTimeout(r, 300));
    fs.rmSync(TEMP_DIR, { recursive: true, force: true });
    if (stderrBuf && !stderrBuf.includes("SIGTERM")) {
      // Only surface unexpected stderr if error occurred
    }
  }
}

run().catch((err) => {
  console.error("VERIFICATION_FAILED:", err);
  process.exit(1);
});
