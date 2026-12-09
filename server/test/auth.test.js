const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "studysprint-test-secret";

const User = require("../models/User");
const app = require("../app");

const users = new Map();
let server;
let baseUrl;

function queryResult(value) {
  const query = Promise.resolve(value);
  query.select = () => query;
  return query;
}

User.findOne = ({ email }) => queryResult(users.get(email) || null);
User.findById = (id) =>
  queryResult([...users.values()].find((user) => user._id.toString() === id) || null);
User.create = async (data) => {
  if (users.has(data.email)) {
    const error = new Error("Duplicate email");
    error.code = 11000;
    throw error;
  }

  const user = { _id: { toString: () => "student-1" }, ...data };
  users.set(data.email, user);
  return user;
};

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

test("register, login, and authenticated profile return safe user data", async () => {
  const invalidResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "not-an-email" }),
  });
  const invalidBody = await invalidResponse.json();
  assert.equal(invalidResponse.status, 400);
  assert.ok(invalidBody.errors.name);
  assert.ok(invalidBody.errors.password);

  const registration = {
    name: "Study Student",
    email: "student@example.com",
    password: "Asecure-pass-123",
    course: "Biology",
    dailyHours: 3.5,
    restDays: [0, 6],
  };
  const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(registration),
  });
  const registered = await registerResponse.json();

  assert.equal(registerResponse.status, 201);
  assert.equal(registered.user.email, registration.email);
  assert.deepEqual(registered.user.restDays, registration.restDays);
  assert.equal(Object.hasOwn(registered.user, "passwordHash"), false);
  assert.equal(Object.hasOwn(registered.user, "password"), false);
  assert.equal(await bcrypt.compare(registration.password, users.get(registration.email).passwordHash), true);

  const tokenPayload = jwt.decode(registered.token);
  assert.equal(tokenPayload.id, registered.user.id);
  assert.equal(tokenPayload.exp - tokenPayload.iat, 7 * 24 * 60 * 60);

  const duplicateResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(registration),
  });
  assert.equal(duplicateResponse.status, 409);

  const badLoginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: registration.email, password: "wrong-password" }),
  });
  assert.equal(badLoginResponse.status, 401);

  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: registration.email, password: registration.password }),
  });
  const loggedIn = await loginResponse.json();
  assert.equal(loginResponse.status, 200);
  assert.equal(loggedIn.user.id, registered.user.id);
  assert.equal(Object.hasOwn(loggedIn.user, "passwordHash"), false);

  const meResponse = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Authorization: `Bearer ${loggedIn.token}` },
  });
  const me = await meResponse.json();
  assert.equal(meResponse.status, 200);
  assert.deepEqual(me.user, registered.user);
  assert.equal(Object.hasOwn(me.user, "passwordHash"), false);

  const unauthorizedResponse = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(unauthorizedResponse.status, 401);
});
