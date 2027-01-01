import React from 'react';
import { BrandMark } from './BrandMark';
import type { AppRoute } from '../types/brief';

interface FooterProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  return (
    <footer className="bg-[#F7F5F0] border-t border-[#18211F]/10 py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-10 border-b border-[#18211F]/10">
          {/* Product Information */}
          <div className="lg:col-span-4 space-y-3">
            <a
              href="#/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('landing');
              }}
              className="inline-flex items-center gap-2.5 text-[#18211F] font-bold text-lg tracking-tight"
            >
              <BrandMark className="w-7 h-7" />
              <span>BriefReady</span>
            </a>
            <p className="text-sm text-[#18211F]/75 leading-relaxed max-w-sm">
              From Ambiguous Client Requests to Verified Project Requirements.
            </p>
            <p className="text-xs text-[#18211F]/55 leading-relaxed max-w-sm">
              Requirement intelligence platform for turning ambiguous client intake into
              structured, editable project briefs.
            </p>
          </div>

          {/* Navigation */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold text-[#18211F] mb-3.5">
              Navigation
            </h3>
            <ul className="space-y-2.5 text-sm text-[#18211F]/70">
              <li>
                <a
                  href="#product"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('landing', 'product');
                  }}
                  className="hover:text-[#18211F] transition-colors"
                >
                  Product
                </a>
              </li>
              <li>
                <a
                  href="#how-it-works"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('landing', 'how-it-works');
                  }}
                  className="hover:text-[#18211F] transition-colors"
                >
                  How It Works
                </a>
              </li>
              <li>
                <a
                  href="#features"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('landing', 'features');
                  }}
                  className="hover:text-[#18211F] transition-colors"
                >
                  Features
                </a>
              </li>
              <li>
                <a
                  href="#about"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('landing', 'about');
                  }}
                  className="hover:text-[#18211F] transition-colors"
                >
                  About
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('signin')}
                  className="hover:text-[#18211F] transition-colors cursor-pointer"
                >
                  Workspace
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('signin')}
                  className="hover:text-[#18211F] transition-colors cursor-pointer"
                >
                  Sign In
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('client-signin')}
                  className="hover:text-[#18211F] transition-colors cursor-pointer"
                >
                  Client Login
                </button>
              </li>
            </ul>
          </div>

          {/* Features */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold text-[#18211F] mb-3.5">
              Capabilities
            </h3>
            <ul className="space-y-2 text-sm text-[#18211F]/70">
              <li>AI Requirement Extraction</li>
              <li>Specified / Needs Clarification / Not Provided Triage</li>
              <li>Evidence-Linked Findings</li>
              <li>Ambiguity Detection</li>
              <li>Not Provided Analysis</li>
              <li>Client Question Generation</li>
              <li>Editable Project Brief</li>
            </ul>
          </div>

          {/* Team Information */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold text-[#18211F] mb-3.5">
              Team Information
            </h3>
            <div className="space-y-2.5 text-sm text-[#18211F]/75">
              <div>
                <span className="text-xs text-[#18211F]/50 block">Team Name</span>
                <span className="font-semibold text-[#18211F]">Tech Dynamites</span>
              </div>
              <div>
                <span className="text-xs text-[#18211F]/50 block">Team Leader</span>
                <span className="font-medium text-[#18211F]">Vedant Dalvi</span>
              </div>
              <div>
                <span className="text-xs text-[#18211F]/50 block">Team Member</span>
                <span className="font-medium text-[#18211F]">Prince Gupta</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#18211F]/55">
          <span>BriefReady · Requirement Intelligence Platform</span>
          <span>Built by Tech Dynamites (Vedant Dalvi &amp; Prince Gupta)</span>
        </div>
      </div>
    </footer>
  );
};
