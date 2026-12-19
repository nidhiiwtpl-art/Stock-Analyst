import mongoose from "mongoose";
import dns from "node:dns";

const MONGODB_URI = process.env.DB_URL;

dns.setServers(["8.8.8.8"]);

if (!MONGODB_URI) {
  throw new Error("MONGODB_URI not found!");
}

let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = {
    conn: null,
    promise: null,
  };
}

async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(MONGODB_URI);
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export default connectDB;
