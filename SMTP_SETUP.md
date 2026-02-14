# SMTP Email Configuration Guide

This guide explains how to configure the SMTP email service for ShiftPro.

## Required Environment Variables

The following environment variables must be set for the email service to work:

```bash
SMTP_HOST=smtp.gmail.com           # Your SMTP server hostname
SMTP_PORT=587                      # SMTP server port
SMTP_SECURE=false                  # Use SSL/TLS (true for 465, false for others)
SMTP_USER=your-email@gmail.com     # SMTP authentication username
SMTP_PASS=your-app-password        # SMTP authentication password
SMTP_FROM_EMAIL=noreply@company.com # Default sender email (optional)
```

## Common SMTP Providers

### Gmail
```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password  # Use App Password, not regular password
```

**Note:** For Gmail, you need to:
1. Enable 2-factor authentication
2. Generate an App Password from your Google Account settings
3. Use the App Password as SMTP_PASS

### Outlook/Hotmail
```bash
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@outlook.com
SMTP_PASS=your-password
```

### Yahoo
```bash
SMTP_HOST=smtp.mail.yahoo.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@yahoo.com
SMTP_PASS=your-app-password  # Use App Password
```

### Custom SMTP Server
```bash
SMTP_HOST=smtp.yourdomain.com
SMTP_PORT=587                    # or 465 for SSL
SMTP_SECURE=false               # true if using port 465
SMTP_USER=your-username
SMTP_PASS=your-password
```

## Port Configuration

- **Port 587**: STARTTLS (set SMTP_SECURE=false)
- **Port 465**: SSL/TLS (set SMTP_SECURE=true)
- **Port 25**: Unencrypted (not recommended)

## Security Considerations

1. **Never use your regular email password** - Use App Passwords when available
2. **Use environment variables** - Never hardcode credentials in your code
3. **Enable 2FA** - For email providers that support it
4. **Use SSL/TLS** - Always encrypt email transmission

## Testing Your Configuration

After setting up your environment variables, the application will automatically validate the configuration on startup. Check the console logs for any configuration errors.

## Email Features

The SMTP service supports all existing email features:
- Shift reminder emails
- Schedule published notifications
- Leave request notifications
- User account creation emails
- Password reset emails

## Troubleshooting

### Common Issues

1. **Authentication Failed**
   - Check your username and password
   - Use App Passwords for Gmail/Yahoo
   - Verify 2FA is enabled if required

2. **Connection Timeout**
   - Check SMTP_HOST and SMTP_PORT
   - Verify firewall settings
   - Try different ports (587, 465, 25)

3. **SSL/TLS Errors**
   - Verify SMTP_SECURE setting matches your port
   - Use false for port 587, true for port 465

4. **From Address Issues**
   - Some providers require the from address to match your account
   - Set SMTP_FROM_EMAIL to match your SMTP_USER

### Environment Variables Not Set
If you see the error "Missing required SMTP environment variables", make sure all required variables are set:
- SMTP_HOST
- SMTP_PORT
- SMTP_USER
- SMTP_PASS

## Migration from SendGrid

The SMTP service maintains the same interface as the previous SendGrid implementation. All existing email functionality will continue to work without code changes.

**Note:** Template support is not available with basic SMTP. The system will log a warning if templates are used but will still send the email using the HTML/text content.