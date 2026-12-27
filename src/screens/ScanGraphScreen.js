/**
 * screens/ScanGraphScreen.js
 * Photo / Screenshot → Editable Edge-List (A-B:5) Scanner using user's Gemini API key (BYOK).
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from '@react-navigation/native';

import GraphCanvas from '../components/GraphCanvas';
import { getGeminiApiKey } from '../db/settingsRepository';
import { extractGraphFromImage } from '../utils/graphVision';
import { parseEdgeList } from '../graph/parser';
import { validateGraph } from '../graph/validate';
import useGraphStore from '../store/graphStore';
import useTheme from '../theme/useTheme';
import { MONO_FONT } from '../theme/tokens';
import {
  Badge,
  Banner,
  Button,
  Card,
  EmptyState,
  SectionHeader,
} from '../components/ui/Primitives';

export default function ScanGraphScreen({ navigation }) {
  const db = useSQLiteContext();
  const storeLoad = useGraphStore((s) => s.loadGraph);
  const { colors, radius, typography } = useTheme();

  const [apiKey, setApiKey] = useState('');
  const [image, setImage] = useState(null); // { uri, base64, mimeType }
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [edgeText, setEdgeText] = useState('');
  const previewCanvasRef = useRef(null);

  useFocusEffect(
    useCallback(() => {
      getGeminiApiKey(db)
        .then((key) => setApiKey(key))
        .catch(() => {});
    }, [db])
  );

  const liveParse = useMemo(() => {
    if (!edgeText.trim()) return null;
    const parsed = parseEdgeList(edgeText);
    if (!parsed.success) return { ok: false, errors: parsed.errors };
    const validated = validateGraph(parsed.graph);
    if (!validated.valid) return { ok: false, errors: validated.errors };
    return { ok: true, graph: parsed.graph, warnings: validated.warnings };
  }, [edgeText]);

  // Sync live visual preview whenever the edited edge-list parses cleanly
  useEffect(() => {
    if (!liveParse?.ok) return undefined;
    const timer = setTimeout(() => {
      previewCanvasRef.current?.setGraph(liveParse.graph);
    }, 220);
    return () => clearTimeout(timer);
  }, [liveParse]);

  async function pickFromGallery() {
    setScanError('');
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission requise', 'Autorisez l’accès à la galerie pour choisir une image.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.75,
      base64: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      setImage({
        uri: asset.uri,
        base64: asset.base64,
        mimeType: asset.mimeType || 'image/jpeg',
      });
      setEdgeText('');
    }
  }

  async function takePhoto() {
    setScanError('');
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission requise', 'Autorisez l’accès à la caméra pour photographier un graphe.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      quality: 0.75,
      base64: true,
    });
    if (!result.canceled && result.assets?.[0]) {
      const asset = result.assets[0];
      setImage({
        uri: asset.uri,
        base64: asset.base64,
        mimeType: asset.mimeType || 'image/jpeg',
      });
      setEdgeText('');
    }
  }

  async function handleAnalyze() {
    if (!image?.base64) return;
    setScanError('');
    setScanning(true);
    try {
      const res = await extractGraphFromImage({
        apiKey,
        base64: image.base64,
        mimeType: image.mimeType,
      });
      if (!res.ok) {
        setScanError(res.error);
      } else {
        setEdgeText(res.edgeList);
      }
    } finally {
      setScanning(false);
    }
  }

  function handleImport() {
    if (!liveParse?.ok) return;
    storeLoad(liveParse.graph, 'Graphe scanné', null);
    navigation.navigate('Éditeur');
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: colors.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.flex}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={[typography.h1, { color: colors.text }]}>Scanner un graphe</Text>
          <Badge label="Gemini Vision" tone="cyan" />
        </View>
        <Text style={[typography.body, { color: colors.textSecondary, marginTop: 4 }]}>
          Photographiez un schéma sur papier ou choisissez une capture d’écran pour le convertir automatiquement en liste d’arêtes modifiable.
        </Text>

        {!apiKey ? (
          <Card style={{ marginTop: 14 }}>
            <Banner
              tone="warning"
              title="Clé API Gemini requise"
              message="Ajoutez votre clé gratuite Google AI Studio dans Paramètres pour activer le scan d'image."
            />
            <Button
              label="Configurer ma clé dans Paramètres"
              icon="settings-outline"
              variant="secondary"
              onPress={() => navigation.navigate('Paramètres')}
              style={{ marginTop: 12 }}
            />
          </Card>
        ) : null}

        {/* Source Picker Card */}
        <Card style={{ marginTop: 14 }}>
          <View style={styles.pickerRow}>
            <Button
              label="Caméra"
              icon="camera-outline"
              size="lg"
              onPress={takePhoto}
              style={{ flex: 1 }}
            />
            <Button
              label="Galerie"
              icon="images-outline"
              variant="secondary"
              size="lg"
              onPress={pickFromGallery}
              style={{ flex: 1 }}
            />
          </View>
          <Text style={[typography.caption, { color: colors.textMuted, marginTop: 8 }]}>
            Astuce : recadrez l’image au plus près du graphe pour une reconnaissance optimale.
          </Text>
        </Card>

        {/* Preview & Analyze */}
        {image ? (
          <>
            <SectionHeader title="Aperçu de l'image" />
            <Card padded={false} style={{ overflow: 'hidden' }}>
              <Image
                source={{ uri: image.uri }}
                style={[styles.preview, { backgroundColor: colors.surfaceSubtle }]}
                resizeMode="contain"
              />
              <View style={styles.previewFooter}>
                <Button
                  label={scanning ? 'Analyse en cours…' : 'Analyser l’image'}
                  icon="sparkles-outline"
                  size="lg"
                  loading={scanning}
                  disabled={!apiKey || scanning}
                  onPress={handleAnalyze}
                />
              </View>
            </Card>
          </>
        ) : (
          <EmptyState
            icon="scan-outline"
            title="Aucune image sélectionnée"
            hint="Prenez une photo de votre feuille ou sélectionnez une capture d’écran ci-dessus."
          />
        )}

        {scanError ? (
          <Banner
            tone="danger"
            title="Analyse impossible"
            message={scanError}
            style={{ marginTop: 12 }}
          />
        ) : null}

        {/* Editable Review & Import */}
        {edgeText !== '' ? (
          <>
            <SectionHeader
              title="Vérifier & corriger le texte"
              right={
                liveParse?.ok ? (
                  <Badge
                    label={`${liveParse.graph.vertices.length} sommets · ${liveParse.graph.edges.length} arêtes`}
                    tone="success"
                  />
                ) : (
                  <Badge label="À corriger" tone="danger" />
                )
              }
            />
            <Card>
              <Text style={[typography.caption, { color: colors.textMuted, marginBottom: 8 }]}>
                Si un poids ou une flèche a été mal lu, modifiez directement le texte avant d’importer :
              </Text>
              <TextInput
                style={[
                  styles.textArea,
                  {
                    backgroundColor: colors.surfaceSubtle,
                    borderColor: liveParse?.ok ? colors.successBorder : colors.dangerBorder,
                    color: colors.text,
                    borderRadius: radius.md,
                  },
                ]}
                multiline
                value={edgeText}
                onChangeText={setEdgeText}
                autoCapitalize="none"
                autoCorrect={false}
              />

              {liveParse?.ok ? (
                <>
                  <View style={styles.badgeRow}>
                    <Badge
                      label={liveParse.graph.directed ? 'Orienté' : 'Non orienté'}
                      tone={liveParse.graph.directed ? 'indigo' : 'neutral'}
                    />
                    <Badge
                      label={liveParse.graph.weighted ? 'Valué' : 'Non valué'}
                      tone={liveParse.graph.weighted ? 'cyan' : 'neutral'}
                    />
                  </View>

                  <Text style={[styles.livePreviewLabel, { color: colors.textSecondary }]}>
                    Aperçu en direct (se met à jour pendant la modification)
                  </Text>
                  <View
                    style={[
                      styles.liveCanvasWrap,
                      { borderColor: colors.border, borderRadius: radius.md },
                    ]}
                  >
                    <GraphCanvas ref={previewCanvasRef} />
                  </View>
                </>
              ) : liveParse?.errors ? (
                <Banner
                  tone="danger"
                  message={liveParse.errors.join('\n')}
                  style={{ marginTop: 10 }}
                />
              ) : null}

              <Button
                label="Importer dans l'éditeur"
                icon="checkmark-circle-outline"
                size="lg"
                disabled={!liveParse?.ok}
                onPress={handleImport}
                style={{ marginTop: 14 }}
              />
            </Card>
          </>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pickerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  preview: {
    width: '100%',
    height: 230,
  },
  previewFooter: {
    padding: 12,
  },
  textArea: {
    borderWidth: 1,
    padding: 12,
    minHeight: 140,
    textAlignVertical: 'top',
    fontSize: 13,
    fontFamily: MONO_FONT,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
  },
  livePreviewLabel: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 6,
  },
  liveCanvasWrap: {
    height: 230,
    borderWidth: 1,
    overflow: 'hidden',
  },
});
