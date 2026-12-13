import React, { useState, useEffect, useRef } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Users,
  Search,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Trash2,
  CheckCircle2,
  X,
  Download,
  Upload,
  RotateCcw,
  Database,
  Award,
  Sparkles
} from 'lucide-react';

const STORAGE_KEY = 'dinking_station_bookings_php_v1';
const SETTINGS_KEY = 'dinking_station_settings_php_v1';

const SESSION_TYPES = {
  'Open Play': {
    bg: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    badge: 'bg-emerald-600 text-white',
    dot: 'bg-emerald-500',
    rate: 150,
    rateLabel: '₱150/player'
  },
  'Private Court Rental': {
    bg: 'bg-orange-50 border-orange-200 text-orange-900',
    badge: 'bg-orange-500 text-white',
    dot: 'bg-orange-500',
    rate: 500,
    rateLabel: '₱500/hr'
  },
  'DUPR Match': {
    bg: 'bg-amber-50 border-amber-200 text-amber-900',
    badge: 'bg-amber-600 text-white',
    dot: 'bg-amber-500',
    rate: 200,
    rateLabel: '₱200/player'
  },
  'Drill / Clinic': {
    bg: 'bg-teal-50 border-teal-200 text-teal-900',
    badge: 'bg-teal-600 text-white',
    dot: 'bg-teal-500',
    rate: 300,
    rateLabel: '₱300/player'
  },
  'Court Maintenance': {
    bg: 'bg-slate-100 border-slate-300 text-slate-700',
    badge: 'bg-slate-600 text-white',
    dot: 'bg-slate-500',
    rate: 0,
    rateLabel: '₱0'
  }
};

const SKILL_LEVELS = ['All Levels', 'Beginner (2.0-2.5)', 'Intermediate (3.0-3.5)', 'Advanced (4.0+)'];
const HOURS = Array.from({ length: 16 }, (_, i) => i + 6); // 6 AM to 9 PM start (covers up to 10 PM)

const formatDateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const formatHour = (hour) => {
  const whole = Math.floor(hour);
  const mins = hour % 1 !== 0 ? '30' : '00';
  const period = whole >= 12 ? 'PM' : 'AM';
  const h12 = whole % 12 === 0 ? 12 : whole % 12;
  return `${h12}:${mins} ${period}`;
};

const formatPHP = (amount) => `₱${Number(amount || 0).toLocaleString()}`;

const createInitialBookings = () => {
  const today = formatDateKey(new Date());
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = formatDateKey(tomorrowDate);

  return [
    {
      id: 'bk-1',
      date: today,
      court: 'Court 1',
      startHour: 7,
      duration: 2,
      type: 'Open Play',
      hostName: 'Morning Dinkers Crew',
      players: ['Coach Ray', 'Leah M.', 'Jhema R.'],
      maxPlayers: 4,
      skillLevel: 'All Levels',
      fee: 150,
      notes: 'Early bird rotation — ₱150/head'
    },
    {
      id: 'bk-2',
      date: today,
      court: 'Court 2',
      startHour: 8,
      duration: 1.5,
      type: 'Private Court Rental',
      hostName: 'Carlo Mendoza',
      players: ['Carlo Mendoza', 'Bea Reyes', 'Marco T.', 'Nina S.'],
      maxPlayers: 4,
      skillLevel: 'Intermediate (3.0-3.5)',
      fee: 750,
      notes: 'Paid ₱750 via GCash'
    },
    {
      id: 'bk-3',
      date: today,
      court: 'Court 1',
      startHour: 16,
      duration: 2,
      type: 'Open Play',
      hostName: 'Sunset Paddle Club',
      players: ['Danica V.', 'Kiko P.'],
      maxPlayers: 4,
      skillLevel: 'Intermediate (3.0-3.5)',
      fee: 150,
      notes: '2 spots left! Paddle stack rotation'
    },
    {
      id: 'bk-4',
      date: today,
      court: 'Court 2',
      startHour: 17,
      duration: 1.5,
      type: 'DUPR Match',
      hostName: 'Butuan Competitive Ladder',
      players: ['Andre G.', 'Paolo L.', 'Tricia C.', 'Migs D.'],
      maxPlayers: 4,
      skillLevel: 'Advanced (4.0+)',
      fee: 200,
      notes: 'Best of 3 rally/traditional scoring'
    },
    {
      id: 'bk-5',
      date: today,
      court: 'Court 1',
      startHour: 19,
      duration: 2,
      type: 'Drill / Clinic',
      hostName: 'Third-Shot Drop & Kitchen Clinic',
      players: ['Coach Sam', 'Hannah B.', 'Rico O.'],
      maxPlayers: 4,
      skillLevel: 'Beginner (2.0-2.5)',
      fee: 300,
      notes: 'Loaner paddles available at counter'
    },
    {
      id: 'bk-6',
      date: tomorrow,
      court: 'Court 1',
      startHour: 7,
      duration: 2,
      type: 'Open Play',
      hostName: 'Weekend Kickoff Open Play',
      players: ['Leah M.'],
      maxPlayers: 4,
      skillLevel: 'All Levels',
      fee: 150,
      notes: 'Open to walk-ins'
    }
  ];
};

export default function App() {
  const [settings, setSettings] = useState(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_KEY);
      return saved
        ? { ...JSON.parse(saved), currency: '₱' }
        : {
            facilityName: 'Dinking Station',
            tagline: 'Paddle thirsty? Refuel. Recharge. Repeat. Dink it here.',
            currency: '₱'
          };
    } catch {
      return {
        facilityName: 'Dinking Station',
        tagline: 'Paddle thirsty? Refuel. Recharge. Repeat. Dink it here.',
        currency: '₱'
      };
    }
  });

  const [bookings, setBookings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : createInitialBookings();
    } catch {
      return createInitialBookings();
    }
  });

  const [selectedDate, setSelectedDate] = useState(() => formatDateKey(new Date()));
  const [viewMode, setViewMode] = useState('day');
  const [courtFilter, setCourtFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingName, setEditingName] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);
  const [formError, setFormError] = useState('');
  const [formData, setFormData] = useState({
    date: selectedDate,
    court: 'Court 1',
    startHour: 8,
    duration: 1,
    type: 'Open Play',
    hostName: '',
    playersText: '',
    maxPlayers: 4,
    skillLevel: 'All Levels',
    fee: 150,
    notes: ''
  });

  const [joinTarget, setJoinTarget] = useState(null);
  const [joinPlayerName, setJoinPlayerName] = useState('');

  const [isDataModalOpen, setIsDataModalOpen] = useState(false);
  const [toast, setToast] = useState('');
  const fileInputRef = useRef(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
    } catch (e) {
      console.error('Failed to save bookings', e);
    }
  }, [bookings]);

  useEffect(() => {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...settings, currency: '₱' }));
    } catch (e) {
      console.error('Failed to save settings', e);
    }
  }, [settings]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const shiftDate = (days) => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + days);
    setSelectedDate(formatDateKey(dt));
  };

  const getWeekDates = () => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const current = new Date(y, m - 1, d);
    const dayOfWeek = current.getDay();
    const start = new Date(current);
    start.setDate(current.getDate() - dayOfWeek);
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date(start);
      dt.setDate(start.getDate() + i);
      return dt;
    });
  };

  const filteredBookings = bookings.filter((b) => {
    if (courtFilter !== 'All' && b.court !== courtFilter) return false;
    if (typeFilter !== 'All' && b.type !== typeFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchHost = b.hostName.toLowerCase().includes(q);
      const matchPlayers = b.players.some((p) => p.toLowerCase().includes(q));
      const matchNotes = (b.notes || '').toLowerCase().includes(q);
      if (!matchHost && !matchPlayers && !matchNotes) return false;
    }
    return true;
  });

  const dayBookings = filteredBookings.filter((b) => b.date === selectedDate);
  const allDayBookings = bookings.filter((b) => b.date === selectedDate);

  const openNewBooking = (court = 'Court 1', startHour = 8, date = selectedDate) => {
    setEditingBooking(null);
    setFormError('');
    setFormData({
      date,
      court,
      startHour,
      duration: 1,
      type: 'Open Play',
      hostName: '',
      playersText: '',
      maxPlayers: 4,
      skillLevel: 'All Levels',
      fee: 150,
      notes: ''
    });
    setIsModalOpen(true);
  };

  const openEditBooking = (booking) => {
    setEditingBooking(booking);
    setFormError('');
    setFormData({
      date: booking.date,
      court: booking.court,
      startHour: booking.startHour,
      duration: booking.duration,
      type: booking.type,
      hostName: booking.hostName,
      playersText: booking.players.join(', '),
      maxPlayers: booking.maxPlayers,
      skillLevel: booking.skillLevel,
      fee: booking.fee,
      notes: booking.notes || ''
    });
    setIsModalOpen(true);
  };

  const handleSaveBooking = (e) => {
    e.preventDefault();
    if (!formData.hostName.trim()) {
      setFormError('Please enter a player or session name.');
      return;
    }

    const start = Number(formData.startHour);
    const end = start + Number(formData.duration);

    if (end > 22) {
      setFormError('Bookings cannot extend past 10:00 PM closing time.');
      return;
    }

    const conflict = bookings.find((b) => {
      if (editingBooking && b.id === editingBooking.id) return false;
      if (b.date !== formData.date || b.court !== formData.court) return false;
      const bStart = b.startHour;
      const bEnd = b.startHour + b.duration;
      return start < bEnd && end > bStart;
    });

    if (conflict) {
      setFormError(
        `Time conflict on ${formData.court} with "${conflict.hostName}" (${formatHour(conflict.startHour)} - ${formatHour(
          conflict.startHour + conflict.duration
        )}).`
      );
      return;
    }

    const players = formData.playersText
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);

    if (players.length === 0 && formData.type !== 'Court Maintenance') {
      players.push(formData.hostName.trim());
    }

    const record = {
      id: editingBooking ? editingBooking.id : `bk-${Date.now()}`,
      date: formData.date,
      court: formData.court,
      startHour: start,
      duration: Number(formData.duration),
      type: formData.type,
      hostName: formData.hostName.trim(),
      players,
      maxPlayers: Number(formData.maxPlayers) || 4,
      skillLevel: formData.skillLevel,
      fee: Number(formData.fee) || 0,
      notes: formData.notes.trim()
    };

    if (editingBooking) {
      setBookings((prev) => prev.map((b) => (b.id === editingBooking.id ? record : b)));
      showToast('Booking updated!');
    } else {
      setBookings((prev) => [...prev, record]);
      showToast('Court reserved!');
    }
    setIsModalOpen(false);
  };

  const handleDeleteBooking = (id) => {
    setBookings((prev) => prev.filter((b) => b.id !== id));
    setIsModalOpen(false);
    showToast('Booking removed.');
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    if (!joinPlayerName.trim() || !joinTarget) return;
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id !== joinTarget.id) return b;
        if (b.players.length >= b.maxPlayers) return b;
        return {
          ...b,
          players: [...b.players, joinPlayerName.trim()]
        };
      })
    );
    showToast(`${joinPlayerName.trim()} joined ${joinTarget.hostName}!`);
    setJoinTarget(null);
    setJoinPlayerName('');
  };

  const handleExportBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      settings: { ...settings, currency: '₱' },
      bookings
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dinking-station-schedule-${selectedDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup JSON downloaded!');
  };

  const handleImportBackup = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const parsed = JSON.parse(evt.target.result);
        if (Array.isArray(parsed.bookings)) {
          setBookings(parsed.bookings);
          if (parsed.settings) setSettings({ ...parsed.settings, currency: '₱' });
          setIsDataModalOpen(false);
          showToast('Schedule imported successfully!');
        } else {
          alert('Invalid backup file format.');
        }
      } catch {
        alert('Could not read backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemo = () => {
    const fresh = createInitialBookings();
    setBookings(fresh);
    setSelectedDate(formatDateKey(new Date()));
    setIsDataModalOpen(false);
    showToast('Reset to default demo schedule.');
  };

  const totalBookingsToday = allDayBookings.length;
  const openPlaySessionsToday = allDayBookings.filter((b) => b.type === 'Open Play');
  const openSpotsToday = openPlaySessionsToday.reduce(
    (sum, b) => sum + Math.max(0, b.maxPlayers - b.players.length),
    0
  );
  const estRevenueToday = allDayBookings.reduce((sum, b) => {
    if (b.type === 'Private Court Rental') return sum + (b.fee || 0);
    if (b.type === 'Court Maintenance') return sum;
    return sum + (b.fee || 0) * Math.max(1, b.players.length);
  }, 0);

  const displayDateLabel = (() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    return new Date(y, m - 1, d).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  })();

  const courtsToRender = courtFilter === 'All' ? ['Court 1', 'Court 2'] : [courtFilter];

  const getSlotBooking = (court, hour, dateStr = selectedDate) => {
    return filteredBookings.find(
      (b) => b.date === dateStr && b.court === court && hour >= b.startHour && hour < b.startHour + b.duration
    );
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-16">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 bg-emerald-800 text-white px-4 py-3 rounded-xl shadow-lg text-sm font-medium animate-bounce">
          <CheckCircle2 className="w-4 h-4 text-orange-400" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Navigation Header */}
      <header className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-700 text-white shadow-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0 shadow-inner">
              <svg viewBox="0 0 64 64" className="w-7 h-7">
                <g transform="translate(32,32) rotate(-30) translate(-32,-32)">
                  <rect x="28" y="38" width="8" height="18" rx="3" fill="#1e293b" />
                  <rect x="17" y="10" width="30" height="32" rx="11" fill="#f97316" stroke="#fff" strokeWidth="2.5" />
                  <circle cx="27" cy="21" r="1.8" fill="#15803d" />
                  <circle cx="37" cy="21" r="1.8" fill="#15803d" />
                  <circle cx="27" cy="29" r="1.8" fill="#15803d" />
                  <circle cx="37" cy="29" r="1.8" fill="#15803d" />
                </g>
                <circle cx="46" cy="45" r="7" fill="#fef08a" stroke="#fff" strokeWidth="1.5" />
              </svg>
            </div>

            <div>
              {editingName ? (
                <input
                  type="text"
                  autoFocus
                  value={settings.facilityName}
                  onChange={(e) => setSettings({ ...settings, facilityName: e.target.value })}
                  onBlur={() => setEditingName(false)}
                  onKeyDown={(e) => e.key === 'Enter' && setEditingName(false)}
                  className="bg-white/20 text-white font-bold text-lg px-2 py-0.5 rounded border border-white/40 focus:outline-none"
                />
              ) : (
                <div className="flex items-center gap-2">
                  <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">{settings.facilityName}</h1>
                  <button
                    onClick={() => setEditingName(true)}
                    title="Edit Facility Name"
                    className="text-emerald-200 hover:text-white p-1 rounded"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
              <p className="text-xs text-emerald-100/90 hidden sm:block">{settings.tagline}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsDataModalOpen(true)}
              className="flex items-center gap-1.5 bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-medium px-3 py-2 rounded-xl border border-white/20 transition"
            >
              <Database className="w-4 h-4 text-orange-300" />
              <span>Backup / Data</span>
            </button>

            <button
              onClick={() => openNewBooking('Court 1', 8)}
              className="flex items-center gap-1.5 bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold px-3.5 py-2 rounded-xl shadow-sm transition active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Book a Court</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 pt-5 space-y-5">
        {/* Top Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Active Courts</p>
              <p className="text-xl font-extrabold text-emerald-700 mt-0.5">2 Outdoor</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm">
              C1-C2
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Bookings ({displayDateLabel.split(',')[0]})</p>
              <p className="text-xl font-extrabold text-slate-800 mt-0.5">{totalBookingsToday} Sessions</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <CalendarIcon className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Open Play Spots</p>
              <p className="text-xl font-extrabold text-emerald-700 mt-0.5">{openSpotsToday} Available</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500">Est. Daily Revenue</p>
              <p className="text-xl font-extrabold text-orange-600 mt-0.5">{formatPHP(estRevenueToday)}</p>
            </div>
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center font-extrabold text-lg">
              ₱
            </div>
          </div>
        </div>

        {/* Date Controls & Filter Bar */}
        <div className="bg-white rounded-2xl p-3.5 border border-slate-200/80 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center bg-slate-100 rounded-xl p-1">
              <button
                onClick={() => shiftDate(-1)}
                className="p-1.5 hover:bg-white rounded-lg text-slate-600 transition"
                title="Previous Day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
                className="bg-transparent text-sm font-bold text-slate-800 px-2 py-1 focus:outline-none"
              />
              <button
                onClick={() => shiftDate(1)}
                className="p-1.5 hover:bg-white rounded-lg text-slate-600 transition"
                title="Next Day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <button
              onClick={() => setSelectedDate(formatDateKey(new Date()))}
              className="text-xs font-semibold px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition"
            >
              Today
            </button>

            <div className="flex items-center bg-slate-100 rounded-xl p-1 ml-auto sm:ml-1">
              <button
                onClick={() => setViewMode('day')}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition ${
                  viewMode === 'day' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                Day Grid
              </button>
              <button
                onClick={() => setViewMode('week')}
                className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition ${
                  viewMode === 'week' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                Week Overview
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search player or session..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full sm:w-48 pl-9 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
              />
            </div>

            <select
              value={courtFilter}
              onChange={(e) => setCourtFilter(e.target.value)}
              className="text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="All">All Courts</option>
              <option value="Court 1">Court 1</option>
              <option value="Court 2">Court 2</option>
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 font-medium text-slate-700 focus:outline-none focus:border-emerald-500"
            >
              <option value="All">All Session Types</option>
              {Object.keys(SESSION_TYPES).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Main Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left 2 Columns: Schedule Grid */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-700" />
                <h2 className="font-bold text-slate-800 text-sm sm:text-base">
                  {viewMode === 'day' ? `Court Schedule — ${displayDateLabel}` : 'Weekly Court Schedule'}
                </h2>
              </div>
              <span className="text-xs text-slate-500">Tap any open slot to book</span>
            </div>

            {viewMode === 'day' ? (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[520px]">
                  <thead>
                    <tr className="bg-emerald-50/60 border-b border-slate-200 text-left text-xs font-bold text-emerald-900 uppercase tracking-wider">
                      <th className="py-2.5 px-3 w-24 border-r border-slate-200">Time</th>
                      {courtsToRender.map((court) => (
                        <th key={court} className="py-2.5 px-3 border-r last:border-r-0 border-slate-200">
                          <div className="flex items-center justify-between">
                            <span>{court}</span>
                            <span className="text-[11px] font-normal text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                              Outdoor Pro
                            </span>
                          </div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {HOURS.map((hour) => (
                      <tr key={hour} className="group">
                        <td className="py-3 px-3 text-xs font-semibold text-slate-500 border-r border-slate-200 align-top bg-slate-50/40">
                          {formatHour(hour)}
                        </td>
                        {courtsToRender.map((court) => {
                          const booking = getSlotBooking(court, hour);
                          if (booking) {
                            const isStart = booking.startHour === hour;
                            const style = SESSION_TYPES[booking.type] || SESSION_TYPES['Open Play'];
                            return (
                              <td
                                key={court}
                                className="p-1.5 border-r last:border-r-0 border-slate-200 align-top"
                              >
                                {isStart ? (
                                  <div
                                    onClick={() => openEditBooking(booking)}
                                    className={`p-2.5 rounded-xl border cursor-pointer transition hover:shadow-md ${style.bg}`}
                                  >
                                    <div className="flex items-center justify-between gap-1 mb-1">
                                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${style.badge}`}>
                                        {booking.type}
                                      </span>
                                      <span className="text-[11px] font-semibold opacity-75">
                                        {formatHour(booking.startHour)} – {formatHour(booking.startHour + booking.duration)}
                                      </span>
                                    </div>
                                    <p className="font-bold text-sm leading-snug">{booking.hostName}</p>
                                    <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 text-xs opacity-85">
                                      <span className="flex items-center gap-1">
                                        <Users className="w-3.5 h-3.5" />
                                        {booking.players.length}/{booking.maxPlayers} players
                                      </span>
                                      <span className="font-bold">
                                        {booking.fee > 0 ? formatPHP(booking.fee) : 'Free'} •{' '}
                                        {booking.skillLevel.split(' ')[0]}
                                      </span>
                                    </div>
                                  </div>
                                ) : (
                                  <div
                                    onClick={() => openEditBooking(booking)}
                                    className={`px-2.5 py-1.5 rounded-lg border border-dashed text-xs opacity-75 cursor-pointer ${style.bg}`}
                                  >
                                    ↳ Continues: <strong>{booking.hostName}</strong>
                                  </div>
                                )}
                              </td>
                            );
                          }

                          return (
                            <td
                              key={court}
                              onClick={() => openNewBooking(court, hour)}
                              className="p-1.5 border-r last:border-r-0 border-slate-200 cursor-pointer hover:bg-emerald-50/50 transition"
                            >
                              <div className="h-11 rounded-xl border border-dashed border-transparent group-hover:border-emerald-300 flex items-center justify-center text-xs text-slate-400 hover:text-emerald-700 font-medium">
                                <span className="opacity-0 group-hover:opacity-100 flex items-center gap-1 transition">
                                  <Plus className="w-3.5 h-3.5" /> Reserve {formatHour(hour)}
                                </span>
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Weekly Overview */
              <div className="p-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                {getWeekDates().map((dt) => {
                  const dKey = formatDateKey(dt);
                  const dBookings = filteredBookings
                    .filter((b) => b.date === dKey)
                    .sort((a, b) => a.startHour - b.startHour);
                  const isSelected = dKey === selectedDate;

                  return (
                    <div
                      key={dKey}
                      onClick={() => {
                        setSelectedDate(dKey);
                        setViewMode('day');
                      }}
                      className={`rounded-xl border p-3 cursor-pointer transition hover:shadow-md ${
                        isSelected ? 'border-emerald-600 bg-emerald-50/30' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                        <span className="font-bold text-sm text-slate-800">
                          {dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </span>
                        <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                          {dBookings.length}
                        </span>
                      </div>
                      {dBookings.length === 0 ? (
                        <p className="text-xs text-slate-400 py-4 text-center">No sessions scheduled</p>
                      ) : (
                        <div className="space-y-1.5">
                          {dBookings.map((b) => {
                            const style = SESSION_TYPES[b.type] || SESSION_TYPES['Open Play'];
                            return (
                              <div key={b.id} className={`p-2 rounded-lg border text-xs ${style.bg}`}>
                                <div className="font-bold truncate">{b.hostName}</div>
                                <div className="text-[11px] opacity-80">
                                  {b.court} • {formatHour(b.startHour)} • {formatPHP(b.fee)}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Live Open Play & Group Queue */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-orange-500" />
                  <h3 className="font-bold text-slate-800 text-sm sm:text-base">Open Play & Group Queue</h3>
                </div>
                <span className="text-xs font-bold bg-orange-100 text-orange-700 px-2 py-0.5 rounded-full">
                  {displayDateLabel.split(',')[0]}
                </span>
              </div>

              {dayBookings.filter((b) => b.type !== 'Court Maintenance').length === 0 ? (
                <div className="text-center py-8 px-3 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <p className="text-sm font-medium text-slate-600">No sessions scheduled for this day yet.</p>
                  <button
                    onClick={() => openNewBooking('Court 1', 16)}
                    className="mt-3 text-xs font-bold bg-emerald-700 text-white px-3.5 py-2 rounded-xl hover:bg-emerald-800 transition"
                  >
                    + Create Open Play Session
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {dayBookings
                    .filter((b) => b.type !== 'Court Maintenance')
                    .sort((a, b) => a.startHour - b.startHour)
                    .map((session) => {
                      const spotsLeft = Math.max(0, session.maxPlayers - session.players.length);
                      const isFull = spotsLeft === 0;
                      const style = SESSION_TYPES[session.type] || SESSION_TYPES['Open Play'];

                      return (
                        <div
                          key={session.id}
                          className="p-3.5 rounded-xl border border-slate-200 hover:border-emerald-300 transition bg-slate-50/50"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <span className={`inline-block text-[10px] font-bold px-2 py-0.5 rounded-full mb-1 ${style.badge}`}>
                                {session.type}
                              </span>
                              <h4 className="font-bold text-sm text-slate-900">{session.hostName}</h4>
                              <p className="text-xs text-slate-500 mt-0.5">
                                {session.court} • {formatHour(session.startHour)} –{' '}
                                {formatHour(session.startHour + session.duration)} •{' '}
                                <span className="font-bold text-orange-600">{formatPHP(session.fee)}</span>
                              </p>
                            </div>
                            <span
                              className={`text-xs font-extrabold px-2.5 py-1 rounded-lg ${
                                isFull
                                  ? 'bg-slate-200 text-slate-600'
                                  : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {session.players.length}/{session.maxPlayers} Filled
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-1.5 mt-2.5">
                            {session.players.map((p, idx) => (
                              <span
                                key={idx}
                                className="text-[11px] bg-white border border-slate-200 text-slate-700 px-2 py-0.5 rounded-md font-medium"
                              >
                                {p}
                              </span>
                            ))}
                          </div>

                          {session.notes && (
                            <p className="text-[11px] text-slate-500 italic mt-2">"{session.notes}"</p>
                          )}

                          <div className="mt-3 pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-600 flex items-center gap-1">
                              <Award className="w-3.5 h-3.5 text-orange-500" />
                              {session.skillLevel.split(' ')[0]}
                            </span>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => openEditBooking(session)}
                                className="text-xs font-semibold text-slate-600 hover:text-slate-900 px-2.5 py-1.5 rounded-lg hover:bg-slate-200/70 transition"
                              >
                                Edit
                              </button>
                              {!isFull && (
                                <button
                                  onClick={() => {
                                    setJoinTarget(session);
                                    setJoinPlayerName('');
                                  }}
                                  className="text-xs font-bold bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 rounded-lg shadow-sm transition"
                                >
                                  + Join Spot
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              )}
            </div>

            {/* Session Types & Standard Rates Legend Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                Session Types & Standard Rates
              </h4>
              <div className="space-y-2">
                {Object.entries(SESSION_TYPES).map(([label, val]) => (
                  <div key={label} className="flex items-center justify-between text-xs text-slate-700 font-medium">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${val.dot}`} />
                      <span>{label}</span>
                    </div>
                    <span className="font-bold text-slate-600">{val.rateLabel}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Create / Edit Booking Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden my-auto">
            <div className="px-5 py-4 bg-emerald-800 text-white flex items-center justify-between">
              <h3 className="font-bold text-base">
                {editingBooking ? 'Edit Court Reservation' : 'Book a Pickleball Court'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-emerald-200 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBooking} className="p-5 space-y-3.5">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Court</label>
                  <select
                    value={formData.court}
                    onChange={(e) => setFormData({ ...formData, court: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                  >
                    <option value="Court 1">Court 1</option>
                    <option value="Court 2">Court 2</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Start Time</label>
                  <select
                    value={formData.startHour}
                    onChange={(e) => setFormData({ ...formData, startHour: Number(e.target.value) })}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                  >
                    {HOURS.map((h) => (
                      <option key={h} value={h}>
                        {formatHour(h)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Duration</label>
                  <select
                    value={formData.duration}
                    onChange={(e) => setFormData({ ...formData, duration: Number(e.target.value) })}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                  >
                    <option value={1}>1 Hour</option>
                    <option value={1.5}>1.5 Hours</option>
                    <option value={2}>2 Hours</option>
                    <option value={3}>3 Hours</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Session Type</label>
                  <select
                    value={formData.type}
                    onChange={(e) => {
                      const newType = e.target.value;
                      setFormData({
                        ...formData,
                        type: newType,
                        fee: SESSION_TYPES[newType]?.rate ?? 0
                      });
                    }}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                  >
                    {Object.keys(SESSION_TYPES).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Skill Level</label>
                  <select
                    value={formData.skillLevel}
                    onChange={(e) => setFormData({ ...formData, skillLevel: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                  >
                    {SKILL_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Host / Session Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Juan Dela Cruz or Friday Night Dinks"
                  value={formData.hostName}
                  onChange={(e) => setFormData({ ...formData, hostName: e.target.value })}
                  className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Players (comma-separated)
                  </label>
                  <input
                    type="text"
                    placeholder="Player 1, Player 2..."
                    value={formData.playersText}
                    onChange={(e) => setFormData({ ...formData, playersText: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Max Spots</label>
                  <input
                    type="number"
                    min="1"
                    max="16"
                    value={formData.maxPlayers}
                    onChange={(e) => setFormData({ ...formData, maxPlayers: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Rate (₱)</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.fee}
                    onChange={(e) => setFormData({ ...formData, fee: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                  <input
                    type="text"
                    placeholder="GCash status, ball type, paddle rental..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                {editingBooking ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteBooking(editingBooking.id)}
                    className="flex items-center gap-1.5 text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-2 rounded-xl transition"
                  >
                    <Trash2 className="w-4 h-4" /> Delete
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="text-xs font-semibold text-slate-600 hover:bg-slate-100 px-4 py-2 rounded-xl transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white px-5 py-2.5 rounded-xl shadow-sm transition"
                  >
                    {editingBooking ? 'Save Changes' : 'Confirm Booking'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Join Open Play Spot Modal */}
      {joinTarget && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-3.5 bg-orange-500 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm">Join {joinTarget.hostName}</h3>
              <button onClick={() => setJoinTarget(null)} className="text-orange-100 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleJoinSubmit} className="p-5 space-y-3">
              <p className="text-xs text-slate-600">
                {joinTarget.court} • {formatHour(joinTarget.startHour)} ({joinTarget.maxPlayers - joinTarget.players.length}{' '}
                spots left • {formatPHP(joinTarget.fee)}/player)
              </p>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Player Name *</label>
                <input
                  type="text"
                  required
                  autoFocus
                  placeholder="Enter player name"
                  value={joinPlayerName}
                  onChange={(e) => setJoinPlayerName(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl px-3 py-2 focus:outline-none focus:border-orange-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setJoinTarget(null)}
                  className="text-xs font-semibold text-slate-600 px-3 py-2 rounded-xl hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white px-4 py-2 rounded-xl"
                >
                  Add Player
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Backup / Data Management Modal */}
      {isDataModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 bg-slate-800 text-white flex items-center justify-between">
              <h3 className="font-bold text-sm flex items-center gap-2">
                <Database className="w-4 h-4 text-orange-400" />
                Device Storage & Backup
              </h3>
              <button onClick={() => setIsDataModalOpen(false)} className="text-slate-300 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3">
              <p className="text-xs text-slate-600 leading-relaxed">
                All bookings and ₱ rates are saved automatically on this phone or iPad. Use Export/Import to transfer
                your schedule between your phone and front-desk iPad.
              </p>

              <button
                onClick={handleExportBackup}
                className="w-full flex items-center justify-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition"
              >
                <Download className="w-4 h-4" /> Export Schedule Backup (.json)
              </button>

              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full flex items-center justify-center gap-2 bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold py-2.5 px-4 rounded-xl transition"
              >
                <Upload className="w-4 h-4" /> Import Backup File (.json)
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                onChange={handleImportBackup}
                className="hidden"
              />

              <div className="pt-2 border-t border-slate-200">
                <button
                  onClick={handleResetDemo}
                  className="w-full flex items-center justify-center gap-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold py-2.5 px-4 rounded-xl transition"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Reset to Sample Demo Schedule
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
