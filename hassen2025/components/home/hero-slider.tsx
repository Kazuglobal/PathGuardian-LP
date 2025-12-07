"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";

type HeroSlide = {
  id: string;
  title: string;
  description: string;
  image: { src: string; alt: string };
  href: string;
};

type HeroSliderProps = {
  slides: HeroSlide[];
  ctaLabel: string;
  sliderLabel: string;
  controlsLabel: {
    previous: string;
    next: string;
    slide: string;
  };
};

export function HeroSlider({
  slides,
  ctaLabel,
  sliderLabel,
  controlsLabel,
}: HeroSliderProps) {
  const slideCount = slides.length;
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (slideCount <= 1) {
      return;
    }

    const timer = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slideCount);
    }, 8000);

    return () => window.clearInterval(timer);
  }, [slideCount]);

  const activeSlide = useMemo(() => {
    if (slideCount === 0) {
      return null;
    }

    return slides[activeIndex] ?? slides[0];
  }, [activeIndex, slideCount, slides]);

  if (!activeSlide) {
    return null;
  }

  const moveTo = (index: number) => {
    if (index < 0) {
      setActiveIndex(slideCount - 1);
      return;
    }
    if (index >= slideCount) {
      setActiveIndex(0);
      return;
    }
    setActiveIndex(index);
  };

  return (
    <div
      className="hero-slider"
      role="group"
      aria-roledescription="carousel"
      aria-label={sliderLabel}
      aria-live="polite"
    >
      <div className="hero-slider__media">
        <figure className="hero-slider__figure">
          <Image
            src={activeSlide.image.src}
            alt={activeSlide.image.alt}
            fill
            priority
            sizes="(min-width: 960px) 480px, 90vw"
            className="hero-slider__image"
          />
          <figcaption className="hero-slider__meta">
            <div>
              <p className="hero-slider__eyebrow">
                {activeIndex + 1}/{slideCount}
              </p>
              <h2 className="hero-slider__title">{activeSlide.title}</h2>
              <p className="hero-slider__description">
                {activeSlide.description}
              </p>
            </div>
            <Link
              className="hero-slider__cta"
              href={activeSlide.href}
            >
              {ctaLabel}
            </Link>
          </figcaption>
        </figure>
      </div>
      {slideCount > 1 ? (
        <div className="hero-slider__controls">
          <button
            type="button"
            className="hero-slider__control hero-slider__control--prev"
            onClick={() => moveTo(activeIndex - 1)}
            aria-label={controlsLabel.previous}
          >
            {"<"}
          </button>
          <div
            className="hero-slider__dots"
            role="tablist"
            aria-label={sliderLabel}
          >
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={index === activeIndex}
                aria-label={`${controlsLabel.slide} ${index + 1} / ${slideCount}`}
                className="hero-slider__dot"
                onClick={() => moveTo(index)}
                data-active={index === activeIndex}
              />
            ))}
          </div>
          <button
            type="button"
            className="hero-slider__control hero-slider__control--next"
            onClick={() => moveTo(activeIndex + 1)}
            aria-label={controlsLabel.next}
          >
            {">"}
          </button>
        </div>
      ) : null}
    </div>
  );
}
