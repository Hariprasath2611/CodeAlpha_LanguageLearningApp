import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import { DEFAULT_LANGUAGES, DEVELOPMENT_SAMPLE_COURSES } from '../constants';
import { initializeDatabase, type DatabaseClient } from '../database';
import { SqliteCourseRepository, SqliteLanguageRepository } from '../repositories';
import { DefaultCourseService } from '../services';
import {
  InvalidLanguageError,
  NotFoundError,
  NotImplementedError,
  ValidationError,
} from '../utils';
import { createNodeSqliteClient } from './helpers/nodeSqliteAdapter';

describe('DefaultCourseService and sample course data', () => {
  let db: DatabaseClient;
  let courseService: DefaultCourseService;

  beforeEach(async () => {
    db = createNodeSqliteClient(':memory:');
    await initializeDatabase({ client: db });
    courseService = new DefaultCourseService(
      new SqliteCourseRepository(db),
      new SqliteLanguageRepository(db),
    );
  });

  afterEach(async () => {
    await db.closeAsync();
  });

  it('seeds realistic sample courses across all languages and difficulty levels', async () => {
    const allCourses = await courseService.listAllCourses();
    expect(allCourses).toHaveLength(DEVELOPMENT_SAMPLE_COURSES.length);

    for (const language of DEFAULT_LANGUAGES) {
      const langCourses = await courseService.listCoursesForLanguage(language.id);
      const levels = new Set(langCourses.map((course) => course.level));
      expect(levels.has('beginner')).toBe(true);
      expect(levels.has('intermediate')).toBe(true);
      expect(levels.has('advanced')).toBe(true);
    }
  });

  it('supports opting out of development sample data cleanly', async () => {
    const prodDb = createNodeSqliteClient(':memory:');
    try {
      await initializeDatabase({ client: prodDb, includeSampleData: false });
      const prodService = new DefaultCourseService(
        new SqliteCourseRepository(prodDb),
        new SqliteLanguageRepository(prodDb),
      );
      expect(await prodService.listAllCourses()).toEqual([]);
    } finally {
      await prodDb.closeAsync();
    }
  });

  it('creates, updates, activates, deactivates, and deletes courses via service', async () => {
    const created = await courseService.createCourse({
      id: 'course-es-custom',
      languageId: 'lang-es',
      title: 'Spanish for Engineers',
      description: 'Technical communication in Spanish.',
      level: 'intermediate',
      estimatedMinutes: 160,
      sortOrder: 9,
    });

    expect(await courseService.courseExists(created.id)).toBe(true);
    expect(await courseService.getCourseById(created.id)).toEqual(created);

    const updated = await courseService.updateCourse(created.id, {
      estimatedMinutes: 195,
      title: 'Technical Spanish',
    });
    expect(updated.title).toBe('Technical Spanish');
    expect(updated.estimatedMinutes).toBe(195);

    const deactivated = await courseService.deactivateCourse(created.id);
    expect(deactivated.isActive).toBe(false);
    // Idempotent second deactivate call
    expect((await courseService.deactivateCourse(created.id)).isActive).toBe(false);

    const activeEs = await courseService.listActiveCourses('lang-es');
    expect(activeEs.some((c) => c.id === created.id)).toBe(false);

    const reactivated = await courseService.activateCourse(created.id);
    expect(reactivated.isActive).toBe(true);
    // Idempotent second activate call
    expect((await courseService.activateCourse(created.id)).isActive).toBe(true);

    expect(await courseService.deleteCourse(created.id)).toBe(true);
    expect(await courseService.getCourseById(created.id)).toBeNull();
  });

  it('supports combined discovery filtering and empty-result handling', async () => {
    const beginnerSpanish = await courseService.discoverCourses({
      languageId: 'lang-es',
      level: 'beginner',
    });
    expect(beginnerSpanish.length).toBeGreaterThanOrEqual(1);
    expect(beginnerSpanish.every((c) => c.languageId === 'lang-es' && c.level === 'beginner')).toBe(
      true,
    );

    const searched = await courseService.discoverCourses({
      languageId: 'lang-ja',
      searchQuery: 'ramen',
    });
    expect(searched.map((c) => c.id)).toEqual(['course-ja-travel']);

    const empty = await courseService.discoverCourses({
      languageId: 'lang-es',
      searchQuery: 'nonexistent-topic-xyz',
    });
    expect(empty).toEqual([]);

    const emptyLanguage = await courseService.listCoursesForLanguage('lang-unknown');
    expect(emptyLanguage).toEqual([]);
  });

  it('handles invalid languages, missing courses, and invalid inputs properly', async () => {
    await expect(
      courseService.createCourse({
        languageId: 'lang-does-not-exist',
        title: 'Invalid Language Course',
        level: 'beginner',
      }),
    ).rejects.toBeInstanceOf(InvalidLanguageError);

    await expect(
      courseService.createCourse({
        languageId: 'lang-es',
        title: '',
        level: 'beginner',
      }),
    ).rejects.toBeInstanceOf(ValidationError);

    await expect(courseService.activateCourse('course-missing')).rejects.toBeInstanceOf(
      NotFoundError,
    );
    await expect(courseService.deactivateCourse('course-missing')).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(await courseService.getCourseById('   ')).toBeNull();
    expect(await courseService.courseExists('   ')).toBe(false);
  });

  it('persists created and deactivated courses across a simulated app restart', async () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'course-persist-test-'));
    const dbPath = path.join(tempDir, 'courses.db');

    try {
      const db1 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db1 });
      const service1 = new DefaultCourseService(
        new SqliteCourseRepository(db1),
        new SqliteLanguageRepository(db1),
      );
      await service1.createCourse({
        id: 'course-fr-persisted',
        languageId: 'lang-fr',
        title: 'Persisted French Course',
        level: 'advanced',
        estimatedMinutes: 220,
      });
      await service1.deactivateCourse('course-fr-foundations');
      await db1.closeAsync();

      const db2 = createNodeSqliteClient(dbPath);
      await initializeDatabase({ client: db2 });
      const service2 = new DefaultCourseService(
        new SqliteCourseRepository(db2),
        new SqliteLanguageRepository(db2),
      );
      const restored = await service2.getCourseById('course-fr-persisted');
      const deactivated = await service2.getCourseById('course-fr-foundations');

      expect(restored?.title).toBe('Persisted French Course');
      expect(deactivated?.isActive).toBe(false);
      await db2.closeAsync();
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  });

  it('throws NotImplementedError when no repository is wired', async () => {
    const unwired = new DefaultCourseService();
    await expect(unwired.listAllCourses()).rejects.toBeInstanceOf(NotImplementedError);
  });
});
