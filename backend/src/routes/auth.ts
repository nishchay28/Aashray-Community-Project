import { Router } from "express";
import * as bcrypt from "bcryptjs";
import * as jwt from "jsonwebtoken";
import { z } from "zod";
import prisma from "../lib/prisma";
import { authenticateJWT, requireRole } from "../middleware/auth";

const router = Router();
function requireEnvironmentValue(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required.`);
  }
  return value;
}

const JWT_SECRET = requireEnvironmentValue("JWT_SECRET");

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

const createUserSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  name: z.string().min(1, "Name is required"),
  role: z.enum(["ADMIN", "STAFF"]),
});

const updateUserSchema = z.object({
  name: z.string().min(1, "Name is required").optional(),
  role: z.enum(["ADMIN", "STAFF"]).optional(),
  password: z.string().min(6, "Password must be at least 6 characters").optional(),
});

// POST /login
router.post("/login", async (req, res) => {
  try {
    const { username, password } = loginSchema.parse(req.body);

    const user = await prisma.user.findUnique({
      where: { username },
    });

    if (!user) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid username or password" });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, name: user.name },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        role: user.role,
        name: user.name,
      },
    });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Server error during login" });
  }
});

// GET /me
router.get("/me", authenticateJWT, async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: {
        id: true,
        username: true,
        role: true,
        name: true,
        emailNotificationsEnabled: true,
        whatsappNotificationsEnabled: true,
        inAppNotificationsEnabled: true,
      },
    });
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Error fetching profile" });
  }
});

const preferencesSchema = z.object({
  emailNotificationsEnabled: z.boolean(),
  whatsappNotificationsEnabled: z.boolean(),
  inAppNotificationsEnabled: z.boolean(),
});

// PUT /me/preferences
router.put("/me/preferences", authenticateJWT, async (req, res) => {
  try {
    if (!req.user) return res.status(401).json({ message: "Unauthorized" });
    const parsed = preferencesSchema.parse(req.body);

    const updated = await prisma.user.update({
      where: { id: req.user.id },
      data: parsed,
      select: {
        id: true,
        username: true,
        role: true,
        name: true,
        emailNotificationsEnabled: true,
        whatsappNotificationsEnabled: true,
        inAppNotificationsEnabled: true,
      },
    });

    res.json(updated);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error updating preferences" });
  }
});

// ADMIN ONLY ROUTES FOR USER MANAGEMENT

// GET /users
router.get("/users", authenticateJWT, requireRole(["ADMIN"]), async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, username: true, role: true, name: true, createdAt: true },
      orderBy: { username: "asc" },
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: "Error listing users" });
  }
});

// POST /users
router.post("/users", authenticateJWT, requireRole(["ADMIN"]), async (req, res) => {
  try {
    const parsed = createUserSchema.parse(req.body);

    const exists = await prisma.user.findUnique({
      where: { username: parsed.username },
    });

    if (exists) {
      return res.status(400).json({ message: "Username already exists" });
    }

    const hashedPassword = await bcrypt.hash(parsed.password, 10);

    const newUser = await prisma.user.create({
      data: {
        username: parsed.username,
        password: hashedPassword,
        name: parsed.name,
        role: parsed.role,
      },
      select: { id: true, username: true, role: true, name: true },
    });

    res.status(201).json(newUser);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error creating user" });
  }
});

// PUT /users/:id
router.put("/users/:id", authenticateJWT, requireRole(["ADMIN"]), async (req, res) => {
  try {
    const parsed = updateUserSchema.parse(req.body);

    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const updateData: any = {};
    if (parsed.name) updateData.name = parsed.name;
    if (parsed.role) updateData.role = parsed.role;
    if (parsed.password) {
      updateData.password = await bcrypt.hash(parsed.password, 10);
    }

    const updatedUser = await prisma.user.update({
      where: { id: req.params.id },
      data: updateData,
      select: { id: true, username: true, role: true, name: true },
    });

    res.json(updatedUser);
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ errors: error.errors });
    }
    res.status(500).json({ message: "Error updating user" });
  }
});

// DELETE /users/:id
router.delete("/users/:id", authenticateJWT, requireRole(["ADMIN"]), async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.username === "admin") {
      return res.status(400).json({ message: "Cannot delete the master admin user" });
    }

    await prisma.user.delete({ where: { id: req.params.id } });
    res.json({ message: "User deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: "Error deleting user" });
  }
});

export default router;
