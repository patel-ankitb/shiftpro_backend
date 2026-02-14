# Google OAuth Setup Guide for ShiftPro

## Overview

ShiftPro now supports Google OAuth authentication, allowing users to sign in and sign up using their Google accounts. This guide explains how to configure Google OAuth for your deployment.

## Prerequisites

1. A Google Cloud Platform account
2. ShiftPro application deployed and running

## Step 1: Create Google Cloud Project

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API or Google Identity API

## Step 2: Configure OAuth Consent Screen

1. Navigate to "APIs & Services" > "OAuth consent screen"
2. Choose "External" for user type (unless you have a Google Workspace domain)
3. Fill in the required information:
   - App name: "ShiftPro"
   - User support email: Your email
   - App logo: (optional)
   - App domain: Your domain
   - Authorized domains: Add your Replit domain (e.g., yourapp.replit.app)
   - Developer contact information: Your email

## Step 3: Create OAuth 2.0 Credentials

1. Navigate to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth 2.0 Client IDs"
3. Choose "Web application" as the application type
4. Configure the settings:
   - Name: "ShiftPro Web Client"
   - Authorized JavaScript origins:
     - `https://yourapp.replit.app` (replace with your actual domain)
     - `http://localhost:5000` (for local development)
   - Authorized redirect URIs:
     - `https://yourapp.replit.app/api/auth/google/callback`
     - `http://localhost:5000/api/auth/google/callback`

## Step 4: Configure Environment Variables

After creating the OAuth client, you'll receive a Client ID and Client Secret. Add these to your Replit environment:

1. In your Replit project, go to "Secrets" (lock icon in sidebar)
2. Add the following secrets:
   ```
   GOOGLE_CLIENT_ID=your_google_client_id_here
   GOOGLE_CLIENT_SECRET=your_google_client_secret_here
   SESSION_SECRET=your_random_session_secret_here
   ```

### Generating a Session Secret

For the session secret, generate a random string. You can use:
```bash
openssl rand -base64 32
```
Or use any random string generator.

## Step 5: Test the Implementation

1. Restart your Replit application
2. Navigate to your ShiftPro homepage
3. You should see "Continue with Google" buttons on both login and signup forms
4. Click the button to test the Google OAuth flow

## How It Works

### For New Users

When a user signs in with Google for the first time:

1. They're redirected to Google's OAuth consent screen
2. After granting permission, they're redirected back to ShiftPro
3. A new user account is created with their Google profile information
4. They're logged in automatically

### For Existing Users

If a user with the same email address already exists:
- The Google account is linked to the existing user account
- They can sign in with either their original credentials or Google OAuth

### User Data Stored

From Google OAuth, ShiftPro stores:
- Email address
- First name
- Last name
- Profile picture URL
- Google ID (for future logins)

## Security Features

- OAuth sessions are secured with HTTP-only cookies
- Sessions expire after 24 hours
- Google ID is stored separately and linked to user accounts
- All OAuth redirects are validated

## Troubleshooting

### "Google OAuth not configured" Error

This means the environment variables are not set correctly. Ensure:
- `GOOGLE_CLIENT_ID` is set
- `GOOGLE_CLIENT_SECRET` is set
- Both values are correct (no extra spaces)

### "Redirect URI Mismatch" Error

This means the redirect URI in your Google Cloud Console doesn't match your actual domain:
- Check that your authorized redirect URIs include your current domain
- Ensure the protocol (http/https) matches

### Users Can't Complete OAuth Flow

- Verify your OAuth consent screen is published (not in testing mode)
- Check that your app domain is correctly configured
- Ensure your Replit app is publicly accessible

## Local Development

For local development:

1. Add `http://localhost:5000` to authorized origins
2. Add `http://localhost:5000/api/auth/google/callback` to redirect URIs
3. Set the same environment variables in your local `.env` file

## Production Deployment

For production:

1. Update authorized origins and redirect URIs with your production domain
2. Ensure environment variables are set in your production environment
3. Test the complete OAuth flow in production

## Support

If you encounter issues:

1. Check the browser console for JavaScript errors
2. Check your server logs for authentication errors
3. Verify all environment variables are correctly set
4. Ensure your Google Cloud project has the necessary APIs enabled

The Google OAuth integration is now ready to use in your ShiftPro application!