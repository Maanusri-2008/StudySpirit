const assert = require("node:assert/strict");
const { test } = require("node:test");
const User = require("../models/User");
const Topic = require("../models/Topic");
const { denormalize } = require("../models/supabaseModel");

test("database ids are available as both id and _id", () => {
  const record = denormalize({ id: "topic-id" });

  assert.equal(record.id, "topic-id");
  assert.equal(record._id, "topic-id");
});

test("records loaded from a model persist changes through save", async () => {
  let saved;
  const model = {
    async findOneAndUpdate(filter, update) {
      saved = { filter, update };
    },
  };
  const record = denormalize({ id: "topic-id", name: "Original" }, model);
  record.name = "Updated";

  await record.save();

  assert.deepEqual(saved.filter, { _id: "topic-id" });
  assert.equal(saved.update.$set.name, "Updated");
});

test("findById returns a selectable query", () => {
  const query = User.findById("user-id").select("name email");

  assert.deepEqual(query.filters, { _id: "user-id" });
  assert.equal(query.selected, "id,name,email");
});

test("populated subjects include their id", () => {
  const query = Topic.find().populate("subject", "name color");

  assert.equal(query.selected, "*,subject:subjects(id,name,color)");
});

test("not-equal-null filters use PostgREST is-not-null semantics", () => {
  const calls = [];
  const builder = {
    not(...args) {
      calls.push(["not", ...args]);
      return this;
    },
    neq(...args) {
      calls.push(["neq", ...args]);
      return this;
    },
  };
  const query = Topic.find();

  query.applyFilter(builder, "doneAt", { $ne: null });

  assert.deepEqual(calls, [["not", "done_at", "is", null]]);
});
