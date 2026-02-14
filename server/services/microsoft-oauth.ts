import passport from 'passport';
import { Strategy as MicrosoftStrategy } from 'passport-microsoft';
import { storage } from '../storage';
import { WorkplaceSetupService } from './workplace-setup';
import type { User } from '@shared/schema';

export interface MicrosoftProfile {
  id: string;
  displayName: string;
  name: { familyName: string; givenName: string };
  emails: Array<{ value: string; type: string }>;
  photos?: Array<{ value: string }>;
  _json: any;
}

export function setupMicrosoftOAuth() {
  if (!process.env.MICROSOFT_CLIENT_ID || !process.env.MICROSOFT_CLIENT_SECRET) {
    console.warn('Microsoft OAuth not configured - missing environment variables');
    return;
  }
 
  console.log("setupMicrosoftOAuth called")
  passport.use(new MicrosoftStrategy({
    clientID: process.env.MICROSOFT_CLIENT_ID,
    clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
    callbackURL: `https://${process.env.DOMAIN}/api/auth/microsoft/callback`,
    scope: ['user.read'],
    tenant: 'common', // Or specific tenant ID if single-tenant app
    authorizationURL: 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize',
    tokenURL: 'https://login.microsoftonline.com/common/oauth2/v2.0/token',
  }, async (accessToken: string, refreshToken: string, profile: MicrosoftProfile, done: (err: any, user?: any) => void) => {
    try {
      // Find user by Microsoft ID using the existing googleId field (or a new field if strict separation needed)
      // For now, checks googleId field or email to link accounts
      // Ideally, we should rename googleId to a generic providerId in the future, or add microsoftId

      let user = await storage.getUserByGoogleId(profile.id); // Reusing googleId column as generic provider ID for now
      
      if (user) {
        return done(null, user);
      }
      
      // Check if user exists with this email
      const email = profile.emails && profile.emails.length > 0 ? profile.emails[0].value : null;
      if (email) {
        user = await storage.getUserByEmail(email);
        if (user) {
          // Link account
          return done(null, user);
        }
      }
      
      if (!email) {
        return done(new Error('No email provided by Microsoft'));
      }
      
      // Create workplace for new user
      const workplaceName = `${profile.name.givenName || profile.displayName}'s Workplace`;
      const workplace = await storage.createWorkplace({
        name: workplaceName,
        numberOfEmployees: null,
        contactNumber: '',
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

      // Create new user
      user = await storage.createUser({
        workplaceId: workplace.id,
        email,
        googleId: profile.id, // Store MS ID in googleId column for now (or authProviderId if refactored)
        firstName: profile.name.givenName || profile.displayName.split(' ')[0],
        lastName: profile.name.familyName || profile.displayName.split(' ').slice(1).join(' '),
        profilePicture: undefined, // MS Graph photo handling is complex, skip for MVP
        authProvider: 'microsoft',
        role: 'workspace_admin'
      });

      // Setup defaults
      const { locations } = await WorkplaceSetupService.createWorkplaceWithDefaults(
        workplace.id,
        user.id,
      );

      // Create employee record
      await storage.createEmployee({
        workplaceId: workplace.id,
        userId: user.id,
        firstName: user.firstName || 'Admin',
        lastName: user.lastName || 'User',
        phone: '',
        address: '',
        emergencyContact: '',
        employmentType: 'full-time',
        hourlyRate: '25.00',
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

      await storage.createDefaultSettings(workplace.id);
      
      return done(null, user);
    } catch (error) {
      return done(error);
    }
  }));
}


export async function verifyMicrosoftAccessToken(token: string) {
  try {
    const response = await fetch('https://graph.microsoft.com/v1.0/me', {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
    
    if (!response.ok) {
      throw new Error('Failed to verify token');
    }
    
    const data = await response.json();
    // Normalize to match Google structure roughly or just return data
    return {
      ...data,
      email: data.mail || data.userPrincipalName,
    };
  } catch (error) {
    console.error('Error verifying Microsoft access token:', error);
    return null;
  }
}

export function isMicrosoftOAuthEnabled(): boolean {
  return !!(process.env.MICROSOFT_CLIENT_ID && process.env.MICROSOFT_CLIENT_SECRET);
}
