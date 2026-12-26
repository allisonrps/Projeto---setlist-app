import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  Alert,
  Modal,
  StatusBar,
  Animated,
  ActivityIndicator,
  PanResponder,
  Dimensions,
} from 'react-native';
import { useTheme } from '../hooks/useTheme';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../hooks/useLanguage';
import PulsingStageButton from './PulsingStageButton';
import ContextualHelpModal, { HelpIconButton, TourSpot } from './ContextualHelpModal';

const SONG_MAIN_TABS = ['details', 'editor'];

export default function SongDetailScreen({
  visible = true,
  song,
  onBack,
  onSave,
  onDelete,
  onShare,
  onStartPerformance,
  onToggleFavorite,
}) {
  const { colors } = useTheme();
  const { t, language } = useLanguage();
  const isDark = colors.isDark;
  const [showSongHelp, setShowSongHelp] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [originalBand, setOriginalBand] = useState('');
  const [isTitleFocused, setIsTitleFocused] = useState(false);
  const [isBandFocused, setIsBandFocused] = useState(false);
  const [style, setStyle] = useState('');
  const [duration, setDuration] = useState('');
  const [lyrics, setLyrics] = useState('');
  const [chords, setChords] = useState('');
  const [tabs, setTabs] = useState('');
  const [defaultView, setDefaultView] = useState('lyrics');
  const [scrollSpeed, setScrollSpeed] = useState('none');
  const [activeEditorTab, setActiveEditorTab] = useState('chords');
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [links, setLinks] = useState([]);
  const [isFavorite, setIsFavorite] = useState(false);

  // 2-Tab Navigation: 'details' (Detalhes da Música) | 'editor' (Editor de Cifra/Letra/Tab)
  const [activeMainTab, setActiveMainTab] = useState(() => (song && song.id ? 'editor' : 'details'));
  const activeMainTabRef = useRef(activeMainTab);
  useEffect(() => {
    activeMainTabRef.current = activeMainTab;
  }, [activeMainTab]);

  const tabTranslateX = useRef(new Animated.Value(0)).current;
  const tabOpacity = useRef(new Animated.Value(1)).current;
  const isTouchingSpeedScrollRef = useRef(false);
  const screenWidth = Dimensions.get('window').width || 360;

  const handleMainTabChange = useCallback((nextTabId) => {
    if (nextTabId === activeMainTabRef.current) return;
    Keyboard.dismiss();
    const oldIdx = SONG_MAIN_TABS.indexOf(activeMainTabRef.current);
    const newIdx = SONG_MAIN_TABS.indexOf(nextTabId);
    const direction = newIdx > oldIdx ? -1 : 1;

    Animated.parallel([
      Animated.timing(tabTranslateX, {
        toValue: direction * 32,
        duration: 85,
        useNativeDriver: true,
      }),
      Animated.timing(tabOpacity, {
        toValue: 0.18,
        duration: 85,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setActiveMainTab(nextTabId);
      tabTranslateX.setValue(-direction * 32);
      Animated.parallel([
        Animated.spring(tabTranslateX, {
          toValue: 0,
          tension: 80,
          friction: 11,
          useNativeDriver: true,
        }),
        Animated.timing(tabOpacity, {
          toValue: 1,
          duration: 140,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, [tabTranslateX, tabOpacity]);

  const tabSwipePanResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (isTouchingSpeedScrollRef.current) return false;
        return Math.abs(gestureState.dx) > 16 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.35;
      },
      onMoveShouldSetPanResponderCapture: (_, gestureState) => {
        if (isTouchingSpeedScrollRef.current) return false;
        return Math.abs(gestureState.dx) > 20 && Math.abs(gestureState.dx) > Math.abs(gestureState.dy) * 1.4;
      },
      onPanResponderTerminationRequest: () => false,
      onShouldBlockNativeResponder: () => true,
      onPanResponderGrant: () => {
        tabTranslateX.stopAnimation();
        tabOpacity.stopAnimation();
      },
      onPanResponderMove: (_, gestureState) => {
        const curIdx = SONG_MAIN_TABS.indexOf(activeMainTabRef.current);
        const isFirst = curIdx === 0 && gestureState.dx > 0;
        const isLast = curIdx === SONG_MAIN_TABS.length - 1 && gestureState.dx < 0;
        const damped = isFirst || isLast ? gestureState.dx * 0.22 : gestureState.dx;
        tabTranslateX.setValue(damped);
        const dragProgress = Math.min(1, Math.abs(damped) / (screenWidth * 0.45));
        tabOpacity.setValue(Math.max(0.25, 1 - dragProgress * 0.75));
      },
      onPanResponderRelease: (_, gestureState) => {
        const curIdx = SONG_MAIN_TABS.indexOf(activeMainTabRef.current);
        const swipeThreshold = 32;
        const speedThreshold = 0.22;

        if ((gestureState.dx < -swipeThreshold || gestureState.vx < -speedThreshold) && curIdx < SONG_MAIN_TABS.length - 1) {
          const nextTab = SONG_MAIN_TABS[curIdx + 1];
          Keyboard.dismiss();
          Animated.parallel([
            Animated.timing(tabTranslateX, {
              toValue: -screenWidth * 0.32,
              duration: 85,
              useNativeDriver: true,
            }),
            Animated.timing(tabOpacity, {
              toValue: 0.12,
              duration: 85,
              useNativeDriver: true,
            }),
          ]).start(() => {
            setActiveMainTab(nextTab);
            tabTranslateX.setValue(screenWidth * 0.28);
            Animated.parallel([
              Animated.spring(tabTranslateX, {
                toValue: 0,
                tension: 80,
                friction: 11,
                useNativeDriver: true,
              }),
              Animated.timing(tabOpacity, {
                toValue: 1,
                duration: 140,
                useNativeDriver: true,
              }),
            ]).start();
          });
        } else if ((gestureState.dx > swipeThreshold || gestureState.vx > speedThreshold) && curIdx > 0) {
          const prevTab = SONG_MAIN_TABS[curIdx - 1];
          Keyboard.dismiss();
          Animated.parallel([
            Animated.timing(tabTranslateX, {
              toValue: screenWidth * 0.32,
              duration: 85,
              useNativeDriver: true,
            }),
            Animated.timing(tabOpacity, {
              toValue: 0.12,
              duration: 85,
              useNativeDriver: true,
            }),
          ]).start(() => {
            setActiveMainTab(prevTab);
            tabTranslateX.setValue(-screenWidth * 0.28);
            Animated.parallel([
              Animated.spring(tabTranslateX, {
                toValue: 0,
                tension: 80,
                friction: 11,
                useNativeDriver: true,
              }),
              Animated.timing(tabOpacity, {
                toValue: 1,
                duration: 140,
                useNativeDriver: true,
              }),
            ]).start();
          });
        } else {
          Animated.parallel([
            Animated.spring(tabTranslateX, {
              toValue: 0,
              tension: 90,
              friction: 11,
              useNativeDriver: true,
            }),
            Animated.timing(tabOpacity, {
              toValue: 1,
              duration: 120,
              useNativeDriver: true,
            }),
          ]).start();
        }
      },
      onPanResponderTerminate: () => {
        Animated.parallel([
          Animated.spring(tabTranslateX, {
            toValue: 0,
            tension: 90,
            friction: 11,
            useNativeDriver: true,
          }),
          Animated.timing(tabOpacity, {
            toValue: 1,
            duration: 120,
            useNativeDriver: true,
          }),
        ]).start();
      },
    })
  ).current;

  // Keyboard and Scroll refs and states
  const scrollViewRef = useRef(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      const h = e.endCoordinates ? e.endCoordinates.height : 0;
      setKeyboardHeight(h);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Initial values snapshot to check dirty state
  const initialDataRef = useRef({});

  useEffect(() => {
    if (song && song.id) {
      const sName = song.name || '';
      const sBand = song.originalBand || '';
      const sStyle = song.style || '';
      const sDur = song.duration || '';
      const sLyrics = song.lyrics || '';
      const sChords = song.chords || '';
      const sTabs = song.tabs || '';
      const sDefView = song.defaultView || 'chords';
      const sSpeed = song.scrollSpeed || 'none';
      const sLinks = song.links && song.links.length > 0
        ? song.links.map(l => ({ type: l.type, url: l.url }))
        : [];

      const hasLyrics = Boolean(sLyrics && sLyrics.trim());
      const hasChords = Boolean(sChords && sChords.trim());
      const hasTabs = Boolean(sTabs && sTabs.trim());
      const tabAvailability = {
        chords: hasChords,
        lyrics: hasLyrics,
        tabs: hasTabs,
      };

      // Se a aba padrão estiver vazia mas outra aba tiver conteúdo (ex: só Tablatura),
      // abre automaticamente na aba preenchida para nunca abrir em branco.
      let resolvedInitialTab = sDefView || 'chords';
      if (!tabAvailability[resolvedInitialTab]) {
        if (hasChords) resolvedInitialTab = 'chords';
        else if (hasLyrics) resolvedInitialTab = 'lyrics';
        else if (hasTabs) resolvedInitialTab = 'tabs';
      }

      setName(sName);
      setOriginalBand(sBand);
      setStyle(sStyle);
      setDuration(sDur);
      setLyrics(sLyrics);
      setChords(sChords);
      setTabs(sTabs);
      setDefaultView(resolvedInitialTab);
      setActiveEditorTab(resolvedInitialTab);
      setScrollSpeed(sSpeed);
      setLinks(sLinks);
      setIsFavorite(Boolean(song.isFavorite));
      setActiveMainTab('editor');
      tabTranslateX.setValue(0);
      tabOpacity.setValue(1);

      initialDataRef.current = {
        name: sName,
        originalBand: sBand,
        style: sStyle,
        duration: sDur,
        lyrics: sLyrics,
        chords: sChords,
        tabs: sTabs,
        defaultView: sDefView,
        scrollSpeed: sSpeed,
        links: JSON.stringify(sLinks),
      };
    } else {
      // New song
      setName('');
      setOriginalBand('');
      setStyle('');
      setDuration('');
      setLyrics('');
      setChords('');
      setTabs('');
      setDefaultView('chords');
      setActiveEditorTab('chords');
      setScrollSpeed('none');
      setLinks([]);
      setIsFavorite(false);
      setActiveMainTab('details');
      tabTranslateX.setValue(0);
      tabOpacity.setValue(1);

      initialDataRef.current = {
        name: '',
        originalBand: '',
        style: '',
        duration: '',
        lyrics: '',
        chords: '',
        tabs: '',
        defaultView: 'chords',
        scrollSpeed: 'none',
        links: JSON.stringify([]),
      };
    }
  }, [song]);

  const hasUnsavedChanges = () => {
    const init = initialDataRef.current;
    if (!init) return false;

    return (
      name !== init.name ||
      originalBand !== init.originalBand ||
      style !== init.style ||
      duration !== init.duration ||
      lyrics !== init.lyrics ||
      chords !== init.chords ||
      tabs !== init.tabs ||
      defaultView !== init.defaultView ||
      scrollSpeed !== init.scrollSpeed ||
      JSON.stringify(links) !== init.links
    );
  };

  const handleBackWithCheck = () => {
    if (hasUnsavedChanges()) {
      Alert.alert(
        t('attention') || 'Atenção',
        t('unsavedChangesMsg') || 'Você tem alterações não salvas. Deseja salvar antes de sair?',
        [
          {
            text: t('discard') || 'Descartar',
            style: 'destructive',
            onPress: onBack,
          },
          {
            text: t('cancel') || 'Cancelar',
            style: 'cancel',
          },
          {
            text: t('saveAction') || 'Salvar',
            onPress: () => {
              handleSaveInternal();
            },
          },
        ]
      );
    } else {
      onBack();
    }
  };

  const addLinkField = () => {
    setLinks([...links, { type: 'youtube', url: '' }]);
  };

  const updateLink = (index, field, value) => {
    const updated = [...links];
    updated[index][field] = value;
    setLinks(updated);
  };

  const removeLink = (index) => {
    setLinks(links.filter((_, i) => i !== index));
  };

  const validateDuration = (dur) => {
    if (!dur.trim()) return true;
    const regex = /^(\d{1,2}:)?\d{1,2}:\d{2}$|^\d+$/;
    return regex.test(dur.trim());
  };

  const handleSaveInternal = async () => {
    if (!name.trim()) {
      Alert.alert(t('attention') || 'Atenção', t('alertSongName') || 'Informe o nome da música.');
      return;
    }
    if (!originalBand.trim()) {
      Alert.alert(t('attention') || 'Atenção', t('alertOriginalBand') || 'Informe o artista ou banda original.');
      return;
    }
    if (!validateDuration(duration)) {
      if (activeMainTabRef.current !== 'details') {
        handleMainTabChange('details');
      }
      Alert.alert(
        t('invalidDurationTitle') || 'Duração Inválida',
        t('invalidDurationMsg') || 'Use o formato MM:SS (ex: 04:30).'
      );
      return;
    }

    const filledLinks = links.filter((l) => l.url.trim().length > 0);
    const cleanLyrics = lyrics.trim();
    const cleanChords = chords.trim();
    const cleanTabs = tabs.trim();
    const saveAvailability = {
      chords: Boolean(cleanChords),
      lyrics: Boolean(cleanLyrics),
      tabs: Boolean(cleanTabs),
    };
    let effectiveSaveDefault = defaultView || 'chords';
    if (!saveAvailability[effectiveSaveDefault]) {
      if (cleanChords) effectiveSaveDefault = 'chords';
      else if (cleanLyrics) effectiveSaveDefault = 'lyrics';
      else if (cleanTabs) effectiveSaveDefault = 'tabs';
    }

    const songData = {
      ...(song || {}),
      name: name.trim(),
      originalBand: originalBand.trim(),
      style: style.trim(),
      duration: duration.trim() || null,
      lyrics: cleanLyrics,
      chords: cleanChords,
      tabs: cleanTabs,
      defaultView: effectiveSaveDefault,
      scrollSpeed: scrollSpeed,
      links: filledLinks,
      isFavorite: isFavorite ? 1 : 0,
    };

    try {
      setIsSaving(true);
      await onSave(songData);
    } catch (err) {
      console.error('Error in handleSaveInternal:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteWithConfirm = () => {
    if (!song || !song.id) {
      onBack();
      return;
    }

    Alert.alert(
      t('deleteSongConfirmTitle') || 'Excluir Música',
      (t('deleteSongConfirmMsg') || 'Deseja realmente excluir esta música?').replace('{name}', song.name || ''),
      [
        { text: t('cancel') || 'Cancelar', style: 'cancel' },
        {
          text: t('delete') || 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsDeleting(true);
              await onDelete(song.id);
            } catch (err) {
              console.error('Error in handleDeleteWithConfirm:', err);
            } finally {
              setIsDeleting(false);
            }
          },
        },
      ]
    );
  };

  const handlePlayStage = () => {
    const hasTabMap = {
      chords: Boolean(chords && chords.trim()),
      lyrics: Boolean(lyrics && lyrics.trim()),
      tabs: Boolean(tabs && tabs.trim()),
    };
    let stageStartTab = activeEditorTab || defaultView || 'chords';
    if (!hasTabMap[stageStartTab]) {
      if (hasTabMap.chords) stageStartTab = 'chords';
      else if (hasTabMap.lyrics) stageStartTab = 'lyrics';
      else if (hasTabMap.tabs) stageStartTab = 'tabs';
    }

    const songPayload = {
      ...(song || {}),
      name: name.trim() || (song && song.name) || t('song') || 'Música',
      originalBand: originalBand.trim() || (song && song.originalBand) || '',
      lyrics,
      chords,
      tabs,
      defaultView: stageStartTab,
      stageInitialTab: stageStartTab,
      scrollSpeed,
      style,
      duration,
      links,
    };
    onStartPerformance(songPayload);
  };

  const handleShareClick = () => {
    const songPayload = {
      ...(song || {}),
      name: name.trim() || (song && song.name) || t('song') || 'Música',
      originalBand: originalBand.trim() || (song && song.originalBand) || '',
      lyrics,
      chords,
      tabs,
      defaultView,
      scrollSpeed,
      style,
      duration,
      links,
    };
    onShare && onShare(songPayload);
  };

  // 3 Distinct Background Layers:
  // Layer 1 (Header): Darkest
  const headerBg = isDark ? '#060911' : '#e2e8f0';
  // Layer 2 (Details): Medium Dark (lighter than header)
  const detailsBg = isDark ? '#0f172a' : '#f1f5f9';
  // Layer 3 (Editor): Lighter than details
  const editorBg = isDark ? '#172033' : '#ffffff';

  const tagsList = style
    ? style.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  const totalTitleLen = (name?.length || 0) + (originalBand?.length || 0);
  const titleFontSize = totalTitleLen > 36 ? 14 : totalTitleLen > 26 ? 16 : totalTitleLen > 18 ? 18 : 20;
  const bandFontSize = totalTitleLen > 36 ? 13 : totalTitleLen > 26 ? 14 : totalTitleLen > 18 ? 16 : 18;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={handleBackWithCheck}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
      {/* ========================================================
      {/* ========================================================
          BARRA DE CONTROLES FIXA NO TOPO: Voltar, Salvar, Compartilhar, Lixeira, Palco
         ======================================================== */}
      <View style={[styles.fixedHeaderBar, { backgroundColor: headerBg }]}>
        {/* Top Controls Bar: Back + Help (?) & Action Buttons */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            style={({ pressed }) => [
              styles.circleActionBtn,
              { backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)' },
              pressed && { opacity: 0.7, transform: [{ scale: 0.92 }] },
            ]}
            onPress={handleBackWithCheck}
            hitSlop={8}
          >
            <Ionicons name="arrow-back" size={20} color={colors.text} />
          </Pressable>
          <HelpIconButton onPress={() => setShowSongHelp(true)} />
        </View>

        {/* Right Action Buttons: Save, Share, Delete, PLAY (Play after Delete) */}
        <View style={styles.headerActionsRight}>
          {/* Save (Disquete) */}
          <TourSpot id="song_save">
            <Pressable
              style={({ pressed }) => [
                styles.circleActionBtn,
                { backgroundColor: colors.success + '25' },
                (pressed || isSaving) && { opacity: 0.7, transform: [{ scale: 0.92 }] },
              ]}
              onPress={handleSaveInternal}
              disabled={isSaving || isDeleting}
              hitSlop={6}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={colors.success} />
              ) : (
                <Ionicons name="save-outline" size={18} color={colors.success} />
              )}
            </Pressable>
          </TourSpot>

          {/* Share */}
          <TourSpot id="song_share">
            <Pressable
              style={({ pressed }) => [
                styles.circleActionBtn,
                { backgroundColor: colors.secondary + '20' },
                pressed && { opacity: 0.7, transform: [{ scale: 0.92 }] },
              ]}
              onPress={handleShareClick}
              disabled={isSaving || isDeleting}
              hitSlop={6}
            >
              <Ionicons name="share-social-outline" size={18} color={colors.secondary} />
            </Pressable>
          </TourSpot>

          {/* Delete (Lixeira) */}
          {song && song.id ? (
            <Pressable
              style={({ pressed }) => [
                styles.circleActionBtn,
                { backgroundColor: colors.danger + '20' },
                (pressed || isDeleting) && { opacity: 0.7, transform: [{ scale: 0.92 }] },
              ]}
              onPress={handleDeleteWithConfirm}
              disabled={isSaving || isDeleting}
              hitSlop={6}
            >
              {isDeleting ? (
                <ActivityIndicator size="small" color={colors.danger} />
              ) : (
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              )}
            </Pressable>
          ) : null}

          {/* PLAY (Modo Palco com efeito pulsante) */}
          <TourSpot id="song_stage">
            <PulsingStageButton
              variant="button"
              size="small"
              onPress={handlePlayStage}
              color={colors.primary}
              iconName="mic"
              label={t('startStage') || 'Palco'}
              style={{ marginVertical: 0 }}
            />
          </TourSpot>
        </View>
      </View>

      {/* ========================================================
          CABEÇALHO COMPACTO DA MÚSICA (TÍTULO, ARTISTA, TAGS & DURAÇÃO)
         ======================================================== */}
      <TourSpot id="song_meta" style={[styles.headerTitleLayer, { backgroundColor: headerBg }]}>
        <View style={styles.headerTitleCenterContainer}>
          <View style={styles.headerInputsRow}>
            {/* Nome da Música */}
            <View
              style={[
                styles.headerInputBox,
                {
                  flex: 1.15,
                  backgroundColor: isTitleFocused
                    ? colors.primary + '18'
                    : isDark
                    ? 'rgba(255,255,255,0.05)'
                    : 'rgba(0,0,0,0.035)',
                  borderColor: isTitleFocused
                    ? colors.primary
                    : isDark
                    ? 'rgba(255,255,255,0.12)'
                    : 'rgba(0,0,0,0.08)',
                },
              ]}
            >
              <TextInput
                maxLength={200}
                style={[styles.headerTitleInlineInput, { color: colors.text }]}
                value={name}
                onChangeText={setName}
                onFocus={() => setIsTitleFocused(true)}
                onBlur={() => setIsTitleFocused(false)}
                placeholder={t('songNamePlaceholder') || 'Nome da Música'}
                placeholderTextColor={colors.textMuted}
                autoComplete="off"
                importantForAutofill="no"
                textAlign="center"
              />
            </View>

            {/* Artista / Banda */}
            <View
              style={[
                styles.headerInputBox,
                {
                  flex: 0.95,
                  backgroundColor: isBandFocused
                    ? colors.primary + '18'
                    : isDark
                    ? 'rgba(255,255,255,0.04)'
                    : 'rgba(0,0,0,0.025)',
                  borderColor: isBandFocused
                    ? colors.primary
                    : isDark
                    ? 'rgba(255,255,255,0.10)'
                    : 'rgba(0,0,0,0.07)',
                },
              ]}
            >
              <TextInput
                maxLength={200}
                style={[styles.headerBandInlineInput, { color: colors.primary }]}
                value={originalBand}
                onChangeText={setOriginalBand}
                onFocus={() => setIsBandFocused(true)}
                onBlur={() => setIsBandFocused(false)}
                placeholder={t('originalBandPlaceholder') || 'Artista / Banda'}
                placeholderTextColor={colors.textMuted}
                autoComplete="off"
                importantForAutofill="no"
                textAlign="center"
              />
            </View>
          </View>

          {/* Resumo de Duração e Tags no Cabeçalho */}
          {(tagsList.length > 0 || (duration && duration.trim().length > 0)) && (
            <View style={styles.headerTagsRowCentered}>
              {duration && duration.trim().length > 0 ? (
                <View style={[styles.headerTagChip, { backgroundColor: colors.primary + '18', flexDirection: 'row', alignItems: 'center', gap: 3.5 }]}>
                  <Ionicons name="time-outline" size={11} color={colors.primary} />
                  <Text style={[styles.headerTagText, { color: colors.primary }]}>{duration.trim()}</Text>
                </View>
              ) : null}
              {tagsList.map((tag, idx) => (
                <View key={idx} style={[styles.headerTagChip, { backgroundColor: detailsBg }]}>
                  <Text style={[styles.headerTagText, { color: colors.secondary }]}>{tag}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </TourSpot>

      {/* ========================================================
          BARRA DE 2 ABAS LADO A LADO (IGUAL AO EDITOR DE SETLIST COM SWIPE)
          Aba 1: Detalhes da Música | Aba 2: Editor (Cifra / Letra / Tab)
         ======================================================== */}
      <TourSpot
        id="song_main_tabs"
        style={[
          styles.songMainTabBarContainer,
          {
            backgroundColor: isDark ? '#0b101d' : '#f1f5f9',
            borderBottomColor: colors.border || (isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)'),
          },
        ]}
      >
        <Pressable
          onPress={() => handleMainTabChange('details')}
          style={[
            styles.songMainTabItem,
            activeMainTab === 'details' && [styles.songMainTabItemActive, { borderBottomColor: colors.primary }],
          ]}
        >
          <Ionicons
            name={activeMainTab === 'details' ? 'options' : 'options-outline'}
            size={16}
            color={activeMainTab === 'details' ? colors.primary : colors.textMuted}
          />
          <Text
            style={[
              styles.songMainTabLabel,
              {
                color: activeMainTab === 'details' ? colors.primary : colors.textMuted,
                fontWeight: activeMainTab === 'details' ? '900' : '700',
              },
            ]}
            numberOfLines={1}
          >
            {language === 'en' ? 'SONG DETAILS' : language === 'es' ? 'DETALLES' : 'DETALHES'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => handleMainTabChange('editor')}
          style={[
            styles.songMainTabItem,
            activeMainTab === 'editor' && [styles.songMainTabItemActive, { borderBottomColor: colors.primary }],
          ]}
        >
          <Ionicons
            name={activeMainTab === 'editor' ? 'create' : 'create-outline'}
            size={16}
            color={activeMainTab === 'editor' ? colors.primary : colors.textMuted}
          />
          <Text
            style={[
              styles.songMainTabLabel,
              {
                color: activeMainTab === 'editor' ? colors.primary : colors.textMuted,
                fontWeight: activeMainTab === 'editor' ? '900' : '700',
              },
            ]}
            numberOfLines={1}
          >
            {language === 'en' ? 'EDITOR' : language === 'es' ? 'EDITOR' : 'EDITOR'}
          </Text>
          {/* Indicador dos 3 pontinhos coloridos (Letra=Azul, Cifra=Verde, Tab=Roxo) */}
          <View style={styles.tabContentDotsRow}>
            <View
              style={[
                styles.tabContentDot,
                {
                  backgroundColor: lyrics && lyrics.trim() ? '#3b82f6' : isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)',
                },
              ]}
            />
            <View
              style={[
                styles.tabContentDot,
                {
                  backgroundColor: chords && chords.trim() ? '#10b981' : isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)',
                },
              ]}
            />
            <View
              style={[
                styles.tabContentDot,
                {
                  backgroundColor: tabs && tabs.trim() ? '#8b5cf6' : isDark ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.14)',
                },
              ]}
            />
          </View>
        </Pressable>
      </TourSpot>

      {/* ========================================================
          CONTEÚDO DESLIZÁVEL DAS ABAS (PUXAR PRO LADO PARA ALTERNAR)
         ======================================================== */}
      <Animated.View
        style={{
          flex: 1,
          opacity: tabOpacity,
          transform: [{ translateX: tabTranslateX }],
        }}
        {...tabSwipePanResponder.panHandlers}
      >
        {activeMainTab === 'details' ? (
          /* ABA 1: FORMULÁRIO COMPLETO DE DETALHES DA MÚSICA */
          <ScrollView
            style={{ flex: 1, backgroundColor: detailsBg }}
            contentContainerStyle={[
              styles.detailsTabScrollContent,
              { paddingBottom: keyboardHeight > 0 ? keyboardHeight + 64 : 64 },
            ]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={[styles.detailsCardPanel, { backgroundColor: editorBg }]}>
              {/* Nome da Música */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                  {language === 'en' ? 'SONG TITLE' : language === 'es' ? 'NOMBRE DE LA CANCIÓN' : 'NOME DA MÚSICA'}
                </Text>
                <TextInput
                  maxLength={200}
                  style={[
                    styles.spaciousInput,
                    {
                      backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)',
                      borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                      color: colors.inputText,
                    },
                  ]}
                  value={name}
                  onChangeText={setName}
                  placeholder={t('songNamePlaceholder') || 'Nome da Música'}
                  placeholderTextColor={colors.textMuted}
                  autoComplete="off"
                  importantForAutofill="no"
                />
              </View>

              {/* Artista / Banda Original */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                  {language === 'en' ? 'ORIGINAL ARTIST / BAND' : language === 'es' ? 'ARTISTA / BANDA ORIGINAL' : 'ARTISTA / BANDA ORIGINAL'}
                </Text>
                <TextInput
                  maxLength={200}
                  style={[
                    styles.spaciousInput,
                    {
                      backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)',
                      borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                      color: colors.inputText,
                    },
                  ]}
                  value={originalBand}
                  onChangeText={setOriginalBand}
                  placeholder={t('originalBandPlaceholder') || 'Artista / Banda'}
                  placeholderTextColor={colors.textMuted}
                  autoComplete="off"
                  importantForAutofill="no"
                />
              </View>

              {/* Estilo / Tags & Duração */}
              <View style={[styles.formRow, styles.formFieldGroup]}>
                <View style={{ flex: 1.25 }}>
                  <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                    {t('tagsLabel') || 'ESTILO / TAGS'}
                  </Text>
                  <TextInput
                    maxLength={300}
                    style={[
                      styles.spaciousInput,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)',
                        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                        color: colors.inputText,
                      },
                    ]}
                    value={style}
                    onChangeText={setStyle}
                    placeholder={t('tagsPlaceholder') || 'rock, 80s, acustico'}
                    placeholderTextColor={colors.textMuted}
                    autoComplete="off"
                    importantForAutofill="no"
                  />
                </View>

                <View style={{ flex: 0.75 }}>
                  <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                    {t('durationLabel') || 'DURAÇÃO'}
                  </Text>
                  <TextInput
                    maxLength={10}
                    style={[
                      styles.spaciousInput,
                      {
                        backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.035)',
                        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                        color: colors.inputText,
                        textAlign: 'center',
                      },
                    ]}
                    value={duration}
                    onChangeText={setDuration}
                    placeholder={t('durationPlaceholder') || '04:30'}
                    placeholderTextColor={colors.textMuted}
                    keyboardType="numbers-and-punctuation"
                    autoComplete="off"
                    importantForAutofill="no"
                  />
                </View>
              </View>

              {/* Visualização Padrão no Palco */}
              <View style={styles.formFieldGroup}>
                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                  {t('defaultViewLabel') || 'VISUALIZAÇÃO PADRÃO NO PALCO'}
                </Text>
                <View style={styles.pillSelectorRow}>
                  {[
                    { key: 'chords', label: t('chordsFormLabel') || 'Cifra', icon: 'musical-notes-outline' },
                    { key: 'lyrics', label: t('lyricsFormLabel') || 'Letra', icon: 'document-text-outline' },
                    { key: 'tabs', label: t('tabsFormLabel') || 'Tablatura', icon: 'list-outline' },
                  ].map((item) => {
                    const isSelected = defaultView === item.key;
                    return (
                      <Pressable
                        key={item.key}
                        style={({ pressed }) => [
                          styles.pillOptionBtn,
                          {
                            backgroundColor: isSelected
                              ? colors.primary
                              : isDark
                              ? 'rgba(255,255,255,0.05)'
                              : 'rgba(0,0,0,0.04)',
                            borderColor: isSelected
                              ? colors.primary
                              : isDark
                              ? 'rgba(255,255,255,0.1)'
                              : 'rgba(0,0,0,0.08)',
                            borderWidth: 1,
                          },
                          pressed && { opacity: 0.8 },
                        ]}
                        onPress={() => setDefaultView(item.key)}
                      >
                        <Ionicons
                          name={item.icon}
                          size={14}
                          color={isSelected ? '#ffffff' : colors.textMuted}
                        />
                        <Text
                          style={[
                            styles.pillOptionText,
                            { color: isSelected ? '#ffffff' : colors.textMuted, fontWeight: isSelected ? '900' : '700' },
                          ]}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {/* Velocidade do Autoscroll */}
              <View
                style={styles.formFieldGroup}
                onTouchStart={() => {
                  isTouchingSpeedScrollRef.current = true;
                }}
                onTouchEnd={() => {
                  isTouchingSpeedScrollRef.current = false;
                }}
                onTouchCancel={() => {
                  isTouchingSpeedScrollRef.current = false;
                }}
              >
                <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>
                  {t('defaultScrollSpeed') || 'ROLAGEM AUTOMÁTICA (AUTOSCROLL)'}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  nestedScrollEnabled={true}
                  contentContainerStyle={{ gap: 7, paddingVertical: 2 }}
                  onScrollBeginDrag={() => {
                    isTouchingSpeedScrollRef.current = true;
                  }}
                  onScrollEndDrag={() => {
                    isTouchingSpeedScrollRef.current = false;
                  }}
                  onMomentumScrollEnd={() => {
                    isTouchingSpeedScrollRef.current = false;
                  }}
                >
                  {[
                    { key: 'none', label: 'OFF' },
                    { key: '0.5', label: '0.5x' },
                    { key: '1.0', label: '1.0x' },
                    { key: '1.25', label: '1.25x' },
                    { key: '1.5', label: '1.5x' },
                    { key: '1.75', label: '1.75x' },
                    { key: '2.0', label: '2.0x' },
                  ].map((item) => {
                    const isSelected = scrollSpeed === item.key;
                    return (
                      <Pressable
                        key={item.key}
                        style={({ pressed }) => [
                          styles.speedOptionBtn,
                          {
                            backgroundColor: isSelected
                              ? colors.primary
                              : isDark
                              ? 'rgba(255,255,255,0.05)'
                              : 'rgba(0,0,0,0.04)',
                            borderColor: isSelected
                              ? colors.primary
                              : isDark
                              ? 'rgba(255,255,255,0.1)'
                              : 'rgba(0,0,0,0.08)',
                            borderWidth: 1,
                          },
                          pressed && { opacity: 0.8 },
                        ]}
                        onPress={() => setScrollSpeed(item.key)}
                      >
                        <Text
                          style={[
                            styles.speedOptionText,
                            { color: isSelected ? '#ffffff' : colors.textMuted, fontWeight: isSelected ? '900' : '700' },
                          ]}
                        >
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              {/* Links de Apoio */}
              <View style={styles.formFieldGroup}>
                <View style={styles.linksHeaderRow}>
                  <Text style={[styles.fieldLabel, { color: colors.textMuted, marginBottom: 0 }]}>
                    {t('supportLinks') || 'LINKS DE APOIO'}
                  </Text>
                  <Pressable
                    style={({ pressed }) => [
                      styles.smallLinkAddBtn,
                      { backgroundColor: colors.primary + '18' },
                      pressed && { opacity: 0.7 },
                    ]}
                    onPress={addLinkField}
                  >
                    <Ionicons name="add" size={14} color={colors.primary} />
                    <Text style={[styles.smallLinkAddText, { color: colors.primary }]}>
                      + {t('addLink') || 'Adicionar'}
                    </Text>
                  </Pressable>
                </View>

                {links.length === 0 ? (
                  <View style={{ paddingVertical: 8, paddingHorizontal: 4 }}>
                    <Text style={{ fontSize: 11.5, color: colors.textMuted, fontStyle: 'italic' }}>
                      {t('noSupportLinksMsg') || 'Nenhum link de apoio adicionado. Toque em + Adicionar acima.'}
                    </Text>
                  </View>
                ) : (
                  links.map((link, index) => (
                    <View
                      key={index}
                      style={[
                        styles.linkRowItem,
                        { backgroundColor: isDark ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.025)' },
                      ]}
                    >
                      <View style={styles.linkTypePills}>
                        {['youtube', 'spotify', 'cifras'].map((type) => {
                          const isTypeActive = link.type === type;
                          return (
                            <Pressable
                              key={type}
                              style={[
                                styles.linkTypePill,
                                {
                                  backgroundColor: isTypeActive
                                    ? type === 'youtube'
                                      ? '#ef4444'
                                      : type === 'spotify'
                                      ? '#1db954'
                                      : colors.primary
                                    : isDark
                                    ? 'rgba(255,255,255,0.06)'
                                    : 'rgba(0,0,0,0.05)',
                                },
                              ]}
                              onPress={() => updateLink(index, 'type', type)}
                            >
                              <Ionicons
                                name={
                                  type === 'youtube'
                                    ? 'logo-youtube'
                                    : type === 'spotify'
                                    ? 'musical-notes'
                                    : 'document-text-outline'
                                }
                                size={12}
                                color={isTypeActive ? '#ffffff' : colors.textMuted}
                              />
                            </Pressable>
                          );
                        })}
                      </View>

                      <TextInput
                        maxLength={500}
                        style={[
                          styles.linkUrlInput,
                          {
                            backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                            color: colors.inputText,
                          },
                        ]}
                        value={link.url}
                        onChangeText={(val) => updateLink(index, 'url', val)}
                        placeholder="https://..."
                        placeholderTextColor={colors.textMuted}
                        autoCapitalize="none"
                        autoComplete="off"
                        importantForAutofill="no"
                      />

                      <Pressable
                        style={({ pressed }) => [styles.linkDeleteBtn, pressed && { opacity: 0.6 }]}
                        onPress={() => removeLink(index)}
                      >
                        <Ionicons name="trash-outline" size={16} color={colors.danger} />
                      </Pressable>
                    </View>
                  ))
                )}
              </View>

              {/* Atalho para ir para a aba Editor */}
              <Pressable
                onPress={() => handleMainTabChange('editor')}
                style={({ pressed }) => [
                  styles.goToEditorTabBtn,
                  {
                    backgroundColor: colors.primary + '18',
                    borderColor: colors.primary + '45',
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Ionicons name="create-outline" size={16} color={colors.primary} />
                <Text style={{ fontSize: 13, fontWeight: '900', color: colors.primary }}>
                  {language === 'en'
                    ? 'Go to Song Editor'
                    : language === 'es'
                    ? 'Ir al Editor'
                    : 'Ir para o Editor'}
                </Text>
                <Ionicons name="arrow-forward" size={15} color={colors.primary} />
              </Pressable>
            </View>
          </ScrollView>
        ) : (
          /* ABA 2: EDITOR EM TELA CHEIA (CIFRA, LETRA, TABLATURA) */
          <View style={{ flex: 1, backgroundColor: editorBg }}>
            <TourSpot id="song_tabs" style={[styles.editorTabBarSticky, { backgroundColor: editorBg }]}>
              <View style={styles.editorTabBar}>
                {[
                  { key: 'chords', label: t('chordsFormLabel') || 'Cifra', icon: 'musical-notes-outline', dotColor: '#10b981', hasText: Boolean(chords && chords.trim()) },
                  { key: 'lyrics', label: t('lyricsFormLabel') || 'Letra', icon: 'document-text-outline', dotColor: '#3b82f6', hasText: Boolean(lyrics && lyrics.trim()) },
                  { key: 'tabs', label: t('tabsFormLabel') || 'Tablatura', icon: 'list-outline', dotColor: '#8b5cf6', hasText: Boolean(tabs && tabs.trim()) },
                ].map((tab) => {
                  const isActive = activeEditorTab === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      style={({ pressed }) => [
                        styles.editorTabButton,
                        {
                          backgroundColor: isActive
                            ? colors.primary
                            : isDark
                            ? 'rgba(255,255,255,0.06)'
                            : 'rgba(0,0,0,0.04)',
                        },
                        pressed && { opacity: 0.85 },
                      ]}
                      onPress={() => setActiveEditorTab(tab.key)}
                    >
                      <Ionicons
                        name={tab.icon}
                        size={14}
                        color={isActive ? '#ffffff' : colors.textMuted}
                      />
                      <Text
                        style={[
                          styles.editorTabButtonText,
                          { color: isActive ? '#ffffff' : colors.textMuted, fontWeight: isActive ? '900' : '700' },
                        ]}
                      >
                        {tab.label}
                      </Text>
                      {tab.hasText && (
                        <View
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: 3,
                            backgroundColor: isActive ? '#ffffff' : tab.dotColor,
                          }}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </TourSpot>

            <ScrollView
              ref={scrollViewRef}
              style={{ flex: 1 }}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                styles.editorContentWrapper,
                {
                  paddingBottom: keyboardHeight > 0 ? keyboardHeight + 80 : 80,
                },
              ]}
            >
              {activeEditorTab === 'chords' && (
                <TextInput
                  maxLength={50000}
                  style={[styles.fullTextArea, styles.monoFont, { color: colors.inputText }]}
                  value={chords}
                  onChangeText={setChords}
                  multiline
                  scrollEnabled={false}
                  placeholder={t('chordsPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                  importantForAutofill="no"
                  textAlignVertical="top"
                />
              )}

              {activeEditorTab === 'lyrics' && (
                <TextInput
                  maxLength={50000}
                  style={[styles.fullTextArea, { color: colors.inputText }]}
                  value={lyrics}
                  onChangeText={setLyrics}
                  multiline
                  scrollEnabled={false}
                  placeholder={t('lyricsPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                  importantForAutofill="no"
                  textAlignVertical="top"
                />
              )}

              {activeEditorTab === 'tabs' && (
                <TextInput
                  maxLength={50000}
                  style={[styles.fullTextArea, styles.monoFont, { color: colors.inputText }]}
                  value={tabs}
                  onChangeText={setTabs}
                  multiline
                  scrollEnabled={false}
                  placeholder={t('tabsPlaceholder')}
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="none"
                  autoComplete="off"
                  spellCheck={false}
                  importantForAutofill="no"
                  textAlignVertical="top"
                />
              )}
            </ScrollView>
          </View>
        )}
      </Animated.View>

      <ContextualHelpModal
        visible={showSongHelp}
        topic="songEditor"
        onClose={() => setShowSongHelp(false)}
      />
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // ===== LAYER 1: HEADER =====
  fixedHeaderBar: {
    paddingTop: Platform.OS === 'android' ? (StatusBar.currentHeight || 24) + 8 : (Platform.OS === 'ios' ? 52 : 10),
    paddingHorizontal: 16,
    paddingBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 20,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
  },
  headerTitleLayer: {
    paddingHorizontal: 16,
    paddingTop: 2,
    paddingBottom: 10,
  },
  circleActionBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerActionsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitleCenterContainer: {
    marginTop: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerInputsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    paddingHorizontal: 4,
  },
  headerInputBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  headerTitleInlineInput: {
    fontSize: 15.5,
    fontWeight: '800',
    letterSpacing: -0.2,
    paddingVertical: 0,
    paddingHorizontal: 0,
    margin: 0,
    textAlign: 'center',
    width: '100%',
  },
  headerBandInlineInput: {
    fontSize: 13.5,
    fontWeight: '700',
    paddingVertical: 0,
    paddingHorizontal: 0,
    margin: 0,
    textAlign: 'center',
    width: '100%',
  },
  headerTagsRowCentered: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 6,
  },
  headerTagChip: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 8,
  },
  headerTagText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.3,
  },

  // ===== 2-TAB BAR (DETALHES | EDITOR) =====
  songMainTabBarContainer: {
    flexDirection: 'row',
    height: 46,
    borderBottomWidth: 1,
    zIndex: 9,
  },
  songMainTabItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 46,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
    paddingHorizontal: 8,
  },
  songMainTabItemActive: {
    borderBottomWidth: 3,
  },
  songMainTabLabel: {
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  tabContentDotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3.5,
    marginLeft: 2,
  },
  tabContentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  // ===== ABA 1: DETALHES DA MÚSICA =====
  detailsTabScrollContent: {
    paddingHorizontal: 12,
    paddingTop: 12,
  },
  detailsCardPanel: {
    borderRadius: 18,
    padding: 16,
  },
  formFieldGroup: {
    marginBottom: 14,
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  fieldLabel: {
    fontSize: 10.5,
    fontWeight: '900',
    letterSpacing: 0.8,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  spaciousInput: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    fontSize: 13.5,
    fontWeight: '700',
  },
  pillSelectorRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pillOptionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 11,
  },
  pillOptionText: {
    fontSize: 12,
  },
  speedOptionBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    minWidth: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  speedOptionText: {
    fontSize: 12,
  },
  linksHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  smallLinkAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  smallLinkAddText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  linkRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 7,
    borderRadius: 11,
    marginBottom: 7,
  },
  linkTypePills: {
    flexDirection: 'row',
    gap: 4,
  },
  linkTypePill: {
    width: 28,
    height: 28,
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  linkUrlInput: {
    flex: 1,
    fontSize: 12.5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  linkDeleteBtn: {
    padding: 5,
  },
  goToEditorTabBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 4,
  },

  // ===== ABA 2: EDITOR =====
  editorTabBarSticky: {
    zIndex: 15,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(150, 150, 150, 0.25)',
  },
  editorTabBar: {
    flexDirection: 'row',
    gap: 8,
  },
  editorTabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: 12,
  },
  editorTabButtonText: {
    fontSize: 12.5,
  },
  editorContentWrapper: {
    flexGrow: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  fullTextArea: {
    fontSize: 14.5,
    lineHeight: 23,
    fontWeight: '500',
    minHeight: 380,
    padding: 0,
  },
  monoFont: {
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
    fontSize: 13.5,
    lineHeight: 21,
  },
});
