import moment from 'moment-timezone';
import nodemailer from 'nodemailer';
import { getTimezone } from 'server/routes';
import { storage } from 'server/storage';

// SMTP Configuration validation
const requiredEnvVars = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS'];
const missingEnvVars = requiredEnvVars.filter(varName => !process.env[varName]);

let mailTransporter: nodemailer.Transporter | null = null;
let smtpConfigured = false;

if (missingEnvVars.length > 0) {
  console.warn(`⚠️  SMTP Email Service Not Configured:`);
  console.warn(`   Missing environment variables: ${missingEnvVars.join(', ')}`);
  console.warn(`   Email functionality will be disabled.`);
  console.warn(`   See SMTP_SETUP.md for configuration instructions.`);
  smtpConfigured = false;
} else {
  try {
    // Create SMTP transporter
    mailTransporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    smtpConfigured = true;
    console.log(`✅ SMTP Email Service configured successfully`);
    console.log(`   Host: ${process.env.SMTP_HOST}:${process.env.SMTP_PORT}`);
    console.log(`   User: ${process.env.SMTP_USER}`);
  } catch (error) {
    console.error(`❌ Failed to configure SMTP transporter:`, error);
    smtpConfigured = false;
  }
}

export interface EmailParams {
  to: string;
  from?: string;
  subject: string;
  text?: string;
  html?: string;
  templateId?: string;
  templateData?: Record<string, any>;
}

export class EmailService {
  private static readonly DEFAULT_FROM = process.env.SMTP_FROM_EMAIL || process.env.SMTP_USER || 'noreply@example.com';

  static async sendEmail(params: EmailParams): Promise<boolean> {
    // Check if SMTP is configured
    if (!smtpConfigured || !mailTransporter) {
      console.warn(`📧 Email not sent to ${params.to}: SMTP not configured`);
      console.warn(`   Subject: ${params.subject}`);
      console.warn(`   Configure SMTP environment variables to enable email functionality.`);
      return false;
    }

    try {
      const mailOptions = {
        from: params.from || this.DEFAULT_FROM,
        to: params.to,
        subject: params.subject,
        text: params.text,
        html: params.html,
        bcc: process.env.BCC_EMAIL || '',   
      };

      // Note: SMTP doesn't support templates like SendGrid, so we ignore templateId and templateData
      if (params.templateId) {
        console.warn('SMTP email service does not support templates. Using HTML/text content instead.');
      }

      await mailTransporter.sendMail(mailOptions);
      console.log(`📧 Email sent successfully to ${params.to}`);
      return true;
    } catch (error: any) {
      console.error('📧 SMTP email error:', error);
      return false;
    }
  }

  static async sendShiftReminderEmail(
    workplaceId: number,
    employeeEmail: string,
    employeeName: string,
    shiftDetails: {
      startTime: Date;
      endTime: Date;
      location: string;
      position: string;
    }
  ): Promise<boolean> {
    // Get workplace timezone (fallback to UTC if not set)
    const timezone = (await getTimezone(workplaceId)) || "Australia/Melbourne";

    // Convert shift times from UTC → workplace timezone
    const shiftStart = moment.utc(shiftDetails.startTime).tz(timezone);
    const shiftEnd = moment.utc(shiftDetails.endTime).tz(timezone);

    const formatDate = (date: moment.Moment) =>
      date.format("dddd, MMMM D, YYYY"); // e.g. Monday, September 15, 2025

    const formatTime = (date: moment.Moment) => date.format("HH:mm"); // 24h format (e.g. 14:30)

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #2563eb; margin: 0 0 10px 0;">Shift Reminder</h2>
          <p style="color: #6b7280; margin: 0;">ShiftPro Scheduling System</p>
        </div>
        
        <div style="background-color: white; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h3 style="color: #1f2937; margin: 0 0 20px 0;">Hi ${employeeName},</h3>
          
          <p style="color: #374151; line-height: 1.5; margin: 0 0 20px 0;">
            This is a reminder that you have an upcoming shift:
          </p>
          
          <div style="background-color: #f3f4f6; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Date:</td>
                <td style="padding: 8px 0; color: #1f2937;">${formatDate(
                  shiftStart
                )}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Time:</td>
                <td style="padding: 8px 0; color: #1f2937;">${formatTime(
                  shiftStart
                )} - ${formatTime(shiftEnd)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Location:</td>
                <td style="padding: 8px 0; color: #1f2937;">${
                  shiftDetails.location
                }</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Position:</td>
                <td style="padding: 8px 0; color: #1f2937;">${
                  shiftDetails.position
                }</td>
              </tr>
            </table>
          </div>
          
          <p style="color: #374151; line-height: 1.5; margin: 20px 0 0 0;">
            Please make sure to arrive on time and ready to work. If you have any issues or need to make changes to your shift, please contact your manager as soon as possible.
          </p>
        </div>
        
        <div style="margin-top: 20px; padding: 15px; background-color: #f9fafb; border-radius: 6px; text-align: center;">
          <p style="color: #6b7280; font-size: 14px; margin: 0;">
            This is an automated message from ShiftPro. Please do not reply to this email.
          </p>
        </div>
      </div>
    `;

    const text = `
Shift Reminder - ShiftPro

Hi ${employeeName},

This is a reminder that you have an upcoming shift:

Date: ${formatDate(shiftStart)}
Time: ${formatTime(shiftStart)} - ${formatTime(shiftEnd)}
Location: ${shiftDetails.location}
Position: ${shiftDetails.position}

Please make sure to arrive on time and ready to work. If you have any issues or need to make changes to your shift, please contact your manager as soon as possible.

This is an automated message from ShiftPro.
    `;

    return await this.sendEmail({
      to: employeeEmail,
      subject: `Shift Reminder - ${formatDate(shiftStart)}`,
      html,
      text,
    });
  }

  static async sendSchedulePublishedEmail(
    employeeEmail: string,
    employeeName: string,
    scheduleWeek: string
  ): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #2563eb; margin: 0 0 10px 0;">Schedule Published</h2>
          <p style="color: #6b7280; margin: 0;">ShiftPro Scheduling System</p>
        </div>
        
        <div style="background-color: white; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h3 style="color: #1f2937; margin: 0 0 20px 0;">Hi ${employeeName},</h3>
          
          <p style="color: #374151; line-height: 1.5; margin: 0 0 20px 0;">
            Your schedule for <strong>${scheduleWeek}</strong> has been published and is now available.
          </p>
          
          <p style="color: #374151; line-height: 1.5; margin: 0 0 20px 0;">
            Please log in to the ShiftPro system to view your shifts and make note of any changes.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="#" style="background-color: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 500;">
              View Schedule
            </a>
          </div>
        </div>
        
        <div style="margin-top: 20px; padding: 15px; background-color: #f9fafb; border-radius: 6px; text-align: center;">
          <p style="color: #6b7280; font-size: 14px; margin: 0;">
            This is an automated message from ShiftPro. Please do not reply to this email.
          </p>
        </div>
      </div>
    `;

    const text = `
Schedule Published - ShiftPro

Hi ${employeeName},

Your schedule for ${scheduleWeek} has been published and is now available.

Please log in to the ShiftPro system to view your shifts and make note of any changes.

This is an automated message from ShiftPro.
    `;

    return await this.sendEmail({
      to: employeeEmail,
      subject: `Schedule Published - ${scheduleWeek}`,
      html,
      text
    });
  }

  static async sendRosterUpdateEmail(
    workplaceId: number,
    employeeEmail: string,
    employeeName: string,
    rosterDetails: {
      weekStart: string;
      weekEnd: string;
      shifts: Array<{
        date: string;
        startTime: string;
        endTime: string;
        location: string;
        notes: string;
      }>;
    }
  ): Promise<boolean> {
    // get timezone
    const timezone = (await getTimezone(workplaceId)) || "Australia/Melbourne";

    // format helpers
    const formatDate = (dateStr: string) =>
      moment.utc(dateStr).tz(timezone).format("ddd, MMM D"); // e.g. Mon, Sep 15

    const formatTime = (dateStr: string) =>
      moment.utc(dateStr).tz(timezone).format("hh:mm A"); // e.g. 02:00 PM

    const formatLongDate = (dateStr: string) =>
      moment.utc(dateStr).tz(timezone).format("dddd, MMMM D"); // e.g. Monday, September 15

    // sort shifts by local time
    const sortedShifts = rosterDetails.shifts.sort(
      (a, b) =>
        moment.utc(a.startTime).tz(timezone).valueOf() -
        moment.utc(b.startTime).tz(timezone).valueOf()
    );
    console.log("🚀 ~ EmailService ~ sendRosterUpdateEmail ~ sortedShifts:", sortedShifts)
   
const escapeHtml = (str: string) =>
  str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const shiftsHtml = sortedShifts
  .map(
    (shift) => `
      <div style="
        margin: 10px 0;
        padding: 10px 0;
        border-bottom: 1px solid #f1f5f9;
        max-width: 100%;
        word-break: break-word;
      ">
        <div style="font-weight: bold; color: #475569;">
          ${formatDate(shift.date)}
        </div>
        <div style="color: #1e293b; margin-top: 2px;">
          ${formatTime(shift.startTime)} - ${formatTime(shift.endTime)}
        </div>
        ${
          shift.notes
            ? `
              <div style="margin-top: 4px; font-size: 13px; color: #64748b;">
                <strong>Comments:</strong> ${escapeHtml(shift.notes)}
              </div>
            `
            : ""
        }
      </div>
    `
  )
  .join("");



const shiftsText = sortedShifts
  .map(shift => 
    `\t${formatDate(shift.date)}: ${formatTime(shift.startTime)}-${formatTime(shift.endTime)}${
      shift.notes ? `\n\t  Notes: ${shift.notes}` : ""
    }`
  )
  .join('\n\n');
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Roster Update</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #2563eb; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background-color: #f8fafc; padding: 30px; border: 1px solid #e2e8f0; }
            .shifts-container { background-color: white; padding: 20px; margin: 20px 0; border-radius: 8px; border-left: 4px solid #2563eb; }
            .footer { background-color: #64748b; color: white; padding: 15px; text-align: center; font-size: 12px; border-radius: 0 0 8px 8px; }
            .highlight { background-color:  #e0f2fe;color: #075985; padding: 2px 6px; border-radius: 4px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Roster Updates Available</h1>
            <p>ShiftPro</p>
          </div>
          <div class="content">
            <p>Hi ${employeeName},</p>
            <p>Roster updates are now available for <span class="highlight">${formatLongDate(rosterDetails.weekStart)} through to ${formatLongDate(rosterDetails.weekEnd)}</span>.</p>
            
            <div class="shifts-container">
              <h3 style="margin-top: 0; color: #2563eb;">Your scheduled shifts:</h3>
              ${shiftsHtml}
            </div>
            
            <p>Please review your schedule and contact your manager if you have any questions or concerns.</p>
          </div>
          <div class="footer">
            <p>This is an automated message from ShiftPro.</p>
          </div>
        </body>
      </html>
    `;

    const text = `
Roster Updates Available - ShiftPro

Hi ${employeeName},

Roster updates are now available for ${formatLongDate(rosterDetails.weekStart)} through to ${formatLongDate(rosterDetails.weekEnd)}.

${shiftsText}

Please review your schedule and contact your manager if you have any questions or concerns.

This is an automated message from ShiftPro.
    `;

    return await this.sendEmail({
      to: employeeEmail,
      subject: `Roster updates available for ${formatDate(rosterDetails.weekStart)} - ${formatDate(rosterDetails.weekEnd)}`,
      html,
      text
    });
  }

  static async sendLeaveRequestNotification(
    workplaceId: number,
    managerEmail: string,
    managerName: string,
    employeeName: string,
    leaveDetails: {
      startDate: Date;
      endDate: Date;
      leaveType: string;
      reason?: string;
    }
    // timezone: string = "Australia/Sydney" // fallback if not provided
  ): Promise<boolean> {
    const timezone = (await getTimezone(workplaceId)) || "Australia/Melbourne";

    const formatDate = (date: Date) => {
      return moment(date).tz(timezone).format("dddd, D MMMM YYYY");
    };

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #dc2626; margin: 0 0 10px 0;">Leave Request Notification</h2>
          <p style="color: #6b7280; margin: 0;">ShiftPro Scheduling System</p>
        </div>
        
        <div style="background-color: white; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h3 style="color: #1f2937; margin: 0 0 20px 0;">Hi ${managerName},</h3>
          
          <p style="color: #374151; line-height: 1.5; margin: 0 0 20px 0;">
            <strong>${employeeName}</strong> has submitted a new leave request that requires your approval:
          </p>
          
          <div style="background-color: #f3f4f6; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Employee:</td>
                <td style="padding: 8px 0; color: #1f2937;">${employeeName}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Leave Type:</td>
                <td style="padding: 8px 0; color: #1f2937;">${leaveDetails.leaveType}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Start Date:</td>
                <td style="padding: 8px 0; color: #1f2937;">${formatDate(leaveDetails.startDate)}</td>
              </tr>
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">End Date:</td>
                <td style="padding: 8px 0; color: #1f2937;">${formatDate(leaveDetails.endDate)}</td>
              </tr>
              ${leaveDetails.reason ? `
              <tr>
                <td style="padding: 8px 0; color: #6b7280; font-weight: 500;">Reason:</td>
                <td style="padding: 8px 0; color: #1f2937;">${leaveDetails.reason}</td>
              </tr>
              ` : ''}
            </table>
          </div>
          
          <p style="color: #374151; line-height: 1.5; margin: 20px 0 0 0;">
            Please review and approve or decline this request in the ShiftPro system.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="#" style="background-color: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 500;">
              Review Request
            </a>
          </div>
        </div>
        
        <div style="margin-top: 20px; padding: 15px; background-color: #f9fafb; border-radius: 6px; text-align: center;">
          <p style="color: #6b7280; font-size: 14px; margin: 0;">
            This is an automated message from ShiftPro. Please do not reply to this email.
          </p>
        </div>
      </div>
    `;

    const text = `
Leave Request Notification - ShiftPro

Hi ${managerName},

${employeeName} has submitted a new leave request that requires your approval:

Employee: ${employeeName}
Leave Type: ${leaveDetails.leaveType}
Start Date: ${formatDate(leaveDetails.startDate)}
End Date: ${formatDate(leaveDetails.endDate)}
${leaveDetails.reason ? `Reason: ${leaveDetails.reason}` : ''}

Please review and approve or decline this request in the ShiftPro system.

This is an automated message from ShiftPro.
    `;

    return await this.sendEmail({
      to: managerEmail,
      subject: `Leave Request - ${employeeName}`,
      html,
      text
    });
  }

  static async sendUserAccountCreatedEmail(
    employeeEmail: string,
    employeeName: string,
    credentials: {
      username: string;
      password: string;
      loginUrl: string;
    }
  ): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #333; margin-bottom: 10px;">Welcome to ShiftPro!</h2>
          <p style="color: #666; margin: 0;">Your employee account has been created</p>
        </div>
        
        <div style="background-color: white; padding: 20px; border-radius: 8px; border: 1px solid #e9ecef;">
          <h3 style="color: #333; margin-top: 0;">Hello ${employeeName},</h3>
          
          <p style="color: #666; line-height: 1.6;">
            Your workspace administrator has created a user account for you in ShiftPro. 
            You can now log in to access your schedule, request time off, and manage your profile.
          </p>

          <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h4 style="color: #333; margin-top: 0;">Your Login Credentials:</h4>
            <p style="margin: 5px 0;"><strong>Username:</strong> ${credentials.username}</p>
            <p style="margin: 5px 0;"><strong>Password:</strong> ${credentials.password}</p>
            <p style="margin: 5px 0;"><strong>Login URL:</strong> <a href="${credentials.loginUrl}" style="color: #007bff;">${credentials.loginUrl}</a></p>
          </div>

          <p style="color: #666; line-height: 1.6;">
            For security reasons, please change your password after your first login. 
            You can do this by going to your Profile settings.
          </p>

          <div style="margin: 30px 0;">
            <a href="${credentials.loginUrl}" 
               style="background-color: #007bff; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Login to ShiftPro
            </a>
          </div>

          <p style="color: #999; font-size: 14px; margin-top: 30px;">
            If you have any questions, please contact your workspace administrator.
          </p>
        </div>
      </div>
    `;

    const text = `
Welcome to ShiftPro!

Hello ${employeeName},

Your workspace administrator has created a user account for you in ShiftPro. 
You can now log in to access your schedule, request time off, and manage your profile.

Your Login Credentials:
Username: ${credentials.username}
Password: ${credentials.password}
Login URL: ${credentials.loginUrl}

For security reasons, please change your password after your first login. 
You can do this by going to your Profile settings.

If you have any questions, please contact your workspace administrator.
    `;

    return this.sendEmail({
      to: employeeEmail,
      subject: 'Welcome to ShiftPro - Your Account Details',
      html,
      text
    });
  }

  static async sendPasswordResetEmail(
    employeeEmail: string,
    employeeName: string,
    credentials: {
      username: string;
      newPassword: string;
      loginUrl: string;
    }
  ): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #333; margin-bottom: 10px;">Password Reset</h2>
          <p style="color: #666; margin: 0;">Your password has been reset</p>
        </div>
        
        <div style="background-color: white; padding: 20px; border-radius: 8px; border: 1px solid #e9ecef;">
          <h3 style="color: #333; margin-top: 0;">Hello ${employeeName},</h3>
          
          <p style="color: #666; line-height: 1.6;">
            Your password has been reset by your workspace administrator. 
            You can now log in using your new temporary password.
          </p>

          <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
            <h4 style="color: #333; margin-top: 0;">Your Login Credentials:</h4>
            <p style="margin: 5px 0;"><strong>Username:</strong> ${credentials.username}</p>
            <p style="margin: 5px 0;"><strong>New Password:</strong> ${credentials.newPassword}</p>
            <p style="margin: 5px 0;"><strong>Login URL:</strong> <a href="${credentials.loginUrl}" style="color: #007bff;">${credentials.loginUrl}</a></p>
          </div>

          <p style="color: #666; line-height: 1.6;">
            For security reasons, please change your password after logging in. 
            You can do this by going to your Profile settings.
          </p>

          <div style="margin: 30px 0;">
            <a href="${credentials.loginUrl}" 
               style="background-color: #007bff; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Login to ShiftPro
            </a>
          </div>

          <p style="color: #999; font-size: 14px; margin-top: 30px;">
            If you did not request this password reset, please contact your workspace administrator immediately.
          </p>
        </div>
      </div>
    `;

    const text = `
Password Reset

Hello ${employeeName},

Your password has been reset by your workspace administrator. 
You can now log in using your new temporary password.

Your Login Credentials:
Username: ${credentials.username}
New Password: ${credentials.newPassword}
Login URL: ${credentials.loginUrl}

For security reasons, please change your password after logging in. 
You can do this by going to your Profile settings.

If you did not request this password reset, please contact your workspace administrator immediately.
    `;

    return this.sendEmail({
      to: employeeEmail,
      subject: 'ShiftPro - Password Reset',
      html,
      text
    });
  }

  // Forgot password email
  static async sendForgotPasswordEmail(
    userEmail: string,
    userName: string,
    resetUrl: string
  ): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
          <h2 style="color: #333; margin-bottom: 10px;">Password Reset Request</h2>
          <p style="color: #666; margin: 0;">Reset your ShiftPro password</p>
        </div>
        
        <div style="background-color: white; padding: 20px; border-radius: 8px; border: 1px solid #e9ecef;">
          <h3 style="color: #333; margin-top: 0;">Hello ${userName},</h3>
          
          <p style="color: #666; line-height: 1.6;">
            We received a request to reset the password for your ShiftPro account. 
            If you made this request, click the button below to reset your password.
          </p>

          <div style="margin: 30px 0; text-align: center;">
            <a href="${resetUrl}" 
               style="background-color: #007bff; color: white; padding: 12px 24px; 
                      text-decoration: none; border-radius: 5px; display: inline-block;">
              Reset Password
            </a>
          </div>

          <p style="color: #666; line-height: 1.6;">
            This password reset link will expire in 1 hour for security reasons.
          </p>

          <p style="color: #666; line-height: 1.6;">
            If you can't click the button above, copy and paste this URL into your browser:
            <br>
            <a href="${resetUrl}" style="color: #007bff; word-break: break-all;">${resetUrl}</a>
          </p>

          <p style="color: #999; font-size: 14px; margin-top: 30px;">
            If you did not request a password reset, please ignore this email. 
            Your password will remain unchanged.
          </p>
        </div>
      </div>
    `;

    const text = `
Password Reset Request

Hello ${userName},

We received a request to reset the password for your ShiftPro account. 
If you made this request, click the link below to reset your password:

${resetUrl}

This password reset link will expire in 1 hour for security reasons.

If you did not request a password reset, please ignore this email. 
Your password will remain unchanged.

Best regards,
The ShiftPro Team
    `;

    return this.sendEmail({
      to: userEmail,
      subject: "Reset Your ShiftPro Password",
      html,
      text,
    });
  }

static async sendUsernameReminderEmail(
  userEmail: string,
  userName: string,
  userPassword: string,
  loginUrl: string
): Promise<boolean> {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
      <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
        <h2 style="color: #333; margin-bottom: 10px;">Account Credentials Reminder</h2>
        <p style="color: #666; margin: 0;">Here are your ShiftPro login details</p>
      </div>
      
      <div style="background-color: white; padding: 20px; border-radius: 8px; border: 1px solid #e9ecef;">
        <h3 style="color: #333; margin-top: 0;">Hello,</h3>
        
        <p style="color: #666; line-height: 1.6;">
          As requested, we are resending your ShiftPro login credentials so you can access your account.
        </p>

        <div style="background-color: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
          <h4 style="color: #333; margin-top: 0;">Your Login Credentials:</h4>
          <p style="margin: 5px 0;"><strong>Username:</strong> ${userName}</p>
          <p style="margin: 5px 0;"><strong>Password:</strong> ${userPassword}</p>
          <p style="margin: 5px 0;"><strong>Login URL:</strong> 
            <a href="${loginUrl}" style="color: #007bff;">${loginUrl}</a>
          </p>
        </div>

        <p style="color: #666; line-height: 1.6;">
          For security reasons, please change your password after logging in,
          especially if you believe someone else may have access to this email.
        </p>

        <div style="margin: 30px 0;">
          <a href="${loginUrl}" 
            style="background-color: #007bff; color: white; padding: 12px 24px;
                   text-decoration: none; border-radius: 5px; display: inline-block;">
            Login to ShiftPro
          </a>
        </div>

        <p style="color: #999; font-size: 14px; margin-top: 30px;">
          If you did not request these credentials, please contact your workspace administrator immediately.
        </p>
      </div>
    </div>
  `;

  const text = `
Your Account Credentials 

Hello,

As requested, here are your ShiftPro login details:

Username: ${userName}
Password: ${userPassword}
Login URL: ${loginUrl}

For security reasons, please change your password after logging in.

If you did not request these credentials, please contact your workspace administrator immediately.

Best regards,
The ShiftPro Team
  `;

  return this.sendEmail({
    to: userEmail,
    subject: "ShiftPro – Your Login Credentials Reminder",
    html,
    text,
  });
}

}




