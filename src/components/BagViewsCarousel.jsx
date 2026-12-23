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
  const [isMobileView, setIsMobileView] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 767px)').matches : false
  );
  const [touchStart, setTouchStart] = useState(null);
  const [touchEnd, setTouchEnd] = useState(null);

  const imageContainerRef = useRef(null);
  const autoplayIntervalRef = useRef(null);

  const viewsLength = useMemo(() => views.length, [views]);
  const activeView = views[activeIndex] || views[0];

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    function handleResize() {
      setIsMobileView(mq.matches);
      if (imageContainerRef.current) {
        setContainerWidth(imageContainerRef.current.offsetWidth);
      }
    }
    handleResize();
    window.addEventListener("resize", handleResize);
    mq.addEventListener("change", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      mq.removeEventListener("change", handleResize);
    };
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
    const isActive = index === activeIndex;
    if (isMobileView) {
      return {
        zIndex: isActive ? 3 : 1,
        opacity: isActive ? 1 : 0,
        pointerEvents: isActive ? "auto" : "none",
        transform: "translateX(0px) translateY(0px) scale(1) rotateY(0deg)",
        transition: "opacity 0.25s ease",
      };
    }
    const gap = calculateGap(containerWidth);
    const maxStickUp = gap * 0.8;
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
          {isMobileView && (
            <>
              <button
                type="button"
                className="testimonial-edge-arrow is-prev"
                onClick={handlePrev}
                aria-label="Previous view"
              >
                <FaArrowLeft size={16} />
              </button>
              <button
                type="button"
                className="testimonial-edge-arrow is-next"
                onClick={handleNext}
                aria-label="Next view"
              >
                <FaArrowRight size={16} />
              </button>
            </>
          )}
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
            <div className="testimonial-inline-arrows">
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
            </div>
            {onAddToManifest && (
              <button
                type="button"
                className={`features-manifest-cta${outOfStock ? ' is-out-of-stock' : ''}`}
                disabled={outOfStock}
                onClick={onAddToManifest}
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
    </div>
  );
};
