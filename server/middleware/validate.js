// Request validation middleware using Zod schemas
export function validate(schema, source = 'body') {
  return (req, res, next) => {
    try {
      const data = req[source];
      req[source] = schema.parse(data);
      next();
    } catch (err) {
      if (err.name === 'ZodError') {
        const issues = err.issues.map((i) => ({
          field: i.path.join('.'),
          message: i.message,
        }));
        return res.status(400).json({
          error: 'Validation failed',
          details: issues,
        });
      }
      next(err);
    }
  };
}
