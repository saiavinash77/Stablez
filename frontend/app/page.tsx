"use client";

import { useState } from "react";
import Link from "next/link";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      {/* Nav */}
      <nav className="border-b px-6 py-4 flex items-center justify-between">
        <div className="text-xl font-bold text-gray-900">Layoff Rescue</div>
        <div className="flex gap-4">
          <Link href="/login" className="px-4 py-2 text-gray-600 hover:text-gray-900">Log in</Link>
          <Link href="/register" className="px-4 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600">Get Started</Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-5xl mx-auto px-6 pt-20 pb-16 text-center">
        <h1 className="text-5xl font-bold text-gray-900 mb-6">
          You were laid off.<br />
          <span className="text-amber-500">You are not forgotten.</span>
        </h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-10">
          The only platform built for laid-off professionals. Get AI-interviewed, scored transparently, and matched with recruiters who value your experience.
        </p>
        <div className="flex gap-4 justify-center">
          <Link href="/register?role=candidate" className="px-8 py-3 bg-amber-500 text-white rounded-lg font-medium hover:bg-amber-600">
            I am a Candidate
          </Link>
          <Link href="/register?role=recruiter" className="px-8 py-3 border border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50">
            I am a Recruiter
          </Link>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-gray-50 py-16">
        <div className="max-w-5xl mx-auto px-6">
          <h2 className="text-3xl font-bold text-center mb-12">How it works</h2>
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="text-amber-500 text-2xl font-bold mb-3">01</div>
              <h3 className="font-bold text-lg mb-2">Verify & Onboard</h3>
              <p className="text-gray-600">Upload your layoff proof and resume. Get verified as a real displaced professional.</p>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="text-amber-500 text-2xl font-bold mb-3">02</div>
              <h3 className="font-bold text-lg mb-2">AI Interview</h3>
              <p className="text-gray-600">Take a structured AI interview. Get scored on accuracy, clarity, and problem-solving.</p>
            </div>
            <div className="bg-white p-6 rounded-xl shadow-sm">
              <div className="text-amber-500 text-2xl font-bold mb-3">03</div>
              <h3 className="font-bold text-lg mb-2">Get Hired</h3>
              <p className="text-gray-600">Recruiters see your transparent scorecard. No ghosting. No black boxes.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 text-center text-gray-500">
        <p> Layoff Rescue Platform. Built with purpose.</p>
      </footer>
    </div>
  );
}
