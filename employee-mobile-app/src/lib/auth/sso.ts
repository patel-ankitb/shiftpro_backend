import * as WebBrowser from 'expo-web-browser';
import Constants from 'expo-constants';

// This is required for the auth session to work properly
WebBrowser.maybeCompleteAuthSession();

/**
 * Start SSO authentication flow using expo-auth-session
 * This properly handles the OAuth flow with correct redirects
 */
export async function startGoogleSSO(): Promise<string | null> {
  try {
    const discovery = {
      authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth',
    };

    const API_URL = Constants.expoConfig?.extra?.API_URL || '';
    console.log("🚀 ~ startGoogleSSO ~ API_URL:", API_URL)
    const GOOGLE_CLIENT_ID = Constants.expoConfig?.extra?.GOOGLE_CLIENT_ID || '';
    
    const redirectUri = `${API_URL}/api/auth/google/mobile-callback`;
    
    const authUrl = 
      `https://accounts.google.com/o/oauth2/v2/auth` +
      `?client_id=${GOOGLE_CLIENT_ID}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent('openid profile email')}` +
      `&access_type=offline` +
      `&prompt=select_account` +
      `&state=employee`;

    console.log('Starting Google SSO with URL:', authUrl);
    console.log('Redirect URI:', redirectUri);

    // Open auth session - this will handle the redirect back to the app
    const result = await WebBrowser.openAuthSessionAsync(
      authUrl,
      `shiftpro://redirect`
    );

    console.log('Auth session result:', result);

    if (result.type !== 'success') {
      console.log('Auth session was not successful:', result.type);
      return null;
    }

    // Extract token from the redirect URL
    const url = result.url;
    const query = url.split('?')[1];
    if (!query) {
      console.log('No query parameters in redirect URL');
      return null;
    }

    const params = new URLSearchParams(query);
    const token = params.get('token');
    const error = params.get('error');

    if (error) {
      console.error('SSO Error from backend:', error);
      throw new Error(error);
    }

    return token;
  } catch (error) {
    console.error('Google SSO Error:', error);
    throw error;
  }
}

export async function startMicrosoftSSO(): Promise<string | null> {
  try {
    const API_URL = Constants.expoConfig?.extra?.API_URL || '';
    const MICROSOFT_CLIENT_ID = Constants.expoConfig?.extra?.MICROSOFT_CLIENT_ID || '';
    
    const redirectUri = `${API_URL}/api/auth/microsoft/mobile-callback`;
    
    const authUrl = 
      `https://login.microsoftonline.com/common/oauth2/v2.0/authorize` +
      `?client_id=${MICROSOFT_CLIENT_ID}` +
      `&redirect_uri=${encodeURIComponent(redirectUri)}` +
      `&response_type=code` +
      `&scope=${encodeURIComponent('openid profile email offline_access user.read')}` +
      `&prompt=select_account` +
      `&state=employee`;

    console.log('Starting Microsoft SSO with URL:', authUrl);
    console.log('Redirect URI:', redirectUri);

    const result = await WebBrowser.openAuthSessionAsync(
      authUrl,
      `shiftpro://redirect`
    );

    console.log('Auth session result:', result);

    if (result.type !== 'success') {
      console.log('Auth session was not successful:', result.type);
      return null;
    }

    const url = result.url;
    const query = url.split('?')[1];
    if (!query) {
      console.log('No query parameters in redirect URL');
      return null;
    }

    const params = new URLSearchParams(query);
    const token = params.get('token');
    const error = params.get('error');

    if (error) {
      console.error('SSO Error from backend:', error);
      throw new Error(error);
    }

    return token;
  } catch (error) {
    console.error('Microsoft SSO Error:', error);
    throw error;
  }
}
