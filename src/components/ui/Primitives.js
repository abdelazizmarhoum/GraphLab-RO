/**
 * components/ui/Primitives.js
 * Shared Modern Precision Lab UI building blocks.
 */

import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import useTheme from '../../theme/useTheme';

// ── Card ──────────────────────────────────────────────────────────────────────
export function Card({ children, style, padded = true, elevated = false }) {
  const { colors, radius, shadows } = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderWidth: 1,
          borderRadius: radius.lg,
          padding: padded ? 16 : 0,
        },
        elevated ? shadows.md : shadows.sm,
        style,
      ]}
    >
      {children}
    </View>
  );
}

// ── Button ────────────────────────────────────────────────────────────────────
export function Button({
  label,
  onPress,
  variant = 'primary', // 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
  size = 'md',         // 'sm' | 'md' | 'lg'
  icon,
  loading = false,
  disabled = false,
  style,
  textStyle,
}) {
  const { colors, radius } = useTheme();

  const isDisabled = disabled || loading;

  const variantMap = {
    primary: {
      bg: colors.primary,
      border: colors.primary,
      text: colors.primaryText,
    },
    secondary: {
      bg: colors.primarySoft,
      border: colors.primaryBorder,
      text: colors.primary,
    },
    outline: {
      bg: 'transparent',
      border: colors.borderStrong,
      text: colors.text,
    },
    ghost: {
      bg: 'transparent',
      border: 'transparent',
      text: colors.textSecondary,
    },
    danger: {
      bg: colors.dangerSoft,
      border: colors.dangerBorder,
      text: colors.danger,
    },
  };

  const sizeMap = {
    sm: { py: 7, px: 12, fontSize: 12, iconSize: 15, radius: radius.sm },
    md: { py: 11, px: 16, fontSize: 14, iconSize: 17, radius: radius.md },
    lg: { py: 14, px: 20, fontSize: 15, iconSize: 18, radius: radius.md },
  };

  const v = variantMap[variant] || variantMap.primary;
  const s = sizeMap[size] || sizeMap.md;

  return (
    <TouchableOpacity
      activeOpacity={0.78}
      disabled={isDisabled}
      onPress={onPress}
      style={[
        styles.buttonBase,
        {
          backgroundColor: v.bg,
          borderColor: v.border,
          borderWidth: variant === 'ghost' ? 0 : 1,
          borderRadius: s.radius,
          paddingVertical: s.py,
          paddingHorizontal: s.px,
          opacity: isDisabled ? 0.5 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={v.text} />
      ) : (
        <>
          {icon ? (
            <Ionicons name={icon} size={s.iconSize} color={v.text} />
          ) : null}
          {label ? (
            <Text
              style={[
                { color: v.text, fontSize: s.fontSize, fontWeight: '700' },
                textStyle,
              ]}
              numberOfLines={1}
            >
              {label}
            </Text>
          ) : null}
        </>
      )}
    </TouchableOpacity>
  );
}

// ── Badge ─────────────────────────────────────────────────────────────────────
export function Badge({ label, tone = 'neutral', icon, style }) {
  const { colors, radius } = useTheme();

  const toneMap = {
    neutral: { bg: colors.surfaceSubtle, border: colors.border, text: colors.textSecondary },
    indigo:  { bg: colors.primarySoft, border: colors.primaryBorder, text: colors.primary },
    cyan:    { bg: colors.accentSoft, border: colors.accentBorder, text: colors.accent },
    success: { bg: colors.successSoft, border: colors.successBorder, text: colors.success },
    warning: { bg: colors.warningSoft, border: colors.warningBorder, text: colors.warning },
    danger:  { bg: colors.dangerSoft, border: colors.dangerBorder, text: colors.danger },
  };

  const t = toneMap[tone] || toneMap.neutral;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: t.bg,
          borderColor: t.border,
          borderRadius: radius.pill,
        },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={12} color={t.text} /> : null}
      <Text style={[styles.badgeText, { color: t.text }]}>{label}</Text>
    </View>
  );
}

// ── SegmentedControl ──────────────────────────────────────────────────────────
export function SegmentedControl({ options, value, onChange, style }) {
  const { colors, radius, shadows } = useTheme();
  return (
    <View
      style={[
        styles.segmentedTrack,
        {
          backgroundColor: colors.surfaceSubtle,
          borderColor: colors.border,
          borderRadius: radius.md,
        },
        style,
      ]}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <TouchableOpacity
            key={opt.value}
            activeOpacity={0.8}
            onPress={() => onChange(opt.value)}
            style={[
              styles.segmentedItem,
              { borderRadius: radius.sm },
              active && {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderWidth: 1,
                ...shadows.sm,
              },
            ]}
          >
            {opt.icon ? (
              <Ionicons
                name={opt.icon}
                size={15}
                color={active ? colors.primary : colors.textSecondary}
              />
            ) : null}
            <Text
              style={[
                styles.segmentedText,
                { color: active ? colors.primary : colors.textSecondary },
                active && { fontWeight: '700' },
              ]}
              numberOfLines={1}
            >
              {opt.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

// ── SectionHeader ─────────────────────────────────────────────────────────────
export function SectionHeader({ title, right, style }) {
  const { colors, typography } = useTheme();
  return (
    <View style={[styles.sectionHeader, style]}>
      <Text style={[typography.label, { color: colors.textMuted }]}>{title}</Text>
      {right || null}
    </View>
  );
}

// ── Banner ────────────────────────────────────────────────────────────────────
export function Banner({ tone = 'info', title, message, icon, onPress, style }) {
  const { colors, radius } = useTheme();

  const toneMap = {
    info:    { bg: colors.primarySoft, border: colors.primaryBorder, text: colors.primary, defaultIcon: 'information-circle-outline' },
    warning: { bg: colors.warningSoft, border: colors.warningBorder, text: colors.warning, defaultIcon: 'warning-outline' },
    danger:  { bg: colors.dangerSoft, border: colors.dangerBorder, text: colors.danger, defaultIcon: 'alert-circle-outline' },
    success: { bg: colors.successSoft, border: colors.successBorder, text: colors.success, defaultIcon: 'checkmark-circle-outline' },
  };
  const t = toneMap[tone] || toneMap.info;

  const Wrapper = onPress ? TouchableOpacity : View;
  return (
    <Wrapper
      activeOpacity={0.8}
      onPress={onPress}
      style={[
        styles.banner,
        {
          backgroundColor: t.bg,
          borderColor: t.border,
          borderRadius: radius.md,
        },
        style,
      ]}
    >
      <Ionicons name={icon || t.defaultIcon} size={18} color={t.text} style={{ marginTop: 1 }} />
      <View style={{ flex: 1 }}>
        {title ? <Text style={[styles.bannerTitle, { color: t.text }]}>{title}</Text> : null}
        {message ? <Text style={[styles.bannerMsg, { color: t.text }]}>{message}</Text> : null}
      </View>
    </Wrapper>
  );
}

// ── EmptyState ────────────────────────────────────────────────────────────────
export function EmptyState({ icon = 'git-network-outline', title, hint, action }) {
  const { colors, typography } = useTheme();
  return (
    <View style={styles.emptyWrap}>
      <View
        style={[
          styles.emptyIconCircle,
          { backgroundColor: colors.primarySoft, borderColor: colors.primaryBorder },
        ]}
      >
        <Ionicons name={icon} size={28} color={colors.primary} />
      </View>
      <Text style={[typography.h2, { color: colors.text, textAlign: 'center' }]}>{title}</Text>
      {hint ? (
        <Text style={[typography.body, { color: colors.textSecondary, textAlign: 'center', marginTop: 6 }]}>
          {hint}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: 16 }}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  buttonBase: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  segmentedTrack: {
    flexDirection: 'row',
    padding: 3,
    borderWidth: 1,
    gap: 3,
  },
  segmentedItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  segmentedText: {
    fontSize: 13,
    fontWeight: '600',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    marginTop: 16,
    paddingHorizontal: 2,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderWidth: 1,
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 2,
  },
  bannerMsg: {
    fontSize: 12,
    lineHeight: 17,
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 44,
    paddingHorizontal: 28,
  },
  emptyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
});
