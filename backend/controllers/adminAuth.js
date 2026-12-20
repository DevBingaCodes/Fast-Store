const User = require("../models/users");

const jwt = require("jsonwebtoken");

const {
  asyncHandler,
  fail,
  objectId,
} = require("../utils/http");
const {
  clearAdminCookies,
  hashToken,
  issueAdminTokens,
  setAdminCookies,
} = require("../utils/session");
// -----------------------------------------------------------------------------
// Refresh Administrator Session
// -----------------------------------------------------------------------------

const refreshAdminSession = asyncHandler(async (req, res) => {
  const token = req.cookies?.adminRefreshToken;

  let decoded;

  try {
    decoded = jwt.verify(
      token,
      process.env.ADMIN_JWT_REFRESH_SECRET,
      {
        algorithms: ["HS256"],
      }
    );
  } catch {
    clearAdminCookies(res);
    throw fail(401, "Invalid or expired administrator refresh token.");
  }

  if (
    !objectId(decoded.id) ||
    decoded.role !== "Admin" ||
    typeof decoded.sid !== "string"
  ) {
    clearAdminCookies(res);
    throw fail(401, "Invalid administrator session.");
  }

  const filter = {
    _id: decoded.id,
    role: "Admin",
    adminSessionId: decoded.sid,
    adminRefreshTokenHash: hashToken(token),
    isVerified: true,
  };

  const administrator = await User.findOne(filter);

  if (!administrator) {
    clearAdminCookies(res);
    throw fail(401, "Administrator session has ended.");
  }

  const tokens = issueAdminTokens(
    administrator,
    decoded.sid
  );

  const result = await User.updateOne(
    filter,
    {
      $set: {
        adminRefreshTokenHash: hashToken(tokens.refreshToken),
      },
    }
  );

  if (result.modifiedCount !== 1) {
    throw fail(401, "Administrator refresh token was already used.");
  }

  setAdminCookies(res, tokens);

  res.json({
    message: "Administrator session refreshed.",
  });
});


// -----------------------------------------------------------------------------
// Logout Administrator
// -----------------------------------------------------------------------------

const logoutAdmin = asyncHandler(async (req, res) => {
  const cookies = [
    [
      "adminRefreshToken",
      process.env.ADMIN_JWT_REFRESH_SECRET,
    ],
    [
      "adminAccessToken",
      process.env.ADMIN_JWT_SECRET,
    ],
  ];

  for (const [cookieName, secret] of cookies) {
    let decoded;

    try {
      decoded = jwt.verify(
        req.cookies?.[cookieName],
        secret,
        {
          algorithms: ["HS256"],
        }
      );
    } catch {
      continue;
    }

    if (
      objectId(decoded.id) &&
      typeof decoded.sid === "string"
    ) {
      await User.updateOne(
        {
          _id: decoded.id,
          role: "Admin",
          adminSessionId: decoded.sid,
        },
        {
          $unset: {
            adminSessionId: 1,
            adminRefreshTokenHash: 1,
          },
        }
      );
    }
  }

  clearAdminCookies(res);

  res.json({
    message: "Administrator logout successful.",
  });
});


const checkAdminSession = (req, res) => {
  res.json({
    isLoggedIn: true,
    administrator: {
      id: req.userId,
      email: req.user.email,
      role: req.user.role,
    },
  });
};


module.exports = {
  refreshAdminSession,
  logoutAdmin,
  checkAdminSession,
};
