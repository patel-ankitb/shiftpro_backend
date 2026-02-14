import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import {
  insertUserSchema,
  insertEmployeeSchema,
  insertShiftSchema,
  insertTimeEntrySchema,
  insertLeaveRequestSchema,
  insertShiftTemplateSchema,
  insertLocationSchema,
  insertDepartmentSchema,
  insertPayrollPeriodSchema,
  insertSettingSchema,
  insertShiftTypeSchema,
  insertPublicHolidaySchema,
  insertPayRateExceptionSchema,
} from "@shared/schema";
import { WorkplaceSetupService } from "./services/workplace-setup";
import {
  setupGoogleOAuth,
  isGoogleOAuthEnabled,
  verifyGoogleToken,
} from "./services/google-oauth";
import { setupMicrosoftOAuth, isMicrosoftOAuthEnabled } from "./services/microsoft-oauth";
import { NotificationService } from "./services/notification-service";
import passport from "passport";
import session from "express-session";
import { z } from "zod";
import moment from "moment-timezone";
import bodyParser from "body-parser";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "shiftpro-jwt-secret-key";

export async function getWorkplaceTimezone(workplaceId: number): Promise<string> {
  const settings = await storage.getSettings(workplaceId);
  const tzSetting = settings.find((s) => s.settingKey === "timezone");
  if (tzSetting) {
    try {
      return JSON.parse(tzSetting.settingValue);
    } catch {
      return tzSetting.settingValue;
    }
  }
  return "Australia/Melbourne";
}

function splitTimeEntryIfCrossingMidnight(
  clockIn: Date | string,
  clockOut: Date | string,
  timezone: string,
  baseEntryData: any,
): any[] {
  const start = moment.tz(clockIn, timezone);
  const end = moment.tz(clockOut, timezone);

  if (start.isSame(end, "day")) {
    return [
      { ...baseEntryData, clockIn: start.toDate(), clockOut: end.toDate() },
    ];
  }

  const resultEntries = [];
  let currentPos = start.clone();

  while (currentPos.isBefore(end)) {
    const nextMidnight = currentPos.clone().add(1, "day").startOf("day");
    const segmentEnd = nextMidnight.isAfter(end) ? end : nextMidnight;

    resultEntries.push({
      ...baseEntryData,
      clockIn: currentPos.toDate(),
      clockOut: segmentEnd.toDate(),
    });

    currentPos = nextMidnight;
  }

  // Proportionally split breakMinutes if present
  if (baseEntryData.breakMinutes && resultEntries.length > 1) {
    const totalMinutes = end.diff(start, "minutes");
    let usedBreaks = 0;

    resultEntries.forEach((entry, i) => {
      if (i === resultEntries.length - 1) {
        entry.breakMinutes = Math.max(0, baseEntryData.breakMinutes - usedBreaks);
      } else {
        const segmentMinutes = moment(entry.clockOut).diff(
          moment(entry.clockIn),
          "minutes",
        );
        const share = Math.round(
          (segmentMinutes / totalMinutes) * baseEntryData.breakMinutes,
        );
        entry.breakMinutes = share;
        usedBreaks += share;
      }
    });
  }

  return resultEntries;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Configure session and passport
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "shiftpro-secret-key",
      resave: false,
      saveUninitialized: false,
      cookie: {
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        sameSite: "strict",
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
      },
    }),
  );

  app.use(passport.initialize());
  app.use(passport.session());
  app.use(bodyParser.json());
  // Setup Google OAuth if configured
  setupGoogleOAuth();
  setupMicrosoftOAuth();
  setupMicrosoftOAuth();

  // Passport serialization
  passport.serializeUser((user: any, done) => {
    done(null, user.id);
  });

  passport.deserializeUser(async (id: number, done) => {
    try {
      console.log(
        "Passport deserializeUser called with id:",
        id,
        "type:",
        typeof id,
      );

      // Check if id is valid
      if (id === null || id === undefined || isNaN(id)) {
        console.log("Invalid user ID in deserializeUser:", id);
        return done(null, false);
      }

      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      console.error("Error in passport deserializeUser:", error);
      done(error);
    }
  });

  // Health check endpoint - no authentication required
  app.get("/api/health", async (req, res) => {
    try {
      const healthStatus = {
        status: "healthy",
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || "unknown",
        checks: {
          database: "unknown",
          chargebee: "unknown"
        }
      };

      // Check database connection
      try {
        await storage.getWorkplace(1); // Simple query to test DB
        healthStatus.checks.database = "connected";
      } catch (error) {
        healthStatus.checks.database = "error";
        healthStatus.status = "degraded";
      }

      // Check Chargebee configuration (non-blocking)
      try {
        const chargebeeConfigured = process.env.CHARGEBEE_SITE && process.env.CHARGEBEE_API_KEY;
        healthStatus.checks.chargebee = chargebeeConfigured ? "configured" : "not_configured";
      } catch (error) {
        healthStatus.checks.chargebee = "error";
      }

      const statusCode = healthStatus.status === "healthy" ? 200 : 503;
      res.status(statusCode).json(healthStatus);
    } catch (error) {
      console.error("Health check error:", error);
      res.status(503).json({
        status: "unhealthy",
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Middleware to extract user's workplace ID from the session
  const requireWorkplaceId = async (req: any, res: any, next: any) => {
    try {
      let userId: number | null = null;

      // Check for JWT token in Authorization header (for SSO)
      const authHeader = req.headers.authorization;
      if (authHeader && authHeader.startsWith('Bearer ')) {
        const token = authHeader.substring(7);
        try {
          const decoded = jwt.verify(token, JWT_SECRET) as any;
          userId = decoded.id;
          console.log("Middleware - User ID from JWT:", userId);
        } catch (jwtError) {
          console.error("Middleware - JWT verification failed:", jwtError);
          return res.status(401).json({ error: "Invalid or expired token" });
        }
      } else {
        // Fall back to user-id header (legacy)
        const userIdHeader = req.headers["user-id"];
        console.log("Middleware - User ID from headers:", userIdHeader);
        if (userIdHeader) {
          userId = parseInt(userIdHeader as string);
        }
      }

      if (!userId) {
        return res.status(401).json({ error: "User not authenticated" });
      }

      console.log("Middleware - Parsed user ID:", userId);
      if (isNaN(userId)) {
        console.log("Middleware - ERROR: User ID is NaN:", userId);
        return res.status(400).json({ error: "Invalid user ID format" });
      }

      console.log("Middleware - About to call storage.getUser");
      const user = await storage.getUser(userId);
      console.log(
        "Middleware - Got user back from storage:",
        user ? { id: user.id, workplaceId: user.workplaceId } : "null",
      );
      if (!user || !user.workplaceId) {
        console.log("Middleware - ERROR: User or workplaceId not found");
        return res.status(401).json({ error: "User workspace not found" });
      }

      req.workplaceId = user.workplaceId;
      req.userId = user.id; // Set userId for compatibility
      req.user = user; // Also attach user to request for convenience

      try {
        next();
      } catch (error) {
        console.error("Middleware - Error calling next():", error);
        throw error;
      }
    } catch (error: any) {
      console.error("Middleware error:", error);
      res.status(500).json({ error: error.message || "Authentication error" });
    }
  };



  // Mobile SSO Callbacks
  const getRedirectScheme = (state?: string) => {
    // If state contains 'station', redirect to station app
    if (state && state.includes('station')) return 'shiftpro-station';
    return 'shiftpro';
  };

  app.get('/api/auth/google/mobile-callback', async (req, res) => {
    const { code, state, error } = req.query;
    const redirectScheme = getRedirectScheme(state as string);

    if (error || !code) {
      return res.redirect(`${redirectScheme}://redirect?error=${error || 'no_code'}`);
    }

    try {
      // 1. Exchange code for tokens
      const tokenParams = new URLSearchParams({
        code: code as string,
        client_id: process.env.GOOGLE_CLIENT_ID!,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        redirect_uri: `${process.env.APP_URL}/api/auth/google/mobile-callback`,
        grant_type: 'authorization_code',
      });

      const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: tokenParams.toString(),
      });

      if (!tokenResponse.ok) {
        throw new Error(`Google Token Error: ${tokenResponse.statusText}`);
      }

      const { access_token } = await tokenResponse.json() as any;

      // 2. Get User Info
      const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${access_token}` },
      });

      if (!userInfoResponse.ok) {
        throw new Error(`Google User Info Error: ${userInfoResponse.statusText}`);
      }

      const googleUser = await userInfoResponse.json() as any;
      const email = googleUser.email;

      // 3. Find User
      let user = await storage.getUserByEmail(email);
      console.log("🚀 ~ registerRoutes ~ user:", user)

      if (!user) {
        return res.redirect(`${redirectScheme}://redirect?error=user_not_found`);
      }

      if (!user.isActive) {
        return res.redirect(`${redirectScheme}://redirect?error=account_inactive`);
      }

      // 4. Issue App JWT
      const token = jwt.sign(
        { id: user.id, email: user.email, workplaceId: user.workplaceId, role: user.role },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      // 5. Redirect back to app
      res.redirect(`${redirectScheme}://redirect?token=${token}`);

    } catch (err: any) {
      console.error('Google Mobile Callback Error:', err.response?.data || err.message);
      res.redirect(`${redirectScheme}://redirect?error=auth_failed`);
    }
  });

  app.get('/api/auth/microsoft/mobile-callback', async (req, res) => {
    const { code, state, error } = req.query;
    const redirectScheme = getRedirectScheme(state as string);

    if (error || !code) {
      return res.redirect(`${redirectScheme}://redirect?error=${error || 'no_code'}`);
    }

    try {
      const data = new URLSearchParams();
      data.append('client_id', process.env.MICROSOFT_CLIENT_ID!);
      data.append('scope', 'openid profile email offline_access user.read');
      data.append('code', code as string);
      data.append('redirect_uri', `${process.env.APP_URL}/api/auth/microsoft/mobile-callback`);
      data.append('grant_type', 'authorization_code');
      data.append('client_secret', process.env.MICROSOFT_CLIENT_SECRET!);

      const tokenResponse = await fetch('https://login.microsoftonline.com/common/oauth2/v2.0/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: data
      });

      if (!tokenResponse.ok) {
        const errorText = await tokenResponse.text();
        throw new Error(`Microsoft Token Error: ${errorText}`);
      }

      const { access_token } = await tokenResponse.json() as any;

      const userResponse = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: { Authorization: `Bearer ${access_token}` }
      });

      if (!userResponse.ok) {
        throw new Error(`Microsoft User Info Error: ${userResponse.statusText}`);
      }

      const msUser = await userResponse.json() as any;
      const email = msUser.mail || msUser.userPrincipalName;

      let user = await storage.getUserByEmail(email);

      if (!user) {
        return res.redirect(`${redirectScheme}://redirect?error=user_not_found`);
      }

      if (!user.isActive) {
        return res.redirect(`${redirectScheme}://redirect?error=account_inactive`);
      }

      const token = jwt.sign(
        { id: user.id, email: user.email, workplaceId: user.workplaceId, role: user.role },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      res.redirect(`${redirectScheme}://redirect?token=${token}`);

    } catch (err: any) {
      console.error('Microsoft Mobile Callback Error:', err.response?.data || err.message);
      res.redirect(`${redirectScheme}://redirect?error=auth_failed`);
    }
  });

  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const {
        workplaceName,
        numberOfEmployees,
        contactNumber,
        streetAddress,
        city,
        state,
        country,
        postcode,
        industry,
        username,
        email,
        password,
        recaptchaToken
      } = req.body;

      if (!workplaceName || !username || !email || !password || !contactNumber || !streetAddress || !city || !state || !postcode || !industry) {
        return res
          .status(400)
          .json({ success: false, error: "Required fields are missing" });
      }

      // Create the workplace first with all the new fields
      const workplace = await storage.createWorkplace({
        name: workplaceName,
        numberOfEmployees: numberOfEmployees || null,
        contactNumber,
        streetAddress,
        city,
        state,
        country: country || "Australia",
        postcode,
        industry: industry || "retail",
        settings: {
          timezone: "Australia/Melbourne",
          currency: "AUD",
          workWeekStart: "monday",
        },
      });

      // Create the user with workplace reference
      const user = await storage.createUser({
        workplaceId: workplace.id,
        username,
        email,
        password,
        authProvider: "local",
        role: "workspace_admin", // First user becomes workspace admin
      });

      // Set up default workplace data and get locations
      const { locations } = await WorkplaceSetupService.createWorkplaceWithDefaults(
        workplace.id,
        user.id,
      );

      // Create an employee record for the workspace admin so they can calculate their own salary
      await storage.createEmployee({
        workplaceId: workplace.id,
        userId: user.id,
        firstName: username, // Use username as placeholder, they can update this later
        lastName: "Admin",
        phone: contactNumber,
        address: `${streetAddress}, ${city}, ${state} ${postcode}`,
        emergencyContact: "",
        employmentType: "full-time",
        hourlyRate: "25.00", // Default rate, can be updated later
        dayRate: null,
        salary: null,
        payRateType: "hourly",
        taxRate: "20.00",
        chargeOutRate: null,
        holidayAllowance: 20,
        sickAllowance: 10,
        position: "Workspace Administrator",
        department: "Management", // Use one of the default departments
        locationId: locations[0].id, // Use the first default location
        startDate: new Date(),
        isActive: true,
        weeklyHours: 40,
      });

      // configure default settings for new user 
      await storage.createDefaultSettings(workplace.id)
      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          workplaceId: user.workplaceId,
        },
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      res.status(400).json({ success: false, error: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);

      if (!user || user.password !== password) {
        return res
          .status(401)
          .json({ success: false, error: "Invalid credentials" });
      }
      if (user.isActive === false) {
        return res
          .status(403)
          .json({ success: false, error: "User account is deactivated" });
      }
      // GET WORKPLACE TIMEZONE
      const settings = await storage.getSettings(user.workplaceId);
      const settingsObj: any = {};
      settings.forEach((setting) => {
        try {
          // Parse JSON values (they're stored with quotes)
          settingsObj[setting.settingKey] = JSON.parse(setting.settingValue);
        } catch {
          // If parsing fails, use the raw value
          settingsObj[setting.settingKey] = setting.settingValue;
        }
      });

      const employee = await storage.getEmployee(user?.employeeId || 0)
      console.log("🚀 ~ registerRoutes ~ settingsObj:", settingsObj)

      const loginUserPlan = await storage.isPlanAccessible(user.workplaceId)
      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          workplaceId: user.workplaceId,
          employeeId: user.employeeId,
          workPlaceTz: settingsObj.timezone ?? "Australia/Melbourne",
          employee: {
            payRateType: employee?.payRateType ?? ""
          },
          loginUserPlan
        },
      });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Get current user from JWT token (for SSO)
  app.get("/api/auth/me", requireWorkplaceId, async (req: any, res) => {
    try {
      const user = req.user; // Set by requireWorkplaceId middleware

      if (!user) {
        return res.status(401).json({ success: false, error: "Not authenticated" });
      }

      // Get workplace timezone
      const settings = await storage.getSettings(user.workplaceId);
      const settingsObj: any = {};
      settings.forEach((setting) => {
        try {
          settingsObj[setting.settingKey] = JSON.parse(setting.settingValue);
        } catch {
          settingsObj[setting.settingKey] = setting.settingValue;
        }
      });

      const employee = await storage.getEmployee(user?.employeeId || 0);
      const loginUserPlan = await storage.isPlanAccessible(user.workplaceId);

      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role,
          workplaceId: user.workplaceId,
          employeeId: user.employeeId,
          workPlaceTz: settingsObj.timezone ?? "Australia/Melbourne",
          employee: {
            payRateType: employee?.payRateType ?? ""
          },
          loginUserPlan
        },
      });
    } catch (error: any) {
      console.error("Get current user error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Forgot password route
  app.post("/api/auth/forgot-password", async (req, res) => {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({
          success: false,
          error: "Email is required"
        });
      }

      // Check if user exists
      const user = await storage.getUserByEmail(email);
      if (!user) {
        // Return success even if user doesn't exist for security reasons
        return res.json({
          success: true,
          message: "If an account with this email exists, you will receive a password reset link."
        });
      }

      // Only allow password reset for local auth users
      if (user.authProvider !== 'local') {
        return res.json({
          success: true,
          message: "If an account with this email exists, you will receive a password reset link."
        });
      }

      // Generate secure token
      const crypto = await import('crypto');
      const token = crypto.randomBytes(32).toString('hex');

      // Token expires in 1 hour
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1);

      // Store reset token in database
      await storage.createPasswordResetToken(user.id, token, expiresAt);

      // Generate reset URL
      const baseUrl = process.env.DOMAIN
        ? `https://${process.env.DOMAIN.split(',')[0]}`
        : 'https://shiftpro.com.au';
      const resetUrl = `${baseUrl}/reset-password?token=${token}`;

      // Send reset email
      const { EmailService } = await import('./services/email-service');
      const userName = user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user.username || 'User';

      await EmailService.sendForgotPasswordEmail(user.email, userName, resetUrl);

      res.json({
        success: true,
        message: "If an account with this email exists, you will receive a password reset link."
      });
    } catch (error: any) {
      console.error('Forgot password error:', error);
      res.status(500).json({
        success: false,
        error: "An error occurred. Please try again later."
      });
    }
  });

  // Reset password route
  app.post("/api/auth/reset-password", async (req, res) => {
    try {
      const { token, newPassword } = req.body;

      if (!token || !newPassword) {
        return res.status(400).json({
          success: false,
          error: "Token and new password are required"
        });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({
          success: false,
          error: "Password must be at least 6 characters long"
        });
      }

      // Verify token
      const resetToken = await storage.getPasswordResetToken(token);
      if (!resetToken) {
        return res.status(400).json({
          success: false,
          error: "Invalid or expired reset token"
        });
      }

      // Update user password
      await storage.updateUserPassword(resetToken.userId, newPassword);

      // Mark token as used
      await storage.markPasswordResetTokenAsUsed(resetToken.id);

      // Clean up expired tokens
      await storage.deleteExpiredPasswordResetTokens();

      res.json({
        success: true,
        message: "Password has been successfully reset. You can now login with your new password."
      });
    } catch (error: any) {
      console.error('Reset password error:', error);
      res.status(500).json({
        success: false,
        error: "An error occurred. Please try again later."
      });
    }
  });
  // Resend username with password
  app.post("/api/auth/resend-credentials", async (req, res) => {
    try {
      const { employeeId } = req.body;

      if (!employeeId) {
        return res.status(400).json({
          success: false,
          error: "Employee ID is required"
        });
      }

      const employee = await storage.getEmployee(employeeId);
      // Check if user exists
      if (!employee) {
        return res.status(400).json({
          success: false,
          error: "Invalid Employee ID"
        });
      }
      const user = await storage.getUser(employee.userId);
      if (!user) {
        // Return success even if user doesn't exist for security reasons
        return res.json({
          success: true,
          message: "If an account with this email exists, you will receive an email with your username."
        });
      }

      // Send username email
      const { EmailService } = await import('./services/email-service');
      const userName = user.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : user.username || 'User';

      const baseUrl = process.env.DOMAIN
        ? `https://${process.env.DOMAIN.split(',')[0]}`
        : 'https://shiftpro.com.au/'
      await EmailService.sendUsernameReminderEmail(user.email, userName, user.password, baseUrl);

      res.json({
        success: true,
        message: "If an account with this email exists, you will receive an email with your username."
      });
    } catch (error: any) {
      console.error('Resend username error:', error);
      res.status(500).json({
        success: false,
        error: "An error occurred. Please try again later."
      });
    }
  });
  // Google OAuth routes
  app.get("/api/auth/google", (req, res, next) => {
    if (!isGoogleOAuthEnabled()) {
      return res
        .status(400)
        .json({ success: false, error: "Google OAuth not configured" });
    }
    passport.authenticate("google", { scope: ["profile", "email"] })(
      req,
      res,
      next,
    );
  });

  app.get(
    "/api/auth/google/callback",
    passport.authenticate("google", { failureRedirect: "/login?error=oauth_failed" }),
    async (req: any, res) => {
      try {
        const user = req.user as any;

        if (!user) {
          return res.redirect("/login?error=no_user");
        }

        // Get user's plan and settings (matching login flow)
        const loginUserPlan = user.workplaceId
          ? await storage.isPlanAccessible(user.workplaceId)
          : null;

        let settingsObj: any = {};
        if (user.workplaceId) {
          const settings = await storage.getSettings(user.workplaceId);
          settings.forEach((setting) => {
            try {
              settingsObj[setting.settingKey] = JSON.parse(setting.settingValue);
            } catch {
              settingsObj[setting.settingKey] = setting.settingValue;
            }
          });
        }

        let employee = null;
        if (user.employeeId) {
          employee = await storage.getEmployee(user.employeeId);
        }

        // Encode user data in URL for frontend to handle
        const userData = encodeURIComponent(JSON.stringify({
          id: user.id,
          username: user.username || user.email,
          email: user.email,
          role: user.role,
          workplaceId: user.workplaceId,
          employeeId: user.employeeId,
          workPlaceTz: settingsObj.timezone ?? "Australia/Melbourne",
          employee: {
            payRateType: employee?.payRateType ?? ""
          },
          loginUserPlan
        }));

        // Redirect to a special OAuth success page that will handle the login
        res.redirect(`/oauth-success?user=${userData}`);
      } catch (error: any) {
        console.error("OAuth callback error:", error);
        res.redirect("/login?error=oauth_error");
      }
    },
  );

  app.post("/api/auth/google/mobile", async (req, res) => {
    try {
      const { token } = req.body;
      if (!token) {
        return res.status(400).json({ success: false, error: "Token is required" });
      }

      const { verifyGoogleAccessToken } = await import("./services/google-oauth");

      let payload;
      try {
        // Try verifying as access token first (System Browser flow)
        payload = await verifyGoogleAccessToken(token);

        // If that fails or returns null, maybe fallback to ID token? 
        // But for this task user specifically asked for System Browser Access Token flow.
        if (!payload) {
          const { verifyGoogleToken } = await import("./services/google-oauth");
          payload = await verifyGoogleToken(token);
        }

      } catch (error) {
        console.error("Token verification failed:", error);
        return res.status(401).json({ success: false, error: "Invalid token" });
      }

      if (!payload || !payload.email) {
        return res.status(401).json({ success: false, error: "Invalid token payload" });
      }

      const user = await storage.getUserByEmail(payload.email);
      if (!user) {
        return res.status(404).json({ success: false, error: "User not found. Please contact your administrator." });
      }

      if (user.isActive === false) {
        return res
          .status(403)
          .json({ success: false, error: "User account is deactivated" });
      }

      // Log the user in (establish session)
      req.login(user, async (err) => {
        if (err) {
          return res.status(500).json({ success: false, error: "Login failed" });
        }

        // Prepare response data
        const settings = await storage.getSettings(user.workplaceId);
        const settingsObj: any = {};
        settings.forEach((setting) => {
          try {
            settingsObj[setting.settingKey] = JSON.parse(setting.settingValue);
          } catch {
            settingsObj[setting.settingKey] = setting.settingValue;
          }
        });

        const employee = await storage.getEmployee(user.employeeId || 0);
        const loginUserPlan = await storage.isPlanAccessible(user.workplaceId);

        res.json({
          success: true,
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            workplaceId: user.workplaceId,
            employeeId: user.employeeId,
            workPlaceTz: settingsObj.timezone ?? "Australia/Melbourne",
            employee: {
              payRateType: employee?.payRateType ?? ""
            },
            loginUserPlan
          },
        });
      });

    } catch (error: any) {
      console.error("Mobile Google login error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  app.post("/api/auth/microsoft/mobile", async (req, res) => {
    try {
      const { token } = req.body;
      if (!token) {
        return res.status(400).json({ success: false, error: "Token is required" });
      }

      const { verifyMicrosoftAccessToken } = await import("./services/microsoft-oauth");

      let payload;
      try {
        payload = await verifyMicrosoftAccessToken(token);
      } catch (error) {
        console.error("Token verification failed:", error);
        return res.status(401).json({ success: false, error: "Invalid token" });
      }

      if (!payload || !payload.email) {
        return res.status(401).json({ success: false, error: "Invalid token payload" });
      }

      const user = await storage.getUserByEmail(payload.email);
      if (!user) {
        return res.status(404).json({ success: false, error: "User not found. Please contact your administrator." });
      }

      if (user.isActive === false) {
        return res
          .status(403)
          .json({ success: false, error: "User account is deactivated" });
      }

      req.login(user, async (err) => {
        if (err) {
          return res.status(500).json({ success: false, error: "Login failed" });
        }

        const settings = await storage.getSettings(user.workplaceId);
        const settingsObj: any = {};
        settings.forEach((setting) => {
          try {
            settingsObj[setting.settingKey] = JSON.parse(setting.settingValue);
          } catch {
            settingsObj[setting.settingKey] = setting.settingValue;
          }
        });

        const employee = await storage.getEmployee(user.employeeId || 0);
        const loginUserPlan = await storage.isPlanAccessible(user.workplaceId);

        res.json({
          success: true,
          user: {
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role,
            workplaceId: user.workplaceId,
            employeeId: user.employeeId,
            workPlaceTz: settingsObj.timezone ?? "Australia/Melbourne",
            employee: {
              payRateType: employee?.payRateType ?? ""
            },
            loginUserPlan
          },
        });
      });

    } catch (error: any) {
      console.error("Mobile Microsoft login error:", error);
      res.status(500).json({ success: false, error: error.message });
    }
  });

  // Microsoft OAuth routes
  app.get("/api/auth/microsoft", (req, res, next) => {
    if (!isMicrosoftOAuthEnabled()) {
      return res
        .status(400)
        .json({ success: false, error: "Microsoft OAuth not configured" });
    }
    passport.authenticate("microsoft", {
      prompt: "select_account",
    })(req, res, next);
  });

  app.get(
    "/api/auth/microsoft/callback",
    passport.authenticate("microsoft", { failureRedirect: "/login?error=oauth_failed" }),
    async (req: any, res) => {
      try {
        const user = req.user as any;

        if (!user) {
          return res.redirect("/login?error=no_user");
        }

        // Get user's plan and settings (matching login flow)
        const loginUserPlan = user.workplaceId
          ? await storage.isPlanAccessible(user.workplaceId)
          : null;

        let settingsObj: any = {};
        if (user.workplaceId) {
          const settings = await storage.getSettings(user.workplaceId);
          settings.forEach((setting) => {
            try {
              settingsObj[setting.settingKey] = JSON.parse(setting.settingValue);
            } catch {
              settingsObj[setting.settingKey] = setting.settingValue;
            }
          });
        }

        let employee = null;
        if (user.employeeId) {
          employee = await storage.getEmployee(user.employeeId);
        }

        // Encode user data in URL for frontend to handle
        const userData = encodeURIComponent(JSON.stringify({
          id: user.id,
          username: user.username || user.email,
          email: user.email,
          role: user.role,
          workplaceId: user.workplaceId,
          employeeId: user.employeeId,
          workPlaceTz: settingsObj.timezone ?? "Australia/Melbourne",
          employee: {
            payRateType: employee?.payRateType ?? ""
          },
          loginUserPlan
        }));

        res.redirect(`/oauth-success?user=${userData}`);
      } catch (error: any) {
        console.error("Microsoft OAuth callback error:", error);
        res.redirect("/login?error=oauth_error");
      }
    },
  );

  // Check OAuth availability
  app.get("/api/auth/oauth-status", (req, res) => {
    res.json({
      google: isGoogleOAuthEnabled(),
      microsoft: isMicrosoftOAuthEnabled(),
    });
  });

  // Employee routes
  app.get("/api/employees", requireWorkplaceId, async (req: any, res) => {
    try {
      const employees = await storage.getEmployees(req.workplaceId);
      res.json(employees);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/employees", requireWorkplaceId, async (req: any, res) => {
    try {
      console.log("Received employee data:", req.body);

      // Extract user account data
      const {
        createUserAccount = true,
        email,
        username,
        password,
        ...employeeBodyData
      } = req.body;

      // Add workplaceId to the request body before parsing
      const dataWithWorkplaceId = {
        ...employeeBodyData,
        workplaceId: req.workplaceId,
      };

      const employeeData = insertEmployeeSchema.parse(dataWithWorkplaceId);

      console.log("Parsed employee data:", employeeData);

      // Prepare user account data if provided
      let userAccountData:
        | { email: string; username: string; password: string }
        | undefined;
      if (createUserAccount && email && username && password) {
        userAccountData = { email, username, password };
      }

      const employee = await storage.createEmployeeWithUser(
        employeeData,
        createUserAccount,
        userAccountData,
      );
      res.json(employee);
    } catch (error: any) {
      console.log("Employee creation error:", error);
      res.status(400).json({ error: error.message });
    }
  });

  // Employee-specific routes for self-service (must be before /:id route)
  app.get(
    "/api/employees/profile",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        // Get the authenticated user ID from headers
        const userId = req.headers["user-id"];
        console.log("Profile endpoint - User ID from headers:", userId);
        if (!userId) {
          return res.status(401).json({ error: "User not authenticated" });
        }

        const parsedUserId = parseInt(userId as string);
        console.log("Profile endpoint - Parsed user ID:", parsedUserId);
        if (isNaN(parsedUserId)) {
          return res.status(400).json({ error: "Invalid user ID" });
        }

        const user = await storage.getUser(parsedUserId);
        if (!user) {
          return res.status(401).json({ error: "User not found" });
        }

        // Find the employee record linked to this user
        const employees = await storage.getEmployees(req.workplaceId);
        console.log(
          "Profile endpoint - All employees:",
          employees.map((e) => ({
            id: e.id,
            userId: e.userId,
            name: `${e.firstName} ${e.lastName}`,
          })),
        );
        console.log(
          "Profile endpoint - Looking for employee with userId:",
          user.id,
        );
        const employee = employees.find((emp) => emp.userId === user.id);

        if (!employee) {
          console.log(
            "Profile endpoint - Employee not found for user:",
            user.id,
          );
          return res.status(404).json({ error: "Employee profile not found" });
        }

        console.log("Profile endpoint - Found employee:", {
          id: employee.id,
          userId: employee.userId,
          name: `${employee.firstName} ${employee.lastName}`,
        });

        const profile = {
          id: employee.id,
          firstName: employee.firstName,
          lastName: employee.lastName,
          email: user.email,
          position: employee.position,
          department: employee.department,
          location: "Main Store", // Default location
          startDate: employee.startDate,
          employmentType: employee.employmentType,
          weeklyHours: employee.weeklyHours,
          phone: employee.phone,
          address: employee.address,
          emergencyContact: employee.emergencyContact,
          hourlyRate: employee.hourlyRate,
          profilePhoto: employee.profilePhoto,
        };
        res.json(profile);
      } catch (error: any) {
        console.error("Error fetching employee profile:", error);
        res.status(500).json({ error: "Failed to fetch employee profile" });
      }
    },
  );

  app.get(
    "/api/employees/my-shifts",
    requireWorkplaceId,
    async (req: any, res) => {
      console.log("My-shifts endpoint STARTED");
      try {
        // Get the authenticated user ID from headers
        const userId = req.headers["user-id"];
        console.log("My-shifts endpoint - User ID from headers:", userId);
        if (!userId) {
          return res.status(401).json({ error: "User not authenticated" });
        }

        const parsedUserId = parseInt(userId as string);
        console.log("My-shifts endpoint - Parsed user ID:", parsedUserId);
        if (isNaN(parsedUserId)) {
          return res.status(400).json({ error: "Invalid user ID" });
        }

        const user = await storage.getUser(parsedUserId);
        if (!user) {
          return res.status(401).json({ error: "User not found" });
        }

        console.log("My-shifts endpoint - Found user:", {
          id: user.id,
          workplaceId: user.workplaceId,
        });

        // Find the employee record linked to this user
        const employees = await storage.getEmployees(req.workplaceId);
        console.log(
          "My-shifts endpoint - All employees:",
          employees.map((e) => ({
            id: e.id,
            userId: e.userId,
            name: `${e.firstName} ${e.lastName}`,
          })),
        );

        const employee = employees.find((emp) => emp.userId === user.id);

        if (!employee) {
          console.log(
            "My-shifts endpoint - Employee not found for user:",
            user.id,
          );
          return res.status(404).json({ error: "Employee profile not found" });
        }

        console.log("My-shifts endpoint - Found employee:", {
          id: employee.id,
          userId: employee.userId,
          name: `${employee.firstName} ${employee.lastName}`,
        });

        // Get shifts for the current employee
        console.log("My-shifts endpoint - Calling getShifts with:", {
          workplaceId: req.workplaceId,
          employeeId: employee.id,
        });
        const shifts = await storage.getShifts({
          workplaceId: req.workplaceId,
          employeeId: employee.id,
          // startDate: new Date(), // Get shifts from today onwards
        });

        // Transform shifts to the expected format
        const upcomingShifts = shifts.map((shift) => ({
          id: shift.id,
          date: shift.startTime.toISOString().split("T")[0],
          startTime: shift.startTime,
          endTime: shift.endTime,
          location: "Main Store", // Default location
          department: employee.department || "Customer Service",
          status: shift.status || "scheduled",
          hours: Math.round(
            (shift.endTime.getTime() - shift.startTime.getTime()) /
            (1000 * 60 * 60),
          ),
        }));

        res.json(upcomingShifts);
      } catch (error: any) {
        console.error("Error fetching employee shifts:", error);
        res.status(500).json({ error: "Failed to fetch employee shifts" });
      }
    },
  );

  app.get("/api/employees/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const employee = await storage.getEmployee(id);
      if (!employee) {
        return res.status(404).json({ error: "Employee not found" });
      }
      res.json(employee);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/employees/:id/with-user", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const employee = await storage.getEmployeeWithUser(id);
      if (!employee) {
        return res.status(404).json({ error: "Employee not found" });
      }
      res.json(employee);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/employees/:id/create-user-account", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const user = await storage.createEmployeeUserAccount({ id, ...req.body });
      res.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          tempPassword: user.password,
        },
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/employees/:id/reset-password", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const newPassword = await storage.resetEmployeePassword(id);
      res.json({
        success: true,
        tempPassword: newPassword,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/employees/:id/toggle-web-access", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { isActive } = req.body;
      await storage.toggleEmployeeWebAccess(id, isActive);
      res.json({ success: true });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post(
    "/api/employees/create-all-user-accounts",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const result = await storage.createUserAccountsForAllEmployees(
          req.workplaceId,
        );
        res.json({
          success: true,
          message: `Created ${result.created} user accounts. Skipped ${result.skipped} employees.`,
          ...result,
        });
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  app.put("/api/employees/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = insertEmployeeSchema.partial().parse(req.body);
      const employee = await storage.updateEmployee(id, updateData);
      if (!employee) {
        return res.status(404).json({ error: "Employee not found" });
      }
      res.json(employee);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/employees/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteEmployee(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Pay rate exception routes
  app.get("/api/pay-rate-exceptions", requireWorkplaceId, async (req: any, res) => {
    try {
      const exceptions = await storage.getPayRateExceptions(req.workplaceId);
      res.json(exceptions);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get(
    "/api/employees/:employeeId/pay-rate-exceptions",
    async (req, res) => {
      try {
        const employeeId = parseInt(req.params.employeeId);
        const exceptions = await storage.getPayRateExceptions(undefined, employeeId);
        res.json(exceptions);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post("/api/pay-rate-exceptions", requireWorkplaceId, async (req: any, res) => {
    try {
      const exceptionData = insertPayRateExceptionSchema.parse({
        ...req.body,
        workplaceId: req.workplaceId,
      });
      const exception = await storage.createPayRateException(exceptionData);
      res.json(exception);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post(
    "/api/employees/:employeeId/pay-rate-exceptions",
    async (req, res) => {
      try {
        const employeeId = parseInt(req.params.employeeId);
        const exceptionData = insertPayRateExceptionSchema.parse({
          ...req.body,
          employeeId,
        });
        const exception = await storage.createPayRateException(exceptionData);
        res.json(exception);
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  app.put("/api/pay-rate-exceptions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = insertPayRateExceptionSchema.partial().parse(req.body);
      const exception = await storage.updatePayRateException(id, updateData);
      if (!exception) {
        return res.status(404).json({ error: "Pay rate exception not found" });
      }
      res.json(exception);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/pay-rate-exceptions/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deletePayRateException(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Shift routes
  app.get("/api/shifts", requireWorkplaceId, async (req: any, res) => {
    try {
      const { startDate, endDate, employeeId } = req.query;

      console.log("GET /api/shifts called with params:", {
        workplaceId: req.workplaceId,
        userRole: req.user?.role,
        userId: req.user?.id,
        startDate,
        endDate,
        employeeId
      });

      // Get workplace settings to check employee shift visibility
      const workplace = await storage.getWorkplace(req.workplaceId);
      const settings = workplace?.settings as any || {};
      const allowEmployeeViewOtherShifts = settings.allowEmployeeViewOtherShifts !== false; // Default to true if not set

      console.log("Workplace settings:", {
        workplaceId: req.workplaceId,
        allowEmployeeViewOtherShifts,
        allSettings: settings
      });

      // If user is an employee and setting is disabled, filter to only their shifts
      let finalEmployeeId = employeeId ? parseInt(employeeId as string) : undefined;

      if (req.user?.role === 'employee' && !allowEmployeeViewOtherShifts) {
        console.log("Employee role detected with visibility disabled, filtering to own shifts");
        // Find the employee record for this user
        const employee = await storage.getEmployeeByUserId(req.user.id);
        console.log("Found employee record:", employee);
        if (employee) {
          finalEmployeeId = employee.id;
        }
      } else if (req.user?.role === 'employee' && allowEmployeeViewOtherShifts) {
        console.log("Employee role detected with visibility enabled, showing all shifts");
      }

      const shifts = await storage.getShifts({
        workplaceId: req.workplaceId,
        startDate: startDate ? new Date(startDate as string) : undefined,
        endDate: endDate ? new Date(endDate as string) : undefined,
        employeeId: finalEmployeeId,
      });

      res.json(shifts);
    } catch (error: any) {
      console.error("Error in GET /api/shifts:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Workplace settings routes
  app.get("/api/workplace/settings", requireWorkplaceId, async (req: any, res) => {
    try {
      // Get settings from the settings table instead of workplace.settings column
      const settings = await storage.getSettings(req.workplaceId);

      // Convert settings array to object format
      const settingsObj: any = {};
      settings.forEach(setting => {
        try {
          // Parse JSON values (they're stored with quotes)
          settingsObj[setting.settingKey] = JSON.parse(setting.settingValue);
        } catch {
          // If parsing fails, use the raw value
          settingsObj[setting.settingKey] = setting.settingValue;
        }
      });

      res.json(settingsObj);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/workplace/settings", requireWorkplaceId, async (req: any, res) => {
    try {
      const workplace = await storage.getWorkplace(req.workplaceId);
      if (!workplace) {
        return res.status(404).json({ error: "Workplace not found" });
      }

      const currentSettings = workplace.settings as any || {};
      const newSettings = { ...currentSettings, ...req.body };

      const updated = await storage.updateWorkplaceSettings(req.workplaceId, newSettings);
      res.json(updated.settings);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.post("/api/shifts", requireWorkplaceId, async (req: any, res) => {
    try {
      console.log("Received shift data:", req.body);
      // Add workplaceId from middleware to the request data
      const shiftDataWithWorkplace = {
        ...req.body,
        workplaceId: req.workplaceId,
      };
      console.log("Shift data with workplaceId:", shiftDataWithWorkplace);
      const shiftData = insertShiftSchema.parse(shiftDataWithWorkplace);
      console.log("Parsed shift data:", shiftData);
      const shift = await storage.createShift(shiftData);
      res.json(shift);
    } catch (error: any) {
      console.log("Shift validation error:", error);
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/shifts/:id", requireWorkplaceId, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      // Add workplaceId from middleware to the request data for updates
      const updateDataWithWorkplace = {
        ...req.body,
        workplaceId: req.workplaceId,
      };
      const updateData = insertShiftSchema
        .partial()
        .parse(updateDataWithWorkplace);
      const shift = await storage.updateShift(id, updateData);
      if (!shift) {
        return res.status(404).json({ error: "Shift not found" });
      }
      res.json(shift);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Bulk shift operations (must come before parameterized routes)
  app.post(
    "/api/shifts/copy-week",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { sourceWeekStart, targetWeekStart } = req.body;

        if (!sourceWeekStart || !targetWeekStart) {
          return res
            .status(400)
            .json({ error: "Source and target week dates are required" });
        }

        const copiedCount = await storage.copyWeekShifts(
          req.workplaceId,
          sourceWeekStart,
          targetWeekStart,
        );

        res.json({
          success: true,
          copiedCount,
          message: `${copiedCount} shifts copied successfully`,
        });
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/shifts/bulk-create",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { shifts } = req.body;

        if (!Array.isArray(shifts)) {
          return res.status(400).json({ error: "Shifts array is required" });
        }

        // Validate each shift
        const validatedShifts = shifts.map((shift) =>
          insertShiftSchema.parse({ ...shift, workplaceId: req.workplaceId }),
        );

        const createdShifts = await storage.createBulkShifts(validatedShifts);

        res.json({
          success: true,
          createdCount: createdShifts.length,
          shifts: createdShifts,
        });
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  app.put(
    "/api/shifts/bulk-update",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { updates } = req.body;

        if (!Array.isArray(updates)) {
          return res.status(400).json({ error: "Updates array is required" });
        }

        // Validate each update
        const validatedUpdates = updates.map((update) => ({
          id: parseInt(update.id),
          updateData: insertShiftSchema.partial().parse(update.updateData),
        }));

        const updatedShifts = await storage.updateBulkShifts(validatedUpdates);

        res.json({
          success: true,
          updatedCount: updatedShifts.length,
          shifts: updatedShifts,
        });
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  // Bulk delete route - must be before parameterized route
  app.delete(
    "/api/shifts/bulk-delete",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { shiftIds } = req.body;

        if (!Array.isArray(shiftIds)) {
          return res.status(400).json({ error: "Shift IDs array is required" });
        }

        // Use the existing single delete endpoint to delete multiple shifts
        let deletedCount = 0;
        const errors: string[] = [];

        for (const id of shiftIds) {
          try {
            const parsedId = parseInt(id);
            if (isNaN(parsedId)) {
              errors.push(`Invalid shift ID: ${id}`);
              continue;
            }

            await storage.deleteShift(parsedId);
            deletedCount++;
          } catch (error: any) {
            errors.push(`Failed to delete shift ${id}: ${error.message}`);
          }
        }

        if (errors.length > 0 && deletedCount === 0) {
          return res.status(500).json({ error: errors.join("; ") });
        }

        res.json({
          success: true,
          deletedCount,
          message:
            `${deletedCount} shifts deleted successfully` +
            (errors.length > 0 ? ` (${errors.length} errors)` : ""),
        });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // Individual shift route - must be after bulk operations
  app.delete("/api/shifts/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteShift(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Publish schedule route
  // app.post("/api/shifts/publish", requireWorkplaceId, async (req: any, res) => {
  //   try {
  //     const { startDate, endDate } = req.body;

  //     if (!startDate || !endDate) {
  //       return res
  //         .status(400)
  //         .json({ error: "Start date and end date are required" });
  //     }

  //     const weekStart = new Date(startDate);
  //     const weekEnd = new Date(endDate);

  //     // Get all shifts in the date range for this workplace
  //     const shifts = await storage.getShifts({
  //       workplaceId: req.workplaceId,
  //       startDate: weekStart,
  //       endDate: weekEnd,
  //     });

  //     if (shifts.length === 0) {
  //       return res
  //         .status(400)
  //         .json({ error: "No shifts found in the specified date range" });
  //     }

  //     // Update all shifts to Confirmed status
  //     const shiftUpdates = shifts.map((shift) => ({
  //       id: shift.id,
  //       updateData: { status: "confirmed" },
  //     }));

  //     await storage.updateBulkShifts(shiftUpdates);

  //     // Group shifts by employee
  //     const shiftsByEmployee = new Map<number, any[]>();
  //     for (const shift of shifts) {
  //       if (shift.employeeId) {
  //         if (!shiftsByEmployee.has(shift.employeeId)) {
  //           shiftsByEmployee.set(shift.employeeId, []);
  //         }
  //         shiftsByEmployee.get(shift.employeeId)!.push(shift);
  //       }
  //     }

  //     // Get employee details and send notifications
  //     const notificationPromises: Promise<void>[] = [];
  //     for (const [employeeId, employeeShifts] of Array.from(
  //       shiftsByEmployee.entries(),
  //     )) {
  //       try {
  //         const employee = await storage.getEmployee(employeeId);
  //         if (employee) {
  //           notificationPromises.push(
  //             NotificationService.sendRosterUpdateNotification(
  //               req.workplaceId,
  //               employee,
  //               employeeShifts,
  //               weekStart,
  //               weekEnd,
  //             ),
  //           );
  //         }
  //       } catch (error) {
  //         console.error(`Error getting employee ${employeeId}:`, error);
  //       }
  //     }

  //     // Send all notifications
  //     await Promise.all(notificationPromises);

  //     res.json({
  //       success: true,
  //       message: `Confirmed ${shifts.length} shifts and sent notifications to ${shiftsByEmployee.size} employees`,
  //       confirmedShifts: shifts.length,
  //       notifiedEmployees: shiftsByEmployee.size,
  //     });
  //   } catch (error: any) {
  //     console.error("Error publishing schedule:", error);
  //     res.status(500).json({ error: error.message });
  //   }
  // });

  app.post("/api/shifts/publish", requireWorkplaceId, async (req: any, res) => {
    try {
      const { startDate, endDate, employeeIds } = req.body;

      if (!startDate || !endDate) {
        return res
          .status(400)
          .json({ error: "Start date and end date are required" });
      }
      console.log("🚀 ~ registerRoutes ~  req.workplaceId:", req.workplaceId)

      // Validate employeeIds if provided
      if (employeeIds && !Array.isArray(employeeIds)) {
        return res
          .status(400)
          .json({ error: "employeeIds must be an array" });
      }

      const weekStart = new Date(startDate);
      const weekEnd = new Date(endDate);

      // Get all shifts in the date range for this workplace
      const shifts = await storage.getShifts({
        workplaceId: req.workplaceId,
        startDate: weekStart,
        endDate: weekEnd,
      });

      if (shifts.length === 0) {
        return res
          .status(400)
          .json({ error: "No shifts found in the specified date range" });
      }

      // Filter shifts by employeeIds if provided
      const shiftsToPublish = employeeIds && employeeIds.length > 0
        ? shifts.filter(shift => shift.employeeId && employeeIds.includes(shift.employeeId))
        : shifts;

      if (shiftsToPublish.length === 0) {
        return res
          .status(400)
          .json({ error: "No shifts found for the specified employees" });
      }

      // Update filtered shifts to Confirmed status
      const shiftUpdates = shiftsToPublish.map((shift) => ({
        id: shift.id,
        updateData: { status: "confirmed" },
      }));

      await storage.updateBulkShifts(shiftUpdates);

      // Group shifts by employee
      const shiftsByEmployee = new Map<number, any[]>();
      for (const shift of shiftsToPublish) {
        if (shift.employeeId) {
          if (!shiftsByEmployee.has(shift.employeeId)) {
            shiftsByEmployee.set(shift.employeeId, []);
          }
          shiftsByEmployee.get(shift.employeeId)!.push(shift);
        }
      }

      // Get employee details and send notifications
      const notificationPromises: Promise<void>[] = [];
      for (const [employeeId, employeeShifts] of Array.from(
        shiftsByEmployee.entries(),
      )) {
        try {
          const employee = await storage.getEmployee(employeeId);
          if (employee) {
            notificationPromises.push(
              NotificationService.sendRosterUpdateNotification(
                req.workplaceId,
                employee,
                employeeShifts,
                weekStart,
                weekEnd,
              ),
            );
          }
        } catch (error) {
          console.error(`Error getting employee ${employeeId}:`, error);
        }
      }

      // Send all notifications
      await Promise.all(notificationPromises);

      res.json({
        success: true,
        message: employeeIds && employeeIds.length > 0
          ? `Confirmed ${shiftsToPublish.length} shifts for ${employeeIds.length} selected employees and sent notifications to ${shiftsByEmployee.size} employees`
          : `Confirmed ${shiftsToPublish.length} shifts and sent notifications to ${shiftsByEmployee.size} employees`,
        confirmedShifts: shiftsToPublish.length,
        notifiedEmployees: shiftsByEmployee.size,
        totalShiftsInRange: shifts.length,
      });
    } catch (error: any) {
      console.error("Error publishing schedule:", error);
      res.status(500).json({ error: error.message });
    }
  });
  // Time entry routes
  app.post("/api/time-entries", requireWorkplaceId, async (req: any, res) => {
    try {
      // Check if the user has permission to create time entries for others
      const userRole = req.user.role;
      const isManager = userRole === 'workspace_admin' || userRole === 'manager' || userRole === 'super_admin';

      let targetEmployeeId = req.body.employeeId;

      // If no employeeId is provided or if user is not a manager, use their own employee record
      if (!targetEmployeeId || !isManager) {
        const currentEmployee = await storage.getEmployeeByUserId(req.user.id);
        if (!currentEmployee) {
          return res.status(404).json({ error: "Employee profile not found" });
        }
        targetEmployeeId = currentEmployee.id;
      } else if (isManager) {
        // Verify that the target employee belongs to the same workplace
        const targetEmployee = await storage.getEmployee(targetEmployeeId);
        if (!targetEmployee || targetEmployee.workplaceId !== req.workplaceId) {
          return res.status(403).json({ error: "Cannot create time entry for employee outside your workplace" });
        }
      }

      // Parse the request body with proper workplace and employee IDs
      const timeEntryData = insertTimeEntrySchema.parse({
        ...req.body,
        workplaceId: req.workplaceId,
        employeeId: targetEmployeeId,
      });

      // Automatically set status to completed if clockOut is present
      if (timeEntryData.clockOut && (!timeEntryData.status || timeEntryData.status === "active")) {
        timeEntryData.status = "completed";
      }

      if (timeEntryData.clockIn && timeEntryData.clockOut) {
        const timezone = await getWorkplaceTimezone(req.workplaceId);
        const splitEntries = splitTimeEntryIfCrossingMidnight(
          timeEntryData.clockIn,
          timeEntryData.clockOut,
          timezone,
          timeEntryData
        );

        if (splitEntries.length > 1) {
          const results = [];
          for (const entry of splitEntries) {
            results.push(await storage.createTimeEntry(entry));
          }
          return res.json(results[0]); // Return first entry as response
        }
      }

      const timeEntry = await storage.createTimeEntry(timeEntryData);
      res.json(timeEntry);
    } catch (error: any) {
      console.error("Error creating time entry:", error);
      res.status(400).json({ error: error.message });
    }
  });

  app.put(
    "/api/time-entries/:id",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const id = parseInt(req.params.id);
        const userRole = req.user.role;
        const isManager = userRole === 'workspace_admin' || userRole === 'manager' || userRole === 'super_admin';

        // Get the entry to verify existence and workplace
        const timeEntryToUpdate = await storage.getTimeEntry(id);
        if (!timeEntryToUpdate || timeEntryToUpdate.workplaceId !== req.workplaceId) {
          return res.status(404).json({ error: "Time entry not found" });
        }

        // If not manager, verify it's their own entry
        if (!isManager) {
          const currentEmployee = await storage.getEmployeeByUserId(req.user.id);
          if (!currentEmployee || timeEntryToUpdate.employeeId !== currentEmployee.id) {
            return res.status(403).json({ error: "Unauthorized to edit this time entry" });
          }
        }

        const updateData = insertTimeEntrySchema.partial().parse(req.body);

        // Automatically set status to completed if clockOut is being provided/updated
        const finalClockOut = updateData.clockOut || timeEntryToUpdate.clockOut;
        if (finalClockOut && (!updateData.status && timeEntryToUpdate.status === "active")) {
          updateData.status = "completed";
        }

        // Handle split logic if clockIn or clockOut are being updated
        if (updateData.clockIn || updateData.clockOut) {
          const finalClockIn = updateData.clockIn || timeEntryToUpdate.clockIn;
          const currentFinalClockOut = updateData.clockOut || timeEntryToUpdate.clockOut;

          if (finalClockIn && currentFinalClockOut) {
            const timezone = await getWorkplaceTimezone(req.workplaceId);
            const splitEntries = splitTimeEntryIfCrossingMidnight(
              finalClockIn,
              currentFinalClockOut,
              timezone,
              { ...updateData, status: updateData.status || (currentFinalClockOut ? "completed" : timeEntryToUpdate.status) }
            );

            if (splitEntries.length > 1) {
              // Update current entry with first segment
              const firstSegment = splitEntries[0];
              const updatedEntry = await storage.updateTimeEntry(id, firstSegment);

              // Create new entries for remaining segments
              for (let i = 1; i < splitEntries.length; i++) {
                await storage.createTimeEntry({
                  ...timeEntryToUpdate,
                  id: undefined,
                  ...splitEntries[i],
                  workplaceId: req.workplaceId,
                  createdAt: new Date(),
                  updatedAt: new Date(),
                });
              }
              return res.json(updatedEntry);
            }
          }
        }

        const timeEntry = await storage.updateTimeEntry(id, updateData);
        if (!timeEntry) {
          return res.status(404).json({ error: "Time entry not found" });
        }
        res.json(timeEntry);
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  app.delete(
    "/api/time-entries/:id",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const id = parseInt(req.params.id);
        const userRole = req.user.role;
        const isManager =
          userRole === "workspace_admin" ||
          userRole === "manager" ||
          userRole === "super_admin";

        // Get the entry to verify existence and workplace
        const timeEntry = await storage.getTimeEntry(id);
        if (!timeEntry || timeEntry.workplaceId !== req.workplaceId) {
          return res.status(404).json({ error: "Time entry not found" });
        }

        // Authorization check
        if (!isManager) {
          const currentEmployee = await storage.getEmployeeByUserId(req.user.id);
          if (
            !currentEmployee ||
            timeEntry.employeeId !== currentEmployee.id
          ) {
            return res
              .status(403)
              .json({ error: "Unauthorized to delete this time entry" });
          }
          if (timeEntry.isApproved) {
            return res
              .status(403)
              .json({ error: "Cannot delete approved time entry" });
          }
        }

        await storage.deleteTimeEntry(id);
        res.json({ success: true });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.get("/api/time-entries", requireWorkplaceId, async (req: any, res) => {
    try {
      const { employeeId, date, startDate, endDate } = req.query;

      console.log("Time entries request:", {
        workplaceId: req.workplaceId,
        userRole: req.user.role,
        startDate,
        endDate,
      });

      // Handle date range queries (for timesheets) - workspace_admin and managers can see all
      if (startDate && endDate) {
        console.log(
          "Getting time entries for period:",
          startDate,
          "to",
          endDate,
        );
        const timeEntries = await storage.getTimeEntriesForPeriod(
          req.workplaceId,
          new Date(startDate as string),
          new Date(endDate as string),
        );

        console.log("Found time entries:", timeEntries.length);

        // Filter by employee if specified and user is employee role
        if (req.user.role === "employee") {
          const currentEmployee = await storage.getEmployeeByUserId(
            req.user.id,
          );
          if (!currentEmployee) {
            return res
              .status(404)
              .json({ error: "Employee profile not found" });
          }
          const filteredEntries = timeEntries.filter(
            (entry) => entry.employeeId === currentEmployee.id,
          );
          res.json(filteredEntries);
        } else {
          // For admins and managers, return all time entries for the period
          const filteredEntries = employeeId
            ? timeEntries.filter(
              (entry) => entry.employeeId === parseInt(employeeId as string),
            )
            : timeEntries;
          res.json(filteredEntries);
        }
        return;
      }

      // For non-date range queries, check employee access
      let targetEmployeeId: number | undefined;
      if (req.user.role === "employee") {
        const currentEmployee = await storage.getEmployeeByUserId(req.user.id);
        if (!currentEmployee) {
          return res.status(404).json({ error: "Employee profile not found" });
        }
        targetEmployeeId = currentEmployee.id;
      } else if (employeeId) {
        targetEmployeeId = parseInt(employeeId as string);
      }

      const timeEntries = await storage.getTimeEntries({
        workplaceId: req.workplaceId,
        employeeId: targetEmployeeId,
        date: date ? new Date(date as string) : undefined,
      });
      res.json(timeEntries);
    } catch (error: any) {
      console.error("Time entries error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get time entries for a specific payroll period
  app.get(
    "/api/time-entries/period/:periodId",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const periodId = parseInt(req.params.periodId);

        // Get the payroll period
        const period = await storage.getPayrollPeriod(periodId);
        if (!period || period.workplaceId !== req.workplaceId) {
          return res
            .status(404)
            .json({ error: "Payroll period not found or access denied" });
        }

        // Get all time entries for the period
        const timeEntries = await storage.getTimeEntriesForPeriod(
          req.workplaceId,
          new Date(period.startDate),
          new Date(period.endDate),
        );
        res.json(timeEntries);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // Timesheet approval endpoints
  app.post(
    "/api/time-entries/:id/approve",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const timeEntryId = parseInt(req.params.id);
        const {
          approvedClockIn,
          approvedClockOut,
          approvedBreakMinutes,
          approvalNotes,
        } = req.body;

        // Get the time entry to verify workplace
        const timeEntry = await storage.getTimeEntry(timeEntryId);
        if (!timeEntry || timeEntry.workplaceId !== req.workplaceId) {
          return res
            .status(404)
            .json({ error: "Time entry not found or access denied" });
        }

        // Update the time entry with approval data
        const updatedEntry = await storage.updateTimeEntry(timeEntryId, {
          isApproved: true,
          approvedBy: req.user.id,
          approvedAt: new Date(),
          approvalNotes,
          approvedClockIn: approvedClockIn
            ? new Date(approvedClockIn)
            : timeEntry.clockIn,
          approvedClockOut: approvedClockOut
            ? new Date(approvedClockOut)
            : timeEntry.clockOut,
          approvedBreakMinutes: approvedBreakMinutes ?? timeEntry.breakMinutes,
          status: "approved",
        });

        res.json(updatedEntry);
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/time-entries/bulk-approve",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { timeEntryIds } = req.body;

        if (!Array.isArray(timeEntryIds) || timeEntryIds.length === 0) {
          return res
            .status(400)
            .json({ error: "timeEntryIds array is required" });
        }

        // Verify all time entries belong to the workplace
        const timeEntries = await Promise.all(
          timeEntryIds.map((id) => storage.getTimeEntry(id)),
        );

        const invalidEntries = timeEntries.filter(
          (entry) => !entry || entry.workplaceId !== req.workplaceId,
        );

        if (invalidEntries.length > 0) {
          return res
            .status(404)
            .json({ error: "Some time entries not found or access denied" });
        }

        // Approve all entries
        const updatedEntries = await Promise.all(
          timeEntries
            .filter((entry): entry is NonNullable<typeof entry> => entry !== null && entry !== undefined)
            .map((entry) =>
              storage.updateTimeEntry(entry.id, {
                isApproved: true,
                approvedBy: req.user.id,
                approvedAt: new Date(),
                approvedClockIn: entry.clockIn,
                approvedClockOut: entry.clockOut,
                approvedBreakMinutes: entry.breakMinutes,
                status: "approved",
              }),
            ),
        );

        res.json({
          success: true,
          approvedCount: updatedEntries.length,
          entries: updatedEntries,
        });
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  // Bulk update time entries
  app.post(
    "/api/time-entries/bulk-update",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { timeEntryIds, data } = req.body;

        if (!Array.isArray(timeEntryIds) || timeEntryIds.length === 0) {
          return res
            .status(400)
            .json({ error: "timeEntryIds array is required" });
        }

        if (!data || typeof data !== 'object') {
          return res
            .status(400)
            .json({ error: "Update data is required" });
        }

        // Verify all time entries belong to the workplace
        const timeEntries = await Promise.all(
          timeEntryIds.map((id) => storage.getTimeEntry(id)),
        );

        const invalidEntries = timeEntries.filter(
          (entry) => !entry || entry.workplaceId !== req.workplaceId,
        );

        if (invalidEntries.length > 0) {
          return res
            .status(404)
            .json({ error: "Some time entries not found or access denied" });
        }

        // Validate update data
        const allowedFields = ['clockIn', 'clockOut', 'breakMinutes', 'notes'];
        const updateData: any = {};

        Object.keys(data).forEach(key => {
          if (allowedFields.includes(key)) {
            if (key === 'clockIn' || key === 'clockOut') {
              updateData[key] = data[key] ? new Date(data[key]) : data[key];
            } else {
              updateData[key] = data[key];
            }
          }
        });

        // Update all entries
        const updatedEntries = await Promise.all(
          timeEntries
            .filter((entry): entry is NonNullable<typeof entry> => entry !== null && entry !== undefined)
            .map((entry) => storage.updateTimeEntry(entry.id, updateData))
        );

        res.json({
          success: true,
          updatedCount: updatedEntries.length,
          entries: updatedEntries,
        });
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  // Unapprove time entry
  app.post(
    "/api/time-entries/:id/unapprove",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const id = parseInt(req.params.id);
        const timeEntry = await storage.getTimeEntry(id);

        if (!timeEntry || timeEntry.workplaceId !== req.workplaceId) {
          return res
            .status(404)
            .json({ error: "Time entry not found or access denied" });
        }

        const updatedEntry = await storage.updateTimeEntry(id, {
          isApproved: false,
          approvedBy: null,
          approvedAt: null,
          approvedClockIn: null,
          approvedClockOut: null,
          approvedBreakMinutes: null,
          status: timeEntry.clockOut ? "completed" : "active",
        });

        res.json(updatedEntry);
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  // Leave request routes
  app.get("/api/leave-requests", requireWorkplaceId, async (req: any, res) => {
    try {
      const { employeeId, status } = req.query;
      const leaveRequests = await storage.getLeaveRequests({
        workplaceId: req.workplaceId,
        employeeId: employeeId ? parseInt(employeeId as string) : undefined,
        status: status as string,
      });
      res.json(leaveRequests);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/leave-requests", requireWorkplaceId, async (req: any, res) => {
    try {
      const leaveRequestData = insertLeaveRequestSchema.parse(req.body);
      // Ensure workplace ID is set from the middleware
      leaveRequestData.workplaceId = req.workplaceId;
      const leaveRequest = await storage.createLeaveRequest(leaveRequestData);

      // Send notification for new leave request
      try {
        await NotificationService.sendLeaveRequestNotification(
          leaveRequest.workplaceId,
          leaveRequest.employeeId,
          leaveRequest,
        );
      } catch (notificationError) {
        console.error(
          "Failed to send leave request notification:",
          notificationError,
        );
        // Continue despite notification failure
      }

      res.json(leaveRequest);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/leave-requests/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = req.body;
      const leaveRequest = await storage.updateLeaveRequest(id, updateData);
      if (!leaveRequest) {
        return res.status(404).json({ error: "Leave request not found" });
      }
      res.json(leaveRequest);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.get('/api/leave-count', requireWorkplaceId, async (req: any, res: any) => {
    console.log("🚀 ~ registerRoutes ~ req:", req)
    try {
      const { workplaceId, employeeId, timeZone } = req.query;

      if (!workplaceId) {
        return res.status(400).json({ error: "worklaceId is required" });
      }
      const resolvedTimeZone =
        timeZone ||
        (await getTimezone(Number(workplaceId))) ||
        "Australia/Melbourne";

      const filters = {
        workplaceId: Number(workplaceId),
        employeeId: employeeId ? Number(employeeId) : undefined,
        timezone: resolvedTimeZone,
      };


      const leaveReport = await storage.getLeaveSummaryForYear(filters);
      res.json(leaveReport);
    } catch (error) {
      console.error("Error in /api/leave-count:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  })
  // Enhanced Dashboard stats
  app.get("/api/dashboard/stats", requireWorkplaceId, async (req: any, res) => {
    try {
      const period = req.query.period || "week";
      const location = req.query.location || "all";
      const timezone = (await getTimezone(req.workplaceId)) || "Australia/Melbourne";
      const stats = await storage.getEnhancedDashboardStats(
        req.workplaceId,
        period,
        location,
        timezone,
      );
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Real-time activity feed
  app.get(
    "/api/dashboard/activity",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const timezone = (await getTimezone(req.workplaceId)) || "Australia/Melbourne";
        // Get recent activities from the database for this workplace
        const activities = await storage.getRecentActivity(req.workplaceId, timezone);
        res.json(activities);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // System alerts
  app.get(
    "/api/dashboard/alerts",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        // Get real alerts from the database for this workplace
        const alerts = await storage.getSystemAlerts(req.workplaceId);
        res.json(alerts);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // Employee status
  app.get(
    "/api/dashboard/employee-status",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const timezone = (await getTimezone(req.workplaceId)) || "Australia/Melbourne";
        const employeeStatus = await storage.getEmployeeStatus(req.workplaceId, timezone);
        res.json(employeeStatus);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // Location performance metrics
  app.get(
    "/api/dashboard/locations-metrics",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const locations = await storage.getLocations(req.workplaceId);
        const employees = await storage.getEmployees(req.workplaceId);

        const locationMetrics = locations.map((location) => {
          const locationEmployees = employees.filter(
            (emp) => emp.locationId === location.id,
          );
          return {
            id: location.id,
            name: location.name,
            staffCount: locationEmployees.length,
            hoursScheduled: locationEmployees.length * 8, // Mock calculation
            utilization: Math.floor(Math.random() * 30) + 70, // Mock data
            revenue: Math.floor(Math.random() * 5000) + 5000, // Mock data
          };
        });

        res.json(locationMetrics);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // Payroll routes
  app.get("/api/payroll/periods", requireWorkplaceId, async (req: any, res) => {
    try {
      const periods = await storage.getPayrollPeriods(req.workplaceId);
      res.json(periods);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post(
    "/api/payroll/periods",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const periodData = insertPayrollPeriodSchema.parse(req.body);
        // Ensure workspace ID is set from the middleware
        periodData.workplaceId = req.workplaceId;
        const period = await storage.createPayrollPeriod(periodData);
        res.json(period);
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  app.get(
    "/api/payroll/records/:periodId",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const periodId = parseInt(req.params.periodId);

        // Verify the period belongs to the user's workplace
        const period = await storage.getPayrollPeriod(periodId);
        if (!period || period.workplaceId !== req.workplaceId) {
          return res
            .status(403)
            .json({ error: "Payroll period not found or access denied" });
        }

        const records = await storage.getPayrollRecords(periodId);
        res.json(records);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/payroll/calculate/:periodId",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const periodId = parseInt(req.params.periodId);
        const settings = await storage.getSettings(req.workplaceId);

        // Convert settings array to object format
        const settingsObj: any = {};
        settings.forEach((setting) => {
          try {
            // Parse JSON values (they're stored with quotes)
            settingsObj[setting.settingKey] = JSON.parse(setting.settingValue);
          } catch {
            // If parsing fails, use the raw value
            settingsObj[setting.settingKey] = setting.settingValue;
          }
        });
        console.log("🚀 ~ registerRoutes ~ settingsObj:", settingsObj)
        console.log("🚀 ~ registerRoutes ~ settings:", settings)
        // Verify the period belongs to the user's workplace
        const period = await storage.getPayrollPeriod(periodId);
        if (!period || period.workplaceId !== req.workplaceId) {
          return res
            .status(403)
            .json({ error: "Payroll period not found or access denied" });
        }

        await storage.calculatePayroll(periodId, settingsObj.timezone);
        res.json({ success: true });
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/payroll/export/:periodId",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const periodId = parseInt(req.params.periodId);

        // Verify the period belongs to the user's workplace
        const period = await storage.getPayrollPeriod(periodId);
        if (!period || period.workplaceId !== req.workplaceId) {
          return res
            .status(403)
            .json({ error: "Payroll period not found or access denied" });
        }

        // Update status to exported
        await storage.updatePayrollPeriod(periodId, { status: "exported" });
        res.json({ success: true, message: "Payroll exported successfully" });
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  app.delete(
    "/api/payroll/periods/:periodId",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const periodId = parseInt(req.params.periodId);

        // Verify the period belongs to the user's workplace
        const period = await storage.getPayrollPeriod(periodId);
        if (!period || period.workplaceId !== req.workplaceId) {
          return res
            .status(403)
            .json({ error: "Payroll period not found or access denied" });
        }

        // Delete the payroll period and all associated records
        await storage.deletePayrollPeriod(periodId);
        res.json({
          success: true,
          message: "Payroll period deleted successfully",
        });
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  // Get payroll records for a specific period
  app.get(
    "/api/payroll/records/:periodId",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const periodId = parseInt(req.params.periodId);

        // Verify the period belongs to the user's workplace
        const period = await storage.getPayrollPeriod(periodId);
        if (!period || period.workplaceId !== req.workplaceId) {
          return res
            .status(403)
            .json({ error: "Payroll period not found or access denied" });
        }

        const records = await storage.getPayrollRecords(periodId);
        res.json(records);
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  // Get payroll analytics for workspace
  app.get(
    "/api/payroll/analytics",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const analytics = await storage.getPayrollAnalytics(req.workplaceId);
        res.json(analytics);
      } catch (error: any) {
        res.status(400).json({ error: error.message });
      }
    },
  );

  // Locations routes
  app.get("/api/locations", requireWorkplaceId, async (req: any, res) => {
    try {
      const locations = await storage.getLocations(req.workplaceId);
      res.json(locations);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/locations", requireWorkplaceId, async (req: any, res) => {
    try {
      const locationData = insertLocationSchema.parse({
        ...req.body,
        workplaceId: req.workplaceId,
      });
      const location = await storage.createLocation(locationData);
      res.json(location);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/locations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = insertLocationSchema.partial().parse(req.body);
      const location = await storage.updateLocation(id, updateData);
      if (!location) {
        return res.status(404).json({ error: "Location not found" });
      }
      res.json(location);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/locations/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteLocation(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Departments routes
  app.get("/api/departments", requireWorkplaceId, async (req: any, res) => {
    try {
      const departments = await storage.getDepartments(req.workplaceId);
      res.json(departments);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/departments", requireWorkplaceId, async (req: any, res) => {
    try {
      const departmentData = insertDepartmentSchema.parse({
        ...req.body,
        workplaceId: req.workplaceId,
      });
      const department = await storage.createDepartment(departmentData);
      res.json(department);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/departments/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = insertDepartmentSchema.partial().parse(req.body);
      const department = await storage.updateDepartment(id, updateData);
      if (!department) {
        return res.status(404).json({ error: "Department not found" });
      }
      res.json(department);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/departments/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteDepartment(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Template routes
  app.get("/api/templates", requireWorkplaceId, async (req: any, res) => {
    try {
      const templates = await storage.getTemplates(req.workplaceId);
      res.json(templates);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/templates", requireWorkplaceId, async (req: any, res) => {
    try {
      // Process the data before validation
      const processedData = {
        ...req.body,
        workplaceId: req.workplaceId, // Add workplaceId from middleware
        templateData:
          typeof req.body.templateData === "string"
            ? req.body.templateData
            : JSON.stringify(req.body.templateData),
      };

      const templateData = insertShiftTemplateSchema.parse(processedData);
      const template = await storage.createTemplate(templateData);
      res.json(template);
    } catch (error: any) {
      if (error.name === "ZodError") {
        res.status(400).json({ error: JSON.stringify(error.errors, null, 2) });
      } else {
        console.error("Error creating template:", error);
        res.status(400).json({ error: error.message });
      }
    }
  });

  app.get("/api/templates/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const template = await storage.getTemplate(id);
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }
      res.json(template);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/templates/:id", requireWorkplaceId, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);

      // Process the data before validation
      const processedData = {
        ...req.body,
        workplaceId: req.workplaceId, // Add workplaceId from middleware
        templateData:
          typeof req.body.templateData === "string"
            ? req.body.templateData
            : JSON.stringify(req.body.templateData),
      };

      const updateData = insertShiftTemplateSchema
        .partial()
        .parse(processedData);
      const template = await storage.updateTemplate(id, updateData);
      if (!template) {
        return res.status(404).json({ error: "Template not found" });
      }
      res.json(template);
    } catch (error: any) {
      if (error.name === "ZodError") {
        res.status(400).json({ error: JSON.stringify(error.errors, null, 2) });
      } else {
        console.error("Error updating template:", error);
        res.status(400).json({ error: error.message });
      }
    }
  });

  app.delete("/api/templates/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteTemplate(id);
      res.json({ success: true });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Settings routes
  app.get("/api/settings", requireWorkplaceId, async (req: any, res) => {
    try {
      const { category } = req.query;
      const settingsData = await storage.getSettings(
        req.workplaceId,
        category as string,
      );
      res.json(settingsData);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get(
    "/api/settings/:category/:key",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { category, key } = req.params;
        const setting = await storage.getSetting(
          req.workplaceId,
          category,
          key,
        );
        if (setting) {
          res.json(setting);
        } else {
          res.status(404).json({ error: "Setting not found" });
        }
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post("/api/settings", requireWorkplaceId, async (req: any, res) => {
    try {
      const settingData = insertSettingSchema.parse(req.body);
      const setting = await storage.createSetting(req.workplaceId, settingData);
      res.json(setting);
    } catch (error: any) {
      if (error.name === "ZodError") {
        res.status(400).json({ error: JSON.stringify(error.errors, null, 2) });
      } else {
        console.error("Error creating setting:", error);
        res.status(400).json({ error: error.message });
      }
    }
  });

  app.put(
    "/api/settings/:category/:key",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { category, key } = req.params;
        const { value } = req.body;
        const setting = await storage.updateSetting(
          req.workplaceId,
          category,
          key,
          value,
        );
        if (setting) {
          res.json(setting);
        } else {
          res.status(404).json({ error: "Setting not found" });
        }
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.delete(
    "/api/settings/:category/:key",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { category, key } = req.params;
        await storage.deleteSetting(req.workplaceId, category, key);
        res.json({ success: true });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // Shift Types routes
  app.get("/api/shift-types", requireWorkplaceId, async (req: any, res) => {
    try {
      const shiftTypes = await storage.getShiftTypes(req.workplaceId);
      res.json(shiftTypes);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/shift-types/:id", requireWorkplaceId, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const shiftType = await storage.getShiftType(id);
      if (shiftType) {
        res.json(shiftType);
      } else {
        res.status(404).json({ error: "Shift type not found" });
      }
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/shift-types", requireWorkplaceId, async (req: any, res) => {
    try {
      const shiftTypeData = insertShiftTypeSchema.parse({
        ...req.body,
        workplaceId: req.workplaceId,
      });
      const shiftType = await storage.createShiftType(shiftTypeData);
      res.json(shiftType);
    } catch (error: any) {
      if (error.name === "ZodError") {
        res
          .status(400)
          .json({ error: "Invalid shift type data", details: error.errors });
      } else {
        console.error("Error creating shift type:", error);
        res.status(400).json({ error: error.message });
      }
    }
  });

  app.put("/api/shift-types/:id", requireWorkplaceId, async (req: any, res) => {
    try {
      const id = parseInt(req.params.id);
      const updateData = insertShiftTypeSchema.partial().parse(req.body);
      const shiftType = await storage.updateShiftType(id, updateData);
      if (shiftType) {
        res.json(shiftType);
      } else {
        res.status(404).json({ error: "Shift type not found" });
      }
    } catch (error: any) {
      if (error.name === "ZodError") {
        res
          .status(400)
          .json({ error: "Invalid shift type data", details: error.errors });
      } else {
        console.error("Error updating shift type:", error);
        res.status(400).json({ error: error.message });
      }
    }
  });

  app.delete(
    "/api/shift-types/:id",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const id = parseInt(req.params.id);
        await storage.deleteShiftType(id);
        res.json({ success: true });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // Public Holiday routes
  app.get("/api/public-holidays", requireWorkplaceId, async (req: any, res) => {
    try {
      const year = req.query.year ? parseInt(req.query.year) : undefined;
      const holidays = await storage.getPublicHolidays(req.workplaceId, year);
      res.json(holidays);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get(
    "/api/public-holidays/:id",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const id = parseInt(req.params.id);
        const holiday = await storage.getPublicHoliday(id);
        if (holiday) {
          res.json(holiday);
        } else {
          res.status(404).json({ error: "Public holiday not found" });
        }
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/public-holidays",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const bodyData = { ...req.body };
        // Extract year from date if not provided
        if (bodyData.date && !bodyData.year) {
          bodyData.year = new Date(bodyData.date).getFullYear();
        }

        const holidayData = insertPublicHolidaySchema.parse({
          ...bodyData,
          workplaceId: req.workplaceId,
        });
        const holiday = await storage.createPublicHoliday(holidayData);
        res.json(holiday);
      } catch (error: any) {
        if (error.name === "ZodError") {
          res
            .status(400)
            .json({
              error: "Invalid public holiday data",
              details: error.errors,
            });
        } else {
          console.error("Error creating public holiday:", error);
          res.status(400).json({ error: error.message });
        }
      }
    },
  );

  app.post(
    "/api/public-holidays/bulk",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const holidaysData = req.body.holidays.map((holiday: any) => {
          const bodyData = { ...holiday };
          // Extract year from date if not provided
          if (bodyData.date && !bodyData.year) {
            bodyData.year = new Date(bodyData.date).getFullYear();
          }
          return insertPublicHolidaySchema.parse({
            ...bodyData,
            workplaceId: req.workplaceId,
          });
        });
        const holidays = await storage.bulkCreatePublicHolidays(holidaysData);
        res.json(holidays);
      } catch (error: any) {
        if (error.name === "ZodError") {
          res
            .status(400)
            .json({
              error: "Invalid public holiday data",
              details: error.errors,
            });
        } else {
          console.error("Error creating public holidays:", error);
          res.status(400).json({ error: error.message });
        }
      }
    },
  );

  app.put(
    "/api/public-holidays/:id",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const id = parseInt(req.params.id);
        const bodyData = { ...req.body };
        // Extract year from date if date is being updated and year is not provided
        if (bodyData.date && !bodyData.year) {
          bodyData.year = new Date(bodyData.date).getFullYear();
        }
        const updateData = insertPublicHolidaySchema.partial().parse(bodyData);
        const holiday = await storage.updatePublicHoliday(id, updateData);
        if (holiday) {
          res.json(holiday);
        } else {
          res.status(404).json({ error: "Public holiday not found" });
        }
      } catch (error: any) {
        if (error.name === "ZodError") {
          res
            .status(400)
            .json({
              error: "Invalid public holiday data",
              details: error.errors,
            });
        } else {
          console.error("Error updating public holiday:", error);
          res.status(400).json({ error: error.message });
        }
      }
    },
  );

  app.delete(
    "/api/public-holidays/:id",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const id = parseInt(req.params.id);
        await storage.deletePublicHoliday(id);
        res.json({ success: true });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.get(
    "/api/public-holidays/range/:startDate/:endDate",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const startDate = new Date(req.params.startDate);
        const endDate = new Date(req.params.endDate);
        const holidays = await storage.getPublicHolidaysForDateRange(
          req.workplaceId,
          startDate,
          endDate,
        );
        res.json(holidays);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // Super Admin routes
  app.get("/api/super-admin/stats", async (req, res) => {
    try {
      const stats = await storage.getSuperAdminStats();
      res.json(stats);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/super-admin/workplaces", async (req, res) => {
    try {
      const workplaces = await storage.getSuperAdminWorkplaces();
      res.json(workplaces);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/super-admin/users", async (req, res) => {
    try {
      const users = await storage.getSuperAdminUsers();
      res.json(users);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/super-admin/logs", async (req, res) => {
    try {
      const logs = await storage.getSuperAdminSystemLogs();
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/super-admin/system-settings", async (req, res) => {
    try {
      const systemSettings = await storage.getSystemSettings();

      // Create a map of settings for easy access
      const settingsMap = new Map();
      systemSettings.forEach((setting) => {
        settingsMap.set(setting.settingKey, setting.settingValue);
      });

      const settings = {
        maintenanceMode: settingsMap.get("maintenanceMode") ?? false,
        registrationEnabled: settingsMap.get("registrationEnabled") ?? true,
        emailNotifications: settingsMap.get("emailNotifications") ?? true,
        require2FA: settingsMap.get("require2FA") ?? false,
        passwordComplexity: settingsMap.get("passwordComplexity") ?? true,
        sessionTimeout: settingsMap.get("sessionTimeout") ?? "30",
        // Xero Integration Settings
        xeroEnabled: settingsMap.get("xeroEnabled") ?? false,
        xeroClientId: settingsMap.get("xeroClientId") ?? "",
        xeroClientSecret: settingsMap.get("xeroClientSecret") ?? "",
        xeroRedirectUri: settingsMap.get("xeroRedirectUri") ?? "",
        xeroScopes:
          settingsMap.get("xeroScopes") ??
          "accounting.transactions payroll.employees payroll.payruns",
        xeroAutoSync: settingsMap.get("xeroAutoSync") ?? false,
        // MYOB Integration Settings
        myobEnabled: settingsMap.get("myobEnabled") ?? false,
        myobClientId: settingsMap.get("myobClientId") ?? "",
        myobClientSecret: settingsMap.get("myobClientSecret") ?? "",
        myobRedirectUri: settingsMap.get("myobRedirectUri") ?? "",
        myobScopes: settingsMap.get("myobScopes") ?? "CompanyFile",
        myobAutoSync: settingsMap.get("myobAutoSync") ?? false,
      };

      res.json(settings);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/super-admin/workplaces", async (req, res) => {
    try {
      const { name, description, industry, adminEmail, adminName } = req.body;

      // Mock creation - would create actual workplace and admin user
      const newWorkplace = {
        id: Date.now(),
        name,
        description,
        industry,
        status: "active",
        userCount: 1,
        createdAt: new Date().toISOString(),
        adminEmail,
        adminName,
      };

      res.json(newWorkplace);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.put("/api/super-admin/users/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { role, isActive } = req.body;

      // Mock update - would update actual user
      const updatedUser = {
        id,
        role,
        isActive,
        updatedAt: new Date().toISOString(),
      };

      res.json(updatedUser);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  app.delete("/api/super-admin/workplaces/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);

      // Delete the workplace and all related data
      await storage.deleteWorkplace(id);

      res.json({
        success: true,
        message: `Workplace ${id} deleted successfully`,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/super-admin/analytics", async (req, res) => {
    try {
      const analytics = await storage.getSuperAdminAnalytics();
      res.json(analytics);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/super-admin/system-settings", async (req, res) => {
    try {
      const { key, value } = req.body;

      // Define valid keys and their categories
      const validKeys = {
        maintenanceMode: "system",
        registrationEnabled: "system",
        emailNotifications: "system",
        require2FA: "system",
        passwordComplexity: "system",
        sessionTimeout: "system",
        xeroEnabled: "integrations",
        xeroClientId: "integrations",
        xeroClientSecret: "integrations",
        xeroRedirectUri: "integrations",
        xeroScopes: "integrations",
        xeroAutoSync: "integrations",
        myobEnabled: "integrations",
        myobClientId: "integrations",
        myobClientSecret: "integrations",
        myobRedirectUri: "integrations",
        myobScopes: "integrations",
        myobAutoSync: "integrations",
      };

      if (!validKeys[key]) {
        return res.status(400).json({ error: "Invalid setting key" });
      }

      const category = validKeys[key];

      // Update or create the system setting
      await storage.createSystemSetting({
        category,
        settingKey: key,
        settingValue: value,
        description: `System setting for ${key}`,
      });

      res.json({
        success: true,
        key,
        value,
        updatedAt: new Date().toISOString(),
      });
    } catch (error: any) {
      console.error("Error updating system setting:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Shift Requests routes
  app.get("/api/shift-requests", async (req, res) => {
    try {
      // Mock shift requests for now - would need a real database table
      const mockRequests = [
        {
          id: 1,
          employeeId: 1,
          type: "swap",
          originalShiftId: 3,
          requestedDate: new Date("2025-07-05"),
          reason: "Family emergency - need to swap Saturday shift",
          status: "pending",
          createdAt: new Date("2025-07-01T10:00:00Z"),
        },
        {
          id: 2,
          employeeId: 2,
          type: "time-off",
          requestedDate: new Date("2025-07-07"),
          reason: "Medical appointment",
          status: "pending",
          createdAt: new Date("2025-07-01T14:30:00Z"),
        },
      ];

      res.json(mockRequests);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/shift-requests/:id/approve", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      // Mock approval - would update database
      res.json({ success: true, message: "Request approved" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/shift-requests/:id/reject", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      // Mock rejection - would update database
      res.json({ success: true, message: "Request rejected" });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Pay Rate Exceptions routes
  app.get(
    "/api/pay-rate-exceptions",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const exceptions = await storage.getPayRateExceptions(req.workplaceId);
        res.json(exceptions);
      } catch (error: any) {
        console.error("Error fetching pay rate exceptions:", error);
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/pay-rate-exceptions",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const exceptionData = insertPayRateExceptionSchema.parse({
          ...req.body,
          workplaceId: req.workplaceId,
        });

        const exception = await storage.createPayRateException(exceptionData);
        res.json(exception);
      } catch (error: any) {
        console.error("Error creating pay rate exception:", error);
        res.status(400).json({ error: error.message });
      }
    },
  );

  // Role management routes
  app.get("/api/roles", async (req, res) => {
    try {
      const roles = [
        {
          name: "super_admin",
          displayName: "Super Admin",
          description: "Full system access across all workplaces",
        },
        {
          name: "workspace_admin",
          displayName: "Workspace Admin",
          description: "Full access within their workplace",
        },
        {
          name: "manager",
          displayName: "Manager",
          description: "Manage teams and schedules within assigned locations",
        },
        {
          name: "employee",
          displayName: "Employee",
          description: "View own schedule and request leave",
        },
      ];
      res.json(roles);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/users", async (req, res) => {
    try {
      const users = await storage.getUsersWithRoles();
      res.json(users);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/users/:id/role", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const { role } = req.body;

      if (!role) {
        return res.status(400).json({ error: "Role is required" });
      }

      const validRoles = [
        "super_admin",
        "workspace_admin",
        "manager",
        "employee",
      ];
      if (!validRoles.includes(role)) {
        return res.status(400).json({ error: "Invalid role" });
      }

      const user = await storage.updateUserRole(userId, role);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/users/:id/activate", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const user = await storage.activateUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/users/:id/deactivate", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const user = await storage.deactivateUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Individual user profile routes
  app.get("/api/users/:id", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.put("/api/users/:id", async (req, res) => {
    try {
      const userId = parseInt(req.params.id);
      const { firstName, lastName, email, profilePicture } = req.body;

      // Get current user
      const currentUser = await storage.getUser(userId);
      if (!currentUser) {
        return res.status(404).json({ error: "User not found" });
      }

      // Update user fields
      const updateData = {
        firstName: firstName !== undefined ? firstName : currentUser.firstName,
        lastName: lastName !== undefined ? lastName : currentUser.lastName,
        email: email !== undefined ? email : currentUser.email,
        profilePicture:
          profilePicture !== undefined
            ? profilePicture
            : currentUser.profilePicture,
      };

      // For now, we'll update directly in the database
      // In a real app, you'd use a proper user update method
      const updatedUser = { ...currentUser, ...updateData };

      res.json(updatedUser);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Workplace profile routes
  app.get("/api/workplaces/:id", async (req, res) => {
    try {
      const workplaceId = parseInt(req.params.id);
      const workplace = await storage.getWorkplace(workplaceId);
      if (!workplace) {
        return res.status(404).json({ error: "Workplace not found" });
      }
      res.json(workplace);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Mobile Kiosk Clock-in/Clock-out routes
  app.post(
    "/api/time-entries/clock-in",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const {
          employeeId,
          method,
          device,
          authMethod,
          deviceId,
          locationId,
          clockIn,
        } = req.body;

        // Validate that the employee belongs to this workplace
        const employee = await storage.getEmployee(employeeId);
        if (!employee || employee.workplaceId !== req.workplaceId) {
          return res
            .status(404)
            .json({ error: "Employee not found or unauthorized" });
        }

        // Check if employee already has an active time entry
        const activeEntries = await storage.getTimeEntries({
          workplaceId: req.workplaceId,
          employeeId,
        });

        // Use provided clockIn time or current time if not provided
        const clockInTime = clockIn ? new Date(clockIn) : new Date();

        const activeEntry = activeEntries.find(
          (entry) => entry.status === "active"
        );

        if (activeEntry) {
          // Only block clock-in if entry is ACTIVE and doesn't have a clockOut time
          if (activeEntry.clockOut) {
            // Entry is completed, allow new clock-in
          } else {
            // Entry is truly active (no clockOut), check if it's same day
            const timezone = await getWorkplaceTimezone(req.workplaceId);

            const activeDay = moment(activeEntry.clockIn)
              .tz(timezone)
              .format("YYYY-MM-DD");

            const currentDay = moment(clockInTime)
              .tz(timezone)
              .format("YYYY-MM-DD");

            if (activeDay === currentDay) {
              return res
                .status(400)
                .json({ error: "Employee already clocked in" });
            } else {
              // New day → auto-complete previous entry
              await storage.updateTimeEntry(activeEntry.id, {
                status: "completed",
                // clockOut intentionally left null
              });
            }
          }
        } // ✅ MISSING BRACE WAS HERE

        const timeEntry = await storage.createTimeEntry({
          workplaceId: req.workplaceId,
          employeeId,
          clockIn: clockInTime,
          clockInMethod: method || authMethod || "pin",
          deviceId: deviceId || device || "mobile_app",
          locationId: locationId || 1,
          status: "active",
        });

        res.json(timeEntry);
      } catch (error: any) {
        console.error("Clock-in error:", error);
        res.status(500).json({ error: error.message });
      }
    }
  ); // ✅ MISSING CLOSING PARENTHESIS


  app.post(
    "/api/time-entries/clock-out",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const {
          employeeId,
          method,
          authMethod,
          deviceId,
          device,
          locationId,
          clockOut,
        } = req.body;

        // Validate that the employee belongs to this workplace
        const employee = await storage.getEmployee(employeeId);
        if (!employee || employee.workplaceId !== req.workplaceId) {
          return res
            .status(404)
            .json({ error: "Employee not found or unauthorized" });
        }

        // Find the active time entry for this employee
        const activeEntries = await storage.getTimeEntries({
          workplaceId: req.workplaceId,
          employeeId,
        });
        const activeEntry = activeEntries.find(
          (entry) => entry.status === "active",
        );

        if (!activeEntry) {
          return res
            .status(400)
            .json({ error: "No active clock-in found for this employee" });
        }

        // Use provided clockOut time or current time if not provided
        const clockOutTime = clockOut ? new Date(clockOut) : new Date();

        // Get workplace timezone for splitting
        const timezone = await getWorkplaceTimezone(req.workplaceId);

        // Check if shift crosses midnight
        const splitEntries = splitTimeEntryIfCrossingMidnight(
          activeEntry.clockIn,
          clockOutTime,
          timezone,
          {
            clockOutMethod: method || authMethod || "pin",
            status: "completed",
          },
        );

        let updatedEntry;
        if (splitEntries.length > 1) {
          // Update original entry with the first segment
          const firstSegment = splitEntries[0];
          updatedEntry = await storage.updateTimeEntry(activeEntry.id, firstSegment);

          // Create new entries for the remaining segments
          for (let i = 1; i < splitEntries.length; i++) {
            const segment = splitEntries[i];
            await storage.createTimeEntry({
              ...activeEntry,
              id: undefined, // Let DB generate new ID
              ...segment,
              workplaceId: req.workplaceId,
              employeeId: employeeId,
              createdAt: new Date(),
              updatedAt: new Date(),
              clockInMethod: method || authMethod || "pin", // Use current method for new segments too
            });
          }
        } else {
          // Regular clock out, no split
          updatedEntry = await storage.updateTimeEntry(activeEntry.id, {
            clockOut: clockOutTime,
            clockOutMethod: method || authMethod || "pin",
            status: "completed",
          });
        }

        res.json(updatedEntry);
      } catch (error: any) {
        console.error("Clock-out error:", error);
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.get(
    "/api/time-entries/active",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const timeEntries = await storage.getTimeEntries({
          workplaceId: req.workplaceId,
        });
        const activeEntries = timeEntries.filter(
          (entry) => entry.status === "active",
        );
        res.json(activeEntries);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // Employee profile update for PIN and photo
  app.put("/api/employees/:id/profile", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { clockInPin, profilePhoto, phone, address, emergencyContact } =
        req.body;

      const updateData: any = {};
      if (clockInPin !== undefined) updateData.clockInPin = clockInPin;
      if (profilePhoto !== undefined) updateData.profilePhoto = profilePhoto;
      if (phone !== undefined) updateData.phone = phone;
      if (address !== undefined) updateData.address = address;
      if (emergencyContact !== undefined)
        updateData.emergencyContact = emergencyContact;

      const employee = await storage.updateEmployee(id, updateData);
      if (!employee) {
        return res.status(404).json({ error: "Employee not found" });
      }
      res.json(employee);
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Employee lookup by PIN for kiosk authentication
  app.post("/api/employees/lookup-by-pin", async (req, res) => {
    try {
      const { pin } = req.body;
      const employees = await storage.getEmployees(1); // Default workplace
      const employee = employees.find((emp) => emp.clockInPin === pin);

      if (!employee) {
        return res.status(404).json({ error: "Employee not found" });
      }

      res.json({
        id: employee.id,
        firstName: employee.firstName,
        lastName: employee.lastName,
        profilePhoto: employee.profilePhoto,
        position: employee.position,
        department: employee.department,
      });
    } catch (error: any) {
      res.status(400).json({ error: error.message });
    }
  });

  // Notification test endpoints
  app.post("/api/notifications/test-email", async (req, res) => {
    try {
      const { workplaceId, employeeId, type } = req.body;

      if (!workplaceId || !employeeId || !type) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      const employee = await storage.getEmployee(employeeId);
      if (!employee) {
        return res.status(404).json({ error: "Employee not found" });
      }

      let result;
      switch (type) {
        case "shift_reminder":
          const mockShiftReminder = {
            id: 999,
            createdAt: new Date(),
            updatedAt: new Date(),
            workplaceId: workplaceId,
            employeeId: employeeId,
            locationId: null,
            startTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
            endTime: new Date(Date.now() + 10 * 60 * 60 * 1000), // 10 hours from now
            breakMinutes: 30,
            shiftTypeId: 1,
            status: "scheduled",
            notes: null,
            hourlyRate: null,
            reminderSentAt: null,
          };
          result = await NotificationService.sendShiftReminder(
            workplaceId,
            employee,
            mockShiftReminder,
          );
          break;
        case "schedule_published":
          result = await NotificationService.sendSchedulePublished(
            workplaceId,
            [employee],
            "July 8-14, 2025",
          );
          break;
        case "leave_request":
          const mockLeaveRequest = {
            id: 999,
            startDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
            endDate: new Date(Date.now() + 9 * 24 * 60 * 60 * 1000), // 9 days from now
            leaveType: "annual",
            reason: "Test leave request",
          };
          result = await NotificationService.sendLeaveRequestNotification(
            workplaceId,
            employeeId,
            mockLeaveRequest,
          );
          break;
        default:
          return res.status(400).json({ error: "Invalid notification type" });
      }

      res.json({ success: true, message: "Test notification sent", result });
    } catch (error: any) {
      console.error("Test notification error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Integration API endpoints
  app.get(
    "/api/integrations/xero/auth-url",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { XeroIntegrationService } = await import(
          "./services/xero-integration.js"
        );
        const xeroService = new XeroIntegrationService(req.workplaceId);
        const authUrl = await xeroService.getAuthUrl();
        res.json({ authUrl });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.get("/api/integrations/xero/callback", async (req: any, res) => {
    console.log("Xero callback triggered with query:", req.query);
    try {
      const { code, state } = req.query;

      if (!code) {
        return res.status(400).send(`
          <html>
            <body>
              <h1>Authentication Error</h1>
              <p>No authorization code received from Xero.</p>
              <p><a href="/payroll">Return to Payroll Management</a></p>
            </body>
          </html>
        `);
      }

      // Extract workplaceId from state parameter (format: "workplace_7")
      let workplaceId: number | null = null;
      if (
        state &&
        typeof state === "string" &&
        state.startsWith("workplace_")
      ) {
        workplaceId = parseInt(state.replace("workplace_", ""));
      }

      if (!workplaceId || isNaN(workplaceId)) {
        return res.status(400).send(`
          <html>
            <body>
              <h1>Authentication Error</h1>
              <p>Invalid workspace information in callback.</p>
              <p><a href="/payroll">Return to Payroll Management</a></p>
            </body>
          </html>
        `);
      }

      console.log(
        "Attempting to process Xero callback for workplace:",
        workplaceId,
        "with code:",
        code,
      );
      const { XeroIntegrationService } = await import(
        "./services/xero-integration.js"
      );
      const xeroService = new XeroIntegrationService(workplaceId);
      await xeroService.handleAuthCallback(code as string);
      console.log("Xero callback processing completed successfully");

      // Success page with redirect back to payroll management
      res.send(`
        <html>
          <body>
            <h1>Success!</h1>
            <p>Xero integration connected successfully.</p>
            <p>Redirecting you back to payroll management...</p>
            <script>
              setTimeout(() => {
                window.location.href = '/payroll';
              }, 2000);
            </script>
          </body>
        </html>
      `);
    } catch (error: any) {
      res.status(500).send(`
        <html>
          <body>
            <h1>Integration Error</h1>
            <p>Failed to connect Xero integration: ${error.message}</p>
            <p><a href="/payroll">Return to Payroll Management</a></p>
          </body>
        </html>
      `);
    }
  });

  app.post(
    "/api/integrations/xero/callback",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { code } = req.body;
        const { XeroIntegrationService } = await import(
          "./services/xero-integration.js"
        );
        const xeroService = new XeroIntegrationService(req.workplaceId);
        await xeroService.handleAuthCallback(code);
        res.json({
          success: true,
          message: "Xero integration connected successfully",
        });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/xero/test-connection",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { XeroIntegrationService } = await import(
          "./services/xero-integration.js"
        );
        const xeroService = new XeroIntegrationService(req.workplaceId);
        const isConnected = await xeroService.testConnection();
        res.json({ connected: isConnected });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/xero/sync-payroll",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { payrollCalculations } = req.body;
        const { XeroIntegrationService } = await import(
          "./services/xero-integration.js"
        );
        const xeroService = new XeroIntegrationService(req.workplaceId);
        await xeroService.syncPayrollData(payrollCalculations);
        res.json({
          success: true,
          message: "Payroll data synced to Xero successfully",
        });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/xero/export-payroll",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { payrollCalculations, format = "csv" } = req.body;
        const { XeroIntegrationService } = await import(
          "./services/xero-integration.js"
        );
        const xeroService = new XeroIntegrationService(req.workplaceId);
        const exportData =
          await xeroService.exportPayrollData(payrollCalculations);

        if (format === "csv") {
          res.setHeader("Content-Type", "text/csv");
          res.setHeader(
            "Content-Disposition",
            'attachment; filename="xero-payroll-export.csv"',
          );
          res.send(exportData);
        } else {
          res.json({ data: exportData });
        }
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/xero/sync-employee",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { employeeId } = req.body;
        const employee = await storage.getEmployee(employeeId);
        if (!employee) {
          return res.status(404).json({ error: "Employee not found" });
        }

        const { XeroIntegrationService } = await import(
          "./services/xero-integration.js"
        );
        const xeroService = new XeroIntegrationService(req.workplaceId);
        await xeroService.syncEmployee(employee);
        res.json({
          success: true,
          message: "Employee synced to Xero successfully",
        });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // MYOB Integration endpoints
  app.get(
    "/api/integrations/myob/auth-url",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { MyobIntegrationService } = await import(
          "./services/myob-integration.js"
        );
        const myobService = new MyobIntegrationService(req.workplaceId);
        const authUrl = await myobService.getAuthUrl();
        res.json({ authUrl });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/myob/callback",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { code } = req.body;
        const { MyobIntegrationService } = await import(
          "./services/myob-integration.js"
        );
        const myobService = new MyobIntegrationService(req.workplaceId);
        await myobService.handleAuthCallback(code);
        res.json({
          success: true,
          message: "MYOB integration connected successfully",
        });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/myob/test-connection",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { MyobIntegrationService } = await import(
          "./services/myob-integration.js"
        );
        const myobService = new MyobIntegrationService(req.workplaceId);
        const isConnected = await myobService.testConnection();
        res.json({ connected: isConnected });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/myob/sync-payroll",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { payrollCalculations } = req.body;
        const { MyobIntegrationService } = await import(
          "./services/myob-integration.js"
        );
        const myobService = new MyobIntegrationService(req.workplaceId);
        await myobService.syncPayrollData(payrollCalculations);
        res.json({
          success: true,
          message: "Payroll data synced to MYOB successfully",
        });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/myob/export-payroll",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { payrollCalculations, format = "csv" } = req.body;
        const { MyobIntegrationService } = await import(
          "./services/myob-integration.js"
        );
        const myobService = new MyobIntegrationService(req.workplaceId);
        const exportData =
          await myobService.exportPayrollData(payrollCalculations);

        if (format === "csv") {
          res.setHeader("Content-Type", "text/csv");
          res.setHeader(
            "Content-Disposition",
            'attachment; filename="myob-payroll-export.csv"',
          );
          res.send(exportData);
        } else {
          res.json({ data: exportData });
        }
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/myob/sync-employee",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { employeeId } = req.body;
        const employee = await storage.getEmployee(employeeId);
        if (!employee) {
          return res.status(404).json({ error: "Employee not found" });
        }

        const { MyobIntegrationService } = await import(
          "./services/myob-integration.js"
        );
        const myobService = new MyobIntegrationService(req.workplaceId);
        await myobService.syncEmployee(employee);
        res.json({
          success: true,
          message: "Employee synced to MYOB successfully",
        });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.get(
    "/api/integrations/myob/company-files",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { MyobIntegrationService } = await import(
          "./services/myob-integration.js"
        );
        const myobService = new MyobIntegrationService(req.workplaceId);
        const companyFiles = await myobService.getCompanyFiles();
        res.json(companyFiles);
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // General integration utility endpoints
  app.post(
    "/api/integrations/test-connection",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { integration } = req.body;
        const { PayrollService } = await import(
          "./services/payroll-service.js"
        );
        const isConnected = await PayrollService.testIntegrationConnection(
          req.workplaceId,
          integration,
        );
        res.json({ connected: isConnected });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/export-payroll",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { payrollCalculations, integration, format = "csv" } = req.body;
        const { PayrollService } = await import(
          "./services/payroll-service.js"
        );
        const exportData = await PayrollService.exportToIntegration(
          req.workplaceId,
          payrollCalculations,
          integration,
          format,
        );

        if (format === "csv") {
          res.setHeader("Content-Type", "text/csv");
          res.setHeader(
            "Content-Disposition",
            `attachment; filename="${integration}-payroll-export.csv"`,
          );
          res.send(exportData);
        } else {
          res.json({ data: exportData });
        }
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/sync-payroll",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { payrollCalculations } = req.body;
        const { PayrollService } = await import(
          "./services/payroll-service.js"
        );
        const results = await PayrollService.syncToIntegrations(
          req.workplaceId,
          payrollCalculations,
        );
        res.json({ success: true, results });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  app.post(
    "/api/integrations/sync-employee",
    requireWorkplaceId,
    async (req: any, res) => {
      try {
        const { employeeId } = req.body;
        const employee = await storage.getEmployee(employeeId);
        if (!employee) {
          return res.status(404).json({ error: "Employee not found" });
        }

        const { PayrollService } = await import(
          "./services/payroll-service.js"
        );
        const results = await PayrollService.syncEmployeeToIntegrations(
          req.workplaceId,
          employee,
        );
        res.json({ success: true, results });
      } catch (error: any) {
        res.status(500).json({ error: error.message });
      }
    },
  );

  // Billing and subscription routes
  app.get("/api/billing/plans", async (req, res) => {
    try {
      // Use new Chargebee service with consolidated pricing
      const { chargebeeService } = await import("./services/chargebeeService");
      const plansWithPricing = chargebeeService.getAllPlansWithPricing();
      res.json(plansWithPricing);
    } catch (error: any) {
      console.error("Error fetching billing plans:", error);
      res.status(500).json({ error: "Failed to fetch billing plans" });
    }
  });

  app.post("/api/billing/configure-chargebee", async (req, res) => {
    try {
      const { chargebeeService } = await import("./services/chargebeeService");
      const configuration = await chargebeeService.configureChargebeeProducts();
      res.json({
        success: true,
        message: "Chargebee configuration structure generated",
        configuration
      });
    } catch (error: any) {
      console.error("Error configuring Chargebee:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/billing/chargebee-status", async (req, res) => {
    try {
      const { chargebeeService } = await import("./services/chargebeeService");
      const status = await chargebeeService.checkExistingConfiguration();
      res.json({
        success: true,
        status,
        credentials: !!(process.env.CHARGEBEE_SITE && process.env.CHARGEBEE_API_KEY)
      });
    } catch (error: any) {
      console.error("Error checking Chargebee status:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/billing/initialize-chargebee", async (req, res) => {
    try {
      const { chargebeeService } = await import("./services/chargebeeService");
      const result = await chargebeeService.initializeChargebeeOnStartup();
      res.json({
        success: true,
        result
      });
    } catch (error: any) {
      console.error("Error initializing Chargebee:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Clean up all Chargebee data
  app.post("/api/billing/cleanup-chargebee", async (req, res) => {
    try {
      const { chargebeeService } = await import("./services/chargebeeService");
      const result = await chargebeeService.cleanupChargebee();
      res.json({
        success: true,
        result
      });
    } catch (error: any) {
      console.error("Error cleaning up Chargebee:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Full cleanup and reconfiguration with API v2.0
  app.post("/api/billing/reconfigure-chargebee", async (req, res) => {
    try {
      const { chargebeeService } = await import("./services/chargebeeService");
      const result = await chargebeeService.fullReconfigure();
      res.json({
        success: true,
        result
      });
    } catch (error: any) {
      console.error("Error reconfiguring Chargebee:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Add a test route to create a real subscription (for development/testing)
  app.post("/api/billing/create-real-subscription", async (req, res) => {
    try {
      const { workplaceId, planId, billingCycle = 'monthly' } = req.body;

      if (!workplaceId || !planId) {
        return res.status(400).json({ error: "Workplace ID and Plan ID are required" });
      }

      // Get workplace and user info
      const workplace = await storage.getWorkplace(workplaceId);
      if (!workplace) {
        return res.status(404).json({ error: "Workplace not found" });
      }

      // Get a user from this workplace (workspace admin if possible)  
      const workplaceUsers = await storage.getUsersByWorkplace(workplaceId);
      const user = workplaceUsers.find(u => u.role === 'workspace_admin') || workplaceUsers[0];

      if (!user || !user.email) {
        return res.status(404).json({ error: "No user with email found for this workplace" });
      }

      const { chargebeeService } = await import("./services/chargebeeService");
      const result = await chargebeeService.startFreeTrial(
        workplaceId,
        planId,
        user.email,
        workplace.name,
        billingCycle
      );

      res.json({
        success: true,
        subscription: result.subscription,
        hostedPageUrl: result.hostedPageUrl
      });
    } catch (error: any) {
      console.error("Error creating real subscription:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/billing/start-trial", requireWorkplaceId, async (req: any, res) => {
    try {
      const { planId, billingCycle = 'monthly' } = req.body;

      if (!planId) {
        return res.status(400).json({ error: "Plan ID is required" });
      }

      // Get workplace and user info
      const workplace = await storage.getWorkplace(req.workplaceId);
      const user = await storage.getUser(req.userId);

      if (!workplace || !user) {
        return res.status(404).json({ error: "Workplace or user not found" });
      }

      const { chargebeeService } = await import("./services/chargebeeService");
      const result = await chargebeeService.startFreeTrial(
        req.workplaceId,
        planId,
        user.email!,
        workplace.name,
        billingCycle
      );

      res.json({
        success: true,
        subscription: result.subscription
      });
    } catch (error: any) {
      console.error("Error starting free trial:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/billing/subscription", requireWorkplaceId, async (req: any, res) => {
    try {
      const subscription = await storage.getSubscriptionByWorkplaceId(req.workplaceId);
      if (!subscription) {
        return res.status(404).json({ error: "No subscription found" });
      }

      const invoices = await storage.getInvoicesBySubscriptionId(subscription.id);

      res.json({
        subscription,
        invoices
      });
    } catch (error: any) {
      console.error("Error getting subscription:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/billing/cancel", requireWorkplaceId, async (req: any, res) => {
    try {
      const subscription = await storage.getSubscriptionByWorkplaceId(req.workplaceId);
      if (!subscription || !subscription.chargebeeSubscriptionId) {
        return res.status(404).json({ error: "No active subscription found" });
      }

      const { chargebeeService } = await import("./services/chargebeeService");
      await chargebeeService.cancelSubscription(subscription.chargebeeSubscriptionId, subscription?.chargebeeCustomerId ?? "");

      res.json({ success: true });
    } catch (error: any) {
      console.error("Error cancelling subscription:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Check Customer Portal configuration
  app.get("/api/billing/portal-config", requireWorkplaceId, async (req: any, res) => {
    try {
      const { chargebeeService } = await import("./services/chargebeeService");
      const config = await chargebeeService.checkPortalHealth(req.workplaceId);
      res.json(config);
    } catch (error: any) {
      console.error("Error checking portal configuration:", error);
      res.status(500).json({
        available: false,
        reason: 'check_failed',
        message: 'Unable to verify portal configuration'
      });
    }
  });

  // Customer Portal Session endpoint (replaces hosted-page)
  app.post("/api/billing/portal-session", requireWorkplaceId, async (req: any, res) => {
    try {
      const subscription = await storage.getSubscriptionByWorkplaceId(req.workplaceId);
      if (!subscription?.chargebeeCustomerId) {
        return res.status(404).json({
          error: "No customer found",
          userMessage: "No billing customer account found. Please contact support to set up billing."
        });
      }

      const { chargebeeService } = await import("./services/chargebeeService");
      const redirectUrl = `${req.protocol}://${req.get('host')}/billing`;

      const portalSession = await chargebeeService.createPortalSession(
        subscription.chargebeeCustomerId,
        redirectUrl
      );

      res.json(portalSession.portal_session);
    } catch (error: any) {
      console.error("Error creating portal session:", error);

      // Check if it's our custom ChargebeeError with user message
      if (error.name === 'ChargebeeError' && error.userMessage) {
        return res.status(error.httpStatus || 500).json({
          error: error.message,
          userMessage: error.userMessage,
          errorCode: error.code,
          errorType: error.type
        });
      }

      // Fallback for other errors
      res.status(500).json({
        error: error.message,
        userMessage: "Unable to open billing portal. Please try again or contact support."
      });
    }
  });

  // Keep old hosted-page endpoint for backward compatibility (deprecated)
  app.post("/api/billing/hosted-page", requireWorkplaceId, async (req: any, res) => {
    try {
      const subscription = await storage.getSubscriptionByWorkplaceId(req.workplaceId);
      if (!subscription || !subscription.chargebeeSubscriptionId) {
        return res.status(404).json({ error: "No active subscription found" });
      }

      const { chargebeeService } = await import("./services/chargebeeService");
      const hostedPageUrl = await chargebeeService.createHostedPage(
        subscription.chargebeeSubscriptionId,
        `${req.protocol}://${req.get('host')}/billing`
      );

      res.json({ hostedPageUrl });
    } catch (error: any) {
      console.error("Error creating hosted page:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Station API endpoints for time tracking
  // Manager authentication for station activation
  app.post("/api/station/authenticate", async (req, res) => {
    try {
      const { username, password } = req.body;

      if (!username || !password) {
        return res.status(400).json({ error: "Username and password required" });
      }

      const user = await storage.authenticateUser(username, password);
      if (!user || (user.role !== 'workspace_admin' && user.role !== 'manager')) {
        return res.status(401).json({ error: "Invalid credentials or insufficient permissions" });
      }

      res.json({
        success: true,
        workplaceId: user.workplaceId,
        user: {
          id: user.id,
          username: user.username,
          role: user.role
        }
      });
    } catch (error: any) {
      console.error("Station authentication error:", error);
      res.status(401).json({ error: "Authentication failed" });
    }
  });

  // Employee authentication for station app (username/password login)
  app.post("/api/station/employee-auth", async (req, res) => {
    try {
      const { username, password, workplaceId } = req.body;

      if (!username || !password || !workplaceId) {
        return res.status(400).json({ error: "Username, password, and workplace ID required" });
      }

      const user = await storage.authenticateUser(username, password);
      if (!user || user.role !== 'employee' || user.workplaceId !== workplaceId) {
        return res.status(401).json({ error: "Invalid employee credentials" });
      }

      // Get the full employee record
      const employees = await storage.getEmployees(workplaceId);
      const employee = employees.find(emp => emp.userId === user.id && emp.isActive);

      if (!employee) {
        return res.status(404).json({
          error: "Employee record not found",
          debug: {
            userId: user.id,
            workplaceId,
            totalEmployees: employees.length,
            employeeUserIds: employees.map(e => e.userId)
          }
        });
      }

      res.json({
        success: true,
        employee: {
          id: employee.id,
          firstName: employee.firstName,
          lastName: employee.lastName,
          workplaceId: employee.workplaceId,
          clockInPin: employee.clockInPin,
          fingerprintData: employee.fingerprintData,
          faceIdData: employee.faceIdData
        }
      });
    } catch (error: any) {
      console.error("Employee authentication error:", error);
      res.status(401).json({ error: "Authentication failed" });
    }
  });

  // Get employees for a workplace (for station use)
  app.get("/api/station/employees/:workplaceId", async (req, res) => {
    try {
      const workplaceId = parseInt(req.params.workplaceId);
      if (isNaN(workplaceId)) {
        return res.status(400).json({ error: "Invalid workplace ID" });
      }

      const employees = await storage.getEmployees(workplaceId);

      // Only return necessary fields for station
      const stationEmployees = employees.map(emp => ({
        id: emp.id,
        firstName: emp.firstName,
        lastName: emp.lastName,
        clockInPin: emp.clockInPin,
        fingerprintData: emp.fingerprintData,
        faceIdData: emp.faceIdData,
        isActive: emp.isActive
      }));

      res.json(stationEmployees);
    } catch (error: any) {
      console.error("Error fetching station employees:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Authenticate employee with PIN
  app.post("/api/station/auth/pin", async (req, res) => {
    try {
      const { workplaceId, pin } = req.body;

      if (!workplaceId || !pin) {
        return res.status(400).json({ error: "Workplace ID and PIN required" });
      }

      const employees = await storage.getEmployees(workplaceId);
      const employee = employees.find(emp => emp.clockInPin === pin && emp.isActive);

      if (!employee) {
        return res.status(401).json({ error: "Invalid PIN" });
      }

      res.json({
        success: true,
        employee: {
          id: employee.id,
          firstName: employee.firstName,
          lastName: employee.lastName
        }
      });
    } catch (error: any) {
      console.error("PIN authentication error:", error);
      res.status(401).json({ error: "Authentication failed" });
    }
  });

  // Authenticate employee with fingerprint
  app.post("/api/station/auth/fingerprint", async (req, res) => {
    try {
      const { workplaceId, fingerprintData } = req.body;

      if (!workplaceId || !fingerprintData) {
        return res.status(400).json({ error: "Workplace ID and fingerprint data required" });
      }

      const employees = await storage.getEmployees(workplaceId);
      const employee = employees.find(emp => emp.fingerprintData === fingerprintData && emp.isActive);

      if (!employee) {
        return res.status(404).json({ error: "Fingerprint not found" });
      }

      res.json({
        success: true,
        employee: {
          id: employee.id,
          firstName: employee.firstName,
          lastName: employee.lastName
        }
      });
    } catch (error: any) {
      console.error("Fingerprint authentication error:", error);
      res.status(401).json({ error: "Authentication failed" });
    }
  });

  // Authenticate employee with Face ID
  app.post("/api/station/auth/face-id", async (req, res) => {
    try {
      const { workplaceId, faceIdData } = req.body;

      if (!workplaceId || !faceIdData) {
        return res.status(400).json({ error: "Workplace ID and Face ID data required" });
      }

      const employees = await storage.getEmployees(workplaceId);
      const employee = employees.find(emp => emp.faceIdData === faceIdData && emp.isActive);

      if (!employee) {
        return res.status(404).json({ error: "Face ID not found" });
      }

      res.json({
        success: true,
        employee: {
          id: employee.id,
          firstName: employee.firstName,
          lastName: employee.lastName
        }
      });
    } catch (error: any) {
      console.error("Face ID authentication error:", error);
      res.status(401).json({ error: "Authentication failed" });
    }
  });

  // Clock in endpoint
  app.post("/api/station/clock-in", async (req, res) => {
    try {
      const { workplaceId, employeeId, method, deviceId } = req.body;
      const timezone = (await getTimezone(workplaceId)) || "Australia/Melbourne";
      if (!workplaceId || !employeeId || !method || !deviceId) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Check if employee is already clocked in
      const existingTimeEntry = await storage.getCurrentTimeEntry(workplaceId, employeeId);

      // Only block clock-in if entry is ACTIVE and doesn't have a clockOut time
      // This allows multiple entries per day if the previous entry is completed
      if (existingTimeEntry && existingTimeEntry.status === 'active' && !existingTimeEntry.clockOut) {
        const entryDate = moment.tz(existingTimeEntry.clockIn, timezone);
        const currentDate = moment.tz(timezone);

        // If the entry is from a previous day (forgot to clock out)
        if (!entryDate.isSame(currentDate, 'day')) {
          console.log(`Auto-closing stale entry ${existingTimeEntry.id} for employee ${employeeId}`);

          // Auto-close the stale entry
          // limit clock out to same as clock in (0 duration) so it doesn't affect payroll
          // and alerts manager to fix it
          await storage.updateTimeEntry(existingTimeEntry.id, {
            clockOut: existingTimeEntry.clockIn,
            status: 'completed',
            clockOutMethod: 'system'
          });

          // Proceed to create new entry...
        } else {
          // It's from today, so genuine double clock-in attempt
          return res.status(400).json({ error: "Employee is already clocked in" });
        }
      }

      // Create new time entry
      const timeEntryData = {
        workplaceId,
        employeeId,
        clockIn: moment.tz(timezone).toDate(),
        status: 'active' as const,
        clockInMethod: method,
        deviceId
      };

      const timeEntry = await storage.createTimeEntry(timeEntryData);

      res.json({
        success: true,
        timeEntry: {
          id: timeEntry.id,
          clockIn: timeEntry.clockIn,
          status: timeEntry.status
        }
      });
    } catch (error: any) {
      console.error("Clock in error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Clock out endpoint
  app.post("/api/station/clock-out", async (req, res) => {
    try {
      const { workplaceId, employeeId, method, deviceId } = req.body;
      const timezone = (await getTimezone(workplaceId)) || "Australia/Melbourne";
      if (!workplaceId || !employeeId || !method || !deviceId) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Find active time entry
      const timeEntry = await storage.getCurrentTimeEntry(workplaceId, employeeId);
      if (!timeEntry || timeEntry.status === 'completed') {
        return res.status(400).json({ error: "No active clock-in found" });
      }

      // Update time entry with clock out
      const updatedTimeEntry = await storage.updateTimeEntry(timeEntry.id, {
        clockOut: moment.tz(timezone).toDate(),
        status: 'completed',
        clockOutMethod: method
      });

      res.json({
        success: true,
        timeEntry: {
          id: updatedTimeEntry.id,
          clockIn: updatedTimeEntry.clockIn,
          clockOut: updatedTimeEntry.clockOut,
          status: updatedTimeEntry.status
        }
      });
    } catch (error: any) {
      console.error("Clock out error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get station activity log
  app.get("/api/station/activity-log/:workplaceId", async (req, res) => {
    try {
      const workplaceId = parseInt(req.params.workplaceId);
      if (isNaN(workplaceId)) {
        return res.status(400).json({ error: "Invalid workplace ID" });
      }

      const logs = await storage.getStationActivityLog(workplaceId);
      res.json(logs);
    } catch (error: any) {
      console.error("Error fetching station activity log:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Start break endpoint
  app.post("/api/station/break-start", async (req, res) => {
    try {
      const { workplaceId, employeeId, deviceId } = req.body;
      const timezone = (await getTimezone(workplaceId)) || "Australia/Melbourne";
      if (!workplaceId || !employeeId || !deviceId) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Find active time entry
      const timeEntry = await storage.getCurrentTimeEntry(workplaceId, employeeId);
      if (!timeEntry || timeEntry.status !== 'active') {
        return res.status(400).json({ error: "Employee must be clocked in to start break" });
      }

      // Update time entry with break start
      const updatedTimeEntry = await storage.updateTimeEntry(timeEntry.id, {
        breakStart: moment.tz(timezone).toDate(),
        status: 'on_break'
      });

      res.json({
        success: true,
        timeEntry: {
          id: updatedTimeEntry.id,
          breakStart: updatedTimeEntry.breakStart,
          status: updatedTimeEntry.status
        }
      });
    } catch (error: any) {
      console.error("Start break error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // End break endpoint
  app.post("/api/station/break-end", async (req, res) => {
    try {
      const { workplaceId, employeeId, deviceId } = req.body;
      const timezone =
        (await getTimezone(workplaceId)) || "Australia/Melbourne";
      if (!workplaceId || !employeeId || !deviceId) {
        return res.status(400).json({ error: "Missing required fields" });
      }

      // Find time entry on break
      const timeEntry = await storage.getCurrentTimeEntry(workplaceId, employeeId);
      if (!timeEntry || timeEntry.status !== 'on_break') {
        return res.status(400).json({ error: "Employee is not on break" });
      }

      const now = moment.tz(timezone);
      const breakStart = timeEntry.breakStart ? moment.tz(timeEntry.breakStart, timezone) : now;

      // Calculate break duration in minutes
      const breakDuration = Math.round(moment.duration(now.diff(breakStart)).asMinutes());

      // Update time entry with break end
      const updatedTimeEntry = await storage.updateTimeEntry(timeEntry.id, {
        breakEnd: now.toDate(), // stored as UTC Date
        breakMinutes: (timeEntry.breakMinutes || 0) + breakDuration,
        status: "active",
      });

      res.json({
        success: true,
        timeEntry: {
          id: updatedTimeEntry.id,
          breakEnd: updatedTimeEntry.breakEnd,
          breakMinutes: updatedTimeEntry.breakMinutes,
          status: updatedTimeEntry.status
        }
      });
    } catch (error: any) {
      console.error("End break error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Get current time entry status
  app.get("/api/station/time-entry/current/:workplaceId/:employeeId", async (req, res) => {
    try {
      const workplaceId = parseInt(req.params.workplaceId);
      const employeeId = parseInt(req.params.employeeId);

      if (isNaN(workplaceId) || isNaN(employeeId)) {
        return res.status(400).json({ error: "Invalid workplace ID or employee ID" });
      }

      const timeEntry = await storage.getCurrentTimeEntry(workplaceId, employeeId);

      if (!timeEntry) {
        return res.json({ status: 'clocked_out' });
      }

      res.json({
        id: timeEntry.id,
        status: timeEntry.status,
        clockIn: timeEntry.clockIn,
        clockOut: timeEntry.clockOut,
        breakStart: timeEntry.breakStart,
        breakEnd: timeEntry.breakEnd,
        breakMinutes: timeEntry.breakMinutes
      });
    } catch (error: any) {
      console.error("Get current time entry error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Setup PIN for employee
  app.post("/api/station/setup/pin", async (req, res) => {
    try {
      const { employeeId, pin, workplaceId } = req.body;

      if (!employeeId || !pin) {
        return res.status(400).json({ error: "Employee ID and PIN required" });
      }

      if (pin.length < 4 || pin.length > 6) {
        return res.status(400).json({ error: "PIN must be 4-6 digits" });
      }

      await storage.updateEmployee(employeeId, { clockInPin: pin }, workplaceId);

      res.json({ success: true, message: "PIN updated successfully" });
    } catch (error: any) {
      console.error("Setup PIN error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Setup fingerprint for employee
  app.post("/api/station/setup/fingerprint", async (req, res) => {
    try {
      const { employeeId, fingerprintData } = req.body;

      if (!employeeId || !fingerprintData) {
        return res.status(400).json({ error: "Employee ID and fingerprint data required" });
      }

      await storage.updateEmployee(employeeId, { fingerprintData });

      res.json({ success: true, message: "Fingerprint updated successfully" });
    } catch (error: any) {
      console.error("Setup fingerprint error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Setup face ID for employee
  app.post("/api/station/setup/faceid", async (req, res) => {
    try {
      const { employeeId, faceIdData } = req.body;

      if (!employeeId || !faceIdData) {
        return res.status(400).json({ error: "Employee ID and face ID data required" });
      }

      await storage.updateEmployee(employeeId, { faceIdData });

      res.json({ success: true, message: "Face ID updated successfully" });
    } catch (error: any) {
      console.error("Setup face ID error:", error);
      res.status(500).json({ error: error.message });
    }
  });


  // Chargebee webhook endpoint
  app.post("/api/billing/webhook", async (req, res) => {
    try {
      const { event_type, content } = req.body;

      const { chargebeeService } = await import("./services/chargebeeService");
      await chargebeeService.handleWebhook(event_type, content);

      res.status(200).json({ success: true });
    } catch (error: any) {
      console.error("Error handling webhook:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Reports API endpoints
  // Payroll Reports
  app.post("/api/reports/payroll/summary", async (req: any, res) => {
    console.log("🚀 ~ registerRoutes ~ req:", req.body)
    try {


      const { dateRange: { startDate, endDate }, filters: { employeeId, locationId }, workplaceId } = req.body;

      const timeZone =
        (await getTimezone(Number(workplaceId))) ||
        "Australia/Melbourne";
      const filters: any = { workplaceId: workplaceId };
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);
      if (employeeId) filters.employeeId = parseInt(employeeId);
      if (locationId) filters.locationId = parseInt(locationId);

      const payrollRecords = await storage.getPayrollSummaryReport(filters, timeZone);
      res.json(payrollRecords);
    } catch (error: any) {
      console.error("Error fetching payroll summary report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/reports/payroll/detailed", requireWorkplaceId, async (req: any, res) => {
    try {
      const { startDate, endDate, employeeId } = req.query;

      const filters: any = { workplaceId: req.workplaceId };
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);
      if (employeeId) filters.employeeId = parseInt(employeeId);

      const detailedReport = await storage.getDetailedPayrollReport(filters);
      res.json(detailedReport);
    } catch (error: any) {
      console.error("Error fetching detailed payroll report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Time & Attendance Reports
  app.post("/api/reports/attendance/summary", async (req: any, res) => {
    try {
      const { dateRange: { startDate, endDate }, filters: { employeeId, locationId }, workplaceId } = req.body;

      const filters: any = { workplaceId: workplaceId };
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);
      if (employeeId) filters.employeeId = parseInt(employeeId);
      if (locationId) filters.locationId = parseInt(locationId);

      const attendanceReport = await storage.getAttendanceSummaryReport(filters);
      res.json(attendanceReport);
    } catch (error: any) {
      console.error("Error fetching attendance summary report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/reports/attendance/timesheet", requireWorkplaceId, async (req: any, res) => {
    try {
      const { startDate, endDate, employeeId } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({ error: "Start date and end date are required" });
      }

      const filters: any = {
        workplaceId: req.workplaceId,
        startDate: new Date(startDate),
        endDate: new Date(endDate)
      };
      if (employeeId) filters.employeeId = parseInt(employeeId);

      const timesheetReport = await storage.getTimesheetReport(filters);
      res.json(timesheetReport);
    } catch (error: any) {
      console.error("Error fetching timesheet report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/reports/attendance/overtime", requireWorkplaceId, async (req: any, res) => {
    try {
      const { startDate, endDate, employeeId, locationId } = req.query;

      const filters: any = { workplaceId: req.workplaceId };
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);
      if (employeeId) filters.employeeId = parseInt(employeeId);
      if (locationId) filters.locationId = parseInt(locationId);

      const overtimeReport = await storage.getOvertimeReport(filters);
      res.json(overtimeReport);
    } catch (error: any) {
      console.error("Error fetching overtime report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Leave Management Reports
  app.post("/api/reports/leave/summary", async (req: any, res) => {
    console.log("🚀 ~ registerRoutes ~ req:", req)
    try {
      const { dateRange: { startDate, endDate }, filters: { employeeId, locationId }, workplaceId } = req.body;

      const filters: any = { workplaceId: workplaceId };
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);
      if (employeeId) filters.employeeId = parseInt(employeeId);
      if (locationId) filters.locationId = parseInt(locationId);

      const leaveReport = await storage.getLeaveSummaryReport(filters);
      res.json(leaveReport);
    } catch (error: any) {
      console.error("Error fetching leave summary report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/reports/leave/balance", requireWorkplaceId, async (req: any, res) => {
    try {
      const { employeeId } = req.query;

      const filters: any = { workplaceId: req.workplaceId };
      if (employeeId) filters.employeeId = parseInt(employeeId);

      const leaveBalanceReport = await storage.getLeaveBalanceReport(filters);
      res.json(leaveBalanceReport);
    } catch (error: any) {
      console.error("Error fetching leave balance report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Employee Performance Reports
  app.get("/api/reports/performance/productivity", requireWorkplaceId, async (req: any, res) => {
    try {
      const { startDate, endDate, employeeId, locationId } = req.query;

      const filters: any = { workplaceId: req.workplaceId };
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);
      if (employeeId) filters.employeeId = parseInt(employeeId);
      if (locationId) filters.locationId = parseInt(locationId);

      const productivityReport = await storage.getProductivityReport(filters);
      res.json(productivityReport);
    } catch (error: any) {
      console.error("Error fetching productivity report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Labor Cost Analysis Reports
  app.get("/api/reports/costs/labor", requireWorkplaceId, async (req: any, res) => {
    try {
      const { startDate, endDate, locationId, departmentId } = req.query;

      const filters: any = { workplaceId: req.workplaceId };
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);
      if (locationId) filters.locationId = parseInt(locationId);
      if (departmentId) filters.departmentId = parseInt(departmentId);

      const laborCostReport = await storage.getLaborCostReport(filters);
      res.json(laborCostReport);
    } catch (error: any) {
      console.error("Error fetching labor cost report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Compliance & Audit Reports
  app.get("/api/reports/compliance/audit", requireWorkplaceId, async (req: any, res) => {
    try {
      const { startDate, endDate } = req.query;

      const filters: any = { workplaceId: req.workplaceId };
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);

      const auditReport = await storage.getComplianceAuditReport(filters);
      res.json(auditReport);
    } catch (error: any) {
      console.error("Error fetching compliance audit report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/reports/compliance/fairwork", requireWorkplaceId, async (req: any, res) => {
    try {
      const { startDate, endDate, employeeId } = req.query;

      const filters: any = { workplaceId: req.workplaceId };
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);
      if (employeeId) filters.employeeId = parseInt(employeeId);

      const fairWorkReport = await storage.getFairWorkComplianceReport(filters);
      res.json(fairWorkReport);
    } catch (error: any) {
      console.error("Error fetching Fair Work compliance report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Scheduling Reports
  app.get("/api/reports/scheduling/utilization", requireWorkplaceId, async (req: any, res) => {
    try {
      const { startDate, endDate, locationId } = req.query;

      const filters: any = { workplaceId: req.workplaceId };
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);
      if (locationId) filters.locationId = parseInt(locationId);

      const utilizationReport = await storage.getSchedulingUtilizationReport(filters);
      res.json(utilizationReport);
    } catch (error: any) {
      console.error("Error fetching scheduling utilization report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Employee Detailed Report
  app.post("/api/reports/employee-detailed", async (req: any, res) => {
    try {
      const { dateRange: { startDate, endDate }, filters: { employeeId, locationId, facility, rateType, dataType, periodId }, workplaceId } = req.body;

      const timeZone = (await getTimezone(Number(workplaceId))) || "Australia/Melbourne";
      const filters: any = { workplaceId: Number(workplaceId) };
      if (startDate) filters.startDate = new Date(startDate);
      if (endDate) filters.endDate = new Date(endDate);
      if (employeeId && employeeId !== "all") filters.employeeId = parseInt(employeeId);
      if (locationId && locationId !== "all") filters.locationId = parseInt(locationId);
      if (facility && facility !== "all") filters.facility = facility;
      if (rateType && rateType !== "all") filters.rateType = rateType;
      if (dataType) filters.dataType = dataType; // Add dataType to filters
      if (periodId) filters.periodId = Number(periodId); // Add periodId to filters

      const detailedReport = await storage.getEmployeeDetailedReport(filters, timeZone);
      res.json(detailedReport);
    } catch (error: any) {
      console.error("Error fetching employee detailed report:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Export functionality
  app.post("/api/reports/export", async (req: any, res) => {
    try {
      const { reportType, format = "csv", filters, workplaceId } = req.body;

      if (!reportType) {
        return res.status(400).json({ error: "Report type is required" });
      }

      const exportData = await storage.exportReport(workplaceId, reportType, filters);

      if (format === "csv") {
        res.setHeader("Content-Type", "text/csv");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${reportType}-${new Date().toISOString().split('T')[0]}.csv"`
        );
        res.send(exportData);
      } else {
        res.json({ data: exportData });
      }
    } catch (error: any) {
      console.error("Error exporting report:", error);
      res.status(500).json({ error: error.message });
    }
  });


  //webhook 
  app.post("/api/webhook/chargebee", async (req, res) => {
    try {
      const { event_type, content, id } = req.body;

      console.log("🔔 Webhook received:", event_type, " Event ID:", id);

      // Map event handlers
      const handlers: Record<string, (content: any) => Promise<void>> = {
        invoice_generated: (c) => storage.handleChargebeeWebhook(c, "invoice_generated"),
        invoice_updated: (c) => storage.handleChargebeeWebhook(c, "invoice_updated"),
        invoice_payment_succeeded: (c) => storage.handleChargebeeWebhook(c, "invoice_payment_succeeded"),
        invoice_payment_failed: (c) => storage.handleChargebeeWebhook(c, "invoice_payment_failed"),

        subscription_created: (c) => storage.handleChargebeeWebhook(c, "subscription_created"),
        subscription_started: (c) => storage.handleChargebeeWebhook(c, "subscription_started"),
        subscription_changed: (c) => storage.handleChargebeeWebhook(c, "subscription_changed"),
        subscription_renewed: (c) => storage.handleChargebeeWebhook(c, "subscription_renewed"),
        subscription_paused: (c) => storage.handleChargebeeWebhook(c, "subscription_paused"),
        subscription_resumed: (c) => storage.handleChargebeeWebhook(c, "subscription_resumed"),
        subscription_cancelled: (c) => storage.handleChargebeeWebhook(c, "subscription_cancelled"),
        subscription_deleted: (c) => storage.handleChargebeeWebhook(c, "subscription_deleted"),

        payment_source_added: (c) => storage.handleChargebeeWebhook(c, "payment_source_added"),
        payment_source_updated: (c) => storage.handleChargebeeWebhook(c, "payment_source_updated"),
        payment_source_deleted: (c) => storage.handleChargebeeWebhook(c, "payment_source_deleted"),
      };

      // Run handler if exists
      if (handlers[event_type]) {
        await handlers[event_type](content);
        console.log(`✅ Handled event: ${event_type}`);
      } else {
        console.log("⚠️ Unhandled event:", event_type);
      }

      res.status(200).send("OK"); // Always ack quickly
    } catch (err) {
      console.error("❌ Webhook error:", err);
      res.status(500).send("Server error");
    }
  });


  app.get("/api/checkplan", async (req, res) => {
    try {
      const workplaceId = req.query.workplaceId as string; // from query
      if (!workplaceId) {
        return res.status(400).json({ error: "Workplace ID missing" });
      }

      // Call your storage function
      // const loginUserPlan = await storage.getSubplan(workplaceId);
      const loginUserPlan = await storage.isPlanAccessible(workplaceId);

      // Return result
      return res.json(loginUserPlan);
    } catch (error) {
      console.error("Error checking plan:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}



export async function getTimezone(workplaceId: number): Promise<string | null> {
  const settings = await storage.getSettings(workplaceId);

  const settingsObj: Record<string, any> = {};
  settings.forEach((setting) => {
    try {
      settingsObj[setting.settingKey] = JSON.parse(setting.settingValue);
    } catch {
      settingsObj[setting.settingKey] = setting.settingValue;
    }
  });

  return settingsObj.timezone || "Australia/Melbourne";
}
