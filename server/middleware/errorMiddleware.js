function notFound(req, _res, next) {
  const error = new Error(`Not found: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

function errorHandler(error, _req, res, _next) {
  const status = error.status || error.statusCode || 500;
  if (status >= 500) {
    console.error(error);
  }

  res.status(status).json({
    message: status === 500 ? "Internal server error" : error.message,
  });
}

module.exports = { notFound, errorHandler };
