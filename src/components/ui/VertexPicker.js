/**
 * components/ui/VertexPicker.js
 * 1-tap horizontal vertex selector pills (eliminates typing typos on mobile).
 */

import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import useTheme from '../../theme/useTheme';
import { MONO_FONT } from '../../theme/tokens';

export default function VertexPicker({
  label,
  vertices = [],
  selected,
  onSelect,
  tone = 'primary', // 'primary' | 'success' | 'accent'
  style,
}) {
  const { colors, radius } = useTheme();

  const activeColor =
    tone === 'success'
      ? colors.success
      : tone === 'accent'
        ? colors.accent
        : colors.primary;

  return (
    <View style={style}>
      {label ? (
        <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      ) : null}
      {vertices.length === 0 ? (
        <Text style={[styles.empty, { color: colors.textMuted }]}>Aucun sommet</Text>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.row}
        >
          {vertices.map((vertex) => {
            const isSelected = vertex === selected;
            return (
              <TouchableOpacity
                key={vertex}
                activeOpacity={0.78}
                onPress={() => onSelect(vertex)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: isSelected ? activeColor : colors.surfaceSubtle,
                    borderColor: isSelected ? activeColor : colors.border,
                    borderRadius: radius.sm,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.pillText,
                    { color: isSelected ? '#FFFFFF' : colors.text },
                  ]}
                >
                  {vertex}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 6,
  },
  empty: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  row: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  pill: {
    borderWidth: 1,
    minWidth: 38,
    paddingHorizontal: 12,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '700',
    fontFamily: MONO_FONT,
  },
});
