import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import crypto from "crypto";
import dbConnect from "./dbConnect";
import User from "../models/User";

const loginAttempts = new Map();
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION = 15 * 60 * 1000;
const SESSION_TIMEOUT = 7 * 24 * 60 * 60;

function sanitizeInput(input) {
  if (typeof input !== "string") return "";
  return input
    .trim()
    .toLowerCase()
    .replace(/[<>\"'&]/g, "");
}

function validateEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email) && email.length <= 254;
}

function validatePassword(password) {
  if (password.length < 6) return false;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSpecial = /[@$!%*?&]/.test(password);
  const typesCount = [hasUppercase, hasLowercase, hasNumber, hasSpecial].filter(
    Boolean
  ).length;
  return typesCount >= 2;
}

function isLoginRateLimited(email) {
  const attempts = loginAttempts.get(email) || [];
  const now = Date.now();
  const recentAttempts = attempts.filter((time) => now - time < 60000);
  if (recentAttempts.length >= 3) return true;
  recentAttempts.push(now);
  loginAttempts.set(email, recentAttempts);
  return false;
}

function isAccountLocked(email) {
  const lockData = loginAttempts.get(`locked_${email}`);
  if (!lockData) return false;
  const { lockedUntil, attempts } = lockData;
  if (Date.now() > lockedUntil) {
    loginAttempts.delete(`locked_${email}`);
    return false;
  }
  return attempts >= MAX_LOGIN_ATTEMPTS;
}

function lockAccount(email) {
  const lockedUntil = Date.now() + LOCKOUT_DURATION;
  loginAttempts.set(`locked_${email}`, {
    lockedUntil,
    attempts: (loginAttempts.get(`locked_${email}`)?.attempts || 0) + 1,
  });
}

export const authOptions = {
  providers: [
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          GoogleProvider({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            authorization: {
              params: { prompt: "select_account" },
            },
          }),
        ]
      : []),
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: {
          label: "Email",
          type: "email",
          placeholder: "your@example.com",
        },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          await dbConnect();
          const email = sanitizeInput(credentials?.email);
          const password = credentials?.password;

          if (!email || !password) return null;
          if (!validateEmail(email)) return null;
  
          if (isLoginRateLimited(email))
            throw new Error("Too many login attempts. Please try again later.");
          if (isAccountLocked(email)) {
            const lockData = loginAttempts.get(`locked_${email}`);
            const remainingTime = Math.ceil(
              (lockData.lockedUntil - Date.now()) / 1000 / 60
            );
            throw new Error(
              `Account temporarily locked. Try again in ${remainingTime} minutes.`
            );
          }

          const user = await User.findOne({ email }).select("+password");
          if (!user) {
            lockAccount(email);
            return null;
          }

          if (user.status === "inactive" || user.status === "suspended")
            throw new Error("Account is inactive. Please contact support.");

          if (user.emailVerification && !user.emailVerified)
            throw new Error(
              "Please verify your email address before logging in."
            );

          const isValid = await user.matchPassword(password);
          if (!isValid) {
            lockAccount(email);
            return null;
          }

          loginAttempts.delete(email);
          loginAttempts.delete(`locked_${email}`);

          const lastLogin = user.lastLogin || new Date(0);
          const daysSinceLastLogin =
            (Date.now() - lastLogin.getTime()) / (1000 * 60 * 60 * 24);
          if (daysSinceLastLogin > 90) {
          }

          await User.findByIdAndUpdate(user._id, {
            lastLogin: new Date(),
            loginCount: (user.loginCount || 0) + 1,
          });

          return {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            image: user.profilePicture || "/images/default-avatar.png",
            isAdmin: user.isAdmin || false,
            status: user.status,
          };
        } catch (error) {
          throw error;
        }
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "google") {
        try {
          if (profile?.email_verified === false || !user?.email) {
            return false;
          }
          await dbConnect();
          const email = sanitizeInput(user.email);
          let dbUser = await User.findOne({ email });

          if (dbUser) {
            if (["inactive", "suspended", "deleted"].includes(dbUser.status)) {
              return false;
            }
            const updates = {
              lastLogin: new Date(),
              loginCount: (dbUser.loginCount || 0) + 1,
            };
            if (
              user.image &&
              (!dbUser.profilePicture ||
                dbUser.profilePicture === "/images/default-avatar.png")
            ) {
              updates.profilePicture = user.image;
              dbUser.profilePicture = user.image;
            }
            await User.findByIdAndUpdate(dbUser._id, updates);
          } else {
            const rawName = (user.name || email.split("@")[0] || "User").trim();
            const safeName =
              rawName.length >= 2 ? rawName.slice(0, 50) : rawName + " User";
            dbUser = await User.create({
              name: safeName,
              email,
              password: crypto.randomBytes(24).toString("hex"),
              profilePicture: user.image || "/images/default-avatar.png",
              isAdmin: false,
              status: "active",
            });
          }

          user.id = dbUser._id.toString();
          user.name = dbUser.name;
          user.email = dbUser.email;
          user.isAdmin = dbUser.isAdmin || false;
          user.status = dbUser.status;
          user.image = dbUser.profilePicture;
          return true;
        } catch (error) {
          console.error("Google signIn callback error:", error);
          return false;
        }
      }
      return true;
    },
    async jwt({ token, user, trigger }) {
      try {
        if (trigger === "update") {
          await dbConnect();
          const updatedUser = await User.findById(token.id).select("-password");
          if (updatedUser) {
            token.name = updatedUser.name;
            token.email = updatedUser.email;
            token.isAdmin = updatedUser.isAdmin || false;
            token.status = updatedUser.status;
            token.image = updatedUser.profilePicture;
          }
        }
        if (user) {
          token.id = user.id;
          token.email = user.email;
          token.name = user.name;
          token.isAdmin = user.isAdmin || false;
          token.status = user.status;
          token.image = user.image || token.image;
          token.loginTime = Date.now();
        }
        if (token.isAdmin && token.loginTime) {
          const tokenAge = Date.now() - token.loginTime;
          const maxAge = 24 * 60 * 60 * 1000;
          if (tokenAge > maxAge) {
            return null;
          }
        }
        return token;
      } catch (error) {
        console.error("JWT callback error:", error);
        return null;
      }
    },
    async session({ session, token }) {
      try {
        if (!token?.id) {
          return {};
        }
        session.user.id = token.id;
        session.user.email = token.email;
        session.user.name = token.name;
        session.user.isAdmin = token.isAdmin || false;
        session.user.status = token.status;
        session.user.image = token.image || "/images/default-avatar.png";
        session.user.loginTime = token.loginTime;
        return session;
      } catch (error) {
        console.error("Session callback error:", error);
        return {};
      }
    },
  },
  events: {
    async signOut() {},
    async signIn() {},
  },
  session: {
    strategy: "jwt",
    maxAge: SESSION_TIMEOUT,
    updateAge: 60 * 60,
  },
  cookies: {
    sessionToken: {
      name:
        process.env.NODE_ENV === "production"
          ? "__Secure-next-auth.session-token"
          : "next-auth.session-token",
      options: {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        secure: process.env.NODE_ENV === "production",
      },
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
    signOut: "/login",
  },
  secret: process.env.NEXTAUTH_SECRET,
  debug: false,
  logger: {
    error(code, metadata) {
      const isDecryptionFailed =
        code === "JWT_SESSION_ERROR" &&
        (metadata?.message?.includes("decryption operation failed") ||
          metadata?.error?.message?.includes("decryption operation failed") ||
          String(metadata).includes("decryption operation failed") ||
          (metadata &&
            Object.values(metadata).some((val) =>
              String(val).includes("decryption operation failed")
            )));

      if (isDecryptionFailed) {
        console.warn(
          "⚠️ NextAuth session decryption failed. This is common if your NEXTAUTH_SECRET changed or you have stale cookies. Clear your browser cookies for localhost:3000 to fix."
        );
        return;
      }
      console.error(code, metadata);
    },
  },
};
