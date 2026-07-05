/**
 * Animated SVG charts tuned for the mono aesthetic: a donut (ring) chart that
 * sweeps in clockwise with a counting-up center, and a horizontal bar list whose
 * bars grow in with a soft stagger. Colors come from the light chart palette so
 * they read as gentle accents on the otherwise monochrome canvas.
 */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedProps,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
  FadeIn,
  type SharedValue,
} from 'react-native-reanimated';
import { colors, chartPalette, radius, spacing } from '../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

export interface Segment {
  label: string;
  value: number;
  color?: string;
}

// Smoothly counts an integer up to `target`. Handles an optional prefix/suffix
// (e.g. "72%") so the center label animates but keeps its unit.
function useCountUp(text?: string, duration = 900): string {
  const parsed = useMemo(() => {
    if (!text) return null;
    const m = text.match(/^([^\d-]*)(-?[\d,]+)(.*)$/);
    if (!m) return null;
    return { prefix: m[1], target: Number(m[2].replace(/,/g, '')), suffix: m[3] };
  }, [text]);
  const [val, setVal] = useState(parsed ? 0 : NaN);

  useEffect(() => {
    if (!parsed) return;
    let raf = 0;
    const start = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setVal(Math.round(parsed.target * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [parsed, duration]);

  if (!parsed) return text ?? '';
  return `${parsed.prefix}${val.toLocaleString('en-IN')}${parsed.suffix}`;
}

const Arc: React.FC<{
  progress: SharedValue<number>;
  cx: number;
  cy: number;
  r: number;
  thickness: number;
  color: string;
  start: number; // cumulative fraction where this arc begins (0..1)
  length: number; // fraction of the circle this arc spans
  circ: number;
  full: boolean; // true when this arc is the whole ring (use butt caps to avoid seam)
}> = ({ progress, cx, cy, r, thickness, color, start, length, circ, full }) => {
  const animatedProps = useAnimatedProps(() => {
    'worklet';
    const revealed = Math.min(Math.max(progress.value - start, 0), length);
    const dash = revealed * circ;
    return { 
      strokeDasharray: `${dash} ${circ}`,
      strokeOpacity: revealed <= 0 ? 0 : 1
    };
  });
  return (
    <AnimatedCircle
      cx={cx}
      cy={cy}
      r={r}
      stroke={color}
      strokeWidth={thickness}
      strokeLinecap={full ? 'butt' : 'round'}
      fill="none"
      // Rotate -90° so the sweep starts at 12 o'clock, then offset to this arc's slot.
      rotation={-90}
      origin={`${cx}, ${cy}`}
      strokeDashoffset={-start * circ}
      animatedProps={animatedProps}
    />
  );
};

export const DonutChart: React.FC<{
  segments: Segment[];
  size?: number;
  thickness?: number;
  centerLabel?: string;
  centerSub?: string;
}> = ({ segments, size = 160, thickness = 20, centerLabel, centerSub }) => {
  const total = segments.reduce((s, x) => s + Math.max(0, x.value), 0) || 1;
  const r = (size - thickness) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const circ = 2 * Math.PI * r;

  // Only arcs with a positive value are drawn (kills the stray rounded-cap dot
  // that zero-value segments used to leave behind).
  const arcs = useMemo(() => {
    let acc = 0;
    return segments
      .map((seg, i) => ({ ...seg, color: seg.color || chartPalette[i % chartPalette.length], i }))
      .filter((seg) => seg.value > 0)
      .map((seg) => {
        const length = seg.value / total;
        const start = acc;
        acc += length;
        return { ...seg, start, length };
      });
  }, [segments, total]);

  const onlyOne = arcs.length === 1;
  const sig = arcs.map((a) => `${a.color}:${a.value}`).join('|');

  const progress = useSharedValue(0);
  const firstRun = useRef(true);
  useEffect(() => {
    progress.value = 0;
    progress.value = withDelay(
      firstRun.current ? 120 : 0,
      withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }),
    );
    firstRun.current = false;
  }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps

  const displayLabel = useCountUp(centerLabel);

  const centerStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.9 + progress.value * 0.1 }],
  }));

  return (
    <Animated.View
      entering={FadeIn.duration(400)}
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cy} r={r} stroke={colors.surfaceAlt} strokeWidth={thickness} fill="none" />
        {arcs.map((a) => (
          <Arc
            key={a.i}
            progress={progress}
            cx={cx}
            cy={cy}
            r={r}
            thickness={thickness}
            color={a.color}
            start={a.start}
            length={a.length}
            circ={circ}
            full={onlyOne && a.length > 0.999}
          />
        ))}
      </Svg>
      {(centerLabel || centerSub) && (
        <Animated.View style={[styles.donutCenter, centerStyle]} pointerEvents="none">
          {centerLabel ? <Text style={styles.donutValue}>{displayLabel}</Text> : null}
          {centerSub ? <Text style={styles.donutSub}>{centerSub}</Text> : null}
        </Animated.View>
      )}
    </Animated.View>
  );
};

export const Legend: React.FC<{ segments: Segment[] }> = ({ segments }) => (
  <View style={{ gap: 10 }}>
    {segments.map((s, i) => (
      <Animated.View key={i} entering={FadeIn.duration(400).delay(300 + i * 80)} style={styles.legendRow}>
        <View style={[styles.dot, { backgroundColor: s.color || chartPalette[i % chartPalette.length] }]} />
        <Text style={styles.legendLabel} numberOfLines={1}>
          {s.label}
        </Text>
        <Text style={styles.legendValue}>{s.value.toLocaleString('en-IN')}</Text>
      </Animated.View>
    ))}
  </View>
);

const AnimatedBar: React.FC<{ pct: number; color: string; index: number }> = ({ pct, color, index }) => {
  const p = useSharedValue(0);
  useEffect(() => {
    p.value = withDelay(150 + index * 90, withTiming(1, { duration: 800, easing: Easing.out(Easing.cubic) }));
  }, [pct]); // eslint-disable-line react-hooks/exhaustive-deps
  const fill = useAnimatedStyle(() => ({ width: `${Math.max(2, p.value * pct)}%` }));
  return (
    <View style={styles.barTrack}>
      <Animated.View style={[styles.barFill, { backgroundColor: color }, fill]} />
    </View>
  );
};

export const BarList: React.FC<{
  data: { label: string; value: number; color?: string }[];
  formatValue?: (v: number) => string;
}> = ({ data, formatValue }) => {
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <View style={{ gap: 14 }}>
      {data.map((d, i) => (
        <View key={i} style={{ gap: 7 }}>
          <View style={styles.barHeader}>
            <Text style={styles.barLabel} numberOfLines={1}>
              {d.label}
            </Text>
            <Text style={styles.barValue}>{formatValue ? formatValue(d.value) : d.value}</Text>
          </View>
          <AnimatedBar pct={(d.value / max) * 100} color={d.color || chartPalette[i % chartPalette.length]} index={i} />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  donutCenter: { position: 'absolute', alignItems: 'center' },
  donutValue: { fontSize: 22, fontWeight: '700', color: colors.ink, letterSpacing: -0.3 },
  donutSub: { fontSize: 11, fontWeight: '400', color: colors.faint, marginTop: 2 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  dot: { width: 9, height: 9, borderRadius: 5 },
  legendLabel: { fontSize: 12, fontWeight: '400', color: colors.muted, flex: 1 },
  legendValue: { fontSize: 13, fontWeight: '600', color: colors.ink },
  barHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  barLabel: { fontSize: 12, fontWeight: '400', color: colors.inkSoft, flex: 1, marginRight: spacing.sm },
  barValue: { fontSize: 12, fontWeight: '600', color: colors.ink },
  barTrack: { height: 10, borderRadius: radius.full, backgroundColor: colors.surfaceAlt, overflow: 'hidden' },
  barFill: { height: 10, borderRadius: radius.full },
});
