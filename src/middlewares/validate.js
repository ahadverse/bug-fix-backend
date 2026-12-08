// middleware to validate request bodies against Zod schemas

const validate = (schema) => (req, res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (err) {
    return res.status(400).json({
      // Zod 4 lists problems in err.issues
      message: err.issues?.map((issue) => issue.message).join(". ") || "Validation error",
      errors: err.issues,
    });
  }
};

module.exports = validate;
