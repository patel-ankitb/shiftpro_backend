import { useState } from 'react'
import { useLocation } from 'wouter'
import { motion } from 'framer-motion'
import { ArrowLeft, Settings, MapPin, Smartphone, Save, Check } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'

export default function AdminConfigPage() {
  const [, setLocation] = useLocation()
  const [deviceId, setDeviceId] = useState(localStorage.getItem('kiosk-device-id') || 'kiosk-001')
  const [locationId, setLocationId] = useState(localStorage.getItem('kiosk-location-id') || '1')
  const [saved, setSaved] = useState(false)

  const { data: locations } = useQuery({
    queryKey: ['locations'],
    queryFn: async () => {
      const response = await fetch('/api/locations')
      if (!response.ok) throw new Error('Failed to fetch locations')
      return response.json()
    }
  })

  const saveConfig = () => {
    localStorage.setItem('kiosk-device-id', deviceId)
    localStorage.setItem('kiosk-location-id', locationId)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <motion.div 
      initial={{ opacity: 0, x: 50 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -50 }}
      className="kiosk-card w-full max-w-lg"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => setLocation('/')}
          className="flex items-center space-x-2 text-gray-600 hover:text-gray-800"
        >
          <ArrowLeft size={24} />
          <span>Back</span>
        </button>
        <h1 className="text-2xl font-bold text-gray-800">Kiosk Settings</h1>
        <div className="w-16"></div>
      </div>

      <div className="space-y-6">
        {/* Device ID Configuration */}
        <div className="space-y-3">
          <label className="flex items-center space-x-2 text-gray-700 font-semibold">
            <Smartphone size={20} />
            <span>Device ID</span>
          </label>
          <input
            type="text"
            value={deviceId}
            onChange={(e) => setDeviceId(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Enter unique device identifier"
          />
          <p className="text-sm text-gray-500">
            Unique identifier for this kiosk device (e.g., kiosk-entrance-01)
          </p>
        </div>

        {/* Location Selection */}
        <div className="space-y-3">
          <label className="flex items-center space-x-2 text-gray-700 font-semibold">
            <MapPin size={20} />
            <span>Location</span>
          </label>
          <select
            value={locationId}
            onChange={(e) => setLocationId(e.target.value)}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select a location</option>
            {locations?.map((location: any) => (
              <option key={location.id} value={location.id.toString()}>
                {location.name}
              </option>
            ))}
          </select>
          <p className="text-sm text-gray-500">
            The workplace location where this kiosk is installed
          </p>
        </div>

        {/* Current Configuration Display */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="font-semibold text-gray-700 mb-3">Current Configuration</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Device ID:</span>
              <span className="font-mono text-gray-800">{deviceId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Location ID:</span>
              <span className="font-mono text-gray-800">{locationId}</span>
            </div>
            {locations && (
              <div className="flex justify-between">
                <span className="text-gray-600">Location Name:</span>
                <span className="text-gray-800">
                  {locations.find((loc: any) => loc.id.toString() === locationId)?.name || 'Not selected'}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Save Button */}
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={saveConfig}
          disabled={saved}
          className={`w-full flex items-center justify-center space-x-2 py-4 rounded-lg font-semibold transition-colors ${
            saved 
              ? 'bg-green-500 text-white' 
              : 'bg-blue-500 hover:bg-blue-600 text-white'
          }`}
        >
          {saved ? (
            <>
              <Check size={20} />
              <span>Configuration Saved!</span>
            </>
          ) : (
            <>
              <Save size={20} />
              <span>Save Configuration</span>
            </>
          )}
        </motion.button>

        {/* Instructions */}
        <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
          <h3 className="font-semibold text-blue-800 mb-2">Setup Instructions:</h3>
          <ul className="text-blue-700 space-y-1 text-sm">
            <li>• Set a unique Device ID for each kiosk terminal</li>
            <li>• Select the correct location where this kiosk is installed</li>
            <li>• Click Save to apply the configuration</li>
            <li>• Configuration is saved locally on this device</li>
            <li>• Test clock in/out functionality after setup</li>
          </ul>
        </div>

        {/* System Information */}
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="font-semibold text-gray-700 mb-3">System Information</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">App Version:</span>
              <span className="text-gray-800">1.0.0</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Device Type:</span>
              <span className="text-gray-800">Time Tracking Kiosk</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Last Updated:</span>
              <span className="text-gray-800">{new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  )
}