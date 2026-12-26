import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  Platform,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { useLanguage } from '../hooks/useLanguage';

const ITEM_HEIGHT = 46;
const VISIBLE_ITEMS = 5;
const WHEEL_HEIGHT = ITEM_HEIGHT * VISIBLE_ITEMS;
const PADDING_VERTICAL = ITEM_HEIGHT * 2;

export default function YearPickerModal({
  visible,
  selectedYear,
  onSelectYear,
  onClose,
}) {
  const { colors, isDark } = useTheme();
  const { t, language } = useLanguage();
  const currentYear = new Date().getFullYear();

  const years = useMemo(() => {
    const startYear = 1990;
    const endYear = Math.max(currentYear + 20, (selectedYear || currentYear) + 10);
    const list = [];
    for (let y = startYear; y <= endYear; y++) {
      list.push(y);
    }
    return list;
  }, [currentYear, selectedYear]);

  const targetInitialYear = selectedYear || currentYear;
  const [draftYear, setDraftYear] = useState(targetInitialYear);
  const flatListRef = useRef(null);

  const initialIndex = useMemo(() => {
    const idx = years.indexOf(targetInitialYear);
    return idx >= 0 ? idx : Math.max(0, years.indexOf(currentYear));
  }, [years, targetInitialYear, currentYear]);

  useEffect(() => {
    if (visible) {
      const y = selectedYear || currentYear;
      setDraftYear(y);
      const idx = years.indexOf(y);
      if (idx >= 0) {
        const timer = setTimeout(() => {
          try {
            flatListRef.current?.scrollToOffset({
              offset: idx * ITEM_HEIGHT,
              animated: false,
            });
          } catch (e) {}
        }, 20);
        return () => clearTimeout(timer);
      }
    }
    return undefined;
  }, [visible, selectedYear, currentYear, years]);

  if (!visible) return null;

  const accent = colors.primary || '#0ea5e9';
  const dialogBg = isDark ? '#1c2230' : '#ffffff';
  const headerSurface = isDark ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.025)';

  const handleScroll = (e) => {
    const offsetY = e.nativeEvent.contentOffset.y;
    const idx = Math.min(
      years.length - 1,
      Math.max(0, Math.round(offsetY / ITEM_HEIGHT))
    );
    const yr = years[idx];
    if (yr && yr !== draftYear) {
      setDraftYear(yr);
    }
  };

  const handleConfirmYear = (yearToSave) => {
    onSelectYear(yearToSave);
    onClose();
  };

  const cancelLabel =
    t('cancel') ||
    (language === 'en' ? 'Cancel' : language === 'es' ? 'Cancelar' : 'Cancelar');
  const todayYearLabel =
    language === 'en' ? 'Current' : language === 'es' ? 'Actual' : 'Atual';

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        {/* Diálogo central no padrão Material / Nativo do Android (somente Ano) */}
        <View
          style={[
            styles.dialogCard,
            {
              backgroundColor: dialogBg,
              borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
            },
          ]}
        >
          {/* Cabeçalho Material Android exibindo direto o Ano selecionado */}
          <View
            style={[
              styles.materialHeader,
              {
                backgroundColor: headerSurface,
                borderBottomColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)',
              },
            ]}
          >
            <Text style={[styles.overlineText, { color: colors.textMuted }]}>
              {(t('selectYear') || 'Selecionar Ano').toUpperCase()}
            </Text>
            <Text style={[styles.heroYearText, { color: accent }]}>
              {draftYear}
            </Text>
          </View>

          {/* Roda / Lista vertical nativa de anos (sem meses e sem dias) */}
          <View style={styles.wheelWrapper}>
            {/* Faixa central estilo NumberPicker / Material YearPicker do Android */}
            <View
              pointerEvents="none"
              style={[
                styles.centerSelectionBand,
                {
                  backgroundColor: accent + (isDark ? '22' : '16'),
                  borderTopColor: accent + '55',
                  borderBottomColor: accent + '55',
                },
              ]}
            />

            <FlatList
              ref={flatListRef}
              data={years}
              keyExtractor={(item) => String(item)}
              showsVerticalScrollIndicator={false}
              snapToInterval={ITEM_HEIGHT}
              decelerationRate="fast"
              bounces={false}
              overScrollMode="never"
              initialScrollIndex={initialIndex}
              getItemLayout={(_, index) => ({
                length: ITEM_HEIGHT,
                offset: ITEM_HEIGHT * index,
                index,
              })}
              contentContainerStyle={{
                paddingVertical: PADDING_VERTICAL,
              }}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              renderItem={({ item: year }) => {
                const distance = Math.abs(year - draftYear);
                const isSelected = year === draftYear;
                const isCurrent = year === currentYear;

                return (
                  <Pressable
                    onPress={() => handleConfirmYear(year)}
                    android_ripple={{ color: accent + '30', borderless: false }}
                    style={styles.yearRow}
                  >
                    <Text
                      style={[
                        styles.yearRowText,
                        {
                          color: isSelected
                            ? accent
                            : isCurrent
                            ? colors.text
                            : colors.textMuted,
                          fontSize: isSelected ? 22 : distance === 1 ? 17 : 14.5,
                          fontWeight: isSelected ? '900' : distance === 1 ? '700' : '500',
                          opacity: isSelected ? 1 : distance === 1 ? 0.78 : 0.42,
                        },
                      ]}
                    >
                      {year}
                    </Text>
                    {isCurrent && (
                      <View
                        style={[
                          styles.currentPill,
                          {
                            backgroundColor: isSelected ? accent : accent + '20',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.currentPillText,
                            { color: isSelected ? '#ffffff' : accent },
                          ]}
                        >
                          {todayYearLabel}
                        </Text>
                      </View>
                    )}
                  </Pressable>
                );
              }}
            />
          </View>

          {/* Barra de ações padrão de diálogo nativo Android */}
          <View
            style={[
              styles.dialogActionsRow,
              {
                borderTopColor: isDark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.06)',
              },
            ]}
          >
            {draftYear !== currentYear ? (
              <Pressable
                onPress={() => handleConfirmYear(currentYear)}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.materialActionBtn,
                  { marginRight: 'auto', opacity: pressed ? 0.65 : 1 },
                ]}
              >
                <Text style={[styles.materialActionText, { color: colors.textMuted }]}>
                  {currentYear}
                </Text>
              </Pressable>
            ) : (
              <View style={{ marginRight: 'auto' }} />
            )}

            <Pressable
              onPress={onClose}
              hitSlop={8}
              style={({ pressed }) => [
                styles.materialActionBtn,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <Text style={[styles.materialActionText, { color: colors.textMuted }]}>
                {cancelLabel.toUpperCase()}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => handleConfirmYear(draftYear)}
              hitSlop={8}
              style={({ pressed }) => [
                styles.materialActionBtn,
                { opacity: pressed ? 0.65 : 1 },
              ]}
            >
              <Text style={[styles.materialActionText, { color: accent }]}>
                OK
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
  },
  dialogCard: {
    width: '100%',
    maxWidth: 296,
    borderRadius: 28,
    borderWidth: 1,
    overflow: 'hidden',
    elevation: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
  },
  materialHeader: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  overlineText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 2,
  },
  heroYearText: {
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  wheelWrapper: {
    height: WHEEL_HEIGHT,
    position: 'relative',
    justifyContent: 'center',
  },
  centerSelectionBand: {
    position: 'absolute',
    left: 16,
    right: 16,
    top: PADDING_VERTICAL,
    height: ITEM_HEIGHT,
    borderRadius: 12,
    borderTopWidth: 1,
    borderBottomWidth: 1,
  },
  yearRow: {
    height: ITEM_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  yearRowText: {
    textAlign: 'center',
    fontFamily: Platform.OS === 'android' ? 'sans-serif-medium' : undefined,
  },
  currentPill: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  currentPillText: {
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  dialogActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  materialActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  materialActionText: {
    fontSize: 13,
    fontWeight: '900',
    letterSpacing: 0.7,
  },
});
