'use client';

import { useState } from 'react';
import { X, Users, MessageCircle } from 'lucide-react';
import { WhatsAppIcon } from '@/components/ui/whatsapp-icon';
import { WHATSAPP_COMMUNITY_URL, whatsappLink } from '@/lib/brand';
import { cn } from '@/lib/utils';

const CHAT_URL = whatsappLink('Hi PYAR! I have a question.');

export function WhatsAppFab() {
  const [open, setOpen] = useState(false);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3 print:hidden">
      {open && (
        <div className="w-64 overflow-hidden rounded-lg border border-green-600/20 bg-white shadow-elevated">
          <div className="bg-[#075E54] px-4 py-3 text-ivory-50">
            <p className="font-serif text-base">Chat with PYAR</p>
            <p className="text-xs text-ivory-200">We usually reply within minutes</p>
          </div>
          <div className="divide-y divide-ivory-200">
            <a
              href={CHAT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-4 py-3 text-sm text-ink-900 transition-colors hover:bg-ivory-100"
            >
              <MessageCircle className="h-5 w-5 text-green-600" />
              <span>
                <span className="block font-medium">Chat now</span>
                <span className="block text-xs text-ink-500">Orders, sizing &amp; styling help</span>
              </span>
            </a>
            {WHATSAPP_COMMUNITY_URL && (
              <a
                href={WHATSAPP_COMMUNITY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 px-4 py-3 text-sm text-ink-900 transition-colors hover:bg-ivory-100"
              >
                <Users className="h-5 w-5 text-green-600" />
                <span>
                  <span className="block font-medium">Join our community</span>
                  <span className="block text-xs text-ink-500">New drops &amp; member-only deals</span>
                </span>
              </a>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close WhatsApp menu' : 'Contact us on WhatsApp'}
        aria-expanded={open}
        className={cn(
          'flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-elevated transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-green-700',
        )}
      >
        {open ? <X className="h-7 w-7" /> : <WhatsAppIcon className="h-8 w-8" />}
      </button>
    </div>
  );
}
