import React, { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { motion } from "framer-motion";


function calculateGap(width) {
  const minWidth = 1024;
  const maxWidth = 1456;
  const minGap = 60;
  const maxGap = 86;
  if (width <= minWidth) return minGap;
  if (width >= maxWidth)
    return Math.max(minGap, maxGap + 0.06018 * (width - maxWidth));
  return minGap + (maxGap - minGap) * ((width - minWidth) / (maxWidth - minWidth));
}

export const BagViewsCarousel = ({
  views,
  autoplay = true,
  colors = {},
  fontSizes = {},
  reverse = false,
  eagerHero = false,
  onAddToManifest,
  addPrice,
  outOfStock = false,
}) => {
  const colorName = colors.name ?? "#000";
  const colorDesignation = colors.designation ?? "#6b7280";
  const colorTestimony = colors.testimony ?? "#4b5563";
  const colorArrowBg = colors.arrowBackground ?? "#141414";
  const colorArrowFg = colors.arrowForeground ?? "#f1f1f7";
  const colorArrowHoverBg = colors.arrowHoverBackground ?? "#00a6fb";
  const fontSizeName = fontSizes.name ?? "1.5rem";
  const fontSizeDesignation = fontSizes.designation ?? "0.925rem";
  const fontSizeQuote = fontSizes.quote ?? "1.125rem";

  const [activeIndex, setActiveIndex] = useState(0);
  const [hoverPrev, setHoverPrev] = useState(false);
  const [hoverNext, setHoverNext] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [containerWidth, setContainerWidth] = useState(1200);
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);

  const imageContainerRef = useRef(null);
  const autoplayIntervalRef = useRef(null);

  const viewsLength = useMemo(() => views.length, [views]);
  const activeView = views[activeIndex] || views[0];

  useEffect(() => {
    function handleResize() {
      if (imageContainerRef.current) {
        setContainerWidth(imageContainerRef.current.offsetWidth);
      }
    }
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    if (!autoplay || isHovered || isPaused) {
      if (autoplayIntervalRef.current) clearInterval(autoplayIntervalRef.current);
      return;
    }
    autoplayIntervalRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % viewsLength);
    }, 5000);
    return () => {
      if (autoplayIntervalRef.current) clearInterval(autoplayIntervalRef.current);
    };
  }, [autoplay, isHovered, isPaused, viewsLength]);

  const handleNext = useCallback(() => {
    setIsPaused(true);
    setActiveIndex((prev) => (prev + 1) % viewsLength);
    if (autoplayIntervalRef.current) clearInterval(autoplayIntervalRef.current);
  }, [viewsLength]);

  const handlePrev = useCallback(() => {
    setIsPaused(true);
    setActiveIndex((prev) => (prev - 1 + viewsLength) % viewsLength);
    if (autoplayIntervalRef.current) clearInterval(autoplayIntervalRef.current);
  }, [viewsLength]);

  const handleKeyDown = useCallback((e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      handlePrev();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      handleNext();
    }
  }, [handlePrev, handleNext]);

  function getImageStyle(index) {
    const gap = calculateGap(containerWidth);
    const maxStickUp = gap * 0.8;
    const isActive = index === activeIndex;
    const isLeft = (activeIndex - 1 + viewsLength) % viewsLength === index;
    const isRight = (activeIndex + 1) % viewsLength === index;
    if (isActive) {
      return {
        zIndex: 3,
        opacity: 1,
        pointerEvents: "auto",
        transform: `translateX(0px) translateY(0px) scale(1) rotateY(0deg)`,
        transition: "all 0.8s cubic-bezier(.4,2,.3,1)",
      };
    }
    if (isLeft) {
      return {
        zIndex: 2,
        opacity: 1,
        pointerEvents: "none",
        transform: `translateX(-${gap}px) translateY(-${maxStickUp}px) scale(0.85) rotateY(15deg)`,
        transition: "all 0.8s cubic-bezier(.4,2,.3,1)",
      };
    }
    if (isRight) {
      return {
        zIndex: 2,
        opacity: 1,
        pointerEvents: "none",
        transform: `translateX(${gap}px) translateY(-${maxStickUp}px) scale(0.85) rotateY(-15deg)`,
        transition: "all 0.8s cubic-bezier(.4,2,.3,1)",
      };
    }
    return {
      zIndex: 1,
      opacity: 0,
      pointerEvents: "none",
      transition: "all 0.8s cubic-bezier(.4,2,.3,1)",
    };
  }

  const quoteVariants = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -20 },
  };

  const minSwipeDistance = 50;

  const onTouchStart = (e) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e) => setTouchEnd(e.targetTouches[0].clientX);

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    if (distance > minSwipeDistance) handleNext();
    if (distance < -minSwipeDistance) handlePrev();
  };

  return (
    <div
      className="testimonial-container"
      tabIndex={0}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onKeyDown={handleKeyDown}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div className={`testimonial-grid ${reverse ? "reverse-layout" : ""}`}>
        <div className="image-container" ref={imageContainerRef}>
          {views.map((view, index) => (
            <div
              key={view.src}
              className="testimonial-image-box"
              style={getImageStyle(index)}
            >
              <img
                src={view.src}
                alt={view.name}
                className="testimonial-image"
                data-index={index}
                width="700"
                height="700"
                loading={eagerHero && index === 0 ? "eager" : "lazy"}
                fetchPriority={eagerHero && index === 0 ? "high" : undefined}
                decoding="async"
              />
            </div>
          ))}
        </div>
        <div className="testimonial-content">
          <motion.div
            key={`${activeView.name}-${activeIndex}`}
            variants={quoteVariants}
            initial={false}
            animate="animate"
            transition={{ duration: 0.25, ease: "easeInOut" }}
          >
            <h3 className="name" style={{ color: colorName, fontSize: fontSizeName, fontFamily: "'Syne', sans-serif", fontWeight: 700 }}>
              {activeView.name}
            </h3>
            <p className="designation" style={{ color: colorDesignation, fontSize: fontSizeDesignation, letterSpacing: '.15em', textTransform: 'uppercase', marginBottom: '1.5rem', fontWeight: 600 }}>
              {activeView.designation}
            </p>
            <p className="quote" style={{ color: colorTestimony, fontSize: fontSizeQuote, lineHeight: 1.62 }}>
              {activeView.quote}
            </p>
          </motion.div>
          <div className="arrow-buttons" style={{ alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="arrow-button"
              onClick={handlePrev}
              style={{ backgroundColor: hoverPrev ? colorArrowHoverBg : colorArrowBg }}
              onMouseEnter={() => setHoverPrev(true)}
              onMouseLeave={() => setHoverPrev(false)}
              aria-label="Previous view"
            >
              <FaArrowLeft size={18} color={colorArrowFg} />
            </button>
            <button
              type="button"
              className="arrow-button"
              onClick={handleNext}
              style={{ backgroundColor: hoverNext ? colorArrowHoverBg : colorArrowBg }}
              onMouseEnter={() => setHoverNext(true)}
              onMouseLeave={() => setHoverNext(false)}
              aria-label="Next view"
            >
              <FaArrowRight size={18} color={colorArrowFg} />
            </button>
            {onAddToManifest && (
              <button
                type="button"
                className="features-manifest-cta"
                disabled={outOfStock}
                onClick={onAddToManifest}
                style={{
                  marginLeft: 'auto',
                  minHeight: '46px',
                  padding: '0 22px',
                  borderRadius: '999px',
                  border: 'none',
                  background: outOfStock ? 'rgba(128,128,128,0.35)' : '#c55d2d',
                  color: '#ffffff',
                  fontFamily: "'Manrope', 'Inter', sans-serif",
                  fontVariantNumeric: 'tabular-nums',
                  fontSize: '0.86rem',
                  fontWeight: 700,
                  cursor: outOfStock ? 'not-allowed' : 'pointer',
                  transition: 'background-color 0.2s, transform 0.2s',
                }}
              >
                {outOfStock
                  ? 'Out of Stock'
                  : addPrice
                    ? `Add to Manifest · ₹${Number(addPrice).toLocaleString('en-IN')}`
                    : 'Add to Manifest'}
              </button>
            )}
          </div>
        </div>
      </div>
      <style>{`
        .testimonial-container {
          width: 100%;
          max-width: 1200px;
          padding: 2rem;
          margin: 0 auto;
          overflow: hidden;
        }
        .testimonial-grid {
          display: grid;
          gap: 5rem;
        }
        .image-container {
          position: relative;
          width: 100%;
          height: 28rem;
          perspective: 1000px;
        }
        .testimonial-image-box {
          position: absolute;
          width: 100%;
          height: 100%;
          border-radius: 1.5rem;
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.9) 0%, rgba(255, 255, 255, 0.65) 100%);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          border: 1px solid rgba(255, 255, 255, 0.6);
          border-top: 1px solid rgba(255, 255, 255, 0.9);
          border-left: 1px solid rgba(255, 255, 255, 0.8);
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.6), inset 0 2px 20px rgba(255, 255, 255, 0.5);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 0.5rem;
        }
        .testimonial-image {
          width: 100%;
          height: 100%;
          object-fit: contain;
          transform: scale(1.35);
        }
        .testimonial-content {
          display: flex;
          flex-direction: column;
          justify-content: center;
        }
        .name {
          margin: 0 0 0.5rem;
        }
        .designation {
          margin: 0 0 2rem;
        }
        .arrow-buttons {
          display: flex;
          gap: 1rem;
          padding-top: 2rem;
          position: relative;
          z-index: 10;
        }
        .arrow-button {
          width: 3rem;
          height: 3rem;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: background-color 0.3s;
          border: none;
        }
        @media (min-width: 768px) {
          .testimonial-grid {
            grid-template-columns: 1fr 1fr;
            align-items: center;
            gap: 8rem;
          }
          .testimonial-grid.reverse-layout .image-container {
            order: 2;
          }
          .testimonial-grid.reverse-layout .testimonial-content {
            order: 1;
          }
        }
        @media (max-width: 767px) {
          .testimonial-container {
            padding: 0;
          }
          .testimonial-grid {
            grid-template-columns: 1fr;
            gap: 1.75rem;
          }
          .testimonial-grid.reverse-layout .image-container {
            order: 0;
          }
          .testimonial-grid.reverse-layout .testimonial-content {
            order: 0;
          }
          .image-container {
            height: 290px;
            overflow: hidden;
            border-radius: 1.25rem;
          }
          .arrow-buttons {
            padding-top: 1.25rem;
            gap: 0.75rem;
          }
          .arrow-button {
            min-width: 44px;
            min-height: 44px;
          }
          .features-manifest-cta {
            width: 100%;
            margin-left: 0 !important;
            min-height: 48px;
          }
        }
      `}</style>
    </div>
  );
};
