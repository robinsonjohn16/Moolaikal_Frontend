"use client"

import { useState, useRef, useEffect } from "react"
import { Link, useNavigate } from "react-router-dom"
import { motion, useInView } from "framer-motion"
import { Menu, X, ArrowRight, Clock, DollarSign, Users, Zap, Shield, Check, LogOut, LayoutDashboard, Target, BarChart3, Quote, Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/AuthContext"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { createDemoBooking } from "@/services/tenantApi"

// Default avatar placeholder (works without external images)
const DefaultAvatar = ({ initial, className = "w-10 h-10" }) => (
  <div
    className={`rounded-full border-2 border-background bg-primary/15 flex items-center justify-center text-primary font-semibold text-sm shrink-0 ${className}`}
    aria-hidden
  >
    {initial || "?"}
  </div>
)

// ============ DEMO BOOKING MODAL ============
function DemoBookingModal({ open, onOpenChange }) {
  const [name, setName] = useState("")
  const [businessEmail, setBusinessEmail] = useState("")
  const [companyName, setCompanyName] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError("")
    if (!name.trim() || !businessEmail.trim()) {
      setError("Please enter your name and business email.")
      return
    }
    setLoading(true)
    try {
      await createDemoBooking({
        name: name.trim(),
        businessEmail: businessEmail.trim(),
        companyName: companyName.trim() || undefined,
      })
      setSuccess(true)
    } catch (err) {
      setError(err?.message || "Could not submit. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleClose = (isOpen) => {
    if (!isOpen) {
      setError("")
      setSuccess(false)
      setName("")
      setBusinessEmail("")
      setCompanyName("")
    }
    onOpenChange(isOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Book a demo</DialogTitle>
          <DialogDescription>
            Leave your details and we&apos;ll get in touch to schedule a demo.
          </DialogDescription>
        </DialogHeader>
        {success ? (
          <div className="space-y-4 py-2">
            <p className="text-sm text-foreground">
              Thanks! We&apos;ve received your request and will contact you at <strong>{businessEmail}</strong> soon.
            </p>
            <DialogFooter>
              <Button onClick={() => handleClose(false)}>Done</Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 py-2">
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
            <div className="space-y-2">
              <Label htmlFor="demo-name">Your name</Label>
              <Input
                id="demo-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="demo-email">Business email</Label>
              <Input
                id="demo-email"
                type="email"
                value={businessEmail}
                onChange={(e) => setBusinessEmail(e.target.value)}
                placeholder="you@company.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="demo-company">Company name (optional)</Label>
              <Input
                id="demo-company"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Inc"
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => handleClose(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? "Submitting…" : "Request demo"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

// ============ NAVBAR COMPONENT ============
function LandingNavbar() {
  const [hoveredIndex, setHoveredIndex] = useState(null)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const navRef = useRef(null)
  const { user, isAdmin, isTenant, logout } = useAuth()
  const navigate = useNavigate()
  const isLoggedIn = isAdmin || isTenant
  const displayName = user?.name || user?.email || "User"
  const dashboardPath = isAdmin ? "/admin/dashboard" : "/dashboard"

  const navItems = [
    { label: "Features", href: "#features" },
    { label: "Pricing", href: "#pricing" },
    { label: "Solutions", href: "#solutions" },
    { label: "Contact", href: "#contact" },
  ]

  const handleLogout = () => {
    setMobileMenuOpen(false)
    logout()
    navigate("/")
  }

  return (
    <motion.header
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-3xl"
    >
      <nav
        ref={navRef}
        className="relative flex items-center justify-between px-4 py-3 rounded-full bg-card/95 backdrop-blur-md border border-border shadow-sm"
      >
        <Link to="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <span className="text-white font-bold text-sm">M</span>
          </div>
          <span className="font-semibold text-foreground hidden sm:block">Moolaikal</span>
        </Link>

        <div className="hidden md:flex items-center gap-1 relative">
          {navItems.map((item, index) => (
            <a
              key={item.label}
              href={item.href}
              className="relative px-4 py-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
              onMouseEnter={() => setHoveredIndex(index)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {hoveredIndex === index && (
                <motion.div
                  layoutId="navbar-hover"
                  className="absolute inset-0 bg-secondary rounded-full"
                  initial={false}
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              <span className="relative z-10">{item.label}</span>
            </a>
          ))}
        </div>

        <div className="hidden md:flex items-center gap-3">
          {isLoggedIn ? (
            <div className="relative flex items-center gap-2">
              {/* <span className="text-sm text-muted-foreground max-w-[120px] truncate" title={displayName}>
                {displayName}
              </span> */}
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground hover:bg-secondary" asChild>
                <Link to={dashboardPath}>
                  <LayoutDashboard className="w-4 h-4 mr-1.5" />
                  Dashboard
                </Link>
              </Button>
              <Button variant="outline" size="sm" className="border-border" onClick={handleLogout}>
                <LogOut className="w-4 h-4 mr-1.5" />
                Logout
              </Button>
            </div>
          ) : (
            <>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground hover:bg-secondary" asChild>
                <Link to="/login">Sign In</Link>
              </Button>
              <Button size="sm" className="shimmer-btn bg-primary text-primary-foreground hover:bg-accent rounded-full px-4" asChild>
                <Link to="/login">Get Started</Link>
              </Button>
            </>
          )}
        </div>

        <button
          className="md:hidden p-2 text-muted-foreground hover:text-foreground"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {mobileMenuOpen && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          className="absolute top-full left-0 right-0 mt-2 p-4 rounded-2xl bg-card/95 backdrop-blur-md border border-border shadow-sm"
        >
          <div className="flex flex-col gap-2">
            {navItems.map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="px-4 py-3 text-sm text-muted-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-colors"
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.label}
              </a>
            ))}
            <hr className="border-border my-2" />
            {isLoggedIn ? (
              <>
                <p className="px-4 py-2 text-sm font-medium text-foreground truncate">{displayName}</p>
                <Button variant="ghost" className="justify-start text-muted-foreground hover:text-foreground" asChild>
                  <Link to={dashboardPath} onClick={() => setMobileMenuOpen(false)}>
                    <LayoutDashboard className="w-4 h-4 mr-2" />
                    Dashboard
                  </Link>
                </Button>
                <Button variant="outline" className="justify-start border-border" onClick={handleLogout}>
                  <LogOut className="w-4 h-4 mr-2" />
                  Logout
                </Button>
              </>
            ) : (
              <>
                <Button variant="ghost" className="justify-start text-muted-foreground hover:text-foreground" asChild>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>Sign In</Link>
                </Button>
                <Button className="shimmer-btn bg-primary text-primary-foreground hover:bg-accent rounded-full" asChild>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>Get Started</Link>
                </Button>
              </>
            )}
          </div>
        </motion.div>
      )}
    </motion.header>
  )
}

// ============ HERO SECTION ============
function HeroSection({ onGetStartedClick }) {
  const textRevealVariants = {
    hidden: { y: "100%" },
    visible: (i) => ({
      y: 0,
      transition: {
        duration: 0.8,
        ease: [0.22, 1, 0.36, 1],
        delay: i * 0.1,
      },
    }),
  }

  const avatarInitials = ["A", "B", "C", "D", "E"]

  return (
    <section className="relative min-h-screen flex flex-col items-center justify-center px-4 pt-24 pb-16 overflow-x-hidden bg-gradient-to-b from-background via-muted/30 to-background">
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-5xl mx-auto text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-secondary border border-border mb-8"
        >
          <span className="w-2 h-2 rounded-full bg-accent pulse-glow" />
          <span className="text-sm text-muted-foreground">Enterprise Ready</span>
        </motion.div>

        <h1
          className="text-5xl sm:text-6xl lg:text-7xl font-bold tracking-tight text-foreground mb-6 break-words"
          style={{ fontFamily: "var(--font-cal-sans), sans-serif" }}
        >
          <span className="block overflow-visible">
            <motion.span className="block" variants={textRevealVariants} initial="hidden" animate="visible" custom={0}>
              Manage employees
            </motion.span>
          </span>
          <span className="block overflow-visible">
            <motion.span
              className="block text-primary"
              variants={textRevealVariants}
              initial="hidden"
              animate="visible"
              custom={1}
            >
              effortlessly.
            </motion.span>
          </span>
        </h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.5 }}
          className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto mb-10 leading-relaxed"
        >
          Complete employee management system for modern businesses. Streamline attendance, payroll, and employee records with one unified platform.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.6 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-16"
        >
          <Button
            size="lg"
            onClick={onGetStartedClick}
            className="bg-primary text-primary-foreground rounded-full px-8 h-12 text-base font-medium shadow-lg shadow-primary/25 transition-all duration-200 hover:scale-[1.03] hover:shadow-xl hover:brightness-110 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          >
            Get Started Free
            <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
          {/* <Button
            variant="outline"
            size="lg"
            className="rounded-full px-8 h-12 text-base font-medium border-border text-foreground hover:bg-secondary hover:text-foreground bg-transparent"
          >
            Watch Demo
          </Button> */}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.7 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="flex items-center -space-x-3">
            {avatarInitials.map((initial, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, scale: 0.5, x: -20 }}
                animate={{ opacity: 1, scale: 1, x: 0 }}
                transition={{ duration: 0.4, delay: 0.8 + index * 0.1 }}
                className="relative"
              >
                <DefaultAvatar initial={initial} />
              </motion.div>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Trusted by <span className="text-foreground font-medium">5,000+</span> companies worldwide
          </p>
        </motion.div>
      </div>
    </section>
  )
}

// ============ LOGO MARQUEE ============
function LogoMarqueeSection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  const logos = [
    { name: "Acme Corp", width: 100 },
    { name: "TechFlow", width: 80 },
    { name: "Innovation Labs", width: 90 },
    { name: "Global Solutions", width: 100 },
    { name: "Digital First", width: 70 },
    { name: "Future Systems", width: 90 },
    { name: "Enterprise Hub", width: 100 },
    { name: "NextGen Tech", width: 90 },
  ]

  return (
    <section ref={ref} className="py-16 overflow-hidden">
      <motion.div
        initial={{ opacity: 0 }}
        animate={isInView ? { opacity: 1 } : {}}
        transition={{ duration: 0.6 }}
        className="text-center mb-10"
      >
        <p className="text-sm text-muted-foreground uppercase tracking-wider font-medium">Trusted by leading companies</p>
      </motion.div>

      <div className="relative">
        <div className="absolute left-0 top-0 bottom-0 w-32 bg-gradient-to-r from-background to-transparent z-10 pointer-events-none" />
        <div className="absolute right-0 top-0 bottom-0 w-32 bg-gradient-to-l from-background to-transparent z-10 pointer-events-none" />

        <div className="flex animate-marquee">
          {[...logos, ...logos].map((logo, index) => (
            <div
              key={index}
              className="flex items-center justify-center min-w-[160px] h-16 mx-8 grayscale opacity-50 hover:grayscale-0 hover:opacity-100 transition-all duration-300"
            >
              <div className="flex items-center gap-2 text-muted-foreground">
                <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center">
                  <span className="text-xs font-bold text-primary">{logo.name[0]}</span>
                </div>
                <span className="font-medium" style={{ fontFamily: "var(--font-instrument-sans)" }}>
                  {logo.name}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// ============ FEATURES/BENTO GRID ============
function SystemStatus() {
  const [dots, setDots] = useState([true, true, true, false, true])

  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => prev.map(() => Math.random() > 0.2))
    }, 2000)
    return () => clearInterval(interval)
  }, [])

  return (
    <div className="flex items-center gap-2">
      {dots.map((active, i) => (
        <motion.div
          key={i}
          className={`w-2 h-2 rounded-full ${active ? "bg-primary" : "bg-muted-foreground/40"}`}
          animate={active ? { scale: [1, 1.2, 1] } : {}}
          transition={{ duration: 1, repeat: Number.POSITIVE_INFINITY, delay: i * 0.2 }}
        />
      ))}
    </div>
  )
}

function AnimatedChart() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true })

  const points = [
    { x: 0, y: 60 },
    { x: 20, y: 45 },
    { x: 40, y: 55 },
    { x: 60, y: 30 },
    { x: 80, y: 40 },
    { x: 100, y: 15 },
  ]

  const pathD = points.reduce((acc, point, i) => {
    return i === 0 ? `M ${point.x} ${point.y}` : `${acc} L ${point.x} ${point.y}`
  }, "")

  return (
    <svg ref={ref} viewBox="0 0 100 70" className="w-full h-24 text-primary">
      <defs>
        <linearGradient id="chartGradientLanding" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.25" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      {isInView && (
        <>
          <path d={`${pathD} L 100 70 L 0 70 Z`} fill="url(#chartGradientLanding)" />
          <path d={pathD} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="draw-line opacity-80" />
        </>
      )}
    </svg>
  )
}

function FeaturesSection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.6,
        ease: [0.22, 1, 0.36, 1],
      },
    },
  }

  return (
    <section id="features" className="py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2
            className="text-3xl sm:text-4xl font-bold text-foreground mb-4"
            style={{ fontFamily: "var(--font-instrument-sans)" }}
          >
            All your HR needs in one place
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Complete employee management with powerful features for modern businesses.
          </p>
        </motion.div>

        <motion.div
          ref={ref}
          variants={containerVariants}
          initial="hidden"
          animate={isInView ? "visible" : "hidden"}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        >
          <motion.div
            variants={itemVariants}
            className="md:col-span-2 group relative p-6 rounded-2xl bg-card border border-border hover:border-primary hover:scale-[1.02] transition-all duration-300 overflow-hidden"
          >
            <div className="flex items-start justify-between mb-8">
              <div>
                <div className="p-2 rounded-lg bg-secondary w-fit mb-4">
                  <Clock className="w-5 h-5 text-primary" strokeWidth={1.5} />
                </div>
                <h3 className="text-xl font-semibold text-foreground mb-2">Attendance Management</h3>
                <p className="text-muted-foreground text-sm">
                  Real-time attendance tracking with biometric support, leave management, and shift scheduling.
                </p>
              </div>
              <SystemStatus />
            </div>
            <div className="grid grid-cols-4 gap-4">
              {["Present", "Absent", "Leave", "Late"].map((metric) => (
                <div key={metric} className="text-center">
                  <div className="text-2xl font-bold text-primary mb-1">{Math.floor(Math.random() * 30 + 70)}%</div>
                  <div className="text-xs text-muted-foreground">{metric}</div>
                </div>
              ))}
            </div>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="group relative p-6 rounded-2xl bg-card border border-border hover:border-primary hover:scale-[1.02] transition-all duration-300"
          >
            <div className="p-2 rounded-lg bg-secondary w-fit mb-4">
              <DollarSign className="w-5 h-5 text-primary" strokeWidth={1.5} />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Payroll Management</h3>
            <p className="text-muted-foreground text-sm mb-6">Automated salary processing, tax calculations, and compliance reporting.</p>
            <div className="flex items-center gap-2 text-primary text-sm">
              <span className="font-mono">Zero errors</span>
              <span className="text-muted-foreground">guaranteed</span>
            </div>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="group relative p-6 rounded-2xl bg-card border border-border hover:border-primary hover:scale-[1.02] transition-all duration-300"
          >
            <div className="p-2 rounded-lg bg-secondary w-fit mb-4">
              <Users className="w-5 h-5 text-primary" strokeWidth={1.5} />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Employee Details</h3>
            <p className="text-muted-foreground text-sm mb-4">Complete employee profiles with documents, skills, and history.</p>
            <AnimatedChart />
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="group relative p-6 rounded-2xl bg-card border border-border hover:border-primary hover:scale-[1.02] transition-all duration-300"
          >
            <div className="p-2 rounded-lg bg-secondary w-fit mb-4">
              <Zap className="w-5 h-5 text-primary" strokeWidth={1.5} />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Lightning Fast</h3>
            <p className="text-muted-foreground text-sm mb-4">
              Optimized performance with instant data processing and real-time updates.
            </p>
            <div className="flex items-center gap-2 text-accent text-sm">
              <span className="font-mono">99.9%</span>
              <span className="text-muted-foreground">uptime</span>
            </div>
          </motion.div>

          <motion.div
            variants={itemVariants}
            className="group relative p-6 rounded-2xl bg-card border border-border hover:border-primary hover:scale-[1.02] transition-all duration-300"
          >
            <div className="p-2 rounded-lg bg-secondary w-fit mb-4">
              <Shield className="w-5 h-5 text-primary" strokeWidth={1.5} />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Enterprise Security</h3>
            <p className="text-muted-foreground text-sm mb-4">SOC2 compliant with end-to-end encryption and role-based access control.</p>
            <div className="flex items-center gap-2">
              <span className="px-2 py-1 text-xs bg-secondary rounded text-primary">SOC2</span>
              <span className="px-2 py-1 text-xs bg-secondary rounded text-primary">GDPR</span>
              <span className="px-2 py-1 text-xs bg-secondary rounded text-primary">HIPAA</span>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}

// ============ SOLUTIONS ============
function SolutionsSection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  const solutions = [
    {
      icon: Target,
      title: "Small Business",
      description: "Get started with up to 50 employees. Perfect for startups and growing teams.",
      color: "text-primary",
    },
    {
      icon: BarChart3,
      title: "Mid-Market",
      description: "Scale with advanced analytics, multi-location support, and dedicated onboarding.",
      color: "text-primary",
    },
    {
      icon: Building2,
      title: "Enterprise",
      description: "Custom workflows, SSO, dedicated support, and full compliance reporting.",
      color: "text-primary",
    },
  ]

  return (
    <section id="solutions" ref={ref} className="py-24 px-4 bg-muted/30">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4" style={{ fontFamily: "var(--font-instrument-sans)" }}>
            Built for every team size
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            From startups to enterprises, one platform that grows with you.
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {solutions.map((sol, i) => (
            <div
              key={sol.title}
              className="p-6 rounded-2xl bg-card border border-border hover:border-primary/50 transition-all duration-300 hover:shadow-md"
            >
              <div className={`p-2 rounded-lg bg-primary/10 w-fit mb-4 ${sol.color}`}>
                <sol.icon className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">{sol.title}</h3>
              <p className="text-muted-foreground text-sm">{sol.description}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// ============ HOW IT WORKS ============
function HowItWorksSection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  const steps = [
    { step: 1, title: "Sign up", description: "Create your organization in minutes. No credit card required." },
    { step: 2, title: "Invite your team", description: "Add employees, set roles, and configure departments." },
    { step: 3, title: "Go live", description: "Start tracking attendance, leave, and payroll from day one." },
  ]

  return (
    <section ref={ref} className="py-24 px-4">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4" style={{ fontFamily: "var(--font-instrument-sans)" }}>
            How it works
          </h2>
          <p className="text-muted-foreground max-w-xl mx-auto">
            Three simple steps to get your team on Moolaikal.
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-8"
        >
          {steps.map((s) => (
            <div key={s.step} className="text-center">
              <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-lg font-bold mx-auto mb-4">
                {s.step}
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">{s.title}</h3>
              <p className="text-muted-foreground text-sm">{s.description}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// ============ TESTIMONIALS ============
function TestimonialsSection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  const testimonials = [
    { name: "Sarah Chen", role: "HR Director", company: "TechFlow", quote: "Moolaikal cut our payroll processing time by 70%. The team loves the self-service leave and attendance." },
    { name: "James Wilson", role: "Operations Lead", company: "Global Solutions", quote: "Finally, one system for attendance, leave, and payroll. Implementation was smooth and support is excellent." },
    { name: "Priya Sharma", role: "CFO", company: "Innovation Labs", quote: "Compliance and reporting are top-notch. We scaled from 50 to 500 employees without changing tools." },
  ]

  return (
    <section ref={ref} className="py-24 px-4 bg-muted/30">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl sm:text-4xl font-bold text-foreground mb-4" style={{ fontFamily: "var(--font-instrument-sans)" }}>
            What our customers say
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Join thousands of teams who run HR on Moolaikal.
          </p>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {testimonials.map((t) => (
            <div key={t.name} className="p-6 rounded-2xl bg-card border border-border">
              <Quote className="w-8 h-8 text-primary/40 mb-4" />
              <p className="text-foreground/90 text-sm mb-6 leading-relaxed">"{t.quote}"</p>
              <div className="flex items-center gap-3">
                <DefaultAvatar initial={t.name.split(" ").map((n) => n[0]).join("").slice(0, 2)} className="w-10 h-10" />
                <div>
                  <p className="font-medium text-foreground text-sm">{t.name}</p>
                  <p className="text-muted-foreground text-xs">{t.role}, {t.company}</p>
                </div>
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// ============ STATS ============
function StatsSection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-50px" })

  const stats = [
    { value: "5,000+", label: "Companies" },
    { value: "99.9%", label: "Uptime" },
    { value: "50+", label: "Countries" },
    { value: "24/7", label: "Support" },
  ]

  return (
    <section ref={ref} className="py-16 px-4 border-y border-border bg-card/50">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.5 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center"
        >
          {stats.map((s) => (
            <div key={s.label}>
              <p className="text-2xl sm:text-3xl font-bold text-primary">{s.value}</p>
              <p className="text-sm text-muted-foreground mt-1">{s.label}</p>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// ============ PRICING ============
function PricingSection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })
  const [billingCycle, setBillingCycle] = useState("monthly")

  const plans = [
    {
      name: "Starter",
      description: "Perfect for small businesses",
      price: { monthly: 0, yearly: 0 },
      features: ["Up to 50 employees", "Basic attendance tracking", "Manual payroll", "Email support", "Limited reports"],
      cta: "Get Started",
      highlighted: false,
    },
    {
      name: "Professional",
      description: "For growing organizations",
      price: { monthly: 49, yearly: 39 },
      features: [
        "Up to 500 employees",
        "Biometric & RFID support",
        "Automated payroll",
        "Priority support",
        "Advanced analytics",
        "Leave management",
        "Multi-department support",
      ],
      cta: "Start Free Trial",
      highlighted: true,
    },
    {
      name: "Enterprise",
      description: "For large-scale organizations",
      price: { monthly: 199, yearly: 159 },
      features: [
        "Unlimited employees",
        "Custom integrations",
        "Dedicated account manager",
        "24/7 phone support",
        "SSO & SAML",
        "Custom workflows",
        "Compliance reporting",
      ],
      cta: "Contact Sales",
      highlighted: false,
    },
  ]

  return (
    <section id="pricing" className="py-24 px-4">
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2
            className="text-3xl sm:text-4xl font-bold text-foreground mb-4"
            style={{ fontFamily: "var(--font-instrument-sans)" }}
          >
            Simple, transparent pricing
          </h2>
          <p className="text-muted-foreground max-w-2xl mx-auto mb-8">
            Start free, scale as you grow. No hidden fees, no surprises.
          </p>

          <div className="inline-flex items-center p-1 rounded-full bg-muted/80 border border-border">
            <button
              onClick={() => setBillingCycle("monthly")}
              className={`relative px-4 py-2 text-sm font-medium rounded-full transition-colors ${
                billingCycle === "monthly" ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {billingCycle === "monthly" && (
                <motion.div
                  layoutId="billing-toggle"
                  className="absolute inset-0 bg-card rounded-full border border-border shadow-sm"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              <span className="relative z-10">Monthly</span>
            </button>
            <button
              onClick={() => setBillingCycle("yearly")}
              className={`relative px-4 py-2 text-sm font-medium rounded-full transition-colors ${
                billingCycle === "yearly" ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              {billingCycle === "yearly" && (
                <motion.div
                  layoutId="billing-toggle"
                  className="absolute inset-0 bg-card rounded-full border border-border shadow-sm"
                  transition={{ type: "spring", stiffness: 500, damping: 30 }}
                />
              )}
              <span className="relative z-10">Yearly</span>
              <span className="relative z-10 ml-2 px-2 py-0.5 text-xs bg-accent/20 text-accent rounded-full">
                -20%
              </span>
            </button>
          </div>
        </motion.div>

        <motion.div
          ref={ref}
          initial={{ opacity: 0, y: 40 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="grid grid-cols-1 md:grid-cols-3 gap-6"
        >
          {plans.map((plan, index) => (
            <motion.div
              key={plan.name}
              initial={{ opacity: 0, y: 20 }}
              animate={isInView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.6, delay: 0.3 + index * 0.1 }}
              className={`relative p-6 rounded-2xl border transition-all duration-300 hover:scale-[1.02] ${
                plan.highlighted
                  ? "bg-primary/5 border-primary"
                  : "bg-card border-border hover:border-primary/50"
              }`}
            >
              {plan.highlighted && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-primary text-primary-foreground text-xs font-medium rounded-full">
                  Most Popular
                </div>
              )}

              <div className="mb-6">
                <h3 className="text-xl font-semibold text-foreground mb-2">{plan.name}</h3>
                <p className="text-muted-foreground text-sm">{plan.description}</p>
              </div>

              <div className="mb-6">
                <div className="flex items-baseline gap-1">
                  <span className="text-4xl font-bold text-foreground">${plan.price[billingCycle]}</span>
                  {plan.price.monthly > 0 && <span className="text-muted-foreground text-sm">/month</span>}
                </div>
                {billingCycle === "yearly" && plan.price.yearly > 0 && (
                  <p className="text-xs text-muted-foreground mt-1">Billed annually (${plan.price.yearly * 12}/year)</p>
                )}
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-3 text-sm text-foreground/80">
                    <Check className="w-4 h-4 text-accent shrink-0" strokeWidth={1.5} />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button
                className={`w-full rounded-full ${
                  plan.highlighted
                    ? "shimmer-btn bg-primary text-primary-foreground hover:bg-accent"
                    : "bg-secondary text-foreground hover:bg-primary/10 border border-border"
                }`}
              >
                {plan.cta}
              </Button>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}

// ============ FINAL CTA ============
function FinalCTASection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-100px" })

  return (
    <section id="contact" className="py-24 px-4">
      <motion.div
        ref={ref}
        initial={{ opacity: 0, y: 40 }}
        animate={isInView ? { opacity: 1, y: 0 } : {}}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-4xl mx-auto text-center"
      >
        <h2
          className="text-4xl sm:text-5xl lg:text-6xl font-bold text-foreground mb-6 tracking-tight"
          style={{ fontFamily: "var(--font-cal-sans)" }}
        >
          Ready to simplify HR?
        </h2>
        <p className="text-lg sm:text-xl text-muted-foreground mb-10 max-w-2xl mx-auto">
          Join thousands of companies already managing employees with Moolaikal. Start free, no credit card required.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <Button
            size="lg"
            className="shimmer-btn bg-primary text-primary-foreground hover:bg-accent rounded-full px-8 h-14 text-base font-medium shadow-lg shadow-primary/20"
          >
            Get Started for Free
            <ArrowRight className="ml-2 w-5 h-5" />
          </Button>
          <Button
            variant="outline"
            size="lg"
            className="rounded-full px-8 h-14 text-base font-medium border-border text-foreground hover:bg-secondary hover:text-foreground bg-transparent"
          >
            Schedule a Demo
          </Button>
        </div>

        <p className="mt-8 text-sm text-muted-foreground">Starter plan free forever. Professional plans start at $49/month.</p>
      </motion.div>
    </section>
  )
}

// ============ FOOTER ============
function FooterSection() {
  const ref = useRef(null)
  const isInView = useInView(ref, { once: true, margin: "-50px" })

  const footerLinks = {
    Product: ["Features", "Pricing", "Changelog", "Roadmap", "API"],
    Resources: ["Documentation", "Guides", "Blog", "Community", "Templates"],
    Company: ["About", "Careers", "Press", "Partners", "Contact"],
    Legal: ["Privacy", "Terms", "Security", "Cookies", "Licenses"],
  }

  return (
    <footer ref={ref} className="border-t border-border bg-background">
      <div className="max-w-6xl mx-auto px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.6 }}
          className="grid grid-cols-2 md:grid-cols-5 gap-8"
        >
          <div className="col-span-2 md:col-span-1">
            <a href="#" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">N</span>
              </div>
              <span className="font-semibold text-foreground">Moolaikal</span>
            </a>
            <p className="text-sm text-muted-foreground mb-4">Complete employee management for modern businesses.</p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-secondary border border-border">
              <span className="w-2 h-2 rounded-full bg-accent pulse-glow" />
              <span className="text-xs text-muted-foreground">All Systems Operational</span>
            </div>
          </div>

          {Object.entries(footerLinks).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-sm font-semibold text-foreground mb-4">{title}</h4>
              <ul className="space-y-3">
                {links.map((link) => (
                  <li key={link}>
                    <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={isInView ? { opacity: 1 } : {}}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-16 pt-8 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <p className="text-sm text-muted-foreground">&copy; {new Date().getFullYear()} Moolaikal, Inc. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Twitter
            </a>
            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              LinkedIn
            </a>
            <a href="#" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              Contact
            </a>
          </div>
        </motion.div>
      </div>
    </footer>
  )
}

// ============ MAIN LANDING PAGE COMPONENT ============
export default function LandingPage() {
  const [registrationOpen, setRegistrationOpen] = useState(false)
  return (
    <main className="min-h-screen bg-background">
      <LandingNavbar />
      <DemoBookingModal open={registrationOpen} onOpenChange={setRegistrationOpen} />
      <HeroSection onGetStartedClick={() => setRegistrationOpen(true)} />
      <LogoMarqueeSection />
      <HowItWorksSection />
      <FeaturesSection />
      <SolutionsSection />
      <PricingSection />
      <TestimonialsSection />
      <StatsSection />
      <FinalCTASection />
      <FooterSection />
    </main>
  )
}
