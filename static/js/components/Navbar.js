// static/js/components/Navbar.js
window.Navbar = function Navbar({ activeTab, setActiveTab, totalEnrolled, onOpenSetup }) {
  const [timeStr, setTimeStr] = React.useState("");
  const [dateStr, setDateStr] = React.useState("");

  React.useEffect(() => {
    function updateClock() {
      const now = new Date();
      setTimeStr(now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true }));
      setDateStr(now.toLocaleDateString("en-CA"));
    }
    updateClock();
    const interval = setInterval(updateClock, 1000);
    return () => clearInterval(interval);
  }, []);

  const navItems = [
    { id: "kiosk", label: "Live Attendance", icon: "camera" },
    { id: "employees", label: `Employees (${totalEnrolled})`, icon: "users" },
    { id: "daily", label: "Daily Records", icon: "calendar-days" },
    { id: "payroll", label: "Monthly Reports", icon: "file-text" },
    { id: "rules", label: "Shift Rules", icon: "clock-3" },
  ];

  return (
    <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur-md sticky top-0 z-40 shadow-sm">
      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 min-h-[72px] py-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        {/* Brand */}
        <div className="flex items-center space-x-3">
          <img src="/static/attendance-sight-logo.svg" alt="Attendance-Sight" className="w-40 sm:w-48 h-auto object-contain" />
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-sky-50 text-sky-700 border border-sky-200">
                ATTENDANCE
              </span>
            </div>
            <p className="hidden sm:block text-xs text-slate-500">Private, on-device attendance</p>
          </div>
        </div>

        {/* Center Nav Tabs */}
        {/* System HUD Status */}
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2 sm:gap-3">
          {/* Live Clock */}
          <div className="hidden sm:flex items-center space-x-2 px-3 py-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 font-mono">
            <span className="text-slate-500">{dateStr}</span>
            <span className="text-indigo-600 font-semibold">{timeStr}</span>
          </div>
          <div className="pl-2 sm:pl-3 sm:border-l border-slate-200">
            <button
              type="button"
              onClick={onOpenSetup}
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
            >
              <i data-lucide="settings-2" className="h-4 w-4 text-slate-500"></i>
              <span>Camera & shift setup</span>
            </button>
          </div>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-4 sm:px-6 lg:px-8 py-2 border-t border-slate-100 bg-white">
        <div className="max-w-[1600px] w-full mx-auto flex gap-1">
          {navItems.map(item => <button key={item.id} onClick={() => setActiveTab(item.id)} className={`shrink-0 px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors ${activeTab===item.id?"bg-indigo-50 text-indigo-700":"text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>{item.label}</button>)}
        </div>
      </nav>
    </header>
  );
};
