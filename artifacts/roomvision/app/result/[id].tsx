import React, { useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppViewport, PrimaryButton } from '@/components/RoomVisionComponents';
import { useDesignLibrary } from '@/contexts/DesignLibraryContext';
import { readableLabel } from '@/constants/designOptions';
import { useColors } from '@/hooks/useColors';

type ViewMode = 'redesign' | 'original';

export default function ResultScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { designs } = useDesignLibrary();
  const design = useMemo(() => designs.find((item) => item.id === id), [designs, id]);
  const [viewMode, setViewMode] = useState<ViewMode>('redesign');
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sharing, setSharing] = useState(false);
  const topInset =
    Platform.OS === 'web' ? Math.max(insets.top, 67) + 12 : insets.top + 8;

  async function saveToPhotos() {
    if (!design || saving) return;
    setSaving(true);
    setNotice(null);
    try {
      const permission = await MediaLibrary.requestPermissionsAsync(true);
      if (!permission.granted) {
        if (!permission.canAskAgain && Platform.OS !== 'web') {
          setNotice('Photo access is off. Allow it in settings to save this image.');
        } else {
          setNotice('Allow photo access to save this redesign to your library.');
        }
        return;
      }
      await MediaLibrary.Asset.create(design.redesignUri);
      setNotice('Saved to your photo library.');
    } catch {
      setNotice('Could not save the image. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function shareDesign() {
    if (!design || sharing) return;
    setSharing(true);
    setNotice(null);
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(design.redesignUri, {
          mimeType: design.outputMimeType,
          dialogTitle: 'Share your RoomVision design',
        });
      } else {
        await Share.share({
          message: 'A room idea I created with RoomVision.',
          url: design.redesignUri,
        });
      }
    } catch {
      setNotice('Sharing was cancelled or unavailable. Your design is still saved here.');
    } finally {
      setSharing(false);
    }
  }

  if (!design) {
    return (
      <AppViewport>
        <View style={[styles.missing, { paddingTop: topInset }]}>
          <View style={[styles.topBar, { paddingHorizontal: 20 }]}>
            <Pressable
              accessibilityLabel="Go back"
              accessibilityRole="button"
              onPress={() => router.back()}
              style={[styles.backButton, { backgroundColor: colors.card }]}
              testID="result-back-missing"
            >
              <Feather name="arrow-left" size={19} color={colors.foreground} />
            </Pressable>
          </View>
          <View style={styles.missingCopy}>
            <Text style={[styles.title, { color: colors.foreground }]}>
              This design isn’t on this device.
            </Text>
            <Text style={[styles.caption, { color: colors.mutedForeground }]}>
              Saved images stay in the RoomVision app on the device where they were created.
            </Text>
          </View>
        </View>
      </AppViewport>
    );
  }

  const selectedUri =
    viewMode === 'redesign' ? design.redesignUri : design.originalUri;

  return (
    <AppViewport>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: topInset,
            paddingBottom: Platform.OS === 'web' ? 40 : insets.bottom + 30,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <Pressable
            accessibilityLabel="Go back"
            accessibilityRole="button"
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.backButton,
              { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
            ]}
            testID="result-back"
          >
            <Feather name="arrow-left" size={19} color={colors.foreground} />
          </Pressable>
          <View style={styles.resultEyebrow}>
            <Feather name="star" size={14} color={colors.accent} />
            <Text style={[styles.eyebrow, { color: colors.accent }]}>
              YOUR ROOM, REIMAGINED
            </Text>
          </View>
          <View style={{ width: 42 }} />
        </View>

        <View style={styles.heading}>
          <Text style={[styles.title, { color: colors.foreground }]}>
            A new point of view.
          </Text>
          <Text style={[styles.caption, { color: colors.mutedForeground }]}>
            {readableLabel(design.style)} · {readableLabel(design.roomType)}
          </Text>
        </View>

        <View
          style={[
            styles.compareControl,
            { backgroundColor: colors.secondary, borderColor: colors.border },
          ]}
        >
          {(['redesign', 'original'] as const).map((value) => {
            const selected = viewMode === value;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected }}
                key={value}
                onPress={() => setViewMode(value)}
                style={[
                  styles.compareOption,
                  { backgroundColor: selected ? colors.card : 'transparent' },
                ]}
                testID={`compare-${value}`}
              >
                <Text
                  style={[
                    styles.compareLabel,
                    { color: selected ? colors.foreground : colors.mutedForeground },
                  ]}
                >
                  {value === 'redesign' ? 'Redesigned' : 'Original'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.imageFrame}>
          <Image source={{ uri: selectedUri }} contentFit="cover" style={styles.resultImage} />
          <View style={[styles.imageLabel, { backgroundColor: colors.card }]}>
            <Text style={[styles.imageLabelText, { color: colors.foreground }]}>
              {viewMode === 'redesign' ? 'AI redesign' : 'Your original photo'}
            </Text>
          </View>
        </View>

        <View style={styles.comparisonHint}>
          <Feather name="repeat" size={15} color={colors.primary} />
          <Text style={[styles.hintText, { color: colors.mutedForeground }]}>
            Switch between the original photo and your new design.
          </Text>
        </View>

        {notice ? (
          <View
            accessibilityRole="alert"
            style={[styles.notice, { backgroundColor: colors.secondary }]}
          >
            <Text style={[styles.noticeText, { color: colors.secondaryForeground }]}>
              {notice}
            </Text>
            {notice.startsWith('Photo access is off') && Platform.OS !== 'web' ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => void Linking.openSettings().catch(() => undefined)}
                testID="open-photo-settings"
              >
                <Text style={[styles.settingsLink, { color: colors.primary }]}>
                  Open settings
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}

        <View style={styles.actions}>
          <View style={styles.actionCell}>
            <PrimaryButton
              label={saving ? 'Saving…' : 'Save to Photos'}
              icon="download"
              loading={saving}
              onPress={() => void saveToPhotos()}
              testID="save-to-photos"
            />
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={sharing}
            onPress={() => void shareDesign()}
            style={({ pressed }) => [
              styles.shareButton,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                opacity: sharing ? 0.5 : pressed ? 0.72 : 1,
              },
            ]}
            testID="share-design"
          >
            <Feather name="share-2" size={18} color={colors.foreground} />
            <Text style={[styles.shareLabel, { color: colors.foreground }]}>
              {sharing ? 'Sharing…' : 'Share'}
            </Text>
          </Pressable>
        </View>

        <View style={[styles.disclaimer, { borderColor: colors.border }]}>
          <Feather name="info" size={15} color={colors.mutedForeground} />
          <Text style={[styles.disclaimerText, { color: colors.mutedForeground }]}>
            AI-generated concept. Room details may shift, and budget guidance is not a price quote.
          </Text>
        </View>
      </ScrollView>
    </AppViewport>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    gap: 17,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  resultEyebrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  eyebrow: {
    fontFamily: 'Inter_700Bold',
    fontSize: 9,
    letterSpacing: 1.15,
  },
  heading: {
    gap: 5,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.8,
  },
  caption: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 20,
  },
  compareControl: {
    flexDirection: 'row',
    borderRadius: 15,
    borderWidth: 1,
    padding: 4,
  },
  compareOption: {
    flex: 1,
    minHeight: 39,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compareLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  imageFrame: {
    height: 390,
    borderRadius: 24,
    overflow: 'hidden',
  },
  resultImage: {
    width: '100%',
    height: '100%',
  },
  imageLabel: {
    position: 'absolute',
    left: 12,
    top: 12,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 12,
  },
  imageLabelText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
  },
  comparisonHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: -5,
  },
  hintText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 2,
  },
  actionCell: {
    flex: 1,
  },
  shareButton: {
    minHeight: 56,
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 17,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  shareLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  notice: {
    borderRadius: 15,
    padding: 13,
    gap: 8,
  },
  noticeText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    lineHeight: 18,
  },
  settingsLink: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  disclaimer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderTopWidth: 1,
    paddingTop: 13,
    gap: 8,
  },
  disclaimerText: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 17,
  },
  missing: {
    flex: 1,
  },
  missingCopy: {
    padding: 24,
    gap: 8,
    marginTop: 30,
  },
});
