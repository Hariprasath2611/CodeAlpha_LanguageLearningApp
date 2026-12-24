import * as fs from 'node:fs';
import * as path from 'node:path';

import {
  DATABASE_CONFIG,
  DEFAULT_LANGUAGES,
  DEVELOPMENT_SAMPLE_COURSES,
  DEVELOPMENT_SAMPLE_LESSONS,
  DEVELOPMENT_SAMPLE_VOCABULARY,
  REQUIRED_DATABASE_TABLES,
} from '../constants';
import { MIGRATIONS, getLatestMigrationVersion } from '../database';

const ROOT_DIR = path.resolve(__dirname, '../..');

function readJson<T>(relativePath: string): T {
  const fullPath = path.join(ROOT_DIR, relativePath);
  const content = fs.readFileSync(fullPath, 'utf8');
  return JSON.parse(content) as T;
}

interface AppJson {
  expo: {
    name: string;
    slug: string;
    version: string;
    icon: string;
    userInterfaceStyle?: string;
    android?: {
      package?: string;
      adaptiveIcon?: {
        foregroundImage?: string;
        backgroundImage?: string;
        monochromeImage?: string;
      };
    };
    web?: {
      favicon?: string;
    };
    plugins?: string[];
  };
}

interface PackageJson {
  name: string;
  version: string;
  private?: boolean;
  scripts: Record<string, string>;
  dependencies: Record<string, string>;
}

describe('Final release configuration and dataset integrity', () => {
  it('validates app.json identity, plugins, version alignment, and referenced assets', () => {
    const appJson = readJson<AppJson>('app.json');
    const pkgJson = readJson<PackageJson>('package.json');
    const { expo } = appJson;

    expect(expo.name).toBe('Language Learning App');
    expect(expo.slug).toBe('codealpha-language-learning-app');
    expect(expo.version).toBe(pkgJson.version);
    expect(expo.userInterfaceStyle).toBe('automatic');
    expect(expo.android?.package).toBe('com.codealpha.languagelearningapp');
    expect(expo.plugins).toContain('expo-sqlite');

    const referencedAssets = [
      expo.icon,
      expo.android?.adaptiveIcon?.foregroundImage,
      expo.android?.adaptiveIcon?.backgroundImage,
      expo.android?.adaptiveIcon?.monochromeImage,
      expo.web?.favicon,
    ].filter((asset): asset is string => typeof asset === 'string');

    expect(referencedAssets.length).toBeGreaterThanOrEqual(4);
    for (const assetPath of referencedAssets) {
      const resolved = path.join(ROOT_DIR, assetPath);
      expect(fs.existsSync(resolved)).toBe(true);
      expect(fs.statSync(resolved).size).toBeGreaterThan(0);
    }
  });

  it('validates package.json scripts and core dependencies required for release', () => {
    const pkgJson = readJson<PackageJson>('package.json');

    expect(pkgJson.private).toBe(true);
    expect(pkgJson.scripts.start).toBeTruthy();
    expect(pkgJson.scripts.android).toBeTruthy();
    expect(pkgJson.scripts.web).toBeTruthy();
    expect(pkgJson.scripts.typecheck).toBeTruthy();
    expect(pkgJson.scripts.lint).toBeTruthy();
    expect(pkgJson.scripts.test).toBeTruthy();

    for (const dep of [
      'expo',
      'expo-sqlite',
      'react',
      'react-native',
      '@react-navigation/native',
      '@react-navigation/native-stack',
    ]) {
      expect(pkgJson.dependencies[dep]).toBeTruthy();
    }
  });

  it('validates database configuration matches migrations and required table list', () => {
    expect(DATABASE_CONFIG.name).toBe('codealpha_language_learning.db');
    expect(DATABASE_CONFIG.schemaVersion).toBe(getLatestMigrationVersion(MIGRATIONS));
    expect(REQUIRED_DATABASE_TABLES).toHaveLength(10);
    expect(new Set(REQUIRED_DATABASE_TABLES).size).toBe(REQUIRED_DATABASE_TABLES.length);
  });

  it('validates starter and sample datasets have unique IDs and valid relationships', () => {
    const languageIds = new Set(DEFAULT_LANGUAGES.map((l) => l.id));
    expect(languageIds.size).toBe(DEFAULT_LANGUAGES.length);
    expect(DEFAULT_LANGUAGES.length).toBe(6);

    const courseIds = new Set(DEVELOPMENT_SAMPLE_COURSES.map((c) => c.id));
    expect(courseIds.size).toBe(DEVELOPMENT_SAMPLE_COURSES.length);
    expect(DEVELOPMENT_SAMPLE_COURSES.length).toBe(18);
    for (const course of DEVELOPMENT_SAMPLE_COURSES) {
      expect(languageIds.has(course.languageId)).toBe(true);
    }

    const lessonIds = new Set(DEVELOPMENT_SAMPLE_LESSONS.map((l) => l.id));
    expect(lessonIds.size).toBe(DEVELOPMENT_SAMPLE_LESSONS.length);
    expect(DEVELOPMENT_SAMPLE_LESSONS.length).toBe(21);
    for (const lesson of DEVELOPMENT_SAMPLE_LESSONS) {
      expect(courseIds.has(lesson.courseId)).toBe(true);
    }

    const vocabIds = new Set(DEVELOPMENT_SAMPLE_VOCABULARY.map((v) => v.id));
    expect(vocabIds.size).toBe(DEVELOPMENT_SAMPLE_VOCABULARY.length);
    expect(DEVELOPMENT_SAMPLE_VOCABULARY.length).toBe(36);
    for (const vocab of DEVELOPMENT_SAMPLE_VOCABULARY) {
      expect(languageIds.has(vocab.languageId)).toBe(true);
      if (vocab.lessonId !== null) {
        expect(lessonIds.has(vocab.lessonId)).toBe(true);
      }
    }
  });

  it('ensures .gitignore excludes generated database files, local env files, and build outputs', () => {
    const gitignore = fs.readFileSync(path.join(ROOT_DIR, '.gitignore'), 'utf8');
    for (const pattern of ['node_modules/', 'dist/', '.env', '*.db', '*.sqlite']) {
      expect(gitignore).toContain(pattern);
    }
  });

  it('verifies required release documentation files exist and are non-empty', () => {
    const requiredDocs = [
      'README.md',
      'docs/PROJECT_OVERVIEW.md',
      'docs/DEMO_SCRIPT.md',
      'docs/PROJECT_SUBMISSION.md',
      'docs/DAY21_QA_REPORT.md',
    ];

    for (const docPath of requiredDocs) {
      const resolved = path.join(ROOT_DIR, docPath);
      expect(fs.existsSync(resolved)).toBe(true);
      expect(fs.statSync(resolved).size).toBeGreaterThan(200);
    }
  });
});
