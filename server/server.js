require("dotenv").config();

const app = require("./app");
const { connectDB } = require("./config/db");

const port = process.env.PORT ? Number(process.env.PORT) : 5000;

async function startServer() {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is required");
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }
  if (process.env.NODE_ENV === "production" && !process.env.CLIENT_URL) {
    throw new Error("CLIENT_URL is required in production");
  }
  if (process.env.NODE_ENV === "production") {
    app.set("trust proxy", 1);
  }

  await connectDB();
  app.listen(port, () => {
    console.log(`StudySprint API listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start StudySprint API:", error.message);
  process.exitCode = 1;
});
