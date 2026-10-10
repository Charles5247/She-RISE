import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import postgres from "postgres";
import env from "@next/env";
import ExcelJS from "exceljs";
import { PDFDocument } from "pdf-lib";
env.loadEnvConfig(process.cwd());
if (process.env.ALLOW_PROGRAMME_TEST_SCHEMA !== "1")
  throw Error(
    "Set ALLOW_PROGRAMME_TEST_SCHEMA=1 to create and remove an isolated test schema.",
  );
const url =
  process.env.DATABASE_URL ||
  process.env.SUPABASE_DB_URL ||
  process.env.POSTGRES_URL;
assert.ok(url, "Database URL required");
const schema = "qa_programme_" + crypto.randomBytes(5).toString("hex");
assert.match(schema, /^qa_programme_[a-f0-9]{10}$/);
const root = postgres(url, {
  max: 1,
  prepare: false,
  connect_timeout: 10,
  onnotice: () => {},
});
let db,
  server,
  created = false,
  logs = "";
const port = Number(process.env.PROGRAMME_TEST_PORT || 3107),
  base = "http://127.0.0.1:" + port;
const password = crypto.randomBytes(18).toString("hex");
const cookies = {};
async function request(path, role, method = "GET", body, status = 200) {
  const r = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      Cookie: cookies[role] || "",
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(60000),
  });
  const text = await r.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text.slice(0, 200);
  }
  assert.equal(r.status, status, path + ": " + JSON.stringify(data));
  return { data, response: r };
}
async function login(id, role) {
  const r = await request(
    role === "participant" ? "/api/auth/login" : "/api/admin/login",
    "",
    "POST",
    { identifier: id + "@example.test", password },
  );
  assert.equal(r.data.role, role);
  cookies[id] = r.response.headers.get("set-cookie").split(";")[0];
  assert.equal((await request("/api/auth/me", id)).data.user.role, role);
}
try {
  await root.unsafe("CREATE SCHEMA " + schema);
  created = true;
  const scoped = new URL(url);
  scoped.searchParams.set("options", "-c search_path=" + schema);
  db = postgres(scoped.href, {
    max: 1,
    prepare: false,
    connect_timeout: 10,
    onnotice: () => {},
  });
  assert.equal(
    (await db`SELECT current_schema() AS name`)[0].name,
    schema,
    "Test schema isolation",
  );
  await db.unsafe(fs.readFileSync("src/lib/schema.sql", "utf8"));
  await db.unsafe(fs.readFileSync("src/lib/schema.sql", "utf8"));
  for (const [id, role, skill, state, lga] of [
    ["admin", "admin", null, null, null],
    ["trainer", "trainer", null, null, null],
    ["othertrainer", "trainer", null, null, null],
    ["sponsor", "sponsor", null, null, null],
    ["othersponsor", "sponsor", null, null, null],
    ["participant", "participant", "Tailoring & Fashion", "Lagos", "Ikeja"],
    [
      "otherparticipant",
      "participant",
      "Catering & Baking",
      "Ondo",
      "Akure South",
    ],
  ]) {
    const salt = crypto.randomBytes(16).toString("hex"),
      hash = salt + ":" + crypto.scryptSync(password, salt, 64).toString("hex");
    await db`INSERT INTO users(id,role,first_name,last_name,email,phone,password_hash,skill_category,state,lga,bio,address,business,next_of_kin_name,next_of_kin_phone,next_of_kin_relationship,onboarding_complete) VALUES (${id},${role},${id},'Private Family',${id + "@example.test"},${id === "participant" ? "08011111111" : null},${hash},${skill},${state},${lga},'My public business story','PRIVATE HOME','Tailoring business','PRIVATE KIN','08022222222','Sister',1)`;
  }
  await db`INSERT INTO trainer_profiles(user_id,specialty) VALUES ('trainer','Tailoring & Fashion'),('othertrainer','Catering & Baking')`;
  await db`INSERT INTO sponsor_profiles(user_id,sponsor_since_year) VALUES ('sponsor',2026),('othersponsor',2026)`;
  await db`INSERT INTO pathways(id,title,skill_category) VALUES ('track','Tailoring','Tailoring & Fashion'),('othertrack','Catering','Catering & Baking')`;
  await db`INSERT INTO lessons(id,pathway_id,title) VALUES ('lesson','track','Practice'),('otherlesson','othertrack','Other')`;
  await db`INSERT INTO lesson_progress(user_id,lesson_id,status) VALUES ('participant','lesson','done'),('participant','otherlesson','done')`;
  const png =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg==";
  await db`UPDATE users SET avatar_url=${png} WHERE id='participant'`;
  server = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      env: {
        ...process.env,
        DATABASE_URL: scoped.href,
        NODE_ENV: "production",
        NEXT_PUBLIC_APP_SURFACE: "",
        NEXT_TELEMETRY_DISABLED: "1",
      },
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  server.stdout.on("data", (d) => {
    logs = (logs + d).slice(-12000);
  });
  server.stderr.on("data", (d) => {
    logs = (logs + d).slice(-12000);
  });
  let ready = false;
  for (let n = 0; n < 60; n++) {
    try {
      const r = await fetch(base);
      if (r.ok) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  assert.ok(ready, "Server did not start: " + logs);
  for (const [id, role] of [
    ["admin", "admin"],
    ["trainer", "trainer"],
    ["othertrainer", "trainer"],
    ["sponsor", "sponsor"],
    ["othersponsor", "sponsor"],
    ["participant", "participant"],
    ["otherparticipant", "participant"],
  ])
    await login(id, role);
  console.log("PASS: role logins and persistent sessions");
  for (const route of [
    "/",
    "/refer",
    "/community",
    "/admin/programme",
    "/trainer/programme",
    "/sponsor/programme",
    "/programme",
    "/inbox",
    "/learning-materials",
  ])
    await request(route, "admin");
  const publicProfile = (
    await request("/api/participants/participant", "sponsor")
  ).data.profile;
  for (const key of [
    "phone",
    "email",
    "address",
    "next_of_kin_name",
    "next_of_kin_phone",
    "last_name",
  ])
    assert.ok(
      !Object.hasOwn(publicProfile, key),
      "Sponsor private field " + key,
    );
  assert.equal(publicProfile.progress_percent, 100);
  assert.equal(publicProfile.done_lessons, 1);
  assert.equal(
    (await request("/api/participants/participant", "trainer")).data.profile
      .address,
    "PRIVATE HOME",
  );
  await request(
    "/api/participants/participant",
    "othertrainer",
    "GET",
    null,
    404,
  );
  await request(
    "/api/participants/participant",
    "otherparticipant",
    "GET",
    null,
    404,
  );
  assert.equal(
    (await request("/api/participants", "trainer")).data.participants.length,
    1,
  );
  assert.equal(
    (await request("/api/participants?state=Lagos&lga=Ikeja", "sponsor")).data
      .participants.length,
    1,
  );
  assert.equal(
    (await request("/api/admin/users?state=Ondo&role=participant", "admin"))
      .data.users.length,
    1,
  );
  await request(
    "/api/me/profile",
    "participant",
    "PATCH",
    { firstName: "Missing fields" },
    400,
  );
  await request(
    "/api/admin/participants/participant/notes",
    "trainer",
    "POST",
    { body: "Track-based coaching note." },
  );
  await request(
    "/api/trainer/chat/trainer?participantId=participant",
    "trainer",
  );
  await request("/api/admin/participants/participant", "trainer");
  await request("/api/admin/users?id=trainer", "admin", "PATCH", {
    state: "Lagos",
    lga: "Ikeja",
  });
  assert.equal(
    (await request("/api/admin/users?state=Lagos&role=trainer", "admin")).data
      .users.length,
    1,
  );
  const own = (await request("/api/me/profile", "participant")).data.profile;
  await request("/api/me/profile", "participant", "PATCH", {
    ...own,
    bio: "Updated public bio",
    skillCategory: "Tailoring & Fashion",
  });
  assert.equal(
    (await request("/api/me/profile", "participant")).data.profile.bio,
    "Updated public bio",
  );
  console.log(
    "PASS: profile privacy, required fields, track scope, coaching, profile updates and location filters",
  );
  const offer = {
    participantId: "participant",
    supportType: "equipment",
    amount: 50000,
    frequency: "once",
    durationMonths: 3,
    details: "Sewing machine and three months of support.",
  };
  await request(
    "/api/admin/sponsors/sponsor/sponsorships",
    "admin",
    "POST",
    { participantId: "participant" },
    409,
  );
  const nomination = (
    await request("/api/sponsorships", "sponsor", "POST", offer, 201)
  ).data.id;
  await request("/api/sponsorships", "sponsor", "POST", offer, 409);
  await request(
    "/api/sponsorships",
    "participant",
    "PATCH",
    { id: nomination, action: "accept" },
    409,
  );
  assert.equal(
    (await db`SELECT count(*)::int AS n FROM sponsor_sponsorships`)[0].n,
    0,
  );
  await request(
    "/api/sponsorships",
    "othersponsor",
    "PATCH",
    { id: nomination, action: "invite" },
    409,
  );
  await request("/api/sponsorships", "admin", "PATCH", {
    id: nomination,
    action: "invite",
    note: "Reviewed and approved.",
  });
  await request(
    "/api/sponsorships",
    "otherparticipant",
    "PATCH",
    { id: nomination, action: "accept" },
    409,
  );
  await request("/api/sponsorships", "participant", "PATCH", {
    id: nomination,
    action: "accept",
  });
  await request(
    "/api/sponsorships",
    "participant",
    "PATCH",
    { id: nomination, action: "accept" },
    409,
  );
  assert.equal(
    (await db`SELECT count(*)::int AS n FROM sponsor_sponsorships`)[0].n,
    1,
  );
  assert.equal(
    (await request("/api/sponsor/dashboard", "sponsor")).data.womenSponsored,
    1,
  );
  console.log(
    "PASS: nomination ? admin invitation ? participant acceptance, duplicates and ownership",
  );
  await request(
    "/api/graduations",
    "othertrainer",
    "POST",
    { participantId: "participant", reason: "Wrong track" },
    403,
  );
  const grad = (
    await request(
      "/api/graduations",
      "trainer",
      "POST",
      {
        participantId: "participant",
        reason: "Practical assessment passed; business plan completed.",
      },
      201,
    )
  ).data.id;
  await request(
    "/api/graduations",
    "trainer",
    "PATCH",
    { id: grad, action: "approve", note: "Not admin" },
    403,
  );
  await request("/api/graduations", "admin", "PATCH", {
    id: grad,
    action: "approve",
    note: "Evidence reviewed.",
  });
  assert.equal(
    (await request("/api/participants/participant", "participant")).data.profile
      .graduation_status,
    "graduated",
  );
  const task = (
    await request(
      "/api/admin/learning-assignments",
      "trainer",
      "POST",
      {
        participantId: "participant",
        title: "Practical test",
        instructions: "Describe your work.",
        kind: "test",
      },
      201,
    )
  ).data.id;
  await request(
    "/api/assignments",
    "otherparticipant",
    "PATCH",
    { id: task, submission: "Wrong person" },
    403,
  );
  await request("/api/assignments", "participant", "PATCH", {
    id: task,
    submission: "Completed a tote bag.",
  });
  await request(
    "/api/assignments",
    "othertrainer",
    "PATCH",
    { id: task, score: 90, feedback: "Wrong track" },
    403,
  );
  await request("/api/assignments", "trainer", "PATCH", {
    id: task,
    score: 90,
    feedback: "Good seams.",
  });
  console.log(
    "PASS: graduation approval, practical submissions and trainer feedback",
  );
  const bc = await request("/api/admin/broadcasts", "admin", "POST", {
    role: "participant",
    state: "Lagos",
    lga: "",
    mode: "filtered",
    title: "Lagos gathering",
    body: "Training tomorrow.",
  });
  assert.equal(bc.data.reach, 1);
  const specific = await request("/api/admin/broadcasts", "admin", "POST", {
    role: "all",
    mode: "selected",
    recipientIds: ["sponsor", "trainer"],
    title: "Partner update",
    body: "Thank you.",
  });
  assert.equal(specific.data.reach, 2);
  await request(
    "/api/admin/broadcasts",
    "admin",
    "POST",
    {
      role: "all",
      mode: "selected",
      recipientIds: [],
      title: "Empty",
      body: "No one",
    },
    400,
  );
  await request(
    "/api/admin/broadcasts",
    "trainer",
    "POST",
    { role: "sponsor", mode: "filtered", title: "Not allowed", body: "No" },
    403,
  );
  assert.equal(
    (
      await db`SELECT count(*)::int AS n FROM notifications WHERE body='Partner update: Thank you.'`
    )[0].n,
    2,
  );
  console.log("PASS: state / selected-recipient broadcasts and inbox delivery");
  const survey = {
    state: "Lagos",
    lga: "Ikeja",
    wave: "baseline",
    acceptance: "medium",
    challenge: "Access to equipment",
    skill: "Tailoring",
    stigma: false,
    counselling: true,
    support: true,
    refer: true,
    consent: true,
    respondentType: "participant",
  };
  await request("/api/surveys", "participant", "POST", survey, 201);
  await request("/api/surveys", "participant", "POST", survey, 409);
  await request("/api/surveys", "", "POST", survey, 401);
  await request(
    "/api/surveys",
    "",
    "POST",
    { ...survey, respondentType: "community" },
    201,
  );
  assert.equal(
    (await request("/api/admin/perception?respondentType=participant", "admin"))
      .data.geographicCoverage.totalRespondents,
    1,
  );
  assert.equal(
    (await request("/api/admin/perception", "admin")).data.geographicCoverage
      .totalRespondents,
    1,
  );
  await request(
    "/api/referral-intake",
    "",
    "POST",
    {
      fullName: "Test referral",
      phone: "08033333333",
      state: "Lagos",
      lga: "Ikeja",
      source: "Community leader",
      interest: "Tailoring",
      consent: true,
    },
    201,
  );
  const ref = (await request("/api/referral-intake", "admin")).data.referrals[0]
    .id;
  await request(
    "/api/referral-intake",
    "admin",
    "PATCH",
    { id: ref, stage: "enrolled", participantId: "participant" },
    409,
  );
  for (const stage of ["screened", "eligible", "enrolled"])
    await request("/api/referral-intake", "admin", "PATCH", {
      id: ref,
      stage,
      participantId: "participant",
    });
  console.log(
    "PASS: surveys, source separation, duplicate waves and referral screening",
  );
  await db`INSERT INTO course_materials(id,trainer_id,pathway_id,title,filename,storage_path,mime_type,size_bytes,status) VALUES ('material','trainer','track','Guide','guide.pdf','qa/guide.pdf','application/pdf',100,'ready')`;
  assert.equal(
    (await request("/api/learning-materials", "participant")).data.materials
      .length,
    0,
  );
  await request(
    "/api/trainer/materials/material?action=publish",
    "trainer",
    "PATCH",
    {},
  );
  assert.equal(
    (await request("/api/learning-materials", "participant")).data.materials
      .length,
    1,
  );
  assert.equal(
    (await request("/api/learning-materials", "otherparticipant")).data
      .materials.length,
    0,
  );
  await request(
    "/api/trainer/materials/material?action=unpublish",
    "othertrainer",
    "PATCH",
    {},
    404,
  );
  console.log("PASS: material publishing and participant track access");
  fs.mkdirSync(".tmp/programme-tests", { recursive: true });
  for (const [role, format] of [
    ["participant", "pdf"],
    ["sponsor", "xlsx"],
    ["admin", "xlsx"],
  ]) {
    const r = await fetch(base + "/api/participants/participant/export", {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookies[role] },
      body: JSON.stringify({
        format,
        purpose: "Automated regression verification",
      }),
    });
    assert.equal(
      r.status,
      200,
      await (r.status !== 200 ? r.text() : Promise.resolve("")),
    );
    const bytes = Buffer.from(await r.arrayBuffer());
    fs.writeFileSync(".tmp/programme-tests/" + role + "." + format, bytes);
    if (format === "pdf") {
      const pdf = await PDFDocument.load(bytes);
      assert.ok(pdf.getPageCount() > 0);
    } else {
      const book = new ExcelJS.Workbook();
      await book.xlsx.load(bytes);
      const data = JSON.stringify(book.getWorksheet(1).getSheetValues());
      assert.equal(data.includes("PRIVATE HOME"), role === "admin");
      assert.equal(data.includes("PRIVATE KIN"), role === "admin");
      assert.equal(book.getWorksheet(1).getImages().length, 1);
    }
  }
  await request(
    "/api/participants/participant/export",
    "otherparticipant",
    "POST",
    { format: "pdf", purpose: "Forbidden" },
    404,
  );
  assert.ok(
    (await db`SELECT count(*)::int AS n FROM export_audit_log`)[0].n >= 3,
  );
  console.log(
    "PASS: downloadable PDF / Excel, embedded photo, privacy and export audit",
  );
  console.log("All programme regression tests passed.");
} catch (error) {
  console.error(error);
  console.error(logs);
  process.exitCode = 1;
} finally {
  if (server) {
    server.kill();
    await new Promise((r) => {
      server.once("exit", r);
      setTimeout(r, 3000);
    });
  }
  if (db) await db.end({ timeout: 2 });
  if (created) await root.unsafe("DROP SCHEMA " + schema + " CASCADE");
  await root.end({ timeout: 2 });
  if (fs.existsSync(".tmp/programme-tests/browser.json"))
    fs.unlinkSync(".tmp/programme-tests/browser.json");
}
