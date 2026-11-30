import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardTypeOptions,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Image } from 'expo-image';
import { Feather } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useGenerateRoomDesign } from '@workspace/api-client-react';
import type {
  RoomDesignRequest,
  RoomDesignRequestRoomType,
  RoomDesignRequestStyle,
  RoomDesignRequestTransformationMode,
} from '@workspace/api-client-react';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';
import { AppViewport, PrimaryButton, QuietNotice } from '@/components/RoomVisionComponents';
import {
  currencyOptions,
  modeOptions,
  readableLabel,
  roomOptions,
  styleOptions,
} from '@/constants/designOptions';
import { useDesignLibrary, type RoomDesign } from '@/contexts/DesignLibraryContext';
import { persistDesignFiles, removeDesignFiles } from '@/lib/designFiles';
import { useColors } from '@/hooks/useColors';

const MAX_BASE64_LENGTH = 10_000_000;

function createDesignId(): string {
  return `${Date.now().toString()}-${Math.random().toString(36).slice(2, 10)}`;
}

function normalizeMimeType(value: string | null | undefined) {
  if (value === 'image/png' || value === 'image/webp') return value;
  return 'image/jpeg';
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message) {
    if (error.message === 'LOCAL_SAVE_FAILED') {
      return 'The redesign was created, but this device couldn’t save it. Check available storage and try again.';
    }
    if (error.message.includes('413')) {
      return 'That photo is too large. Choose a smaller image or crop it before continuing.';
    }
    if (error.message.includes('429')) {
      return 'You’ve reached the short-term design limit. Please try again in a few minutes.';
    }
    if (error.message.includes('503')) {
      return 'Image generation is not available yet. Check the server setup and try again.';
    }
  }
  return 'We couldn’t create that design just now. Check your connection and try again.';
}

export default function CreateScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { addDesign } = useDesignLibrary();
  const generateMutation = useGenerateRoomDesign();
  const [cameraPermission, requestCameraPermission] =
    ImagePicker.useCameraPermissions();
  const [step, setStep] = useState<'photo' | 'settings'>('photo');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [roomType, setRoomType] =
    useState<RoomDesignRequestRoomType>('living-room');
  const [transformationMode, setTransformationMode] =
    useState<RoomDesignRequestTransformationMode>('room-improvement');
  const [style, setStyle] =
    useState<RoomDesignRequestStyle>('scandinavian');
  const [instructions, setInstructions] = useState('');
  const [budget, setBudget] = useState('');
  const [currency, setCurrency] = useState<RoomDesignRequest['currency']>('USD');
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [generationMessageIndex, setGenerationMessageIndex] = useState(0);

  const topInset =
    Platform.OS === 'web' ? Math.max(insets.top, 67) + 12 : insets.top + 8;
  const bottomInset = Platform.OS === 'web' ? 40 : insets.bottom + 28;
  const generationMessages = [
    'Looking closely at the room layout…',
    'Applying your style and preferences…',
    'Finishing the redesigned space…',
  ];

  React.useEffect(() => {
    if (!generateMutation.isPending) {
      setGenerationMessageIndex(0);
      return;
    }
    const timer = setInterval(() => {
      setGenerationMessageIndex((current) => (current + 1) % generationMessages.length);
    }, 2600);
    return () => clearInterval(timer);
  }, [generateMutation.isPending]);

  function acceptPhoto(asset: ImagePicker.ImagePickerAsset | undefined) {
    if (!asset) return;
    if (!asset.base64) {
      setPhotoError('We couldn’t read that image. Please choose another photo.');
      return;
    }
    if (asset.base64.length > MAX_BASE64_LENGTH) {
      setPhotoError(
        'That photo is too large. Choose a smaller image or crop it before continuing.',
      );
      return;
    }
    setPhotoError(null);
    setPhoto(asset);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
  }

  async function chooseFromGallery() {
    setPhotoError(null);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.65,
        base64: true,
      });
      if (!result.canceled) acceptPhoto(result.assets[0]);
    } catch {
      setPhotoError('The photo picker could not be opened. Please try again.');
    }
  }

  async function takePhoto() {
    setPhotoError(null);
    try {
      const permission =
        cameraPermission?.granted
          ? cameraPermission
          : await requestCameraPermission();
      if (!permission.granted) {
        setPhotoError(
          permission.canAskAgain
            ? 'Allow camera access to take a room photo, or choose one from your gallery.'
            : 'Camera access is off. Open device settings to allow it, or choose a gallery photo.',
        );
        return;
      }
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.65,
        base64: true,
      });
      if (!result.canceled) acceptPhoto(result.assets[0]);
    } catch {
      setPhotoError('The camera could not be opened. Please try again.');
    }
  }

  async function generateDesign() {
    if (!photo?.base64) {
      setFormError('Choose a room photo before generating a design.');
      return;
    }
    const amount = budget.trim() ? Number(budget.replace(',', '.')) : undefined;
    if (amount !== undefined && (!Number.isFinite(amount) || amount < 0)) {
      setFormError('Enter a valid budget amount, or leave the field blank.');
      return;
    }

    setFormError(null);
    Keyboard.dismiss();
    const request: RoomDesignRequest = {
      imageBase64: photo.base64,
      mimeType: normalizeMimeType(photo.mimeType),
      roomType,
      transformationMode,
      style,
      ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
      ...(amount !== undefined ? { budgetAmount: amount, currency } : {}),
    };

    try {
      const generated = await generateMutation.mutateAsync({ data: request });
      if (!generated.imageBase64) {
        throw new Error('The image service returned an empty result.');
      }
      const id = createDesignId();
      const files = await persistDesignFiles(
        id,
        photo.uri,
        generated.imageBase64,
        generated.mimeType,
      );
      const design: RoomDesign = {
        id,
        ...files,
        outputMimeType: generated.mimeType,
        roomType,
        style,
        transformationMode,
        createdAt: new Date().toISOString(),
        ...(amount !== undefined ? { budgetAmount: amount, currency } : {}),
        ...(instructions.trim() ? { instructions: instructions.trim() } : {}),
      };
      try {
        await addDesign(design);
      } catch {
        removeDesignFiles(files);
        throw new Error('LOCAL_SAVE_FAILED');
      }
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => undefined,
      );
      router.replace({ pathname: '/result/[id]', params: { id } });
    } catch (error) {
      setFormError(errorMessage(error));
    }
  }

  function openSettings() {
    if (Platform.OS === 'web') return;
    Alert.alert(
      'Camera permission needed',
      'Allow RoomVision to use the camera in your device settings, or choose a photo from your gallery.',
      [
        { text: 'Not now', style: 'cancel' },
        {
          text: 'Open settings',
          onPress: () => {
            void import('expo-linking').then(({ openSettings }) =>
              openSettings().catch(() => undefined),
            );
          },
        },
      ],
    );
  }

  return (
    <AppViewport>
      <View style={styles.screen}>
        <View style={[styles.topBar, { paddingTop: topInset }]}>
          <Pressable
            accessibilityLabel="Go back"
            accessibilityRole="button"
            onPress={() => {
              if (step === 'settings') {
                setStep('photo');
              } else {
                router.back();
              }
            }}
            disabled={generateMutation.isPending}
            style={({ pressed }) => [
              styles.backButton,
              { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
            ]}
            testID="create-back"
          >
            <Feather name="arrow-left" size={19} color={colors.foreground} />
          </Pressable>
          <View style={styles.stepTrack}>
            <View
              style={[
                styles.stepSegment,
                { backgroundColor: colors.primary, opacity: step === 'photo' ? 1 : 0.42 },
              ]}
            />
            <View
              style={[
                styles.stepSegment,
                { backgroundColor: colors.primary, opacity: step === 'settings' ? 1 : 0.22 },
              ]}
            />
          </View>
          <Text style={[styles.stepLabel, { color: colors.mutedForeground }]}>
            {step === 'photo' ? '1 OF 2' : '2 OF 2'}
          </Text>
        </View>

        {generateMutation.isPending ? (
          <View style={styles.generatingScreen} testID="generation-progress">
            {photo ? (
              <View style={styles.generatingPhotoFrame}>
                <Image
                  source={{ uri: photo.uri }}
                  contentFit="cover"
                  style={styles.generatingPhoto}
                />
                <View
                  style={[
                    styles.generatingPhotoOverlay,
                    { backgroundColor: colors.heroOverlayEnd },
                  ]}
                />
                <View style={styles.generatingPhotoLabel}>
                  <ActivityIndicator color={colors.heroForeground} />
                  <Text style={[styles.generatingPhotoLabelText, { color: colors.heroForeground }]}>
                    ROOMVISION IS AT WORK
                  </Text>
                </View>
              </View>
            ) : null}
            <View style={[styles.generatingIcon, { backgroundColor: colors.softSage }]}>
              <Feather name="star" size={24} color={colors.primary} />
            </View>
            <Text style={[styles.generatingTitle, { color: colors.foreground }]}>
              Making room for a new idea.
            </Text>
            <Text style={[styles.generatingMessage, { color: colors.mutedForeground }]}>
              {generationMessages[generationMessageIndex]}
            </Text>
            <View style={styles.generatingTrack}>
              {generationMessages.map((_, index) => (
                <View
                  key={index}
                  style={[
                    styles.generatingSegment,
                    {
                      backgroundColor:
                        index <= generationMessageIndex ? colors.primary : colors.secondary,
                    },
                  ]}
                />
              ))}
            </View>
            <Text style={[styles.generatingFootnote, { color: colors.mutedForeground }]}>
              Keep RoomVision open. Your original photo will stay available to compare.
            </Text>
          </View>
        ) : step === 'photo' ? (
          <ScrollView
            contentContainerStyle={[
              styles.photoContent,
              { paddingBottom: bottomInset + 18 },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.headingGroup}>
              <Text style={[styles.eyebrow, { color: colors.accent }]}>
                THE ROOM YOU HAVE
              </Text>
              <Text style={[styles.title, { color: colors.foreground }]}>
                Let’s start with a photo.
              </Text>
              <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
                A clear, wide view helps RoomVision keep the character of your space.
              </Text>
            </View>

            {photo ? (
              <View style={styles.photoPreviewWrap}>
                <Image
                  source={{ uri: photo.uri }}
                  contentFit="cover"
                  style={styles.photoPreview}
                />
                <Pressable
                  accessibilityLabel="Remove selected photo"
                  accessibilityRole="button"
                  onPress={() => setPhoto(null)}
                  style={[styles.removePhoto, { backgroundColor: colors.card }]}
                  testID="remove-selected-photo"
                >
                  <Feather name="x" size={18} color={colors.foreground} />
                </Pressable>
                <View style={[styles.photoBadge, { backgroundColor: colors.card }]}>
                  <Feather name="check-circle" size={14} color={colors.primary} />
                  <Text style={[styles.photoBadgeText, { color: colors.foreground }]}>
                    Photo ready
                  </Text>
                </View>
              </View>
            ) : (
              <View
                style={[
                  styles.uploadPanel,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
              >
                <View style={[styles.uploadIcon, { backgroundColor: colors.softSage }]}>
                  <Feather name="image" size={23} color={colors.primary} />
                </View>
                <Text style={[styles.uploadTitle, { color: colors.foreground }]}>
                  Show us your space
                </Text>
                <Text style={[styles.uploadCaption, { color: colors.mutedForeground }]}>
                  Choose a room photo or take one now.
                </Text>
                <View style={styles.pickerButtons}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={chooseFromGallery}
                    style={({ pressed }) => [
                      styles.pickerButton,
                      { backgroundColor: colors.primary, opacity: pressed ? 0.84 : 1 },
                    ]}
                    testID="choose-gallery-photo"
                  >
                    <Feather name="image" size={17} color={colors.primaryForeground} />
                    <Text style={[styles.pickerButtonText, { color: colors.primaryForeground }]}>
                      Choose photo
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (
                        cameraPermission?.status === 'denied' &&
                        !cameraPermission.canAskAgain
                      ) {
                        openSettings();
                      } else {
                        void takePhoto();
                      }
                    }}
                    style={({ pressed }) => [
                      styles.pickerButtonSecondary,
                      {
                        borderColor: colors.border,
                        backgroundColor: colors.background,
                        opacity: pressed ? 0.75 : 1,
                      },
                    ]}
                    testID="take-room-photo"
                  >
                    <Feather name="camera" size={17} color={colors.foreground} />
                    <Text style={[styles.pickerButtonText, { color: colors.foreground }]}>
                      Take photo
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {photo ? (
              <View style={styles.selectedActions}>
                <Pressable
                  accessibilityRole="button"
                  onPress={chooseFromGallery}
                  style={({ pressed }) => [styles.textAction, { opacity: pressed ? 0.65 : 1 }]}
                  testID="change-photo"
                >
                  <Feather name="refresh-cw" size={14} color={colors.primary} />
                  <Text style={[styles.textActionLabel, { color: colors.primary }]}>
                    Choose a different photo
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {photoError ? (
              <View style={[styles.errorBox, { backgroundColor: colors.card }]}>
                <Text style={[styles.errorText, { color: colors.destructive }]}>
                  {photoError}
                </Text>
              </View>
            ) : null}

            <View style={styles.tips}>
              <Text style={[styles.tipTitle, { color: colors.foreground }]}>
                For a helpful result
              </Text>
              <View style={styles.tipRow}>
                <Feather name="sun" size={15} color={colors.accent} />
                <Text style={[styles.tipText, { color: colors.mutedForeground }]}>
                  Use natural light when you can.
                </Text>
              </View>
              <View style={styles.tipRow}>
                <Feather name="maximize-2" size={15} color={colors.accent} />
                <Text style={[styles.tipText, { color: colors.mutedForeground }]}>
                  Capture the main walls and windows.
                </Text>
              </View>
            </View>

            <PrimaryButton
              label="Choose the look"
              icon="arrow-right"
              disabled={!photo}
              onPress={() => setStep('settings')}
              testID="continue-to-settings"
            />
          </ScrollView>
        ) : (
          <KeyboardAwareScrollViewCompat
            contentContainerStyle={[
              styles.settingsContent,
              { paddingBottom: bottomInset + 18 },
            ]}
            bottomOffset={20}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.headingGroup}>
              <Text style={[styles.eyebrow, { color: colors.accent }]}>
                MAKE IT YOURS
              </Text>
              <Text style={[styles.title, { color: colors.foreground }]}>
                What feels like you?
              </Text>
              <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
                Choose a direction. You can add the details that matter.
              </Text>
            </View>

            {photo ? (
              <View style={styles.configPhotoRow}>
                <Image
                  source={{ uri: photo.uri }}
                  contentFit="cover"
                  style={styles.configPhoto}
                />
                <View style={styles.configPhotoCopy}>
                  <Text style={[styles.configPhotoTitle, { color: colors.foreground }]}>
                    Your room photo
                  </Text>
                  <Pressable onPress={() => setStep('photo')} testID="change-photo-settings">
                    <Text style={[styles.configPhotoChange, { color: colors.primary }]}>
                      Change photo
                    </Text>
                  </Pressable>
                </View>
                <Feather name="check" size={17} color={colors.primary} />
              </View>
            ) : null}

            <View style={styles.formSection}>
              <Text style={[styles.fieldTitle, { color: colors.foreground }]}>
                What kind of room?
              </Text>
              <View style={styles.roomGrid}>
                {roomOptions.map((option) => {
                  const selected = roomType === option.value;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      key={option.value}
                      onPress={() => setRoomType(option.value)}
                      style={[
                        styles.roomOption,
                        {
                          backgroundColor: selected ? colors.softSage : colors.card,
                          borderColor: selected ? colors.primary : colors.border,
                        },
                      ]}
                      testID={`room-${option.value}`}
                    >
                      <Feather
                        name={option.icon as keyof typeof Feather.glyphMap}
                        size={17}
                        color={selected ? colors.primary : colors.mutedForeground}
                      />
                      <Text
                        style={[
                          styles.roomOptionLabel,
                          { color: selected ? colors.primary : colors.foreground },
                        ]}
                      >
                        {option.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.formSection}>
              <Text style={[styles.fieldTitle, { color: colors.foreground }]}>
                How much should change?
              </Text>
              <View style={styles.modeList}>
                {modeOptions.map((option) => {
                  const selected = transformationMode === option.value;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      key={option.value}
                      onPress={() => setTransformationMode(option.value)}
                      style={[
                        styles.modeOption,
                        {
                          backgroundColor: selected ? colors.softSage : colors.card,
                          borderColor: selected ? colors.primary : colors.border,
                        },
                      ]}
                      testID={`mode-${option.value}`}
                    >
                      <View
                        style={[
                          styles.modeIcon,
                          { backgroundColor: selected ? colors.card : colors.secondary },
                        ]}
                      >
                        <Feather
                          name={option.icon as keyof typeof Feather.glyphMap}
                          size={17}
                          color={selected ? colors.primary : colors.mutedForeground}
                        />
                      </View>
                      <View style={styles.modeCopy}>
                        <Text style={[styles.modeTitle, { color: colors.foreground }]}>
                          {option.label}
                        </Text>
                        <Text style={[styles.modeDetail, { color: colors.mutedForeground }]}>
                          {option.detail}
                        </Text>
                      </View>
                      <Feather
                        name={selected ? 'check-circle' : 'circle'}
                        size={19}
                        color={selected ? colors.primary : colors.border}
                      />
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.formSection}>
              <Text style={[styles.fieldTitle, { color: colors.foreground }]}>
                Choose a style
              </Text>
              <View style={styles.styleGrid}>
                {styleOptions.map((option) => {
                  const selected = style === option.value;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      key={option.value}
                      onPress={() => setStyle(option.value)}
                      style={[
                        styles.styleOption,
                        {
                          backgroundColor: selected ? colors.primary : colors.card,
                          borderColor: selected ? colors.primary : colors.border,
                        },
                      ]}
                      testID={`style-${option.value}`}
                    >
                      <Text
                        style={[
                          styles.styleLabel,
                          { color: selected ? colors.primaryForeground : colors.foreground },
                        ]}
                      >
                        {option.label}
                      </Text>
                      {selected ? (
                        <Feather
                          name="check"
                          size={15}
                          color={colors.primaryForeground}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.formSection}>
              <Text style={[styles.fieldTitle, { color: colors.foreground }]}>
                Add your own notes
                <Text style={[styles.optional, { color: colors.mutedForeground }]}>
                  {' '}
                  · optional
                </Text>
              </Text>
              <TextInput
                accessibilityLabel="Additional design instructions"
                multiline
                maxLength={1200}
                onChangeText={setInstructions}
                placeholder="A few details you’d love to see…"
                placeholderTextColor={colors.mutedForeground}
                style={[
                  styles.textArea,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    color: colors.foreground,
                  },
                ]}
                testID="design-instructions"
                textAlignVertical="top"
              />
            </View>

            <View style={styles.formSection}>
              <Text style={[styles.fieldTitle, { color: colors.foreground }]}>
                Design budget
                <Text style={[styles.optional, { color: colors.mutedForeground }]}>
                  {' '}
                  · optional
                </Text>
              </Text>
              <View style={styles.budgetRow}>
                <TextInput
                  accessibilityLabel="Optional design budget"
                  keyboardType={'decimal-pad' as KeyboardTypeOptions}
                  onChangeText={setBudget}
                  placeholder="Add an amount"
                  placeholderTextColor={colors.mutedForeground}
                  style={[
                    styles.budgetInput,
                    {
                      backgroundColor: colors.card,
                      borderColor: colors.border,
                      color: colors.foreground,
                    },
                  ]}
                  testID="budget-amount"
                  value={budget}
                />
                <View style={styles.currencyRow}>
                  {currencyOptions.map((item) => {
                    const selected = currency === item;
                    return (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        key={item}
                        onPress={() => setCurrency(item)}
                        style={[
                          styles.currencyOption,
                          {
                            backgroundColor: selected ? colors.primary : colors.secondary,
                          },
                        ]}
                        testID={`currency-${item}`}
                      >
                        <Text
                          style={[
                            styles.currencyLabel,
                            {
                              color: selected
                                ? colors.primaryForeground
                                : colors.secondaryForeground,
                            },
                          ]}
                        >
                          {item}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
              <Text style={[styles.budgetHint, { color: colors.mutedForeground }]}>
                A design guide, not a verified price estimate.
              </Text>
            </View>

            <QuietNotice>
              <View style={styles.privacyNotice}>
                <Feather name="lock" size={15} color={colors.primary} />
                <Text style={[styles.privacyNoticeText, { color: colors.secondaryForeground }]}>
                  Your photo is sent securely to Gemini to create this visual concept. Saved designs stay on this device.
                </Text>
              </View>
            </QuietNotice>

            {formError ? (
              <Text accessibilityRole="alert" style={[styles.formError, { color: colors.destructive }]}>
                {formError}
              </Text>
            ) : null}

            <PrimaryButton
              label="Create my redesign"
              icon="star"
              loading={generateMutation.isPending}
              onPress={() => void generateDesign()}
              testID="generate-room-design"
            />
            <Text style={[styles.disclaimer, { color: colors.mutedForeground }]}>
              AI concepts may alter details. Check the result before making changes to your home.
            </Text>
          </KeyboardAwareScrollViewCompat>
        )}
      </View>
    </AppViewport>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 21,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTrack: {
    flex: 1,
    flexDirection: 'row',
    gap: 6,
  },
  stepSegment: {
    height: 4,
    flex: 1,
    borderRadius: 4,
  },
  stepLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
    letterSpacing: 1,
  },
  photoContent: {
    paddingHorizontal: 22,
    gap: 22,
  },
  settingsContent: {
    paddingHorizontal: 22,
    gap: 21,
  },
  headingGroup: {
    gap: 8,
  },
  eyebrow: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 1.4,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.9,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    lineHeight: 21,
  },
  uploadPanel: {
    minHeight: 310,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 22,
  },
  uploadIcon: {
    width: 55,
    height: 55,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  uploadTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
  },
  uploadCaption: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    marginTop: 6,
    textAlign: 'center',
  },
  pickerButtons: {
    width: '100%',
    gap: 10,
    marginTop: 22,
  },
  pickerButton: {
    minHeight: 50,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  pickerButtonSecondary: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
  },
  pickerButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  photoPreviewWrap: {
    height: 310,
    borderRadius: 24,
    overflow: 'hidden',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  removePhoto: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoBadge: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  photoBadgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  selectedActions: {
    alignItems: 'center',
    marginTop: -12,
  },
  textAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    padding: 8,
  },
  textActionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
  },
  tips: {
    gap: 11,
  },
  tipTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    marginBottom: 1,
  },
  tipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  tipText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
  errorBox: {
    padding: 13,
    borderRadius: 14,
  },
  generatingScreen: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 34,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 17,
  },
  generatingPhotoFrame: {
    width: '100%',
    height: 310,
    borderRadius: 24,
    overflow: 'hidden',
    marginBottom: 8,
  },
  generatingPhoto: {
    width: '100%',
    height: '100%',
  },
  generatingPhotoOverlay: {
    ...StyleSheet.absoluteFill,
    opacity: 0.42,
  },
  generatingPhotoLabel: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 9,
    paddingVertical: 17,
  },
  generatingPhotoLabelText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 10,
    letterSpacing: 1.3,
  },
  generatingIcon: {
    width: 51,
    height: 51,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  generatingTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 21,
    letterSpacing: -0.5,
    textAlign: 'center',
  },
  generatingMessage: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    textAlign: 'center',
  },
  generatingTrack: {
    width: '72%',
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  generatingSegment: {
    height: 4,
    flex: 1,
    borderRadius: 4,
  },
  generatingFootnote: {
    maxWidth: 280,
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 17,
    textAlign: 'center',
  },
  errorText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    lineHeight: 18,
  },
  configPhotoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderRadius: 17,
    padding: 9,
    backgroundColor: 'transparent',
  },
  configPhoto: {
    width: 62,
    height: 58,
    borderRadius: 12,
  },
  configPhotoCopy: {
    flex: 1,
    gap: 5,
  },
  configPhotoTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  configPhotoChange: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
  },
  formSection: {
    gap: 11,
  },
  fieldTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
  },
  optional: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
  },
  roomGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
  },
  roomOption: {
    width: '31.7%',
    minHeight: 79,
    borderWidth: 1,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 3,
  },
  roomOptionLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
    textAlign: 'center',
  },
  modeList: {
    gap: 9,
  },
  modeOption: {
    minHeight: 73,
    borderWidth: 1,
    borderRadius: 17,
    paddingHorizontal: 11,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  modeIcon: {
    width: 40,
    height: 40,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeCopy: {
    flex: 1,
    gap: 4,
  },
  modeTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
  },
  modeDetail: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
  },
  styleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  styleOption: {
    width: '31.7%',
    minHeight: 43,
    borderWidth: 1,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 3,
  },
  styleLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 10,
    textAlign: 'center',
  },
  textArea: {
    minHeight: 100,
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    lineHeight: 19,
  },
  budgetRow: {
    flexDirection: 'row',
    gap: 8,
  },
  budgetInput: {
    flex: 1,
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 15,
    paddingHorizontal: 13,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
  currencyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
    borderRadius: 15,
    backgroundColor: 'transparent',
  },
  currencyOption: {
    minWidth: 39,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  currencyLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 10,
  },
  budgetHint: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    marginTop: -4,
  },
  privacyNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
  },
  privacyNoticeText: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    lineHeight: 17,
  },
  formError: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    lineHeight: 18,
  },
  disclaimer: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: -12,
  },
});
