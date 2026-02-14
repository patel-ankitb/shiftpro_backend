import { Clock, Settings, User, LogIn, LogOut } from 'lucide-react'
import { useLocation } from 'wouter'
import { motion } from 'framer-motion'

export default function HomePage() {
  const [, setLocation] = useLocation()

  const currentTime = new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  })

  const currentDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
      className="kiosk-card w-full max-w-2xl"
    >
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-800 mb-2">ShiftPro Kiosk</h1>
        <p className="text-gray-600 text-lg">Employee Time Tracking</p>
        
        {/* Current Time & Date */}
        <div className="mt-6 p-4 bg-gray-50 rounded-lg">
          <div className="text-3xl font-mono font-bold text-blue-600">{currentTime}</div>
          <div className="text-gray-600 mt-1">{currentDate}</div>
        </div>
      </div>

      {/* Main Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setLocation('/clock-in')}
          className="flex flex-col items-center justify-center p-8 bg-green-500 hover:bg-green-600 text-white rounded-2xl shadow-lg transition-colors"
        >
          <LogIn size={48} className="mb-3" />
          <span className="text-2xl font-bold">Clock In</span>
          <span className="text-green-100 mt-1">Start your shift</span>
        </motion.button>

        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setLocation('/clock-out')}
          className="flex flex-col items-center justify-center p-8 bg-red-500 hover:bg-red-600 text-white rounded-2xl shadow-lg transition-colors"
        >
          <LogOut size={48} className="mb-3" />
          <span className="text-2xl font-bold">Clock Out</span>
          <span className="text-red-100 mt-1">End your shift</span>
        </motion.button>
      </div>

      {/* Bottom Actions */}
      <div className="flex justify-center space-x-4">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={() => setLocation('/admin')}
          className="flex items-center space-x-2 px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-lg transition-colors"
        >
          <Settings size={20} />
          <span>Admin Settings</span>
        </motion.button>
      </div>

      {/* Instructions */}
      <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h3 className="font-semibold text-blue-800 mb-2">How to use:</h3>
        <ul className="text-blue-700 space-y-1 text-sm">
          <li>• Use your 4-digit PIN or face scan to clock in/out</li>
          <li>• Make sure to clock in when you arrive</li>
          <li>• Remember to clock out when leaving</li>
          <li>• Contact your manager if you have any issues</li>
        </ul>
      </div>
    </motion.div>
  )
}