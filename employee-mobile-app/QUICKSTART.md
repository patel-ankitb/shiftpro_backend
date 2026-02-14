# ShiftPro Employee Mobile App - Quick Start Guide

## What's Been Built

A complete **React Native mobile application** using the latest **Expo SDK** that allows employees to:

✅ **Login** securely with their ShiftPro credentials  
✅ **View Schedule** - See assigned shifts in a calendar view  
✅ **Track Time** - View work history and total hours  
✅ **Manage Leave** - Request leave and check approval status  
✅ **View Profile** - See employee details and leave balances  

## Features Highlights

### 🔐 Secure Authentication
- Session-based authentication with your existing backend
- Encrypted local storage for credentials
- Automatic session management

### 📅 Schedule Management
- Interactive calendar showing shifts
- Role badges for managers and admins
- Pull-to-refresh for latest updates
- Color-coded shift statuses

### ⏱️ Time Tracking
- View all time entries with dates
- See total hours worked per period
- Clock-in/out times with break tracking
- Approval status indicators

### 🌴 Leave Requests
- Apply for annual, sick, or personal leave
- Track request status (pending/approved/rejected)
- View leave balances
- Add optional reason for leave

### 👤 Profile
- View personal information
- See employment details
- Check leave allowances
- Logout functionality

## Installation Steps

### 1. Install Dependencies

```bash
cd employee-mobile-app
npm install
```

### 2. Configure Backend Connection

Create a `.env` file:

```bash
cp .env.example .env
```

Edit `.env` and set your backend URL:

```env
API_URL=http://YOUR_IP_ADDRESS:5000
```

**Important:** Use your computer's IP address, not `localhost`, so your mobile device can connect!

To find your IP:
- **macOS/Linux**: `ifconfig | grep "inet " | grep -v 127.0.0.1`
- **Windows**: `ipconfig` (look for IPv4 Address)

### 3. Start the App

```bash
npm start
```

This opens the Expo development server with a QR code.

### 4. Run on Your Phone

**Install Expo Go:**
- **iOS**: Download from App Store
- **Android**: Download from Google Play

**Scan the QR Code:**
- **iOS**: Use your Camera app
- **Android**: Use the Expo Go app

The app will load on your device!

### 5. Login

Use any employee credentials from your ShiftPro system:
- **Email**: employee@example.com
- **Password**: their password

## Testing Different Roles

The app adapts based on user role:

**Employee Role:**
- See only their own data
- Apply for leave
- View personal schedule and time entries

**Manager Role:**
- All employee features
- See "Manager" badge in schedule
- Backend provides expanded access

**Workspace Admin:**
- Full access to all features
- See "Admin" badge in schedule
- Complete workplace visibility

## Project Structure

```
employee-mobile-app/
├── src/
│   ├── screens/              # Main app screens
│   │   ├── LoginScreen.tsx   # Email/password login
│   │   ├── ScheduleScreen.tsx # Calendar with shifts
│   │   ├── TimeEntriesScreen.tsx # Work history
│   │   ├── LeaveManagementScreen.tsx # Leave requests
│   │   └── ProfileScreen.tsx # Employee profile
│   ├── navigation/           # Tab navigation
│   ├── contexts/            # Auth context for state
│   ├── services/            # API service layer
│   ├── components/          # Reusable components
│   └── types/              # TypeScript types
├── App.tsx                 # Main entry point
└── package.json           # Dependencies
```

## API Integration

The app connects to your existing backend APIs:

- `POST /api/auth/login` - Authentication
- `GET /api/shifts` - Get employee shifts
- `GET /api/time-entries` - Get time tracking data
- `GET /api/leave-requests` - Get leave requests
- `POST /api/leave-requests` - Submit new leave request
- `GET /api/leave-count` - Get leave balances
- `GET /api/employees/by-user/:id` - Get employee profile

All with proper authentication and role-based access control!

## Troubleshooting

### Can't Connect to Backend

**Problem:** App shows connection errors

**Solution:**
1. Ensure your computer and phone are on the same WiFi network
2. Check that the backend is running (`npm run dev` from main workspace)
3. Verify the IP address in `.env` is correct
4. Try accessing `http://YOUR_IP:5000/api/health` in your phone's browser

### App Crashes on Login

**Problem:** App crashes after entering credentials

**Solution:**
1. Check backend server logs for errors
2. Verify the employee account exists in the database
3. Ensure the password is correct
4. Check that all backend API endpoints are working

### No Shifts Showing

**Problem:** Calendar is empty

**Solution:**
1. Verify shifts are scheduled for the employee in the backend
2. Check workplace privacy settings
3. Pull down to refresh the screen
4. Check the selected date range

## Next Steps

### For Development
- Run `npm run android` for Android emulator
- Run `npm run ios` for iOS simulator (macOS only)
- Customize colors in screen stylesheets
- Add workplace branding

### For Production
- Build for App Store: `expo build:ios`
- Build for Play Store: `expo build:android`
- Configure app icons and splash screens
- Set up push notifications for shift reminders

## Support

For more detailed information:
- See `README.md` for feature overview
- See `SETUP.md` for detailed setup instructions
- Check [Expo Documentation](https://docs.expo.dev/) for framework help

## What's Working

✅ Full authentication flow  
✅ Schedule calendar with shift details  
✅ Time entries history with total hours  
✅ Leave request form and status tracking  
✅ Employee profile with leave balances  
✅ Role-based UI indicators  
✅ Pull-to-refresh on all screens  
✅ Loading states and error handling  
✅ Secure session management  
✅ TypeScript type safety  

Ready to use! 🎉
