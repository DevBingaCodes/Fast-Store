process.env.ADMIN_JWT_SECRET =
  "admin-access-test-secret-that-is-not-for-production";
process.env.ADMIN_JWT_REFRESH_SECRET =
  "admin-refresh-test-secret-that-is-not-for-production";
jest.mock("../services/notifications", () => ({
  notifyUser: jest.fn().mockResolvedValue(undefined),
}));

const User = require("../models/users");
const adminAuth = require("../controllers/adminAuth");
const {
  hashToken,
  issueAdminTokens,
  setAdminCookies,
} = require("../utils/session");


const id = "507f1f77bcf86cd799439011";

const response = () => ({
  status: jest.fn().mockReturnThis(),
  json: jest.fn().mockReturnThis(),
  cookie: jest.fn().mockReturnThis(),
  clearCookie: jest.fn().mockReturnThis(),
});


let administrator;

beforeEach(async () => {
  jest.restoreAllMocks();

  administrator = {
    _id: id,
    email: "admin@example.com",
    isVerified: true,
    role: "Admin",
    adminSessionId: "admin-session-a",
  };
});


test("administrator refresh rotates against the admin token hash", async () => {
  const tokens = issueAdminTokens(
    administrator,
    administrator.adminSessionId,
  );

  jest.spyOn(User, "findOne").mockResolvedValue(administrator);
  const update = jest
    .spyOn(User, "updateOne")
    .mockResolvedValue({ modifiedCount: 1 });
  const res = response();
  const next = jest.fn();

  await adminAuth.refreshAdminSession(
    {
      cookies: {
        adminRefreshToken: tokens.refreshToken,
      },
    },
    res,
    next,
  );

  expect(next).not.toHaveBeenCalled();
  expect(update.mock.calls[0][0]).toMatchObject({
    role: "Admin",
    adminSessionId: administrator.adminSessionId,
    adminRefreshTokenHash: hashToken(tokens.refreshToken),
  });

  const rotatedRefresh = res.cookie.mock.calls.find(
    ([name]) => name === "adminRefreshToken"
  )[1];

  expect(rotatedRefresh).not.toBe(tokens.refreshToken);
});


test("administrator logout leaves customer cookie names untouched", async () => {
  const tokens = issueAdminTokens(
    administrator,
    administrator.adminSessionId,
  );

  jest
    .spyOn(User, "updateOne")
    .mockResolvedValue({ modifiedCount: 1 });

  const res = response();

  await adminAuth.logoutAdmin(
    {
      cookies: {
        adminAccessToken: tokens.accessToken,
      },
    },
    res,
    jest.fn(),
  );

  const clearedCookies = res.clearCookie.mock.calls.map(
    ([name]) => name
  );

  expect(clearedCookies).toEqual(
    expect.arrayContaining([
      "adminAccessToken",
      "adminRefreshToken",
    ])
  );
  expect(clearedCookies).not.toContain("accessToken");
  expect(clearedCookies).not.toContain("refreshToken");
});


test("deployed administrator cookies are secure and partitioned", () => {
  const previousRender = process.env.RENDER;
  process.env.RENDER = "true";

  try {
    const tokens = issueAdminTokens(administrator);
    const res = response();

    setAdminCookies(res, tokens);

    for (const [, , options] of res.cookie.mock.calls) {
      expect(options).toMatchObject({
        httpOnly: true,
        secure: true,
        sameSite: "none",
        partitioned: true,
        priority: "high",
        path: "/",
      });
    }
  } finally {
    if (previousRender === undefined) delete process.env.RENDER;
    else process.env.RENDER = previousRender;
  }
});
