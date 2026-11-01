// just to check that mongoose can connnect to the in memory server

const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
const { expect } = require("chai");
const app = require("../app");

let mongoServer;

// run ONCE before all tests start
before(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

// run ONCE afte all tests finish
after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
});

// clear collection between indie tests ensure isolate
beforeEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

describe("Dog CRUD Integration Tests", () => {
  // happy path - register dog
  it("should successfully create a new dog record", async () => {
    const res = await request(app).post("/api/dogs").send({
      name: "Max",
      description: "An energetic German Sheperd.",
    });

    expect(res.status).to.equal(201);
    expect(res.body.success).to.be.true;
    expect(res.body.data).to.have.property("_id");
    expect(res.body.data.name).to.equal("Max");
  });
  //sad path - fail validation when missing required fields
  it("should return a 400 error if name or description is missing", async () => {
    const res = await request(app)
      .post("/api/dogs")
      .send({ name: "Incomplete Dog" }); //missing description

    expect(res.status).to.equal(400);
    expect(res.body.success).to.be.false;
    expect(res.body).to.have.property("error");
  });

  //happy path - fetch all registered dogs with pagination/filters
  it("should retrieve a list of dogs", async () => {
    //seed data
    await request(app)
      .post("/api/dogs")
      .send({ name: "Luna", description: "Friendly husky" });

    const res = await request(app).get("/api/dogs");

    expect(res.status).to.equal(200);
    expect(res.body.success).to.be.true;
    expect(res.body.data).to.be.an("array");
    expect(res.body.data.length).to.equal(1);
  });

  //sad path: handle 404 deleting non exist dog ID
  it("should return 404 if trying to delete dog ID that does not exist", async () => {
    // valid mongodb objectid format doesnt exist in DB
    const fakeId = "64f1a2b3c4d5e6f7a8b9c0d1";

    const res = await request(app).delete(`/api/dogs/${fakeId}`);
    expect(res.status).to.equal(404);
    expect(res.body.success).to.be.false;
  });
});
