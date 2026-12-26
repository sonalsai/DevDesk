import { describe, it, expect } from 'vitest';
import {
  generateJUnitXmlReport,
  type BatchRunSummary,
} from '../src/services/api/collectionRunner';

describe('JUnit report', () => {
    it('generates well-formed JUnit XML reports for CI/CD', () => {
      const mockSummary: BatchRunSummary = {
        collectionId: 'col-1',
        collectionName: 'Production Gateway Tests',
        startTime: '2026-10-06T12:00:00Z',
        endTime: '2026-10-06T12:00:01Z',
        totalDurationMs: 450,
        totalRequests: 2,
        passedRequests: 1,
        failedRequests: 1,
        totalAssertions: 3,
        passedAssertions: 2,
        failedAssertions: 1,
        avgLatencyMs: 85,
        minLatencyMs: 60,
        maxLatencyMs: 110,
        p95LatencyMs: 110,
        results: [
          {
            requestId: 'req-1',
            name: 'Get User Profile',
            method: 'GET',
            url: 'https://api.example.com/me',
            status: 200,
            statusText: 'OK',
            timeMs: 60,
            sizeBytes: 512,
            passed: true,
            assertionResults: [
              { assertionId: 'a1', type: 'status_code', passed: true, message: 'Status is 200' },
            ],
          },
          {
            requestId: 'req-2',
            name: 'Create Invoice',
            method: 'POST',
            url: 'https://api.example.com/invoices',
            status: 400,
            statusText: 'Bad Request',
            timeMs: 110,
            sizeBytes: 120,
            passed: false,
            assertionResults: [
              { assertionId: 'a2', type: 'status_code', passed: false, message: 'Expected 201, got 400' },
            ],
            error: 'Expected 201, got 400',
          },
        ],
      };

      const xml = generateJUnitXmlReport(mockSummary);
      expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
      expect(xml).toContain('<testsuites name="Production Gateway Tests"');
      expect(xml).toContain('<testcase name="GET Get User Profile"');
      expect(xml).toContain('<failure message="Expected 201, got 400"');
    });
  });
