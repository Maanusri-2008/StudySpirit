const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "studysprint-profile-test-secret";

const User = require("../models/User");
const Subject = require("../models/Subject");
const Topic = require("../models/Topic");
const app = require("../app");

const userId = "profile-user-1";
let server;
let baseUrl;
let activeUser;
let planReads;
let deletedUserFilter;
let deletedSubjectFilter;
let deletedTopicFilter;

function queryResult(value) {
  const query = Promise.resolve(value);
  query.select = () => query;
  return query;
}

before(async () => {
  activeUser = {
    _id: { toString: () => userId },
    name: "Study Person",
    email: "profile@example.com",
    course: "Biology",
    dailyHours: 3,
    restDays: [0],
    passwordHash: await bcrypt.hash("correct-password", 4),
    save: async function save() {},
    deleteOne: async function deleteOne() {
      deletedUserFilter = this._id;
      activeUser = null;
    },
  };
  planReads = 0;
  User.findById = () => queryResult(activeUser);
  Subject.find = () => {
    planReads += 1;
    return { lean: () => Promise.resolve([]) };
  };
  Topic.find = () => {
    planReads += 1;
    return { lean: () => Promise.resolve([]) };
  };
  Subject.deleteMany = async (filter) => {
    deletedSubjectFilter = filter;
  };
  Topic.deleteMany = async (filter) => {
    deletedTopicFilter = filter;
  };
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
  });
});

function authHeaders() {
  return {
    Authorization: `Bearer ${jwt.sign({ id: userId }, process.env.JWT_SECRET)}`,
    "Content-Type": "application/json",
  };
}

test("profile update validates settings, saves user data, and recalculates the plan", async () => {
  const invalidResponse = await fetch(`${baseUrl}/api/profile`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({
      name: "Updated",
      course: "Chemistry",
      dailyHours: 0,
      restDays: [2, 2],
    }),
  });
  const invalidBody = await invalidResponse.json();
  assert.equal(invalidResponse.status, 400);
  assert.ok(invalidBody.errors.dailyHours);
  assert.ok(invalidBody.errors.restDays);

  const response = await fetch(`${baseUrl}/api/profile`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({
      name: "Updated Name",
      course: "Chemistry",
      dailyHours: 4.5,
      restDays: [1, 6],
    }),
  });
  const body = await response.json();
  assert.equal(response.status, 200);
  assert.equal(body.user.name, "Updated Name");
  assert.equal(body.user.course, "Chemistry");
  assert.equal(body.user.dailyHours, 4.5);
  assert.deepEqual(body.user.restDays, [1, 6]);
  assert.equal(Object.hasOwn(body.user, "passwordHash"), false);
  assert.ok(planReads >= 2);
});

test("password changes verify the current password and enforce minimum length", async () => {
  const tooShortResponse = await fetch(`${baseUrl}/api/profile/password`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ currentPassword: "correct-password", newPassword: "123" }),
  });
  assert.equal(tooShortResponse.status, 400);

  const wrongPasswordResponse = await fetch(`${baseUrl}/api/profile/password`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ currentPassword: "wrong-password", newPassword: "new-password" }),
  });
  assert.equal(wrongPasswordResponse.status, 401);

  const response = await fetch(`${baseUrl}/api/profile/password`, {
    method: "PUT",
    headers: authHeaders(),
    body: JSON.stringify({ currentPassword: "correct-password", newPassword: "new-password" }),
  });
  assert.equal(response.status, 200);
  assert.equal(await bcrypt.compare("new-password", activeUser.passwordHash), true);
});

test("account deletion requires the password and removes owned data", async () => {
  const wrongPasswordResponse = await fetch(`${baseUrl}/api/profile`, {
    method: "DELETE",
    headers: authHeaders(),
    body: JSON.stringify({ password: "wrong-password" }),
  });
  assert.equal(wrongPasswordResponse.status, 401);

  const response = await fetch(`${baseUrl}/api/profile`, {
    method: "DELETE",
    headers: authHeaders(),
    body: JSON.stringify({ password: "new-password" }),
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).message, "Account deleted.");
  assert.equal(activeUser, null);
  assert.equal(String(deletedUserFilter), userId);
  assert.equal(String(deletedSubjectFilter.user), userId);
  assert.equal(String(deletedTopicFilter.user), userId);
});
