// ABOUTME: TST-07 cross-cutting admin route contract test (D-15..D-17)
// ABOUTME: Globs app/api/admin/**/route.ts; calls every handler; asserts its guards respond

import path from 'node:path'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { glob } from 'glob'
import { NextRequest } from 'next/server'
import { auth } from '@/auth'

const AUDIT_REACHED = 299
const limitMock = vi.hoisted(() => vi.fn())

vi.mock('@/auth', () => ({ auth: vi.fn() }))

vi.mock('@upstash/ratelimit', () => {
  class FakeRatelimit {
    static slidingWindow = vi.fn()
    public limit = limitMock
  }
  return { Ratelimit: FakeRatelimit }
})

vi.mock('@upstash/redis', () => ({ Redis: { fromEnv: vi.fn() } }))

// Rejected requests are the point of this suite; keep their warnings out of
// the output.
vi.mock('@/lib/logger', () => ({
  logger: { debug: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() },
}))

// Answers in place of the handler body, so reaching the audit layer is
// observable and no admin mutation runs.
vi.mock('@/lib/wrappers/with-audit', () => ({
  withAudit: () => async () => new Response(null, { status: AUDIT_REACHED }),
}))

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
type RouteHandler = (
  req: NextRequest,
  args: { params: Promise<Record<string, string>> }
) => Promise<Response>

const METHODS: Method[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']

// Reachable without a session by design; each route documents why.
const PUBLIC_HANDLERS = [
  'faqs/[id]/view POST',
  'homepage-content/[section] GET',
  'session GET',
]

const routes = await Promise.all(
  glob
    .sync('app/api/admin/**/route.ts', { absolute: true })
    .map(
      async (file) =>
        [
          path.relative('app/api/admin', path.dirname(file)),
          (await import(file)) as Partial<Record<Method, RouteHandler>>,
        ] as const
    )
)

const handlers = routes.flatMap(([route, mod]) =>
  METHODS.flatMap((method) => {
    const handler = mod[method]
    return handler ? [{ name: `${route} ${method}`, method, handler }] : []
  })
)
const guarded = handlers.filter(({ name }) => !PUBLIC_HANDLERS.includes(name))
const mutations = guarded.filter(({ method }) => method !== 'GET')
const reads = guarded.filter(({ method }) => method === 'GET')
const open = handlers.filter(({ name }) => PUBLIC_HANDLERS.includes(name))

function signInAs(role: 'ADMIN' | 'CLIENT' | null) {
  vi.mocked(auth).mockResolvedValue(
    (role
      ? { user: { id: 'usr_test', email: 'test@example.com', role } }
      : null) as never
  )
}

function call(
  { method, handler }: (typeof handlers)[number],
  origin = new URL(process.env.NEXT_PUBLIC_APP_URL!).origin
) {
  return handler(
    new NextRequest('http://luna.test/api/admin', {
      method,
      headers: { origin },
      ...(method === 'GET' ? {} : { body: '{}' }),
    }),
    { params: Promise.resolve({ id: 'missing', section: 'missing' }) }
  )
}

describe('TST-07: admin route wrapper contracts', () => {
  beforeEach(() => {
    limitMock.mockResolvedValue({ success: true })
    signInAs('ADMIN')
  })

  test('discovered at least 30 admin route files', () => {
    expect(routes.length).toBeGreaterThanOrEqual(30)
  })

  test('every public handler exists', () => {
    expect(open.map(({ name }) => name).sort()).toEqual(PUBLIC_HANDLERS)
  })

  test.each(handlers)('$name is rate limited', async (target) => {
    limitMock.mockResolvedValue({
      success: false,
      limit: 1,
      remaining: 0,
      reset: 0,
    })
    expect((await call(target)).status).toBe(429)
  })

  test.each(guarded)('$name rejects anonymous callers', async (target) => {
    signInAs(null)
    expect((await call(target)).status).toBe(401)
  })

  test.each(guarded)('$name rejects clients', async (target) => {
    signInAs('CLIENT')
    expect((await call(target)).status).toBe(403)
  })

  test.each(mutations)('$name rejects other origins', async (target) => {
    const res = await call(target, 'http://other.test')
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ error: 'csrf_origin_mismatch' })
  })

  test.each(mutations)('$name is audited', async (target) => {
    expect((await call(target)).status).toBe(AUDIT_REACHED)
  })

  // D-09: reads are not audited.
  test.each(reads)('$name is not audited', async (target) => {
    expect((await call(target)).status).not.toBe(AUDIT_REACHED)
  })

  test.each(open)('$name accepts anonymous callers', async (target) => {
    signInAs(null)
    expect([401, 403]).not.toContain((await call(target)).status)
  })
})
