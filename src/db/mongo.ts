import { Db, MongoClient } from "mongodb";
import dotenv from "dotenv";

dotenv.config();

let client: MongoClient;
let dB: Db;

export const connectToMongo = async () => {
  try {
    const mongoUrl = process.env.MONGO_URL!;
    const dbName = process.env.DB_NAME!;

    client = new MongoClient(mongoUrl);
    await client.connect();

    dB = client.db(dbName);
    console.log("Conectada al mondongo perfectamente");

  } catch (error) {
    console.error("Error conectando al mondongo:", error);
  }
};

export const getDb = () => dB;
