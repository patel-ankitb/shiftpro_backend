# ShiftPro Station App

A dedicated mobile application for workplace time tracking terminals, built with React Native and Expo.

## Overview

The ShiftPro Station App transforms tablets and mobile devices into dedicated time tracking terminals for workplaces. It supports multiple authentication methods including PIN, fingerprint, and Face ID, providing a secure and user-friendly way for employees to clock in/out and manage breaks.

## Key Features

### 🔐 Multi-Modal Authentication
- **PIN Authentication**: 4-6 digit personal identification
- **Fingerprint Recognition**: Secure biometric authentication
- **Face ID Support**: Advanced facial recognition (iOS)
- **Setup Assistance**: Self-service authentication enrollment

### ⏰ Time Tracking
- **Clock In/Out**: Simple tap-to-track functionality
- **Break Management**: Start and end breaks seamlessly
- **Real-time Status**: Live display of current time entry status
- **Method Logging**: Track which authentication method was used

### 👥 Employee Management
- **Workplace Integration**: Connects to ShiftPro main system
- **Employee Lookup**: Quick access to workplace employee roster
- **Profile Display**: Show employee information upon authentication
- **Status Tracking**: Real-time employee clock status

### 🏢 Station Management
- **Admin Setup**: Initial station configuration by managers
- **Workplace Association**: Link station to specific workplace
- **Persistent Configuration**: Station settings saved locally
- **Multi-workplace Support**: Support for multiple workplace deployments

## Technical Stack

- **Framework**: React Native with Expo
- **Language**: TypeScript
- **Navigation**: React Navigation v6
- **Authentication**: Expo Local Authentication
- **Storage**: Expo Secure Store + AsyncStorage
- **API**: REST integration with ShiftPro backend
- **Platforms**: iOS and Android

## Project Structure

```
station-app/
├── src/
│   ├── components/          # Reusable UI components
│   │   ├── BiometricAuthComponent.tsx
│   │   ├── BiometricSetupComponent.tsx
│   │   └── PinAuthComponent.tsx
│   ├── context/            # State management
│   │   └── StationContext.tsx
│   ├── screens/            # Main application screens
│   │   ├── AdminLoginScreen.tsx
│   │   ├── EmployeeClockScreen.tsx
│   │   ├── EmployeeSetupScreen.tsx
│   │   └── StationActivationScreen.tsx
│   └── services/           # External integrations
│       └── ApiService.ts
├── App.tsx                 # Application entry point
├── app.json               # Expo configuration
├── package.json           # Dependencies and scripts
├── DEVELOPMENT.md         # Developer guide
└── README.md             # This file
```

## Getting Started

### Prerequisites
- Node.js 16+
- Expo CLI (`npm install -g expo-cli`)
- Physical device or emulator for testing

### Installation
```bash
cd station-app
npm install
```

### Development
```bash
# Start development server
npm start

# Run on Android
npm run android

# Run on iOS  
npm run ios
```

### Building
```bash
# Android APK
npm run build:android-apk

# iOS Archive
npm run build:ios
```

## Usage Flow

### 1. Initial Setup (Admin/Manager)
1. Launch the station app
2. Admin authentication required
3. Configure station name and workplace
4. Station ready for employee use

### 2. Employee Authentication Setup
1. Employee accesses setup screen
2. Chooses preferred authentication method(s)
3. Enrolls PIN, fingerprint, or Face ID
4. Setup complete and ready to clock in

### 3. Daily Time Tracking
1. Employee authenticates using chosen method
2. Clock in to start work day
3. Start/end breaks as needed
4. Clock out at end of shift
5. All entries logged with authentication method

## API Integration

The station app communicates with the ShiftPro backend through dedicated endpoints:

### Station Authentication
- `POST /api/station/auth/pin` - PIN-based authentication
- `POST /api/station/auth/fingerprint` - Fingerprint authentication  
- `POST /api/station/auth/face-id` - Face ID authentication

### Time Tracking
- `POST /api/station/clock-in` - Start work session
- `POST /api/station/clock-out` - End work session
- `POST /api/station/break-start` - Begin break period
- `POST /api/station/break-end` - End break period
- `GET /api/station/current-entry/:employeeId` - Get current time entry

### Employee Setup
- `PATCH /api/employees/:id/pin` - Set/update PIN
- `PATCH /api/employees/:id/fingerprint` - Set/update fingerprint
- `PATCH /api/employees/:id/face-id` - Set/update Face ID

## Security Features

### Data Protection
- Biometric templates stored locally on device only
- PINs encrypted before transmission
- Secure local storage for station configuration
- No sensitive data cached unnecessarily

### Authentication Flow
- Multi-factor authentication support
- Failed attempt tracking and lockout
- Secure session management
- Method-specific audit trails

### Privacy Compliance
- Minimal data collection
- Local biometric processing
- Secure communication with backend
- User consent for biometric enrollment

## Platform Considerations

### iOS
- Requires Face ID/Touch ID usage descriptions
- Supports iPad landscape orientation
- Background processing limitations
- App Store deployment ready

### Android
- Biometric permission handling
- Multiple device size support
- Background app optimization
- Google Play Store ready

## Testing

A comprehensive test interface is available at `test-station-api.html` for backend API testing.

### Test Scenarios
- Admin authentication
- Employee PIN setup and authentication
- Time entry operations (clock in/out, breaks)
- Error handling and edge cases
- Offline functionality

## Deployment

### Development Testing
- Use Expo Development Build for testing
- Install on physical devices for biometric testing
- Test network connectivity scenarios

### Production Deployment
- Build signed APK/IPA files
- Deploy through enterprise distribution or app stores
- Configure backend URL for production environment
- Set up device management for station devices

## Support

For technical support or feature requests:
- Check DEVELOPMENT.md for detailed implementation guide
- Review API documentation in main ShiftPro project
- Test endpoints using the provided test interface
- Contact development team for assistance

## License

This application is part of the ShiftPro SaaS platform. All rights reserved.