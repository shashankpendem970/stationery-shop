import React from 'react';

const WHATSAPP_ENQUIRY_URL =
  'https://wa.me/917386480520?text=Hello%21%20I%20would%20like%20to%20enquire%20about%20your%20stationery%20products%20and%20services.';

export const FloatingWhatsAppButton: React.FC = () => {
  return (
    <a
      href={WHATSAPP_ENQUIRY_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      title="Chat with us on WhatsApp"
      className="fixed bottom-[calc(91px+env(safe-area-inset-bottom))] right-4 md:bottom-[39px] md:right-6 z-40 inline-flex items-center justify-center w-[42px] h-[42px] sm:w-12 sm:h-12 md:w-[60px] md:h-[60px] bg-transparent transition-transform duration-300 ease-out hover:scale-105 hover:-translate-y-0.5 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#25D366] focus-visible:ring-offset-2 rounded-2xl"
    >
      <img
        src="/assets/whatsapp-icon.png"
        alt="WhatsApp chat icon for Maa Tarini Stationery & Book House"
        className="w-full h-full object-contain block select-none drop-shadow-[0_6px_14px_rgba(8,43,89,0.28)] hover:drop-shadow-[0_10px_20px_rgba(8,43,89,0.36)] transition-[filter] duration-300"
        draggable={false}
      />
    </a>
  );
};
