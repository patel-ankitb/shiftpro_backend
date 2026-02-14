import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { storage } from '../storage';
import { WorkplaceSetupService } from './workplace-setup';
import type { User } from '@shared/schema';

export interface GoogleProfile {
  id: string;
  emails: Array<{ value: string; verified: boolean }>;
  name: { familyName: string; givenName: string };
  photos: Array<{ value: string }>;
}

export function setupGoogleOAuth() {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    console.warn('Google OAuth not configured - missing environment variables');
    return;
  }

  passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    callbackURL: `https://${process.env.DOMAIN}/api/auth/google/callback`
  }, async (accessToken, refreshToken, profile, done) => {
    try {
      const googleProfile = profile as GoogleProfile;
      let user = await storage.getUserByGoogleId(googleProfile.id);
      
      if (user) {
        // Update last login
        return done(null, user);
      }
      
      // Check if user exists with this email
      const email = googleProfile.emails[0]?.value;
      if (email) {
        user = await storage.getUserByEmail(email);
        if (user) {
          // Link Google account to existing user
          // Note: This would need an update method in storage
          return done(null, user);
        }
      }
      
      // Create new user with Google account
      if (!email) {
        return done(new Error('No email provided by Google'));
      }
      
      // Create workplace for the new Google OAuth user
      const workplaceName = `${googleProfile.name.givenName}'s Workplace`;
      const workplace = await storage.createWorkplace({
        name: workplaceName,
        numberOfEmployees: null,
        contactNumber: '', // User can update later
        streetAddress: '',
        city: '',
        state: '',
        country: 'Australia',
        postcode: '',
        industry: 'other',
        settings: {
          timezone: 'Australia/Melbourne',
          currency: 'AUD',
          workWeekStart: 'monday',
        },
      });

      // Create the user with workplace reference
      user = await storage.createUser({
        workplaceId: workplace.id,
        email,
        googleId: googleProfile.id,
        firstName: googleProfile.name.givenName,
        lastName: googleProfile.name.familyName,
        profilePicture: googleProfile.photos[0]?.value,
        authProvider: 'google',
        role: 'workspace_admin'
      });

      // Set up default workplace data (departments, locations, shift types, etc.)
      const { locations } = await WorkplaceSetupService.createWorkplaceWithDefaults(
        workplace.id,
        user.id,
      );

      // Create an employee record for the workspace admin
      await storage.createEmployee({
        workplaceId: workplace.id,
        userId: user.id,
        firstName: googleProfile.name.givenName,
        lastName: googleProfile.name.familyName,
        phone: '',
        address: '',
        emergencyContact: '',
        employmentType: 'full-time',
        hourlyRate: '25.00', // Default rate
        dayRate: null,
        salary: null,
        payRateType: 'hourly',
        taxRate: '20.00',
        chargeOutRate: null,
        holidayAllowance: 20,
        sickAllowance: 10,
        position: 'Workspace Administrator',
        department: 'Management',
        locationId: locations[0].id,
        startDate: new Date(),
        isActive: true,
        weeklyHours: 40,
      });

      // Configure default settings for new workplace
      await storage.createDefaultSettings(workplace.id);
      
      return done(null, user);
    } catch (error) {
      return done(error);
    }
  }));
}

export async function verifyGoogleToken(token: string) {
  const { OAuth2Client } = await import('google-auth-library');
  const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);
  
  const ticket = await client.verifyIdToken({
      idToken: token,
      audience: [
        process.env.GOOGLE_CLIENT_ID!,
         // Add iOS and Android client IDs here if they differ
        //  process.env.IOS_CLIENT_ID,
        //  process.env.ANDROID_CLIENT_ID
      ].filter(Boolean) as string[], 
  });
  
  const payload = ticket.getPayload();
  return payload;
}


export async function verifyGoogleAccessToken(token: string) {
  try {
    const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${token}`);
    if (!response.ok) {
      throw new Error('Failed to verify token');
    }
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error verifying Google access token:', error);
    return null;
  }
}

export function isGoogleOAuthEnabled(): boolean {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}
