const { getSupabaseClient } = require("../config/db");

const fieldMaps = {
  _id: "id",
  user: "user_id",
  subject: "subject_id",
  passwordHash: "password_hash",
  dailyHours: "daily_hours",
  restDays: "rest_days",
  examDate: "exam_date",
  finishBy: "finish_by",
  doneAt: "done_at",
  scheduledDate: "scheduled_date",
  createdAt: "created_at",
  updatedAt: "updated_at",
};

const reverseFieldMaps = Object.fromEntries(
  Object.entries(fieldMaps).map(([camel, snake]) => [snake, camel])
);

function denormalize(row, model) {
  if (!row || typeof row !== "object") return row;
  const record = {};
  for (const [key, value] of Object.entries(row)) {
    const camelKey = reverseFieldMaps[key] || key;
    record[camelKey] = value;
    if (key === "id") record.id = value;
  }
  if (record.id) record._id = record.id;
  if (record.subject_id && !record.subject) record.subject = record.subject_id;
  if (record.user_id && !record.user) record.user = record.user_id;
  if (record.subject && typeof record.subject === "object") {
    record.subject = denormalize(record.subject);
  }

  for (const key of ["examDate", "finishBy", "doneAt", "scheduledDate", "createdAt", "updatedAt"]) {
    if (typeof record[key] === "string") record[key] = new Date(record[key]);
  }
  if (model) {
    Object.defineProperty(record, "__model", {
      value: model,
      configurable: true,
    });
  }
  record.save = async function save() {
    const model = record.__model;
    if (!model) return record;
    return model.findOneAndUpdate({ _id: record._id }, { $set: { ...record } }, { new: true });
  };
  record.deleteOne = async function deleteOne() {
    const model = record.__model;
    if (!model) return;
    await model.findOneAndDelete({ _id: record._id });
  };
  return record;
}

function normalize(data) {
  const row = {};
  for (const [key, value] of Object.entries(data)) {
    if (["save", "deleteOne", "__model"].includes(key)) continue;
    if (key === "_id" || key === "id") {
      if (value) row.id = typeof value === "object" ? value.toString() : value;
    } else {
      row[fieldMaps[key] || key] = value instanceof Date ? value.toISOString() : value;
    }
  }
  return row;
}

class SupabaseQuery {
  constructor(table, model, operation = "find") {
    this.table = table;
    this.model = model;
    this.operation = operation;
    this.filters = {};
    this.selected = "*";
    this.sorts = [];
  }

  select(fields) {
    if (typeof fields !== "string") return this;
    if (fields.includes("*")) {
      this.selected = fields;
    } else {
      const mapped = fields
        .split(/[,\s]+/)
        .filter(Boolean)
        .map((field) => fieldMaps[field] || field);
      this.selected = [...new Set(["id", ...mapped])].join(",");
    }
    return this;
  }

  populate(field, fields) {
    if (field === "subject") {
      const mapped = fields
        ? [...new Set(["id", ...fields.split(/\s+/).map((value) => fieldMaps[value] || value)])].join(",")
        : "*";
      this.selected = `*,subject:subjects(${mapped})`;
    }
    return this;
  }

  sort(value) {
    for (const [field, direction] of Object.entries(value)) {
      this.sorts.push([fieldMaps[field] || field, direction === -1 ? false : true]);
    }
    return this;
  }

  lean() {
    return this;
  }

  then(resolve, reject) {
    return this.execute().then(resolve, reject);
  }

  applyFilter(query, key, value) {
    const column = fieldMaps[key] || key;
    if (value && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date)) {
      if (Object.hasOwn(value, "$gte")) query = query.gte(column, value.$gte instanceof Date ? value.$gte.toISOString() : value.$gte);
      if (Object.hasOwn(value, "$lt")) query = query.lt(column, value.$lt instanceof Date ? value.$lt.toISOString() : value.$lt);
      if (Object.hasOwn(value, "$ne")) {
        query = value.$ne === null ? query.not(column, "is", null) : query.neq(column, value.$ne);
      }
    } else {
      query = query.eq(column, value instanceof Date ? value.toISOString() : value);
    }
    return query;
  }

  async execute() {
    const supabase = getSupabaseClient();
    let query = supabase.from(this.table).select(this.selected);
    for (const [key, value] of Object.entries(this.filters)) {
      query = this.applyFilter(query, key, value);
    }
    for (const [field, ascending] of this.sorts) {
      query = query.order(field, { ascending });
    }
    if (this.operation === "one") query = query.limit(1).maybeSingle();

    const { data, error } = await query;
    if (error) throw error;
    if (this.operation === "one") return data ? denormalize(data, this.model) : null;
    return (data || []).map((row) => denormalize(row, this.model));
  }
}

function createModel(table) {
  const model = {
    table,
    find(filter = {}) {
      const query = new SupabaseQuery(table, model);
      query.filters = filter;
      return query;
    },
    findOne(filter = {}) {
      const query = new SupabaseQuery(table, model, "one");
      query.filters = filter;
      return query;
    },
    findById(id) {
      return model.findOne({ _id: id });
    },
    async create(data) {
      const supabase = getSupabaseClient();
      const { data: rows, error } = await supabase
        .from(table)
        .insert(normalize(data))
        .select("*")
        .single();
      if (error) throw error;
      return denormalize(rows, model);
    },
    async insertMany(items) {
      const supabase = getSupabaseClient();
      const { data: rows, error } = await supabase
        .from(table)
        .insert(items.map(normalize))
        .select("*");
      if (error) throw error;
      return (rows || []).map((row) => denormalize(row, model));
    },
    async findOneAndUpdate(filter, update) {
      const existing = await model.findOne(filter);
      if (!existing) return null;
      const values = update.$set ? update.$set : update;
      delete values.save;
      delete values.deleteOne;
      delete values.__model;
      const supabase = getSupabaseClient();
      const { data: row, error } = await supabase
        .from(table)
        .update(normalize({ ...values, updatedAt: new Date() }))
        .eq("id", existing.id)
        .select("*")
        .single();
      if (error) throw error;
      return denormalize(row, model);
    },
    async findOneAndDelete(filter) {
      const existing = await model.findOne(filter);
      if (!existing) return null;
      const supabase = getSupabaseClient();
      const { error } = await supabase.from(table).delete().eq("id", existing.id);
      if (error) throw error;
      return existing;
    },
    async deleteMany(filter) {
      const records = await model.find(filter);
      if (!records.length) return { deletedCount: 0 };
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from(table)
        .delete()
        .in("id", records.map((record) => record.id));
      if (error) throw error;
      return { deletedCount: records.length };
    },
    async bulkWrite(operations) {
      for (const operation of operations) {
        if (!operation.updateOne) continue;
        await model.findOneAndUpdate(operation.updateOne.filter, operation.updateOne.update);
      }
    },
  };
  return model;
}

module.exports = { createModel, denormalize };
