'use client';

import { useEffect, useRef, useState } from 'react';
import { Stock, Bubble } from '@/types/stock';

interface StockBubblesProps {
  onDataSourceChange?: (isLive: boolean) => void;
}

export default function StockBubbles({ onDataSourceChange }: StockBubblesProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [hoveredBubble, setHoveredBubble] = useState<Bubble | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isLiveData, setIsLiveData] = useState(true);
  const bubblesRef = useRef<Bubble[]>([]);
  const animationFrameRef = useRef<number | null>(null);
  const draggedBubbleRef = useRef<Bubble | null>(null);
  const lastMousePos = useRef({ x: 0, y: 0 });

  // Fetch stock data
  useEffect(() => {
    const fetchStocks = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const response = await fetch('/api/stocks');
        const data = await response.json();
        
        if (data.error) {
          setError(data.error);
          return;
        }
        
        const isLive = data.isLive || false;
        setIsLiveData(isLive);
        if (onDataSourceChange) {
          onDataSourceChange(isLive);
        }
        initializeBubbles(data.stocks);
        setIsLoading(false);
      } catch (error) {
        console.error('Error fetching stocks:', error);
        setError('Failed to load stock data');
        setIsLoading(false);
      }
    };

    fetchStocks();
    const interval = setInterval(fetchStocks, 60000); // Update every minute

    return () => clearInterval(interval);
  }, []);

  const initializeBubbles = (stocks: Stock[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const newBubbles: Bubble[] = stocks.map((stock) => {
      // Size based on market cap (normalized)
      const maxMarketCap = Math.max(...stocks.map(s => s.marketCap));
      const minMarketCap = Math.min(...stocks.map(s => s.marketCap));
      const minRadius = 40;
      const maxRadius = 150;
      const normalizedSize = (stock.marketCap - minMarketCap) / (maxMarketCap - minMarketCap);
      const radius = minRadius + (normalizedSize * (maxRadius - minRadius));

      // Enhanced color gradient based on change percentage
      const getColor = (changePercent: number) => {
        if (changePercent > 5) return '#10b981'; // emerald-500
        if (changePercent > 2) return '#22c55e'; // green-500
        if (changePercent > 0) return '#84cc16'; // lime-500
        if (changePercent > -2) return '#f59e0b'; // amber-500
        if (changePercent > -5) return '#ef4444'; // red-500
        return '#dc2626'; // red-600
      };

      return {
        ...stock,
        x: Math.random() * (canvas.width - radius * 2) + radius,
        y: Math.random() * (canvas.height - radius * 2) + radius,
        radius,
        // start gently
        vx: (Math.random() - 0.5) * 0.8,
        vy: (Math.random() - 0.5) * 0.8,
        color: getColor(stock.changePercent),
        mass: radius / 10,
        isDragging: false,
        lastX: 0,
        lastY: 0,
      };
    });

    setBubbles(newBubbles);
    bubblesRef.current = newBubbles;
  };

  // Animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Apply drag force towards mouse for the dragged bubble
      if (draggedBubbleRef.current) {
        const bubble = draggedBubbleRef.current;
        const { x: mouseX, y: mouseY } = lastMousePos.current;
        const springStrength = 0.1; // how strongly the bubble follows the cursor (slower)
        const maxPull = 5; // clamp the pull force so it feels smooth, not snappy

        let ax = (mouseX - bubble.x) * springStrength;
        let ay = (mouseY - bubble.y) * springStrength;

        // Clamp acceleration
        const mag = Math.sqrt(ax * ax + ay * ay) || 1;
        if (mag > maxPull) {
          ax = (ax / mag) * maxPull;
          ay = (ay / mag) * maxPull;
        }

        bubble.vx += ax;
        bubble.vy += ay;
      }

      // Update bubble positions
      bubblesRef.current.forEach((bubble) => {
        // Update position
        bubble.x += bubble.vx;
        bubble.y += bubble.vy;

        // Bounce off walls with energy loss
        const damping = 0.7;
        if (bubble.x - bubble.radius < 0 || bubble.x + bubble.radius > canvas.width) {
          bubble.vx *= -damping;
          bubble.x = Math.max(bubble.radius, Math.min(canvas.width - bubble.radius, bubble.x));
        }
        if (bubble.y - bubble.radius < 0 || bubble.y + bubble.radius > canvas.height) {
          bubble.vy *= -damping;
          bubble.y = Math.max(bubble.radius, Math.min(canvas.height - bubble.radius, bubble.y));
        }

        // Collision detection with other bubbles
        bubblesRef.current.forEach((otherBubble) => {
          if (bubble === otherBubble) return;

          const dx = otherBubble.x - bubble.x;
          const dy = otherBubble.y - bubble.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          const minDistance = bubble.radius + otherBubble.radius;

          if (distance < minDistance && distance > 0) {
            // More realistic collision physics
            const angle = Math.atan2(dy, dx);
            const sin = Math.sin(angle);
            const cos = Math.cos(angle);

            // Rotate velocities
            const vx1 = bubble.vx * cos + bubble.vy * sin;
            const vy1 = bubble.vy * cos - bubble.vx * sin;
            const vx2 = otherBubble.vx * cos + otherBubble.vy * sin;
            const vy2 = otherBubble.vy * cos - otherBubble.vx * sin;

            // Collision reaction with mass
            const m1 = bubble.mass || 1;
            const m2 = otherBubble.mass || 1;
            const vx1Final = ((m1 - m2) * vx1 + 2 * m2 * vx2) / (m1 + m2);
            const vx2Final = ((m2 - m1) * vx2 + 2 * m1 * vx1) / (m1 + m2);

            // Rotate velocities back
            const dampingAfterCollision = 0.9; // slow down after impact
            bubble.vx = (vx1Final * cos - vy1 * sin) * dampingAfterCollision;
            bubble.vy = (vy1 * cos + vx1Final * sin) * dampingAfterCollision;
            otherBubble.vx = (vx2Final * cos - vy2 * sin) * dampingAfterCollision;
            otherBubble.vy = (vy2 * cos + vx2Final * sin) * dampingAfterCollision;

            // Separate bubbles
            const overlap = minDistance - distance;
            const separateX = (overlap / 2) * cos;
            const separateY = (overlap / 2) * sin;
            bubble.x -= separateX;
            bubble.y -= separateY;
            otherBubble.x += separateX;
            otherBubble.y += separateY;
          }
        });

        // Apply friction (slightly stronger to keep things calmer)
        const dragFactor = bubble.isDragging ? 0.985 : 0.97;
        bubble.vx *= dragFactor;
        bubble.vy *= dragFactor;

        // Draw bubble
        drawBubble(ctx, bubble);
      });

      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  const drawBubble = (ctx: CanvasRenderingContext2D, bubble: Bubble) => {
    ctx.save();

    // Shadow for depth
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetX = 4;
    ctx.shadowOffsetY = 6;

    // Dark core with slight tint
    const coreGradient = ctx.createRadialGradient(
      bubble.x,
      bubble.y,
      bubble.radius * 0.1,
      bubble.x,
      bubble.y,
      bubble.radius
    );
    coreGradient.addColorStop(0, 'rgba(0, 0, 0, 0.1)');
    coreGradient.addColorStop(0.5, bubble.color + '55');
    coreGradient.addColorStop(1, 'rgba(0, 0, 0, 0.9)');

    ctx.beginPath();
    ctx.arc(bubble.x, bubble.y, bubble.radius, 0, Math.PI * 2);
    ctx.fillStyle = coreGradient;
    ctx.fill();

    // Turn off shadow for strokes/highlights
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;

    // Neon outer ring
    const ringGradient = ctx.createRadialGradient(
      bubble.x,
      bubble.y,
      bubble.radius * 0.55,
      bubble.x,
      bubble.y,
      bubble.radius
    );
    ringGradient.addColorStop(0, bubble.color + '00');
    ringGradient.addColorStop(0.6, bubble.color + 'aa');
    ringGradient.addColorStop(1, bubble.color + 'ff');

    ctx.beginPath();
    ctx.arc(bubble.x, bubble.y, bubble.radius - 1.5, 0, Math.PI * 2);
    ctx.strokeStyle = ringGradient;
    ctx.lineWidth = 5;
    ctx.stroke();

    // Extra white glow when dragging
    if (bubble.isDragging) {
      ctx.beginPath();
      ctx.arc(bubble.x, bubble.y, bubble.radius + 3, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Inner thin glow
    ctx.beginPath();
    ctx.arc(bubble.x, bubble.y, bubble.radius - 4, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Glossy highlight on top-left
    const highlightGradient = ctx.createRadialGradient(
      bubble.x - bubble.radius * 0.35,
      bubble.y - bubble.radius * 0.35,
      0,
      bubble.x - bubble.radius * 0.35,
      bubble.y - bubble.radius * 0.35,
      bubble.radius * 0.6
    );
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.55)');
    highlightGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.16)');
    highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

    ctx.beginPath();
    ctx.arc(
      bubble.x - bubble.radius * 0.35,
      bubble.y - bubble.radius * 0.35,
      bubble.radius * 0.45,
      0,
      Math.PI * 2
    );
    ctx.fillStyle = highlightGradient;
    ctx.fill();

    // Text with shadow for better readability
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 4;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;

    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Ticker symbol (center, big)
    ctx.font = `600 ${Math.max(14, bubble.radius * 0.26)}px Inter, system-ui, sans-serif`;
    ctx.fillText(bubble.symbol.replace('.NS', ''), bubble.x, bubble.y - bubble.radius * 0.05);

    // Change percentage (big, bottom)
    ctx.font = `700 ${Math.max(16, bubble.radius * 0.3)}px Inter, system-ui, sans-serif`;
    const sign = bubble.changePercent >= 0 ? '+' : '';
    ctx.fillText(`${sign}${bubble.changePercent.toFixed(1)}%`, bubble.x, bubble.y + bubble.radius * 0.32);

    // Price (small, top)
    ctx.font = `500 ${Math.max(10, bubble.radius * 0.16)}px Inter, system-ui, sans-serif`;
    ctx.fillText(`₹${bubble.price.toFixed(0)}`, bubble.x, bubble.y - bubble.radius * 0.5);

    ctx.restore();
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Find clicked bubble (for dragging)
    const clickedBubble = bubblesRef.current.find((bubble) => {
      const dx = bubble.x - mouseX;
      const dy = bubble.y - mouseY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      return distance < bubble.radius;
    });

    if (clickedBubble) {
      // Start dragging
      clickedBubble.isDragging = true;
      clickedBubble.dragStartX = mouseX;
      clickedBubble.dragStartY = mouseY;
      clickedBubble.lastX = clickedBubble.x;
      clickedBubble.lastY = clickedBubble.y;
      draggedBubbleRef.current = clickedBubble;
      lastMousePos.current = { x: mouseX, y: mouseY };
    } else {
      // Empty canvas click -> radial explosion like cryptobubbles
      const maxRadius = 420; // area of effect
      const baseImpulse = 16; // strength of push

      bubblesRef.current.forEach((bubble) => {
        const dx = bubble.x - mouseX;
        const dy = bubble.y - mouseY;
        const distance = Math.sqrt(dx * dx + dy * dy) || 1;

        if (distance < maxRadius) {
          const strength = (maxRadius - distance) / maxRadius; // 0..1
          const impulse = baseImpulse * strength;
          bubble.vx += (dx / distance) * impulse;
          bubble.vy += (dy / distance) * impulse;
        }
      });
    }
  };

  const handleMouseUp = () => {
    if (draggedBubbleRef.current) {
      // Simply release: bubble keeps current velocity from spring + collisions
      draggedBubbleRef.current.isDragging = false;
      draggedBubbleRef.current = null;
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    // Handle dragging: update target position only (physics loop pulls bubble)
    if (draggedBubbleRef.current) {
      lastMousePos.current = { x: mouseX, y: mouseY };
      canvas.style.cursor = 'grabbing';
      return;
    }

    // Check if hovering over any bubble
    const hovered = bubblesRef.current.find((bubble) => {
      const dx = bubble.x - mouseX;
      const dy = bubble.y - mouseY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      return distance < bubble.radius;
    });

    setHoveredBubble(hovered || null);
    canvas.style.cursor = hovered ? 'grab' : 'default';
  };

  return (
    <div className="relative w-full h-screen bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 overflow-hidden">
      <canvas
        ref={canvasRef}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseUp}
        className="absolute inset-0"
      />
      
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-white text-xl font-semibold flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-16 w-16 border-t-2 border-b-2 border-emerald-500"></div>
            <p>Loading real-time stock data...</p>
          </div>
        </div>
      )}
      
      {error && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="bg-red-900/50 backdrop-blur-sm text-white p-6 rounded-lg border border-red-500 max-w-md">
            <h3 className="text-xl font-bold mb-2">Error Loading Data</h3>
            <p>{error}</p>
            <button 
              onClick={() => window.location.reload()} 
              className="mt-4 px-4 py-2 bg-red-600 hover:bg-red-700 rounded transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      )}
      
      {hoveredBubble && !draggedBubbleRef.current && (
        <div className="absolute left-6 top-28 sm:top-24 md:top-28 bg-gray-900/90 backdrop-blur-md text-white p-6 rounded-2xl shadow-2xl border border-gray-700/50 min-w-[280px] transition-all z-20">
          <div className="flex items-start justify-between mb-3">
            <div>
              <h3 className="text-2xl font-bold">{hoveredBubble.name}</h3>
              <p className="text-gray-400 text-sm mt-1">{hoveredBubble.symbol}</p>
            </div>
            <div className={`px-3 py-1 rounded-full text-sm font-semibold ${
              hoveredBubble.changePercent >= 0 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
            }`}>
              {hoveredBubble.changePercent >= 0 ? '↑' : '↓'}
            </div>
          </div>
          
          <div className="space-y-2">
            <div>
              <p className="text-3xl font-bold">₹{hoveredBubble.price.toFixed(2)}</p>
            </div>
            
            <div className="flex items-baseline gap-3">
              <p className={`text-xl font-semibold ${
                hoveredBubble.changePercent >= 0 ? 'text-emerald-400' : 'text-red-400'
              }`}>
                {hoveredBubble.changePercent >= 0 ? '+' : ''}{hoveredBubble.changePercent.toFixed(2)}%
              </p>
              <p className={`text-sm ${
                hoveredBubble.changePercent >= 0 ? 'text-emerald-400/70' : 'text-red-400/70'
              }`}>
                {hoveredBubble.changePercent >= 0 ? '+' : ''}₹{hoveredBubble.change.toFixed(2)}
              </p>
            </div>
            
            <div className="pt-3 mt-3 border-t border-gray-700/50">
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-1">Market Cap</p>
              <p className="text-sm font-semibold text-gray-300">
                ₹{(hoveredBubble.marketCap / 10000000).toFixed(2)} Cr
              </p>
            </div>
          </div>
        </div>
      )}
      
      {!isLoading && !error && (
        <div className="absolute bottom-6 left-6 bg-gray-900/70 backdrop-blur-sm text-white px-4 py-2 rounded-lg text-sm">
          <p className="text-gray-400">💡 Drag bubbles to throw them with momentum</p>
        </div>
      )}
    </div>
  );
}
