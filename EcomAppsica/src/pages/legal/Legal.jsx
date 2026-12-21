import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, ShieldCheck, FileText, RotateCcw } from 'lucide-react';
import PageHeading from '../../Components/common/PageHeading';

const LEGAL_CONTENT = {
  privacy: {
    eyebrow: 'TRUST & SECURITY',
    title: 'Privacy Policy',
    icon: ShieldCheck,
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. Information We Collect',
        body: 'We collect only the details needed to process your orders, deliver parcels accurately, and keep your account secure — including your name, email address, phone number, and delivery address.',
      },
      {
        heading: '2. How We Use Your Data',
        body: 'Your information is used strictly for order fulfillment, real-time shipment tracking, customer support, and (only if opted in) newsletter updates. We never sell your personal information to third parties.',
      },
      {
        heading: '3. Payment & Account Security',
        body: 'All checkout transactions are encrypted and processed via verified payment gateways. Sensitive payment credentials are never stored on our servers.',
      },
    ],
  },
  terms: {
    eyebrow: 'PLATFORM GUIDELINES',
    title: 'Terms of Service',
    icon: FileText,
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. Using StunnerYsl',
        body: 'By browsing or placing an order on StunnerYsl, you agree to provide accurate contact and delivery information and to use our marketplace responsibly.',
      },
      {
        heading: '2. Pricing & Availability',
        body: 'All listed prices are in Indian Rupees (INR) and inclusive of applicable taxes unless stated otherwise. Product availability is updated in real time across verified sellers.',
      },
      {
        heading: '3. Orders & Cancellations',
        body: 'Orders can be cancelled before dispatch directly from your Track Order or My Orders page. Once shipped, standard return guidelines apply.',
      },
    ],
  },
  refund: {
    eyebrow: 'HASSLE-FREE RETURNS',
    title: 'Refund & Return Policy',
    icon: RotateCcw,
    updated: 'Last updated: December 2026',
    sections: [
      {
        heading: '1. 30-Day Easy Returns',
        body: 'Eligible items in unused condition with original packaging can be returned within 30 days of delivery. Doorstep pickup is arranged at no extra cost.',
      },
      {
        heading: '2. Refund Timeline',
        body: 'Once the returned item passes quality verification, refunds are initiated to your original payment method within 3–5 business days.',
      },
      {
        heading: '3. Damaged or Wrong Items',
        body: 'If you receive a damaged or incorrect item, contact support@stunnerysl.com or raise a return request from My Orders for an instant replacement or full refund.',
      },
    ],
  },
};

export default function Legal({ type = 'privacy' }) {
  const doc = LEGAL_CONTENT[type] || LEGAL_CONTENT.privacy;
  const Icon = doc.icon;

  return (
    <div className="container store-page" style={{ maxWidth: 880 }}>
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={14} />
        <span>{doc.title}</span>
      </div>

      <PageHeading eyebrow={doc.eyebrow} title={doc.title}>
        {doc.updated}
      </PageHeading>

      <div
        style={{
          background: '#ffffff',
          border: '1px solid #eaede7',
          borderRadius: 20,
          padding: 'clamp(22px, 4vw, 38px)',
          boxShadow: '0 6px 24px rgba(0, 0, 0, 0.04)',
          display: 'grid',
          gap: 24,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#063b2c' }}>
          <Icon size={24} />
          <strong style={{ fontSize: '1rem' }}>StunnerYsl Customer Commitment</strong>
        </div>

        {doc.sections.map((section) => (
          <section key={section.heading} style={{ borderTop: '1px solid #f0f2ed', paddingTop: 18 }}>
            <h2 style={{ fontSize: '1.15rem', marginBottom: 8, color: '#063b2c' }}>{section.heading}</h2>
            <p style={{ color: '#374151', fontSize: '0.94rem', lineHeight: 1.7 }}>{section.body}</p>
          </section>
        ))}

        <div style={{ borderTop: '1px solid #f0f2ed', paddingTop: 20, display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <Link to="/products" className="btn btn-primary">
            Continue Shopping
          </Link>
          <Link to="/track-order" className="btn btn-secondary">
            Track Order
          </Link>
        </div>
      </div>
    </div>
  );
}
