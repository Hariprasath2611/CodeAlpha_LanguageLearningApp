import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  EmptyStateView,
  ErrorStateView,
  LoadingView,
  usePreferences,
} from '../components';
import { MIN_TOUCH_TARGET, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type {
  Language,
  Vocabulary,
  VocabularyProgress,
  VocabularyProgressSummary,
} from '../models';
import type { VocabularyService } from '../services';
import { getUserFriendlyErrorMessage } from '../utils';

interface FlashcardPracticeScreenProps {
  readonly vocabularyService: VocabularyService;
  readonly selectedLanguage: Language | null;
  readonly lessonId?: string;
  readonly title?: string;
  readonly onBack: () => void;
}

export function FlashcardPracticeScreen({
  vocabularyService,
  selectedLanguage,
  lessonId,
  title,
  onBack,
}: FlashcardPracticeScreenProps) {
  const { colors, scaleFont } = usePreferences();
  const selectedLanguageId = selectedLanguage?.id;
  const normalizedLessonId = lessonId?.trim() || undefined;
  const [fullDeck, setFullDeck] = useState<Vocabulary[]>([]);
  const [activeDeck, setActiveDeck] = useState<Vocabulary[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, VocabularyProgress>>({});
  const [summary, setSummary] = useState<VocabularyProgressSummary | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [knownIds, setKnownIds] = useState<string[]>([]);
  const [reviewIds, setReviewIds] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const savingRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const loadDeck = useCallback(async () => {
    if (mountedRef.current) {
      setIsLoading(true);
      setError(null);
      setSaveError(null);
    }

    try {
      const [items, savedProgressMap, savedSummary] = await Promise.all([
        vocabularyService.discoverVocabulary({
          languageId: selectedLanguageId,
          lessonId: normalizedLessonId,
        }),
        vocabularyService.getVocabularyProgressMap({
          languageId: selectedLanguageId,
          lessonId: normalizedLessonId,
        }),
        vocabularyService.getVocabularyProgressSummary({
          languageId: selectedLanguageId,
          lessonId: normalizedLessonId,
        }),
      ]);

      if (!mountedRef.current) {
        return;
      }

      setFullDeck(items);
      setActiveDeck(items);
      setProgressMap(savedProgressMap);
      setSummary(savedSummary);
      setCurrentIndex(0);
      setIsRevealed(false);
      setKnownIds(
        items
          .filter((item) => savedProgressMap[item.id]?.status === 'known')
          .map((item) => item.id),
      );
      setReviewIds(
        items
          .filter((item) => savedProgressMap[item.id]?.status === 'practice_again')
          .map((item) => item.id),
      );
      setIsComplete(false);
    } catch (err) {
      if (mountedRef.current) {
        setError(getUserFriendlyErrorMessage(err));
      }
    } finally {
      if (mountedRef.current) {
        setIsLoading(false);
      }
    }
  }, [normalizedLessonId, selectedLanguageId, vocabularyService]);

  useEffect(() => {
    let active = true;

    Promise.all([
      vocabularyService.discoverVocabulary({
        languageId: selectedLanguageId,
        lessonId: normalizedLessonId,
      }),
      vocabularyService.getVocabularyProgressMap({
        languageId: selectedLanguageId,
        lessonId: normalizedLessonId,
      }),
      vocabularyService.getVocabularyProgressSummary({
        languageId: selectedLanguageId,
        lessonId: normalizedLessonId,
      }),
    ])
      .then(([items, savedProgressMap, savedSummary]) => {
        if (!active) {
          return;
        }
        setFullDeck(items);
        setActiveDeck(items);
        setProgressMap(savedProgressMap);
        setSummary(savedSummary);
        setKnownIds(
          items
            .filter((item) => savedProgressMap[item.id]?.status === 'known')
            .map((item) => item.id),
        );
        setReviewIds(
          items
            .filter((item) => savedProgressMap[item.id]?.status === 'practice_again')
            .map((item) => item.id),
        );
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) {
          return;
        }
        setError(getUserFriendlyErrorMessage(err));
      })
      .finally(() => {
        if (!active) {
          return;
        }
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [normalizedLessonId, selectedLanguageId, vocabularyService]);

  const handleMark = async (known: boolean) => {
    const currentCard = activeDeck[currentIndex];
    if (!currentCard || savingRef.current) {
      return;
    }

    const nextStatus = known ? 'known' : 'practice_again';
    savingRef.current = true;
    setIsSaving(true);
    setSaveError(null);

    try {
      const saved = await vocabularyService.recordVocabularyReview(
        currentCard.id,
        nextStatus,
      );
      if (!mountedRef.current) {
        return;
      }

      setProgressMap((prev) => ({
        ...prev,
        [currentCard.id]: saved,
      }));

      if (known) {
        setKnownIds((prev) =>
          prev.includes(currentCard.id) ? prev : [...prev, currentCard.id],
        );
        setReviewIds((prev) => prev.filter((id) => id !== currentCard.id));
      } else {
        setReviewIds((prev) =>
          prev.includes(currentCard.id) ? prev : [...prev, currentCard.id],
        );
        setKnownIds((prev) => prev.filter((id) => id !== currentCard.id));
      }

      const updatedSummary = await vocabularyService.getVocabularyProgressSummary({
        languageId: selectedLanguageId,
        lessonId: normalizedLessonId,
      });
      if (!mountedRef.current) {
        return;
      }
      setSummary(updatedSummary);

      if (currentIndex + 1 >= activeDeck.length) {
        setIsComplete(true);
      } else {
        setCurrentIndex((prev) => prev + 1);
        setIsRevealed(false);
      }
    } catch (err) {
      if (mountedRef.current) {
        setSaveError(getUserFriendlyErrorMessage(err));
      }
    } finally {
      savingRef.current = false;
      if (mountedRef.current) {
        setIsSaving(false);
      }
    }
  };

  const handleRestartDeck = (deck: Vocabulary[]) => {
    setActiveDeck(deck);
    setCurrentIndex(0);
    setIsRevealed(false);
    setSaveError(null);
    setIsComplete(false);
  };

  const handlePracticeMissed = () => {
    const missedSet = new Set(reviewIds);
    const missedDeck = fullDeck.filter((card) => missedSet.has(card.id));
    if (missedDeck.length > 0) {
      handleRestartDeck(missedDeck);
    }
  };

  if (isLoading) {
    return <LoadingView message="Preparing flashcard deck..." />;
  }

  if (error) {
    return (
      <ErrorStateView
        title="Unable to Load Flashcards"
        message={error}
        retryLabel="Retry"
        onRetry={() => {
          void loadDeck();
        }}
      />
    );
  }

  if (activeDeck.length === 0) {
    return (
      <EmptyStateView
        title="No Flashcards Available"
        description="Add vocabulary items to begin practicing flashcards."
        actionLabel="Go Back"
        onAction={onBack}
      />
    );
  }

  if (isComplete) {
    const totalKnown = summary?.knownCount ?? knownIds.length;
    const totalReview = summary?.practiceAgainCount ?? reviewIds.length;

    return (
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text
            style={[
              styles.eyebrow,
              { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
            ]}
          >
            SESSION COMPLETE
          </Text>
          <Text
            style={[
              styles.summaryTitle,
              { color: colors.textPrimary, fontSize: scaleFont(TYPOGRAPHY.title.fontSize) },
            ]}
            accessibilityRole="header"
          >
            Great practice session!
          </Text>
          <Text
            style={[
              styles.summarySubtitle,
              { color: colors.textSecondary, fontSize: scaleFont(TYPOGRAPHY.body.fontSize) },
            ]}
          >
            You reviewed {activeDeck.length}{' '}
            {activeDeck.length === 1 ? 'card' : 'cards'}. Progress is saved locally.
          </Text>

          <View style={styles.statsRow}>
            <View style={[styles.statBox, { backgroundColor: colors.successLight }]}>
              <Text style={[styles.statNumber, { color: colors.success }]}>
                {totalKnown}
              </Text>
              <Text
                style={[
                  styles.statLabel,
                  {
                    color: colors.textSecondary,
                    fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                  },
                ]}
              >
                Known
              </Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: colors.warningLight }]}>
              <Text style={[styles.statNumber, { color: colors.warning }]}>
                {totalReview}
              </Text>
              <Text
                style={[
                  styles.statLabel,
                  {
                    color: colors.textSecondary,
                    fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                  },
                ]}
              >
                Practice Again
              </Text>
            </View>
          </View>

          {summary ? (
            <Text
              style={[
                styles.lifetimeText,
                {
                  color: colors.textMuted,
                  fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                },
              ]}
            >
              Total saved reviews: {summary.totalReviews} · Unreviewed:{' '}
              {summary.unreviewedCount}
            </Text>
          ) : null}

          {reviewIds.length > 0 ? (
            <Pressable
              style={[styles.primaryButton, { backgroundColor: colors.primary }]}
              onPress={handlePracticeMissed}
              accessibilityRole="button"
              accessibilityLabel={`Review ${reviewIds.length} missed cards`}
            >
              <Text
                style={[
                  styles.primaryButtonText,
                  {
                    color: colors.textOnPrimary,
                    fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
                  },
                ]}
              >
                Review Missed Cards ({reviewIds.length})
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            style={[styles.secondaryButton, { borderColor: colors.primary }]}
            onPress={() => handleRestartDeck(fullDeck)}
            accessibilityRole="button"
            accessibilityLabel="Restart full flashcard deck"
          >
            <Text
              style={[
                styles.secondaryButtonText,
                {
                  color: colors.primary,
                  fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
                },
              ]}
            >
              Restart Full Deck
            </Text>
          </Pressable>

          <Pressable
            style={styles.linkButton}
            onPress={onBack}
            accessibilityRole="button"
            accessibilityLabel="Back to vocabulary list"
          >
            <Text
              style={[
                styles.linkButtonText,
                {
                  color: colors.textSecondary,
                  fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
                },
              ]}
            >
              Back to Vocabulary
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  const card = activeDeck[currentIndex];
  if (!card) {
    return null;
  }

  const savedCardProgress = progressMap[card.id];
  const progressPercent = Math.round(((currentIndex + 1) / activeDeck.length) * 100);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
    >
      <View style={styles.header}>
        <Text
          style={[
            styles.eyebrow,
            { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.label.fontSize) },
          ]}
        >
          {title ? title.toUpperCase() : 'FLASHCARD PRACTICE'}
        </Text>
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel={`Card ${currentIndex + 1} of ${activeDeck.length}, ${progressPercent} percent`}
        >
          <View style={styles.progressHeader}>
            <Text
              style={[
                styles.progressLabel,
                {
                  color: colors.textSecondary,
                  fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                },
              ]}
            >
              Card {currentIndex + 1} of {activeDeck.length}
            </Text>
            <Text
              style={[
                styles.progressPercent,
                {
                  color: colors.primaryDark,
                  fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                },
              ]}
            >
              {progressPercent}%
            </Text>
          </View>
          <View
            style={[styles.progressTrack, { backgroundColor: colors.surfaceAlt }]}
          >
            <View
              style={[
                styles.progressFill,
                { width: `${progressPercent}%`, backgroundColor: colors.primary },
              ]}
            />
          </View>
        </View>
      </View>

      {saveError ? (
        <View
          style={[styles.errorBanner, { backgroundColor: colors.errorLight }]}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
        >
          <Text
            style={[
              styles.errorText,
              { color: colors.error, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            {saveError}
          </Text>
        </View>
      ) : null}

      <Pressable
        style={[
          styles.flashcard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
        onPress={() => setIsRevealed((prev) => !prev)}
        accessibilityRole="button"
        accessibilityLabel={
          isRevealed
            ? `${card.term}. Translation: ${card.translation}. Tap to hide.`
            : `${card.term}. Tap to reveal translation.`
        }
        accessibilityHint="Toggles flashcard answer visibility"
      >
        <View style={styles.badgeRow}>
          {card.partOfSpeech ? (
            <View style={[styles.posBadge, { backgroundColor: colors.primaryLight }]}>
              <Text
                style={[
                  styles.posText,
                  {
                    color: colors.primaryDark,
                    fontSize: scaleFont(TYPOGRAPHY.label.fontSize),
                  },
                ]}
              >
                {card.partOfSpeech.toUpperCase()}
              </Text>
            </View>
          ) : null}

          {savedCardProgress ? (
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    savedCardProgress.status === 'known'
                      ? colors.successLight
                      : colors.warningLight,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color:
                      savedCardProgress.status === 'known'
                        ? colors.success
                        : colors.warning,
                    fontSize: scaleFont(TYPOGRAPHY.label.fontSize),
                  },
                ]}
              >
                {savedCardProgress.status === 'known' ? 'Known' : 'Practice again'} ·{' '}
                {savedCardProgress.reviewCount}
              </Text>
            </View>
          ) : null}
        </View>

        <Text
          style={[
            styles.term,
            { color: colors.textPrimary, fontSize: scaleFont(32) },
          ]}
        >
          {card.term}
        </Text>
        {card.pronunciation ? (
          <Text
            style={[
              styles.pronunciation,
              {
                color: colors.textMuted,
                fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
              },
            ]}
          >
            /{card.pronunciation}/
          </Text>
        ) : null}

        {isRevealed ? (
          <View style={styles.answerSection}>
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
            <Text
              style={[
                styles.translation,
                { color: colors.primaryDark, fontSize: scaleFont(22) },
              ]}
            >
              {card.translation}
            </Text>
            {card.exampleSentence ? (
              <View style={[styles.exampleBox, { backgroundColor: colors.surfaceAlt }]}>
                <Text
                  style={[
                    styles.exampleSentence,
                    {
                      color: colors.textPrimary,
                      fontSize: scaleFont(TYPOGRAPHY.body.fontSize),
                    },
                  ]}
                >
                  {card.exampleSentence}
                </Text>
                {card.exampleTranslation ? (
                  <Text
                    style={[
                      styles.exampleTranslation,
                      {
                        color: colors.textSecondary,
                        fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
                      },
                    ]}
                  >
                    {card.exampleTranslation}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : (
          <Text
            style={[
              styles.tapHint,
              { color: colors.primary, fontSize: scaleFont(TYPOGRAPHY.caption.fontSize) },
            ]}
          >
            Tap card to reveal translation
          </Text>
        )}
      </Pressable>

      <View style={styles.actionsRow}>
        <Pressable
          style={[
            styles.actionButton,
            {
              backgroundColor: colors.warningLight,
              borderColor: colors.warning,
              borderWidth: 1,
              opacity: isSaving ? 0.65 : 1,
            },
          ]}
          disabled={isSaving}
          onPress={() => {
            void handleMark(false);
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: isSaving }}
          accessibilityLabel={`Mark ${card.term} for practice again`}
        >
          <Text
            style={[
              styles.reviewButtonText,
              {
                color: colors.warning,
                fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
              },
            ]}
          >
            Practice Again
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.actionButton,
            { backgroundColor: colors.success, opacity: isSaving ? 0.65 : 1 },
          ]}
          disabled={isSaving}
          onPress={() => {
            void handleMark(true);
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: isSaving }}
          accessibilityLabel={`Mark ${card.term} as known`}
        >
          <Text
            style={[
              styles.knownButtonText,
              {
                color: colors.textOnPrimary,
                fontSize: scaleFont(TYPOGRAPHY.subtitle.fontSize),
              },
            ]}
          >
            Know It ✓
          </Text>
        </Pressable>
      </View>

      <View style={styles.navRow}>
        <Pressable
          style={[
            styles.navButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: currentIndex === 0 ? 0.5 : 1,
            },
          ]}
          disabled={currentIndex === 0}
          onPress={() => {
            setCurrentIndex((prev) => Math.max(0, prev - 1));
            setIsRevealed(false);
          }}
          accessibilityRole="button"
          accessibilityState={{ disabled: currentIndex === 0 }}
          accessibilityLabel="Previous flashcard"
        >
          <Text
            style={[
              styles.navText,
              {
                color: colors.textPrimary,
                fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
              },
            ]}
          >
            ← Previous
          </Text>
        </Pressable>
        <Pressable
          style={[
            styles.navButton,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={() => setIsRevealed((prev) => !prev)}
          accessibilityRole="button"
          accessibilityLabel={isRevealed ? 'Hide answer' : 'Reveal answer'}
        >
          <Text
            style={[
              styles.navText,
              {
                color: colors.textPrimary,
                fontSize: scaleFont(TYPOGRAPHY.caption.fontSize),
              },
            ]}
          >
            {isRevealed ? 'Hide' : 'Reveal'}
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: SPACING.xl,
  },
  header: {
    marginBottom: SPACING.xl,
  },
  eyebrow: {
    ...TYPOGRAPHY.label,
    letterSpacing: 0.8,
    marginBottom: SPACING.xs,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  progressLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  progressPercent: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: RADII.pill,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADII.pill,
  },
  errorBanner: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    marginBottom: SPACING.md,
  },
  errorText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  flashcard: {
    minHeight: 280,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  posBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADII.sm,
  },
  posText: {
    ...TYPOGRAPHY.label,
  },
  statusBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADII.sm,
  },
  statusBadgeText: {
    ...TYPOGRAPHY.label,
  },
  term: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  pronunciation: {
    ...TYPOGRAPHY.body,
    marginBottom: SPACING.md,
  },
  tapHint: {
    ...TYPOGRAPHY.caption,
    marginTop: SPACING.lg,
    fontWeight: '600',
  },
  answerSection: {
    width: '100%',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  divider: {
    width: '60%',
    height: 1,
    marginBottom: SPACING.lg,
  },
  translation: {
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  exampleBox: {
    width: '100%',
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  exampleSentence: {
    ...TYPOGRAPHY.body,
    textAlign: 'center',
  },
  exampleTranslation: {
    ...TYPOGRAPHY.caption,
    textAlign: 'center',
    marginTop: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  actionButton: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET + 8,
    paddingVertical: SPACING.lg,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
  knownButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
  navRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  navButton: {
    flex: 1,
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  summaryCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: 'center',
  },
  summaryTitle: {
    ...TYPOGRAPHY.title,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  summarySubtitle: {
    ...TYPOGRAPHY.body,
    marginBottom: SPACING.xl,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    width: '100%',
    marginBottom: SPACING.md,
  },
  statBox: {
    flex: 1,
    padding: SPACING.lg,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '700',
  },
  statLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    marginTop: 2,
  },
  lifetimeText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    marginBottom: SPACING.xl,
    textAlign: 'center',
  },
  primaryButton: {
    width: '100%',
    minHeight: MIN_TOUCH_TARGET + 4,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  primaryButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
  secondaryButton: {
    width: '100%',
    minHeight: MIN_TOUCH_TARGET + 4,
    borderWidth: 1.5,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  secondaryButtonText: {
    ...TYPOGRAPHY.subtitle,
  },
  linkButton: {
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
  },
  linkButtonText: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
});
