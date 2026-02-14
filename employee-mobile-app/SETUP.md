# Setup Instructions

## Quick Start

This mobile app is part of the ShiftPro workspace management platform. Follow these steps to set it up:

### 1. Install Dependencies

From the `employee-mobile-app` directory, run:

```bash
npm install
```

This will install all required dependencies including:
- React Native & Expo
- React Navigation
- Axios for API calls
- Date utilities
- AsyncStorage & SecureStore for local data

### 2. Configure Backend Connection

Create a `.env` file from the example:

```bash
cp .env.example .env
```

Edit the `.env` file and set your backend URL:

```env
API_URL=http://YOUR_COMPUTER_IP:5000
```

**Important Notes:**
- Replace `YOUR_COMPUTER_IP` with your actual IP address (not localhost)
- The port should match your ShiftPro backend server port (default: 5000)
- To find your IP address:
  - **macOS/Linux**: Run `ifconfig | grep "inet " | grep -v 127.0.0.1`
  - **Windows**: Run `ipconfig` and look for IPv4 Address

### 3. Start the Development Server

```bash
npm start
```

This will:
- Start the Expo development server
- Display a QR code in the terminal
- Open a web interface with additional options

### 4. Run on Your Mobile Device

**Option A: Physical Device (Recommended)**
1. Install "Expo Go" from App Store (iOS) or Google Play (Android)
2. Scan the QR code:
   - **iOS**: Use the Camera app
   - **Android**: Use the Expo Go app
3. The app will load on your device

**Option B: Emulator/Simulator**
- **Android**: Press `a` in the terminal (requires Android Studio)
- **iOS**: Press `i` in the terminal (requires Xcode, macOS only)

### 5. Login

Use credentials from your ShiftPro system:
- Email: Any employee email from your backend
- Password: The employee's password

## Features Available

Once logged in, employees can:

✅ **Schedule** - View assigned shifts with calendar interface
✅ **Time Entries** - See work history and hours worked
✅ **Leave Management** - Request leave and track approval status
✅ **Profile** - View personal information and leave balances

## Troubleshooting

### Cannot connect to backend
- Ensure both your computer and mobile device are on the same WiFi network
- Check that the backend server is running (`npm run dev` from main workspace)
- Verify the IP address in `.env` is correct
- Make sure firewall allows connections on port 5000

### App crashes on login
- Check backend server logs for errors
- Verify the employee account exists in the database
- Ensure the backend API endpoints are accessible

### Calendar not showing shifts
- Check that shifts are scheduled for the employee in the backend
- Verify the workplace privacy settings allow viewing schedules
- Try refreshing the screen by pulling down

## Development Scripts

- `npm start` - Start development server
- `npm run android` - Run on Android device/emulator
- `npm run ios` - Run on iOS device/simulator
- `npm run web` - Run in web browser (limited functionality)

## Project Structure

```
employee-mobile-app/
├── src/
│   ├── screens/           # Main app screens
│   │   ├── LoginScreen.tsx
│   │   ├── ScheduleScreen.tsx
│   │   ├── TimeEntriesScreen.tsx
│   │   ├── LeaveManagementScreen.tsx
│   │   └── ProfileScreen.tsx
│   ├── navigation/        # Navigation configuration
│   ├── contexts/          # React contexts (Auth)
│   ├── services/          # API service layer
│   └── types/            # TypeScript type definitions
├── App.tsx               # Main app entry point
├── app.json             # Expo configuration
└── package.json         # Dependencies
```

## Next Steps

After testing the basic functionality:
1. Customize the app colors in screen stylesheets
2. Add workplace branding if needed
3. Configure push notifications for shift reminders
4. Build for production using `expo build`

For more information, visit [Expo Documentation](https://docs.expo.dev/)
