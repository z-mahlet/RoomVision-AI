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
import { LinearGradient } from 'expo-linear-gradient';
import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppViewport, SectionHeading } from '@/components/RoomVisionComponents';
import { useDesignLibrary } from '@/contexts/DesignLibraryContext';
import { useColors } from '@/hooks/useColors';
import { readableLabel } from '@/constants/designOptions';

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { designs, isLoading, storageError } = useDesignLibrary();
  const topInset =
    Platform.OS === 'web' ? Math.max(insets.top, 67) + 16 : insets.top + 12;
  const bottomInset =
    Platform.OS === 'web' ? 104 : Math.max(insets.bottom, 16) + 92;

  return (
    <AppViewport>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: topInset, paddingBottom: bottomInset },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <View style={styles.brand}>
            <View style={[styles.brandMark, { backgroundColor: colors.primary }]}>
              <Feather name="home" size={17} color={colors.primaryForeground} />
            </View>
            <View>
              <Text style={[styles.brandName, { color: colors.foreground }]}>
                RoomVision
              </Text>
              <Text style={[styles.brandCaption, { color: colors.mutedForeground }]}>
                AI interior designer
              </Text>
            </View>
          </View>
          <Pressable
            accessibilityLabel="Open my designs"
            accessibilityRole="button"
            onPress={() => router.push('/designs')}
            style={({ pressed }) => [
              styles.headerButton,
              { backgroundColor: colors.card, opacity: pressed ? 0.72 : 1 },
            ]}
            testID="open-designs"
          >
            <Feather name="grid" size={18} color={colors.foreground} />
          </Pressable>
        </View>

        <View style={styles.intro}>
          <Text style={[styles.eyebrow, { color: colors.accent }]}>
            YOUR ROOM, REIMAGINED
          </Text>
          <Text style={[styles.headline, { color: colors.foreground }]}>
            See your space in a new light.
          </Text>
          <Text style={[styles.subheadline, { color: colors.mutedForeground }]}>
            Start with the room you have. Explore what it could become.
          </Text>
        </View>

        <Pressable
          accessibilityLabel="Start designing your room"
          accessibilityRole="button"
          onPress={() => router.push('/create')}
          style={({ pressed }) => [styles.hero, { opacity: pressed ? 0.92 : 1 }]}
          testID="start-designing"
        >
          <Image
            source={require('../../assets/images/inspiration-living.png')}
            contentFit="cover"
            transition={250}
            style={StyleSheet.absoluteFill}
          />
          <LinearGradient
            colors={[colors.heroOverlayStart, colors.heroOverlayEnd]}
            locations={[0.15, 1]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroTop}>
            <View style={[styles.heroTag, { backgroundColor: colors.heroTag }]}>
              <Feather name="aperture" size={13} color={colors.heroForeground} />
              <Text style={[styles.heroTagText, { color: colors.heroForeground }]}>
                A LITTLE ROOM TO IMAGINE
              </Text>
            </View>
          </View>
          <View style={styles.heroBottom}>
            <Text style={[styles.heroTitle, { color: colors.heroForeground }]}>
              Design the room you’re in.
            </Text>
            <Text style={[styles.heroCaption, { color: colors.heroCaption }]}>
              Your photo in. A fresh perspective out.
            </Text>
            <View style={[styles.heroAction, { backgroundColor: colors.card }]}>
              <Text style={[styles.heroActionText, { color: colors.foreground }]}>
                Start a redesign
              </Text>
              <Feather name="arrow-up-right" size={17} color={colors.foreground} />
            </View>
          </View>
        </Pressable>

        <View style={styles.privacyRow}>
          <Feather name="lock" size={14} color={colors.mutedForeground} />
          <Text style={[styles.privacyText, { color: colors.mutedForeground }]}>
            Your designs are saved on this device.
          </Text>
        </View>

        <View style={styles.section}>
          <SectionHeading title="Find your direction" />
          <View style={styles.inspirationRow}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/create')}
              style={({ pressed }) => [
                styles.inspirationCard,
                { opacity: pressed ? 0.82 : 1 },
              ]}
              testID="inspiration-living-room"
            >
              <Image
                source={require('../../assets/images/inspiration-living.png')}
                contentFit="cover"
                style={styles.inspirationImage}
              />
              <Text style={[styles.inspirationTitle, { color: colors.foreground }]}>
                Warm modern
              </Text>
              <Text style={[styles.inspirationCaption, { color: colors.mutedForeground }]}>
                A calmer kind of cozy
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/create')}
              style={({ pressed }) => [
                styles.inspirationCard,
                { opacity: pressed ? 0.82 : 1 },
              ]}
              testID="inspiration-bedroom"
            >
              <Image
                source={require('../../assets/images/inspiration-bedroom.png')}
                contentFit="cover"
                style={styles.inspirationImage}
              />
              <Text style={[styles.inspirationTitle, { color: colors.foreground }]}>
                Soft Scandinavian
              </Text>
              <Text style={[styles.inspirationCaption, { color: colors.mutedForeground }]}>
                Natural light, easy living
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.section}>
          <SectionHeading
            title="Your recent designs"
            action={designs.length > 0 ? 'See all' : undefined}
            onAction={designs.length > 0 ? () => router.push('/designs') : undefined}
          />
          {storageError ? (
            <Text style={[styles.emptyText, { color: colors.destructive }]}>
              {storageError}
            </Text>
          ) : null}
          {isLoading ? (
            <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
              Loading your saved designs…
            </Text>
          ) : designs.length > 0 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.recentRow}
            >
              {designs.slice(0, 4).map((design) => (
                <Pressable
                  accessibilityRole="button"
                  key={design.id}
                  onPress={() =>
                    router.push({
                      pathname: '/result/[id]',
                      params: { id: design.id },
                    })
                  }
                  style={styles.recentCard}
                  testID={`recent-design-${design.id}`}
                >
                  <Image
                    source={{ uri: design.redesignUri }}
                    contentFit="cover"
                    style={styles.recentImage}
                  />
                  <Text style={[styles.recentTitle, { color: colors.foreground }]}>
                    {readableLabel(design.roomType)}
                  </Text>
                  <Text style={[styles.recentCaption, { color: colors.mutedForeground }]}>
                    {readableLabel(design.style)}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          ) : !isLoading ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View style={[styles.emptyIcon, { backgroundColor: colors.softSage }]}>
                <Feather name="image" size={18} color={colors.primary} />
              </View>
              <View style={styles.emptyCopy}>
                <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
                  Your first design is one photo away.
                </Text>
                <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
                  Choose a room and a style to get started.
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </AppViewport>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 22,
    gap: 20,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 17,
    letterSpacing: -0.4,
  },
  brandCaption: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    marginTop: 1,
  },
  headerButton: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  intro: {
    gap: 8,
  },
  eyebrow: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 1.5,
  },
  headline: {
    maxWidth: 345,
    fontFamily: 'Inter_700Bold',
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -1.1,
  },
  subheadline: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 21,
    maxWidth: 340,
  },
  hero: {
    height: 310,
    overflow: 'hidden',
    borderRadius: 26,
    justifyContent: 'space-between',
  },
  heroTop: {
    padding: 17,
  },
  heroTag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 20,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  heroTagText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 9,
    letterSpacing: 0.8,
  },
  heroBottom: {
    padding: 20,
    gap: 7,
  },
  heroTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    letterSpacing: -0.8,
  },
  heroCaption: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
  heroAction: {
    marginTop: 7,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 15,
    paddingHorizontal: 15,
    paddingVertical: 11,
  },
  heroActionText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: -10,
  },
  privacyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
  },
  section: {
    gap: 2,
  },
  inspirationRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inspirationCard: {
    flex: 1,
  },
  inspirationImage: {
    width: '100%',
    height: 118,
    borderRadius: 17,
    marginBottom: 10,
  },
  inspirationTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  inspirationCaption: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    marginTop: 3,
  },
  emptyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    borderWidth: 1,
    padding: 15,
    gap: 12,
  },
  emptyIcon: {
    width: 38,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCopy: {
    flex: 1,
    gap: 4,
  },
  emptyTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    lineHeight: 18,
  },
  recentRow: {
    gap: 13,
  },
  recentCard: {
    width: 130,
  },
  recentImage: {
    width: 130,
    height: 102,
    borderRadius: 15,
    marginBottom: 8,
  },
  recentTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  recentCaption: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    marginTop: 3,
  },
});
