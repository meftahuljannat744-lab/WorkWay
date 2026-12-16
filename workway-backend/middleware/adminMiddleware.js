// Use after authMiddleware. authMiddleware reads the role from the database on every
// request, so a demoted admin loses access immediately.
const adminMiddleware = (req, res, next) => {
  if (!req.user || req.user.role !== "ADMIN") {
    return res.status(403).json({
      success: false,
      message: "Admin access required."
    });
  }

  return next();
};

module.exports = adminMiddleware;
