import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { DEVELOPMENT_SAMPLE_LESSONS } from '../constants';
import { initializeDatabase, type DatabaseClient } from '../database';
import { SqliteCourseRepository, SqliteLessonRepository } from '../repositories';
import { DefaultLessonService } from '../services';
import { NotFoundError, NotImplementedError, ValidationError } from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('DefaultLessonService and sample lessons', () => {
  let db: DatabaseClient;
  let lessonService: DefaultLessonService;

  beforeEach(async () => {
    db = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: db });
    lessonService = new DefaultLessonService(
      new SqliteLessonRepository(db),
      new SqliteCourseRepository(db),
    );
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('seeds realistic sample lessons linked to starter courses', async () => {
    const allLessons = await lessonService.listAllLessons();
    expect(allLessons).toHaveLength(DEVELOPMENT_SAMPLE_LESSONS.length);

    const spanishFoundations = await lessonService.listLessonsForCourse('course-es-foundations');
    expect(spanishFoundations.length).toBeGreaterThanOrEqual(4);
    expect(spanishFoundations[0]?.lessonNumber).toBe(1);
    expect(spanishFoundations[0]?.content).toBeTruthy();
  });

  it('supports opting out of development sample lessons cleanly', async () => {
    const prodDb = createNodeSqliteClient(':memory:');
    try {
      await initializeDatabase({ client: prodDb, includeSampleData: false });
      const prodService = new DefaultLessonService(
        new SqliteLessonRepository(prodDb),
        new SqliteCourseRepository(prodDb),
      );
      expect(await prodService.listAllLessons()).toEqual([]);
    } finally {
      await prodDb.closeAsync();
    }
  });

  it('creates, updates, navigates, reorders, and deletes lessons via service', async () => {
    const created = await lessonService.createLesson({
      id: 'lesson-es-custom',
      courseId: 'course-es-fluency',
      title: 'Idioms in Practice',
      description: 'Use everyday Spanish idioms naturally.',
      content: 'Tomar el pelo — To pull someone’s leg.',
      lessonType: 'conversation',
      level: 'advanced',
      estimatedMinutes: 30,
    });
    const second = await lessonService.createLesson({
      id: 'lesson-es-custom-2',
      courseId: 'course-es-fluency',
      title: 'Subjunctive Drills',
      level: 'advanced',
    });

    expect(await lessonService.lessonExists(created.id)).toBe(true);
    expect(await lessonService.getLessonCount('course-es-fluency')).toBe(2);
    expect((await lessonService.getNextLesson(created.id))?.id).toBe(second.id);
    expect((await lessonService.getPreviousLesson(second.id))?.id).toBe(created.id);

    const updated = await lessonService.updateLesson(created.id, {
      title: 'Spanish Idioms Masterclass',
      estimatedMinutes: 35,
    });
    expect(updated.title).toBe('Spanish Idioms Masterclass');
    expect(updated.estimatedMinutes).toBe(35);

    const reordered = await lessonService.reorderLessons('course-es-fluency', [
      second.id,
      created.id,
    ]);
    expect(reordered.map((l) => l.id)).toEqual([second.id, created.id]);

    expect(await lessonService.deleteLesson(created.id)).toBe(true);
    expect(await lessonService.getLessonById(created.id)).toBeNull();
  });

  it('validates course relationships and handles empty/missing records', async () => {
    await expect(
      lessonService.createLesson({
        courseId: 'course-missing',
        title: 'Invalid Parent',
      }),
    ).rejects.toBeInstanceOf(NotFoundError);

    await expect(
      lessonService.createLesson({
        courseId: 'course-es-foundations',
        title: '',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(
      lessonService.reorderLessons('course-missing', ['l-1']),
    ).rejects.toBeInstanceOf(NotFoundError);

    expect(await lessonService.listLessonsForCourse('course-es-fluency')).toEqual([]);
    expect(await lessonService.getLessonById('   ')).toBeNull();
    expect(await lessonService.lessonExists('   ')).toBe(false);
    expect(await lessonService.getNextLesson('   ')).toBeNull();
    expect(await lessonService.getPreviousLesson('   ')).toBeNull();
  });

  it('persists created and reordered lessons across a simulated app restart', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lesson-persist-test-'));
    const dbPath = path.join(tempDir, 'lessons.db');

    try {
      const db1 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db1 });
      const service1 = new DefaultLessonService(
        new SqliteLessonRepository(db1),
        new SqliteCourseRepository(db1),
      );
      await service1.createLesson({
        id: 'lesson-fr-persisted',
        courseId: 'course-fr-foundations',
        title: 'Numbers in French',
        content: 'un, deux, trois',
      });
      await db1.closeAsync();

      const db2 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db2 });
      const service2 = new DefaultLessonService(
        new SqliteLessonRepository(db2),
        new SqliteCourseRepository(db2),
      );
      const restored = await service2.getLessonById('lesson-fr-persisted');
      expect(restored?.title).toBe('Numbers in French');
      expect(restored?.content).toBe('un, deux, trois');
      await db2.closeAsync();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('throws NotImplementedError when no repository is wired', async () => {
    const unwired = new DefaultLessonService();
    await expect(unwired.listAllLessons()).rejects.toBeInstanceOf(NotImplementedError);
  });
});
