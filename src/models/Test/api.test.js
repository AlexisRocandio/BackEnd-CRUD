import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import bcrypt from "bcryptjs";
import app from "../src/server.js";
import sequelize from "../src/db.js";
import usersCrud from "../src/models/users.js";

let adminToken = "";
let userToken = "";
let createdUserId = null;

beforeAll(async () => {
  await sequelize.sync({ force: true });

  const hashedPassword = await bcrypt.hash("123456", 10);

  await usersCrud.create({
    name: "Admin Test",
    email: "admin@test.com",
    password: hashedPassword,
    role: "admin",
  });

  await usersCrud.create({
    name: "User Test",
    email: "user@test.com",
    password: hashedPassword,
    role: "user",
  });
});

afterAll(async () => {
  await sequelize.close();
});

describe("Autenticación (POST /api/login)", () => {
  it("inicia sesión correctamente con credenciales válidas y devuelve token", async () => {
    const res = await request(app).post("/api/login").send({
      email: "admin@test.com",
      password: "123456",
    });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("token");
    adminToken = res.body.token;
  });

  it("obtiene token de usuario estándar", async () => {
    const res = await request(app).post("/api/login").send({
      email: "user@test.com",
      password: "123456",
    });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("token");
    userToken = res.body.token;
  });

  it("rechaza el login con contraseña incorrecta (401)", async () => {
    const res = await request(app).post("/api/login").send({
      email: "admin@test.com",
      password: "wrongpassword",
    });

    expect(res.status).toBe(401);
  });
});

describe("Permisos y autorización en /api/users", () => {
  it("rechaza peticiones sin token con 401", async () => {
    const res = await request(app).get("/api/users");
    expect(res.status).toBe(401);
  });

  it("rechaza que un usuario con rol 'user' modifique o elimine registros (403)", async () => {
    const res = await request(app)
      .delete("/api/users/1")
      .set("Authorization", `Bearer ${userToken}`);

    expect(res.status).toBe(403);
  });

  it("permite listar usuarios con token de 'admin' (200)", async () => {
    const res = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
  });
});

describe("CRUD completo de usuarios (Admin)", () => {
  it("POST /api/users -> crea un nuevo usuario", async () => {
    const res = await request(app)
      .post("/api/users")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Nuevo Usuario",
        email: "nuevo@test.com",
        password: "password123",
        role: "user",
      });

    expect(res.status).toBe(201);
    const creado = await usersCrud.findOne({ where: { email: "nuevo@test.com" } });
    expect(creado).not.toBeNull();
    createdUserId = creado.id;
  });

  it("GET /api/users -> obtiene la lista incluyendo al usuario creado", async () => {
    const res = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    const lista = Array.isArray(res.body) ? res.body : res.body.users || res.body.data || [];
    expect(lista.some((u) => u.email === "nuevo@test.com")).toBe(true);
  });

  it("PUT /api/users/:id -> actualiza los datos del usuario", async () => {
    const res = await request(app)
      .put(`/api/users/${createdUserId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "Usuario Actualizado",
        email: "nuevo@test.com",
      });

    expect(res.status).toBe(200);
  });

  it("DELETE /api/users/:id -> elimina el usuario", async () => {
    const res = await request(app)
      .delete(`/api/users/${createdUserId}`)
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
  });
});