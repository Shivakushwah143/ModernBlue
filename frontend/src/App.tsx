
import React, { useState, useEffect, useMemo, createContext, useContext, useRef } from 'react';
import { 
  BrowserRouter as Router, Routes, Route, Navigate, useNavigate, useLocation, Link, useParams 
} from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Menu, X, Check, Calendar, User,  
  LogOut,  FileText, Search,
   Star, Shield,  Coffee, 
  Wifi,  BedDouble, 
  AlertCircle, Loader2, Filter, 
  TrendingUp, 
  LogIn, SlidersHorizontal
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// --- 1. CORE UTILITIES ---

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const formatCurrency = (amount: number) => 
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount);

const formatDate = (dateStr: string) => 
  new Date(dateStr).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

const calculateNights = (start: string, end: string) => {
  const diff = new Date(end).getTime() - new Date(start).getTime();
  return Math.max(1, Math.ceil(diff / (1000 * 3600 * 24)));
};

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
};

// --- 2. DATA MODELS & SEEDING ---

type UserRole = 'GUEST' | 'ADMIN';
type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED';
type PaymentMethod = 'card' | 'hotel' | 'qr';
type PaymentStatus = 'DUE' | 'PENDING_VERIFICATION' | 'PAID' | 'FAILED';

interface User { id: string; name: string; email: string; role: UserRole; phone?: string; joinedAt: string; }
interface Room { 
  id: string; name: string; category: 'LUXURY' | 'DELUXE' | 'SUITE' | 'STANDARD'; 
  price: number; capacity: number; size: number; amenities: string[]; 
  images: string[]; description: string; rating: number; reviews: number;
}
interface Booking {
  id: string; roomId: string; userId: string; guestName: string;
  checkIn: string; checkOut: string; nights: number; guests: number;
  total: number; status: BookingStatus; paymentMethod: PaymentMethod; bookedAt: string;
  paymentStatus: PaymentStatus; paymentRef?: string; paymentUtr?: string;
  paymentVerifiedBy?: string; paymentVerifiedAt?: string;
}

const SEED_DATA = {
  ROOMS: [
    {
      id: 'r1', name: 'Royal Ocean Suite', category: 'LUXURY', price: 12500, capacity: 4, size: 850,
      amenities: ['Ocean View', 'Jacuzzi', 'Butler Service', 'King Bed'], rating: 4.9, reviews: 128,
      description: 'The pinnacle of luxury. Panoramic ocean views, private jacuzzi, and dedicated butler service.',
      images: ['https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80']
    },
    {
      id: 'r2', name: 'Executive Panorama', category: 'SUITE', price: 8500, capacity: 3, size: 600,
      amenities: ['City View', 'Work Station', 'Lounge Access', 'Bathtub'], rating: 4.7, reviews: 84,
      description: 'Perfect for business. Access to executive lounge and spacious work area.',
      images: ['https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=800&q=80']
    },
    {
      id: 'r3', name: 'Deluxe Garden Room', category: 'DELUXE', price: 5500, capacity: 2, size: 400,
      amenities: ['Garden View', 'Balcony', 'Rain Shower', 'Smart TV'], rating: 4.5, reviews: 210,
      description: 'Serenity meets comfort. Wake up to the sound of birds and private balcony.',
      images: ['https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=800&q=80']
    },
    {
      id: 'r4', name: 'Urban Standard', category: 'STANDARD', price: 3500, capacity: 2, size: 300,
      amenities: ['WiFi', 'Queen Bed', 'Coffee Maker', 'Work Desk'], rating: 4.3, reviews: 340,
      description: 'Efficient luxury. Compact yet fully equipped for the budget traveler.',
      images: ['https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=800&q=80']
    },
    {
      id: 'r5', name: 'Family Loft', category: 'SUITE', price: 9200, capacity: 5, size: 750,
      amenities: ['Kitchenette', 'Two Bathrooms', 'Gaming Console', 'Bunk Beds'], rating: 4.8, reviews: 95,
      description: 'Space for the whole tribe. Includes a mini-kitchen and entertainment system.',
      images: ['https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=800&q=80']
    },
    {
      id: 'r6', name: 'Solo Pod', category: 'STANDARD', price: 2800, capacity: 1, size: 200,
      amenities: ['High-Speed WiFi', 'Single Bed', 'Shared Lounge', 'Smart Locks'], rating: 4.2, reviews: 45,
      description: 'Designed for the digital nomad. Ultra-fast internet and community spaces.',
      images: ['https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80']
    }
  ] as Room[]
};

// --- 3. UI DESIGN SYSTEM ---

const Button = React.forwardRef<HTMLButtonElement, React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger', size?: 'sm' | 'md' | 'lg', isLoading?: boolean }>(
  ({ children, variant = 'primary', size = 'md', className, isLoading, ...props }, ref) => {
    const variants = {
      primary: "bg-blue-700 text-white hover:bg-blue-800 shadow-lg shadow-blue-900/20",
      secondary: "bg-slate-800 text-white hover:bg-slate-900",
      outline: "border-2 border-slate-200 text-slate-600 hover:border-blue-700 hover:text-blue-700 bg-transparent",
      ghost: "text-slate-600 hover:bg-slate-100",
      danger: "bg-rose-50 text-rose-600 border border-rose-100 hover:bg-rose-100"
    };
    const sizes = { sm: "px-3 py-1.5 text-xs", md: "px-5 py-2.5 text-sm", lg: "px-8 py-3.5 text-base" };
    return (
      <button ref={ref} className={cn("relative overflow-hidden rounded-xl font-medium transition-all active:scale-[0.98] disabled:opacity-70 flex items-center justify-center gap-2", variants[variant], sizes[size], className)} {...props}>
        {isLoading ? <Loader2 className="animate-spin" size={16} /> : children}
      </button>
    );
  }
);

const Badge = ({ children, variant = 'default' }: { children: React.ReactNode, variant?: string }) => {
  const styles: any = {
    default: "bg-slate-100 text-slate-700",
    success: "bg-emerald-100 text-emerald-700 border border-emerald-200",
    warning: "bg-amber-100 text-amber-700 border border-amber-200",
    error: "bg-rose-100 text-rose-700 border border-rose-200",
    LUXURY: "bg-purple-100 text-purple-700 border border-purple-200",
    SUITE: "bg-blue-100 text-blue-700 border border-blue-200"
  };
  return <span className={cn("px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider", styles[variant] || styles.default)}>{children}</span>;
};

// --- 4. APP STATE (THE "BACKEND") ---

interface AppContextType {
  user: User | null;
  rooms: Room[];
  bookings: Booking[];
  login: (role: UserRole) => Promise<void>;
  logout: () => void;
  createBooking: (data: Partial<Booking>) => Promise<boolean>;
  updateBookingStatus: (id: string, status: BookingStatus) => void;
  cancelBooking: (id: string) => void;
  verifyQrPayment: (id: string, outcome: 'PAID' | 'FAILED', utr?: string, verifiedBy?: string) => void;
  toast: (msg: string, type?: 'success'|'error') => void;
}

const AppContext = createContext<AppContextType>({} as AppContextType);

const AppProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [rooms] = useState<Room[]>(SEED_DATA.ROOMS);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [toasts, setToasts] = useState<{id: number, msg: string, type: 'success'|'error'}[]>([]);

  // Load from "DB"
  useEffect(() => {
    const u = localStorage.getItem('hms_user');
    const b = localStorage.getItem('hms_bookings');
    if (u) setUser(JSON.parse(u));
    if (b) {
      const parsed = JSON.parse(b).map((bk: any) => {
        const method: PaymentMethod = bk.paymentMethod || 'card';
        const status: PaymentStatus =
          bk.paymentStatus ||
          (method === 'qr' ? 'PENDING_VERIFICATION' : method === 'hotel' ? 'DUE' : 'PAID');
        return { ...bk, paymentMethod: method, paymentStatus: status };
      });
      setBookings(parsed);
      localStorage.setItem('hms_bookings', JSON.stringify(parsed));
    }
  }, []);

  const toast = (msg: string, type: 'success'|'error' = 'success') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000);
  };

  const login = async (role: UserRole) => {
    await new Promise(r => setTimeout(r, 800)); // Network delay
    const newUser: User = { 
      id: 'u_' + Math.random().toString(36).substr(2,9),
      name: role === 'ADMIN' ? 'Admin User' : 'Aditya Roy',
      email: role === 'ADMIN' ? 'admin@hotel.com' : 'user@gmail.com',
      role, joinedAt: new Date().toISOString()
    };
    setUser(newUser);
    localStorage.setItem('hms_user', JSON.stringify(newUser));
    toast(`Welcome, ${newUser.name}`);
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('hms_user');
    toast('Logged out successfully');
  };

  const createBooking = async (data: Partial<Booking>) => {
    await new Promise(r => setTimeout(r, 1500));
    const paymentMethod = (data.paymentMethod || 'card') as PaymentMethod;
    const paymentStatus: PaymentStatus =
      paymentMethod === 'qr' ? 'PENDING_VERIFICATION' :
      paymentMethod === 'hotel' ? 'DUE' : 'PAID';
    const paymentRef = data.paymentRef || (paymentMethod === 'qr' ? `QR-${Date.now().toString(36).toUpperCase()}` : undefined);
    const newBooking = {
      ...data,
      id: 'bk_' + Math.random().toString(36).substr(2,9),
      status: 'CONFIRMED',
      bookedAt: new Date().toISOString(),
      paymentMethod,
      paymentStatus,
      paymentRef
    } as Booking;
    const updated = [newBooking, ...bookings];
    setBookings(updated);
    localStorage.setItem('hms_bookings', JSON.stringify(updated));
    return true;
  };

  const updateBookingStatus = (id: string, status: BookingStatus) => {
    const updated = bookings.map(b => b.id === id ? { ...b, status } : b);
    setBookings(updated);
    localStorage.setItem('hms_bookings', JSON.stringify(updated));
    toast(`Booking marked as ${status}`);
  };

  const cancelBooking = (id: string) => {
    updateBookingStatus(id, 'CANCELLED');
  };

  const verifyQrPayment = (id: string, outcome: 'PAID' | 'FAILED', utr?: string, verifiedBy?: string) => {
    const updated = bookings.map(b => {
      if (b.id !== id) return b;
      return {
        ...b,
        paymentStatus: outcome,
        paymentUtr: utr || b.paymentUtr,
        paymentVerifiedBy: verifiedBy || b.paymentVerifiedBy,
        paymentVerifiedAt: new Date().toISOString()
      };
    });
    setBookings(updated);
    localStorage.setItem('hms_bookings', JSON.stringify(updated));
    toast(outcome === 'PAID' ? 'Payment marked as paid' : 'Payment marked as failed');
  };

  return (
    <AppContext.Provider value={{ user, rooms, bookings, login, logout, createBooking, updateBookingStatus, cancelBooking, verifyQrPayment, toast }}>
      {children}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col gap-3 pointer-events-none">
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div key={t.id} initial={{ x: 50, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ opacity: 0, y: 20 }}
              className={cn("pointer-events-auto flex items-center gap-3 px-5 py-3 rounded-xl shadow-2xl text-white min-w-[300px]", t.type === 'success' ? "bg-emerald-900" : "bg-rose-900")}>
              {t.type === 'success' ? <Check size={16}/> : <AlertCircle size={16}/>} {t.msg}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </AppContext.Provider>
  );
};

// --- 5. PAGE COMPONENTS ---

/* Layouts */
const Navbar = () => {
  const { user, logout } = useContext(AppContext);
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <nav className="fixed top-0 w-full bg-white/90 backdrop-blur-md border-b border-slate-200 z-40 h-16 flex items-center">
      <div className="max-w-7xl mx-auto px-6 w-full flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2 font-bold text-xl text-blue-900">
          <div className="w-8 h-8 bg-blue-700 text-white rounded-lg flex items-center justify-center"><BedDouble size={20}/></div>
          ModernBlue
        </Link>

        {/* Desktop */}
        <div className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <Link to="/" className="hover:text-blue-700">Home</Link>
          <Link to="/rooms" className="hover:text-blue-700">All Rooms</Link>
          <Link to="/about" className="hover:text-blue-700">About Us</Link>
          <Link to="/contact" className="hover:text-blue-700">Contact</Link>
          
          {user ? (
            <div className="flex items-center gap-4 pl-6 border-l">
              <Link to={user.role === 'ADMIN' ? '/admin' : '/dashboard'} className="flex items-center gap-2 hover:text-blue-700">
                <div className="w-8 h-8 bg-slate-100 rounded-full flex items-center justify-center"><User size={16}/></div>
                {user.name}
              </Link>
              <button onClick={() => { logout(); navigate('/'); }}><LogOut size={18} className="text-slate-400 hover:text-rose-600"/></button>
            </div>
          ) : (
             <div className="flex gap-3">
               <Link to="/login"><Button variant="ghost" size="sm">Login</Button></Link>
               <Link to="/rooms"><Button size="sm">Book Now</Button></Link>
             </div>
          )}
        </div>

        {/* Mobile Toggle */}
        <button className="md:hidden" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X/> : <Menu/>}</button>
      </div>

      {/* Mobile Menu */}
      {menuOpen && (
        <div className="absolute top-16 left-0 w-full bg-white border-b shadow-xl p-6 flex flex-col gap-4 md:hidden">
           <Link to="/" onClick={() => setMenuOpen(false)}>Home</Link>
           <Link to="/rooms" onClick={() => setMenuOpen(false)}>All Rooms</Link>
           <Link to="/dashboard" onClick={() => setMenuOpen(false)}>My Dashboard</Link>
           {user ? <button onClick={logout} className="text-left text-rose-600">Logout</button> : <Link to="/login" onClick={() => setMenuOpen(false)}>Login</Link>}
        </div>
      )}
    </nav>
  );
};

/* Feature: Landing Page */
const HomePage = () => {
  return (
    <div className="pt-16">
      {/* Hero */}
      <div className="relative h-[600px] flex items-center justify-center bg-slate-900 text-white">
        <img src="https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1920&q=80" className="absolute inset-0 w-full h-full object-cover opacity-50" />
        <div className="relative z-10 text-center px-4 max-w-3xl">
          <Badge variant="LUXURY" className="bg-blue-500/20 text-blue-100 border-blue-400/30 mb-4 inline-block">Premium Hospitality</Badge>
          <h1 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">Experience Luxury <br/>Without The Price Tag</h1>
          <p className="text-lg text-slate-200 mb-8">Modern rooms, centralized location, and amenities designed for the digital age.</p>
          <div className="flex justify-center gap-4">
            <Link to="/rooms"><Button size="lg" className="rounded-full px-8">View Rooms</Button></Link>
            <Link to="/about"><Button variant="outline" size="lg" className="rounded-full px-8 text-white border-white hover:bg-white hover:text-slate-900">Learn More</Button></Link>
          </div>
        </div>
      </div>

      {/* Features Grid */}
      <div className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-slate-900">Why Choose ModernBlue?</h2>
          <p className="text-slate-500 mt-2">More than just a place to sleep.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { icon: Wifi, title: "High-Speed Fiber", desc: "Gigabit internet in every room suitable for remote work." },
            { icon: Coffee, title: "24/7 Bistro", desc: "Gourmet coffee and snacks available round the clock." },
            { icon: Shield, title: "Secure Access", desc: "App-based room entry and 24/7 security monitoring." }
          ].map((f, i) => (
            <div key={i} className="p-8 bg-slate-50 rounded-3xl border border-slate-100 hover:shadow-lg transition-shadow">
              <div className="w-12 h-12 bg-blue-100 text-blue-700 rounded-xl flex items-center justify-center mb-4"><f.icon size={24}/></div>
              <h3 className="font-bold text-xl mb-2">{f.title}</h3>
              <p className="text-slate-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* Feature: Rooms Listing with Filters */
const RoomsPage = () => {
  const { rooms } = useContext(AppContext);
  const [filter, setFilter] = useState('ALL');
  const [priceMax, setPriceMax] = useState(15000);

  const filtered = rooms.filter(r => 
    (filter === 'ALL' || r.category === filter) && r.price <= priceMax
  );

  return (
    <div className="pt-24 pb-12 min-h-screen bg-slate-50">
      <div className="max-w-[1440px] mx-auto px-4 lg:px-6">
        <div className="flex flex-col md:flex-row justify-between items-start mb-8 gap-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Our Accommodations</h1>
            <p className="text-slate-500 mt-1">Found {filtered.length} rooms matching your criteria</p>
          </div>
          
          <div className="flex flex-wrap gap-4 items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200">
             <div className="flex items-center gap-2 border-r pr-4">
               <Filter size={16} className="text-slate-400"/>
               <select className="bg-transparent text-sm font-medium outline-none" value={filter} onChange={e => setFilter(e.target.value)}>
                 <option value="ALL">All Categories</option>
                 <option value="LUXURY">Luxury</option>
                 <option value="SUITE">Suite</option>
                 <option value="DELUXE">Deluxe</option>
                 <option value="STANDARD">Standard</option>
               </select>
             </div>
             <div className="flex items-center gap-4 text-sm">
               <span className="text-slate-500">Max Price: {formatCurrency(priceMax)}</span>
               <input type="range" min="2000" max="15000" step="500" value={priceMax} onChange={e => setPriceMax(Number(e.target.value))} className="w-32 accent-blue-700"/>
             </div>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 xl:gap-8">
          {filtered.map(room => (
            <motion.div key={room.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="bg-white rounded-3xl overflow-hidden border border-slate-200 shadow-sm hover:shadow-xl transition-all group">
              <div className="relative h-64 overflow-hidden">
                <img src={room.images[0]} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute top-4 right-4"><Badge variant={room.category}>{room.category}</Badge></div>
              </div>
              <div className="p-6">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-bold text-xl">{room.name}</h3>
                  <div className="flex items-center gap-1 text-amber-500 text-sm font-bold"><Star size={14} fill="currentColor"/> {room.rating}</div>
                </div>
                <p className="text-slate-500 text-sm mb-4 line-clamp-2">{room.description}</p>
                <div className="flex flex-wrap gap-2 mb-6">
                  {room.amenities.slice(0, 3).map(a => <span key={a} className="text-xs bg-slate-50 text-slate-600 px-2 py-1 rounded-md">{a}</span>)}
                </div>
                <div className="flex items-center justify-between border-t pt-4">
                  <div>
                    <span className="text-2xl font-bold text-blue-900">{formatCurrency(room.price)}</span>
                    <span className="text-xs text-slate-400">/night</span>
                  </div>
                  <Link to={`/book/${room.id}`}><Button>Book Now</Button></Link>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* Feature: User Dashboard */
const UserDashboard = () => {
  const { user, bookings, cancelBooking } = useContext(AppContext);
  const myBookings = bookings.filter(b => b.userId === user?.id);
  const paymentBadge = (status: PaymentStatus) => {
    if (status === 'PAID') return { label: 'Paid', variant: 'success' };
    if (status === 'PENDING_VERIFICATION') return { label: 'Verification Pending', variant: 'warning' };
    if (status === 'FAILED') return { label: 'Payment Failed', variant: 'error' };
    return { label: 'Pay at Hotel', variant: 'default' };
  };

  if (!user) return <Navigate to="/login"/>;

  return (
    <div className="pt-24 pb-12 min-h-screen bg-slate-50">
      <div className="max-w-5xl mx-auto px-6 grid md:grid-cols-3 gap-8">
        
        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 text-center">
            <div className="w-20 h-20 bg-blue-100 rounded-full mx-auto flex items-center justify-center text-2xl font-bold text-blue-700 mb-4">
              {user.name.charAt(0)}
            </div>
            <h2 className="font-bold text-lg">{user.name}</h2>
            <p className="text-sm text-slate-500">{user.email}</p>
            <div className="mt-4 pt-4 border-t border-slate-100 flex justify-center gap-4 text-sm text-slate-600">
               <span className="flex items-center gap-1"><History size={14}/> {myBookings.length} Trips</span>
            </div>
          </div>
          
          <div className="bg-white p-2 rounded-2xl border border-slate-200">
            {['My Bookings', 'Profile Settings', 'Payment Methods', 'Support'].map((item, i) => (
              <button key={i} className={cn("w-full text-left px-4 py-3 rounded-xl text-sm font-medium transition-colors", i===0 ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50")}>
                {item}
              </button>
            ))}
          </div>
        </div>

        {/* Content */}
        <div className="md:col-span-2 space-y-6">
           <h2 className="text-2xl font-bold">Booking History</h2>
           {myBookings.length === 0 ? (
             <div className="bg-white p-12 rounded-3xl border border-dashed border-slate-300 text-center text-slate-400">
               <Calendar size={48} className="mx-auto mb-4 opacity-20"/>
               <p>You haven't booked any rooms yet.</p>
               <Link to="/rooms"><Button variant="outline" className="mt-4">Explore Rooms</Button></Link>
             </div>
           ) : (
             myBookings.map(booking => (
               <div key={booking.id} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between gap-6">
                 <div>
                   <div className="flex items-center gap-3 mb-2">
                     <h3 className="font-bold text-lg">{SEED_DATA.ROOMS.find(r => r.id === booking.roomId)?.name}</h3>
                     <Badge variant={booking.status === 'CONFIRMED' ? 'success' : booking.status === 'CANCELLED' ? 'error' : 'default'}>{booking.status}</Badge>
                   </div>
                   <div className="text-sm text-slate-500 space-y-1">
                     <p>Ref: {booking.id.toUpperCase()}</p>
                     <p>{formatDate(booking.checkIn)} — {formatDate(booking.checkOut)} ({booking.nights} nights)</p>
                    <p>{booking.guests} Guests • {booking.paymentMethod === 'card' ? 'Paid Online' : booking.paymentMethod === 'qr' ? 'UPI QR' : 'Pay at Hotel'}</p>
                    <div className="pt-1">
                      <Badge variant={paymentBadge(booking.paymentStatus).variant}>{paymentBadge(booking.paymentStatus).label}</Badge>
                    </div>
                    {booking.paymentMethod === 'qr' && (
                      <div className="text-xs text-slate-400">
                        Ref: {booking.paymentRef || 'QR'} {booking.paymentUtr ? `• UTR ${booking.paymentUtr}` : ''}
                      </div>
                    )}
                   </div>
                 </div>
                 <div className="flex flex-col items-end justify-between">
                   <div className="text-2xl font-bold text-blue-900">{formatCurrency(booking.total)}</div>
                   {booking.status === 'CONFIRMED' && (
                     <div className="flex gap-2">
                      {booking.paymentMethod === 'qr' && booking.paymentStatus === 'PENDING_VERIFICATION' ? (
                        <Button size="sm" variant="outline">Provisional Invoice</Button>
                      ) : (
                        <Button size="sm" variant="outline">Receipt</Button>
                      )}
                       <Button size="sm" variant="danger" onClick={() => cancelBooking(booking.id)}>Cancel</Button>
                     </div>
                   )}
                 </div>
               </div>
             ))
           )}
        </div>

      </div>
    </div>
  );
};

/* Feature: Admin Dashboard */
const AdminDashboard = () => {
  const { user, bookings, rooms, updateBookingStatus, verifyQrPayment } = useContext(AppContext);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookingStatus>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'total_desc' | 'total_asc'>('newest');
  const [utrById, setUtrById] = useState<Record<string, string>>({});
  const paymentBadge = (status: PaymentStatus) => {
    if (status === 'PAID') return { label: 'Paid', variant: 'success' };
    if (status === 'PENDING_VERIFICATION') return { label: 'Verification Pending', variant: 'warning' };
    if (status === 'FAILED') return { label: 'Payment Failed', variant: 'error' };
    return { label: 'Pay at Hotel', variant: 'default' };
  };

  const stats = useMemo(() => {
    const nonCancelled = bookings.filter(b => b.status !== 'CANCELLED');
    const revenue = nonCancelled.reduce((acc, b) => acc + b.total, 0);
    const confirmed = bookings.filter(b => b.status === 'CONFIRMED').length;
    const checkedIn = bookings.filter(b => b.status === 'CHECKED_IN').length;
    const completed = bookings.filter(b => b.status === 'COMPLETED').length;
    const cancelled = bookings.filter(b => b.status === 'CANCELLED').length;
    const totalNights = nonCancelled.reduce((acc, b) => acc + b.nights, 0);
    const adr = nonCancelled.length ? Math.round(revenue / nonCancelled.length) : 0;
    const occupancy = rooms.length ? Math.round(((confirmed + checkedIn) / rooms.length) * 100) : 0;
    return { revenue, confirmed, checkedIn, completed, cancelled, totalNights, adr, occupancy };
  }, [bookings, rooms.length]);

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = bookings.filter(b => statusFilter === 'ALL' ? true : b.status === statusFilter);
    if (q) {
      list = list.filter(b => {
        const roomName = rooms.find(r => r.id === b.roomId)?.name ?? '';
        return (
          b.guestName.toLowerCase().includes(q) ||
          b.id.toLowerCase().includes(q) ||
          roomName.toLowerCase().includes(q)
        );
      });
    }
    list = [...list].sort((a, b) => {
      if (sortBy === 'newest') return new Date(b.bookedAt).getTime() - new Date(a.bookedAt).getTime();
      if (sortBy === 'oldest') return new Date(a.bookedAt).getTime() - new Date(b.bookedAt).getTime();
      if (sortBy === 'total_desc') return b.total - a.total;
      return a.total - b.total;
    });
    return list;
  }, [bookings, rooms, search, statusFilter, sortBy]);

  const qrPending = useMemo(
    () => bookings.filter(b => b.paymentMethod === 'qr' && b.paymentStatus === 'PENDING_VERIFICATION'),
    [bookings]
  );

  const handleVerify = (id: string, outcome: 'PAID' | 'FAILED') => {
    const utr = utrById[id]?.trim();
    verifyQrPayment(id, outcome, utr || undefined, user?.name || 'Admin');
    setUtrById(prev => ({ ...prev, [id]: '' }));
  };

  return (
    <div className="pt-24 pb-12 min-h-screen bg-slate-100">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Manager Dashboard</h1>
            <p className="text-slate-500">Real-time overview of hotel operations.</p>
          </div>
          <Button><FileText size={16}/> Export Report</Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">Total Revenue</div>
            <div className="text-2xl font-bold text-slate-900">{formatCurrency(stats.revenue)}</div>
            <div className="text-emerald-600 text-xs font-bold mt-1 flex items-center gap-1"><TrendingUp size={12}/> +12% this week</div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">Occupancy</div>
            <div className="text-2xl font-bold text-slate-900">{stats.occupancy}%</div>
            <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
              <div className="bg-blue-600 h-full" style={{ width: `${stats.occupancy}%` }}/>
            </div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">Pending Check-ins</div>
            <div className="text-2xl font-bold text-slate-900">{stats.confirmed}</div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">Total Rooms</div>
            <div className="text-2xl font-bold text-slate-900">{rooms.length}</div>
          </div>
        </div>

        {/* Secondary KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">Avg Daily Rate</div>
            <div className="text-2xl font-bold text-slate-900">{formatCurrency(stats.adr)}</div>
            <div className="text-slate-500 text-xs mt-1">Based on confirmed & completed bookings</div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">Total Nights Booked</div>
            <div className="text-2xl font-bold text-slate-900">{stats.totalNights}</div>
            <div className="text-slate-500 text-xs mt-1">Non-cancelled reservations</div>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
            <div className="text-slate-500 text-xs font-bold uppercase tracking-wider mb-2">Booking Mix</div>
            <div className="flex items-center gap-3 text-xs text-slate-600">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"/>Confirmed {stats.confirmed}</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-blue-500"/>Checked In {stats.checkedIn}</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-slate-400"/>Completed {stats.completed}</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500"/>Cancelled {stats.cancelled}</span>
            </div>
          </div>
        </div>

        {/* Main Table */}
        {/* QR Payments */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden mb-8">
          <div className="p-6 border-b border-slate-100 flex justify-between items-center">
            <div>
              <h3 className="font-bold text-lg">QR Payments Pending Verification</h3>
              <p className="text-xs text-slate-500">{qrPending.length} pending</p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 font-medium">
                <tr>
                  <th className="p-4 pl-6">Guest</th>
                  <th className="p-4">Room / Dates</th>
                  <th className="p-4">Amount / Ref</th>
                  <th className="p-4">UTR</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {qrPending.map(b => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="p-4 pl-6">
                      <div className="font-bold text-slate-900">{b.guestName}</div>
                      <div className="text-xs text-slate-400">{b.id}</div>
                    </td>
                    <td className="p-4">
                      <div className="text-slate-900 font-medium">{rooms.find(r => r.id === b.roomId)?.name}</div>
                      <div className="text-xs text-slate-500">{formatDate(b.checkIn)} - {formatDate(b.checkOut)}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-bold text-slate-900">{formatCurrency(b.total)}</div>
                      <div className="text-xs text-slate-400">Ref: {b.paymentRef || 'QR'}</div>
                    </td>
                    <td className="p-4">
                      <input
                        placeholder="Enter UTR"
                        value={utrById[b.id] || ''}
                        onChange={e => setUtrById(prev => ({ ...prev, [b.id]: e.target.value }))}
                        className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs outline-none focus:border-blue-500"
                      />
                    </td>
                    <td className="p-4 text-center">
                      <div className="flex justify-center gap-2">
                        <Button size="sm" onClick={() => handleVerify(b.id, 'PAID')}>Mark Paid</Button>
                        <Button size="sm" variant="danger" onClick={() => handleVerify(b.id, 'FAILED')}>Mark Failed</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {qrPending.length === 0 && (
              <div className="p-8 text-center text-slate-400">No QR payments pending verification.</div>
            )}
          </div>
        </div>

        {/* Main Table */}
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h3 className="font-bold text-lg">Reservations</h3>
              <p className="text-xs text-slate-500">Showing {filteredBookings.length} of {bookings.length}</p>
            </div>
            <div className="flex flex-wrap gap-2 items-center">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm">
                <Search size={14} className="text-slate-400"/>
                <input
                  placeholder="Search guest, room, ref..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="bg-transparent outline-none w-56"
                />
              </div>
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm">
                <Filter size={14} className="text-slate-400"/>
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as any)} className="bg-transparent outline-none">
                  <option value="ALL">All Status</option>
                  <option value="CONFIRMED">Confirmed</option>
                  <option value="CHECKED_IN">Checked In</option>
                  <option value="COMPLETED">Completed</option>
                  <option value="CANCELLED">Cancelled</option>
                </select>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm">
                <SlidersHorizontal size={14} className="text-slate-400"/>
                <select value={sortBy} onChange={e => setSortBy(e.target.value as any)} className="bg-transparent outline-none">
                  <option value="newest">Newest</option>
                  <option value="oldest">Oldest</option>
                  <option value="total_desc">Highest Total</option>
                  <option value="total_asc">Lowest Total</option>
                </select>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500 font-medium">
                <tr>
                  <th className="p-4 pl-6">Guest</th>
                  <th className="p-4">Room / Dates</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Total</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBookings.map(b => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="p-4 pl-6">
                      <div className="font-bold text-slate-900">{b.guestName}</div>
                      <div className="text-xs text-slate-400">{b.id}</div>
                    </td>
                    <td className="p-4">
                      <div className="text-slate-900 font-medium">{rooms.find(r => r.id === b.roomId)?.name}</div>
                      <div className="text-xs text-slate-500">{formatDate(b.checkIn)} - {formatDate(b.checkOut)}</div>
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-1">
                        <Badge variant={b.status === 'CONFIRMED' ? 'success' : b.status === 'CANCELLED' ? 'error' : 'warning'}>{b.status}</Badge>
                        <Badge variant={paymentBadge(b.paymentStatus).variant}>{paymentBadge(b.paymentStatus).label}</Badge>
                        {b.paymentVerifiedBy && b.paymentVerifiedAt && (
                          <span className="text-[10px] text-slate-400">Verified by {b.paymentVerifiedBy} â€¢ {formatDate(b.paymentVerifiedAt)}</span>
                        )}
                      </div>
                    </td>
                    <td className="p-4 text-right font-bold text-slate-900">{formatCurrency(b.total)}</td>
                    <td className="p-4 text-center flex justify-center gap-2">
                      {b.status === 'CONFIRMED' && (
                        <>
                          <button onClick={() => updateBookingStatus(b.id, 'CHECKED_IN')} title="Check In" className="p-2 hover:bg-emerald-100 text-emerald-600 rounded-lg"><LogIn size={16}/></button>
                          <button onClick={() => updateBookingStatus(b.id, 'CANCELLED')} title="Cancel" className="p-2 hover:bg-rose-100 text-rose-600 rounded-lg"><X size={16}/></button>
                        </>
                      )}
                      {b.status === 'CHECKED_IN' && (
                        <button onClick={() => updateBookingStatus(b.id, 'COMPLETED')} title="Check Out" className="p-2 hover:bg-blue-100 text-blue-600 rounded-lg"><LogOut size={16}/></button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredBookings.length === 0 && (
              <div className="p-8 text-center text-slate-400">
                No reservations match your filters.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* Feature: Login Page */
const LoginPage = () => {
  const { login } = useContext(AppContext);
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [role, setRole] = useState<UserRole>('GUEST');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await login(role);
    setLoading(false);
    navigate(role === 'ADMIN' ? '/admin' : '/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
      <div className="bg-white w-full max-w-md p-8 rounded-3xl shadow-xl border border-slate-100">
        <div className="text-center mb-8">
          <h1 className="text-2xl font-bold text-slate-900">Welcome Back</h1>
          <p className="text-slate-500">Sign in to ModernBlue</p>
        </div>
        
        <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
          {(['GUEST', 'ADMIN'] as UserRole[]).map(r => (
            <button key={r} onClick={() => setRole(r)} className={cn("flex-1 py-2 rounded-lg text-sm font-bold transition-all", role === r ? "bg-white shadow text-blue-700" : "text-slate-500")}>
              {r}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Email</label>
            <input className="w-full mt-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-600" defaultValue={role === 'ADMIN' ? 'admin@hotel.com' : 'user@gmail.com'} readOnly/>
          </div>
          <div>
            <label className="text-xs font-bold text-slate-500 uppercase ml-1">Password</label>
            <input className="w-full mt-1 p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-blue-600" type="password" defaultValue="password" readOnly/>
          </div>
          <Button type="submit" className="w-full py-3" isLoading={loading}>Sign In</Button>
        </form>
      </div>
    </div>
  );
};

/* Feature: Booking Process */
const BookingFlow = () => {
  const { id } = useParams();
  const { rooms, user, createBooking } = useContext(AppContext);
  const navigate = useNavigate();
  const room = rooms.find(r => r.id === id);
  const [step, setStep] = useState(1);
  const [dates, setDates] = useState({ in: new Date().toISOString().split('T')[0], out: new Date(Date.now()+86400000).toISOString().split('T')[0] });
  const [guests, setGuests] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('hotel');
  const qrRef = useRef(`QR-${Date.now().toString(36).toUpperCase()}`);
  const [loading, setLoading] = useState(false);

  if (!room) return <Navigate to="/rooms"/>;
  if (!user) return <div className="h-screen flex items-center justify-center flex-col gap-4">
    <h2 className="text-xl font-bold">Please Login to Book</h2>
    <Link to="/login"><Button>Go to Login</Button></Link>
  </div>;

  const nights = calculateNights(dates.in, dates.out);
  const total = room.price * nights;
  const ctaLabel = paymentMethod === 'qr' ? `Confirm & Pay ${formatCurrency(total)}` : 'Confirm Booking';
  const upiId = 'modernblue@upi';
  const upiPayload = `upi://pay?pa=${upiId}&pn=ModernBlue%20Hotels&am=${total}&cu=INR&tn=${qrRef.current}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiPayload)}`;

  const handleBook = async () => {
    setLoading(true);
    await createBooking({
      roomId: room.id, userId: user.id, guestName: user.name,
      checkIn: dates.in, checkOut: dates.out, nights, guests, total,
      paymentMethod, paymentRef: paymentMethod === 'qr' ? qrRef.current : undefined
    });
    setLoading(false);
    navigate('/dashboard');
  };

  return (
    <div className="pt-24 pb-12 bg-slate-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-6 grid md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
            <h2 className="text-xl font-bold mb-4">Trip Details</h2>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div><label className="text-xs font-bold text-slate-500">Check In</label><input type="date" value={dates.in} onChange={e => setDates({...dates, in: e.target.value})} className="w-full p-3 bg-slate-50 rounded-xl border-none outline-none"/></div>
                <div><label className="text-xs font-bold text-slate-500">Check Out</label><input type="date" value={dates.out} onChange={e => setDates({...dates, out: e.target.value})} className="w-full p-3 bg-slate-50 rounded-xl border-none outline-none"/></div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500">Guests</label>
                <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-xl">
                  <button onClick={() => setGuests(Math.max(1, guests-1))}>-</button>
                  <span className="font-bold flex-1 text-center">{guests}</span>
                  <button onClick={() => setGuests(Math.min(room.capacity, guests+1))}>+</button>
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500">Payment Method</label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2">
                  <button
                    onClick={() => setPaymentMethod('hotel')}
                    className={cn("p-4 rounded-2xl border text-left transition-all", paymentMethod === 'hotel' ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white")}
                  >
                    <div className="font-bold text-slate-900">Pay at Hotel</div>
                    <div className="text-xs text-slate-500">No online charges. Pay on arrival.</div>
                  </button>
                  <button
                    onClick={() => setPaymentMethod('qr')}
                    className={cn("p-4 rounded-2xl border text-left transition-all", paymentMethod === 'qr' ? "border-blue-600 bg-blue-50" : "border-slate-200 bg-white")}
                  >
                    <div className="font-bold text-slate-900">Pay via QR Code (UPI)</div>
                    <div className="text-xs text-slate-500">Instant confirmation, manual verification.</div>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {paymentMethod === 'qr' && (
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
              <h3 className="text-lg font-bold mb-3">UPI QR Payment</h3>
              <div className="flex flex-col md:flex-row gap-6 items-center">
                <img src={qrUrl} className="w-44 h-44 rounded-xl border border-slate-200" alt="UPI QR Code"/>
                <div className="text-sm text-slate-600 space-y-2">
                  <div><span className="text-slate-400 text-xs uppercase">Payable Amount</span><div className="text-xl font-bold text-slate-900">{formatCurrency(total)}</div></div>
                  <div><span className="text-slate-400 text-xs uppercase">Reference</span><div className="font-mono text-xs">{qrRef.current}</div></div>
                  <div className="text-xs text-amber-600 font-medium">Payment verification pending (admin approval required).</div>
                  <div className="text-xs text-slate-400">Pay using any UPI app: PhonePe, GPay, Paytm.</div>
                </div>
              </div>
            </div>
          )}

          <Button onClick={handleBook} isLoading={loading} className="w-full text-lg py-4">{ctaLabel}</Button>
        </div>

        <div>
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm sticky top-24">
            <img src={room.images[0]} className="w-full h-48 object-cover rounded-xl mb-4"/>
            <h3 className="text-xl font-bold">{room.name}</h3>
            <div className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><span>{formatCurrency(room.price)} x {nights} nights</span><span>{formatCurrency(total)}</span></div>
              <div className="flex justify-between text-slate-500"><span>Taxes & Fees</span><span>Included</span></div>
              <div className="flex justify-between font-bold text-lg pt-4 border-t"><span>Total</span><span className="text-blue-700">{formatCurrency(total)}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StaticPage = ({ title }: { title: string }) => (
  <div className="pt-24 pb-12 min-h-screen max-w-3xl mx-auto px-6 text-center">
    <h1 className="text-4xl font-bold text-slate-900 mb-6">{title}</h1>
    <p className="text-slate-500 leading-relaxed">
      At ModernBlue, we believe in redefining the hospitality experience. 
      Founded in 2024, our mission is to provide luxury accommodations at accessible price points, 
      leveraging technology to reduce overhead and increase comfort.
    </p>
    <div className="mt-12 grid grid-cols-2 gap-6 text-left">
      <div className="p-6 bg-slate-50 rounded-2xl">
        <h3 className="font-bold mb-2">Contact Us</h3>
        <p className="text-sm text-slate-500">support@modernblue.com</p>
        <p className="text-sm text-slate-500">+91 98765 43210</p>
      </div>
      <div className="p-6 bg-slate-50 rounded-2xl">
        <h3 className="font-bold mb-2">Location</h3>
        <p className="text-sm text-slate-500">123, Tech Park Road</p>
        <p className="text-sm text-slate-500">Indore, MP, India</p>
      </div>
    </div>
  </div>
);

const History = (props: any) => <svg {...props} width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 12" /><path d="M3 3v9h9" /><path d="M12 7v5l4 2" /></svg>;

// --- 6. ROOT APP ---

export default function App() {
  return (
    <AppProvider>
      <Router>
        <ScrollToTop />
        <Navbar />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/rooms" element={<RoomsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/book/:id" element={<BookingFlow />} />
          <Route path="/dashboard" element={<UserDashboard />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/about" element={<StaticPage title="About Us"/>} />
          <Route path="/contact" element={<StaticPage title="Contact Us"/>} />
        </Routes>
        <footer className="bg-slate-900 text-slate-400 py-12 text-center text-sm">
          <p>&copy; 2025 ModernBlue Hotels. All rights reserved.</p>
        </footer>
      </Router>
    </AppProvider>
  );
}
