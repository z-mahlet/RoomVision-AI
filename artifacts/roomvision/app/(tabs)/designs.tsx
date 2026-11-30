import React from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppViewport, PrimaryButton } from '@/components/RoomVisionComponents';
import { useDesignLibrary } from '@/contexts/DesignLibraryContext';
import { useColors } from '@/hooks/useColors';
import { readableLabel } from '@/constants/designOptions';

export default function DesignsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { designs, isLoading, storageError } = useDesignLibrary();
  const topInset =
    Platform.OS === 'web' ? Math.max(insets.top, 67) + 20 : insets.top + 18;

  return (
    <AppViewport>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: topInset,
            paddingBottom: Platform.OS === 'web' ? 104 : insets.bottom + 96,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={[styles.eyebrow, { color: colors.accent }]}>YOUR IDEAS</Text>
            <Text style={[styles.title, { color: colors.foreground }]}>
              My designs
            </Text>
          </View>
          <Pressable
            accessibilityLabel="Start a new design"
            accessibilityRole="button"
            onPress={() => router.push('/create')}
            style={({ pressed }) => [
              styles.addButton,
              { backgroundColor: colors.primary, opacity: pressed ? 0.82 : 1 },
            ]}
            testID="new-design"
          >
            <Feather name="plus" size={20} color={colors.primaryForeground} />
          </Pressable>
        </View>

        {storageError ? (
          <Text style={[styles.error, { color: colors.destructive }]}>
            {storageError}
          </Text>
        ) : null}

        {isLoading ? (
          <Text style={[styles.emptyCaption, { color: colors.mutedForeground }]}>
            Loading your designs…
          </Text>
        ) : designs.length > 0 ? (
          <View style={styles.grid}>
            {designs.map((design) => (
              <Pressable
                accessibilityRole="button"
                key={design.id}
                onPress={() =>
                  router.push({ pathname: '/result/[id]', params: { id: design.id } })
                }
                style={({ pressed }) => [
                  styles.designCard,
                  { backgroundColor: colors.card, opacity: pressed ? 0.86 : 1 },
                ]}
                testID={`design-card-${design.id}`}
              >
                <Image
                  source={{ uri: design.redesignUri }}
                  contentFit="cover"
                  style={styles.designImage}
                />
                <View style={styles.designMeta}>
                  <Text style={[styles.designTitle, { color: colors.foreground }]}>
                    {readableLabel(design.roomType)}
                  </Text>
                  <Text style={[styles.designCaption, { color: colors.mutedForeground }]}>
                    {readableLabel(design.style)} ·{' '}
                    {new Date(design.createdAt).toLocaleDateString()}
                  </Text>
                </View>
              </Pressable>
            ))}
          </View>
        ) : !isLoading ? (
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.softSage }]}>
              <Feather name="image" size={24} color={colors.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              A gallery of possibilities.
            </Text>
            <Text style={[styles.emptyCaption, { color: colors.mutedForeground }]}>
              When you create a room redesign, it will be saved here on this device.
            </Text>
            <View style={styles.emptyButton}>
              <PrimaryButton
                label="Create a design"
                icon="arrow-right"
                onPress={() => router.push('/create')}
                testID="empty-create-design"
              />
            </View>
          </View>
        ) : null}
      </ScrollView>
    </AppViewport>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 22,
    gap: 22,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  eyebrow: {
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1.3,
    fontSize: 10,
    marginBottom: 5,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 29,
    letterSpacing: -0.8,
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 13,
  },
  designCard: {
    width: '48%',
    borderRadius: 18,
    padding: 8,
    marginBottom: 2,
  },
  designImage: {
    width: '100%',
    height: 152,
    borderRadius: 13,
  },
  designMeta: {
    paddingHorizontal: 4,
    paddingTop: 10,
    paddingBottom: 5,
    gap: 4,
  },
  designTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  designCaption: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
  },
  empty: {
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 80,
  },
  emptyIcon: {
    width: 58,
    height: 58,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 17,
  },
  emptyTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  emptyCaption: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 8,
    maxWidth: 290,
  },
  emptyButton: {
    width: '100%',
    maxWidth: 280,
    marginTop: 24,
  },
  error: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
  },
});
