import { Request, Response, NextFunction } from "express";
import * as jwt from "jsonwebtoken";

function requireEnvironmentValue(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is required.`);
  }
  return value;
}

const JWT_SECRET = requireEnvironmentValue("JWT_SECRET");

export interface UserPayload {
  id: string;
  username: string;
  role: "ADMIN" | "STAFF";
  name: string;
}

// Extend Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: UserPayload;
    }
  }
}

export function authenticateJWT(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;

  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.split(" ")[1];

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
      if (err) {
        return res.status(403).json({ message: "Forbidden: Invalid or expired token" });
      }

      req.user = decoded as UserPayload;
      next();
    });
  } else {
    res.status(401).json({ message: "Unauthorized: Token missing" });
  }
}

export function requireRole(allowedRoles: ("ADMIN" | "STAFF")[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ message: "Unauthorized: User session missing" });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Forbidden: Access restricted to roles [${allowedRoles.join(", ")}]`,
      });
    }

    next();
  };
}
