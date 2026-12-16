import type { ErrorRequestHandler, RequestHandler } from "express";
import { ZodError, z } from "zod";
import { HttpError } from "../utils/httpError";

// Runs when no route matched the request.
export const notFound: RequestHandler = (req, _res, next) => {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
};

// ONE place that turns every error into a clean JSON answer.
// The 4 parameters tell Express this is an error handler, so keep all 4.
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) {
    res.status(400).json({
      error: { message: "Invalid request", details: z.flattenError(err).fieldErrors },
    });
    return;
  }

  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { message: err.message, details: err.details } });
    return;
  }

  // Errors from Express itself, for example a request body that is not valid JSON
  const status = (err as { status?: number }).status;
  if (typeof status === "number" && status >= 400 && status < 500) {
    const type = (err as { type?: string }).type;
    res.status(status).json({
      error: { message: type === "entity.parse.failed" ? "Invalid JSON in request body" : "Bad request" },
    });
    return;
  }

  // Anything else is OUR bug. Log it for us, but never show details to the user.
  console.error(err);
  res.status(500).json({ error: { message: "Something went wrong on the server" } });
};
