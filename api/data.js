import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
let client;

async function getCollection() {
  if (!uri) {
    throw new Error("MONGODB_URI is not configured");
  }

  client ||= new MongoClient(uri);
  await client.connect();

  const database = client.db(process.env.MONGODB_DATABASE || "vestige_cart");
  return database.collection("app_data");
}

export default async function handler(request, response) {
  response.setHeader("Cache-Control", "no-store");

  try {
    const collection = await getCollection();

    if (request.method === "GET") {
      const data = await collection.findOne({ _id: "shared-app-data" });
      return response.status(200).json({
        stockItems: data?.stockItems || [],
        notepads: data?.notepads || []
      });
    }

    if (request.method === "PUT") {
      const { stockItems = [], notepads = [] } = request.body || {};

      await collection.updateOne(
        { _id: "shared-app-data" },
        {
          $set: {
            stockItems,
            notepads,
            updatedAt: new Date()
          }
        },
        { upsert: true }
      );

      return response.status(200).json({ saved: true });
    }

    response.setHeader("Allow", "GET, PUT");
    return response.status(405).json({ error: "Method not allowed" });
  } catch (error) {
    return response.status(500).json({
      error: error instanceof Error ? error.message : "Database request failed"
    });
  }
}
