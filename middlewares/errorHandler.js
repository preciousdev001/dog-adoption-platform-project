const errorHandler = (err, req, res, next) => {
  console.error(err.stack);

  // mongoose validation error
  if (err.name === "ValidationError") {
    return res.status(400).json({ success: false, error: err.message });
  }

  //invalid mongodb objectID
  if (err.name === "CastError") {
    return res.status(400).json({ success: false, error: "INvalid ID format" });
  }

  res.status(err.statusCode || 500).json({
    success: false,
    error: err.message || "Internal Server Error",
  });
};

module.exports = errorHandler;
