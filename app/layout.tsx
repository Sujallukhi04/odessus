import React from 'react';
import Sidebar from '@/components/Sidebar';
import './globals.css';

export const metadata = {
  title: 'Discount Rule Engine | SaaS Pricing Platform',
  description: 'Dynamic discount calculation & explainable rule evaluation engine',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full bg-slate-50">
      <body className="h-full flex flex-col font-sans antialiased text-slate-900 bg-slate-50">
        <Sidebar />
        <div className="lg:pl-64 flex flex-col flex-1 min-h-screen">
          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
