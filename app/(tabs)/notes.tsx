import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Modal,
  StyleSheet,
  ListRenderItemInfo,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withDelay,
  withTiming,
  withRepeat,
  withSequence,
  interpolate,
} from 'react-native-reanimated';
import { Ionicons } from '@expo/vector-icons';
import { formatDistanceToNow } from 'date-fns';
import { Colors, Typography, Spacing, BorderRadius, Shadows } from '@/constants/theme';
import { useAppStore } from '@/store';
import { Note } from '@/types';

const ACCENT = Colors.modules.notes;

// ─── Constants ────────────────────────────────────────────────────────────────

const FILTER_TAGS = ['All', 'Work', 'Personal', 'Ideas', 'Gym', 'Finance'] as const;
type FilterTag = (typeof FILTER_TAGS)[number];

const TAG_COLORS: Record<string, string> = {
  work:     Colors.modules.goals,
  personal: Colors.modules.routine,
  ideas:    Colors.modules.notes,
  gym:      Colors.modules.gym,
  finance:  Colors.modules.money,
  money:    Colors.modules.money,
  food:     Colors.modules.food,
  health:   Colors.modules.gym,
  books:    Colors.modules.notes,
  growth:   Colors.primary,
  tech:     Colors.modules.goals,
  travel:   Colors.modules.food,
  learning: Colors.modules.goals,
  science:  Colors.modules.goals,
  routine:  Colors.modules.routine,
  goals:    Colors.modules.goals,
};

function getTagColor(tags: string[]): string {
  if (tags.length === 0) return Colors.primary;
  return TAG_COLORS[tags[0]] ?? Colors.primary;
}

function relativeTime(dateStr: string): string {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch {
    return '';
  }
}

// ─── NoteModal ────────────────────────────────────────────────────────────────

interface NoteModalProps {
  note: Note | null;
  onClose: () => void;
}

const NoteModal: React.FC<NoteModalProps> = ({ note, onClose }) => {
  if (!note) return null;
  const borderColor = getTagColor(note.tags);

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={modalStyles.container} edges={['top', 'bottom']}>
        {/* Header */}
        <View style={[modalStyles.header, { borderLeftColor: borderColor }]}>
          <Text style={modalStyles.title} numberOfLines={2}>
            {note.title}
          </Text>
          <TouchableOpacity onPress={onClose} hitSlop={12} activeOpacity={0.7}>
            <Ionicons name="close" size={24} color={Colors.text.secondary} />
          </TouchableOpacity>
        </View>

        {/* Tags */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={modalStyles.tagsRow}
        >
          {note.tags.map((tag) => {
            const c = TAG_COLORS[tag] ?? Colors.primary;
            return (
              <View
                key={tag}
                style={[modalStyles.tagChip, { backgroundColor: `${c}22`, borderColor: `${c}55` }]}
              >
                <Text style={[modalStyles.tagText, { color: c }]}>{tag}</Text>
              </View>
            );
          })}
        </ScrollView>

        <Text style={modalStyles.timestamp}>
          Updated {relativeTime(note.updatedAt)}
        </Text>

        {/* Content */}
        <ScrollView
          style={modalStyles.scroll}
          contentContainerStyle={modalStyles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <Text style={modalStyles.content}>{note.content}</Text>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

// ─── SkeletonCard ─────────────────────────────────────────────────────────────

const NoteSkeletonCard: React.FC<{ index: number }> = ({ index }) => {
  const pulse = useSharedValue(0.4);
  React.useEffect(() => {
    pulse.value = withDelay(
      index * 80,
      withRepeat(
        withSequence(
          withTiming(1, { duration: 700 }),
          withTiming(0.4, { duration: 700 }),
        ),
        -1,
      ),
    );
  }, []);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View style={[styles.noteCard, style]}>
      <View style={[styles.skeletonLine, { width: '60%', height: 15, marginBottom: 8 }]} />
      <View style={[styles.skeletonLine, { width: '100%' }]} />
      <View style={[styles.skeletonLine, { width: '80%', marginTop: 5 }]} />
    </Animated.View>
  );
};

// ─── NoteCard ─────────────────────────────────────────────────────────────────

interface NoteCardProps {
  note: Note;
  index: number;
  onPress: () => void;
}

const NoteCard: React.FC<NoteCardProps> = ({ note, index, onPress }) => {
  const enterAnim = useSharedValue(0);

  React.useEffect(() => {
    enterAnim.value = withDelay(
      index * 50,
      withSpring(1, { damping: 14, stiffness: 100 }),
    );
  }, []);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: enterAnim.value,
    transform: [{ translateY: interpolate(enterAnim.value, [0, 1], [20, 0]) }],
  }));

  const leftColor = getTagColor(note.tags);

  return (
    <Animated.View style={[styles.noteCard, { borderLeftColor: leftColor }, containerStyle]}>
      <TouchableOpacity onPress={onPress} activeOpacity={0.7}>
        <Text style={styles.noteTitle} numberOfLines={1}>
          {note.title}
        </Text>
        <Text style={styles.notePreview} numberOfLines={2}>
          {note.content}
        </Text>
        <View style={styles.noteFooter}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.noteTagsRow}
          >
            {note.tags.slice(0, 4).map((tag) => {
              const c = TAG_COLORS[tag] ?? Colors.primary;
              return (
                <View
                  key={tag}
                  style={[styles.tagChip, { backgroundColor: `${c}22` }]}
                >
                  <Text style={[styles.tagText, { color: c }]}>{tag}</Text>
                </View>
              );
            })}
          </ScrollView>
          <Text style={styles.noteTime}>{relativeTime(note.updatedAt)}</Text>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
};

// ─── TagFilter ────────────────────────────────────────────────────────────────

interface TagFilterProps {
  activeTag: FilterTag;
  onSelect: (tag: FilterTag) => void;
}

const TagFilter: React.FC<TagFilterProps> = ({ activeTag, onSelect }) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.tagFilterContent}
    style={styles.tagFilterRow}
  >
    {FILTER_TAGS.map((tag) => {
      const isActive = tag === activeTag;
      const color = tag === 'All' ? ACCENT : (TAG_COLORS[tag.toLowerCase()] ?? ACCENT);
      return (
        <TouchableOpacity
          key={tag}
          onPress={() => onSelect(tag)}
          activeOpacity={0.7}
          style={[
            styles.filterChip,
            isActive
              ? { backgroundColor: `${color}33`, borderColor: color }
              : { backgroundColor: Colors.surface, borderColor: Colors.border },
          ]}
        >
          <Text
            style={[
              styles.filterChipText,
              { color: isActive ? color : Colors.text.secondary },
            ]}
          >
            {tag}
          </Text>
        </TouchableOpacity>
      );
    })}
  </ScrollView>
);

// ─── EmptyState ───────────────────────────────────────────────────────────────

const EmptyState: React.FC = () => (
  <View style={styles.emptyState}>
    <Ionicons name="document-text-outline" size={64} color={Colors.text.tertiary} />
    <Text style={styles.emptyTitle}>No notes found</Text>
    <Text style={styles.emptySub}>Try a different filter or tap + to add a note</Text>
  </View>
);

// ─── Screen ───────────────────────────────────────────────────────────────────

export default function NotesScreen() {
  const { notes } = useAppStore();
  const [activeTag, setActiveTag] = useState<FilterTag>('All');
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);

  const filteredNotes = useMemo(() => {
    if (activeTag === 'All') return notes;
    return notes.filter((n) =>
      n.tags.some((t) => t.toLowerCase() === activeTag.toLowerCase()),
    );
  }, [notes, activeTag]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setShowSkeleton(true);
    setTimeout(() => {
      setRefreshing(false);
      setShowSkeleton(false);
    }, 1000);
  }, []);

  const renderItem = useCallback(
    ({ item, index }: ListRenderItemInfo<Note>) => (
      <NoteCard note={item} index={index} onPress={() => setSelectedNote(item)} />
    ),
    [],
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<Note> | null | undefined, index: number) => ({
      length: 128,
      offset: (128 + 12) * index,
      index,
    }),
    [],
  );

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Notes</Text>
        <TouchableOpacity style={styles.searchBtn} activeOpacity={0.7}>
          <Ionicons name="search" size={22} color={Colors.text.secondary} />
        </TouchableOpacity>
      </View>

      {/* Tag filter */}
      <TagFilter activeTag={activeTag} onSelect={setActiveTag} />

      {/* List */}
      {showSkeleton ? (
        <View style={styles.listContent}>
          {[0, 1, 2, 3].map((i) => (
            <NoteSkeletonCard key={i} index={i} />
          ))}
        </View>
      ) : (
        <FlatList<Note>
          key={activeTag}
          data={filteredNotes}
          keyExtractor={(item) => item.id}
          renderItem={renderItem}
          getItemLayout={getItemLayout}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={ACCENT}
            />
          }
          ListEmptyComponent={<EmptyState />}
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} activeOpacity={0.85}>
        <Ionicons name="add" size={28} color={Colors.text.primary} />
      </TouchableOpacity>

      {/* Note modal */}
      {selectedNote !== null && (
        <NoteModal note={selectedNote} onClose={() => setSelectedNote(null)} />
      )}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.sm,
  },
  headerTitle: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  searchBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Tag filter
  tagFilterRow: { marginBottom: Spacing.sm },
  tagFilterContent: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  filterChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  filterChipText: { fontSize: Typography.sizes.sm, fontWeight: Typography.weights.medium },
  // Note card
  listContent: { paddingHorizontal: Spacing.md, paddingBottom: 120 },
  noteCard: {
    backgroundColor: Colors.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    borderLeftWidth: 3,
    height: 128,
    justifyContent: 'space-between',
    ...Shadows.sm,
  },
  noteTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.primary,
    marginBottom: 4,
  },
  notePreview: {
    fontSize: Typography.sizes.sm,
    color: Colors.text.secondary,
    lineHeight: Typography.sizes.sm * 1.5,
    flex: 1,
  },
  noteFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.xs,
  },
  noteTagsRow: { gap: 4, flexDirection: 'row' },
  tagChip: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BorderRadius.sm,
  },
  tagText: { fontSize: Typography.sizes.xs, fontWeight: Typography.weights.medium },
  noteTime: { fontSize: Typography.sizes.xs, color: Colors.text.tertiary },
  // Empty state
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.xxl,
  },
  emptyTitle: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.semibold,
    color: Colors.text.secondary,
  },
  emptySub: { fontSize: Typography.sizes.md, color: Colors.text.tertiary, textAlign: 'center' },
  // FAB
  fab: {
    position: 'absolute',
    bottom: 100,
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.lg,
  },
  // Skeleton
  skeletonLine: {
    height: 11,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.border,
  },
});

const modalStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    borderLeftWidth: 3,
    marginHorizontal: Spacing.md,
    paddingLeft: Spacing.sm,
    gap: Spacing.sm,
  },
  title: {
    flex: 1,
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.text.primary,
  },
  tagsRow: {
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  tagChip: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
  },
  tagText: { fontSize: Typography.sizes.xs, fontWeight: Typography.weights.medium },
  timestamp: {
    paddingHorizontal: Spacing.md,
    fontSize: Typography.sizes.xs,
    color: Colors.text.tertiary,
    marginBottom: Spacing.md,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.xxl },
  content: {
    fontSize: Typography.sizes.md,
    color: Colors.text.secondary,
    lineHeight: Typography.sizes.md * Typography.lineHeights.relaxed,
  },
});

