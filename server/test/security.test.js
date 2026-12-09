const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");

process.env.CLIENT_URL = "http://localhost:5173";
process.env.JWT_SECRET = "studysprint-security-test-secret";

const app = require("../app");

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

test("API sends Helmet headers and only enables the configured CORS origin", async () => {
  const allowedResponse = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: process.env.CLIENT_URL },
  });
  assert.equal(allowedResponse.status, 200);
  assert.equal(allowedResponse.headers.get("access-control-allow-origin"), process.env.CLIENT_URL);
  assert.equal(allowedResponse.headers.get("x-content-type-options"), "nosniff");

  const blockedResponse = await fetch(`${baseUrl}/api/health`, {
    headers: { Origin: "https://not-study-sprint.example" },
  });
  assert.equal(blockedResponse.status, 200);
  assert.equal(blockedResponse.headers.get("access-control-allow-origin"), null);
});

test("authentication routes enforce the configured rate limit", async () => {
  let finalResponse;
  for (let attempt = 0; attempt < 101; attempt += 1) {
    finalResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
  }
  assert.equal(finalResponse.status, 429);
  assert.match(finalResponse.headers.get("ratelimit-limit") || "", /100/);
});
