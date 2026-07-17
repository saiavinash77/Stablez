"use client";

import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b border-border-subtle px-6 py-4 flex items-center justify-between bg-background-surface sticky top-0 z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center shadow-glow">
            <span className="text-black font-bold text-lg">S</span>
          </div>
          <span className="text-xl font-semibold text-foreground">Stablez</span>
        </div>
        <div className="flex gap-3">
          <Link href="/login" className="px-4 py-2 text-foreground-secondary hover:text-foreground font-medium rounded-md hover:bg-background-raised transition-colors">
            Log in
          </Link>
          <Link href="/register">
            <Button variant="primary">Get Started</Button>
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-6xl mx-auto px-6 pt-16 pb-20 text-center relative overflow-hidden">
        {/* Gradient backgrounds */}
        <div className="absolute top-20 right-0 w-[450px] h-[450px] bg-gradient-radial from-accent-glow-strong to-transparent rounded-full blur-[120px] opacity-40 -z-10" />
        <div className="absolute bottom-0 left-0 w-[350px] h-[350px] bg-gradient-radial from-success-bg to-transparent rounded-full blur-[100px] opacity-30 -z-10" />

        {/* Badge */}
        <div className="flex justify-center mb-12">
          <div className="inline-flex items-center gap-3 px-5 py-3 rounded-full bg-background-surface border border-border-subtle shadow-sm">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center flex-shrink-0">
              <span className="text-black font-bold text-sm">S</span>
            </div>
            <span className="text-xs font-bold text-foreground uppercase tracking-[0.2em]">
              The Next Door for Laid Off People
            </span>
          </div>
        </div>

        {/* Main Headline */}
        <div className="mb-10 relative">
          <h1 className="text-5xl md:text-7xl font-bold leading-tight text-foreground relative z-10">
            <div>
              IF YOU'RE <span className="relative inline-block">
                <span className="relative z-10 text-danger">FIRED</span>
                <div className="absolute inset-y-[-30%] inset-x-[-15%] bg-danger-bg blur-[70px] opacity-50 -z-10" />
                <div className="absolute top-1/2 left-0 right-0 transform -translate-y-1/2">
                  <div className="h-3 md:h-5 bg-danger" style={{ 
                    boxShadow: '0 0 20px hsl(var(--danger) / 0.6)' 
                  }} />
                </div>
              </span>,
            </div>
            <div>GET READY TO BE</div>
            <div className="relative inline-block">
              <span className="text-success">HIRED</span>
              <div className="absolute left-0 right-0 bg-success h-3 md:h-5" style={{ 
                bottom: '-0.5rem',
                boxShadow: '0 4px 20px hsl(var(--success) / 0.4)' 
              }} />
            </div>
            <span className="text-success">.</span>
          </h1>
        </div>

        <p className="text-lg md:text-xl text-foreground-secondary max-w-3xl mx-auto mb-8 leading-relaxed">
          This is not another resume dump. It is a <span className="text-foreground font-semibold">guided proof-of-fit experience</span> that helps people move from setback to opportunity with clarity.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
          <Link href="/register?role=candidate">
            <Button variant="primary" size="lg" className="text-base">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
              I Was Laid Off — Get Started
            </Button>
          </Link>
          <Link href="/register?role=recruiter">
            <Button variant="secondary" size="lg" className="text-base">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
              I'm Hiring Talent
            </Button>
          </Link>
        </div>

        {/* Trust Indicators */}
        <div className="flex flex-wrap items-center justify-center gap-8 mt-10 text-sm text-foreground-secondary">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-success flex items-center justify-center flex-shrink-0">
              <svg className="w-3 h-3 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="font-medium">500+ Verified Candidates</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-success flex items-center justify-center flex-shrink-0">
              <svg className="w-3 h-3 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="font-medium">1,200+ Interviews Completed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-success flex items-center justify-center flex-shrink-0">
              <svg className="w-3 h-3 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={3}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <span className="font-medium">98% Proctoring Pass</span>
          </div>
        </div>
      </section>

      {/* The experience */}
      <section className="bg-background-surface py-16">
        <div className="max-w-5xl mx-auto px-6">
          <div className="text-center mb-10">
            <p className="text-sm uppercase tracking-[0.2em] text-accent font-semibold mb-3">A clearer journey</p>
            <h2 className="text-3xl font-bold mb-3 text-foreground">From setback to signal</h2>
            <p className="text-foreground-secondary max-w-2xl mx-auto">The experience is designed as a simple progression: tell your story, prove your fit, and enter a professional network that can actually help you move forward.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="bg-background border border-border-subtle">
              <CardContent className="p-6">
                <div className="text-accent text-2xl font-bold mb-3">01</div>
                <h3 className="font-semibold text-lg mb-2 text-foreground">Tell your story</h3>
                <p className="text-foreground-secondary">Move past the resume and explain your background, momentum, and direction in a guided conversation.</p>
              </CardContent>
            </Card>
            <Card className="bg-background border border-border-subtle">
              <CardContent className="p-6">
                <div className="text-accent text-2xl font-bold mb-3">02</div>
                <h3 className="font-semibold text-lg mb-2 text-foreground">Create proof</h3>
                <p className="text-foreground-secondary">Take a structured interview and turn your experience into a transparent scorecard that recruiters can trust.</p>
              </CardContent>
            </Card>
            <Card className="bg-background border border-border-subtle">
              <CardContent className="p-6">
                <div className="text-accent text-2xl font-bold mb-3">03</div>
                <h3 className="font-semibold text-lg mb-2 text-foreground">Join the network</h3>
                <p className="text-foreground-secondary">Discover communities, share updates, and stay visible to the right opportunities as your profile evolves.</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border-subtle py-12 bg-background-surface">
        <div className="max-w-5xl mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-accent to-accent-hover flex items-center justify-center shadow-glow">
                <span className="text-black font-semibold text-lg">S</span>
              </div>
              <div>
                <div className="font-semibold text-lg text-foreground">Stablez</div>
                <div className="text-xs text-foreground-tertiary">The Next Door for Laid-Off Talent</div>
              </div>
            </div>

            <div className="flex items-center gap-6 text-sm text-foreground-secondary">
              <Link href="/login" className="hover:text-foreground">Log in</Link>
              <Link href="/register" className="hover:text-foreground">Sign up</Link>
              <Link href="/about" className="hover:text-foreground">About</Link>
            </div>
          </div>

          <div className="mt-8 pt-8 border-t border-border-subtle text-center text-sm text-foreground-tertiary">
            <p>© 2026 Stablez.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}