import mongoose from "mongoose";
import { env } from "./env.js";

export async function connectDB() {
  mongoose.set("strictQuery", true);
  await mongoose.connect(env.mongoUri, {
    dbName: env.mongoName,
  });
  console.log(`MongoDB connected to database: ${mongoose.connection.name}`);
}