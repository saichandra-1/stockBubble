# Stock Bubbles - New Features

## Real-Time Stock Data
- **Live data from Yahoo Finance API**: No more mock data! The app now fetches real-time stock prices for all Nifty 50 stocks
- **Automatic updates**: Stock data refreshes every 60 seconds
- **Market cap-based sizing**: Bubble size accurately reflects the market capitalization of each company
- **Data source**: Yahoo Finance (works for both market hours and after-hours, showing last traded price when market is closed)

## Enhanced Visual Design
- **Glass morphism effect**: Beautiful gradient bubbles with transparent edges
- **Glossy highlights**: Realistic light reflections on each bubble
- **Shadow effects**: 3D depth with proper shadowing
- **Glowing borders**: Enhanced borders that glow when dragging
- **Inner glow**: Additional visual depth with inner rim highlights
- **Better typography**: Improved text rendering with shadows for readability
- **Gradient background**: Rich dark gradient background
- **Modern UI**: Redesigned info card with backdrop blur and better styling

## Physics-Based Interactions
- **Drag and throw**: Click and drag any bubble, then release to throw it with momentum
- **Realistic momentum**: Bubbles maintain velocity based on your drag speed
- **Mass-based collisions**: Larger bubbles (higher market cap) have more mass and behave accordingly
- **Improved collision physics**: More realistic elastic collisions between bubbles
- **Wall bounce**: Bubbles bounce off walls with energy damping
- **Friction**: Natural deceleration over time
- **Visual feedback**: White glowing border while dragging

## User Experience Improvements
- **Loading state**: Spinner and message while fetching real-time data
- **Error handling**: Clear error messages with retry button if data fails to load
- **Cursor changes**: `grab` cursor on hover, `grabbing` while dragging
- **Hover tooltips**: Detailed stock information on hover (hidden while dragging)
- **Live indicator**: Animated pulse indicator showing real-time data status
- **Market cap display**: Shows market cap in crores (Cr) in the info card
- **Helpful hints**: Bottom tooltip explaining drag functionality

## Technical Details
- Fetches data in batches to avoid API rate limits
- Implements proper TypeScript types for all interactions
- Optimized canvas rendering with proper cleanup
- Responsive design that adapts to window resize
- 60-second refresh interval for updated prices
- Caching to reduce API calls (60-second cache)

## Color Coding
- **Emerald/Green**: > 5% gain
- **Lime**: > 2% gain  
- **Green**: > 0% gain
- **Amber**: > -2% change
- **Red**: > -5% loss
- **Dark Red**: > -5% loss

## Browser Support
- Works on all modern browsers with Canvas API support
- Best experienced on desktop for drag interactions
- Smooth 60fps animations via requestAnimationFrame
