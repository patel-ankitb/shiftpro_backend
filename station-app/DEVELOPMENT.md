# ShiftPro Station App - Development Guide

## Project Structure

```
station-app/
├── src/
│   ├── components/
│   │   ├── BiometricAuthComponent.tsx    # Fingerprint/Face ID authentication
│   │   ├── BiometricSetupComponent.tsx   # Biometric enrollment flow
│   │   └── PinAuthComponent.tsx          # PIN entry and validation
│   ├── context/
│   │   └── StationContext.tsx            # Station state management
│   ├── screens/
│   │   ├── AdminLoginScreen.tsx          # Manager/admin authentication
│   │   ├── EmployeeClockScreen.tsx       # Main time tracking interface
│   │   ├── EmployeeSetupScreen.tsx       # Employee auth setup flow
│   │   └── StationActivationScreen.tsx   # Initial station setup
│   └── services/
│       └── ApiService.ts                 # Backend communication
├── App.tsx                               # Main application entry
├── app.json                              # Expo configuration
├── package.json                          # Dependencies
└── README.md                             # Project documentation
```

## Development Setup

### Prerequisites
- Node.js 16 or higher
- npm or yarn
- Expo CLI (`npm install -g expo-cli`)
- For physical device testing:
  - Android: Enable USB debugging
  - iOS: Development provisioning profile

### Installation
```bash
cd station-app
npm install
```

### Development Commands
```bash
# Start development server
npm start

# Run on Android device/emulator
npm run android

# Run on iOS device/simulator
npm run ios

# Run in web browser (limited functionality)
npm run web
```

## Core Features

### 1. Station Activation
**File**: `StationActivationScreen.tsx`
- Admin/manager login required
- Station name configuration
- Workplace association
- Persistent station configuration

### 2. Authentication Methods
**Files**: `PinAuthComponent.tsx`, `BiometricAuthComponent.tsx`

#### PIN Authentication
- 4-6 digit personal identification
- Encrypted transmission to backend
- Failed attempt tracking
- Setup assistance flow

#### Biometric Authentication
- Fingerprint recognition
- Face ID support
- Device-only template storage
- Fallback to PIN option

### 3. Time Tracking
**File**: `EmployeeClockScreen.tsx`
- Clock In/Out functionality
- Break Start/End tracking
- Real-time status display
- Method-specific logging

### 4. Employee Setup
**File**: `EmployeeSetupScreen.tsx`
- Self-service authentication setup
- PIN configuration
- Biometric enrollment
- Progressive setup flow

## API Integration

The station app communicates with the main ShiftPro backend through dedicated endpoints:

### Authentication Endpoints
```
POST /api/station/auth/pin
POST /api/station/auth/fingerprint
POST /api/station/auth/face-id
```

### Time Tracking Endpoints
```
POST /api/station/clock-in
POST /api/station/clock-out
POST /api/station/break-start
POST /api/station/break-end
GET  /api/station/current-entry/:employeeId
```

### Setup Endpoints
```
PATCH /api/employees/:id/pin
PATCH /api/employees/:id/fingerprint
PATCH /api/employees/:id/face-id
```

## State Management

### StationContext
**File**: `StationContext.tsx`

Manages:
- Station configuration
- Current employee session
- Authentication state
- Time entry status

```typescript
interface StationState {
  isActivated: boolean;
  stationName: string;
  workplaceId: number | null;
  currentEmployee: Employee | null;
  currentTimeEntry: TimeEntry | null;
}
```

## Security Features

### Data Encryption
- PIN: Encrypted before transmission
- Biometric: Device-only storage, encrypted templates
- Station config: Secure local storage

### Authentication Flow
1. Station activation (admin required)
2. Employee authentication (PIN/biometric)
3. Time tracking operations
4. Secure session management

### Error Handling
- Network connectivity issues
- Authentication failures
- Invalid time operations
- Device permission errors

## Platform Considerations

### iOS
- Face ID requires `NSFaceIDUsageDescription` in Info.plist
- Touch ID requires `NSFingerprintUsageDescription`
- Background processing limitations

### Android
- Fingerprint requires `USE_FINGERPRINT` permission
- Face recognition uses BiometricManager
- Background app restrictions

## Testing Strategy

### Unit Tests
- Authentication components
- API service methods
- State management logic
- Utility functions

### Integration Tests
- Authentication flows
- Time tracking operations
- Error scenarios
- Offline functionality

### Device Testing
- Multiple device sizes
- Different Android versions
- Various iOS devices
- Biometric hardware variations

## Performance Optimization

### Memory Management
- Proper component unmounting
- Image optimization
- Background task cleanup

### Network Efficiency
- Request caching
- Retry mechanisms
- Offline queue
- Compression

### Battery Optimization
- Efficient background processing
- Screen timeout handling
- Location services optimization

## Deployment

### Development Build
```bash
expo build:android --type apk
expo build:ios --type simulator
```

### Production Build
```bash
expo build:android --type app-bundle
expo build:ios --type archive
```

### Distribution
- Internal testing: Expo Development Build
- Beta testing: TestFlight (iOS), Google Play Console (Android)
- Production: App Store and Google Play Store

## Troubleshooting

### Common Issues

#### Authentication Failures
- Check network connectivity
- Verify API endpoint availability
- Validate employee active status
- Confirm biometric enrollment

#### Time Entry Errors
- Verify employee not already clocked in
- Check for existing active entries
- Validate workplace association
- Confirm location permissions

#### Setup Problems
- Ensure device biometric enrollment
- Check app permissions
- Verify backend API availability
- Validate employee credentials

### Debug Tools
- React Native Debugger
- Flipper integration
- Expo DevTools
- Network request monitoring

## Contributing

### Code Style
- TypeScript strict mode
- ESLint configuration
- Prettier formatting
- Component prop types

### Git Workflow
- Feature branches
- Pull request reviews
- Conventional commits
- Automated testing

### Documentation
- Inline code comments
- API documentation
- User guides
- Technical specifications