# ShiftPro Employee Mobile App

A React Native mobile application for employees to manage their work schedules, time entries, and leave requests.

## Features

- **Authentication** - Secure login with email/password
- **My Schedule** - View assigned shifts and team schedules (based on privacy settings)
- **Time Entries** - Track work hours and view history
- **Leave Management** - Apply for leave and track approval status
- **Profile** - View employee details and manage settings

## Tech Stack

- React Native with Expo
- TypeScript
- React Navigation
- Axios for API calls
- AsyncStorage & SecureStore for local data

## Getting Started

### Prerequisites
- Node.js 16 or higher
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)
- Mobile device with Expo Go app installed

### Installation

1. Navigate to the employee-mobile-app directory:
```bash
cd employee-mobile-app
```

2. Install dependencies:
```bash
npm install
```

3. Configure the backend API URL:
   - Copy `.env.example` to `.env`
   - Update `API_URL` with your backend server URL
   - **Important**: When testing on a physical device, use your computer's IP address, not localhost
   - Example: `API_URL=http://192.168.1.100:5000`

4. Start the development server:
```bash
npm start
```

5. Run on your device:
   - Install Expo Go app on your mobile device from App Store or Google Play
   - Scan the QR code from the terminal with your camera (iOS) or Expo Go app (Android)

### Testing Credentials
Use any employee account from your ShiftPro backend to login:
- Email: employee email from your system
- Password: the employee's password

## Development

- `npm start` - Start Expo development server
- `npm run android` - Run on Android device/emulator
- `npm run ios` - Run on iOS device/simulator
- `npm run web` - Run in web browser

## Role-Based Features

The app adapts based on user role:
- **Employee** - View own schedule, time entries, apply for leave
- **Manager** - All employee features + team management capabilities
- **Workspace Admin** - Full access to all workplace features
