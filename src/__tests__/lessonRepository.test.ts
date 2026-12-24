import { initializeDatabase, type DatabaseClient } from '../database';
import {
  SqliteCourseRepository,
  SqliteLanguageRepository,
  SqliteLessonRepository,
} from '../repositories';
import {
  ConflictError,
  DatabaseError,
  NotFoundError,
  ValidationError,
} from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('SqliteLessonRepository', () => {
  let db: DatabaseClient;
  let courseRepo: SqliteCourseRepository;
  let lessonRepo: SqliteLessonRepository;

  beforeEach(async () => {
    db = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: db, skipSeed: true });
    const languageRepo = new SqliteLanguageRepository(db);
    courseRepo = new SqliteCourseRepository(db);
    lessonRepo = new SqliteLessonRepository(db);

    await languageRepo.create({
      id: 'lang-es',
      code: 'es',
      name: 'Spanish',
      nativeName: 'Español',
    });
    await courseRepo.createCourse({
      id: 'course-es-1',
      languageId: 'lang-es',
      title: 'Spanish Basics',
      level: 'beginner',
    });
    await courseRepo.createCourse({
      id: 'course-es-2',
      languageId: 'lang-es',
      title: 'Spanish Travel',
      level: 'intermediate',
    });
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('supports full CRUD lifecycle and auto-incremented lesson ordering', async () => {
    const l1 = await lessonRepo.createLesson({
      courseId: 'course-es-1',
      title: 'Greetings',
      description: 'Say hello politely.',
      content: 'Hola, Buenos días.',
      lessonType: 'vocabulary',
      level: 'beginner',
      estimatedMinutes: 15,
    });
    const l2 = await lessonRepo.createLesson({
      courseId: 'course-es-1',
      title: 'Numbers',
      description: 'Count 1 to 20.',
      lessonType: 'vocabulary',
      estimatedMinutes: 20,
    });

    expect(l1.lessonNumber).toBe(1);
    expect(l1.sortOrder).toBe(0);
    expect(l2.lessonNumber).toBe(2);
    expect(l2.sortOrder).toBe(1);
    expect(await lessonRepo.lessonExists(l1.id)).toBe(true);
    expect(await lessonRepo.getLessonCount('course-es-1')).toBe(2);
    expect(await lessonRepo.getLessonById(l1.id)).toEqual(l1);

    const updated = await lessonRepo.updateLesson(l1.id, {
      title: 'Essential Greetings',
      estimatedMinutes: 18,
      isPublished: false,
    });
    expect(updated.title).toBe('Essential Greetings');
    expect(updated.estimatedMinutes).toBe(18);
    expect(updated.isPublished).toBe(false);

    expect(await lessonRepo.getLessonCount('course-es-1')).toBe(1);
    expect(await lessonRepo.getLessonCount('course-es-1', { includeUnpublished: true })).toBe(2);
    expect(await lessonRepo.getAllLessons()).toHaveLength(2);

    expect(await lessonRepo.deleteLesson(l1.id)).toBe(true);
    expect(await lessonRepo.deleteLesson(l1.id)).toBe(false);
    expect(await lessonRepo.lessonExists(l1.id)).toBe(false);
  });

  it('retrieves previous and next lessons respecting boundaries and published status', async () => {
    const l1 = await lessonRepo.createLesson({
      id: 'l-1',
      courseId: 'course-es-1',
      title: 'Lesson One',
      sortOrder: 0,
      lessonNumber: 1,
    });
    const l2Draft = await lessonRepo.createLesson({
      id: 'l-2-draft',
      courseId: 'course-es-1',
      title: 'Lesson Two Draft',
      isPublished: false,
      sortOrder: 1,
      lessonNumber: 2,
    });
    const l3 = await lessonRepo.createLesson({
      id: 'l-3',
      courseId: 'course-es-1',
      title: 'Lesson Three',
      sortOrder: 2,
      lessonNumber: 3,
    });

    // Published navigation skips draft lesson
    expect(await lessonRepo.getPreviousLesson(l1.id)).toBeNull();
    expect((await lessonRepo.getNextLesson(l1.id))?.id).toBe(l3.id);
    expect((await lessonRepo.getPreviousLesson(l3.id))?.id).toBe(l1.id);
    expect(await lessonRepo.getNextLesson(l3.id)).toBeNull();

    // Including unpublished traverses draft lesson
    expect((await lessonRepo.getNextLesson(l1.id, { includeUnpublished: true }))?.id).toBe(
      l2Draft.id,
    );
    expect(await lessonRepo.getNextLesson('l-missing')).toBeNull();
    expect(await lessonRepo.getPreviousLesson('l-missing')).toBeNull();
  });

  it('reorders lessons atomically and rolls back invalid reorder requests', async () => {
    const a = await lessonRepo.createLesson({
      id: 'l-a',
      courseId: 'course-es-1',
      title: 'Alpha',
      lessonNumber: 1,
      sortOrder: 0,
    });
    const b = await lessonRepo.createLesson({
      id: 'l-b',
      courseId: 'course-es-1',
      title: 'Beta',
      lessonNumber: 2,
      sortOrder: 1,
    });
    const c = await lessonRepo.createLesson({
      id: 'l-c',
      courseId: 'course-es-1',
      title: 'Gamma',
      lessonNumber: 3,
      sortOrder: 2,
    });

    const reordered = await lessonRepo.reorderLessons('course-es-1', [c.id, a.id, b.id]);
    expect(reordered.map((item) => item.id)).toEqual([c.id, a.id, b.id]);
    expect(reordered.map((item) => item.lessonNumber)).toEqual([1, 2, 3]);
    expect(reordered.map((item) => item.sortOrder)).toEqual([0, 1, 2]);

    // Duplicate IDs rejected
    await expect(
      lessonRepo.reorderLessons('course-es-1', [c.id, c.id, a.id]),
    ).rejects.toBeInstanceOf(ValidationError);

    // Partial list rejected
    await expect(lessonRepo.reorderLessons('course-es-1', [c.id, a.id])).rejects.toBeInstanceOf(
      ValidationError,
    );

    // Foreign lesson ID rejected
    await expect(
      lessonRepo.reorderLessons('course-es-1', [c.id, a.id, 'l-nonexistent']),
    ).rejects.toBeInstanceOf(NotFoundError);

    // Empty list rejected
    await expect(lessonRepo.reorderLessons('course-es-1', [])).rejects.toBeInstanceOf(
      ValidationError,
    );

    // Order remains unchanged after rejected calls
    const persisted = await lessonRepo.getLessonsByCourse('course-es-1');
    expect(persisted.map((item) => item.id)).toEqual([c.id, a.id, b.id]);
  });

  it('prevents duplicate titles per course while allowing same title across courses', async () => {
    await lessonRepo.createLesson({
      id: 'l-es1-greet',
      courseId: 'course-es-1',
      title: 'Greetings',
    });

    await expect(
      lessonRepo.createLesson({
        id: 'l-es1-greet-dup',
        courseId: 'course-es-1',
        title: 'greetings',
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    const otherCourseLesson = await lessonRepo.createLesson({
      id: 'l-es2-greet',
      courseId: 'course-es-2',
      title: 'Greetings',
    });
    expect(otherCourseLesson.courseId).toBe('course-es-2');
  });

  it('validates inputs, handles missing lessons, and enforces foreign keys + cascades', async () => {
    await expect(
      lessonRepo.createLesson({
        courseId: 'course-es-1',
        title: '   ',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      lessonRepo.createLesson({
        courseId: 'course-es-1',
        title: 'Bad Duration',
        estimatedMinutes: -5,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      lessonRepo.createLesson({
        courseId: 'course-es-1',
        title: 'Bad Number',
        lessonNumber: 0,
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      lessonRepo.updateLesson('l-missing', { title: 'Updated' }),
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      lessonRepo.createLesson({
        courseId: 'course-missing',
        title: 'Orphan Lesson',
      }),
    ).rejects.toMatchObject({ code: 'FOREIGN_KEY_ERROR' });

    await expect(
      lessonRepo.createLesson({
        courseId: 'course-missing',
        title: 'Orphan Lesson 2',
      }),
    ).rejects.toBeInstanceOf(DatabaseError);

    await lessonRepo.createLesson({
      id: 'l-cascade',
      courseId: 'course-es-1',
      title: 'Cascade Lesson',
    });
    await courseRepo.deleteCourse('course-es-1');
    expect(await lessonRepo.getLessonById('l-cascade')).toBeNull();
  });
});
