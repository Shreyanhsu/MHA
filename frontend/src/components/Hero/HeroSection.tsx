import React from 'react';
import { Button } from '@/components/Common/Button';
import { Container } from '@/components/Common/Container';

interface HeroSectionProps {
  title: string;
  subtitle: string;
  primaryButtonText: string;
  primaryButtonAction: () => void;
  secondaryButtonText?: string;
  secondaryButtonAction?: () => void;
  backgroundImage?: string;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  title,
  subtitle,
  primaryButtonText,
  primaryButtonAction,
  secondaryButtonText,
  secondaryButtonAction,
  backgroundImage,
}) => {
  return (
    <div
      className="relative w-full py-24 lg:py-48 flex items-center justify-center"
      style={backgroundImage ? {
        backgroundImage: `linear-gradient(135deg, rgba(0, 137, 139, 0.85), rgba(74, 144, 226, 0.85)), url(${backgroundImage})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      } : {
        background: 'linear-gradient(135deg, #008B8B, #4A90E2)',
      }}
    >
      <Container>
        <div className="text-center text-white">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold mb-6 leading-tight">
            {title}
          </h1>
          <p className="text-lg sm:text-xl mb-8 max-w-3xl mx-auto leading-relaxed">
            {subtitle}
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button
              variant="primary"
              size="lg"
              onClick={primaryButtonAction}
              className="bg-white text-teal-600 hover:bg-gray-100"
            >
              {primaryButtonText}
            </Button>
            {secondaryButtonText && secondaryButtonAction && (
              <Button
                variant="ghost"
                size="lg"
                onClick={secondaryButtonAction}
                className="text-white border-2 border-white hover:bg-white hover:text-teal-600"
              >
                {secondaryButtonText}
              </Button>
            )}
          </div>
        </div>
      </Container>
    </div>
  );
};
