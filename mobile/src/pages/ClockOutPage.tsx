import { useState, useRef, useEffect } from 'react'
import { useLocation } from 'wouter'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, User, Camera, Check, X, Scan, Clock } from 'lucide-react'
import { useMutation, useQuery } from '@tanstack/react-query'

interface Employee {
  id: number
  firstName: string
  lastName: string
  profilePhoto?: string
  clockInPin?: string
}

interface TimeEntry {
  id: number
  employeeId: number
  clockIn: string
  clockOut?: string
  status: string
}

interface ClockOutData {
  employeeId: number
  method: 'pin' | 'face_scan'
  deviceId: string
  locationId: number
}

export default function ClockOutPage() {
  const [, setLocation] = useLocation()
  const [authMethod, setAuthMethod] = useState<'pin' | 'face_scan' | null>(null)
  const [pin, setPin] = useState('')
  const [status, setStatus] = useState<'idle' | 'authenticating' | 'success' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [employee, setEmployee] = useState<Employee | null>(null)
  const [activeTimeEntry, setActiveTimeEntry] = useState<TimeEntry | null>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isScanning, setIsScanning] = useState(false)

  // Get device configuration
  const deviceId = localStorage.getItem('kiosk-device-id') || 'kiosk-001'
  const locationId = parseInt(localStorage.getItem('kiosk-location-id') || '1')

  const { data: employees } = useQuery({
    queryKey: ['employees'],
    queryFn: async () => {
      const response = await fetch('/api/employees')
      if (!response.ok) throw new Error('Failed to fetch employees')
      return response.json()
    }
  })

  const { data: activeTimeEntries } = useQuery({
    queryKey: ['active-time-entries'],
    queryFn: async () => {
      const response = await fetch('/api/time-entries/active')
      if (!response.ok) throw new Error('Failed to fetch active time entries')
      return response.json()
    }
  })

  const clockOutMutation = useMutation({
    mutationFn: async (data: ClockOutData) => {
      const response = await fetch('/api/time-entries/clock-out', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...data,
          clockOut: new Date().toISOString()
        }),
      })
      if (!response.ok) throw new Error('Clock out failed')
      return response.json()
    },
    onSuccess: () => {
      setStatus('success')
      setMessage('Clock out successful!')
      setTimeout(() => {
        setLocation('/')
      }, 3000)
    },
    onError: (error: Error) => {
      setStatus('error')
      setMessage(error.message || 'Clock out failed')
      setTimeout(() => {
        setStatus('idle')
        setMessage('')
      }, 3000)
    }
  })

  const authenticatePin = async () => {
    if (pin.length !== 4) {
      setStatus('error')
      setMessage('PIN must be 4 digits')
      setTimeout(() => {
        setStatus('idle')
        setMessage('')
      }, 2000)
      return
    }

    setStatus('authenticating')
    
    // Find employee by PIN
    const foundEmployee = employees?.find((emp: Employee) => emp.clockInPin === pin)
    if (foundEmployee) {
      // Check if employee has active time entry
      const activeEntry = activeTimeEntries?.find((entry: TimeEntry) => 
        entry.employeeId === foundEmployee.id && entry.status === 'active'
      )
      
      if (activeEntry) {
        setEmployee(foundEmployee)
        setActiveTimeEntry(activeEntry)
        clockOutMutation.mutate({
          employeeId: foundEmployee.id,
          method: 'pin',
          deviceId,
          locationId
        })
      } else {
        setStatus('error')
        setMessage('No active clock-in found')
        setTimeout(() => {
          setStatus('idle')
          setMessage('')
          setPin('')
        }, 2000)
      }
    } else {
      setStatus('error')
      setMessage('Invalid PIN')
      setTimeout(() => {
        setStatus('idle')
        setMessage('')
        setPin('')
      }, 2000)
    }
  }

  const startFaceScan = async () => {
    setAuthMethod('face_scan')
    setIsScanning(true)
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'user' } 
      })
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
      
      // Simulate face recognition (In real implementation, this would use face recognition API)
      setTimeout(() => {
        // For demo purposes, find first employee with active time entry
        const activeEntry = activeTimeEntries?.[0]
        if (activeEntry && employees) {
          const demoEmployee = employees.find((emp: Employee) => emp.id === activeEntry.employeeId)
          if (demoEmployee) {
            setEmployee(demoEmployee)
            setActiveTimeEntry(activeEntry)
            clockOutMutation.mutate({
              employeeId: demoEmployee.id,
              method: 'face_scan',
              deviceId,
              locationId
            })
          }
        } else {
          setStatus('error')
          setMessage('No active clock-in found or face not recognized')
          setTimeout(() => {
            setStatus('idle')
            setMessage('')
            setIsScanning(false)
            setAuthMethod(null)
          }, 2000)
        }
        
        // Stop camera
        stream.getTracks().forEach(track => track.stop())
        setIsScanning(false)
      }, 3000)
      
    } catch (error) {
      setStatus('error')
      setMessage('Camera access denied')
      setIsScanning(false)
      setAuthMethod(null)
      setTimeout(() => {
        setStatus('idle')
        setMessage('')
      }, 2000)
    }
  }

  const addDigit = (digit: string) => {
    if (pin.length < 4) {
      setPin(prev => prev + digit)
    }
  }

  const clearPin = () => {
    setPin('')
  }

  const removeDigit = () => {
    setPin(prev => prev.slice(0, -1))
  }

  const formatDuration = (clockIn: string) => {
    const start = new Date(clockIn)
    const now = new Date()
    const diff = now.getTime() - start.getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    return `${hours}h ${minutes}m`
  }

  useEffect(() => {
    if (pin.length === 4 && authMethod === 'pin') {
      authenticatePin()
    }
  }, [pin])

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
        <h1 className="text-2xl font-bold text-gray-800">Clock Out</h1>
        <div className="w-16"></div>
      </div>

      <AnimatePresence mode="wait">
        {status === 'success' && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="text-center mb-6"
          >
            <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <Check size={40} className="text-white" />
            </div>
            <h2 className="text-xl font-bold text-green-600">Goodbye!</h2>
            {employee && (
              <div className="space-y-2">
                <p className="text-gray-600">{employee.firstName} {employee.lastName}</p>
                {activeTimeEntry && (
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <div className="flex items-center justify-center space-x-2 text-blue-600">
                      <Clock size={16} />
                      <span className="text-sm">Shift Duration: {formatDuration(activeTimeEntry.clockIn)}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
            <p className="text-green-600 mt-2">{message}</p>
          </motion.div>
        )}

        {status === 'error' && (
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="text-center mb-6"
          >
            <div className="w-20 h-20 bg-red-500 rounded-full flex items-center justify-center mx-auto mb-4">
              <X size={40} className="text-white" />
            </div>
            <p className="text-red-600">{message}</p>
          </motion.div>
        )}

        {(status === 'idle' || status === 'authenticating') && !authMethod && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="space-y-6"
          >
            <div className="text-center mb-8">
              <h2 className="text-xl font-semibold text-gray-700 mb-2">Choose Authentication Method</h2>
              <p className="text-gray-500">How would you like to clock out?</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setAuthMethod('pin')}
                className="flex flex-col items-center justify-center p-6 bg-blue-500 hover:bg-blue-600 text-white rounded-xl shadow-lg transition-colors"
              >
                <User size={32} className="mb-3" />
                <span className="text-lg font-semibold">PIN Code</span>
                <span className="text-blue-100 text-sm">Enter your 4-digit PIN</span>
              </motion.button>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={startFaceScan}
                className="flex flex-col items-center justify-center p-6 bg-purple-500 hover:bg-purple-600 text-white rounded-xl shadow-lg transition-colors"
              >
                <Camera size={32} className="mb-3" />
                <span className="text-lg font-semibold">Face Scan</span>
                <span className="text-purple-100 text-sm">Use facial recognition</span>
              </motion.button>
            </div>

            {/* Show active employees info */}
            {activeTimeEntries && activeTimeEntries.length > 0 && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <h3 className="text-sm font-semibold text-blue-800 mb-2">Currently Clocked In:</h3>
                <div className="text-blue-700 text-sm">
                  {activeTimeEntries.length} employee{activeTimeEntries.length !== 1 ? 's' : ''} currently working
                </div>
              </div>
            )}
          </motion.div>
        )}

        {authMethod === 'pin' && status !== 'success' && status !== 'error' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-700 mb-4">Enter Your PIN</h2>
              
              {/* PIN Display */}
              <div className="flex justify-center space-x-2 mb-6">
                {[0, 1, 2, 3].map((index) => (
                  <div
                    key={index}
                    className={`w-12 h-12 border-2 rounded-lg flex items-center justify-center text-xl font-bold ${
                      pin.length > index 
                        ? 'bg-red-500 text-white border-red-500' 
                        : 'border-gray-300'
                    }`}
                  >
                    {pin.length > index && '●'}
                  </div>
                ))}
              </div>

              {/* Number Pad */}
              <div className="grid grid-cols-3 gap-4 max-w-xs mx-auto">
                {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
                  <motion.button
                    key={digit}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.9 }}
                    onClick={() => addDigit(digit.toString())}
                    className="pin-button"
                    disabled={status === 'authenticating'}
                  >
                    {digit}
                  </motion.button>
                ))}
                
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={clearPin}
                  className="pin-button bg-red-100 hover:bg-red-200 text-red-600"
                >
                  Clear
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={() => addDigit('0')}
                  className="pin-button"
                  disabled={status === 'authenticating'}
                >
                  0
                </motion.button>
                
                <motion.button
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  onClick={removeDigit}
                  className="pin-button bg-gray-200 hover:bg-gray-300"
                >
                  ←
                </motion.button>
              </div>
            </div>
          </motion.div>
        )}

        {authMethod === 'face_scan' && isScanning && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            <div className="text-center">
              <h2 className="text-xl font-semibold text-gray-700 mb-4">Face Recognition</h2>
              <div className="face-scan-frame w-64 h-48 mx-auto mb-4">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover rounded-lg"
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Scan size={32} className="text-red-500 animate-pulse" />
                </div>
              </div>
              <p className="text-gray-600">Please look at the camera</p>
              <div className="flex items-center justify-center space-x-2 mt-2">
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
                <span className="text-red-600">Scanning...</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {status === 'authenticating' && (
        <div className="text-center mt-4">
          <div className="inline-flex items-center space-x-2">
            <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse"></div>
            <span className="text-red-600">Authenticating...</span>
          </div>
        </div>
      )}
    </motion.div>
  )
}