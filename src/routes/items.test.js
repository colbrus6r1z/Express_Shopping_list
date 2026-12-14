process.env.NODE_ENV = "test";
const request = require('vitest');
const app = require('../app');

let items = require("../fakeDb");

let item = { name: "Turkey", price: 50 }

beforeEach(async () => {
    items.push(item)
});

afterEach(async () => {
    items = [];
});

describe("GET /items", async function () {
    test("Gets shopping list", async function () {
        const response = await request(app).get(`/items`);
        const { items } = response.body;
        expect(response.statusCode).toBe(200);
        expect(items).toHaveLength(1);
    });
});

describe("GET /items/:name", async function () {
    test("Gets item by name", async function () {
        const response = await request(app).get(`/items/${item.name}`);
        expect(response.statusCode).toBe(200);
        expect(response.body.item).toEqual(item);
    });

    test("Returns 404 for non-existent item", async function () {
        const response = await request(app).get(`/items/0`);
        expect(response.statusCode).toBe(404);
    });
});

describe("POST /items", async function () {
    test("Adds a new item to shopping list", async function () {
        const response = await request(app)
            .post(`items`)
            .send({
                name: "Potatoes",
                price: 10
            });
        expect(response.statusCode).toBe(200);
        expect(response.body.item).toHaveProperty("name");
        expect(response.body.item).toHaveProperty("price");
        expect(response.body.item.name).toEqual("Potatoes");
        expect(response.body.item.price).toEqual(10);
    });
});

describe("PATCH /items/:name", async function () {
    test("Updates an item by name", async function () {
        const response = await request(app)
            .patch(`/items/${item.name}`)
            .send({
                name: "Rolls"
            })
        expect(response.statusCode).toBe(200);
        expect(response.body.item.name).toEqual("Rolls");
    });

    test("Returns 404 for non-existent item", async function () {
        const response = await request(app).patch(`/items/0`);
        expect(response.statusCode).toBe(404);
    });
});

describe("DELETE /items/:name", async function () {
    test("Delete item by name", async function () {
        const response = await request(app).delete(`/items/${item.name}`);
        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({ message: "Deleted"});
    });
});