import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { apiRequest } from '@/lib/queryClient'
import { Clock, User, Smartphone, MapPin, CheckCircle, XCircle } from 'lucide-react'
import { useToast } from '@/hooks/use-toast'

export default function MobileKioskDemo() {
  const [selectedAction, setSelectedAction] = useState<'clock-in' | 'clock-out'>('clock-in')
  const [pin, setPin] = useState('')
  const [deviceId] = useState('demo-kiosk-001')
  const [locationId] = useState('1')
  const [employeeInfo, setEmployeeInfo] = useState<any>(null)
  const { toast } = useToast()
  const queryClient = useQueryClient()

  // Fetch employees for reference
  const { data: employees } = useQuery({
    queryKey: ['/api/employees'],
    queryFn: async () => {
      const response = await fetch('/api/employees')
      if (!response.ok) throw new Error('Failed to fetch employees')
      return response.json()
    }
  })

  // Fetch active time entries
  const { data: activeEntries, refetch: refetchActiveEntries } = useQuery({
    queryKey: ['/api/time-entries/active'],
    queryFn: async () => {
      const response = await fetch('/api/time-entries/active')
      if (!response.ok) throw new Error('Failed to fetch active entries')
      return response.json()
    }
  })

  // Employee lookup by PIN
  const lookupMutation = useMutation({
    mutationFn: async (pin: string) => {
      const response = await fetch('/api/employees/lookup-by-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin })
      })
      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || 'Employee not found')
      }
      return response.json()
    },
    onSuccess: (data) => {
      setEmployeeInfo(data)
      toast({
        title: "Employee Found",
        description: `Welcome ${data.firstName} ${data.lastName}!`,
      })
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      })
      setEmployeeInfo(null)
    }
  })

  // Clock-in mutation
  const clockInMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest('/api/time-entries/clock-in', 'POST', data);
    },
    onSuccess: () => {
      toast({
        title: "Clock-In Successful",
        description: `${employeeInfo?.firstName} has been clocked in.`,
      })
      resetForm()
      refetchActiveEntries()
      queryClient.invalidateQueries({ queryKey: ['/api/time-entries'] })
    },
    onError: (error: Error) => {
      toast({
        title: "Clock-In Failed",
        description: error.message,
        variant: "destructive"
      })
    }
  })

  // Clock-out mutation
  const clockOutMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest('/api/time-entries/clock-out', 'POST', data);
    },
    onSuccess: () => {
      toast({
        title: "Clock-Out Successful",
        description: `${employeeInfo?.firstName} has been clocked out.`,
      })
      resetForm()
      refetchActiveEntries()
      queryClient.invalidateQueries({ queryKey: ['/api/time-entries'] })
    },
    onError: (error: Error) => {
      toast({
        title: "Clock-Out Failed",
        description: error.message,
        variant: "destructive"
      })
    }
  })

  const resetForm = () => {
    setPin('')
    setEmployeeInfo(null)
  }

  const handlePinSubmit = () => {
    if (pin.length === 4) {
      lookupMutation.mutate(pin)
    }
  }

  const handleTimeAction = () => {
    if (!employeeInfo) return

    const timestamp = new Date().toISOString()
    const data = {
      employeeId: employeeInfo.id,
      method: 'pin',
      deviceId,
      locationId: parseInt(locationId),
      [selectedAction === 'clock-in' ? 'clockIn' : 'clockOut']: timestamp
    }

    if (selectedAction === 'clock-in') {
      clockInMutation.mutate(data)
    } else {
      clockOutMutation.mutate(data)
    }
  }

  const demoEmployees = employees?.slice(0, 4).map((emp: any) => ({
    ...emp,
    pin: emp.id === 1 ? '1234' : emp.id === 2 ? '5678' : emp.id === 3 ? '9999' : '0000'
  })) || []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Mobile Kiosk Demo</h1>
        <p className="text-muted-foreground">
          Test the mobile time tracking system with PIN authentication
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Kiosk Interface */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smartphone className="h-5 w-5" />
              Kiosk Interface
            </CardTitle>
            <CardDescription>
              Simulates the mobile kiosk interface for employees
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Action Selection */}
            <div className="flex gap-2">
              <Button
                variant={selectedAction === 'clock-in' ? 'default' : 'outline'}
                onClick={() => setSelectedAction('clock-in')}
                className="flex-1"
              >
                Clock In
              </Button>
              <Button
                variant={selectedAction === 'clock-out' ? 'default' : 'outline'}
                onClick={() => setSelectedAction('clock-out')}
                className="flex-1"
              >
                Clock Out
              </Button>
            </div>

            {/* Device Info */}
            <div className="bg-muted p-3 rounded-lg text-sm">
              <div className="flex items-center gap-2 mb-1">
                <Smartphone className="h-4 w-4" />
                <span className="font-medium">Device: {deviceId}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4" />
                <span className="font-medium">Location: Main Store</span>
              </div>
            </div>

            {/* PIN Entry */}
            <div className="space-y-2">
              <label className="text-sm font-medium">Enter 4-digit PIN</label>
              <div className="flex gap-2">
                <Input
                  type="password"
                  placeholder="PIN"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.slice(0, 4))}
                  maxLength={4}
                  className="flex-1"
                />
                <Button 
                  onClick={handlePinSubmit}
                  disabled={pin.length !== 4 || lookupMutation.isPending}
                >
                  {lookupMutation.isPending ? 'Looking up...' : 'Verify'}
                </Button>
              </div>
            </div>

            {/* Employee Info */}
            {employeeInfo && (
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                    {employeeInfo.firstName[0]}{employeeInfo.lastName[0]}
                  </div>
                  <div>
                    <p className="font-semibold">{employeeInfo.firstName} {employeeInfo.lastName}</p>
                    <p className="text-sm text-muted-foreground">{employeeInfo.position}</p>
                    <p className="text-sm text-muted-foreground">{employeeInfo.department}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Time Action Button */}
            <Button
              onClick={handleTimeAction}
              disabled={!employeeInfo || clockInMutation.isPending || clockOutMutation.isPending}
              className="w-full"
              size="lg"
            >
              {clockInMutation.isPending || clockOutMutation.isPending 
                ? 'Processing...' 
                : `${selectedAction === 'clock-in' ? 'Clock In' : 'Clock Out'} Now`}
            </Button>

            <Button onClick={resetForm} variant="outline" className="w-full">
              Reset
            </Button>
          </CardContent>
        </Card>

        {/* Reference Data */}
        <div className="space-y-6">
          {/* Demo Employee PINs */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Demo Employee PINs
              </CardTitle>
              <CardDescription>
                Use these PINs to test the system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {demoEmployees.map((emp: any) => (
                  <div key={emp.id} className="flex justify-between items-center p-2 bg-muted rounded">
                    <span className="font-medium">{emp.firstName} {emp.lastName}</span>
                    <Badge variant="secondary" className="font-mono">{emp.pin}</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Currently Clocked In */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Currently Clocked In
              </CardTitle>
              <CardDescription>
                Employees with active time entries
              </CardDescription>
            </CardHeader>
            <CardContent>
              {activeEntries?.length > 0 ? (
                <div className="space-y-2">
                  {activeEntries.map((entry: any) => {
                    const employee = employees?.find((emp: any) => emp.id === entry.employeeId)
                    return (
                      <div key={entry.id} className="flex justify-between items-center p-2 bg-green-50 rounded">
                        <div>
                          <p className="font-medium">{employee?.firstName} {employee?.lastName}</p>
                          <p className="text-sm text-muted-foreground">
                            Since: {new Date(entry.clockIn).toLocaleTimeString()}
                          </p>
                        </div>
                        <Badge variant="default" className="bg-green-600">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Active
                        </Badge>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-4">
                  No employees currently clocked in
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>How to Use</CardTitle>
        </CardHeader>
        <CardContent>
          <ol className="list-decimal list-inside space-y-2 text-sm">
            <li>Select whether you want to test Clock In or Clock Out</li>
            <li>Enter one of the demo PINs from the reference table (e.g., 1234)</li>
            <li>Click "Verify" to authenticate the employee</li>
            <li>Once verified, click the Clock In/Out button to record the time entry</li>
            <li>Check the "Currently Clocked In" section to see active entries</li>
            <li>Use "Reset" to clear the form and test with different employees</li>
          </ol>
          <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
            <p className="text-sm"><strong>Note:</strong> This demo simulates the mobile kiosk interface. 
            In production, this would run on tablets/devices at workplace entrances with face recognition capabilities.</p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}