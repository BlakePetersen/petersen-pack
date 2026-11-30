// ABOUTME: Verifies every public table blocks PostgREST access after migrations run
// ABOUTME: Fails when a migration adds a table without RLS and a deny_all policy

import { describe, expect, it } from 'vitest'
import { prisma } from '@/lib/prisma'

describe('row level security', () => {
  it('is enabled with a deny-all policy on every public table', async () => {
    const unprotected = await prisma.$queryRaw<{ tablename: string }[]>`
      SELECT t.tablename::text
      FROM pg_tables t
      WHERE t.schemaname = 'public'
        AND NOT (
          t.rowsecurity
          AND EXISTS (
            SELECT 1
            FROM pg_policies p
            WHERE p.schemaname = t.schemaname
              AND p.tablename = t.tablename
              AND p.cmd = 'ALL'
              AND p.qual = 'false'
          )
        )
      ORDER BY t.tablename
    `

    expect(unprotected.map((table) => table.tablename)).toEqual([])
  })
})
