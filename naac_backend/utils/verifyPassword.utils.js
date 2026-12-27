const bcrypt = require("bcrypt");
const prisma = require("../config/db.config");
const httpstatusConstant = require("../constant/httpstatus.constant");

/**
 * Verifies the logged-in user's password before executing sensitive actions (e.g. deletion).
 * @param {object} reqUser - Decoded JWT user from req.user
 * @param {string} password - Plaintext password supplied in request body
 */
async function verifyLoggedInUserPassword(reqUser, password) {
  if (!password || typeof password !== "string" || !password.trim()) {
    return {
      ok: false,
      status: httpstatusConstant.BAD_REQUEST,
      message: "Your account password is required to confirm deletion.",
    };
  }

  const user = reqUser?.id
    ? await prisma.user.findUnique({ where: { id: parseInt(reqUser.id, 10) } })
    : reqUser?.email
    ? await prisma.user.findUnique({ where: { email: reqUser.email } })
    : null;

  if (!user) {
    return {
      ok: false,
      status: httpstatusConstant.UNAUTHORIZED,
      message: "Logged-in user account could not be verified.",
    };
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    return {
      ok: false,
      status: httpstatusConstant.BAD_REQUEST,
      code: "INVALID_CONFIRMATION_PASSWORD",
      message: "Wrong password. Please enter your correct account password.",
    };
  }

  return { ok: true, user };
}

module.exports = { verifyLoggedInUserPassword };
