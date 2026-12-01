// API Routes
// POST /api/restaurants
// GET /api/restaurants
// GET /api/restaurants/?borough=X&cuisine=Y
// PUT /api/restaurants/:id
// DELETE /api/restaurants/:id

require("dotenv").config();
const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");

const app = express();
app.use(express.json());              // lets routes read JSON bodies
app.use(express.static("public"));    // serves index.html, app.js, style.css

const client = new MongoClient(process.env.MONGO_URI);
let restaurants;                      // set once we're connected

// READ + FILTER
app.get("/api/restaurants", async (req, res) => {
  try {
    const query = {};
    if (req.query.borough) query.borough = req.query.borough;
    if (req.query.cuisine) {
      const safe = req.query.cuisine.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      query.cuisine = { $regex: safe, $options: "i" };
    }
    const docs = await restaurants.find(query).limit(50).toArray();
    res.json(docs);
  } catch (err) {
    res.status(500).json({ error: "Database error: " + err.message });
  }
});

// CREATE
app.post("/api/restaurants", async (req, res) => {
  try {
    const { name, borough, cuisine, address } = req.body;
    if (!name || !borough || !cuisine) {
      return res.status(400).json({ error: "Name, borough, and cuisine are required." });
    }
    const doc = { name, borough, cuisine, address };
    const result = await restaurants.insertOne(doc);
    res.status(201).json({ inserted: true, _id: result.insertedId });
  } catch (err) {
    res.status(500).json({ error: "Database error: " + err.message });
  }
});

// UPDATE
app.put("/api/restaurants/:id", async (req, res) => {
  try {
    const oid = new ObjectId(req.params.id);
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: "Name is required." });
    }
    const result = await restaurants.updateOne({ _id: oid }, { $set: { name } });
    if (result.matchedCount === 0) {
      return res.status(404).json({ error: "Restaurant not found." });
    }
    res.json({ matched: result.matchedCount, modified: result.modifiedCount });
  } catch (err) {
    res.status(500).json({ error: "Database error: " + err.message });
  }
});

// DELETE
app.delete("/api/restaurants/:id", async (req, res) => {
  let oid;
  try {
    oid = new ObjectId(req.params.id);   // the id arrives as a string
  } catch {
    return res.status(400).json({ error: "Invalid restaurant id." });
  }
  try {
    const result = await restaurants.deleteOne({ _id: oid });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: "Restaurant not found." });
    }
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: "Database error: " + err.message });
  }
});


// Connect first, then start listening
async function start() {
  try {
    await client.connect();
    restaurants = client
      .db(process.env.DB_NAME)
      .collection(process.env.COLLECTION_NAME);
    app.listen(process.env.PORT || 3000, () =>
      console.log("Running at http://localhost:" + (process.env.PORT || 3000))
    );
  } catch (err) {
    console.error("Could not connect to MongoDB:", err.message);
    process.exit(1);
  }
}
start();