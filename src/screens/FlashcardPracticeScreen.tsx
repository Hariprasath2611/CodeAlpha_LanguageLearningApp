import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { EmptyStateView, ErrorStateView, LoadingView } from '../components';
import { COLORS, RADII, SPACING, TYPOGRAPHY } from '../constants';
import type { Language, Vocabulary } from '../models';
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
  const selectedLanguageId = selectedLanguage?.id;
  const [fullDeck, setFullDeck] = useState<Vocabulary[]>([]);
  const [activeDeck, setActiveDeck] = useState<Vocabulary[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isRevealed, setIsRevealed] = useState(false);
  const [knownIds, setKnownIds] = useState<string[]>([]);
  const [reviewIds, setReviewIds] = useState<string[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDeck = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const items = await vocabularyService.discoverVocabulary({
        languageId: selectedLanguageId,
        lessonId,
      });
      setFullDeck(items);
      setActiveDeck(items);
      setCurrentIndex(0);
      setIsRevealed(false);
      setKnownIds([]);
      setReviewIds([]);
      setIsComplete(false);
    } catch (err) {
      setError(getUserFriendlyErrorMessage(err));
    } finally {
      setIsLoading(false);
    }
  }, [lessonId, selectedLanguageId, vocabularyService]);

  useEffect(() => {
    let active = true;

    vocabularyService
      .discoverVocabulary({
        languageId: selectedLanguageId,
        lessonId,
      })
      .then((items) => {
        if (!active) {
          return;
        }
        setFullDeck(items);
        setActiveDeck(items);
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
  }, [lessonId, selectedLanguageId, vocabularyService]);

  const handleMark = (known: boolean) => {
    const currentCard = activeDeck[currentIndex];
    if (!currentCard) {
      return;
    }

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

    if (currentIndex + 1 >= activeDeck.length) {
      setIsComplete(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setIsRevealed(false);
    }
  };

  const handleRestartDeck = (deck: Vocabulary[]) => {
    setActiveDeck(deck);
    setCurrentIndex(0);
    setIsRevealed(false);
    setKnownIds([]);
    setReviewIds([]);
    setIsComplete(false);
  };

  const handlePracticeMissed = () => {
    const missedSet = new Set(reviewIds);
    const missedDeck = activeDeck.filter((card) => missedSet.has(card.id));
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
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        <View style={styles.summaryCard}>
          <Text style={styles.eyebrow}>SESSION COMPLETE</Text>
          <Text style={styles.summaryTitle}>Great practice session!</Text>
          <Text style={styles.summarySubtitle}>
            You reviewed {activeDeck.length}{' '}
            {activeDeck.length === 1 ? 'card' : 'cards'}.
          </Text>

          <View style={styles.statsRow}>
            <View style={[styles.statBox, styles.statKnown]}>
              <Text style={styles.statNumber}>{knownIds.length}</Text>
              <Text style={styles.statLabel}>Known</Text>
            </View>
            <View style={[styles.statBox, styles.statReview]}>
              <Text style={styles.statNumber}>{reviewIds.length}</Text>
              <Text style={styles.statLabel}>Practice Again</Text>
            </View>
          </View>

          {reviewIds.length > 0 ? (
            <Pressable
              style={styles.primaryButton}
              onPress={handlePracticeMissed}
              accessibilityRole="button"
            >
              <Text style={styles.primaryButtonText}>
                Review Missed Cards ({reviewIds.length})
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            style={styles.secondaryButton}
            onPress={() => handleRestartDeck(fullDeck)}
            accessibilityRole="button"
          >
            <Text style={styles.secondaryButtonText}>Restart Full Deck</Text>
          </Pressable>

          <Pressable
            style={styles.linkButton}
            onPress={onBack}
            accessibilityRole="button"
          >
            <Text style={styles.linkButtonText}>Back to Vocabulary</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }

  const card = activeDeck[currentIndex];
  if (!card) {
    return null;
  }

  const progressPercent = Math.round(((currentIndex + 1) / activeDeck.length) * 100);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.eyebrow}>
          {title ? title.toUpperCase() : 'FLASHCARD PRACTICE'}
        </Text>
        <View style={styles.progressHeader}>
          <Text style={styles.progressLabel}>
            Card {currentIndex + 1} of {activeDeck.length}
          </Text>
          <Text style={styles.progressPercent}>{progressPercent}%</Text>
        </View>
        <View style={styles.progressTrack}>
          <View style={[styles.progressFill, { width: `${progressPercent}%` }]} />
        </View>
      </View>

      <Pressable
        style={styles.flashcard}
        onPress={() => setIsRevealed((prev) => !prev)}
        accessibilityRole="button"
        accessibilityLabel={
          isRevealed ? 'Hide translation' : 'Tap to reveal translation'
        }
      >
        {card.partOfSpeech ? (
          <View style={styles.posBadge}>
            <Text style={styles.posText}>{card.partOfSpeech.toUpperCase()}</Text>
          </View>
        ) : null}

        <Text style={styles.term}>{card.term}</Text>
        {card.pronunciation ? (
          <Text style={styles.pronunciation}>/{card.pronunciation}/</Text>
        ) : null}

        {isRevealed ? (
          <View style={styles.answerSection}>
            <View style={styles.divider} />
            <Text style={styles.translation}>{card.translation}</Text>
            {card.exampleSentence ? (
              <View style={styles.exampleBox}>
                <Text style={styles.exampleSentence}>{card.exampleSentence}</Text>
                {card.exampleTranslation ? (
                  <Text style={styles.exampleTranslation}>
                    {card.exampleTranslation}
                  </Text>
                ) : null}
              </View>
            ) : null}
          </View>
        ) : (
          <Text style={styles.tapHint}>Tap card to reveal translation</Text>
        )}
      </Pressable>

      <View style={styles.actionsRow}>
        <Pressable
          style={[styles.actionButton, styles.reviewButton]}
          onPress={() => handleMark(false)}
          accessibilityRole="button"
        >
          <Text style={styles.reviewButtonText}>Practice Again</Text>
        </Pressable>
        <Pressable
          style={[styles.actionButton, styles.knownButton]}
          onPress={() => handleMark(true)}
          accessibilityRole="button"
        >
          <Text style={styles.knownButtonText}>Know It ✓</Text>
        </Pressable>
      </View>

      <View style={styles.navRow}>
        <Pressable
          style={[styles.navButton, currentIndex === 0 && styles.navButtonDisabled]}
          disabled={currentIndex === 0}
          onPress={() => {
            setCurrentIndex((prev) => Math.max(0, prev - 1));
            setIsRevealed(false);
          }}
          accessibilityRole="button"
        >
          <Text style={styles.navText}>← Previous</Text>
        </Pressable>
        <Pressable
          style={styles.navButton}
          onPress={() => setIsRevealed((prev) => !prev)}
          accessibilityRole="button"
        >
          <Text style={styles.navText}>{isRevealed ? 'Hide' : 'Reveal'}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: SPACING.xl,
  },
  header: {
    marginBottom: SPACING.xl,
  },
  eyebrow: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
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
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  progressPercent: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primaryDark,
    fontWeight: '700',
  },
  progressTrack: {
    height: 8,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceAlt,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primary,
  },
  flashcard: {
    minHeight: 280,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xl,
  },
  posBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: RADII.sm,
    marginBottom: SPACING.lg,
  },
  posText: {
    ...TYPOGRAPHY.label,
    color: COLORS.primaryDark,
  },
  term: {
    fontSize: 32,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
    marginBottom: SPACING.xs,
  },
  pronunciation: {
    ...TYPOGRAPHY.body,
    color: COLORS.textMuted,
    marginBottom: SPACING.md,
  },
  tapHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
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
    backgroundColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  translation: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.primaryDark,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  exampleBox: {
    width: '100%',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: RADII.md,
    padding: SPACING.md,
  },
  exampleSentence: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  exampleTranslation: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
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
    paddingVertical: SPACING.lg,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  reviewButton: {
    backgroundColor: COLORS.warningLight,
    borderWidth: 1,
    borderColor: COLORS.warning,
  },
  reviewButtonText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.warning,
  },
  knownButton: {
    backgroundColor: COLORS.success,
  },
  knownButtonText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textOnPrimary,
  },
  navRow: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  navButton: {
    flex: 1,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  navText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.xl,
    alignItems: 'center',
  },
  summaryTitle: {
    ...TYPOGRAPHY.title,
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  summarySubtitle: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xl,
    textAlign: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    width: '100%',
    marginBottom: SPACING.xl,
  },
  statBox: {
    flex: 1,
    padding: SPACING.lg,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  statKnown: {
    backgroundColor: COLORS.successLight,
  },
  statReview: {
    backgroundColor: COLORS.warningLight,
  },
  statNumber: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 2,
  },
  primaryButton: {
    width: '100%',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  primaryButtonText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.textOnPrimary,
  },
  secondaryButton: {
    width: '100%',
    borderWidth: 1.5,
    borderColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  secondaryButtonText: {
    ...TYPOGRAPHY.subtitle,
    color: COLORS.primary,
  },
  linkButton: {
    paddingVertical: SPACING.sm,
  },
  linkButtonText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
});
