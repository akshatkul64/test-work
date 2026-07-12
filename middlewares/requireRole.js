module.exports = (moduleName, level) => {
  return (req, res, next) => {
    // Mock implementation for testing
    req.user = { role: 'admin' };
    next();
  };
};
