import React from 'react';
import { Activity } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MonitorExample {
  name: string;
  role: string;
  quote: string;
  avatarText?: string;
}

export function BrutalistTestimonials() {
  const examples: MonitorExample[] = [
    {
      name: 'Storefront', role: 'GET /products', avatarText: '01',
      quote: 'Your homepage loads, but the product catalog times out. Check the catalog directly so you can see when shoppers lose access.',
    },
    {
      name: 'Sign in', role: 'GET /login', avatarText: '02',
      quote: 'A deploy breaks the login page. Track its response code and see how long the error lasts after the release.',
    },
    {
      name: 'Payments', role: 'GET /health', avatarText: '03',
      quote: 'Check the payment service through a read-only health endpoint. You can monitor availability without placing a test order.',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center max-w-7xl mx-auto px-6 lg:px-8">
      {examples.map((example, idx) => {
        const isCenter = idx === 1;

        return (
          <div
            key={idx}
            className={cn(
              'p-8 rounded-2xl brutalist-card flex flex-col justify-between transition-all duration-300',
              isCenter
                ? 'bg-[#171e19] text-white lg:-translate-y-4 shadow-2xl border-2 border-[#ffe17c]/40'
                : 'bg-white text-[#171e19] border border-[#171e19]/10 shadow-md'
            )}
          >
            <div>
              <div className="flex items-center gap-2 mb-6 font-mono text-xs">
                <Activity size={20} className={isCenter ? 'text-yellow' : 'text-charcoal'} /> {example.role}
              </div>

              {/* Satoshi-medium body text (lg) */}
              <p
                className={cn(
                  'font-satoshi font-medium text-lg lg:text-xl leading-relaxed mb-8',
                  isCenter ? 'text-white' : 'text-[#171e19]'
                )}
              >
                {example.quote}
              </p>
            </div>

            {/* Avatar footer: 12x12 (48px) with grayscale filters and 'Anton' uppercase names */}
            <div
              className={cn(
                'pt-6 border-t flex items-center gap-4',
                isCenter ? 'border-white/10' : 'border-[#171e19]/10'
              )}
            >
              <div
                className={cn(
                  'h-12 w-12 rounded-full flex items-center justify-center font-anton text-base shrink-0 filter grayscale shadow-xs',
                  isCenter ? 'bg-[#ffe17c] text-[#171e19]' : 'bg-[#171e19] text-white'
                )}
              >
                {example.avatarText}
              </div>
              <div>
                <h4
                  className={cn(
                    'font-anton text-lg tracking-normal uppercase leading-tight',
                    isCenter ? 'text-white' : 'text-[#171e19]'
                  )}
                >
                  {example.name}
                </h4>
                <p
                  className={cn(
                    'font-satoshi text-xs font-medium mt-0.5',
                    isCenter ? 'text-[#b7c6c2]' : 'text-[#171e19]/60'
                  )}
                >
                  Example monitor
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default BrutalistTestimonials;

