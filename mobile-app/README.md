# ShiftPro Mobile App

A React Native mobile application for employee time tracking with PIN-based and face recognition authentication.

## Features

- **Time Tracking**: Clock in/out with precise time tracking
- **Break Management**: Start and end breaks with accurate time logging
- **Dual Authentication**: PIN codes and face recognition for secure access
- **Employee Profiles**: View and manage personal information
- **Time History**: Complete time tracking history with filtering
- **Settings**: Customizable app preferences and connectivity options

## Tech Stack

- **React Native**: Cross-platform mobile development
- **Expo**: Development platform and build tools
- **TypeScript**: Type-safe development
- **React Navigation**: Native navigation patterns
- **Expo Camera**: Camera access for face recognition
- **AsyncStorage**: Local data persistence

## Getting Started

### Prerequisites

- Node.js 16 or higher
- Expo CLI: `npm install -g @expo/cli`
- iOS Simulator (Mac) or Android Studio (Windows/Mac/Linux)

### Installation

1. Navigate to the mobile app directory:
   ```bash
   cd mobile-app
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm start
   ```

4. Run on your preferred platform:
   - iOS: `npm run ios`
   - Android: `npm run android`
   - Web: `npm run web`

### Configuration

Update the server URL in `src/services/ApiService.ts`:

```typescript
const BASE_URL = 'https://your-server-domain.com'; // Replace with your server URL
```

## Authentication Methods

### PIN Authentication
- 4-6 digit PIN codes
- Secure local validation
- Quick access for trusted devices

### Face Recognition
- Uses Expo Face Detector
- Real-time face detection and verification
- Secure biometric authentication

## API Integration

The app connects to your ShiftPro backend server for:
- Employee authentication
- Time entry management
- Profile data synchronization
- Break tracking

## Building for Production

### Android
```bash
npm run build:android
```

### iOS
```bash
npm run build:ios
```

### Both Platforms
```bash
npm run build:all
```

## Key Components

- **ClockInOutScreen**: Main time tracking interface
- **BreakScreen**: Break management functionality
- **ProfileScreen**: Employee profile and face registration
- **HistoryScreen**: Time tracking history and analytics
- **SettingsScreen**: App configuration and preferences
- **FaceRecognition**: Camera-based face detection component

## Security Features

- Face data is processed locally and securely transmitted
- PIN codes are validated server-side
- All API communications use secure protocols
- Local data is encrypted in AsyncStorage

## Development

### Project Structure
```
mobile-app/
├── src/
│   ├── components/        # Reusable components
│   ├── screens/          # Main app screens
│   └── services/         # API and data services
├── assets/               # App icons and images
├── App.tsx              # Main app component
└── package.json         # Dependencies and scripts
```

### Adding New Features

1. Create new screen components in `src/screens/`
2. Add navigation routes in `App.tsx`
3. Extend API service in `src/services/ApiService.ts`
4. Update type definitions as needed

## Troubleshooting

### Common Issues

**Camera permissions**: Ensure camera permissions are granted in device settings

**Network connectivity**: Verify server URL and network connection

**Face detection not working**: Check lighting conditions and camera quality

**Build errors**: Clear Metro cache: `npx react-native start --reset-cache`

## License

MIT License - see the main project license for details.