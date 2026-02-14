# Chargebee Automatic Configuration

This document explains how the ShiftPro application automatically configures Chargebee product families and plans on startup.

## How It Works

When the application starts, it automatically:

1. **Checks for Chargebee API credentials** (CHARGEBEE_SITE and CHARGEBEE_API_KEY)
2. **Scans existing Chargebee configuration** to detect missing product families and plans
3. **Auto-creates missing components** including:
   - Product Family: "ShiftPro Workforce Management"
   - Plans: All pricing tiers in AUD with 20% annual discounts

## Environment Variables Required

To enable automatic Chargebee configuration, add these to your `.env` file:

```env
CHARGEBEE_SITE=your-chargebee-site-name
CHARGEBEE_API_KEY=your-chargebee-api-key
```

## Product Family Configuration

The system creates the following product family:

- **ID**: `shiftpro-workforce-management`
- **Name**: ShiftPro Workforce Management
- **Description**: Comprehensive workforce scheduling and payroll management solutions for Australian businesses

## Plans Configuration

The system automatically creates these plans in AUD:

### Free Plan
- **ID**: `shiftpro-free-aud`
- **Price**: $0 AUD/month
- **Limits**: 5 employees, 1 location
- **Features**: Basic scheduling, time clocking, mobile app

### Starter Plans
- **Monthly**: `shiftpro-starter-monthly-aud` - $25 AUD/month
- **Annual**: `shiftpro-starter-annual-aud` - $20 AUD/month (20% off)
- **Limits**: 20 employees, 1 location
- **Features**: Full scheduling, timesheets, shift reminders

### Business Plans
- **Monthly**: `shiftpro-business-monthly-aud` - $60 AUD/month
- **Annual**: `shiftpro-business-annual-aud` - $48 AUD/month (20% off)
- **Limits**: 100 employees, 5 locations
- **Features**: Advanced reporting, payroll integration, leave management

### Enterprise Plans
- **Monthly**: `shiftpro-enterprise-monthly-aud` - $80 AUD/month
- **Annual**: `shiftpro-enterprise-annual-aud` - $64 AUD/month (20% off)
- **Limits**: 300 employees, unlimited locations
- **Features**: Full feature set including integrations, SSO, geofencing

## Startup Logs

When the application starts, you'll see logs like:

```
🚀 Starting Chargebee initialization...
🔧 Auto-configuring missing Chargebee components...
📦 Creating product family...
📋 Creating missing plans...
✅ Created plan: Starter Monthly
✅ Created plan: Starter Annual
...
✅ Chargebee initialization completed: auto-configured
```

## Manual Configuration Endpoint

You can also trigger configuration manually via API:

```bash
POST /api/billing/configure-chargebee
```

## Troubleshooting

### Mock Mode
If Chargebee credentials are not provided, the system runs in mock mode:
```
⚠️ Chargebee API credentials not configured. Using mock mode.
```

### Configuration Errors
Check the startup logs for detailed error messages if configuration fails.

### Verification
After configuration, verify in your Chargebee dashboard:
1. Product Families > ShiftPro Workforce Management
2. Plans > All 7 plans should be visible with correct pricing in AUD

## Implementation Details

The auto-configuration system:
- Runs once on application startup
- Checks existing configuration to avoid duplicates
- Creates only missing components
- Handles errors gracefully without blocking application startup
- Provides detailed logging for troubleshooting

This ensures your Chargebee billing is always properly configured without manual intervention.