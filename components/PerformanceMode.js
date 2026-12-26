import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Linking,
  Alert,
  Platform,
  Animated,
  Easing,
  StatusBar,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../hooks/useLanguage';

// Componente customizado para letreiro correndo (Marquee) compatível com React Native
function MarqueeText({ text, style }) {
  const animatedValue = useRef(new Animated.Value(0)).current;
  const [containerWidth, setContainerWidth] = useState(0);
  const [textWidth, setTextWidth] = useState(0);

  useEffect(() => {
    animatedValue.setValue(0);
    if (textWidth > containerWidth && containerWidth > 0) {
      const duration = (textWidth - containerWidth) * 35 + 2500;
      const animation = Animated.loop(
        Animated.sequence([
          Animated.delay(2000), // Pausa inicial no início do nome
          Animated.timing(animatedValue, {
            toValue: -(textWidth - containerWidth + 24),
            duration: duration,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
          Animated.delay(1500), // Pausa final após completar a rolagem
          Animated.timing(animatedValue, {
            toValue: 0,
            duration: 1200,
            useNativeDriver: true,
          })
        ])
      );
      animation.start();
      return () => animation.stop();
    }
  }, [text, containerWidth, textWidth]);

  const isScrolling = textWidth > containerWidth && containerWidth > 0;

  return (
    <View 
      style={{ overflow: 'hidden', flex: 1, justifyContent: 'center', alignItems: isScrolling ? 'flex-start' : 'center' }} 
      onLayout={(e) => setContainerWidth(e.nativeEvent.layout.width)}
    >
      {/* Texto invisível fora da tela para medir o tamanho real sem truncamento do flex */}
      <Text
        style={[
          style,
          {
            position: 'absolute',
            opacity: 0,
            left: -9999,
            width: 'auto',
          }
        ]}
        numberOfLines={1}
        onLayout={(e) => {
          setTextWidth(e.nativeEvent.layout.width);
        }}
      >
        {text}
      </Text>

      <Animated.Text
        numberOfLines={1}
        style={[
          style, 
          { 
            transform: [{ translateX: animatedValue }], 
            width: textWidth ? textWidth : 'auto',
            textAlign: isScrolling ? 'left' : 'center',
          }
        ]}
      >
        {text}
      </Animated.Text>
    </View>
  );
}

const DEVICE_SONG_VIEWS_STORAGE_KEY = 'stage_mode_device_song_views_v1';
const STAGE_VIEW_ORDER = ['lyrics', 'chords', 'tabs'];
const STAGE_VIEW_META = {
  lyrics: { key: 'lyrics', label: 'L', color: '#3b82f6' },
  chords: { key: 'chords', label: 'C', color: '#10b981' },
  tabs: { key: 'tabs', label: 'T', color: '#8b5cf6' },
};

const getDeviceSongPrefKey = (song) => {
  if (!song || song.id === -1 || song.id === -2) return null;
  const normName = String(song.name || '').trim().toLowerCase();
  const normBand = String(song.originalBand || '').trim().toLowerCase();
  if (normName) {
    return `s_${normName}__${normBand}`;
  }
  if (song.cloudSongId) return `cloud_${song.cloudSongId}`;
  return `id_${song.id}`;
};

const getAvailableViewsForSong = (song) => {
  if (!song || song.id === -1 || song.id === -2) return [];
  const list = [];
  if (song.lyrics && song.lyrics.trim()) list.push('lyrics');
  if (song.chords && song.chords.trim()) list.push('chords');
  if (song.tabs && song.tabs.trim()) list.push('tabs');
  return list;
};

const resolveEffectiveSongView = (song, overridesMap, globalDefault) => {
  if (!song || song.id === -1 || song.id === -2) return 'lyrics';
  const available = getAvailableViewsForSong(song);
  const prefKey = getDeviceSongPrefKey(song);
  const personalOverride = prefKey && overridesMap ? overridesMap[prefKey] : null;

  if (available.length === 0) {
    return personalOverride || song.stageInitialTab || globalDefault || song.defaultView || 'chords';
  }

  // Se a música só tem uma aba cadastrada (ex: só Tablatura), abre sempre nela para nunca abrir em branco
  if (available.length === 1) {
    return available[0];
  }

  const candidates = [
    personalOverride,
    song.stageInitialTab,
    globalDefault,
    song.defaultView,
    'chords',
    'lyrics',
    'tabs',
  ].filter(Boolean);

  for (const cand of candidates) {
    if (available.includes(cand)) {
      return cand;
    }
  }
  return available[0];
};

export default function PerformanceMode({ 
  visible, 
  onClose, 
  setlist, 
  onEditSong,
  onToggleRehearsalStatus,
  onUpdateSongRehearsalNotes 
}) {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const isDark = colors.isDark;
  const isEnsaio = (setlist?.type || '').toLowerCase() === 'ensaio';
  const [currentIndex, setCurrentIndex] = useState(0);
  const [fontSize, setFontSize] = useState(14); // Menor fonte por padrão
  const [activeView, setActiveView] = useState('lyrics');
  const [stageDefaultView, setStageDefaultView] = useState('lyrics');
  // Mapa salvo EXCLUSIVAMENTE neste aparelho (AsyncStorage local) para cada músico ter sua preferência por música
  const [deviceSongViews, setDeviceSongViews] = useState({});
  const [showLinks, setShowLinks] = useState(false);
  const [showSongList, setShowSongList] = useState(false);

  // Carregar visualização padrão global e preferências individuais por música salvas neste aparelho
  useEffect(() => {
    const loadDeviceStagePrefs = async () => {
      try {
        const [savedDefault, savedPerSongRaw] = await Promise.all([
          AsyncStorage.getItem('stage_mode_default_view'),
          AsyncStorage.getItem(DEVICE_SONG_VIEWS_STORAGE_KEY),
        ]);
        if (savedDefault && STAGE_VIEW_ORDER.includes(savedDefault)) {
          setStageDefaultView(savedDefault);
        }
        if (savedPerSongRaw) {
          const parsed = JSON.parse(savedPerSongRaw);
          if (parsed && typeof parsed === 'object') {
            setDeviceSongViews(parsed);
          }
        }
      } catch (e) {
        console.warn('Erro ao carregar preferências locais do modo palco:', e);
      }
    };
    loadDeviceStagePrefs();
  }, []);

  const persistDeviceSongViews = async (nextMap) => {
    setDeviceSongViews(nextMap);
    try {
      await AsyncStorage.setItem(DEVICE_SONG_VIEWS_STORAGE_KEY, JSON.stringify(nextMap));
    } catch (e) {
      console.warn('Erro ao salvar preferência individual da música no aparelho:', e);
    }
  };

  // Topo (3 círculos L / C / T): muda o padrão para TODAS as músicas deste aparelho
  const handleSelectStageDefaultView = async (viewType) => {
    setStageDefaultView(viewType);
    const updatedMap = { ...deviceSongViews };
    (setlist?.songs || []).forEach((s) => {
      const k = getDeviceSongPrefKey(s);
      if (k && updatedMap[k]) {
        delete updatedMap[k];
      }
    });
    setDeviceSongViews(updatedMap);

    try {
      await Promise.all([
        AsyncStorage.setItem('stage_mode_default_view', viewType),
        AsyncStorage.setItem(DEVICE_SONG_VIEWS_STORAGE_KEY, JSON.stringify(updatedMap)),
      ]);
    } catch (e) {
      console.warn('Erro ao salvar visualização padrão do modo palco:', e);
    }

    if (currentSong && currentSong.id !== -1 && currentSong.id !== -2) {
      setActiveView(resolveEffectiveSongView(currentSong, updatedMap, viewType));
    }
  };

  // Círculo único na direita de cada card na lista: alterna a aba individual desta música APENAS neste aparelho
  const handleCycleSongPersonalView = (song, idx) => {
    if (!song || song.id === -1 || song.id === -2) return;
    const available = getAvailableViewsForSong(song);
    const cyclePool =
      available.length > 0
        ? STAGE_VIEW_ORDER.filter((v) => available.includes(v))
        : STAGE_VIEW_ORDER;

    if (cyclePool.length <= 1) {
      // Só existe 1 aba preenchida nesta música — mantém nela para nunca abrir em branco
      return;
    }

    const currentEffective = resolveEffectiveSongView(song, deviceSongViews, stageDefaultView);
    const curPos = cyclePool.indexOf(currentEffective);
    const nextView = cyclePool[(curPos + 1) % cyclePool.length];
    const prefKey = getDeviceSongPrefKey(song);
    if (!prefKey) return;

    const nextMap = {
      ...deviceSongViews,
      [prefKey]: nextView,
    };
    persistDeviceSongViews(nextMap);

    if (idx === activeIndex) {
      setActiveView(nextView);
    }
  };

  const handleManualSelectActiveSongView = (viewKey) => {
    setActiveView(viewKey);
    if (currentSong && currentSong.id !== -1 && currentSong.id !== -2) {
      const prefKey = getDeviceSongPrefKey(currentSong);
      if (prefKey) {
        persistDeviceSongViews({
          ...deviceSongViews,
          [prefKey]: viewKey,
        });
      }
    }
  };

  const songs = setlist?.songs || [];
  
  // Safe index to prevent out-of-bounds array access when switching setlists
  const activeIndex = currentIndex >= songs.length ? 0 : currentIndex;
  const currentSong = songs[activeIndex];

  // Sync state index if it gets out of bounds
  useEffect(() => {
    if (currentIndex >= songs.length) {
      setCurrentIndex(0);
    }
  }, [setlist, songs.length]);

  const parseDurationToSeconds = (durStr) => {
    if (!durStr) return 0;
    const clean = durStr.toLowerCase().replace(/min/g, '').trim();
    if (clean.includes(':')) {
      const parts = clean.split(':').map(p => parseInt(p, 10) || 0);
      if (parts.length === 2) return parts[0] * 60 + parts[1];
      if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
      return 0;
    }
    const num = parseInt(clean, 10);
    return isNaN(num) ? 0 : num * 60; // Trata número puro como minutos por padrão
  };

  const [timeLeft, setTimeLeft] = useState(0);
  const [timerActive, setTimerActive] = useState(false);

  // Efeito para carregar a duração da pausa ao entrar nela
  useEffect(() => {
    if (currentSong && currentSong.id === -1) {
      const seconds = parseDurationToSeconds(currentSong.customDuration);
      setTimeLeft(seconds);
      setTimerActive(seconds > 0);
    } else {
      setTimerActive(false);
    }
  }, [activeIndex, currentSong]);

  // Efeito para decrementar o timer
  useEffect(() => {
    let interval;
    if (timerActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setTimerActive(false);
    }
    return () => clearInterval(interval);
  }, [timerActive, timeLeft]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const scrollY = useRef(0);
  const contentHeight = useRef(0);
  const scrollViewHeight = useRef(0);
  const scrollViewRef = useRef(null);

  const [currentScrollSpeed, setCurrentScrollSpeed] = useState('none');

  // Efeito para o autoscroll da letra/cifra/tablatura
  useEffect(() => {
    let intervalId;
    if (visible && !showSongList && currentScrollSpeed !== 'none' && currentSong && currentSong.id !== -1) {
      const speedFactor = parseFloat(currentScrollSpeed) || 1.0;
      // Ajustamos a frequência para 50ms e a velocidade base para 0.9 pixels por tick
      // Assim, a 1.0x movemos 0.9px por tick, e a 2.0x movemos 1.8px por tick (exatamente o dobro!).
      // Arredondamos o valor final no scrollTo para evitar perdas de dízimas no motor de renderização.
      const pixelsPerTick = 0.9 * speedFactor;

      intervalId = setInterval(() => {
        const maxScroll = contentHeight.current - scrollViewHeight.current;
        if (maxScroll > 0) {
          scrollY.current += pixelsPerTick;
          if (scrollY.current >= maxScroll) {
            scrollY.current = maxScroll;
            setCurrentScrollSpeed('none'); // Para no final
          }
          if (scrollViewRef.current) {
            scrollViewRef.current.scrollTo({
              y: Math.round(scrollY.current),
              animated: false,
            });
          }
        }
      }, 50);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [visible, showSongList, currentScrollSpeed, currentSong]);

  // Efeito para resetar a posição de rolagem e carregar a velocidade ao trocar de música
  useEffect(() => {
    if (visible && currentSong) {
      scrollY.current = 0;
      if (scrollViewRef.current) {
        scrollViewRef.current.scrollTo({ y: 0, animated: false });
      }
      if (currentSong.id === -1) {
        setCurrentScrollSpeed('none');
      } else {
        setCurrentScrollSpeed(currentSong.scrollSpeed || 'none');
      }
      setShowLinks(false);
    }
  }, [visible, activeIndex, currentSong]);

  // Aplica a preferência individual salva neste aparelho (ou o padrão global do músico), com fallback inteligente para abas preenchidas
  useEffect(() => {
    if (visible && currentSong && currentSong.id !== -1 && currentSong.id !== -2) {
      setActiveView(resolveEffectiveSongView(currentSong, deviceSongViews, stageDefaultView));
    }
  }, [visible, activeIndex, currentSong, stageDefaultView, deviceSongViews]);

  useEffect(() => {
    if (!visible) {
      setShowSongList(false);
    }
  }, [visible]);

  const handleScroll = (event) => {
    scrollY.current = event.nativeEvent.contentOffset.y;
  };

  const handleCycleSpeed = () => {
    const speeds = ['none', '0.5', '1.0', '1.25', '1.5', '1.75', '2.0'];
    const nextIdx = (speeds.indexOf(currentScrollSpeed) + 1) % speeds.length;
    setCurrentScrollSpeed(speeds[nextIdx]);
  };

  if (!visible || !setlist || songs.length === 0) return null;

  const handleNext = () => {
    if (activeIndex < songs.length - 1) {
      setCurrentIndex(activeIndex + 1);
    }
  };

  const handlePrev = () => {
    if (activeIndex > 0) {
      setCurrentIndex(activeIndex - 1);
    }
  };

  const openLink = (url) => {
    if (url?.trim()) {
      Linking.openURL(url).catch(() =>
        Alert.alert(t('errorTitle') || 'Erro', t('openLinkError') || 'Não foi possível abrir o link')
      );
    }
  };

  const adjustFontSize = (amount) => {
    setFontSize(Math.max(14, Math.min(38, fontSize + amount)));
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        
        {/* 1. Controles Superiores com SCROLL no Centro (Ordem: Letra Cifra Tablatura Links SCROLL A+ A- X) */}
        <View style={[styles.stageTopControls, { borderBottomColor: colors.border, backgroundColor: colors.cardBackground }]}>
          
          {/* Esquerda: Letra, Cifra, Tablatura, Links */}
          <View style={styles.stageTopLeftGroup}>
            {/* Abas: Letra, Cifra, Tablatura */}
            {currentSong.id !== -1 && (
              [
                { key: 'lyrics', icon: 'document-text-outline', iconActive: 'document-text', hasContent: !!currentSong.lyrics?.trim() },
                { key: 'chords', icon: 'musical-notes-outline', iconActive: 'musical-notes', hasContent: !!currentSong.chords?.trim() },
                { key: 'tabs', icon: 'list-outline', iconActive: 'list', hasContent: !!currentSong.tabs?.trim() },
              ].map((tab) => (
                <Pressable
                  key={tab.key}
                  disabled={showSongList || !tab.hasContent}
                  style={({ pressed }) => [
                    styles.circleBtn,
                    { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
                    activeView === tab.key && { backgroundColor: colors.primary },
                    (showSongList || !tab.hasContent) && { opacity: 0.15 },
                    pressed && !showSongList && tab.hasContent && { opacity: 0.8 }
                  ]}
                  onPress={() => handleManualSelectActiveSongView(tab.key)}
                >
                  <Ionicons 
                    name={activeView === tab.key ? tab.iconActive : tab.icon} 
                    size={16} 
                    color={activeView === tab.key ? '#fff' : (tab.hasContent ? colors.text : colors.textMuted)} 
                  />
                </Pressable>
              ))
            )}

            {/* Links */}
            {currentSong.id !== -1 && (
              <Pressable 
                disabled={showSongList || !currentSong.links || currentSong.links.length === 0}
                style={({ pressed }) => [
                  styles.circleBtn, 
                  { 
                    backgroundColor: showLinks ? colors.primary : (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'),
                    opacity: (showSongList || !currentSong.links || currentSong.links.length === 0) ? 0.15 : (pressed ? 0.75 : 1) 
                  }
                ]} 
                onPress={() => setShowLinks(!showLinks)}
              >
                <Ionicons name="link-outline" size={16} color={showLinks ? '#fff' : colors.text} />
              </Pressable>
            )}
          </View>

          {/* CENTRO DESTACADO: SCROLL */}
          {currentSong.id !== -1 && (
            <Pressable 
              disabled={showSongList}
              style={({ pressed }) => [
                styles.scrollCenterHighlightedBtn, 
                { 
                  backgroundColor: currentScrollSpeed !== 'none' ? '#10b981' : (isDark ? '#10b98125' : '#10b98118'),
                  borderColor: '#10b981',
                  opacity: showSongList ? 0.2 : (pressed ? 0.8 : 1) 
                }
              ]} 
              onPress={handleCycleSpeed}
            >
              <Ionicons 
                name={currentScrollSpeed === 'none' ? "play-outline" : "speedometer-outline"} 
                size={14} 
                color={currentScrollSpeed !== 'none' ? '#ffffff' : '#10b981'} 
              />
              <Text style={[
                styles.scrollCenterBtnText,
                { color: currentScrollSpeed !== 'none' ? '#ffffff' : '#10b981' }
              ]}>
                {currentScrollSpeed === 'none' ? (t('scrollBtn') || 'SCROLL') : `${t('scrollBtn') || 'SCROLL'} ${currentScrollSpeed}x`}
              </Text>
            </Pressable>
          )}

          {/* Direita: A+, A-, X */}
          <View style={styles.stageTopRightGroup}>
            <Pressable 
              style={({ pressed }) => [
                styles.circleBtn, 
                { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)', opacity: pressed ? 0.75 : 1 }
              ]} 
              onPress={() => adjustFontSize(2)}
            >
              <Text style={[styles.circleFontBtnText, { color: colors.text }]}>A+</Text>
            </Pressable>

            <Pressable 
              style={({ pressed }) => [
                styles.circleBtn, 
                { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)', opacity: pressed ? 0.75 : 1 }
              ]} 
              onPress={() => adjustFontSize(-2)}
            >
              <Text style={[styles.circleFontBtnText, { color: colors.text }]}>A-</Text>
            </Pressable>

            {/* Fechar X */}
            <Pressable 
              style={({ pressed }) => [
                styles.circleBtn, 
                { backgroundColor: colors.danger + '22', opacity: pressed ? 0.7 : 1 }
              ]} 
              onPress={onClose}
            >
              <Ionicons name="close" size={18} color={colors.danger} />
            </Pressable>
          </View>

        </View>

        {/* Links Rápidos de Apoio (Alternável - Exibido entre os controles e o nome da música) */}
        {showLinks && !showSongList && currentSong.id !== -1 && currentSong.links && currentSong.links.length > 0 && (
          <View style={[styles.stageLinksBar, { borderBottomColor: colors.border, backgroundColor: isDark ? 'rgba(0,0,0,0.15)' : 'rgba(0,0,0,0.03)' }]}>
            {currentSong.links.map((link, idx) => {
              const getLinkColor = () => {
                if (link.type === 'youtube') return '#ef4444';
                if (link.type === 'spotify') return '#1db954';
                return colors.primary;
              };
              const activeLinkColor = getLinkColor();

              return (
                <Pressable
                  key={idx}
                  style={({ pressed }) => [
                    styles.linkButton,
                    {
                      backgroundColor: isDark ? 'rgba(255,255,255,0.04)' : '#fff',
                      borderColor: activeLinkColor + '66',
                      opacity: pressed ? 0.7 : 1
                    },
                  ]}
                  onPress={() => openLink(link.url)}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons 
                      name={link.type === 'youtube' ? 'logo-youtube' : link.type === 'spotify' ? 'musical-notes' : 'document-text-outline'} 
                      size={14} 
                      color={activeLinkColor} 
                    />
                    <Text style={[styles.linkButtonText, { color: activeLinkColor }]}>
                      {link.type === 'youtube'
                        ? 'YouTube'
                        : link.type === 'spotify'
                        ? 'Spotify'
                        : t('cifras')}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* 2. Barra de Informações da Música em Única Linha (com Letreiro Correndo / Marquee ampliado) */}
        <View style={[styles.marqueeHeaderRow, { borderBottomColor: colors.border, backgroundColor: isDark ? 'rgba(0,0,0,0.1)' : 'rgba(0,0,0,0.01)' }]}>
          {currentSong && currentSong.id !== -1 && !showSongList && (
            <Pressable 
              style={({ pressed }) => [
                {
                  marginRight: 10,
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  justifyContent: 'center',
                  alignItems: 'center',
                  backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
                  opacity: pressed ? 0.7 : 1,
                }
              ]}
              onPress={() => onEditSong && onEditSong(currentSong)}
            >
              <Ionicons name="pencil-outline" size={16} color={colors.text} />
            </Pressable>
          )}
          {showSongList ? (
            <View style={styles.fullSetlistHeaderBar}>
              <View style={styles.fullSetlistTitleContainer}>
                <Ionicons name="list" size={17} color={colors.primary} />
                <Text style={[styles.marqueeHeaderText, { color: colors.primary, fontSize: 16 }]}>
                  FULL SETLIST
                </Text>
              </View>
              <View style={styles.stageDefaultOptionsRow}>
                <Text style={[styles.stageDefaultLabel, { color: colors.textMuted }]}>
                  {t('defaultLabel') || 'PADRÃO'}:
                </Text>
                {[
                  { key: 'lyrics', label: 'L', color: '#3b82f6', title: t('lyricsTab') || 'Letra' },
                  { key: 'chords', label: 'C', color: '#10b981', title: t('chordsTab') || 'Cifra' },
                  { key: 'tabs', label: 'T', color: '#8b5cf6', title: t('tabsTab') || 'Tab' },
                ].map((opt) => {
                  const isSelected = stageDefaultView === opt.key;
                  return (
                    <Pressable
                      key={opt.key}
                      onPress={() => handleSelectStageDefaultView(opt.key)}
                      style={({ pressed }) => [
                        styles.stageDefaultCircleBtn,
                        {
                          backgroundColor: opt.color,
                          borderColor: isSelected ? '#ffffff' : (isDark ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)'),
                          opacity: isSelected ? 1 : (pressed ? 0.65 : 0.4),
                          transform: [{ scale: isSelected ? 1.08 : (pressed ? 0.95 : 1) }],
                        },
                        isSelected && styles.stageDefaultCircleSelected,
                      ]}
                      hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
                    >
                      <Text style={styles.stageDefaultCircleText}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : (
            <MarqueeText 
              text={currentSong.id === -1 
                ? `⏸ ${t('pauseTitle').toUpperCase()}` 
                : (currentSong.id === -2 
                  ? `📝 ${currentSong.customNotes || (t('noteTitle') || 'NOTE / ANNOTATION')}` 
                  : `${currentSong.name}${currentSong.originalBand ? ` (${currentSong.originalBand})` : ''}`)} 
              style={[styles.marqueeHeaderText, { 
                color: currentSong.id === -1 
                  ? colors.secondary 
                  : (currentSong.id === -2 ? colors.warning : colors.primary)
              }]}
            />
          )}
        </View>

        {/* 2.5 Barra de Avaliação Rápida do Modo Ensaio */}
        {isEnsaio && currentSong && currentSong.id !== -1 && currentSong.id !== -2 && !showSongList && (
          <View style={[styles.rehearsalRatingBar, { backgroundColor: isDark ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.03)' }]}>
            <Text style={[styles.rehearsalRatingLabel, { color: colors.textMuted }]}>
              {t('rating') || 'AVALIAÇÃO'}:
            </Text>
            <View style={{ flexDirection: 'row', gap: 8, flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
              <Pressable
                onPress={() => onToggleRehearsalStatus && onToggleRehearsalStatus(setlist.id, currentSong.id, activeIndex, currentSong.rehearsalStatus === 'green' ? 'none' : 'green')}
                style={[
                  styles.rehearsalRatingPill,
                  {
                    backgroundColor: currentSong.rehearsalStatus === 'green' ? colors.success : colors.success + '20',
                  }
                ]}
              >
                <Ionicons name="checkmark-circle" size={13} color={currentSong.rehearsalStatus === 'green' ? '#fff' : colors.success} />
                <Text style={[styles.rehearsalRatingText, { color: currentSong.rehearsalStatus === 'green' ? '#fff' : colors.success }]}>
                  {t('rehearsalReady') || 'PRONTA'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => onToggleRehearsalStatus && onToggleRehearsalStatus(setlist.id, currentSong.id, activeIndex, currentSong.rehearsalStatus === 'yellow' ? 'none' : 'yellow')}
                style={[
                  styles.rehearsalRatingPill,
                  {
                    backgroundColor: currentSong.rehearsalStatus === 'yellow' ? '#eab308' : '#eab30820',
                  }
                ]}
              >
                <Ionicons name="alert-circle" size={13} color={currentSong.rehearsalStatus === 'yellow' ? '#000' : '#eab308'} />
                <Text style={[styles.rehearsalRatingText, { color: currentSong.rehearsalStatus === 'yellow' ? '#000' : '#eab308' }]}>
                  {t('rehearsalReview') || 'REVISAR'}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => onToggleRehearsalStatus && onToggleRehearsalStatus(setlist.id, currentSong.id, activeIndex, currentSong.rehearsalStatus === 'red' ? 'none' : 'red')}
                style={[
                  styles.rehearsalRatingPill,
                  {
                    backgroundColor: currentSong.rehearsalStatus === 'red' ? colors.danger : colors.danger + '20',
                  }
                ]}
              >
                <Ionicons name="close-circle" size={13} color={currentSong.rehearsalStatus === 'red' ? '#fff' : colors.danger} />
                <Text style={[styles.rehearsalRatingText, { color: currentSong.rehearsalStatus === 'red' ? '#fff' : colors.danger }]}>
                  {t('rehearsalAdjust') || 'AJUSTAR'}
                </Text>
              </Pressable>
            </View>
          </View>
        )}

        {/* 3. Visualização Principal de Letra / Cifra / Tablatura (Maximizada) ou Lista de Músicas */}
        {showSongList ? (
          <ScrollView 
            style={styles.songListContainer} 
            contentContainerStyle={styles.songListContent}
            showsVerticalScrollIndicator={true}
          >
            {songs.map((song, idx) => {
              const isPause = song.id === -1;
              const isNote = song.id === -2;
              const isActive = idx === activeIndex;

              const badgeColor = isEnsaio && !isPause && !isNote
                ? (song.rehearsalStatus === 'green' 
                    ? colors.success 
                    : song.rehearsalStatus === 'yellow' 
                    ? '#eab308' 
                    : song.rehearsalStatus === 'red' 
                    ? colors.danger 
                    : (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'))
                : (isPause ? colors.secondary + '20' : (isNote ? colors.warning + '20' : colors.primary + '20'));

              const badgeTextColor = isEnsaio && !isPause && !isNote
                ? (song.rehearsalStatus === 'green' || song.rehearsalStatus === 'red'
                    ? '#fff'
                    : song.rehearsalStatus === 'yellow'
                    ? '#000'
                    : colors.text)
                : (isPause ? colors.secondary : (isNote ? colors.warning : colors.primary));

              return (
                <View
                  key={`${song.id}-${idx}`}
                  style={[
                    styles.songListItemCard,
                    {
                      backgroundColor: isActive 
                        ? (colors.primary + '20') 
                        : (isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)'),
                    }
                  ]}
                >
                  {isEnsaio && !isPause && !isNote ? (
                    <Pressable
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      onPress={() => onToggleRehearsalStatus && onToggleRehearsalStatus(setlist.id, song.id, idx, song.rehearsalStatus)}
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 16,
                        backgroundColor: badgeColor,
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: 10,
                      }}
                    >
                      <Text style={{
                        fontSize: 11,
                        fontWeight: '900',
                        color: badgeTextColor,
                      }}>
                        {String(idx + 1).padStart(2, '0')}
                      </Text>
                    </Pressable>
                  ) : (
                    <View style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      backgroundColor: badgeColor,
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginRight: 10,
                    }}>
                      <Text style={{
                        fontSize: 11,
                        fontWeight: '900',
                        color: badgeTextColor,
                      }}>
                        {String(idx + 1).padStart(2, '0')}
                      </Text>
                    </View>
                  )}

                  <Pressable
                    style={{ flex: 1, paddingVertical: 4 }}
                    onPress={() => {
                      setCurrentIndex(idx);
                      setShowSongList(false);
                    }}
                  >
                    {isPause ? (
                      <Text style={{
                        fontSize: 13,
                        fontWeight: '900',
                        color: colors.secondary
                      }}>
                        {t('pause') || 'PAUSE'}
                      </Text>
                    ) : isNote ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Ionicons name="document-text-outline" size={14} color={colors.warning} />
                        <Text style={{
                          fontSize: 13,
                          fontWeight: '900',
                          color: colors.warning,
                          fontStyle: 'italic',
                          flex: 1
                        }} numberOfLines={1}>
                          {song.customNotes || (t('noteTitle') || 'NOTE / ANNOTATION')}
                        </Text>
                      </View>
                    ) : (
                      <View style={{ flex: 1 }}>
                        <Text 
                          style={{
                            fontSize: 13.5,
                            fontWeight: '800',
                            color: colors.text,
                          }}
                          numberOfLines={1}
                        >
                          {song.name}
                          {song.originalBand ? (
                            <Text style={{ fontSize: 12, fontWeight: '600', color: colors.textMuted }}>
                              {` (${song.originalBand})`}
                            </Text>
                          ) : null}
                        </Text>
                        {song.rehearsalNotes ? (
                          <Text style={{
                            fontSize: 10.5,
                            color: '#eab308',
                            fontStyle: 'italic',
                            marginTop: 2
                          }} numberOfLines={1}>
                            {t('obsPrefix') || 'Obs:'} {song.rehearsalNotes}
                          </Text>
                        ) : null}
                      </View>
                    )}
                  </Pressable>

                  {/* Bloco Simétrico à Direita: [ 🎤 Ativo ] -> [ 3 Pontinhos Verticais ] -> [ Círculo Seletor (L/C/T) ] */}
                  {isPause || isNote ? (
                    isActive ? (
                      <Ionicons name="mic" size={15} color={colors.primary} style={{ marginLeft: 8 }} />
                    ) : null
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginLeft: 8, gap: 8 }}>
                      {isActive && (
                        <Ionicons name="mic" size={15} color={colors.primary} />
                      )}

                      {/* 3 Pontinhos Verticais (Azul = Letra, Verde = Cifra, Roxo = Tablatura) */}
                      <View style={{ flexDirection: 'column', justifyContent: 'center', alignItems: 'center', gap: 3 }}>
                        <View
                          style={[
                            styles.contentDotMini,
                            {
                              backgroundColor:
                                song.lyrics && song.lyrics.trim()
                                  ? '#3b82f6'
                                  : isDark
                                  ? 'rgba(255,255,255,0.12)'
                                  : 'rgba(0,0,0,0.1)',
                            },
                          ]}
                        />
                        <View
                          style={[
                            styles.contentDotMini,
                            {
                              backgroundColor:
                                song.chords && song.chords.trim()
                                  ? '#10b981'
                                  : isDark
                                  ? 'rgba(255,255,255,0.12)'
                                  : 'rgba(0,0,0,0.1)',
                            },
                          ]}
                        />
                        <View
                          style={[
                            styles.contentDotMini,
                            {
                              backgroundColor:
                                song.tabs && song.tabs.trim()
                                  ? '#8b5cf6'
                                  : isDark
                                  ? 'rgba(255,255,255,0.12)'
                                  : 'rgba(0,0,0,0.1)',
                            },
                          ]}
                        />
                      </View>

                      {/* Botão Circular Individual (L / C / T): alterna a aba desta música APENAS neste aparelho */}
                      {(() => {
                        const effectiveSongView = resolveEffectiveSongView(song, deviceSongViews, stageDefaultView);
                        const viewMeta = STAGE_VIEW_META[effectiveSongView] || STAGE_VIEW_META.chords;
                        const availableCount = getAvailableViewsForSong(song).length;
                        const canCycle = availableCount !== 1;
                        const prefKey = getDeviceSongPrefKey(song);
                        const hasCustomOverride = Boolean(prefKey && deviceSongViews[prefKey]);

                        return (
                          <Pressable
                            onPress={() => handleCycleSongPersonalView(song, idx)}
                            hitSlop={{ top: 10, bottom: 10, left: 6, right: 8 }}
                            style={({ pressed }) => [
                              styles.stageDefaultCircleBtn,
                              {
                                backgroundColor: viewMeta.color,
                                borderColor: hasCustomOverride
                                  ? '#ffffff'
                                  : canCycle
                                  ? 'rgba(255,255,255,0.65)'
                                  : 'rgba(255,255,255,0.28)',
                                opacity: availableCount === 0 ? 0.35 : pressed && canCycle ? 0.75 : 1,
                                transform: [{ scale: pressed && canCycle ? 0.92 : 1 }],
                              },
                              hasCustomOverride && styles.stageDefaultCircleSelected,
                            ]}
                          >
                            <Text style={styles.stageDefaultCircleText}>
                              {viewMeta.label}
                            </Text>
                          </Pressable>
                        );
                      })()}
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
        ) : (
          <ScrollView 
            ref={scrollViewRef}
            style={styles.lyricsContainer} 
            contentContainerStyle={styles.lyricsContent} 
            showsVerticalScrollIndicator={true}
            onScroll={handleScroll}
            scrollEventThrottle={16}
            onContentSizeChange={(w, h) => { contentHeight.current = h; }}
            onLayout={(e) => { scrollViewHeight.current = e.nativeEvent.layout.height; }}
          >
            {currentSong.id === -1 ? (
              <View style={styles.pauseTimerContainer}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
                  <Ionicons name="pause-circle-outline" size={fontSize + 8} color={colors.secondary} />
                  <Text style={[styles.pauseTitle, { color: colors.secondary, fontSize: fontSize + 10 }]}>{t('pauseTitle').toUpperCase()}</Text>
                </View>
                
                {currentSong.customNotes ? (
                  <View style={[styles.pauseNotesCard, { backgroundColor: colors.cardBackground, borderColor: colors.border }]}>
                    <Text style={[styles.pauseNotes, { color: colors.text, fontSize: fontSize }]}>
                      {currentSong.customNotes}
                    </Text>
                  </View>
                ) : null}

                {timeLeft > 0 ? (
                  <View style={[styles.timerCircle, { borderColor: timerActive ? colors.primary : colors.border, backgroundColor: colors.cardBackground }]}>
                    <Text style={[styles.timerText, { color: timeLeft < 15 ? colors.danger : colors.text }]}>
                      {formatTime(timeLeft)}
                    </Text>
                    <Text style={[styles.timerSubText, { color: colors.textMuted }]}>
                      {timerActive ? t('timerCountdown') : t('timerPaused')}
                    </Text>
                  </View>
                ) : (
                  <View style={[styles.timerCircle, { borderColor: colors.border, backgroundColor: colors.cardBackground }]}>
                    <Text style={[styles.timerFinishedText, { color: colors.danger, fontSize: fontSize + 6 }]}>
                      {currentSong.customDuration ? t('timerFinished') : t('timerNoLimit')}
                    </Text>
                  </View>
                )}

                {/* Botões do Timer */}
                {parseDurationToSeconds(currentSong.customDuration) > 0 && (
                  <View style={styles.timerControls}>
                    <Pressable
                      style={({ pressed }) => [
                        styles.timerBtn,
                        { backgroundColor: timerActive ? colors.warning + '18' : colors.success + '18', borderColor: timerActive ? colors.warning : colors.success },
                        pressed && { opacity: 0.8 }
                      ]}
                      onPress={() => setTimerActive(!timerActive)}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                        <Ionicons name={timerActive ? "pause" : "play"} size={14} color={timerActive ? colors.warning : colors.success} />
                        <Text style={[styles.timerBtnText, { color: timerActive ? colors.warning : colors.success }]}>
                          {timerActive ? t('pauseTimer') : t('startTimer')}
                        </Text>
                      </View>
                    </Pressable>
                    <Pressable
                      style={({ pressed }) => [
                        styles.timerBtn,
                        { backgroundColor: colors.border, borderColor: colors.border },
                        pressed && { opacity: 0.8 }
                      ]}
                      onPress={() => {
                        setTimeLeft(parseDurationToSeconds(currentSong.customDuration));
                        setTimerActive(false);
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'center' }}>
                        <Ionicons name="refresh" size={14} color={colors.text} />
                        <Text style={[styles.timerBtnText, { color: colors.text }]}>
                          {t('resetTimer')}
                        </Text>
                      </View>
                    </Pressable>
                  </View>
                )}
              </View>
            ) : currentSong.id === -2 ? (
              <View style={styles.pauseTimerContainer}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
                  <Ionicons name="document-text-outline" size={fontSize + 8} color={colors.warning} />
                  <Text style={[styles.pauseTitle, { color: colors.warning, fontSize: fontSize + 10 }]}>{t('noteTitle') || t('noteItem') || 'NOTE / ANNOTATION'}</Text>
                </View>
                
                {currentSong.customNotes ? (
                  <View style={[styles.pauseNotesCard, { backgroundColor: colors.cardBackground, borderColor: colors.border, marginTop: 24 }]}>
                    <Text style={[styles.pauseNotes, { color: colors.text, fontSize: fontSize + 6, fontWeight: '700', textAlign: 'center', lineHeight: (fontSize + 6) * 1.5 }]}>
                      {currentSong.customNotes}
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.noLyricsText, { color: colors.textMuted, marginTop: 24, fontStyle: 'italic' }]}>
                    {t('noNotesRegistered') || 'Sem anotações cadastradas.'}
                  </Text>
                )}
              </View>
            ) : (
              <>
                {activeView === 'lyrics' && (
                  currentSong.lyrics?.trim() ? (
                    <Text style={[styles.lyricsText, { color: colors.text, fontSize, lineHeight: fontSize * 1.5 }]}>
                      {currentSong.lyrics}
                    </Text>
                  ) : (
                    <View style={styles.noLyricsContainer}>
                      <Text style={[styles.noLyricsText, { color: colors.textMuted }]}>
                        {t('noLyrics')}
                      </Text>
                    </View>
                  )
                )}

                {activeView === 'chords' && (
                  currentSong.chords?.trim() ? (
                    <Text style={[styles.lyricsText, styles.monoStageText, { color: colors.text, fontSize, lineHeight: fontSize * 1.5 }]}>
                      {currentSong.chords}
                    </Text>
                  ) : (
                    <View style={styles.noLyricsContainer}>
                      <Text style={[styles.noLyricsText, { color: colors.textMuted }]}>
                        {t('noChords')}
                      </Text>
                    </View>
                  )
                )}

                {activeView === 'tabs' && (
                  currentSong.tabs?.trim() ? (
                    <Text style={[styles.lyricsText, styles.monoStageText, { color: colors.text, fontSize, lineHeight: fontSize * 1.5 }]}>
                      {currentSong.tabs}
                    </Text>
                  ) : (
                    <View style={styles.noLyricsContainer}>
                      <Text style={[styles.noLyricsText, { color: colors.textMuted }]}>
                        {t('noTabs')}
                      </Text>
                    </View>
                  )
                )}
              </>
            )}
          </ScrollView>
        )}

        {/* 4. Navegação Inferior Circular e Sem Borda */}
        <View style={[styles.navigationBar, { backgroundColor: colors.background }]}>
          <Pressable
            disabled={showSongList || activeIndex === 0}
            style={({ pressed }) => [
              styles.navCircleBtn,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
              (showSongList || activeIndex === 0) && { opacity: 0.15 },
              pressed && !showSongList && activeIndex > 0 && { transform: [{ scale: 0.94 }], backgroundColor: colors.primary + '30' }
            ]}
            onPress={handlePrev}
          >
            <Ionicons name="chevron-back" size={26} color={colors.text} />
          </Pressable>

          <Pressable
            onPress={() => setShowSongList(!showSongList)}
            style={({ pressed }) => [
              styles.bottomProgressBox, 
              { backgroundColor: colors.primary + '18' },
              pressed && { opacity: 0.7 }
            ]}
          >
            <Text style={[styles.bottomProgressText, { color: colors.primary, fontWeight: '900' }]}>
              {showSongList ? t('closeList') : `${String(activeIndex + 1).padStart(2, '0')} / ${String(songs.length).padStart(2, '0')}`}
            </Text>
          </Pressable>

          <Pressable
            disabled={showSongList || activeIndex === songs.length - 1}
            style={({ pressed }) => [
              styles.navCircleBtn,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
              (showSongList || activeIndex === songs.length - 1) && { opacity: 0.15 },
              pressed && !showSongList && activeIndex < songs.length - 1 && { transform: [{ scale: 0.94 }], backgroundColor: colors.primary + '30' }
            ]}
            onPress={handleNext}
          >
            <Ionicons name="chevron-forward" size={26} color={colors.text} />
          </Pressable>
        </View>

      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  stageTopControls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 6 : (Platform.OS === 'ios' ? 44 : 10),
    paddingBottom: 6,
    paddingHorizontal: 6,
    borderBottomWidth: 0,
  },
  stageTopLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stageTopRightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scrollCenterHighlightedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    height: 32,
    borderRadius: 16,
    borderWidth: 1.2,
    gap: 4,
    elevation: 3,
    shadowColor: '#10b981',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  scrollCenterBtnText: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  circleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleFontBtnText: {
    fontSize: 11,
    fontWeight: '900',
  },
  stageTabButtonsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  fontSizeControlsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  marqueeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 0,
    borderBottomWidth: 0,
    height: 38,
  },
  marqueeHeaderText: {
    fontSize: 18,
    fontWeight: '950',
    letterSpacing: 0.2,
    textAlign: 'center',
  },
  stageLinksBar: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 0,
  },
  linkButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 0,
  },
  linkButtonText: {
    fontSize: 11,
    fontWeight: '800',
  },
  lyricsContainer: {
    flex: 1,
    paddingHorizontal: 8,
  },
  lyricsContent: {
    paddingVertical: 2,
    paddingBottom: 40,
    flexGrow: 1,
  },
  songListContainer: {
    flex: 1,
    paddingHorizontal: 10,
  },
  songListContent: {
    paddingVertical: 6,
    paddingBottom: 40,
  },
  songListItemCard: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    marginBottom: 6,
    borderWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  lyricsText: {
    fontWeight: '700',
  },
  monoStageText: {
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  noLyricsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  noLyricsText: {
    textAlign: 'center',
    fontSize: 14,
    fontStyle: 'italic',
    lineHeight: 20,
  },
  navigationBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingTop: 6,
    paddingBottom: Platform.OS === 'android' ? 44 : (Platform.OS === 'ios' ? 36 : 20),
    borderTopWidth: 0,
    gap: 8,
    alignItems: 'center',
  },
  navCircleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  bottomProgressBox: {
    paddingHorizontal: 14,
    borderRadius: 19,
    borderWidth: 0,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 80,
    height: 38,
  },
  bottomProgressText: {
    fontSize: 16,
    fontWeight: '950',
    letterSpacing: 0.5,
  },
  // Estilos do Temporizador de Pausa
  pauseTimerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    gap: 16,
  },
  pauseTitle: {
    fontWeight: '950',
    letterSpacing: 1.0,
  },
  pauseNotesCard: {
    width: '100%',
    padding: 16,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  pauseNotes: {
    fontWeight: '600',
    textAlign: 'center',
    lineHeight: 22,
  },
  timerCircle: {
    width: 180,
    height: 180,
    borderRadius: 90,
    borderWidth: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 10,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 10,
    elevation: 3,
  },
  timerText: {
    fontSize: 48,
    fontWeight: '950',
  },
  timerSubText: {
    fontSize: 10,
    fontWeight: '900',
    marginTop: 4,
    textTransform: 'uppercase',
  },
  timerFinishedText: {
    fontWeight: '950',
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  timerControls: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    width: '100%',
  },
  timerBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 8,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerBtnText: {
    fontSize: 11,
    fontWeight: '900',
  },
  rehearsalRatingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderBottomWidth: 0,
  },
  rehearsalRatingLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  rehearsalRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 14,
    borderWidth: 0,
    gap: 4,
  },
  rehearsalRatingText: {
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 0.3,
  },
  fullSetlistHeaderBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  fullSetlistTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stageDefaultOptionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stageDefaultLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  stageDefaultCircleBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
  },
  stageDefaultCircleSelected: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 3,
    elevation: 4,
  },
  stageDefaultCircleText: {
    color: '#ffffff',
    fontSize: 11.5,
    fontWeight: '900',
    textAlign: 'center',
  },
  contentDotMini: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
});
