import { type RequestHandler } from "express";
import jwt from "jsonwebtoken";
import { User } from "./user";
export function authenticate(secret: string): RequestHandler {
  return async (req, res, next) => {
    const token = /^Bearer ([^\s]+)$/i.exec(
      req.get("authorization") ?? "",
    )?.[1];
    let subject: string;
    try {
      if (!token) throw new Error();
      const claims = jwt.verify(token, secret, { algorithms: ["HS256"] });
      if (
        typeof claims === "string" ||
        typeof claims.exp !== "number" ||
        typeof claims.sub !== "string" ||
        !/^[a-f0-9]{24}$/.test(claims.sub)
      )
        throw new Error();
      subject = claims.sub;
    } catch {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    const user = await User.findById(subject).select("role");
    if (!user) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    res.locals.user = { id: user.id, role: user.role };
    next();
  };
}
export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (!res.locals.user) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  if (res.locals.user.role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  next();
};
