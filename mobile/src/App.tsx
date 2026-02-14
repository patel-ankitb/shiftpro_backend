import { Route, Router, Switch } from 'wouter'
import HomePage from './pages/HomePage'
import ClockInPage from './pages/ClockInPage'
import ClockOutPage from './pages/ClockOutPage'
import AdminConfigPage from './pages/AdminConfigPage'

function App() {
  return (
    <div className="kiosk-mode bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
      <Router>
        <Switch>
          <Route path="/" component={HomePage} />
          <Route path="/clock-in" component={ClockInPage} />
          <Route path="/clock-out" component={ClockOutPage} />
          <Route path="/admin" component={AdminConfigPage} />
          <Route>
            <div className="text-center">
              <h1 className="text-2xl font-bold text-gray-800">Page Not Found</h1>
              <a href="/" className="text-blue-600 hover:underline">Go Home</a>
            </div>
          </Route>
        </Switch>
      </Router>
    </div>
  )
}

export default App