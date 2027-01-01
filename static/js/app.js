// static/js/app.js
const { useState, useEffect, useRef } = React;

function announceAttendanceGreeting(employeeName) {
  if (!employeeName || !("speechSynthesis" in window)) return;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  try {
    window.speechSynthesis.cancel();
    const message = new SpeechSynthesisUtterance(`${greeting}, ${employeeName}. Welcome to Attendance-Sight.`);
    message.lang = "en-US";
    message.rate = 0.95;
    message.pitch = 1;
    window.speechSynthesis.speak(message);
  } catch (error) {
    console.warn("Voice greeting is unavailable in this browser.", error);
  }
}

function App() {
  const [activeTab, setActiveTab] = useState("kiosk");

  // Telemetry & Feed state
  const [fps, setFps] = useState(0.0);
  const [totalEnrolled, setTotalEnrolled] = useState(0);
  const [todayPresent, setTodayPresent] = useState(0);
  const [lateArrivals, setLateArrivals] = useState(0);
  const [recentEvents, setRecentEvents] = useState([]);
  const [systemStatus, setSystemStatus] = useState({
    camera_active: false,
    model_ready: false,
    ai_status: "starting",
    model_provider: "unavailable",
  });
  const [shiftPolicy, setShiftPolicy] = useState(null);
  const [setupModalOpen, setSetupModalOpen] = useState(false);
  const [setupDismissed, setSetupDismissed] = useState(false);

  // Modals
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);
  const [cctvModalOpen, setCctvModalOpen] = useState(false);
  const [selectedCardEmployee, setSelectedCardEmployee] = useState(null);
  const lastGreetedEventRef = useRef(null);


  useEffect(() => {
    Promise.all([
      fetch("/api/v1/attendance/shift_policy").then((response) => response.ok ? response.json() : null),
      fetch("/api/v1/stream/camera_source").then((response) => response.ok ? response.json() : null),
    ]).then(([shift, camera]) => {
      if (shift) setShiftPolicy(shift);
      if ((!shift?.configured || !camera?.configured) && !setupDismissed) setSetupModalOpen(true);
    }).catch((error) => console.error("Could not check camera and shift setup.", error));
  }, [setupDismissed]);

  // Poll or WebSocket Telemetry
  useEffect(() => {
    let ws = null;
    let pollInterval = null;

    try {
      const loc = window.location;
      const wsProtocol = loc.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${wsProtocol}//${loc.host}/api/v1/stream/ws`;

      ws = new WebSocket(wsUrl);
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          setSystemStatus({
            camera_active: !!data.camera_active,
            model_ready: !!data.model_ready,
            ai_status: data.ai_status || "starting",
            model_provider: data.model_provider || "unavailable",
          });
          if (data.fps !== undefined) setFps(data.fps);
        } catch (e) {
          console.error("WS Parse error:", e);
        }
      };

      ws.onerror = () => {
        startPolling();
      };
    } catch (e) {
      startPolling();
    }

    function startPolling() {
      if (pollInterval) return;
      pollInterval = setInterval(fetchLiveStatus, 2500);
    }

    async function fetchLiveStatus() {
      try {
        const res = await fetch("/api/v1/stream/live_status");
        if (res.ok) {
          const data = await res.json();
          setSystemStatus({
            camera_active: !!data.camera_active,
            model_ready: !!data.model_ready,
            ai_status: data.ai_status || "starting",
            model_provider: data.model_provider || "unavailable",
          });
          if (data.fps !== undefined) setFps(data.fps);
          if (data.total_enrolled !== undefined) setTotalEnrolled(data.total_enrolled);
          if (data.today_present !== undefined) setTodayPresent(data.today_present);
          if (data.greeting_event && data.greeting_event.event_id !== lastGreetedEventRef.current) {
            lastGreetedEventRef.current = data.greeting_event.event_id;
            announceAttendanceGreeting(data.greeting_event.name);
          }
          fetch("/api/v1/attendance/dashboard_kpis").then(r => r.ok ? r.json() : null).then(k => { if (k) setLateArrivals(k.late_arrivals || 0); }).catch(() => {});
          if (data.events) {
            setRecentEvents(data.events);
          }
        }
      } catch (e) {
        // ignore network jitter
      }
    }

    fetchLiveStatus();
    startPolling();

    return () => {
      if (ws) ws.close();
      if (pollInterval) clearInterval(pollInterval);
    };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans selection:bg-indigo-500 selection:text-white">
      {/* Top Navbar */}
      <window.Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        totalEnrolled={totalEnrolled}
        onOpenSetup={() => { setSetupDismissed(true); setSetupModalOpen(true); }}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === "kiosk" && (
          <window.KioskSplitScreen
            fps={fps}
            totalEnrolled={totalEnrolled}
            todayPresent={todayPresent}
            lateArrivals={lateArrivals}
            recentEvents={recentEvents}
            cameraActive={systemStatus.camera_active}
            modelReady={systemStatus.model_ready}
            aiStatus={systemStatus.ai_status}
            modelProvider={systemStatus.model_provider}
            shiftPolicy={shiftPolicy}
            onOpenEnrollModal={() => setEnrollModalOpen(true)}
            onOpenCctvModal={() => setCctvModalOpen(true)}
          />
        )}

        {activeTab === "employees" && (
          <window.EmployeeDirectory onOpenEnrollModal={() => setEnrollModalOpen(true)} />
        )}

        {activeTab === "payroll" && (
          <window.PayrollSummary
            onViewCard={(empId, name, code) =>
              setSelectedCardEmployee({ id: empId, name, code })
            }
          />
        )}

        {activeTab === "daily" && <window.DailyRecords />}
        {activeTab === "rules" && <window.ShiftRules onOpenCctv={() => setCctvModalOpen(true)} onPolicyChange={setShiftPolicy} cameraActive={systemStatus.camera_active} />}
      </main>

      {/* Modals */}
      <window.MultiStepEnrollModal
        isOpen={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        onEnrollComplete={() => {
          fetch("/api/v1/stream/live_status")
            .then((r) => r.json())
            .then((d) => {
              if (d.total_enrolled !== undefined) setTotalEnrolled(d.total_enrolled);
            });
        }}
      />

      <window.CctvConfigModal
        isOpen={cctvModalOpen}
        onClose={() => setCctvModalOpen(false)}
      />

      <window.SetupWizard
        isOpen={setupModalOpen}
        onClose={() => { setSetupDismissed(true); setSetupModalOpen(false); }}
        onSaved={(shift) => setShiftPolicy(shift)}
      />

      <window.AttendanceCardModal
        employee={selectedCardEmployee}
        onClose={() => setSelectedCardEmployee(null)}
      />
    </div>
  );
}

// Render into DOM
const rootEl = document.getElementById("root");
if (rootEl) {
  const root = ReactDOM.createRoot(rootEl);
  root.render(<App />);
}
