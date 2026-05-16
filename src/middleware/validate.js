import { ZodError } from "zod";

/**
 * @param {{ body?: import("zod").ZodTypeAny; query?: import("zod").ZodTypeAny; params?: import("zod").ZodTypeAny }} schemas
 */
export function validate(schemas) {
  return (req, _res, next) => {
    try {
      if (schemas.body) {
        req.body = schemas.body.parse(req.body);
      }
      if (schemas.query) {
        req.query = schemas.query.parse(req.query);
      }
      if (schemas.params) {
        req.params = schemas.params.parse(req.params);
      }
      next();
    } catch (e) {
      if (e instanceof ZodError) {
        return next(e);
      }
      next(e);
    }
  };
}

/**
 * @param {(req: import("express").Request, res: import("express").Response) => Promise<void>} fn
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
